const engine = new Worker(chrome.runtime.getURL("engine/stockfish.js"));

const MAX_CACHE_SIZE = 300;
const evalCache = new Map();

let currentJob = null;
let configuredMultiPv = 1;
let maiaQueue = Promise.resolve();

function cacheGet(key) {
  if (!evalCache.has(key)) return null;
  const val = evalCache.get(key);
  evalCache.delete(key);
  evalCache.set(key, val);
  return val;
}

function cacheSet(key, val) {
  if (evalCache.has(key)) evalCache.delete(key);
  evalCache.set(key, val);
  if (evalCache.size > MAX_CACHE_SIZE) {
    const oldest = evalCache.keys().next().value;
    evalCache.delete(oldest);
  }
}

function buildSnapshot(job, bestMoveOverride = null) {
  const candidates = Array.from(job.pvMap.values()).sort((a, b) => a.rank - b.rank);
  const topMove =
    (bestMoveOverride && bestMoveOverride !== "(none)" ? bestMoveOverride : null) ||
    candidates[0]?.move ||
    null;

  if (candidates.length === 0 && topMove) {
    candidates.push({
      rank: 1,
      move: topMove,
      ponder: job.ponder,
      scoreType: job.scoreType,
      scoreValue: job.scoreValue,
      depth: job.depth,
      pv: job.pv || topMove
    });
  }

  return {
    bestMove: topMove,
    ponder: candidates[0]?.ponder || job.ponder,
    scoreType: candidates[0]?.scoreType || job.scoreType,
    scoreValue: candidates[0]?.scoreValue ?? job.scoreValue,
    depth: job.depth,
    pv: candidates[0]?.pv || job.pv,
    candidates,
    shallowCandidates: job.shallowCandidates || null
  };
}

function emitStreamEvent(job, payload) {
  if (!job?.streamId) return;
  chrome.runtime
    .sendMessage({
      type: "OFFSCREEN_STREAM_EVENT",
      streamId: job.streamId,
      payload
    })
    .catch(() => {});
}

function finalizeCurrentJob(payload) {
  if (!currentJob) return;
  const job = currentJob;
  currentJob = null;

  if (job.mode === "stream") {
    if (payload.success && payload.analysis) {
      emitStreamEvent(job, {
        type: "STREAM_FINAL",
        requestId: job.requestId,
        fen: job.fen,
        analysis: payload.analysis,
        fromCache: Boolean(payload.fromCache)
      });
    } else if (!payload.cancelled) {
      emitStreamEvent(job, {
        type: "STREAM_ERROR",
        requestId: job.requestId,
        error: payload.error || "Engine stopped"
      });
    }
  } else if (job.sendResponse) {
    job.sendResponse(payload);
  }
}

engine.onmessage = (event) => {
  const line = typeof event.data === "string" ? event.data.trim() : "";
  if (!line || !currentJob) return;

  if (line.startsWith("info") && line.includes("score") && line.includes(" pv ")) {
    const depthMatch = line.match(/\bdepth (\d+)/);
    const multiPvMatch = line.match(/\bmultipv (\d+)/);
    const cpMatch = line.match(/\bscore cp (-?\d+)/);
    const mateMatch = line.match(/\bscore mate (-?\d+)/);
    const pvMatch = line.match(/\bpv (.+)$/);

    const depth = depthMatch ? parseInt(depthMatch[1], 10) : currentJob.depth;
    const pvIndex = multiPvMatch ? parseInt(multiPvMatch[1], 10) : 1;

    let scoreType = "cp";
    let scoreValue = 0;
    if (cpMatch) {
      scoreType = "cp";
      scoreValue = parseInt(cpMatch[1], 10);
    } else if (mateMatch) {
      scoreType = "mate";
      scoreValue = parseInt(mateMatch[1], 10);
    }

    const moves = pvMatch ? pvMatch[1].trim().split(/\s+/) : [];
    const primaryMove = moves[0] || null;

    if (primaryMove) {
      const entry = {
        rank: pvIndex,
        move: primaryMove,
        ponder: moves[1] || null,
        scoreType,
        scoreValue,
        depth,
        pv: moves.slice(0, 6).join(" ")
      };
      currentJob.pvMap.set(pvIndex, entry);

      // Capture shallow depth (d=2 or d=3) for Horizon Gap trap & intuition detection
      if (currentJob.includeShallow && depth >= 2 && depth <= 3) {
        currentJob.shallowMap.set(pvIndex, { ...entry });
        if (currentJob.shallowMap.size >= Math.min(3, currentJob.desiredMultiPv)) {
          currentJob.shallowCandidates = Array.from(currentJob.shallowMap.values()).sort(
            (a, b) => a.rank - b.rank
          );
        }
      }
    }

    if (pvIndex === 1) {
      currentJob.depth = depth;
      currentJob.scoreType = scoreType;
      currentJob.scoreValue = scoreValue;
      currentJob.pv = moves.slice(0, 6).join(" ");
      currentJob.ponder = moves[1] || null;
    }

    // Stream progressive updates at key depths (depth 6, 9, 12, ...) once PV set is ready
    if (
      currentJob.mode === "stream" &&
      depth >= 6 &&
      depth < currentJob.targetDepth &&
      depth >= currentJob.lastStreamedDepth + 3 &&
      pvIndex >= Math.min(currentJob.desiredMultiPv, currentJob.pvMap.size)
    ) {
      const now = Date.now();
      if (now - currentJob.lastStreamedAt >= 90) {
        currentJob.lastStreamedDepth = depth;
        currentJob.lastStreamedAt = now;
        emitStreamEvent(currentJob, {
          type: "STREAM_PROGRESS",
          requestId: currentJob.requestId,
          fen: currentJob.fen,
          analysis: buildSnapshot(currentJob)
        });
      }
    }
  }

  if (line.startsWith("bestmove")) {
    const bestMove = line.split(/\s+/)[1];
    if (!currentJob.shallowCandidates && currentJob.shallowMap.size > 0) {
      currentJob.shallowCandidates = Array.from(currentJob.shallowMap.values()).sort(
        (a, b) => a.rank - b.rank
      );
    }

    const snapshot = buildSnapshot(currentJob, bestMove);
    if (currentJob.cacheKey && snapshot.bestMove) {
      cacheSet(currentJob.cacheKey, snapshot);
    }
    finalizeCurrentJob({ success: true, analysis: snapshot, fromCache: false });
  }
};

engine.postMessage("uci");
engine.postMessage("setoption name Contempt value 0");
engine.postMessage("isready");

function startSearch({
  mode,
  fen,
  uciMoves,
  repSig,
  depth,
  maxTimeMs,
  multiPv,
  includeShallow,
  streamId,
  requestId,
  sendResponse
}) {
  const targetDepth = Math.min(20, Math.max(1, Number(depth) || 15));
  const timeBudget = Math.min(10000, Math.max(150, Number(maxTimeMs) || 2500));
  const desiredMultiPv = Math.min(5, Math.max(1, Number(multiPv) || 1));
  const safeRepSig = typeof repSig === "string" ? repSig : "";
  const cacheKey = `${fen}|d${targetDepth}|pv${desiredMultiPv}|r:${safeRepSig}`;

  const cached = cacheGet(cacheKey);
  if (cached) {
    if (mode === "stream") {
      emitStreamEvent(
        { streamId },
        {
          type: "STREAM_FINAL",
          requestId,
          fen,
          analysis: cached,
          fromCache: true
        }
      );
      if (sendResponse) sendResponse({ started: true, fromCache: true });
    } else if (sendResponse) {
      sendResponse({ success: true, analysis: cached, fromCache: true });
    }
    return;
  }

  if (currentJob) {
    engine.postMessage("stop");
    finalizeCurrentJob({ success: false, cancelled: true });
  }

  if (desiredMultiPv !== configuredMultiPv) {
    configuredMultiPv = desiredMultiPv;
    engine.postMessage(`setoption name MultiPV value ${desiredMultiPv}`);
  }

  currentJob = {
    mode,
    fen,
    cacheKey,
    targetDepth,
    desiredMultiPv,
    includeShallow: Boolean(includeShallow),
    streamId: streamId || null,
    requestId: requestId || 0,
    sendResponse: mode === "stream" ? null : sendResponse,
    scoreType: "cp",
    scoreValue: 0,
    depth: 1,
    ponder: null,
    pv: "",
    pvMap: new Map(),
    shallowMap: new Map(),
    shallowCandidates: null,
    lastStreamedDepth: 0,
    lastStreamedAt: 0
  };

  if (mode === "stream" && sendResponse) {
    sendResponse({ started: true, fromCache: false });
  }

  // Send full UCI move history when available so Stockfish natively detects 2-fold / 3-fold repetitions
  if (Array.isArray(uciMoves) && uciMoves.length > 0) {
    engine.postMessage(`position startpos moves ${uciMoves.join(" ")}`);
  } else {
    engine.postMessage(`position fen ${fen}`);
  }
  engine.postMessage(`go depth ${targetDepth} movetime ${timeBudget}`);
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "ENGINE_STOP") {
    engine.postMessage("stop");
    finalizeCurrentJob({ success: false, cancelled: true });
    return false;
  }

  if (message.type === "ENGINE_EVALUATE") {
    startSearch({
      mode: "oneshot",
      fen: message.fen,
      uciMoves: message.uciMoves,
      repSig: message.repSig,
      depth: message.depth,
      maxTimeMs: message.maxTimeMs,
      multiPv: message.multiPv,
      includeShallow: true,
      sendResponse
    });
    return true;
  }

  if (message.type === "ENGINE_EVALUATE_STREAM") {
    startSearch({
      mode: "stream",
      fen: message.fen,
      uciMoves: message.uciMoves,
      repSig: message.repSig,
      depth: message.depth,
      maxTimeMs: message.maxTimeMs,
      multiPv: message.multiPv,
      includeShallow: message.includeShallow !== false,
      streamId: message.streamId,
      requestId: message.requestId,
      sendResponse
    });
    return true;
  }

  if (message.type === "ENGINE_MAIA_STATUS") {
    if (!window.Maia3Engine) {
      sendResponse({ available: false, ready: false, reason: "maia-engine.js not loaded" });
      return false;
    }
    window.Maia3Engine.getStatus()
      .then(sendResponse)
      .catch((err) =>
        sendResponse({ available: false, ready: false, reason: err?.message || "Status error" })
      );
    return true;
  }

  if (message.type === "ENGINE_MAIA_EVALUATE") {
    if (!window.Maia3Engine) {
      sendResponse({ success: false, unavailable: true, error: "Maia engine unavailable" });
      return false;
    }
    // Serialize ONNX Runtime calls so single-threaded WASM never overlaps
    maiaQueue = maiaQueue
      .then(() =>
        window.Maia3Engine.evaluatePosition(
          message.fen,
          message.eloSelf,
          message.eloOppo,
          message.topK || 8
        )
      )
      .then((res) => sendResponse(res))
      .catch((err) =>
        sendResponse({ success: false, error: err?.message || "Maia inference failed" })
      );
    return true;
  }

  return false;
});
