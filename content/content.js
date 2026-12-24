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
    openingsEnabled: true,
    openingStyle: "all"
  };

  let cachedBoard = null;
  let lastFullFen = null;
  let requestCounter = 0;
  let debounceTimer = null;
  let isWholeGameRunning = false;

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
    const containerSelectors =
      platform === "lichess"
        ? ["rm6", "l4x", ".tview2", ".moves", ".analyse__moves", ".round__app"]
        : [
            "wc-simple-move-list",
            "wc-move-list",
            ".move-list",
            "vertical-move-list",
            '[class*="move-list"]'
          ];

    let container = null;
    for (const sel of containerSelectors) {
      container = document.querySelector(sel);
      if (container) break;
    }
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

  function detectCastlingRights(placement, moves) {
    let wK = true, wQ = true, bK = true, bQ = true;

    for (let i = 0; i < moves.length; i++) {
      const san = moves[i];
      const whiteMove = i % 2 === 0;
      if (san.startsWith("O-O")) {
        if (whiteMove) { wK = false; wQ = false; }
        else { bK = false; bQ = false; }
      } else if (san.startsWith("K")) {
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

  function detectEnPassant(turn, moves) {
    if (moves.length === 0) return "-";
    const lastMove = moves[moves.length - 1];
    const match = lastMove.match(/^([a-h])([45])$/);
    if (!match) return "-";
    const file = match[1];
    const rank = parseInt(match[2], 10);
    if (turn === "w" && rank === 5) return `${file}6`;
    if (turn === "b" && rank === 4) return `${file}3`;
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
    const ep = detectEnPassant(turn, moves);
    const fullmove = Math.max(1, Math.floor(moves.length / 2) + 1);

    const fen = `${placement} ${turn} ${castling} ${ep} 0 ${fullmove}`;
    return { fen, placement, turn, flipped, boardEl, moves };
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

  async function evaluateBoard() {
    if (isWholeGameRunning) return;

    if (!settings.extensionEnabled || !settings.analysisEnabled) {
      overlay.clear();
      return;
    }

    if (posUtils && !posUtils.isAnalyzablePage(window.location.hostname, window.location.pathname)) {
      overlay.destroy();
      return;
    }

    const state = extractBoardFen();
    if (!state) return;

    overlay.attach(state.boardEl, state.flipped);

    const targetColor = resolveTargetColor(state.flipped);
    const targetSideName = targetColor === "w" ? "White" : "Black";

    if (state.turn !== targetColor) {
      lastFullFen = null;
      overlay.renderSideStatus(`Side: ${targetSideName} (Waiting…)`);
      return;
    }

    if (!isValidPosition(state.fen)) return;

    const effectiveDepth = Math.max(10, Number(settings.depth) || 15);
    const cacheKey = `${state.fen}|${state.moves.length}|${settings.humanModeEnabled}|${settings.humanRating}|${settings.openingsEnabled}|${settings.openingStyle}|${effectiveDepth}`;
    if (cacheKey === lastFullFen) return;
    lastFullFen = cacheKey;

    let bookData =
      settings.openingsEnabled && openingBook
        ? openingBook.lookupBook(state.fen, settings.openingStyle, state.moves, targetColor)
        : null;

    const reqId = ++requestCounter;
    const sideBadge = settings.humanModeEnabled
      ? `${targetSideName} · Human ~${settings.humanRating}`
      : `Side: ${targetSideName}`;

    overlay.renderThinking(sideBadge);

    const needMultiPv =
      settings.humanModeEnabled ||
      settings.openingsEnabled ||
      Boolean(bookData?.declinedGambit);

    try {
      const response = await chrome.runtime.sendMessage({
        type: "ANALYZE_FEN",
        fen: state.fen,
        depth: effectiveDepth,
        maxTimeMs: 2500,
        multiPv: needMultiPv ? 5 : 1
      });

      if (reqId !== requestCounter || !response?.success || !response.analysis) return;

      // Case A: Opponent ACCEPTED our gambit, and we stepped out of static book -> continue attacking
      if (
        bookData?.activeGambit?.status === "accepted" &&
        bookData.moves.length === 0 &&
        state.moves.length <= 12 &&
        response.analysis.bestMove
      ) {
        const followUpUci = response.analysis.bestMove;
        const followUpSan = uciToSan(state.fen, followUpUci);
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

      // Case B: Opponent DECLINED/DEVIATED from our gambit (or Gambits mode is active) ->
      // Dynamically scan Stockfish MultiPV candidates for a sneaky trap, sacrifice, or secondary pawn gambit
      const shouldHuntPivot =
        settings.openingsEnabled &&
        openingBook &&
        (Boolean(bookData?.declinedGambit) || settings.openingStyle === "gambit");

      if (shouldHuntPivot && response.analysis.candidates?.length > 0) {
        const sneaky = openingBook.scanSneakyTactics(state.fen, response.analysis.candidates, {
          huntAggressively: true
        });

        if (sneaky) {
          const existingMoves = bookData?.moves || [];
          const alreadyListed = existingMoves.some((m) => m.uci === sneaky.uci);

          if (!alreadyListed) {
            const pivotLabel = bookData?.declinedGambit
              ? `${bookData.declinedGambit.name} Declined → Sneaky Pivot`
              : bookData?.opening || "Tactical Gambit Hunt";

            bookData = {
              opening: pivotLabel,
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

      await chrome.storage.local.set({ lastBookData: bookData });

      let humanInsight = null;
      if (settings.humanModeEnabled && humanAnalyzer) {
        humanInsight = humanAnalyzer.evaluateHumanPosition(
          state.fen,
          response.analysis,
          settings.humanRating,
          {
            openingsEnabled: settings.openingsEnabled,
            openingStyle: settings.openingStyle,
            moveList: state.moves,
            playerColor: targetColor,
            bookData
          }
        );
        await chrome.storage.local.set({ lastHumanInsight: humanInsight });
      }

      overlay.renderAnalysis({
        ...response.analysis,
        humanInsight,
        sideLabel: sideBadge,
        bookData
      });
    } catch {
      // Service worker reloading or tab navigating
    }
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
    const reviewDepth = Math.max(10, Math.min(14, settings.depth));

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

        const res = await chrome.runtime.sendMessage({
          type: "ANALYZE_FEN",
          fen: item.fen,
          depth: reviewDepth,
          maxTimeMs: 400,
          multiPv: 4,
          silent: true
        });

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
            bestUci: res.analysis.bestMove,
            bestSan: topCand ? topCand.move : res.analysis.bestMove,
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
      lastFullFen = null;
      evaluateBoard();
    }
  }

  function scheduleEvaluation() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(evaluateBoard, 150);
  }

  async function bootstrap() {
    try {
      const res = await chrome.runtime.sendMessage({ type: "GET_SETTINGS" });
      if (res?.settings) {
        settings = { ...settings, ...res.settings };
      }
    } catch {}

    const observer = new MutationObserver(scheduleEvaluation);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "style", "orientation"]
    });

    setInterval(evaluateBoard, 600);
    evaluateBoard();
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type === "SETTINGS_CHANGED" && msg.settings) {
      settings = { ...settings, ...msg.settings };

      if (!settings.extensionEnabled) {
        chrome.runtime.sendMessage({ type: "STOP_ANALYSIS" }).catch(() => {});
        overlay.destroy();
        lastFullFen = null;
        return false;
      }

      overlay.setVisible(settings.analysisEnabled);
      if (settings.analysisEnabled) {
        lastFullFen = null;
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
