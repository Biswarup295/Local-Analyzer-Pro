class ChessBoardOverlay {
  constructor() {
    this.host = null;
    this.shadow = null;
    this.svg = null;
    this.evalBadge = null;
    this.evalBar = null;
    this.evalBarWhite = null;
    this.evalBarText = null;
    this.promoBadge = null;
    this.insightBanner = null;
    this.sidePill = null;
    this.openingPill = null;
    this.hoverTooltip = null;
    this.qualityBadge = null;
    this.qualityTimer = null;
    this.resizeObserver = null;
    this.boardEl = null;
    this.isFlipped = false;
    this.visible = true;
    this.evalBarEnabled = true;
    this.ns = "http://www.w3.org/2000/svg";

    // Metadata for rendered arrows so cursor hover can inspect them without blocking board clicks
    this.renderedArrows = [];
    this.hoveredArrowId = null;
    this.ghostElements = [];
    this.onMouseMoveBound = this.handleMouseMove.bind(this);
    this.mouseListenerActive = false;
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
      .arrow-group {
        transition: opacity 0.14s ease;
      }
      .arrow-group.dimmed {
        opacity: 0.22;
      }
      .arrow-pill-bg {
        fill: rgba(15, 15, 20, 0.92);
        stroke: rgba(245, 158, 11, 0.75);
        stroke-width: 1;
      }
      .arrow-pill-text {
        fill: #fef3c7;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 10.5px;
        font-weight: 700;
        text-anchor: middle;
        dominant-baseline: central;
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
      .eval-bar {
        position: absolute;
        top: 0;
        bottom: 0;
        left: -15px;
        width: 11px;
        background: #27272a;
        border: 1px solid rgba(255, 255, 255, 0.22);
        border-radius: 4px;
        overflow: hidden;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
        pointer-events: none;
        z-index: 9;
      }
      .eval-bar-white {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 50%;
        background: #f4f4f5;
        transition: height 0.28s ease;
      }
      .eval-bar.flipped .eval-bar-white {
        bottom: auto;
        top: 0;
      }
      .eval-bar-mid {
        position: absolute;
        left: 0;
        right: 0;
        top: 50%;
        height: 1px;
        background: rgba(245, 158, 11, 0.7);
        z-index: 2;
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
        max-width: 54%;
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
      .quality-badge {
        position: absolute;
        top: 8px;
        right: 8px;
        padding: 4px 10px;
        border-radius: 6px;
        background: rgba(15, 15, 20, 0.92);
        border: 1.5px solid #22c55e;
        font-family: system-ui, -apple-system, sans-serif;
        font-size: 11.5px;
        font-weight: 700;
        color: #ffffff;
        box-shadow: 0 3px 10px rgba(0, 0, 0, 0.5);
        pointer-events: none;
        z-index: 20;
        animation: fadePop 0.18s ease-out;
      }
      @keyframes fadePop {
        from { opacity: 0; transform: translateY(-4px) scale(0.96); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .hover-tooltip {
        position: absolute;
        max-width: 255px;
        padding: 8px 10px;
        background: rgba(16, 16, 22, 0.97);
        border: 1px solid rgba(255, 255, 255, 0.22);
        border-radius: 7px;
        box-shadow: 0 8px 22px rgba(0, 0, 0, 0.65);
        font-family: system-ui, -apple-system, sans-serif;
        color: #fafafa;
        pointer-events: none;
        z-index: 30;
        display: none;
      }
      .tt-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 3px;
      }
      .tt-move {
        font-size: 13px;
        font-weight: 800;
        color: #ffffff;
      }
      .tt-badge {
        font-size: 10px;
        font-weight: 700;
        padding: 1px 6px;
        border-radius: 4px;
        background: rgba(245, 158, 11, 0.2);
        color: #fde68a;
        white-space: nowrap;
      }
      .tt-opening {
        font-size: 11.5px;
        font-weight: 700;
        color: #e9d5ff;
        margin-bottom: 3px;
      }
      .tt-idea {
        font-size: 11px;
        line-height: 1.35;
        color: #d4d4d8;
      }
      .tt-pv {
        margin-top: 5px;
        padding-top: 4px;
        border-top: 1px solid rgba(255, 255, 255, 0.12);
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 10.5px;
        color: #93c5fd;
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
      <marker id="human-1-head" markerWidth="4.5" markerHeight="4.5" refX="2.8" refY="2.25" orient="auto">
        <polygon points="0 0, 4.5 2.25, 0 4.5" fill="rgba(245, 158, 11, 0.98)" />
      </marker>
      <marker id="human-2-head" markerWidth="4.2" markerHeight="4.2" refX="2.6" refY="2.1" orient="auto">
        <polygon points="0 0, 4.2 2.1, 0 4.2" fill="rgba(251, 191, 36, 0.88)" />
      </marker>
      <marker id="human-3-head" markerWidth="4.0" markerHeight="4.0" refX="2.5" refY="2.0" orient="auto">
        <polygon points="0 0, 4.0 2.0, 0 4.0" fill="rgba(253, 224, 71, 0.78)" />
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
      <marker id="ghost-reply-head" markerWidth="4.2" markerHeight="4.2" refX="2.6" refY="2.1" orient="auto">
        <polygon points="0 0, 4.2 2.1, 0 4.2" fill="rgba(248, 113, 113, 0.88)" />
      </marker>
    `;
    svg.appendChild(defs);

    const tooltip = document.createElement("div");
    tooltip.className = "hover-tooltip";

    shadow.appendChild(style);
    shadow.appendChild(svg);
    shadow.appendChild(tooltip);
    parent.appendChild(host);

    this.host = host;
    this.shadow = shadow;
    this.svg = svg;
    this.hoverTooltip = tooltip;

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
    if (this.evalBar) {
      this.evalBar.classList.toggle("flipped", this.isFlipped);
    }
  }

  setVisible(visible) {
    this.visible = visible;
    if (!visible) this.clear();
  }

  setEvalBarEnabled(enabled) {
    this.evalBarEnabled = Boolean(enabled);
    if (!this.evalBarEnabled && this.evalBar) {
      this.evalBar.remove();
      this.evalBar = null;
      this.evalBarWhite = null;
    }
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

  // Convert UCI PV string into human-readable SAN (first 3 plies)
  formatPvSan(fen, pvStr) {
    if (!pvStr || typeof Chess === "undefined" || !fen) return "";
    try {
      const g = new Chess(fen);
      const ucis = pvStr.trim().split(/\s+/).slice(0, 4);
      const sans = [];
      for (const u of ucis) {
        if (u.length < 4) break;
        const m = g.move({
          from: u.slice(0, 2),
          to: u.slice(2, 4),
          promotion: u[4] ? u[4].toLowerCase() : undefined
        });
        if (!m) break;
        sans.push(m.san);
      }
      return sans.join(" → ");
    } catch {
      return "";
    }
  }

  // Point-to-segment distance for cursor hover hit testing
  distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const l2 = dx * dx + dy * dy;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  enableMouseHover() {
    if (this.mouseListenerActive) return;
    document.addEventListener("mousemove", this.onMouseMoveBound, { passive: true });
    this.mouseListenerActive = true;
  }

  disableMouseHover() {
    if (!this.mouseListenerActive) return;
    document.removeEventListener("mousemove", this.onMouseMoveBound);
    this.mouseListenerActive = false;
  }

  handleMouseMove(event) {
    if (!this.visible || !this.boardEl || this.renderedArrows.length === 0) {
      this.clearHoverState();
      return;
    }

    const rect = this.boardEl.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
      this.clearHoverState();
      return;
    }

    let bestArrow = null;
    let bestDist = 17; // px hover tolerance around arrow shaft/head

    for (const arrow of this.renderedArrows) {
      const d = this.distToSegment(x, y, arrow.x1, arrow.y1, arrow.x2, arrow.y2);
      if (d < bestDist) {
        bestDist = d;
        bestArrow = arrow;
      }
    }

    if (!bestArrow) {
      this.clearHoverState();
      return;
    }

    if (this.hoveredArrowId !== bestArrow.id) {
      this.hoveredArrowId = bestArrow.id;
      this.applyHoverVisuals(bestArrow);
    }

    this.positionTooltip(bestArrow, x, y, rect.width, rect.height);
  }

  applyHoverVisuals(hoveredArrow) {
    // Dim all non-hovered arrows
    for (const a of this.renderedArrows) {
      if (a.groupEl) {
        a.groupEl.classList.toggle("dimmed", a.id !== hoveredArrow.id);
      }
    }

    // Clear previous ghost reply arrow
    this.clearGhostArrow();

    // Draw faint red ghost arrow for opponent's expected reply (ponder move)
    if (hoveredArrow.ponder && hoveredArrow.ponder.length >= 4) {
      this.drawGhostReplyArrow(
        hoveredArrow.ponder.slice(0, 2),
        hoveredArrow.ponder.slice(2, 4)
      );
    }

    if (!this.hoverTooltip) return;
    const openingHtml = hoveredArrow.openingName
      ? `<div class="tt-opening">📖 ${this.escapeHtml(hoveredArrow.openingName)}</div>`
      : "";
    const ideaHtml = hoveredArrow.idea
      ? `<div class="tt-idea">${this.escapeHtml(hoveredArrow.idea)}</div>`
      : "";
    const pvHtml = hoveredArrow.pvSan
      ? `<div class="tt-pv">Line: ${this.escapeHtml(hoveredArrow.pvSan)}</div>`
      : "";

    this.hoverTooltip.innerHTML = `
      <div class="tt-header">
        <span class="tt-move">${this.escapeHtml(hoveredArrow.san || hoveredArrow.uci)}</span>
        <span class="tt-badge" style="background:${hoveredArrow.badgeBg};color:${hoveredArrow.badgeColor};">${this.escapeHtml(hoveredArrow.badgeText)}</span>
      </div>
      ${openingHtml}
      ${ideaHtml}
      ${pvHtml}
    `;
    this.hoverTooltip.style.display = "block";
  }

  positionTooltip(_arrow, cursorX, cursorY, boardW, boardH) {
    if (!this.hoverTooltip) return;
    const tipW = this.hoverTooltip.offsetWidth || 220;
    const tipH = this.hoverTooltip.offsetHeight || 75;

    let left = cursorX + 16;
    if (left + tipW > boardW - 4) {
      left = Math.max(4, cursorX - tipW - 16);
    }
    let top = cursorY - tipH - 12;
    if (top < 4) {
      top = Math.min(boardH - tipH - 4, cursorY + 18);
    }

    this.hoverTooltip.style.left = `${left}px`;
    this.hoverTooltip.style.top = `${top}px`;
  }

  clearGhostArrow() {
    for (const el of this.ghostElements) {
      el.remove();
    }
    this.ghostElements = [];
  }

  clearHoverState() {
    if (this.hoveredArrowId === null && this.ghostElements.length === 0) return;
    this.hoveredArrowId = null;
    for (const a of this.renderedArrows) {
      if (a.groupEl) a.groupEl.classList.remove("dimmed");
    }
    this.clearGhostArrow();
    if (this.hoverTooltip) {
      this.hoverTooltip.style.display = "none";
    }
  }

  drawGhostReplyArrow(fromSq, toSq) {
    const from = this.parseSquare(fromSq);
    const to = this.parseSquare(toSq);
    if (!from || !to || !this.svg) return;

    const p1 = this.getSquareMetrics(from.file, from.rank);
    const p2 = this.getSquareMetrics(to.file, to.rank);
    const dx = p2.cx - p1.cx;
    const dy = p2.cy - p1.cy;
    const len = Math.hypot(dx, dy);
    if (len === 0) return;

    const ux = dx / len;
    const uy = dy / len;
    const startTrim = p1.size * 0.24;
    const endTrim = p1.size * 0.30;

    const line = document.createElementNS(this.ns, "line");
    line.classList.add("overlay-dynamic");
    line.setAttribute("x1", p1.cx + ux * startTrim);
    line.setAttribute("y1", p1.cy + uy * startTrim);
    line.setAttribute("x2", p2.cx - ux * endTrim);
    line.setAttribute("y2", p2.cy - uy * endTrim);
    line.setAttribute("stroke", "rgba(248, 113, 113, 0.85)");
    line.setAttribute("stroke-width", "5.5");
    line.setAttribute("stroke-dasharray", "7,5");
    line.setAttribute("stroke-linecap", "round");
    line.setAttribute("marker-end", "url(#ghost-reply-head)");

    this.svg.appendChild(line);
    this.ghostElements.push(line);
  }

  escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  renderMoveQuality(quality) {
    if (!this.visible || !this.shadow || !quality) return;
    if (this.qualityTimer) clearTimeout(this.qualityTimer);
    if (!this.qualityBadge) {
      this.qualityBadge = document.createElement("div");
      this.qualityBadge.className = "quality-badge";
      this.shadow.appendChild(this.qualityBadge);
    }
    this.qualityBadge.style.borderColor = quality.color || "#22c55e";
    this.qualityBadge.style.color = quality.color || "#ffffff";
    const moveTxt = quality.san ? `${quality.san} · ` : "";
    this.qualityBadge.textContent = `${moveTxt}${quality.label}`;

    this.qualityTimer = setTimeout(() => {
      if (this.qualityBadge) {
        this.qualityBadge.remove();
        this.qualityBadge = null;
      }
    }, 2600);
  }

  renderEvalBar(whiteCpScore, scoreType, whiteMateValue) {
    if (!this.shadow || !this.evalBarEnabled) return;

    if (!this.evalBar) {
      const bar = document.createElement("div");
      bar.className = "eval-bar";
      bar.classList.toggle("flipped", this.isFlipped);

      const whiteFill = document.createElement("div");
      whiteFill.className = "eval-bar-white";

      const mid = document.createElement("div");
      mid.className = "eval-bar-mid";

      bar.appendChild(whiteFill);
      bar.appendChild(mid);
      this.shadow.appendChild(bar);
      this.evalBar = bar;
      this.evalBarWhite = whiteFill;
    }

    this.evalBar.classList.toggle("flipped", this.isFlipped);

    let whitePct = 50;
    if (scoreType === "mate") {
      whitePct = whiteMateValue > 0 ? 98 : 2;
    } else {
      // Logistic mapping: +/- 400 cp fills ~90% smoothly
      const clamped = Math.max(-1000, Math.min(1000, Number(whiteCpScore) || 0));
      whitePct = 50 + 48 * (2 / (1 + Math.exp(-0.0042 * clamped)) - 1);
    }

    this.evalBarWhite.style.height = `${Math.max(2, Math.min(98, whitePct)).toFixed(1)}%`;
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
        !bookData.detectedOpening &&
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

    const gambitCount = (bookData.moves || []).filter((m) => m.category === "gambit").length;
    const suffix = gambitCount > 0 ? ` · ⚡ ${gambitCount} Gambit${gambitCount > 1 ? "s" : ""}` : "";
    this.openingPill.textContent = `${bookData.opening || bookData.detectedOpening}${suffix}`;
  }

  renderAnalysis({
    fen,
    turn = "w",
    bestMove,
    ponder,
    pv,
    candidates = [],
    scoreType,
    scoreValue,
    depth,
    humanInsight,
    humanModeEnabled = false,
    showEngineInHumanMode = false,
    maxArrows = 3,
    sideLabel,
    bookData,
    openingResolver = null
  }) {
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
      const offsets = [0, -7, 7, -14, 14];
      return offsets[idx] ?? 0;
    };

    const arrowCap = maxArrows > 0 ? maxArrows : 99;
    let totalArrowsDrawn = 0;

    // Helper to resolve opening name for any hovered arrow
    const resolveOpeningName = (uci, fallbackName = null) => {
      if (fallbackName) return fallbackName;
      if (openingResolver) {
        const info = openingResolver(fen, uci);
        if (info?.openingName) return info.openingName;
      }
      return bookData?.detectedOpening || bookData?.opening || null;
    };

    // 1. Render Human Mode 2–3 Natural Human Options (Primary when Human Mode is ON)
    let promoRendered = false;
    if (humanModeEnabled && humanInsight?.options?.length > 0) {
      const humanLimit = Math.min(humanInsight.options.length, Math.max(2, Math.min(3, arrowCap)));
      const kinds = ["human-1", "human-2", "human-3"];

      for (let i = 0; i < humanLimit; i++) {
        const opt = humanInsight.options[i];
        if (!opt.uci || opt.uci.length < 4) continue;
        const hFrom = opt.uci.slice(0, 2);
        const hTo = opt.uci.slice(2, 4);
        const hPromo = opt.uci.length > 4 ? opt.uci[4].toLowerCase() : null;

        if (i === 0) {
          this.drawHighlight(hFrom, "rgba(245, 158, 11, 0.22)");
          this.drawHighlight(hTo, "rgba(245, 158, 11, 0.34)");
        } else {
          this.drawHighlight(hTo, "rgba(251, 191, 36, 0.18)");
        }

        const offset = reserveOffset(`${hFrom}:${hTo}`);
        const pctLabel = `${Math.round(opt.probabilityPct)}%`;
        const openName = resolveOpeningName(opt.uci, opt.bookEntry?.name || null);
        const sourceTag =
          opt.source === "anti-repeat"
            ? `Breaks Loop`
            : opt.source === "maia3"
            ? `Maia-3 · ${pctLabel}`
            : opt.source === "blunder-guard"
            ? `Blunder Guard`
            : `Human #${i + 1} · ${pctLabel}`;

        this.drawArrow(hFrom, hTo, kinds[i] || "human-3", offset, {
          uci: opt.uci,
          san: opt.san,
          pillLabel: pctLabel,
          openingName: openName,
          idea: opt.positionalNote,
          pvSan: this.formatPvSan(fen, opt.pv),
          ponder: opt.ponder,
          badgeText: sourceTag,
          badgeBg: "rgba(245, 158, 11, 0.22)",
          badgeColor: "#fde68a"
        });
        totalArrowsDrawn++;

        if (hPromo && !promoRendered) {
          this.drawPromotionBadge(hTo, hPromo);
          promoRendered = true;
        }
      }
    }

    // 2. Render Opening / Gambit Book Arrows (capped by maxArrows)
    if (bookData?.moves && bookData.moves.length > 0) {
      const drawnHumanUcis = new Set((humanInsight?.options || []).map((o) => o.uci));
      for (const bm of bookData.moves) {
        if (totalArrowsDrawn >= arrowCap) break;
        if (!bm.uci || bm.uci.length < 4) continue;
        if (humanModeEnabled && drawnHumanUcis.has(bm.uci)) continue;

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
            isGambit ? "rgba(217, 70, 239, 0.24)" : "rgba(16, 185, 129, 0.20)"
          );
        }

        const candMatch = candidates.find((c) => c.move === bm.uci);
        const offset = reserveOffset(`${bFrom}:${bTo}`);
        this.drawArrow(
          bFrom,
          bTo,
          isPriorityPurple ? "gambit-followup" : isGambit ? "book-gambit" : "book-main",
          offset,
          {
            uci: bm.uci,
            san: bm.san,
            openingName: bm.name || bookData.opening,
            idea: bm.idea,
            pvSan: candMatch?.pv ? this.formatPvSan(fen, candMatch.pv) : "",
            ponder: candMatch?.ponder || null,
            badgeText: isPriorityPurple
              ? "⚡ Gambit Follow-Up"
              : isGambit
              ? "⚡ Gambit"
              : "Book Line",
            badgeBg: isGambit ? "rgba(192, 132, 252, 0.25)" : "rgba(16, 185, 129, 0.22)",
            badgeColor: isGambit ? "#f5d0fe" : "#6ee7b7"
          }
        );
        totalArrowsDrawn++;
      }
    }

    // 3. Render Stockfish Best Move (Cyan) — HIDDEN by default in Human Mode to avoid engine bias
    const shouldDrawEngine = !humanModeEnabled || showEngineInHumanMode;
    if (shouldDrawEngine && bestMove && bestMove.length >= 4) {
      const fromSq = bestMove.slice(0, 2);
      const toSq = bestMove.slice(2, 4);
      const promo = bestMove.length > 4 ? bestMove[4].toLowerCase() : null;

      this.drawHighlight(fromSq, "rgba(0, 200, 255, 0.24)");
      this.drawHighlight(toSq, "rgba(0, 220, 255, 0.34)");
      const offset = reserveOffset(`${fromSq}:${toSq}`);
      const openInfo = openingResolver ? openingResolver(fen, bestMove) : null;
      const pvSan = this.formatPvSan(fen, pv || bestMove);
      const sanTop = pvSan ? pvSan.split(" → ")[0] : bestMove;

      this.drawArrow(fromSq, toSq, "engine", offset, {
        uci: bestMove,
        san: sanTop,
        openingName: resolveOpeningName(bestMove, openInfo?.openingName || null),
        idea: openInfo?.idea || `Top Stockfish recommendation (depth ${depth || "—"})`,
        pvSan,
        ponder,
        badgeText: `Engine d${depth || ""}`,
        badgeBg: "rgba(0, 220, 255, 0.2)",
        badgeColor: "#67e8f9"
      });

      const castlingRook = this.detectCastlingRook(fromSq, toSq);
      if (castlingRook) {
        this.drawArrow(castlingRook.from, castlingRook.to, "rook", 0, null);
      }

      if (promo && !promoRendered) {
        this.drawPromotionBadge(toSq, promo);
        promoRendered = true;
      }
    }

    // 4. Insight Banner
    if (humanModeEnabled && humanInsight) {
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

    // 5. Eval Badge + Normalized White-Perspective Eval Bar
    const signFlip = turn === "b" ? -1 : 1;
    const whiteScoreVal = (Number(scoreValue) || 0) * signFlip;
    this.renderEvalBadge(scoreType, whiteScoreVal, false);
    this.renderEvalBar(whiteScoreVal, scoreType, whiteScoreVal);

    if (this.renderedArrows.length > 0) {
      this.enableMouseHover();
    } else {
      this.disableMouseHover();
    }
  }

  renderThinking(sideLabel, customText = "…") {
    if (!this.visible || !this.shadow) return;
    if (sideLabel) {
      if (!this.sidePill) {
        this.sidePill = document.createElement("div");
        this.sidePill.className = "side-pill";
        this.shadow.appendChild(this.sidePill);
      }
      this.sidePill.textContent = sideLabel;
    }
    this.renderEvalBadge(null, null, true, customText);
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

  drawArrow(fromSq, toSq, kind, offsetPx = 0, hoverMeta = null) {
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

    const startTrim = p1.size * 0.24;
    const endTrim = p1.size * 0.31;

    const x1 = p1.cx + px * offsetPx + ux * startTrim;
    const y1 = p1.cy + py * offsetPx + uy * startTrim;
    const x2 = p2.cx + px * offsetPx - ux * endTrim;
    const y2 = p2.cy + py * offsetPx - uy * endTrim;

    const group = document.createElementNS(this.ns, "g");
    group.classList.add("overlay-dynamic", "arrow-group");

    const line = document.createElementNS(this.ns, "line");
    line.setAttribute("x1", x1);
    line.setAttribute("y1", y1);
    line.setAttribute("x2", x2);
    line.setAttribute("y2", y2);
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
      line.setAttribute("stroke", "rgba(16, 185, 129, 0.86)");
      line.setAttribute("stroke-width", "6");
      line.setAttribute("marker-end", "url(#book-main-head)");
    } else if (kind === "human-1") {
      line.setAttribute("stroke", "rgba(245, 158, 11, 0.96)");
      line.setAttribute("stroke-width", "7.5");
      line.setAttribute("marker-end", "url(#human-1-head)");
    } else if (kind === "human-2") {
      line.setAttribute("stroke", "rgba(251, 191, 36, 0.85)");
      line.setAttribute("stroke-width", "6");
      line.setAttribute("stroke-dasharray", "9,5");
      line.setAttribute("marker-end", "url(#human-2-head)");
    } else if (kind === "human-3") {
      line.setAttribute("stroke", "rgba(253, 224, 71, 0.74)");
      line.setAttribute("stroke-width", "5");
      line.setAttribute("stroke-dasharray", "5,5");
      line.setAttribute("marker-end", "url(#human-3-head)");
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

    group.appendChild(line);

    // Optional inline probability pill along arrow midpoint (e.g., "38%")
    if (hoverMeta?.pillLabel) {
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const pillW = 30;
      const pillH = 16;

      const rect = document.createElementNS(this.ns, "rect");
      rect.setAttribute("class", "arrow-pill-bg");
      rect.setAttribute("x", mx - pillW / 2);
      rect.setAttribute("y", my - pillH / 2);
      rect.setAttribute("width", pillW);
      rect.setAttribute("height", pillH);
      rect.setAttribute("rx", 4);

      const text = document.createElementNS(this.ns, "text");
      text.setAttribute("class", "arrow-pill-text");
      text.setAttribute("x", mx);
      text.setAttribute("y", my);
      text.textContent = hoverMeta.pillLabel;

      group.appendChild(rect);
      group.appendChild(text);
    }

    this.svg.appendChild(group);

    if (hoverMeta) {
      this.renderedArrows.push({
        id: `arrow-${this.renderedArrows.length}`,
        x1,
        y1,
        x2,
        y2,
        groupEl: group,
        ...hoverMeta
      });
    }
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

  renderEvalBadge(scoreType, whiteScoreValue, thinking, thinkingText = "…") {
    if (!this.shadow) return;
    if (!this.evalBadge) {
      this.evalBadge = document.createElement("div");
      this.evalBadge.className = "eval-badge";
      this.shadow.appendChild(this.evalBadge);
    }

    if (thinking) {
      this.evalBadge.textContent = thinkingText;
      this.evalBadge.style.color = "#fbbf24";
      return;
    }

    if (scoreType === "mate") {
      const sign = whiteScoreValue > 0 ? "+" : "-";
      this.evalBadge.textContent = `${sign}M${Math.abs(whiteScoreValue)}`;
      this.evalBadge.style.color = whiteScoreValue > 0 ? "#4ade80" : "#f87171";
      return;
    }

    const pawns = (whiteScoreValue || 0) / 100;
    const abs = Math.abs(pawns);
    const sign = pawns > 0 ? "+" : pawns < 0 ? "-" : "";
    this.evalBadge.textContent = `${sign}${abs >= 10 ? abs.toFixed(0) : abs.toFixed(1)}`;
    this.evalBadge.style.color = abs < 0.3 ? "#fbbf24" : pawns > 0 ? "#4ade80" : "#f87171";
  }

  clearGraphics() {
    this.clearHoverState();
    this.renderedArrows = [];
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
    this.disableMouseHover();
    this.clearGraphics();
    this.clearSideStatus();
    if (this.evalBadge) {
      this.evalBadge.remove();
      this.evalBadge = null;
    }
    if (this.evalBar) {
      this.evalBar.remove();
      this.evalBar = null;
      this.evalBarWhite = null;
    }
  }

  destroy() {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.qualityTimer) {
      clearTimeout(this.qualityTimer);
      this.qualityTimer = null;
    }
    if (this.qualityBadge) {
      this.qualityBadge.remove();
      this.qualityBadge = null;
    }
    this.clear();
    if (this.host) {
      this.host.remove();
      this.host = null;
    }
    this.shadow = null;
    this.svg = null;
    this.hoverTooltip = null;
    this.boardEl = null;
  }
}

window.ChessBoardOverlay = ChessBoardOverlay;
