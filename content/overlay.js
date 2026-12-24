class ChessBoardOverlay {
  constructor() {
    this.host = null;
    this.shadow = null;
    this.svg = null;
    this.evalBadge = null;
    this.promoBadge = null;
    this.insightBanner = null;
    this.sidePill = null;
    this.openingPill = null;
    this.resizeObserver = null;
    this.boardEl = null;
    this.isFlipped = false;
    this.visible = true;
    this.ns = "http://www.w3.org/2000/svg";
  }

  attach(boardEl, isFlipped = false) {
    this.isFlipped = isFlipped;
    if (this.host && document.contains(this.host) && this.boardEl === boardEl) {
      this.syncDimensions();
      return;
    }

    this.destroy();
    this.boardEl = boardEl;

    const parent = boardEl.closest(".cg-wrap") || boardEl.parentElement || boardEl;
    if (getComputedStyle(parent).position === "static") {
      parent.style.position = "relative";
    }

    const host = document.createElement("div");
    host.id = "local-chess-overlay-host";
    Object.assign(host.style, {
      position: "absolute",
      pointerEvents: "none",
      zIndex: "9999",
      overflow: "visible"
    });

    const shadow = host.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = `
      :host {
        position: absolute;
        pointer-events: none;
        overflow: visible;
      }
      svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        overflow: visible;
        pointer-events: none;
      }
      .eval-badge {
        position: absolute;
        bottom: calc(100% + 4px);
        right: 0;
        padding: 3px 8px;
        background: rgba(18, 18, 22, 0.92);
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 5px;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 12px;
        font-weight: 700;
        color: #ffffff;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
        pointer-events: none;
        z-index: 10;
      }
      .side-pill {
        position: absolute;
        bottom: calc(100% + 4px);
        left: 0;
        padding: 3px 8px;
        background: rgba(18, 18, 22, 0.92);
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 5px;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 11px;
        font-weight: 600;
        color: #d4d4d8;
        pointer-events: none;
        z-index: 10;
      }
      .opening-pill {
        position: absolute;
        bottom: calc(100% + 4px);
        left: 50%;
        transform: translateX(-50%);
        max-width: 56%;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        padding: 3px 9px;
        background: rgba(46, 16, 101, 0.95);
        border: 1px solid rgba(217, 70, 239, 0.65);
        border-radius: 5px;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 11px;
        font-weight: 600;
        color: #f5d0fe;
        pointer-events: none;
        z-index: 11;
      }
      .insight-banner {
        position: absolute;
        top: calc(100% + 6px);
        left: 0;
        right: 0;
        padding: 6px 10px;
        background: rgba(18, 18, 22, 0.94);
        border-left: 3px solid #f59e0b;
        border-radius: 5px;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 11.5px;
        line-height: 1.35;
        color: #fef3c7;
        box-shadow: 0 3px 10px rgba(0, 0, 0, 0.45);
        pointer-events: none;
        z-index: 12;
      }
      .promo-badge {
        position: absolute;
        width: 24px;
        height: 24px;
        background: rgba(255, 255, 255, 0.95);
        border: 2px solid #00dcff;
        border-radius: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 17px;
        color: #111827;
        box-shadow: 0 2px 5px rgba(0, 0, 0, 0.35);
        pointer-events: none;
        z-index: 11;
      }
    `;

    const svg = document.createElementNS(this.ns, "svg");
    const defs = document.createElementNS(this.ns, "defs");
    defs.innerHTML = `
      <filter id="gambit-glow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="0" stdDeviation="2.5" flood-color="rgba(217, 70, 239, 0.85)" />
      </filter>
      <marker id="primary-arrow-head" markerWidth="4.5" markerHeight="4.5" refX="2.8" refY="2.25" orient="auto">
        <polygon points="0 0, 4.5 2.25, 0 4.5" fill="rgba(0, 220, 255, 0.95)" />
      </marker>
      <marker id="human-arrow-head" markerWidth="4.5" markerHeight="4.5" refX="2.8" refY="2.25" orient="auto">
        <polygon points="0 0, 4.5 2.25, 0 4.5" fill="rgba(245, 158, 11, 0.98)" />
      </marker>
      <marker id="book-main-head" markerWidth="4.2" markerHeight="4.2" refX="2.6" refY="2.1" orient="auto">
        <polygon points="0 0, 4.2 2.1, 0 4.2" fill="rgba(16, 185, 129, 0.92)" />
      </marker>
      <marker id="book-gambit-head" markerWidth="4.5" markerHeight="4.5" refX="2.8" refY="2.25" orient="auto">
        <polygon points="0 0, 4.5 2.25, 0 4.5" fill="rgba(217, 70, 239, 0.98)" />
      </marker>
      <marker id="rook-arrow-head" markerWidth="4" markerHeight="4" refX="2.5" refY="2" orient="auto">
        <polygon points="0 0, 4 2, 0 4" fill="rgba(0, 200, 255, 0.75)" />
      </marker>
    `;
    svg.appendChild(defs);

    shadow.appendChild(style);
    shadow.appendChild(svg);
    parent.appendChild(host);

    this.host = host;
    this.shadow = shadow;
    this.svg = svg;

    this.syncDimensions();
    this.resizeObserver = new ResizeObserver(() => this.syncDimensions());
    this.resizeObserver.observe(boardEl);
  }

  syncDimensions() {
    if (!this.host || !this.boardEl || !this.svg) return;
    const parent = this.host.parentElement;
    if (!parent) return;

    const boardRect = this.boardEl.getBoundingClientRect();
    const parentRect = parent.getBoundingClientRect();

    Object.assign(this.host.style, {
      top: `${boardRect.top - parentRect.top}px`,
      left: `${boardRect.left - parentRect.left}px`,
      width: `${boardRect.width}px`,
      height: `${boardRect.height}px`
    });

    this.svg.setAttribute("viewBox", `0 0 ${boardRect.width} ${boardRect.height}`);
  }

  setVisible(visible) {
    this.visible = visible;
    if (!visible) this.clear();
  }

  parseSquare(sq) {
    if (!sq || sq.length < 2) return null;
    const file = sq.charCodeAt(0) - 96;
    const rank = parseInt(sq[1], 10);
    if (file < 1 || file > 8 || rank < 1 || rank > 8) return null;
    return { file, rank };
  }

  getSquareMetrics(file, rank) {
    const rect = this.boardEl.getBoundingClientRect();
    const size = rect.width / 8;
    const x = this.isFlipped ? (8 - file) * size : (file - 1) * size;
    const y = this.isFlipped ? (rank - 1) * size : (8 - rank) * size;
    return { x, y, cx: x + size / 2, cy: y + size / 2, size };
  }

  renderSideStatus(text) {
    if (!this.visible || !this.shadow) return;
    this.clearGraphics();
    if (this.evalBadge) {
      this.evalBadge.remove();
      this.evalBadge = null;
    }
    if (!this.sidePill) {
      this.sidePill = document.createElement("div");
      this.sidePill.className = "side-pill";
      this.shadow.appendChild(this.sidePill);
    }
    this.sidePill.textContent = text;
  }

  clearSideStatus() {
    if (this.sidePill) {
      this.sidePill.remove();
      this.sidePill = null;
    }
  }

  renderOpeningPill(bookData) {
    if (!this.shadow) return;
    if (
      !bookData ||
      (!bookData.activeGambit &&
        !bookData.declinedGambit &&
        (!bookData.moves || bookData.moves.length === 0))
    ) {
      if (this.openingPill) {
        this.openingPill.remove();
        this.openingPill = null;
      }
      return;
    }

    if (!this.openingPill) {
      this.openingPill = document.createElement("div");
      this.openingPill.className = "opening-pill";
      this.shadow.appendChild(this.openingPill);
    }

    this.openingPill.style.background = "rgba(46, 16, 101, 0.95)";
    this.openingPill.style.borderColor = "rgba(217, 70, 239, 0.65)";
    this.openingPill.style.color = "#f5d0fe";

    if (bookData.activeGambit) {
      this.openingPill.textContent = `⚡ ${bookData.activeGambit.name} Follow-Up`;
      return;
    }

    if (bookData.declinedGambit) {
      const hasPivot = bookData.moves?.some((m) => m.isGambitPivot || m.category === "gambit");
      this.openingPill.textContent = hasPivot
        ? `⚡ ${bookData.declinedGambit.name} Declined → Sneaky Pivot`
        : `${bookData.declinedGambit.name} Declined · Tactical Hunt`;
      return;
    }

    const gambitCount = bookData.moves.filter((m) => m.category === "gambit").length;
    const suffix = gambitCount > 0 ? ` · ⚡ ${gambitCount} Gambit${gambitCount > 1 ? "s" : ""}` : "";
    this.openingPill.textContent = `${bookData.opening}${suffix}`;
  }

  renderAnalysis({ bestMove, scoreType, scoreValue, humanInsight, sideLabel, bookData }) {
    if (!this.visible || !this.svg || !this.boardEl) return;
    this.clearGraphics();

    if (sideLabel) {
      if (!this.sidePill) {
        this.sidePill = document.createElement("div");
        this.sidePill.className = "side-pill";
        this.shadow.appendChild(this.sidePill);
      }
      this.sidePill.textContent = sideLabel;
    } else {
      this.clearSideStatus();
    }

    this.renderOpeningPill(bookData);

    const vectorCounts = new Map();
    const reserveOffset = (vecKey) => {
      const idx = vectorCounts.get(vecKey) || 0;
      vectorCounts.set(vecKey, idx + 1);
      const offsets = [0, -6, 6, -12, 12];
      return offsets[idx] ?? 0;
    };

    // 1. Render Opening, Gambit Follow-Up & Sneaky Pivot arrows
    if (bookData?.moves && bookData.moves.length > 0) {
      for (const bm of bookData.moves) {
        if (!bm.uci || bm.uci.length < 4) continue;
        const bFrom = bm.uci.slice(0, 2);
        const bTo = bm.uci.slice(2, 4);
        const isPriorityPurple = bm.isGambitFollowUp || bm.isGambitPivot;
        const isGambit = bm.category === "gambit" || isPriorityPurple;

        if (isPriorityPurple) {
          this.drawHighlight(bFrom, "rgba(217, 70, 239, 0.28)");
          this.drawHighlight(bTo, "rgba(217, 70, 239, 0.44)");
        } else {
          this.drawHighlight(
            bTo,
            isGambit ? "rgba(217, 70, 239, 0.26)" : "rgba(16, 185, 129, 0.22)"
          );
        }

        const offset = reserveOffset(`${bFrom}:${bTo}`);
        this.drawArrow(
          bFrom,
          bTo,
          isPriorityPurple ? "gambit-followup" : isGambit ? "book-gambit" : "book-main",
          offset
        );
      }
    }

    // 2. Render Stockfish best move (cyan)
    let promoRendered = false;
    if (bestMove && bestMove.length >= 4) {
      const fromSq = bestMove.slice(0, 2);
      const toSq = bestMove.slice(2, 4);
      const promo = bestMove.length > 4 ? bestMove[4].toLowerCase() : null;

      this.drawHighlight(fromSq, "rgba(0, 200, 255, 0.25)");
      this.drawHighlight(toSq, "rgba(0, 220, 255, 0.36)");
      const offset = reserveOffset(`${fromSq}:${toSq}`);
      this.drawArrow(fromSq, toSq, "engine", offset);

      const castlingRook = this.detectCastlingRook(fromSq, toSq);
      if (castlingRook) {
        this.drawArrow(castlingRook.from, castlingRook.to, "rook", 0);
      }

      if (promo) {
        this.drawPromotionBadge(toSq, promo);
        promoRendered = true;
      }
    }

    // 3. Render Human Mode move (dashed amber)
    if (humanInsight) {
      if (humanInsight.humanMove?.length >= 4) {
        const hFrom = humanInsight.humanMove.slice(0, 2);
        const hTo = humanInsight.humanMove.slice(2, 4);
        const hPromo =
          humanInsight.humanMove.length > 4 ? humanInsight.humanMove[4].toLowerCase() : null;

        this.drawHighlight(hFrom, "rgba(245, 158, 11, 0.22)");
        this.drawHighlight(hTo, "rgba(245, 158, 11, 0.34)");
        const offset = reserveOffset(`${hFrom}:${hTo}`);
        this.drawArrow(hFrom, hTo, "human", offset);

        if (hPromo && !promoRendered) {
          this.drawPromotionBadge(hTo, hPromo);
        }
      }
      this.renderInsightBanner(
        humanInsight.insightText,
        Boolean(bookData?.activeGambit || bookData?.sneakyPivot)
      );
    } else if (bookData?.moves?.[0]) {
      const featured =
        bookData.moves.find(
          (m) => m.isGambitFollowUp || m.isGambitPivot || m.category === "gambit"
        ) || bookData.moves[0];
      const prefix = featured.isGambitPivot
        ? "⚡ Gambit Pivot"
        : featured.isGambitFollowUp
        ? "⚡ Gambit Follow-Up"
        : featured.category === "gambit"
        ? "⚡ Gambit Idea"
        : "Opening Idea";
      this.renderInsightBanner(
        `${prefix} (${featured.name} — ${featured.san}): ${featured.idea}.`,
        Boolean(featured.isGambitFollowUp || featured.isGambitPivot)
      );
    }

    this.renderEvalBadge(scoreType, scoreValue, false);
  }

  renderThinking(sideLabel) {
    if (!this.visible || !this.shadow) return;
    if (sideLabel) {
      if (!this.sidePill) {
        this.sidePill = document.createElement("div");
        this.sidePill.className = "side-pill";
        this.shadow.appendChild(this.sidePill);
      }
      this.sidePill.textContent = sideLabel;
    }
    this.renderEvalBadge(null, null, true);
  }

  renderInsightBanner(text, isGambitTheme = false) {
    if (!this.shadow || !text) return;
    if (!this.insightBanner) {
      this.insightBanner = document.createElement("div");
      this.insightBanner.className = "insight-banner";
      this.shadow.appendChild(this.insightBanner);
    }
    this.insightBanner.style.borderLeftColor = isGambitTheme ? "#d946ef" : "#f59e0b";
    this.insightBanner.style.color = isGambitTheme ? "#f5d0fe" : "#fef3c7";
    this.insightBanner.textContent = text;
  }

  drawHighlight(square, fill) {
    const coords = this.parseSquare(square);
    if (!coords) return;
    const m = this.getSquareMetrics(coords.file, coords.rank);

    const rect = document.createElementNS(this.ns, "rect");
    rect.classList.add("overlay-dynamic");
    rect.setAttribute("x", m.x);
    rect.setAttribute("y", m.y);
    rect.setAttribute("width", m.size);
    rect.setAttribute("height", m.size);
    rect.setAttribute("fill", fill);
    this.svg.appendChild(rect);
  }

  drawArrow(fromSq, toSq, kind, offsetPx = 0) {
    const from = this.parseSquare(fromSq);
    const to = this.parseSquare(toSq);
    if (!from || !to) return;

    const p1 = this.getSquareMetrics(from.file, from.rank);
    const p2 = this.getSquareMetrics(to.file, to.rank);

    const dx = p2.cx - p1.cx;
    const dy = p2.cy - p1.cy;
    const len = Math.hypot(dx, dy);
    if (len === 0) return;

    const ux = dx / len;
    const uy = dy / len;
    const px = -uy;
    const py = ux;

    const startTrim = p1.size * 0.25;
    const endTrim = p1.size * 0.32;

    const line = document.createElementNS(this.ns, "line");
    line.classList.add("overlay-dynamic");
    line.setAttribute("x1", p1.cx + px * offsetPx + ux * startTrim);
    line.setAttribute("y1", p1.cy + py * offsetPx + uy * startTrim);
    line.setAttribute("x2", p2.cx + px * offsetPx - ux * endTrim);
    line.setAttribute("y2", p2.cy + py * offsetPx - uy * endTrim);
    line.setAttribute("stroke-linecap", "round");

    if (kind === "gambit-followup") {
      line.setAttribute("stroke", "rgba(217, 70, 239, 0.98)");
      line.setAttribute("stroke-width", "7.5");
      line.setAttribute("filter", "url(#gambit-glow)");
      line.setAttribute("marker-end", "url(#book-gambit-head)");
    } else if (kind === "book-gambit") {
      line.setAttribute("stroke", "rgba(217, 70, 239, 0.92)");
      line.setAttribute("stroke-width", "6");
      line.setAttribute("stroke-dasharray", "6,4");
      line.setAttribute("marker-end", "url(#book-gambit-head)");
    } else if (kind === "book-main") {
      line.setAttribute("stroke", "rgba(16, 185, 129, 0.85)");
      line.setAttribute("stroke-width", "6");
      line.setAttribute("marker-end", "url(#book-main-head)");
    } else if (kind === "human") {
      line.setAttribute("stroke", "rgba(245, 158, 11, 0.96)");
      line.setAttribute("stroke-width", "6");
      line.setAttribute("stroke-dasharray", "10,6");
      line.setAttribute("marker-end", "url(#human-arrow-head)");
    } else if (kind === "rook") {
      line.setAttribute("stroke", "rgba(0, 200, 255, 0.7)");
      line.setAttribute("stroke-width", "5");
      line.setAttribute("stroke-dasharray", "8,6");
      line.setAttribute("marker-end", "url(#rook-arrow-head)");
    } else {
      line.setAttribute("stroke", "rgba(0, 220, 255, 0.92)");
      line.setAttribute("stroke-width", "7.5");
      line.setAttribute("marker-end", "url(#primary-arrow-head)");
    }

    this.svg.appendChild(line);
  }

  detectCastlingRook(fromSq, toSq) {
    const map = {
      "e1:g1": { from: "h1", to: "f1" },
      "e1:c1": { from: "a1", to: "d1" },
      "e8:g8": { from: "h8", to: "f8" },
      "e8:c8": { from: "a8", to: "d8" }
    };
    return map[`${fromSq}:${toSq}`] || null;
  }

  drawPromotionBadge(square, pieceChar) {
    const coords = this.parseSquare(square);
    if (!coords || !this.shadow) return;
    const m = this.getSquareMetrics(coords.file, coords.rank);
    const isWhite = coords.rank === 8;
    const symbols = isWhite
      ? { q: "♕", r: "♖", b: "♗", n: "♘" }
      : { q: "♛", r: "♜", b: "♝", n: "♞" };

    const badge = document.createElement("div");
    badge.className = "promo-badge";
    badge.style.left = `${m.x + m.size - 28}px`;
    badge.style.top = `${m.y + 4}px`;
    badge.textContent = symbols[pieceChar] || symbols.q;

    this.shadow.appendChild(badge);
    this.promoBadge = badge;
  }

  renderEvalBadge(scoreType, scoreValue, thinking) {
    if (!this.shadow) return;
    if (!this.evalBadge) {
      this.evalBadge = document.createElement("div");
      this.evalBadge.className = "eval-badge";
      this.shadow.appendChild(this.evalBadge);
    }

    if (thinking) {
      this.evalBadge.textContent = "…";
      this.evalBadge.style.color = "#fbbf24";
      return;
    }

    if (scoreType === "mate") {
      const sign = scoreValue > 0 ? "+" : "-";
      this.evalBadge.textContent = `${sign}M${Math.abs(scoreValue)}`;
      this.evalBadge.style.color = scoreValue > 0 ? "#4ade80" : "#f87171";
      return;
    }

    const pawns = (scoreValue || 0) / 100;
    const abs = Math.abs(pawns);
    const sign = pawns > 0 ? "+" : pawns < 0 ? "-" : "";
    this.evalBadge.textContent = `${sign}${abs >= 10 ? abs.toFixed(0) : abs.toFixed(1)}`;
    this.evalBadge.style.color = abs < 0.3 ? "#fbbf24" : pawns > 0 ? "#4ade80" : "#f87171";
  }

  clearGraphics() {
    if (this.svg) {
      this.svg.querySelectorAll(".overlay-dynamic").forEach((el) => el.remove());
    }
    if (this.promoBadge) {
      this.promoBadge.remove();
      this.promoBadge = null;
    }
    if (this.insightBanner) {
      this.insightBanner.remove();
      this.insightBanner = null;
    }
    if (this.openingPill) {
      this.openingPill.remove();
      this.openingPill = null;
    }
  }

  clear() {
    this.clearGraphics();
    this.clearSideStatus();
    if (this.evalBadge) {
      this.evalBadge.remove();
      this.evalBadge = null;
    }
  }

  destroy() {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    this.clear();
    if (this.host) {
      this.host.remove();
      this.host = null;
    }
    this.shadow = null;
    this.svg = null;
    this.boardEl = null;
  }
}

window.ChessBoardOverlay = ChessBoardOverlay;
