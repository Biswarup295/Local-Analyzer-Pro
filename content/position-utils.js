(function (global) {
  "use strict";

  const KNIGHT_OFFSETS = [
    [1, 2], [2, 1], [-1, 2], [-2, 1],
    [1, -2], [2, -1], [-1, -2], [-2, -1]
  ];
  const KING_OFFSETS = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [1, -1], [-1, 1], [-1, -1]
  ];
  const DIAGONAL_DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const ORTHOGONAL_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  const NON_GAME_LICHESS_PATHS = new Set([
    "training", "practice", "settings", "password", "features",
    "feedback", "streamer", "openings", "broadcast", "tournament", "coordinate"
  ]);

  function parsePiecePlacement(placement) {
    const map = new Map();
    const ranks = placement.split("/");
    for (let r = 0; r < ranks.length; r++) {
      const rankIdx = 7 - r;
      let fileIdx = 0;
      for (const ch of ranks[r]) {
        if (ch >= "1" && ch <= "8") {
          fileIdx += parseInt(ch, 10);
        } else {
          map.set(`${rankIdx},${fileIdx}`, ch);
          fileIdx++;
        }
      }
    }
    return map;
  }

  function isSquareAttacked(boardMap, rank, file, byWhite) {
    const get = (r, f) => boardMap.get(`${r},${f}`);

    const pawnChar = byWhite ? "P" : "p";
    const pawnSourceRank = byWhite ? rank - 1 : rank + 1;
    if (get(pawnSourceRank, file - 1) === pawnChar || get(pawnSourceRank, file + 1) === pawnChar) {
      return true;
    }

    const knightChar = byWhite ? "N" : "n";
    if (KNIGHT_OFFSETS.some(([dr, df]) => get(rank + dr, file + df) === knightChar)) {
      return true;
    }

    const kingChar = byWhite ? "K" : "k";
    if (KING_OFFSETS.some(([dr, df]) => get(rank + dr, file + df) === kingChar)) {
      return true;
    }

    const rayGroups = [
      [DIAGONAL_DIRS, byWhite ? "BQ" : "bq"],
      [ORTHOGONAL_DIRS, byWhite ? "RQ" : "rq"]
    ];

    for (const [dirs, attackers] of rayGroups) {
      for (const [dr, df] of dirs) {
        let r = rank + dr;
        let f = file + df;
        while (r >= 0 && r < 8 && f >= 0 && f < 8) {
          const piece = get(r, f);
          if (piece) {
            if (attackers.includes(piece)) return true;
            break;
          }
          r += dr;
          f += df;
        }
      }
    }

    return false;
  }

  function getColoredPieces(placement, color) {
    const list = [];
    for (const [coord, piece] of parsePiecePlacement(placement)) {
      const isWhitePiece = piece === piece.toUpperCase();
      if ((color === "w") === isWhitePiece) {
        list.push(`${coord}:${piece}`);
      }
    }
    return list;
  }

  const ChessPositionUtils = {
    getLegalityError(fen) {
      const fields = String(fen || "").trim().split(/\s+/);
      if (fields.length < 2) return "Malformed FEN";

      const boardMap = parsePiecePlacement(fields[0]);
      const pieces = Array.from(boardMap.values());

      const whiteKings = pieces.filter((p) => p === "K").length;
      const blackKings = pieces.filter((p) => p === "k").length;
      if (whiteKings !== 1 || blackKings !== 1) {
        return "Each side must have exactly one king";
      }

      for (const [coord, piece] of boardMap) {
        const rank = Number(coord.split(",")[0]);
        if ((piece === "P" || piece === "p") && (rank === 0 || rank === 7)) {
          return "Pawn cannot exist on rank 1 or 8";
        }
      }

      const whitePieces = pieces.filter((p) => p === p.toUpperCase());
      const blackPieces = pieces.filter((p) => p !== p.toUpperCase());
      if (
        whitePieces.length > 16 ||
        blackPieces.length > 16 ||
        whitePieces.filter((p) => p === "P").length > 8 ||
        blackPieces.filter((p) => p === "p").length > 8
      ) {
        return "Piece count exceeds legal maximum";
      }

      const inactiveKing = fields[1] === "w" ? "k" : "K";
      for (const [coord, piece] of boardMap) {
        if (piece === inactiveKing) {
          const [r, f] = coord.split(",").map(Number);
          if (isSquareAttacked(boardMap, r, f, fields[1] === "w")) {
            return "Inactive side is currently in check";
          }
        }
      }

      return null;
    },

    isWaitingForOpponent(prevPlacement, currPlacement, playerColor) {
      if (!prevPlacement || !currPlacement || prevPlacement === currPlacement) return false;
      const opponentColor = playerColor === "w" ? "b" : "w";
      const prevOpponent = new Set(getColoredPieces(prevPlacement, opponentColor));
      const currOpponent = getColoredPieces(currPlacement, opponentColor);

      if (currOpponent.length < prevOpponent.size - 1) return false;
      for (const entry of currOpponent) {
        if (!prevOpponent.has(entry)) return false;
      }
      return true;
    },

    isAnalyzablePage(hostname, pathname) {
      if (hostname === "www.chess.com" || hostname === "chess.com") {
        return /^\/(game\/(live|daily|computer)\/|game\/\d+|play(\/|$)|live(\/|$)|analysis(\/|$))/.test(
          pathname
        );
      }
      if (hostname === "lichess.org") {
        if (/^\/analysis(\/|$)/.test(pathname)) return true;
        const match = pathname.match(
          /^\/(?:game\/)?([A-Za-z0-9]{8}(?:[A-Za-z0-9]{4})?)(?:\/(white|black))?\/?$/
        );
        return Boolean(match && !NON_GAME_LICHESS_PATHS.has(match[1].toLowerCase()));
      }
      return false;
    }
  };

  global.ChessPositionUtils = ChessPositionUtils;
})(typeof globalThis !== "undefined" ? globalThis : this);