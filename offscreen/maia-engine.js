(function (global) {
  "use strict";

  const MODEL_REL_PATH = "models/maia3-5m.fp16.onnx";
  const ORT_REL_PATH = "engine/ort.wasm.min.js";
  const MAX_CACHE_ENTRIES = 400;

  // Channel order: P, N, B, R, Q, K (0..5) then p, n, b, r, q, k (6..11)
  const PIECE_CHANNELS = {
    P: 0, N: 1, B: 2, R: 3, Q: 4, K: 5,
    p: 6, n: 7, b: 8, r: 9, q: 10, k: 11
  };
  const PROMO_ORDER = ["q", "r", "b", "n"];

  let session = null;
  let initPromise = null;
  let ortLoaded = false;
  let lastStatus = {
    available: false,
    ready: false,
    loading: false,
    modelName: "Maia-3 5M",
    reason: "Not initialized"
  };

  const lruCache = new Map();

  function cacheGet(key) {
    if (!lruCache.has(key)) return null;
    const val = lruCache.get(key);
    lruCache.delete(key);
    lruCache.set(key, val);
    return val;
  }

  function cacheSet(key, val) {
    if (lruCache.has(key)) lruCache.delete(key);
    lruCache.set(key, val);
    if (lruCache.size > MAX_CACHE_ENTRIES) {
      const oldest = lruCache.keys().next().value;
      lruCache.delete(oldest);
    }
  }

  // Smooth tanh saturation past 2400 Elo to prevent Maia-3's high-Elo draw collapse
  function mapModelElo(elo) {
    const clamped = Math.max(600, Math.min(2800, Number(elo) || 1200));
    const softCap = 2400;
    const hardCap = 2550;
    if (clamped <= softCap) return clamped;
    const span = hardCap - softCap;
    return softCap + span * Math.tanh((clamped - softCap) / span);
  }

  function swapCase(ch) {
    return ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase();
  }

  // Sanitize FEN en-passant field before generating legal moves so phantom diagonal pawn moves never leak
  function sanitizeFenEnPassant(fen) {
    const parts = String(fen || "").trim().split(/\s+/);
    if (parts.length < 4 || parts[3] === "-") return fen;

    const ep = parts[3];
    if (!/^[a-h][36]$/.test(ep)) {
      parts[3] = "-";
      return parts.join(" ");
    }

    const turn = parts[1];
    const epFile = ep.charCodeAt(0) - 97;
    const epRank = parseInt(ep[1], 10);

    // Build quick board array from FEN placement (rank8..rank1)
    const rows = parts[0].split("/");
    if (rows.length !== 8) return fen;
    const grid = rows.map((row) => {
      const out = [];
      for (const ch of row) {
        if (ch >= "1" && ch <= "8") {
          for (let k = 0; k < parseInt(ch, 10); k++) out.push(null);
        } else {
          out.push(ch);
        }
      }
      return out;
    });

    // If White to move with ep on rank 6, there MUST be a black pawn 'p' on rank 5 (row index 3)
    // and empty squares on rank 6 (row index 2) and rank 7 (row index 1)
    if (turn === "w" && epRank === 6) {
      if (grid[3]?.[epFile] !== "p" || grid[2]?.[epFile] !== null) {
        parts[3] = "-";
      }
    } else if (turn === "b" && epRank === 3) {
      if (grid[4]?.[epFile] !== "P" || grid[5]?.[epFile] !== null) {
        parts[3] = "-";
      }
    } else {
      parts[3] = "-";
    }

    return parts.join(" ");
  }

  // Encode FEN into Float32Array[64 * 12] in python-chess square order (a1=0 .. h8=63).
  // When Black is to move, mirror vertically (rank -> 7 - rank) and swap piece colors.
  function tokenizeFen(fen) {
    const parts = fen.trim().split(/\s+/);
    const placement = parts[0];
    const isBlack = parts[1] === "b";
    const tokens = new Float32Array(64 * 12);

    const ranks = placement.split("/");
    for (let fenRow = 0; fenRow < 8; fenRow++) {
      const rankIdx = 7 - fenRow; // rank 8 -> 7, rank 1 -> 0
      let fileIdx = 0;
      for (const ch of ranks[fenRow]) {
        if (ch >= "1" && ch <= "8") {
          fileIdx += parseInt(ch, 10);
        } else {
          const effRank = isBlack ? 7 - rankIdx : rankIdx;
          const effPiece = isBlack ? swapCase(ch) : ch;
          const channel = PIECE_CHANNELS[effPiece];
          if (channel !== undefined) {
            const sqIdx = effRank * 8 + fileIdx;
            tokens[sqIdx * 12 + channel] = 1.0;
          }
          fileIdx++;
        }
      }
    }

    return { tokens, isBlack };
  }

  // Map a legal UCI move into Maia-3's 4352-entry policy vocabulary (white-perspective).
  function uciToPolicyIndex(uci, isBlack) {
    if (!uci || uci.length < 4) return -1;
    const f1 = uci.charCodeAt(0) - 97;
    const r1Raw = parseInt(uci[1], 10) - 1;
    const f2 = uci.charCodeAt(2) - 97;
    const r2Raw = parseInt(uci[3], 10) - 1;

    if (f1 < 0 || f1 > 7 || f2 < 0 || f2 > 7 || r1Raw < 0 || r1Raw > 7 || r2Raw < 0 || r2Raw > 7) {
      return -1;
    }

    const r1 = isBlack ? 7 - r1Raw : r1Raw;
    const r2 = isBlack ? 7 - r2Raw : r2Raw;

    if (uci.length >= 5) {
      const promoChar = uci[4].toLowerCase();
      const promoIdx = PROMO_ORDER.indexOf(promoChar);
      if (promoIdx !== -1 && r1 === 6 && r2 === 7) {
        return 4096 + f1 * 32 + f2 * 4 + promoIdx;
      }
    }

    const fromSq = r1 * 8 + f1;
    const toSq = r2 * 8 + f2;
    return fromSq * 64 + toSq;
  }

  function softmax(values) {
    if (values.length === 0) return [];
    let maxVal = -Infinity;
    for (let i = 0; i < values.length; i++) {
      if (values[i] > maxVal) maxVal = values[i];
    }
    const exps = new Array(values.length);
    let sum = 0;
    for (let i = 0; i < values.length; i++) {
      const e = Math.exp(values[i] - maxVal);
      exps[i] = e;
      sum += e;
    }
    return sum > 0 ? exps.map((e) => e / sum) : values.map(() => 1 / values.length);
  }

  async function assetExists(relPath) {
    try {
      const url = chrome.runtime.getURL(relPath);
      const res = await fetch(url, { method: "HEAD" });
      return res.ok;
    } catch {
      return false;
    }
  }

  function loadOrtScript() {
    if (ortLoaded && global.ort) return Promise.resolve(true);
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = chrome.runtime.getURL(ORT_REL_PATH);
      script.onload = () => {
        ortLoaded = Boolean(global.ort);
        resolve(ortLoaded);
      };
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });
  }

  async function ensureSession() {
    if (session) return session;
    if (initPromise) return initPromise;

    initPromise = (async () => {
      lastStatus = { ...lastStatus, loading: true, reason: "Checking local Maia-3 files…" };

      const [hasModel, hasOrt] = await Promise.all([
        assetExists(MODEL_REL_PATH),
        assetExists(ORT_REL_PATH)
      ]);

      if (!hasModel || !hasOrt) {
        lastStatus = {
          available: false,
          ready: false,
          loading: false,
          modelName: "Maia-3 5M",
          reason: !hasModel
            ? "Model missing — run setup-maia.ps1 to download maia3-5m.fp16.onnx"
            : "ONNX Runtime missing — run setup-maia.ps1"
        };
        return null;
      }

      const loaded = await loadOrtScript();
      if (!loaded || !global.ort) {
        lastStatus = {
          available: false,
          ready: false,
          loading: false,
          modelName: "Maia-3 5M",
          reason: "Failed to load engine/ort.wasm.min.js"
        };
        return null;
      }

      try {
        global.ort.env.wasm.wasmPaths = chrome.runtime.getURL("engine/");
        global.ort.env.wasm.numThreads = 1;
        global.ort.env.wasm.simd = true;
        global.ort.env.wasm.proxy = false;

        const modelUrl = chrome.runtime.getURL(MODEL_REL_PATH);
        const created = await global.ort.InferenceSession.create(modelUrl, {
          executionProviders: ["wasm"],
          graphOptimizationLevel: "basic"
        });

        session = created;
        lastStatus = {
          available: true,
          ready: true,
          loading: false,
          modelName: "Maia-3 5M",
          reason: "Maia-3 5M FP16 ready (local WASM)"
        };
        return session;
      } catch (err) {
        lastStatus = {
          available: false,
          ready: false,
          loading: false,
          modelName: "Maia-3 5M",
          reason: `Maia-3 init failed: ${err?.message || "unknown error"}`
        };
        return null;
      }
    })();

    try {
      return await initPromise;
    } finally {
      initPromise = null;
    }
  }

  async function getStatus() {
    if (session) return lastStatus;
    const [hasModel, hasOrt] = await Promise.all([
      assetExists(MODEL_REL_PATH),
      assetExists(ORT_REL_PATH)
    ]);
    if (!hasModel || !hasOrt) {
      lastStatus = {
        available: false,
        ready: false,
        loading: false,
        modelName: "Maia-3 5M",
        reason: "Not installed — run setup-maia.ps1 in extension folder"
      };
      return lastStatus;
    }
    return {
      ...lastStatus,
      available: true,
      reason: lastStatus.ready ? lastStatus.reason : "Installed — ready to load on demand"
    };
  }

  async function evaluatePosition(rawFen, eloSelf = 1200, eloOppo = 1200, topK = 8) {
    if (typeof Chess === "undefined") {
      return { success: false, error: "chess.js unavailable in offscreen" };
    }

    const fen = sanitizeFenEnPassant(rawFen);
    const effSelf = mapModelElo(eloSelf);
    const effOppo = mapModelElo(eloOppo || eloSelf);
    const cacheKey = `${fen}|${Math.round(effSelf)}|${Math.round(effOppo)}`;
    const cached = cacheGet(cacheKey);
    if (cached) {
      return { success: true, maia: cached, fromCache: true };
    }

    const activeSession = await ensureSession();
    if (!activeSession) {
      return { success: false, unavailable: true, error: lastStatus.reason };
    }

    const game = new Chess();
    if (!game.load(fen)) {
      return { success: false, error: "Invalid FEN for Maia-3" };
    }

    // Strict legal move set directly from chess.js — illegal policy slots are NEVER considered
    const legalMoves = game.moves({ verbose: true });
    if (legalMoves.length === 0) {
      return { success: false, error: "No legal moves in position" };
    }

    const { tokens, isBlack } = tokenizeFen(fen);
    const ort = global.ort;
    const feeds = {
      tokens: new ort.Tensor("float32", tokens, [1, 64, 12]),
      elo_self: new ort.Tensor("float32", new Float32Array([effSelf]), [1]),
      elo_oppo: new ort.Tensor("float32", new Float32Array([effOppo]), [1])
    };

    const output = await activeSession.run(feeds);
    const moveLogits = output.logits_move?.data;
    const valueLogits = output.logits_value?.data;

    if (!moveLogits || moveLogits.length < 4096) {
      return { success: false, error: "Unexpected Maia-3 logits output" };
    }

    // Strict legal-move masking: gather logits ONLY for verified chess.js legal moves
    const legalEntries = [];
    const legalLogits = [];

    for (const m of legalMoves) {
      const uci = `${m.from}${m.to}${m.promotion || ""}`;
      const idx = uciToPolicyIndex(uci, isBlack);
      if (idx < 0 || idx >= moveLogits.length) continue;
      const logit = moveLogits[idx];
      if (!Number.isFinite(logit)) continue;

      legalEntries.push({
        uci,
        san: m.san,
        from: m.from,
        to: m.to,
        piece: m.piece,
        captured: m.captured || null,
        promotion: m.promotion || null,
        flags: m.flags,
        logit
      });
      legalLogits.push(logit);
    }

    if (legalEntries.length === 0) {
      return { success: false, error: "No mapped legal moves" };
    }

    const probs = softmax(legalLogits);
    let entropy = 0;
    const moveProbs = {};
    const scored = legalEntries.map((entry, i) => {
      const p = probs[i];
      if (p > 1e-9) entropy -= p * Math.log(p);
      moveProbs[entry.uci] = p;
      return {
        ...entry,
        probability: p,
        probabilityPct: Math.round(p * 1000) / 10
      };
    });

    scored.sort((a, b) => b.probability - a.probability);

    // Value head: [loss, draw, win] for side to move
    let wdl = { loss: 0.33, draw: 0.34, win: 0.33 };
    if (valueLogits && valueLogits.length >= 3) {
      const vProbs = softmax([valueLogits[0], valueLogits[1], valueLogits[2]]);
      wdl = {
        loss: Math.round(vProbs[0] * 1000) / 1000,
        draw: Math.round(vProbs[1] * 1000) / 1000,
        win: Math.round(vProbs[2] * 1000) / 1000
      };
    }

    const expectedScore = Math.round((wdl.win + 0.5 * wdl.draw) * 1000) / 1000;
    const maxEntropy = Math.log(Math.max(2, legalEntries.length));
    const normalizedEntropy = maxEntropy > 0 ? Math.min(1, entropy / maxEntropy) : 0;

    const result = {
      modelName: "Maia-3 5M",
      eloSelf: Math.round(effSelf),
      eloOppo: Math.round(effOppo),
      topMoves: scored.slice(0, Math.max(3, topK)),
      moveProbs,
      wdl,
      expectedScore,
      entropy: Math.round(entropy * 1000) / 1000,
      normalizedEntropy: Math.round(normalizedEntropy * 1000) / 1000,
      legalMoveCount: legalEntries.length
    };

    cacheSet(cacheKey, result);
    return { success: true, maia: result, fromCache: false };
  }

  global.Maia3Engine = {
    getStatus,
    ensureSession,
    evaluatePosition,
    sanitizeFenEnPassant
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
