(function (global) {
  "use strict";

  const PIECE_NAMES = {
    p: "pawn",
    n: "knight",
    b: "bishop",
    r: "rook",
    q: "queen",
    k: "king"
  };

  const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

  function getRepetitionKey(fen) {
    return String(fen || "").trim().split(/\s+/).slice(0, 4).join(" ");
  }

  function toCentipawns(scoreType, scoreValue) {
    if (scoreType === "mate") {
      return scoreValue > 0 ? 10000 - scoreValue * 10 : -10000 - scoreValue * 10;
    }
    return Number(scoreValue) || 0;
  }

  function getRatingProfile(rating) {
    const elo = Math.max(600, Math.min(2800, Number(rating) || 1200));
    if (elo <= 850) {
      return {
        elo,
        label: "Beginner",
        blunderGuardCp: 240,
        maxAcceptableLoss: 195,
        intuitionBonus: 65,
        pacingBaseMs: 950
      };
    }
    if (elo <= 1150) {
      return {
        elo,
        label: "Casual Club",
        blunderGuardCp: 190,
        maxAcceptableLoss: 140,
        intuitionBonus: 50,
        pacingBaseMs: 850
      };
    }
    if (elo <= 1450) {
      return {
        elo,
        label: "Intermediate",
        blunderGuardCp: 145,
        maxAcceptableLoss: 95,
        intuitionBonus: 36,
        pacingBaseMs: 750
      };
    }
    if (elo <= 1850) {
      return {
        elo,
        label: "Tournament",
        blunderGuardCp: 100,
        maxAcceptableLoss: 55,
        intuitionBonus: 22,
        pacingBaseMs: 650
      };
    }
    if (elo <= 2200) {
      return {
        elo,
        label: "Expert",
        blunderGuardCp: 65,
        maxAcceptableLoss: 28,
        intuitionBonus: 12,
        pacingBaseMs: 550
      };
    }
    return {
      elo,
      label: "Master",
      blunderGuardCp: 40,
      maxAcceptableLoss: 15,
      intuitionBonus: 5,
      pacingBaseMs: 450
    };
  }

  function isPassedPawn(boardGrid, fromSquare, color) {
    const col = fromSquare.charCodeAt(0) - 97;
    const rank = parseInt(fromSquare[1], 10);
    const row = 8 - rank;
    const enemyColor = color === "w" ? "b" : "w";

    const startRow = color === "w" ? row - 1 : row + 1;
    const endRow = color === "w" ? 0 : 7;
    const step = color === "w" ? -1 : 1;

    for (let r = startRow; color === "w" ? r >= endRow : r <= endRow; r += step) {
      for (let c = Math.max(0, col - 1); c <= Math.min(7, col + 1); c++) {
        const cell = boardGrid[r]?.[c];
        if (cell && cell.type === "p" && cell.color === enemyColor) {
          return false;
        }
      }
    }
    return true;
  }

  function isKnightOutpost(boardGrid, toSq, moverColor) {
    const col = toSq.charCodeAt(0) - 97;
    const rank = parseInt(toSq[1], 10);
    const relRank = moverColor === "w" ? rank : 9 - rank;
    if (relRank < 4 || relRank > 6) return false;

    const enemyColor = moverColor === "w" ? "b" : "w";
    const row = 8 - rank;

    // Supported by friendly pawn
    const ownPawnRow = moverColor === "w" ? row + 1 : row - 1;
    const supported =
      (boardGrid[ownPawnRow]?.[col - 1]?.type === "p" &&
        boardGrid[ownPawnRow]?.[col - 1]?.color === moverColor) ||
      (boardGrid[ownPawnRow]?.[col + 1]?.type === "p" &&
        boardGrid[ownPawnRow]?.[col + 1]?.color === moverColor);
    if (!supported) return false;

    // No enemy pawn on adjacent files ahead that can kick it
    const step = moverColor === "w" ? -1 : 1;
    for (let r = row + step; r >= 0 && r < 8; r += step) {
      for (const dc of [-1, 1]) {
        const cell = boardGrid[r]?.[col + dc];
        if (cell && cell.type === "p" && cell.color === enemyColor) {
          return false;
        }
      }
    }
    return true;
  }

  function isOpenFileForRook(boardGrid, col, moverColor) {
    let ownPawns = 0;
    let enemyPawns = 0;
    for (let r = 0; r < 8; r++) {
      const cell = boardGrid[r]?.[col];
      if (cell && cell.type === "p") {
        if (cell.color === moverColor) ownPawns++;
        else enemyPawns++;
      }
    }
    if (ownPawns === 0 && enemyPawns === 0) return "open";
    if (ownPawns === 0 && enemyPawns > 0) return "semi-open";
    return null;
  }

  // Deterministic No-LLM Positional Diff Coach
  function inspectMoveFeatures(fen, uciMove, bookLookup, evalContext = null) {
    if (typeof Chess === "undefined" || !uciMove || uciMove.length < 4) {
      return {
        san: uciMove,
        tags: [],
        positionalNote: "Active piece move",
        humanIntuitionScore: 0,
        isPromotion: false,
        isLegal: false
      };
    }

    try {
      const game = new Chess(fen);
      const boardBefore = game.board();
      const turnColor = game.turn();
      const fullmove = parseInt(fen.split(/\s+/)[5] || "1", 10);
      const fromSq = uciMove.slice(0, 2);
      const toSq = uciMove.slice(2, 4);

      const pieceBefore = game.get(fromSq);
      const wasPassedPawn =
        pieceBefore?.type === "p" && isPassedPawn(boardBefore, fromSq, turnColor);

      const moveObj = game.move({
        from: fromSq,
        to: toSq,
        promotion: uciMove[4] ? uciMove[4].toLowerCase() : undefined
      });

      if (!moveObj) {
        return {
          san: uciMove,
          tags: [],
          positionalNote: "",
          humanIntuitionScore: 0,
          isPromotion: false,
          isLegal: false
        };
      }

      const boardAfter = game.board();
      const tags = [];
      const positionalNotes = [];
      let humanIntuitionScore = 0;
      const isPromotion = moveObj.flags.includes("p");
      const toCol = toSq.charCodeAt(0) - 97;
      const destRank = parseInt(toSq[1], 10);
      const relRank = turnColor === "w" ? destRank : 9 - destRank;

      const matchedBook = bookLookup?.moves?.find((m) => m.uci === uciMove);
      if (matchedBook) {
        tags.push(matchedBook.name);
        positionalNotes.push(`${matchedBook.name}: ${matchedBook.idea}`);
        humanIntuitionScore +=
          matchedBook.isGambitFollowUp || matchedBook.isGambitPivot
            ? 2.8
            : matchedBook.category === "gambit"
            ? 2.0
            : 1.5;
      }

      if (global.ChessOpeningBook?.detectTacticalMotifs) {
        const motifs = global.ChessOpeningBook.detectTacticalMotifs(fen, uciMove, evalContext);
        for (const motif of motifs) {
          tags.push(motif);
          positionalNotes.push(`Tactic — ${motif}`);
          humanIntuitionScore +=
            motif.startsWith("!!") || motif.includes("trap") ? 3.2 : 2.1;
        }
      }

      if (moveObj.san.includes("#")) {
        tags.push("checkmate");
        positionalNotes.unshift("Delivers immediate checkmate");
        humanIntuitionScore += 500;
      } else if (moveObj.san.includes("+")) {
        tags.push("forcing check");
        positionalNotes.push("Gives a forcing check, seizing initiative");
        humanIntuitionScore += 1.0;
      }

      if (isPromotion) {
        const promoName = PIECE_NAMES[moveObj.promotion] || "queen";
        tags.push(`promotes to ${promoName}`);
        positionalNotes.push(`Promotes pawn to a ${promoName} for decisive material gain`);
        humanIntuitionScore += 4.5;
      } else if (moveObj.piece === "p") {
        if (wasPassedPawn) {
          tags.push(relRank >= 6 ? "pushes passed pawn" : "advances passer");
          positionalNotes.push(
            relRank === 7
              ? "Pushes passed pawn to the 7th rank, tying down enemy pieces"
              : "Advances passed pawn to create a long-term promotion threat"
          );
          humanIntuitionScore += relRank >= 6 ? 2.6 : 1.5;
        } else if (["d4", "d5", "e4", "e5"].includes(toSq) && fullmove <= 14) {
          tags.push("claims center");
          positionalNotes.push(`Seizes central space on ${toSq} and opens lines for bishops`);
          humanIntuitionScore += 0.9;
        } else if (["c4", "c5", "f4", "f5"].includes(toSq) && fullmove >= 5) {
          tags.push("pawn break");
          positionalNotes.push(`Prepares a flank pawn break on ${toSq} to challenge the center`);
          humanIntuitionScore += 0.7;
        } else if ((toSq === "h3" || toSq === "h6" || toSq === "g3" || toSq === "g6") && fullmove >= 8) {
          tags.push("king luft / prophylaxis");
          positionalNotes.push("Creates king breathing room (luft) and restricts enemy jumps");
          humanIntuitionScore += 0.3;
        }
      }

      if (moveObj.flags.includes("k") || moveObj.flags.includes("q")) {
        tags.push("castles");
        positionalNotes.push("Tucks the king to safety and activates the rook toward the center");
        humanIntuitionScore += 1.4;
      }

      if (moveObj.piece === "n") {
        if (isKnightOutpost(boardAfter, toSq, turnColor)) {
          tags.push("knight outpost");
          positionalNotes.push(`Plants a dominant knight outpost on ${toSq} that enemy pawns cannot kick`);
          humanIntuitionScore += 1.6;
        } else if (!matchedBook && fullmove <= 12 && (fromSq[1] === "1" || fromSq[1] === "8")) {
          tags.push("develops knight");
          positionalNotes.push(`Develops the knight toward the center on ${toSq}`);
          humanIntuitionScore += 1.0;
        }
      }

      if (moveObj.piece === "b") {
        if (["g2", "b2", "g7", "b7"].includes(toSq)) {
          tags.push("fianchetto bishop");
          positionalNotes.push(`Fianchettoes the bishop on ${toSq} to pressure the long diagonal`);
          humanIntuitionScore += 0.9;
        } else if (!matchedBook && fullmove <= 12 && (fromSq[1] === "1" || fromSq[1] === "8")) {
          tags.push("develops bishop");
          positionalNotes.push(`Activates the bishop along an open diagonal (${toSq})`);
          humanIntuitionScore += 0.9;
        }
      }

      if (moveObj.piece === "r") {
        const fileState = isOpenFileForRook(boardAfter, toCol, turnColor);
        if (relRank === 7) {
          tags.push("rook on 7th");
          positionalNotes.push(`Invades the 7th rank on ${toSq}, targeting pawns and restricting the enemy king`);
          humanIntuitionScore += 1.6;
        } else if (fileState) {
          tags.push(`claims ${fileState} file`);
          positionalNotes.push(`Places the rook on the ${fileState} ${toSq[0]}-file for long-term pressure`);
          humanIntuitionScore += 1.1;
        }
      }

      if (moveObj.flags.includes("c") || moveObj.flags.includes("e")) {
        const capturedName = PIECE_NAMES[moveObj.captured] || "piece";
        tags.push(`captures ${capturedName}`);
        if (positionalNotes.length === 0) {
          positionalNotes.push(`Captures the ${capturedName} on ${toSq} to simplify or win material`);
        }
        humanIntuitionScore += 1.2;
      }

      if (positionalNotes.length === 0) {
        const pName = PIECE_NAMES[moveObj.piece] || "piece";
        tags.push(`improves ${pName}`);
        positionalNotes.push(`Improves ${pName} coordination and flexibility on ${toSq}`);
      }

      return {
        san: moveObj.san,
        piece: moveObj.piece,
        from: moveObj.from,
        to: moveObj.to,
        tags,
        positionalNote: positionalNotes[0],
        extraNotes: positionalNotes.slice(1, 3),
        humanIntuitionScore,
        isPromotion,
        wasPassedPawn,
        bookEntry: matchedBook || null,
        isLegal: true
      };
    } catch {
      return {
        san: uciMove,
        tags: [],
        positionalNote: "",
        humanIntuitionScore: 0,
        isPromotion: false,
        isLegal: false
      };
    }
  }

  // Horizon Gap tag: compares shallow (d2-3) intuition against deep Stockfish truth
  function computeHorizonTag(uciMove, deepCpLoss, shallowCandidates, deepTopCp) {
    if (!Array.isArray(shallowCandidates) || shallowCandidates.length === 0) return null;
    const shallowTop = shallowCandidates[0];
    const shallowTopCp = toCentipawns(shallowTop.scoreType, shallowTop.scoreValue);
    const matchedShallow = shallowCandidates.find((c) => c.move === uciMove);

    if (matchedShallow) {
      const shallowCp = toCentipawns(matchedShallow.scoreType, matchedShallow.scoreValue);
      const shallowLoss = Math.max(0, shallowTopCp - shallowCp);
      if (shallowLoss <= 35 && deepCpLoss >= 140) {
        return { id: "tempting-trap", label: "Tempting Trap", warning: true };
      }
      if (shallowLoss <= 45 && deepCpLoss <= 55) {
        return { id: "human-friendly", label: "Natural Intuition", warning: false };
      }
    } else if (deepCpLoss <= 15 && Math.abs(deepTopCp - shallowTopCp) >= 85) {
      return { id: "computer-only", label: "Deep Engine Idea", warning: false };
    }
    return null;
  }

  // Fast CCT (Checks, Captures, Threats) & natural development scan for heuristic fallback
  function generateNaturalCctMoves(fen, existingSet) {
    if (typeof Chess === "undefined") return [];
    try {
      const game = new Chess(fen);
      const legal = game.moves({ verbose: true });
      const extras = [];

      for (const m of legal) {
        const uci = `${m.from}${m.to}${m.promotion || ""}`;
        if (existingSet.has(uci)) continue;

        let priority = 0;
        if (m.flags.includes("k") || m.flags.includes("q")) priority += 3;
        if (m.captured) priority += 2 + (PIECE_VALUES[m.captured] || 1) * 0.2;
        if (m.san.includes("+")) priority += 2;
        if (["n", "b"].includes(m.piece) && (m.from[1] === "1" || m.from[1] === "8")) priority += 1.5;

        if (priority >= 2) {
          extras.push({ uci, san: m.san, priority });
        }
      }

      extras.sort((a, b) => b.priority - a.priority);
      return extras.slice(0, 4);
    } catch {
      return [];
    }
  }

  // Compute human-like pacing delay (ms) based on position difficulty / complexity
  function computeHumanPacingMs({
    fen,
    maiaData,
    analysis,
    bookData,
    rating,
    plyCount = 0
  }) {
    const profile = getRatingProfile(rating);

    // 1. In clear opening book (first 8 plies) -> snappy recall (220-420ms)
    if (bookData?.moves?.length > 0 && plyCount <= 8) {
      return Math.round(240 + Math.random() * 180);
    }

    // 2. Check legal move count & forced single move -> instant
    let legalCount = maiaData?.legalMoveCount || 20;
    let inCheck = false;
    if (typeof Chess !== "undefined") {
      try {
        const g = new Chess(fen);
        legalCount = g.moves().length;
        inCheck = g.in_check();
      } catch {}
    }
    if (legalCount <= 1) return 120;

    let difficulty = 0.45; // 0 (trivial) .. 1 (very sharp/complex)

    if (maiaData?.topMoves?.length >= 2) {
      const top1 = maiaData.topMoves[0].probability || 0;
      const top2 = maiaData.topMoves[1].probability || 0;
      const gap = top1 - top2;

      if (top1 >= 0.72) {
        // Obvious recapture or forced natural move
        difficulty = 0.12;
      } else {
        // High policy entropy or tight race between top 2 human choices -> harder decision
        difficulty = Math.min(
          1,
          0.35 + (maiaData.normalizedEntropy || 0.4) * 0.55 + (gap < 0.1 ? 0.22 : 0)
        );
      }
    } else if (analysis?.candidates?.length >= 2) {
      const cp1 = toCentipawns(analysis.candidates[0].scoreType, analysis.candidates[0].scoreValue);
      const cp2 = toCentipawns(analysis.candidates[1].scoreType, analysis.candidates[1].scoreValue);
      const gap = Math.abs(cp1 - cp2);
      // Narrow gap or big tactical swing means harder human calculation
      difficulty = gap > 220 ? 0.8 : gap < 25 ? 0.65 : 0.4;
    }

    if (inCheck) difficulty = Math.min(1, difficulty + 0.15);

    // Trivial: ~350-600ms; Moderate: ~900-1700ms; Difficult/Complex: ~1800-3400ms
    const scaled = profile.pacingBaseMs * (0.45 + difficulty * 3.1);
    const jitter = (Math.random() - 0.5) * 320;
    return Math.max(180, Math.min(3600, Math.round(scaled + jitter)));
  }

  // Detect if playing uciMove triggers a 3-fold draw, repeats a prior position, or lets the opponent dodge into a repetition loop
  function analyzeMoveRepetition(fen, uciMove, historyCtx) {
    const empty = {
      directThreefold: false,
      allowsOppThreefold: false,
      directRepeat: false,
      allowsOppPingPong: false,
      isSameAsLastOwnMove: false,
      countAfter: 0
    };
    if (!historyCtx || !historyCtx.positionCounts || historyCtx.positionCounts.size === 0) {
      return empty;
    }
    if (typeof Chess === "undefined" || !uciMove || uciMove.length < 4) return empty;

    const { positionCounts, currentKey, currentRepeatCount = 1, lastOwnUci = null } = historyCtx;
    const isSameAsLastOwnMove = Boolean(lastOwnUci && uciMove === lastOwnUci);

    try {
      const g = new Chess(fen);
      const m = g.move({
        from: uciMove.slice(0, 2),
        to: uciMove.slice(2, 4),
        promotion: uciMove[4] ? uciMove[4].toLowerCase() : undefined
      });
      if (!m) return empty;
      if (g.in_checkmate()) return empty; // Checkmate beats any repetition!

      const afterKey = getRepetitionKey(g.fen());
      const countAfter = positionCounts.get(afterKey) || 0;
      const directThreefold = countAfter >= 2;
      const directRepeat = countAfter >= 1;

      let allowsOppThreefold = false;
      let allowsOppPingPong = false;

      // Only scan opponent replies when we've seen at least one repeat or the same move is being re-played
      if (currentRepeatCount >= 2 || directRepeat || isSameAsLastOwnMove) {
        const oppMoves = g.moves({ verbose: true });
        for (const opp of oppMoves) {
          g.move(opp);
          const oppKey = getRepetitionKey(g.fen());
          g.undo();

          const oppSeen = positionCounts.get(oppKey) || 0;
          if (oppSeen >= 2) {
            allowsOppThreefold = true;
            allowsOppPingPong = true;
            break;
          }
          if (oppKey === currentKey && currentRepeatCount >= 1) {
            allowsOppPingPong = true;
          }
        }
      }

      return {
        directThreefold,
        allowsOppThreefold,
        directRepeat,
        allowsOppPingPong,
        isSameAsLastOwnMove,
        countAfter
      };
    } catch {
      return empty;
    }
  }

  // Fallback guard for pure Engine Mode if move-list history wasn't synced to startpos
  function selectNonRepeatingEngineCandidate(fen, candidates, historyCtx) {
    if (!Array.isArray(candidates) || candidates.length === 0 || !historyCtx?.positionCounts?.size) {
      return { bestCand: candidates?.[0] || null, avoidedRepetition: false };
    }

    const top = candidates[0];
    const topCp = toCentipawns(top.scoreType, top.scoreValue);
    // If clearly losing, keep repetition draw save!
    if (topCp <= -120) {
      return { bestCand: top, avoidedRepetition: false };
    }

    const topRep = analyzeMoveRepetition(fen, top.move, historyCtx);
    const isTopRepeating =
      topRep.directThreefold ||
      topRep.allowsOppThreefold ||
      (topCp >= 40 && (topRep.directRepeat || (topRep.allowsOppPingPong && topRep.isSameAsLastOwnMove)));

    if (!isTopRepeating) {
      return { bestCand: top, avoidedRepetition: false };
    }

    // Look for a safe non-repeating candidate that keeps the advantage (or stays non-losing)
    for (let i = 1; i < candidates.length; i++) {
      const c = candidates[i];
      const cp = toCentipawns(c.scoreType, c.scoreValue);
      const rep = analyzeMoveRepetition(fen, c.move, historyCtx);
      if (rep.directThreefold || rep.allowsOppThreefold) continue;
      if (topCp >= 60 && rep.directRepeat) continue;

      // Accept alternative as long as it doesn't blunder into a lost position
      const acceptable = topCp >= 80 ? cp >= 25 : cp >= -45;
      if (acceptable) {
        return { bestCand: c, avoidedRepetition: true };
      }
    }

    return { bestCand: top, avoidedRepetition: false };
  }

  // Main evaluator: returns 2–3 natural human options (NO Quiz Mode, NO Safe Alt)
  function evaluateHumanPosition(fen, analysis, rating, options = {}) {
    const profile = getRatingProfile(rating);
    const maiaData = options.maiaData || null;
    const blunderGuardEnabled = options.blunderGuardEnabled !== false;
    const historyCtx = options.historyCtx || null;
    const plyCount = Array.isArray(options.moveList) ? options.moveList.length : 0;

    const bookLookup =
      options.bookData ||
      (options.openingsEnabled !== false && global.ChessOpeningBook
        ? global.ChessOpeningBook.lookupBook(
            fen,
            options.openingStyle || "all",
            options.moveList || [],
            options.playerColor || "w"
          )
        : null);

    const sfCandidates =
      analysis?.candidates && analysis.candidates.length > 0
        ? [...analysis.candidates]
        : analysis?.bestMove
        ? [
            {
              rank: 1,
              move: analysis.bestMove,
              ponder: analysis.ponder || null,
              scoreType: analysis.scoreType,
              scoreValue: analysis.scoreValue,
              pv: analysis.pv || analysis.bestMove
            }
          ]
        : [];

    const sfMap = new Map();
    const sfTop = sfCandidates[0] || null;
    const sfTopCp = sfTop ? toCentipawns(sfTop.scoreType, sfTop.scoreValue) : 0;
    const sfTopIsMateWin = Boolean(sfTop && sfTop.scoreType === "mate" && sfTop.scoreValue > 0);

    // Repetition policy: avoid repeating draws when winning or fighting; allow perpetual check when losing
    const avoidRepetition =
      sfTopIsMateWin ||
      sfTopCp >= 35 ||
      (sfCandidates.length === 0 && (maiaData?.expectedScore ?? 0.5) >= 0.52);
    const avoidThreefoldDraw = sfTopIsMateWin || sfTopCp > -85;
    const preferPerpetualSave = !sfTopIsMateWin && sfCandidates.length > 0 && sfTopCp <= -130;

    for (const c of sfCandidates) {
      const cp = toCentipawns(c.scoreType, c.scoreValue);
      sfMap.set(c.move, {
        ...c,
        cp,
        cpLoss: Math.max(0, sfTopCp - cp)
      });
    }

    const shallowCandidates = analysis?.shallowCandidates || null;
    let selectedOptions = [];
    let engineSource = "heuristic";
    let blunderGuardFiltered = 0;
    let repetitionFiltered = 0;

    // ==================== PATH A: MAIA-3 NEURAL HUMAN ENGINE ====================
    if (maiaData?.topMoves && maiaData.topMoves.length > 0) {
      engineSource = "maia3";

      const maiaPool = [];
      const blockedRepeatPool = [];

      for (const mm of maiaData.topMoves) {
        const features = inspectMoveFeatures(fen, mm.uci, bookLookup, sfMap.get(mm.uci) || null);
        if (!features.isLegal) continue; // Strict legality guarantee

        const sfMatch = sfMap.get(mm.uci);
        let cpLoss = sfMatch ? sfMatch.cpLoss : null;

        // Blunder Guard: filter out moves that clearly hang mate or drop huge material vs Stockfish top
        if (blunderGuardEnabled && sfCandidates.length > 0) {
          if (sfTopIsMateWin && sfTop.scoreValue <= 2 && mm.uci !== sfTop.move && (cpLoss === null || cpLoss > 500)) {
            blunderGuardFiltered++;
            continue;
          }
          if (sfMatch && sfMatch.cpLoss > profile.blunderGuardCp) {
            blunderGuardFiltered++;
            continue;
          }
          if (!sfMatch && sfCandidates.length >= 3 && mm.probability < 0.35) {
            const worstTop5Loss = sfCandidates[sfCandidates.length - 1]
              ? Math.max(0, sfTopCp - toCentipawns(sfCandidates[sfCandidates.length - 1].scoreType, sfCandidates[sfCandidates.length - 1].scoreValue))
              : 0;
            if (worstTop5Loss <= profile.blunderGuardCp && isObviousOnePlyBlunder(fen, mm.uci)) {
              blunderGuardFiltered++;
              continue;
            }
          }
        }

        const repInfo = analyzeMoveRepetition(fen, mm.uci, historyCtx);
        let horizonTag = computeHorizonTag(mm.uci, cpLoss ?? 40, shallowCandidates, sfTopCp);
        let positionalNote = features.positionalNote;
        let sortWeight = mm.probability;

        const isThreefoldRisk = repInfo.directThreefold || repInfo.allowsOppThreefold;
        const isLoopRisk =
          repInfo.directRepeat ||
          (repInfo.allowsOppPingPong && (repInfo.isSameAsLastOwnMove || (historyCtx?.currentRepeatCount || 1) >= 2));

        if (preferPerpetualSave && (isThreefoldRisk || repInfo.allowsOppPingPong)) {
          horizonTag = { id: "perpetual-save", label: "Draw Save", warning: false };
          positionalNote = `Perpetual repetition saves a draw from a worse position (${features.san})`;
          sortWeight = Math.max(sortWeight, 0.45);
        } else if (avoidThreefoldDraw && isThreefoldRisk) {
          repetitionFiltered++;
          blockedRepeatPool.push({
            uci: mm.uci,
            san: features.san,
            probability: mm.probability,
            probabilityPct: mm.probabilityPct,
            sortWeight: mm.probability * 0.01,
            source: "maia3",
            cpLoss: cpLoss ?? 0,
            knownCpLoss: cpLoss !== null,
            pv: sfMatch?.pv || mm.uci,
            ponder: sfMatch?.ponder || null,
            horizonTag: { id: "repetition-draw", label: "3-Fold Draw", warning: true },
            positionalNote: "Warning: allows threefold repetition draw",
            tags: features.tags,
            bookEntry: features.bookEntry
          });
          continue;
        } else if (avoidRepetition && isLoopRisk) {
          repetitionFiltered++;
          sortWeight = mm.probability * 0.05;
          horizonTag = { id: "repeat-loop", label: "Repeats", warning: true };
          positionalNote = `Repeats a previous position — prefer a non-repeating progress move`;
        }

        maiaPool.push({
          uci: mm.uci,
          san: features.san,
          probability: mm.probability,
          probabilityPct: mm.probabilityPct,
          sortWeight,
          source: "maia3",
          cpLoss: cpLoss ?? 0,
          knownCpLoss: cpLoss !== null,
          pv: sfMatch?.pv || mm.uci,
          ponder: sfMatch?.ponder || null,
          horizonTag,
          positionalNote,
          tags: features.tags,
          bookEntry: features.bookEntry
        });
      }

      // If repetition filtering or ping-pong demotion affected Maia's top moves, inject Stockfish's best non-repeating progress moves
      if (repetitionFiltered > 0 && avoidThreefoldDraw && sfCandidates.length > 0) {
        for (const sfCand of sfCandidates) {
          if (maiaPool.some((m) => m.uci === sfCand.move)) continue;
          const cp = toCentipawns(sfCand.scoreType, sfCand.scoreValue);
          const cpLoss = Math.max(0, sfTopCp - cp);
          if (blunderGuardEnabled && cpLoss > profile.blunderGuardCp) continue;

          const repInfo = analyzeMoveRepetition(fen, sfCand.move, historyCtx);
          if (repInfo.directThreefold || repInfo.allowsOppThreefold) continue;
          if (avoidRepetition && repInfo.directRepeat) continue;

          const f = inspectMoveFeatures(fen, sfCand.move, bookLookup, sfCand);
          if (!f.isLegal) continue;

          const rawProb = maiaData.moveProbs?.[sfCand.move] || 0.12;
          maiaPool.push({
            uci: sfCand.move,
            san: f.san,
            probability: Math.max(rawProb, 0.28),
            probabilityPct: Math.round(Math.max(rawProb, 0.28) * 1000) / 10,
            sortWeight: Math.max(rawProb, 0.42),
            source: "anti-repeat",
            cpLoss,
            knownCpLoss: true,
            pv: sfCand.pv || sfCand.move,
            ponder: sfCand.ponder || null,
            horizonTag: { id: "anti-repeat", label: "Breaks Loop", warning: false },
            positionalNote: `Breaks repetition loop to press for a win — ${f.positionalNote}`,
            tags: f.tags,
            bookEntry: f.bookEntry
          });
          if (maiaPool.filter((m) => m.sortWeight >= 0.15).length >= 3) break;
        }
      }

      // If Blunder Guard or Repetition Guard left the pool empty, fall back safely
      if (maiaPool.length === 0) {
        const { bestCand } = selectNonRepeatingEngineCandidate(fen, sfCandidates, historyCtx);
        const fallbackCand = bestCand || sfTop;
        if (fallbackCand) {
          const f = inspectMoveFeatures(fen, fallbackCand.move, bookLookup, fallbackCand);
          if (f.isLegal) {
            maiaPool.push({
              uci: fallbackCand.move,
              san: f.san,
              probability: maiaData.moveProbs?.[fallbackCand.move] || 0.3,
              probabilityPct: Math.round((maiaData.moveProbs?.[fallbackCand.move] || 0.3) * 1000) / 10,
              sortWeight: 1,
              source: repetitionFiltered > 0 ? "anti-repeat" : "blunder-guard",
              cpLoss: Math.max(0, sfTopCp - toCentipawns(fallbackCand.scoreType, fallbackCand.scoreValue)),
              knownCpLoss: true,
              pv: fallbackCand.pv || fallbackCand.move,
              ponder: fallbackCand.ponder || null,
              horizonTag:
                repetitionFiltered > 0
                  ? { id: "anti-repeat", label: "Breaks Loop", warning: false }
                  : { id: "blunder-guard", label: "Blunder Guard", warning: false },
              positionalNote:
                repetitionFiltered > 0
                  ? `Breaks repetition draw to keep winning chances — ${f.positionalNote}`
                  : `Avoids a tactical blunder — ${f.positionalNote}`,
              tags: f.tags,
              bookEntry: f.bookEntry
            });
          }
        } else if (blockedRepeatPool.length > 0) {
          maiaPool.push(blockedRepeatPool[0]);
        }
      }

      maiaPool.sort((a, b) => b.sortWeight - a.sortWeight);

      // Take top 3 natural Maia moves (drop ultra-tiny tail < 4% if we already have 2 solid choices)
      const filtered = maiaPool.filter((m, idx) => idx < 2 || m.sortWeight >= 0.05);
      selectedOptions = filtered.slice(0, 3).map((opt, idx) => ({
        ...opt,
        rank: idx + 1
      }));
    } else {
      // ==================== PATH B: ZERO-BLOAT HEURISTIC + HORIZON GAP FALLBACK ====================
      engineSource = "heuristic";
      const candidatePool = [];
      const seen = new Set();

      if (Array.isArray(shallowCandidates)) {
        for (const sc of shallowCandidates) {
          if (seen.has(sc.move)) continue;
          seen.add(sc.move);
          const sfMatch = sfMap.get(sc.move);
          candidatePool.push({
            move: sc.move,
            cp: sfMatch ? sfMatch.cp : toCentipawns(sc.scoreType, sc.scoreValue),
            cpLoss: sfMatch ? sfMatch.cpLoss : 45,
            pv: sfMatch?.pv || sc.pv || sc.move,
            ponder: sfMatch?.ponder || sc.ponder || null,
            fromShallow: true
          });
        }
      }

      for (const c of sfCandidates) {
        if (seen.has(c.move)) continue;
        seen.add(c.move);
        const cp = toCentipawns(c.scoreType, c.scoreValue);
        candidatePool.push({
          move: c.move,
          cp,
          cpLoss: Math.max(0, sfTopCp - cp),
          pv: c.pv || c.move,
          ponder: c.ponder || null,
          fromShallow: false
        });
      }

      if (bookLookup?.moves) {
        for (const bm of bookLookup.moves) {
          if (seen.has(bm.uci)) continue;
          seen.add(bm.uci);
          candidatePool.push({
            move: bm.uci,
            cp: sfTopCp - 15,
            cpLoss: 15,
            pv: bm.uci,
            ponder: null,
            fromShallow: true
          });
        }
      }

      if (candidatePool.length < 3) {
        for (const cct of generateNaturalCctMoves(fen, seen)) {
          seen.add(cct.uci);
          candidatePool.push({
            move: cct.uci,
            cp: sfTopCp - 60,
            cpLoss: 60,
            pv: cct.uci,
            ponder: null,
            fromShallow: true
          });
        }
      }

      const scored = [];
      for (const cand of candidatePool) {
        const features = inspectMoveFeatures(fen, cand.move, bookLookup, {
          cpLoss: cand.cpLoss
        });
        if (!features.isLegal) continue;
        if (blunderGuardEnabled && cand.cpLoss > profile.blunderGuardCp) continue;

        const repInfo = analyzeMoveRepetition(fen, cand.move, historyCtx);
        let horizonTag = computeHorizonTag(cand.move, cand.cpLoss, shallowCandidates, sfTopCp);
        let positionalNote = features.positionalNote;
        let score = -cand.cpLoss + features.humanIntuitionScore * profile.intuitionBonus;

        if (cand.fromShallow) score += 22;
        if (horizonTag?.id === "computer-only" && profile.elo < 2000) score -= 55;
        if (horizonTag?.id === "tempting-trap") score -= 120;

        const isThreefoldRisk = repInfo.directThreefold || repInfo.allowsOppThreefold;
        const isLoopRisk =
          repInfo.directRepeat ||
          (repInfo.allowsOppPingPong && (repInfo.isSameAsLastOwnMove || (historyCtx?.currentRepeatCount || 1) >= 2));

        if (preferPerpetualSave && (isThreefoldRisk || repInfo.allowsOppPingPong)) {
          score += 180;
          horizonTag = { id: "perpetual-save", label: "Draw Save", warning: false };
          positionalNote = `Perpetual repetition secures a draw from a worse position`;
        } else if (avoidThreefoldDraw && isThreefoldRisk) {
          repetitionFiltered++;
          score -= 500;
          horizonTag = { id: "repetition-draw", label: "3-Fold Draw", warning: true };
          positionalNote = `Warning: leads to a threefold repetition draw`;
        } else if (avoidRepetition && isLoopRisk) {
          repetitionFiltered++;
          score -= 220;
          horizonTag = { id: "repeat-loop", label: "Repeats", warning: true };
          positionalNote = `Repeats a previous position instead of making progress`;
        }

        scored.push({
          uci: cand.move,
          san: features.san,
          score,
          cpLoss: cand.cpLoss,
          knownCpLoss: true,
          pv: cand.pv,
          ponder: cand.ponder,
          horizonTag,
          positionalNote,
          tags: features.tags,
          bookEntry: features.bookEntry,
          isThreefoldRisk,
          source: "heuristic"
        });
      }

      // Drop 3-fold draw moves if we have safe non-repeating options
      const nonDrawing = avoidThreefoldDraw
        ? scored.filter((s) => !s.isThreefoldRisk)
        : scored;
      const finalPool = nonDrawing.length > 0 ? nonDrawing : scored;

      finalPool.sort((a, b) => b.score - a.score);
      const top3 = finalPool.slice(0, 3);

      const maxScore = top3[0]?.score ?? 0;
      const weights = top3.map((m) => Math.exp((m.score - maxScore) / 75));
      const wSum = weights.reduce((a, b) => a + b, 0) || 1;

      selectedOptions = top3.map((opt, idx) => {
        const prob = weights[idx] / wSum;
        return {
          ...opt,
          rank: idx + 1,
          probability: prob,
          probabilityPct: Math.round(prob * 1000) / 10
        };
      });
    }

    if (selectedOptions.length === 0) return null;

    const primary = selectedOptions[0];
    const best = sfTop
      ? {
          move: sfTop.move,
          san: inspectMoveFeatures(fen, sfTop.move, bookLookup).san
        }
      : { move: primary.uci, san: primary.san };

    const pacingDelayMs = computeHumanPacingMs({
      fen,
      maiaData,
      analysis,
      bookData: bookLookup,
      rating: profile.elo,
      plyCount
    });

    const sourceBadge = engineSource === "maia3" ? "Maia-3" : "Heuristic";
    const altSummary =
      selectedOptions.length > 1
        ? ` · Also natural: ${selectedOptions
            .slice(1)
            .map((o) => `${o.san} (${Math.round(o.probabilityPct)}%)`)
            .join(", ")}`
        : "";

    const repNote =
      repetitionFiltered > 0 ? ` · Avoided repetition draw` : "";
    const guardNote =
      blunderGuardFiltered > 0 ? ` · Guard filtered ${blunderGuardFiltered} blunder${blunderGuardFiltered > 1 ? "s" : ""}` : "";

    const insightText = `${sourceBadge} ~${profile.elo}: ${primary.san} (${Math.round(primary.probabilityPct)}%) — ${primary.positionalNote}${altSummary}${repNote}${guardNote}`;

    return {
      rating: profile.elo,
      ratingLabel: profile.label,
      engineSource,
      humanMove: primary.uci,
      humanSan: primary.san,
      options: selectedOptions,
      bestMove: best.move,
      bestSan: best.san,
      cpLoss: primary.cpLoss,
      isSameAsEngine: primary.uci === best.move,
      wdl: maiaData?.wdl || null,
      blunderGuardFiltered,
      repetitionFiltered,
      pacingDelayMs,
      insightText
    };
  }

  // Fast 1-ply check: does this move leave the moved piece hanging to a cheaper/free capture?
  function isObviousOnePlyBlunder(fen, uciMove) {
    if (typeof Chess === "undefined") return false;
    try {
      const g = new Chess(fen);
      const moved = g.move({
        from: uciMove.slice(0, 2),
        to: uciMove.slice(2, 4),
        promotion: uciMove[4] ? uciMove[4].toLowerCase() : undefined
      });
      if (!moved) return true;
      if (g.in_checkmate()) return false;

      const movedVal = PIECE_VALUES[moved.piece] || 1;
      const capturedVal = moved.captured ? PIECE_VALUES[moved.captured] || 1 : 0;

      // Check opponent replies
      const replies = g.moves({ verbose: true });
      for (const r of replies) {
        if (r.san.includes("#")) return true; // Allows mate in 1!
        if (r.to === moved.to && r.captured) {
          // Can we recapture on that square?
          g.move(r);
          const recaps = g.moves({ verbose: true }).filter((x) => x.to === moved.to && x.captured);
          g.undo();

          const captorVal = PIECE_VALUES[r.piece] || 1;
          if (recaps.length === 0 && movedVal - capturedVal >= 3) {
            return true; // Hung a minor/major piece outright
          }
          if (recaps.length > 0 && movedVal - capturedVal - captorVal >= 3) {
            return true; // Bad trade (e.g. queen for minor)
          }
        }
      }
      return false;
    } catch {
      return false;
    }
  }

  // Zero-extra-engine-cost move quality badge comparing played move against cached candidates
  function classifyPlayedMove(playedUci, prevAnalysis, prevBookData) {
    if (!playedUci) return null;

    if (prevBookData?.moves?.some((m) => m.uci === playedUci)) {
      return { label: "Book", color: "#10b981", cpLoss: 0 };
    }

    const candidates = prevAnalysis?.candidates || [];
    if (candidates.length === 0) return null;

    const top = candidates[0];
    const topCp = toCentipawns(top.scoreType, top.scoreValue);
    const match = candidates.find((c) => c.move === playedUci);

    if (playedUci === top.move) {
      return { label: "Best", color: "#22c55e", cpLoss: 0 };
    }

    if (match) {
      const cpLoss = Math.max(0, topCp - toCentipawns(match.scoreType, match.scoreValue));
      if (cpLoss <= 20) return { label: "Best", color: "#22c55e", cpLoss };
      if (cpLoss <= 55) return { label: "Good", color: "#4ade80", cpLoss };
      if (cpLoss <= 110) return { label: "Inaccuracy", color: "#facc15", cpLoss };
      if (cpLoss <= 220) return { label: "Mistake", color: "#fb923c", cpLoss };
      return { label: "Blunder", color: "#f87171", cpLoss };
    }

    return null;
  }

  function classifyMoveLoss(cpLoss) {
    if (cpLoss <= 15) return "Best";
    if (cpLoss <= 50) return "Human Natural";
    if (cpLoss <= 105) return "Inaccuracy";
    if (cpLoss <= 220) return "Mistake";
    return "Blunder";
  }

  function summarizeWholeGame(plyRecords, targetRating, sideLabel) {
    const total = plyRecords.length;
    if (total === 0) {
      return {
        side: sideLabel,
        targetRating,
        totalMoves: 0,
        accuracy: 0,
        estimatedPerformanceElo: targetRating,
        counts: { Best: 0, "Human Natural": 0, Inaccuracy: 0, Mistake: 0, Blunder: 0 },
        keyMoments: []
      };
    }

    const counts = {
      Best: 0,
      "Human Natural": 0,
      Inaccuracy: 0,
      Mistake: 0,
      Blunder: 0
    };

    let accuracySum = 0;
    let totalCpLoss = 0;
    const keyMoments = [];

    for (const rec of plyRecords) {
      const category = classifyMoveLoss(rec.playedCpLoss);
      counts[category]++;
      totalCpLoss += rec.playedCpLoss;

      const moveAcc = Math.max(
        0,
        Math.min(100, 103.1668 * Math.exp(-0.004354 * rec.playedCpLoss) - 3.1669)
      );
      accuracySum += moveAcc;

      const bookLookup = global.ChessOpeningBook?.lookupBook(rec.fen, "all") || null;
      const humanEval = evaluateHumanPosition(rec.fen, rec.analysis, targetRating, {
        maiaData: rec.maiaData || null
      });
      const playedFeatures = inspectMoveFeatures(rec.fen, rec.playedUci, bookLookup, {
        scoreType: rec.analysis?.scoreType,
        scoreValue: rec.analysis?.scoreValue,
        cpLoss: rec.playedCpLoss
      });

      const naturalChoices = humanEval?.options
        ? humanEval.options.map((o) => `${o.san} (${Math.round(o.probabilityPct)}%)`).join(", ")
        : rec.bestSan;

      let coachingNote = "";
      if (rec.playedUci === rec.bestUci) {
        coachingNote = `Played ${playedFeatures.san} — ${playedFeatures.positionalNote}.`;
      } else if (humanEval?.options?.some((o) => o.uci === rec.playedUci)) {
        coachingNote = `Natural ~${targetRating} Elo choice (${playedFeatures.positionalNote}), giving up ${(rec.playedCpLoss / 100).toFixed(2)} vs ${humanEval.bestSan}.`;
      } else if (humanEval) {
        coachingNote = `Played ${playedFeatures.san} (-${(rec.playedCpLoss / 100).toFixed(2)}). Natural human options: ${naturalChoices}. Best: ${humanEval.bestSan}.`;
      }

      if (rec.playedCpLoss >= 45 || (humanEval && rec.playedUci !== humanEval.humanMove && rec.playedCpLoss >= 25)) {
        keyMoments.push({
          moveNumber: rec.moveNumber,
          category,
          playedSan: playedFeatures.san,
          humanSan: humanEval?.humanSan || rec.bestSan,
          bestSan: humanEval?.bestSan || rec.bestSan,
          cpLoss: rec.playedCpLoss,
          coachingNote
        });
      }
    }

    const accuracy = Math.round((accuracySum / total) * 10) / 10;
    const avgCpl = totalCpLoss / total;
    const estimatedPerformanceElo = Math.max(
      500,
      Math.min(2900, Math.round(2850 * Math.exp(-0.0115 * avgCpl)))
    );

    keyMoments.sort((a, b) => b.cpLoss - a.cpLoss);

    return {
      side: sideLabel,
      targetRating,
      totalMoves: total,
      accuracy,
      estimatedPerformanceElo,
      counts,
      keyMoments: keyMoments.slice(0, 8)
    };
  }

  global.HumanChessAnalyzer = {
    getRatingProfile,
    getRepetitionKey,
    analyzeMoveRepetition,
    selectNonRepeatingEngineCandidate,
    inspectMoveFeatures,
    computeHumanPacingMs,
    classifyPlayedMove,
    evaluateHumanPosition,
    summarizeWholeGame
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
