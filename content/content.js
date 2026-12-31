(function () {
  "use strict";

  const platform = window.location.hostname.includes("lichess.org") ? "lichess" : "chess.com";
  const posUtils = window.ChessPositionUtils;
  const openingBook = window.ChessOpeningBook;
  const humanAnalyzer = window.HumanChessAnalyzer;
  const overlay = new window.ChessBoardOverlay();

  let settings = {
    extensionEnabled: true,
    analysisEnabled: true,
    depth: 15,
    selectedSide: "white",
    humanModeEnabled: false,
    humanRating: 1200,
    maiaEnabled: true,
    showEngineInHumanMode: false,
    blunderGuardEnabled: true,
    humanPacingEnabled: true,
    openingsEnabled: true,
    openingStyle: "all",
    maxArrows: 3,
    myOpenings: [],
    evalBarEnabled: true
  };

  let cachedBoard = null;
  let lastFullCacheKey = null;
  let lastObservedBoardSig = null;
  let requestCounter = 0;
  let debounceTimer = null;
  let pacingTimer = null;
  let isWholeGameRunning = false;

  // For zero-cost live move-quality feedback after the player moves
  let lastTurnSnapshot = null;

  // Fallback in-session position counter (covers cases where move-list DOM is hidden or out of sync)
  let sessionUrl = window.location.href;
  let sessionPositionCounts = new Map();
  let lastSessionKey = null;

  // Streaming port to service worker
  let streamPort = null;
  let activeStreamCtx = null;

  // Scoped MutationObserver references
  let domObserver = null;
  let observedTargets = new Set();

  const CHESSCOM_PIECES = {
    wp: "P", wn: "N", wb: "B", wr: "R", wq: "Q", wk: "K",
    bp: "p", bn: "n", bb: "b", br: "r", bq: "q", bk: "k"
  };

  const LICHESS_PIECES = {
    "white king": "K", "white queen": "Q", "white rook": "R",
    "white bishop": "B", "white knight": "N", "white pawn": "P",
    "black king": "k", "black queen": "q", "black rook": "r",
    "black bishop": "b", "black knight": "n", "black pawn": "p"
  };

  function findBoard() {
    if (cachedBoard && document.contains(cachedBoard)) return cachedBoard;
    const selectors =
      platform === "lichess"
        ? ["cg-board"]
        : ["wc-chess-board", "chess-board", ".board"];

    for (const selector of selectors) {
      const el = document.querySelector(selector);
      if (el) {
        cachedBoard = el;
        return el;
      }
    }
    cachedBoard = null;
    return null;
  }

  function findMoveListContainer() {
    const selectors =
      platform === "lichess"
        ? ["rm6", "l4x", ".tview2", ".moves", ".analyse__moves", ".round__app"]
        : [
            "wc-simple-move-list",
            "wc-move-list",
            ".move-list",
            "vertical-move-list",
            '[class*="move-list"]'
          ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el) return el;
    }
    return null;
  }

  function isBoardFlipped(boardEl) {
    if (platform === "lichess") {
      const wrap = boardEl.closest(".cg-wrap");
      return Boolean(wrap && wrap.classList.contains("orientation-black"));
    }
    return (
      boardEl.classList.contains("flipped") ||
      boardEl.hasAttribute("flipped") ||
      boardEl.dataset?.flipped === "true" ||
      boardEl.getAttribute("orientation") === "black"
    );
  }

  function resolveTargetColor(flipped) {
    if (settings.selectedSide === "white") return "w";
    if (settings.selectedSide === "black") return "b";
    return flipped ? "b" : "w";
  }

  function extractMoveList() {
    const container = findMoveListContainer();
    if (!container) return [];

    const nodeSelectors =
      platform === "lichess"
        ? ["kwdb", "move", "san", ".move"]
        : [".move-san-san", ".node", "[data-ply]"];

    let nodes = [];
    for (const sel of nodeSelectors) {
      nodes = container.querySelectorAll(sel);
      if (nodes.length > 0) break;
    }

    if (nodes.length === 0) {
      nodes = Array.from(container.querySelectorAll("*")).filter((el) => {
        if (el.children.length > 0) return false;
        const txt = el.textContent.trim();
        return (
          /^[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](=[QRBN])?[+#]?$/.test(txt) ||
          /^O-O(-O)?[+#]?$/.test(txt)
        );
      });
    }

    const moves = [];
    for (const node of nodes) {
      const san = node.textContent.trim();
      if (!san || /^\d+\.?$/.test(san) || /^[.\s…]+$/.test(san)) continue;
      moves.push(san);
    }
    return moves;
  }

  function detectTurn(boardEl, moves) {
    if (platform === "lichess") {
      const activeClock = document.querySelector(".rclock.running");
      if (activeClock) {
        return activeClock.classList.contains("rclock-white") ? "w" : "b";
      }
    } else {
      const activeClock = document.querySelector(
        '[class*="clock"][class*="turn"], [class*="clock"][class*="active"], .clock-bottom.clock-player-turn, .clock-top.clock-player-turn'
      );
      if (activeClock) {
        const flipped = isBoardFlipped(boardEl);
        const isBottom =
          activeClock.classList.contains("clock-bottom") ||
          Boolean(activeClock.closest('[class*="bottom"]'));
        return isBottom ? (flipped ? "b" : "w") : flipped ? "w" : "b";
      }
    }

    return moves.length % 2 === 1 ? "b" : "w";
  }

  function expandFenRank(rankStr) {
    const squares = [];
    for (const ch of rankStr) {
      if (/\d/.test(ch)) {
        squares.push(...Array(parseInt(ch, 10)).fill(null));
      } else {
        squares.push(ch);
      }
    }
    return squares;
  }

  function placementToGrid(placement) {
    return placement.split("/").map(expandFenRank);
  }

  function detectCastlingRights(placement, moves) {
    let wK = true, wQ = true, bK = true, bQ = true;

    for (let i = 0; i < moves.length; i++) {
      const san = moves[i];
      const whiteMove = i % 2 === 0;
      if (san.startsWith("O-O") || san.startsWith("K")) {
        if (whiteMove) { wK = false; wQ = false; }
        else { bK = false; bQ = false; }
      } else if (san.startsWith("R")) {
        if (san.includes("a1") || (whiteMove && /^Ra[^8]/.test(san))) wQ = false;
        if (san.includes("h1") || (whiteMove && /^Rh[^8]/.test(san))) wK = false;
        if (san.includes("a8") || (!whiteMove && /^Ra/.test(san))) bQ = false;
        if (san.includes("h8") || (!whiteMove && /^Rh/.test(san))) bK = false;
      }
    }

    const ranks = placement.split("/");
    const rank1 = expandFenRank(ranks[7] || "");
    const rank8 = expandFenRank(ranks[0] || "");

    if (rank1[4] !== "K") { wK = false; wQ = false; }
    if (rank1[7] !== "R") wK = false;
    if (rank1[0] !== "R") wQ = false;

    if (rank8[4] !== "k") { bK = false; bQ = false; }
    if (rank8[7] !== "r") bK = false;
    if (rank8[0] !== "r") bQ = false;

    return `${wK ? "K" : ""}${wQ ? "Q" : ""}${bK ? "k" : ""}${bQ ? "q" : ""}` || "-";
  }

  // Strictly verified en-passant detection: prevents phantom diagonal pawn captures
  // when a non-pawn occupies the square or when the pawn pushed only 1 rank.
  function detectEnPassant(placement, turn, moves) {
    if (!Array.isArray(moves) || moves.length === 0) return "-";

    let candidateEp = "-";

    // 1. Replay move list with chess.js to confirm the last move was truly a 2-square pawn push
    if (typeof Chess !== "undefined") {
      try {
        const replay = new Chess();
        let lastMoveObj = null;
        let synced = true;
        for (const san of moves) {
          const m = replay.move(san, { sloppy: true });
          if (!m) {
            synced = false;
            break;
          }
          lastMoveObj = m;
        }
        if (synced && lastMoveObj) {
          const replayPlacement = replay.fen().split(/\s+/)[0];
          if (replayPlacement === placement && replay.turn() === turn) {
            // Exact match with live board — trust chess.js's own en-passant square!
            return replay.fen().split(/\s+/)[3] || "-";
          }
          if (lastMoveObj.flags.includes("b")) {
            const file = lastMoveObj.to[0];
            const rank = parseInt(lastMoveObj.to[1], 10);
            if (turn === "w" && rank === 5) candidateEp = `${file}6`;
            else if (turn === "b" && rank === 4) candidateEp = `${file}3`;
          }
        }
      } catch {}
    }

    if (candidateEp === "-") return "-";

    // 2. Verify physical piece placement on the live board before accepting candidateEp
    const grid = placementToGrid(placement);
    const f = candidateEp.charCodeAt(0) - 97;
    if (turn === "w" && candidateEp[1] === "6") {
      // Must have Black pawn 'p' on rank 5 (row 3), empty rank 6 (row 2), empty rank 7 (row 1)
      if (grid[3]?.[f] === "p" && grid[2]?.[f] === null && grid[1]?.[f] === null) {
        return candidateEp;
      }
    } else if (turn === "b" && candidateEp[1] === "3") {
      // Must have White pawn 'P' on rank 4 (row 4), empty rank 3 (row 5), empty rank 2 (row 6)
      if (grid[4]?.[f] === "P" && grid[5]?.[f] === null && grid[6]?.[f] === null) {
        return candidateEp;
      }
    }

    return "-";
  }

  function extractBoardFen() {
    const boardEl = findBoard();
    if (!boardEl) return null;

    const grid = Array.from({ length: 8 }, () => Array(8).fill(null));
    const flipped = isBoardFlipped(boardEl);

    if (platform === "lichess") {
      const pieceNodes = boardEl.querySelectorAll("piece");
      if (pieceNodes.length < 2) return null;

      const wrap = boardEl.closest("cg-container") || boardEl;
      const squareSize = (wrap.clientWidth || wrap.getBoundingClientRect().width) / 8;
      if (!squareSize) return null;

      let count = 0;
      for (const el of pieceNodes) {
        if (el.cgDragging || el.classList.contains("ghost") || el.classList.contains("fading")) {
          continue;
        }
        const classes = el.classList;
        const color = classes.contains("white") ? "white" : classes.contains("black") ? "black" : null;
        const role = ["king", "queen", "rook", "bishop", "knight", "pawn"].find((r) =>
          classes.contains(r)
        );
        const pieceChar = color && role ? LICHESS_PIECES[`${color} ${role}`] : null;
        const match = (el.style.transform || "").match(/translate\(([0-9.]+)px,\s*([0-9.]+)px\)/);
        if (!pieceChar || !match) continue;

        const tx = parseFloat(match[1]);
        const ty = parseFloat(match[2]);
        const file = flipped ? 8 - Math.round(tx / squareSize) : Math.round(tx / squareSize) + 1;
        const rank = flipped ? Math.round(ty / squareSize) + 1 : 8 - Math.round(ty / squareSize);

        if (file >= 1 && file <= 8 && rank >= 1 && rank <= 8) {
          grid[rank - 1][file - 1] = pieceChar;
          count++;
        }
      }
      if (count < 2) return null;
    } else {
      const root = boardEl.shadowRoot || boardEl;
      const pieceNodes = root.querySelectorAll(".piece");
      if (pieceNodes.length < 2) return null;

      for (const el of pieceNodes) {
        const tokens = el.className.split(/\s+/);
        const typeToken = tokens.find((t) => CHESSCOM_PIECES[t]);
        const sqToken = tokens.find((t) => /^square-\d{2}$/.test(t));
        if (!typeToken || !sqToken) continue;

        const file = parseInt(sqToken[7], 10);
        const rank = parseInt(sqToken[8], 10);
        if (file >= 1 && file <= 8 && rank >= 1 && rank <= 8) {
          grid[rank - 1][file - 1] = CHESSCOM_PIECES[typeToken];
        }
      }
    }

    const fenRows = [];
    for (let rank = 8; rank >= 1; rank--) {
      let rowStr = "";
      let empty = 0;
      for (let file = 1; file <= 8; file++) {
        const piece = grid[rank - 1][file - 1];
        if (piece) {
          if (empty > 0) {
            rowStr += empty;
            empty = 0;
          }
          rowStr += piece;
        } else {
          empty++;
        }
      }
      if (empty > 0) rowStr += empty;
      fenRows.push(rowStr);
    }

    const placement = fenRows.join("/");
    const moves = extractMoveList();
    const turn = detectTurn(boardEl, moves);
    const castling = detectCastlingRights(placement, moves);
    const ep = detectEnPassant(placement, turn, moves);
    const fullmove = Math.max(1, Math.floor(moves.length / 2) + 1);

    const fen = `${placement} ${turn} ${castling} ${ep} 0 ${fullmove}`;
    return { fen, placement, turn, flipped, boardEl, moves };
  }

  function getRepetitionKey(fen) {
    return String(fen || "").trim().split(/\s+/).slice(0, 4).join(" ");
  }

  function updateSessionHistory(fen, moves) {
    const startPlacement = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";
    const placement = String(fen || "").split(/\s+/)[0];
    if (
      window.location.href !== sessionUrl ||
      placement === startPlacement ||
      (Array.isArray(moves) && moves.length <= 1)
    ) {
      sessionUrl = window.location.href;
      sessionPositionCounts = new Map();
      lastSessionKey = null;
    }

    const key = getRepetitionKey(fen);
    if (key && key !== lastSessionKey) {
      sessionPositionCounts.set(key, (sessionPositionCounts.get(key) || 0) + 1);
      lastSessionKey = key;
    }
  }

  // Reconstruct full UCI history + exact position repetition counts for Stockfish & Maia-3
  function buildHistoryContext(state, targetColor) {
    const currentKey = getRepetitionKey(state.fen);
    updateSessionHistory(state.fen, state.moves);

    let synced = false;
    let uciMoves = null;
    let lastOwnUci = null;
    const replayCounts = new Map();

    if (typeof Chess !== "undefined" && Array.isArray(state.moves) && state.moves.length > 0) {
      try {
        const replay = new Chess();
        const startKey = getRepetitionKey(replay.fen());
        replayCounts.set(startKey, 1);

        const ucis = [];
        let ok = true;
        for (const san of state.moves) {
          const turnBefore = replay.turn();
          const m = replay.move(san, { sloppy: true });
          if (!m) {
            ok = false;
            break;
          }
          const uci = `${m.from}${m.to}${m.promotion || ""}`;
          ucis.push(uci);
          if (turnBefore === targetColor) {
            lastOwnUci = uci;
          }
          const k = getRepetitionKey(replay.fen());
          replayCounts.set(k, (replayCounts.get(k) || 0) + 1);
        }

        if (ok) {
          const replayPlacement = replay.fen().split(/\s+/)[0];
          if (replayPlacement === state.placement && replay.turn() === state.turn) {
            synced = true;
            uciMoves = ucis;
          }
        }
      } catch {}
    }

    const positionCounts = synced ? replayCounts : new Map(sessionPositionCounts);
    if (!positionCounts.has(currentKey)) {
      positionCounts.set(currentKey, 1);
    }

    const currentRepeatCount = positionCounts.get(currentKey) || 1;
    const repeatedEntries = [];
    for (const [k, count] of positionCounts.entries()) {
      if (count >= 2) {
        repeatedEntries.push(`${k}#${count}`);
      }
    }
    const repSig =
      repeatedEntries.length > 0
        ? `c${currentRepeatCount}|${repeatedEntries.sort().join(";")}`
        : "";

    return {
      synced,
      uciMoves,
      positionCounts,
      currentKey,
      currentRepeatCount,
      lastOwnUci,
      repSig
    };
  }

  function isValidPosition(fen) {
    if (typeof Chess !== "undefined") {
      const validator = new Chess();
      if (!validator.load(fen)) return false;
      if (validator.game_over()) return false;
    }
    if (posUtils && posUtils.getLegalityError(fen)) {
      return false;
    }
    return true;
  }

  function getLegalMoveSet(fen) {
    const set = new Set();
    if (typeof Chess === "undefined") return set;
    try {
      const g = new Chess(fen);
      for (const m of g.moves({ verbose: true })) {
        set.add(`${m.from}${m.to}${m.promotion || ""}`);
      }
    } catch {}
    return set;
  }

  function isLegalReply(fen, firstUci, replyUci) {
    if (!firstUci || !replyUci || typeof Chess === "undefined") return false;
    try {
      const g = new Chess(fen);
      const m1 = g.move({
        from: firstUci.slice(0, 2),
        to: firstUci.slice(2, 4),
        promotion: firstUci[4] ? firstUci[4].toLowerCase() : undefined
      });
      if (!m1) return false;
      const m2 = g.move({
        from: replyUci.slice(0, 2),
        to: replyUci.slice(2, 4),
        promotion: replyUci[4] ? replyUci[4].toLowerCase() : undefined
      });
      return Boolean(m2);
    } catch {
      return false;
    }
  }

  function uciToSan(fen, uciMove) {
    if (typeof Chess === "undefined" || !uciMove || uciMove.length < 4) return uciMove;
    try {
      const g = new Chess(fen);
      const m = g.move({
        from: uciMove.slice(0, 2),
        to: uciMove.slice(2, 4),
        promotion: uciMove[4] ? uciMove[4].toLowerCase() : undefined
      });
      return m ? m.san : uciMove;
    } catch {
      return uciMove;
    }
  }

  // Detect what move the player just played by matching previous FEN to current placement
  function detectPlayedMoveQuality(currState) {
    if (!lastTurnSnapshot || !humanAnalyzer || typeof Chess === "undefined") return;
    if (lastTurnSnapshot.placement === currState.placement) return;
    if (lastTurnSnapshot.turn === currState.turn) return;

    try {
      const g = new Chess(lastTurnSnapshot.fen);
      const legal = g.moves({ verbose: true });
      let played = null;

      for (const m of legal) {
        g.move(m);
        const afterPlacement = g.fen().split(/\s+/)[0];
        g.undo();
        if (afterPlacement === currState.placement) {
          played = {
            uci: `${m.from}${m.to}${m.promotion || ""}`,
            san: m.san
          };
          break;
        }
      }

      if (played) {
        const quality = humanAnalyzer.classifyPlayedMove(
          played.uci,
          lastTurnSnapshot.analysis,
          lastTurnSnapshot.bookData
        );
        if (quality) {
          overlay.renderMoveQuality({ ...quality, san: played.san });
        }
      }
    } catch {}

    lastTurnSnapshot = null;
  }

  function cancelPacingTimer() {
    if (pacingTimer) {
      clearTimeout(pacingTimer);
      pacingTimer = null;
    }
  }

  function ensureStreamPort() {
    if (streamPort) return streamPort;
    try {
      streamPort = chrome.runtime.connect({ name: "analysis-stream" });
      streamPort.onDisconnect.addListener(() => {
        streamPort = null;
      });
      streamPort.onMessage.addListener((msg) => {
        if (!activeStreamCtx || msg.requestId !== activeStreamCtx.reqId) return;
        if (msg.type === "STREAM_PROGRESS" || msg.type === "STREAM_FINAL") {
          handleAnalysisUpdate(activeStreamCtx, msg.analysis, msg.type === "STREAM_FINAL");
        }
      });
      return streamPort;
    } catch {
      streamPort = null;
      return null;
    }
  }

  // Strictly sanitize every arrow candidate against chess.js legal moves before rendering
  function sanitizeForOverlay(fen, analysis, bookData, humanInsight) {
    const legalSet = getLegalMoveSet(fen);
    if (legalSet.size === 0) return { analysis, bookData, humanInsight };

    const safeCandidates = (analysis?.candidates || [])
      .filter((c) => legalSet.has(c.move))
      .map((c) => ({
        ...c,
        ponder: c.ponder && isLegalReply(fen, c.move, c.ponder) ? c.ponder : null
      }));

    const safeBestMove =
      analysis?.bestMove && legalSet.has(analysis.bestMove)
        ? analysis.bestMove
        : safeCandidates[0]?.move || null;

    const safePonder =
      safeBestMove && analysis?.ponder && isLegalReply(fen, safeBestMove, analysis.ponder)
        ? analysis.ponder
        : safeCandidates[0]?.ponder || null;

    const safeAnalysis = analysis
      ? {
          ...analysis,
          bestMove: safeBestMove,
          ponder: safePonder,
          candidates: safeCandidates
        }
      : null;

    const safeBook = bookData
      ? {
          ...bookData,
          moves: (bookData.moves || []).filter((m) => legalSet.has(m.uci))
        }
      : null;

    const safeHuman = humanInsight
      ? {
          ...humanInsight,
          options: (humanInsight.options || [])
            .filter((o) => legalSet.has(o.uci))
            .map((o) => ({
              ...o,
              ponder: o.ponder && isLegalReply(fen, o.uci, o.ponder) ? o.ponder : null
            }))
        }
      : null;

    return { analysis: safeAnalysis, bookData: safeBook, humanInsight: safeHuman };
  }

  function handleAnalysisUpdate(ctx, rawAnalysis, isFinal) {
    if (ctx.reqId !== requestCounter || !rawAnalysis) return;
    ctx.latestAnalysis = rawAnalysis;

    let bookData = ctx.baseBookData;

    // Case A: Opponent ACCEPTED our gambit, stepped out of static book -> continue attacking
    if (
      bookData?.activeGambit?.status === "accepted" &&
      bookData.moves.length === 0 &&
      ctx.state.moves.length <= 12 &&
      rawAnalysis.bestMove
    ) {
      const followUpUci = rawAnalysis.bestMove;
      const followUpSan = uciToSan(ctx.state.fen, followUpUci);
      bookData = {
        ...bookData,
        moves: [
          {
            uci: followUpUci,
            san: followUpSan,
            name: `${bookData.activeGambit.name} Follow-Up`,
            category: "gambit",
            isGambitFollowUp: true,
            idea: `Press your accepted ${bookData.activeGambit.name} initiative with ${followUpSan}`
          }
        ]
      };
    }

    // Case B: Opponent DECLINED our gambit (or Gambits mode) -> scan for sneaky pivots
    const shouldHuntPivot =
      settings.openingsEnabled &&
      openingBook &&
      (Boolean(bookData?.declinedGambit) || settings.openingStyle === "gambit");

    if (shouldHuntPivot && rawAnalysis.candidates?.length > 0) {
      const sneaky = openingBook.scanSneakyTactics(ctx.state.fen, rawAnalysis.candidates, {
        huntAggressively: true
      });
      if (sneaky) {
        const existingMoves = bookData?.moves || [];
        if (!existingMoves.some((m) => m.uci === sneaky.uci)) {
          const pivotLabel = bookData?.declinedGambit
            ? `${bookData.declinedGambit.name} Declined → Sneaky Pivot`
            : bookData?.opening || "Tactical Gambit Hunt";
          bookData = {
            opening: pivotLabel,
            detectedOpening: bookData?.detectedOpening || pivotLabel,
            moves: [
              {
                uci: sneaky.uci,
                san: sneaky.san,
                name: `Sneaky Trap (${sneaky.san})`,
                category: "gambit",
                isGambitPivot: true,
                idea: `Opponent sidestepped initial gambit — pivot into ${sneaky.motifs.join(", ")}`
              },
              ...existingMoves
            ],
            allMoves: bookData?.allMoves || [],
            activeGambit: null,
            declinedGambit: bookData?.declinedGambit || null,
            sneakyPivot: sneaky
          };
        }
      }
    }

    let effectiveAnalysis = rawAnalysis;

    // If pure Engine Mode (or fallback when UCI history didn't sync), prevent repeating draws while winning
    if (humanAnalyzer?.selectNonRepeatingEngineCandidate && effectiveAnalysis?.candidates?.length > 1) {
      const { bestCand, avoidedRepetition } = humanAnalyzer.selectNonRepeatingEngineCandidate(
        ctx.state.fen,
        effectiveAnalysis.candidates,
        ctx.historyCtx
      );
      if (avoidedRepetition && bestCand) {
        effectiveAnalysis = {
          ...effectiveAnalysis,
          bestMove: bestCand.move,
          ponder: bestCand.ponder || null,
          pv: bestCand.pv || bestCand.move,
          scoreType: bestCand.scoreType,
          scoreValue: bestCand.scoreValue
        };
      }
    }

    let humanInsight = null;
    if (settings.humanModeEnabled && humanAnalyzer) {
      // Wait briefly for Maia-3 on intermediate Stockfish depths so arrows don't blink heuristic -> Maia
      if (settings.maiaEnabled && !ctx.maiaData && !ctx.maiaDone && !isFinal) {
        return;
      }

      humanInsight = humanAnalyzer.evaluateHumanPosition(
        ctx.state.fen,
        effectiveAnalysis,
        settings.humanRating,
        {
          openingsEnabled: settings.openingsEnabled,
          openingStyle: settings.openingStyle,
          moveList: ctx.state.moves,
          playerColor: ctx.targetColor,
          bookData,
          maiaData: ctx.maiaData || null,
          blunderGuardEnabled: settings.blunderGuardEnabled,
          historyCtx: ctx.historyCtx
        }
      );
    }

    const sanitized = sanitizeForOverlay(ctx.state.fen, effectiveAnalysis, bookData, humanInsight);

    // Save snapshot for zero-cost move-quality badge once player moves
    if (isFinal || !lastTurnSnapshot || lastTurnSnapshot.fen !== ctx.state.fen) {
      lastTurnSnapshot = {
        fen: ctx.state.fen,
        placement: ctx.state.placement,
        turn: ctx.state.turn,
        targetColor: ctx.targetColor,
        analysis: sanitized.analysis,
        bookData: sanitized.bookData
      };
    }

    if (isFinal) {
      chrome.storage.local
        .set({
          lastBookData: sanitized.bookData,
          lastHumanInsight: sanitized.humanInsight
        })
        .catch(() => {});
    }

    const renderSig = JSON.stringify({
      best: sanitized.analysis?.bestMove,
      score: Math.round((sanitized.analysis?.scoreValue || 0) / 15),
      human: (sanitized.humanInsight?.options || []).map((o) => `${o.uci}:${Math.round(o.probabilityPct)}`),
      book: (sanitized.bookData?.moves || []).map((m) => m.uci),
      src: sanitized.humanInsight?.engineSource || "sf"
    });

    const renderNow = () => {
      if (ctx.reqId !== requestCounter) return;
      if (ctx.hasRenderedOnce && ctx.lastRenderSig === renderSig) return;
      ctx.hasRenderedOnce = true;
      ctx.lastRenderSig = renderSig;

      const sourceTag =
        settings.humanModeEnabled && sanitized.humanInsight?.engineSource === "maia3"
          ? `🧠 Maia-3 ~${settings.humanRating}`
          : ctx.sideBadge;

      overlay.renderAnalysis({
        ...sanitized.analysis,
        fen: ctx.state.fen,
        turn: ctx.state.turn,
        humanInsight: sanitized.humanInsight,
        humanModeEnabled: settings.humanModeEnabled,
        showEngineInHumanMode: settings.showEngineInHumanMode,
        maxArrows: Number(settings.maxArrows) || 3,
        sideLabel: sourceTag,
        bookData: sanitized.bookData,
        openingResolver: openingBook
          ? (f, u) => openingBook.getOpeningInfoForMove(f, u)
          : null
      });
    };

    // Human-like pacing: on Human Mode, wait a complexity-scaled natural pause before first reveal
    if (
      settings.humanModeEnabled &&
      settings.humanPacingEnabled &&
      !ctx.hasRenderedOnce
    ) {
      const elapsed = Date.now() - ctx.startedAt;
      const targetDelay = sanitized.humanInsight?.pacingDelayMs || 700;
      const remaining = targetDelay - elapsed;

      if (remaining > 60) {
        cancelPacingTimer();
        overlay.renderThinking(ctx.sideBadge, "Thinking…");
        pacingTimer = setTimeout(() => {
          pacingTimer = null;
          renderNow();
        }, remaining);
        return;
      }
    }

    cancelPacingTimer();
    renderNow();
  }

  async function evaluateBoard() {
    if (isWholeGameRunning) return;

    if (!settings.extensionEnabled || !settings.analysisEnabled) {
      cancelPacingTimer();
      overlay.clear();
      return;
    }

    if (posUtils && !posUtils.isAnalyzablePage(window.location.hostname, window.location.pathname)) {
      cancelPacingTimer();
      overlay.destroy();
      return;
    }

    const state = extractBoardFen();
    if (!state) return;

    // Lightweight DOM signature short-circuit when nothing changed
    const boardSig = `${state.placement}|${state.turn}|${state.flipped}|${state.moves.length}`;
    if (boardSig !== lastObservedBoardSig) {
      lastObservedBoardSig = boardSig;
      detectPlayedMoveQuality(state);
    }

    attachScopedObserver(state.boardEl);
    overlay.setEvalBarEnabled(settings.evalBarEnabled);
    overlay.attach(state.boardEl, state.flipped);

    const targetColor = resolveTargetColor(state.flipped);
    const targetSideName = targetColor === "w" ? "White" : "Black";

    if (state.turn !== targetColor) {
      cancelPacingTimer();
      lastFullCacheKey = null;
      overlay.renderSideStatus(`Side: ${targetSideName} (Waiting…)`);
      return;
    }

    if (!isValidPosition(state.fen)) return;

    const historyCtx = buildHistoryContext(state, targetColor);

    // Scale Stockfish search depth intelligently in Human Mode to avoid wasting CPU
    const baseDepth = Math.max(10, Number(settings.depth) || 15);
    const effectiveDepth = settings.humanModeEnabled
      ? Math.min(baseDepth, settings.humanRating <= 1300 ? 10 : settings.humanRating <= 1800 ? 12 : 14)
      : baseDepth;

    const myOpeningsKey = Array.isArray(settings.myOpenings) ? settings.myOpenings.join(",") : "";
    const cacheKey = `${state.fen}|${state.moves.length}|${historyCtx.repSig}|${settings.humanModeEnabled}|${settings.humanRating}|${settings.maiaEnabled}|${settings.showEngineInHumanMode}|${settings.blunderGuardEnabled}|${settings.openingsEnabled}|${settings.openingStyle}|${settings.maxArrows}|${myOpeningsKey}|${effectiveDepth}`;
    if (cacheKey === lastFullCacheKey) return;
    lastFullCacheKey = cacheKey;

    cancelPacingTimer();

    const baseBookData =
      settings.openingsEnabled && openingBook
        ? openingBook.lookupBook(
            state.fen,
            settings.openingStyle,
            state.moves,
            targetColor,
            settings.myOpenings
          )
        : null;

    const reqId = ++requestCounter;
    const sideBadge = settings.humanModeEnabled
      ? `${targetSideName} · Human ~${settings.humanRating}`
      : `Side: ${targetSideName}`;

    overlay.renderThinking(sideBadge, settings.humanModeEnabled ? "Thinking…" : "…");

    const ctx = {
      reqId,
      state,
      targetColor,
      sideBadge,
      baseBookData,
      historyCtx,
      maiaData: null,
      maiaDone: !(settings.humanModeEnabled && settings.maiaEnabled),
      latestAnalysis: null,
      startedAt: Date.now(),
      hasRenderedOnce: false,
      lastRenderSig: null
    };
    activeStreamCtx = ctx;

    // Fire Maia-3 local ONNX inference in parallel when Human Mode + Maia enabled
    if (settings.humanModeEnabled && settings.maiaEnabled) {
      chrome.runtime
        .sendMessage({
          type: "MAIA_EVALUATE",
          fen: state.fen,
          eloSelf: settings.humanRating,
          eloOppo: settings.humanRating,
          topK: 8
        })
        .then((res) => {
          if (reqId !== requestCounter) return;
          ctx.maiaDone = true;
          if (res?.success && res.maia) {
            ctx.maiaData = res.maia;
            if (ctx.latestAnalysis) {
              handleAnalysisUpdate(ctx, ctx.latestAnalysis, true);
            } else if (!settings.blunderGuardEnabled) {
              handleAnalysisUpdate(
                ctx,
                {
                  bestMove: res.maia.topMoves[0]?.uci || null,
                  scoreType: "cp",
                  scoreValue: Math.round((res.maia.expectedScore - 0.5) * 400),
                  depth: 1,
                  candidates: []
                },
                false
              );
            }
          } else if (ctx.latestAnalysis) {
            handleAnalysisUpdate(ctx, ctx.latestAnalysis, true);
          }
        })
        .catch(() => {
          if (reqId !== requestCounter) return;
          ctx.maiaDone = true;
          if (ctx.latestAnalysis) {
            handleAnalysisUpdate(ctx, ctx.latestAnalysis, true);
          }
        });
    }

    const needMultiPv =
      settings.humanModeEnabled ||
      settings.openingsEnabled ||
      Boolean(baseBookData?.declinedGambit) ||
      Boolean(historyCtx.repSig);

    // Start streaming Stockfish evaluation with full UCI move history for native repetition awareness
    const port = ensureStreamPort();
    if (port) {
      try {
        port.postMessage({
          type: "START_STREAM",
          requestId: reqId,
          fen: state.fen,
          uciMoves: historyCtx.uciMoves,
          repSig: historyCtx.repSig,
          depth: effectiveDepth,
          maxTimeMs: 2500,
          multiPv: needMultiPv ? 5 : 1,
          includeShallow: true
        });
        return;
      } catch {
        streamPort = null;
      }
    }

    // One-shot fallback if port unavailable
    try {
      const response = await chrome.runtime.sendMessage({
        type: "ANALYZE_FEN",
        fen: state.fen,
        uciMoves: historyCtx.uciMoves,
        repSig: historyCtx.repSig,
        depth: effectiveDepth,
        maxTimeMs: 2500,
        multiPv: needMultiPv ? 5 : 1
      });
      if (reqId === requestCounter && response?.success && response.analysis) {
        handleAnalysisUpdate(ctx, response.analysis, true);
      }
    } catch {}
  }

  async function runWholeGameHumanAnalysis() {
    if (isWholeGameRunning) return { success: false, error: "Analysis already in progress" };
    if (typeof Chess === "undefined" || !humanAnalyzer) {
      return { success: false, error: "Chess engine helper not loaded" };
    }

    const moves = extractMoveList();
    if (moves.length === 0) {
      return { success: false, error: "No moves found on this page to analyze" };
    }

    const boardEl = findBoard();
    const flipped = boardEl ? isBoardFlipped(boardEl) : false;
    const targetColor = resolveTargetColor(flipped);
    const sideLabel = targetColor === "w" ? "White" : "Black";

    isWholeGameRunning = true;
    const replay = new Chess();
    const targetPlies = [];

    for (let i = 0; i < moves.length; i++) {
      const fenBefore = replay.fen();
      const turnBefore = replay.turn();
      const moveObj = replay.move(moves[i], { sloppy: true });
      if (!moveObj) break;

      if (turnBefore === targetColor) {
        targetPlies.push({
          moveNumber: Math.floor(i / 2) + 1,
          fen: fenBefore,
          playedUci: `${moveObj.from}${moveObj.to}${moveObj.promotion || ""}`,
          playedSan: moveObj.san
        });
      }
    }

    if (targetPlies.length === 0) {
      isWholeGameRunning = false;
      return { success: false, error: `No moves played by ${sideLabel} yet` };
    }

    const evaluatedRecords = [];
    const reviewDepth = Math.max(10, Math.min(13, settings.depth));

    try {
      for (let i = 0; i < targetPlies.length; i++) {
        const item = targetPlies[i];
        await chrome.storage.local.set({
          wholeGameProgress: {
            running: true,
            current: i + 1,
            total: targetPlies.length,
            side: sideLabel
          }
        });

        const [res, maiaRes] = await Promise.all([
          chrome.runtime.sendMessage({
            type: "ANALYZE_FEN",
            fen: item.fen,
            depth: reviewDepth,
            maxTimeMs: 420,
            multiPv: 4,
            silent: true
          }),
          settings.maiaEnabled
            ? chrome.runtime
                .sendMessage({
                  type: "MAIA_EVALUATE",
                  fen: item.fen,
                  eloSelf: settings.humanRating,
                  eloOppo: settings.humanRating,
                  topK: 5
                })
                .catch(() => null)
            : Promise.resolve(null)
        ]);

        if (res?.success && res.analysis) {
          const candidates = res.analysis.candidates || [];
          const topCand = candidates[0];
          const topCp = topCand
            ? topCand.scoreType === "mate"
              ? topCand.scoreValue > 0
                ? 10000
                : -10000
              : topCand.scoreValue
            : 0;

          const matchedCand = candidates.find((c) => c.move === item.playedUci);
          let playedCpLoss = 0;

          if (matchedCand) {
            const matchedCp =
              matchedCand.scoreType === "mate"
                ? matchedCand.scoreValue > 0
                  ? 10000
                  : -10000
                : matchedCand.scoreValue;
            playedCpLoss = Math.max(0, topCp - matchedCp);
          } else {
            const afterGame = new Chess(item.fen);
            afterGame.move({
              from: item.playedUci.slice(0, 2),
              to: item.playedUci.slice(2, 4),
              promotion: item.playedUci[4]
            });
            const afterRes = await chrome.runtime.sendMessage({
              type: "ANALYZE_FEN",
              fen: afterGame.fen(),
              depth: Math.max(9, reviewDepth - 2),
              maxTimeMs: 300,
              multiPv: 1,
              silent: true
            });
            if (afterRes?.success && afterRes.analysis) {
              const oppCp =
                afterRes.analysis.scoreType === "mate"
                  ? afterRes.analysis.scoreValue > 0
                    ? 10000
                    : -10000
                  : afterRes.analysis.scoreValue;
              playedCpLoss = Math.max(0, topCp - -oppCp);
            }
          }

          evaluatedRecords.push({
            ...item,
            analysis: res.analysis,
            maiaData: maiaRes?.success ? maiaRes.maia : null,
            bestUci: res.analysis.bestMove,
            bestSan: uciToSan(item.fen, res.analysis.bestMove),
            playedCpLoss
          });
        }
      }

      const report = humanAnalyzer.summarizeWholeGame(
        evaluatedRecords,
        settings.humanRating,
        sideLabel
      );

      await chrome.storage.local.set({
        wholeGameProgress: { running: false },
        lastWholeGameReport: { ...report, timestamp: Date.now() }
      });

      return { success: true, report };
    } finally {
      isWholeGameRunning = false;
      lastFullCacheKey = null;
      evaluateBoard();
    }
  }

  function scheduleEvaluation() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(evaluateBoard, 130);
  }

  // Scope MutationObserver to board + move list instead of observing clock ticks across document.body
  function attachScopedObserver(boardEl) {
    if (!domObserver) return;
    const moveContainer = findMoveListContainer();
    const desired = [boardEl, moveContainer].filter(Boolean);
    const needsRebind =
      desired.length > 0 &&
      (desired.some((el) => !observedTargets.has(el)) || observedTargets.has(document.body));

    if (!needsRebind) return;

    domObserver.disconnect();
    observedTargets.clear();
    for (const target of desired) {
      domObserver.observe(target, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "style", "orientation"]
      });
      observedTargets.add(target);
    }
  }

  async function bootstrap() {
    try {
      const res = await chrome.runtime.sendMessage({ type: "GET_SETTINGS" });
      if (res?.settings) {
        settings = { ...settings, ...res.settings };
      }
    } catch {}

    domObserver = new MutationObserver(scheduleEvaluation);
    const initialBoard = findBoard();
    if (initialBoard) {
      attachScopedObserver(initialBoard);
    } else {
      domObserver.observe(document.body, { childList: true, subtree: true });
      observedTargets.add(document.body);
    }

    // Fallback shortcut inside page in case Chrome command key isn't focused
    window.addEventListener("keydown", (e) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "a") {
        e.preventDefault();
        chrome.storage.local.set({ analysisEnabled: !settings.analysisEnabled }).catch(() => {});
      }
    });

    setInterval(evaluateBoard, 750);
    evaluateBoard();
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type === "SETTINGS_CHANGED" && msg.settings) {
      settings = { ...settings, ...msg.settings };

      if (!settings.extensionEnabled) {
        cancelPacingTimer();
        chrome.runtime.sendMessage({ type: "STOP_ANALYSIS" }).catch(() => {});
        overlay.destroy();
        lastFullCacheKey = null;
        return false;
      }

      overlay.setEvalBarEnabled(settings.evalBarEnabled);
      overlay.setVisible(settings.analysisEnabled);
      if (settings.analysisEnabled) {
        lastFullCacheKey = null;
        evaluateBoard();
      }
      return false;
    }

    if (msg.type === "ANALYZE_WHOLE_GAME") {
      runWholeGameHumanAnalysis().then(sendResponse);
      return true;
    }

    return false;
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }
})();
