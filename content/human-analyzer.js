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

  const SESSION_SEED = Math.floor(Math.random() * 100000);

  function toCentipawns(scoreType, scoreValue) {
    if (scoreType === "mate") {
      return scoreValue > 0 ? 10000 - scoreValue * 10 : -10000 - scoreValue * 10;
    }
    return Number(scoreValue) || 0;
  }

  function getRatingProfile(rating) {
    const elo = Math.max(600, Math.min(2800, Number(rating) || 1200));
    if (elo <= 850) {
      return { elo, label: "Beginner", maxAcceptableLoss: 190, intuitionBonus: 65 };
    }
    if (elo <= 1150) {
      return { elo, label: "Casual Club", maxAcceptableLoss: 130, intuitionBonus: 48 };
    }
    if (elo <= 1450) {
      return { elo, label: "Intermediate", maxAcceptableLoss: 85, intuitionBonus: 34 };
    }
    if (elo <= 1850) {
      return { elo, label: "Club Tournament", maxAcceptableLoss: 45, intuitionBonus: 20 };
    }
    if (elo <= 2200) {
      return { elo, label: "Expert", maxAcceptableLoss: 22, intuitionBonus: 10 };
    }
    return { elo, label: "Master", maxAcceptableLoss: 10, intuitionBonus: 4 };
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

  function inspectMoveFeatures(fen, uciMove, bookLookup, evalContext = null) {
    if (typeof Chess === "undefined" || !uciMove || uciMove.length < 4) {
      return { san: uciMove, tags: [], humanIntuitionScore: 0, isPromotion: false };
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
        return { san: uciMove, tags: [], humanIntuitionScore: 0, isPromotion: false };
      }

      const tags = [];
      let humanIntuitionScore = 0;
      const isPromotion = moveObj.flags.includes("p");

      const matchedBook = bookLookup?.moves?.find((m) => m.uci === uciMove);
      if (matchedBook) {
        tags.push(matchedBook.name);
        humanIntuitionScore +=
          matchedBook.isGambitFollowUp || matchedBook.isGambitPivot
            ? 3.0
            : matchedBook.category === "gambit"
            ? 2.1
            : 1.4;
      }

      if (global.ChessOpeningBook?.detectTacticalMotifs) {
        const motifs = global.ChessOpeningBook.detectTacticalMotifs(fen, uciMove, evalContext);
        for (const motif of motifs) {
          tags.push(motif);
          humanIntuitionScore +=
            motif.startsWith("!!") || motif.includes("trap") ? 3.5 : 2.3;
        }
      }

      if (moveObj.san.includes("#")) {
        tags.push("checkmate");
        humanIntuitionScore += 500;
      } else if (moveObj.san.includes("+")) {
        tags.push("forcing check");
        humanIntuitionScore += 1.1;
      }

      if (isPromotion) {
        const promoName = PIECE_NAMES[moveObj.promotion] || "queen";
        tags.push(
          wasPassedPawn
            ? `promotes passed pawn to ${promoName}`
            : `promotes pawn to ${promoName}`
        );
        humanIntuitionScore += 4.5;
      } else if (moveObj.piece === "p") {
        const destRank = parseInt(toSq[1], 10);
        const relativeRank = turnColor === "w" ? destRank : 9 - destRank;

        if (wasPassedPawn) {
          if (relativeRank === 7) {
            tags.push("pushes passed pawn to 7th rank");
            humanIntuitionScore += 3.2;
          } else if (relativeRank === 6) {
            tags.push("advances passed pawn to 6th rank");
            humanIntuitionScore += 2.3;
          } else {
            tags.push("advances passed pawn");
            humanIntuitionScore += 1.6;
          }
        } else if (relativeRank >= 6) {
          tags.push("creates promotion threat");
          humanIntuitionScore += 1.4;
        }
      }

      if (moveObj.flags.includes("c") || moveObj.flags.includes("e")) {
        const capturedName = PIECE_NAMES[moveObj.captured] || "piece";
        tags.push(`captures ${capturedName}`);
        humanIntuitionScore += 1.2;
      }

      if (moveObj.flags.includes("k") || moveObj.flags.includes("q")) {
        tags.push("castles for king safety");
        humanIntuitionScore += 1.1;
      }

      if (!matchedBook && fullmove <= 10 && (moveObj.piece === "n" || moveObj.piece === "b")) {
        tags.push(`develops ${PIECE_NAMES[moveObj.piece]}`);
        humanIntuitionScore += 0.8;
      }

      if (
        !matchedBook &&
        fullmove <= 12 &&
        moveObj.piece === "p" &&
        ["d4", "d5", "e4", "e5"].includes(moveObj.to)
      ) {
        tags.push("claims center");
        humanIntuitionScore += 0.7;
      }

      if (tags.length === 0) {
        tags.push(`quiet ${PIECE_NAMES[moveObj.piece] || "piece"} maneuver`);
      }

      return {
        san: moveObj.san,
        piece: moveObj.piece,
        from: moveObj.from,
        to: moveObj.to,
        tags,
        humanIntuitionScore,
        isPromotion,
        wasPassedPawn,
        bookEntry: matchedBook || null
      };
    } catch {
      return { san: uciMove, tags: [], humanIntuitionScore: 0, isPromotion: false };
    }
  }

  function sessionPickIndex(fen, length) {
    let hash = SESSION_SEED;
    for (let i = 0; i < fen.length; i++) {
      hash = (hash * 31 + fen.charCodeAt(i)) >>> 0;
    }
    return hash % length;
  }

  function evaluateHumanPosition(fen, analysis, rating, options = {}) {
    const profile = getRatingProfile(rating);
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

    const baseCandidates =
      analysis?.candidates && analysis.candidates.length > 0
        ? [...analysis.candidates]
        : analysis?.bestMove
        ? [
            {
              rank: 1,
              move: analysis.bestMove,
              scoreType: analysis.scoreType,
              scoreValue: analysis.scoreValue,
              pv: analysis.pv || analysis.bestMove
            }
          ]
        : [];

    if (baseCandidates.length === 0) return null;

    const topCp = toCentipawns(baseCandidates[0].scoreType, baseCandidates[0].scoreValue);
    if (bookLookup?.moves) {
      for (const bm of bookLookup.moves) {
        if (!baseCandidates.some((c) => c.move === bm.uci)) {
          baseCandidates.push({
            rank: baseCandidates.length + 1,
            move: bm.uci,
            scoreType: "cp",
            scoreValue: topCp - (bm.category === "gambit" ? 30 : 15),
            pv: bm.uci
          });
        }
      }
    }

    const enriched = baseCandidates.map((cand) => {
      const cp = toCentipawns(cand.scoreType, cand.scoreValue);
      const cpLoss = Math.max(0, topCp - cp);
      const features = inspectMoveFeatures(fen, cand.move, bookLookup, {
        scoreType: cand.scoreType,
        scoreValue: cand.scoreValue,
        cpLoss
      });
      const perceivedScore =
        -cpLoss + features.humanIntuitionScore * profile.intuitionBonus;

      return {
        ...cand,
        cp,
        cpLoss,
        features,
        perceivedScore
      };
    });

    const playable = enriched.filter((c) => c.cpLoss <= profile.maxAcceptableLoss);
    const pool = playable.length > 0 ? playable : [enriched[0]];

    pool.sort((a, b) => b.perceivedScore - a.perceivedScore);

    let chosen = pool[0];
    const hasPriorityTag =
      chosen.features.isPromotion ||
      chosen.features.wasPassedPawn ||
      chosen.features.bookEntry?.isGambitFollowUp ||
      chosen.features.bookEntry?.isGambitPivot ||
      chosen.features.tags.some((t) => t.startsWith("!!") || t.includes("trap"));

    if (!hasPriorityTag && pool.length > 1) {
      const spread = profile.elo < 1600 ? 3 : 2;
      const idx = sessionPickIndex(fen, Math.min(spread, pool.length));
      if (pool[idx].cpLoss <= profile.maxAcceptableLoss * 0.9) {
        chosen = pool[idx];
      }
    }

    const best = enriched[0];
    const isSameAsEngine = chosen.move === best.move;
    const diffPawns = (chosen.cpLoss / 100).toFixed(2);
    const chosenReason = chosen.features.tags.join(", ");
    const bestReason = best.features.tags.join(", ");

    let insightText = "";
    if (chosen.features.bookEntry) {
      const b = chosen.features.bookEntry;
      const tagLabel = b.isGambitPivot
        ? "⚡ Gambit Pivot"
        : b.isGambitFollowUp
        ? "⚡ Gambit Follow-Up"
        : b.category === "gambit"
        ? "⚡ Gambit"
        : "Book";
      insightText = `${tagLabel}: ${b.name} (${chosen.features.san}) — ${b.idea}.`;
    } else if (bookLookup?.declinedGambit) {
      insightText = `${bookLookup.declinedGambit.name} declined (${bookLookup.declinedGambit.opponentReply}) — pivoting to ${chosen.features.san} (${chosenReason}).`;
    } else if (bookLookup?.activeGambit && chosen.move === best.move) {
      insightText = `⚡ ${bookLookup.activeGambit.name} Follow-Up (${chosen.features.san}): ${chosenReason}.`;
    } else if (isSameAsEngine) {
      insightText = `~${profile.elo} (${profile.label}) finds engine best ${chosen.features.san} — ${chosenReason}.`;
    } else if (chosen.cpLoss <= 35) {
      insightText = `~${profile.elo} likely plays ${chosen.features.san} (${chosenReason}), a natural human choice (-${diffPawns} vs ${best.features.san}).`;
    } else {
      insightText = `~${profile.elo} tends to play ${chosen.features.san} (${chosenReason}), missing Stockfish's ${best.features.san} (${bestReason}, -${diffPawns}).`;
    }

    return {
      rating: profile.elo,
      ratingLabel: profile.label,
      humanMove: chosen.move,
      humanSan: chosen.features.san,
      bestMove: best.move,
      bestSan: best.features.san,
      cpLoss: chosen.cpLoss,
      isSameAsEngine,
      insightText
    };
  }

  function classifyMoveLoss(cpLoss) {
    if (cpLoss <= 15) return "Best";
    if (cpLoss <= 45) return "Human Natural";
    if (cpLoss <= 100) return "Inaccuracy";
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
      const humanEval = evaluateHumanPosition(rec.fen, rec.analysis, targetRating);
      const playedFeatures = inspectMoveFeatures(rec.fen, rec.playedUci, bookLookup, {
        scoreType: rec.analysis?.scoreType,
        scoreValue: rec.analysis?.scoreValue,
        cpLoss: rec.playedCpLoss
      });

      let coachingNote = "";
      if (rec.playedUci === rec.bestUci) {
        coachingNote = `Found the top engine move ${playedFeatures.san} (${playedFeatures.tags.join(", ")}).`;
      } else if (humanEval && rec.playedUci === humanEval.humanMove) {
        coachingNote = `Typical ~${targetRating} Elo choice (${playedFeatures.tags.join(", ")}), giving up ${(rec.playedCpLoss / 100).toFixed(2)} vs ${humanEval.bestSan}.`;
      } else if (humanEval) {
        coachingNote = `Played ${playedFeatures.san} (-${(rec.playedCpLoss / 100).toFixed(2)}). A ~${targetRating} Elo player would typically consider ${humanEval.humanSan}, while optimal is ${humanEval.bestSan}.`;
      }

      if (
        rec.playedCpLoss >= 45 ||
        (humanEval && rec.playedUci !== humanEval.humanMove && rec.playedCpLoss >= 25)
      ) {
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
    evaluateHumanPosition,
    summarizeWholeGame
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
