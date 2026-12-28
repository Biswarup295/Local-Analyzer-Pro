const ELO_ESTIMATES = {
  1: 800, 2: 1000, 3: 1200, 4: 1350, 5: 1500,
  6: 1600, 7: 1700, 8: 1800, 9: 1900, 10: 2000,
  11: 2100, 12: 2200, 13: 2350, 14: 2500, 15: 2600,
  16: 2700, 17: 2800, 18: 2900, 19: 3000, 20: 3200
};

const REPERTOIRE_ITEMS = [
  // White
  { id: "ruy-lopez", label: "Ruy Lopez", side: "w" },
  { id: "italian", label: "Italian", side: "w" },
  { id: "scotch", label: "Scotch", side: "w" },
  { id: "vienna", label: "Vienna", side: "w" },
  { id: "kings-gambit", label: "King's Gambit", side: "w" },
  { id: "four-knights", label: "4 Knights", side: "w" },
  { id: "queens-gambit", label: "Queen's Gambit", side: "w" },
  { id: "london", label: "London", side: "w" },
  { id: "catalan", label: "Catalan", side: "w" },
  { id: "trompowsky", label: "Trompowsky", side: "w" },
  { id: "colle", label: "Colle", side: "w" },
  { id: "english", label: "English", side: "w" },
  { id: "reti", label: "Réti / KIA", side: "w" },
  { id: "birds", label: "Bird's", side: "w" },
  // Black
  { id: "najdorf", label: "Najdorf", side: "b" },
  { id: "dragon", label: "Dragon", side: "b" },
  { id: "sveshnikov", label: "Sveshnikov", side: "b" },
  { id: "caro-kann", label: "Caro-Kann", side: "b" },
  { id: "french", label: "French", side: "b" },
  { id: "petroff", label: "Petroff", side: "b" },
  { id: "berlin", label: "Berlin", side: "b" },
  { id: "marshall", label: "Marshall", side: "b" },
  { id: "scandinavian", label: "Scandi", side: "b" },
  { id: "pirc", label: "Pirc/Alekhine", side: "b" },
  { id: "qgd", label: "QGD / QGA", side: "b" },
  { id: "slav", label: "Slav", side: "b" },
  { id: "nimzo", label: "Nimzo/Ragozin", side: "b" },
  { id: "grunfeld", label: "Grünfeld", side: "b" },
  { id: "kid", label: "King's Indian", side: "b" },
  { id: "benoni", label: "Benoni/Benko", side: "b" },
  { id: "dutch", label: "Dutch", side: "b" }
];

const els = {
  container: document.getElementById("popup-container"),
  enabledToggle: document.getElementById("enabled-toggle"),
  analysisToggle: document.getElementById("analysis-toggle"),
  evalBarToggle: document.getElementById("eval-bar-toggle"),
  sideButtons: document.querySelectorAll("#side-selector .seg-btn"),
  openingsToggle: document.getElementById("openings-toggle"),
  openingsControls: document.getElementById("openings-controls"),
  openingStyleButtons: document.querySelectorAll("#opening-style-selector .seg-btn"),
  maxArrowsButtons: document.querySelectorAll("#max-arrows-selector .mini-pill"),
  repWhitePills: document.getElementById("rep-white-pills"),
  repBlackPills: document.getElementById("rep-black-pills"),
  repCount: document.getElementById("repertoire-count"),
  clearRepertoireBtn: document.getElementById("clear-repertoire-btn"),
  bookMovesCard: document.getElementById("book-moves-card"),
  depthInput: document.getElementById("depth-input"),
  depthNum: document.getElementById("depth-num"),
  depthValue: document.getElementById("depth-value"),
  humanModeToggle: document.getElementById("human-mode-toggle"),
  humanControls: document.getElementById("human-controls"),
  maiaDot: document.getElementById("maia-dot"),
  maiaStatusText: document.getElementById("maia-status-text"),
  maiaToggle: document.getElementById("maia-toggle"),
  humanRatingInput: document.getElementById("human-rating-input"),
  humanRatingValue: document.getElementById("human-rating-value"),
  humanRatingTier: document.getElementById("human-rating-tier"),
  blunderGuardToggle: document.getElementById("blunder-guard-toggle"),
  humanPacingToggle: document.getElementById("human-pacing-toggle"),
  showEngineHumanToggle: document.getElementById("show-engine-human-toggle"),
  humanOptionsList: document.getElementById("human-options-list"),
  analyzeGameBtn: document.getElementById("analyze-game-btn"),
  wholeGameProgress: document.getElementById("whole-game-progress"),
  wholeGameBar: document.getElementById("whole-game-bar"),
  wholeGameStatus: document.getElementById("whole-game-status"),
  wholeGameReport: document.getElementById("whole-game-report"),
  evalScore: document.getElementById("eval-score"),
  evalPv: document.getElementById("eval-pv"),
  statusDot: document.getElementById("status-dot"),
  statusText: document.getElementById("status-text")
};

let selectedRepertoire = new Set();

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function getRatingTierLabel(elo) {
  if (elo <= 850) return "Beginner (600–850)";
  if (elo <= 1150) return "Casual Club (900–1150)";
  if (elo <= 1450) return "Intermediate (1200–1450)";
  if (elo <= 1850) return "Tournament Player (1500–1850)";
  if (elo <= 2200) return "Expert / Candidate (1900–2200)";
  return "Master Level (2300–2800)";
}

function setActiveSideUI(side) {
  els.sideButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.side === side);
  });
}

function setActiveOpeningStyleUI(style) {
  els.openingStyleButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.style === style);
  });
}

function setActiveMaxArrowsUI(maxVal) {
  const valStr = String(maxVal ?? 3);
  els.maxArrowsButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.max === valStr);
  });
}

function renderRepertoirePills() {
  const renderList = (container, side) => {
    container.innerHTML = "";
    for (const item of REPERTOIRE_ITEMS.filter((i) => i.side === side)) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "rep-pill";
      btn.textContent = item.label;
      btn.classList.toggle("active", selectedRepertoire.has(item.id));
      btn.addEventListener("click", () => {
        if (selectedRepertoire.has(item.id)) selectedRepertoire.delete(item.id);
        else selectedRepertoire.add(item.id);
        btn.classList.toggle("active", selectedRepertoire.has(item.id));
        updateRepertoireCount();
        chrome.storage.local.set({ myOpenings: Array.from(selectedRepertoire) });
      });
      container.appendChild(btn);
    }
  };

  renderList(els.repWhitePills, "w");
  renderList(els.repBlackPills, "b");
  updateRepertoireCount();
}

function updateRepertoireCount() {
  const n = selectedRepertoire.size;
  els.repCount.textContent = n === 0 ? "All" : `${n} pinned`;
}

function renderBookCard(bookData) {
  if (!bookData || !bookData.moves || bookData.moves.length === 0) {
    els.bookMovesCard.style.display = "none";
    return;
  }

  els.bookMovesCard.style.display = "flex";
  const itemsHtml = bookData.moves
    .map((m) => {
      const isGambit = m.category === "gambit" || m.isGambitFollowUp || m.isGambitPivot;
      const badge = m.isGambitPivot
        ? `<span class="tag-gambit">⚡ Pivot / Trap</span>`
        : m.isGambitFollowUp
        ? `<span class="tag-gambit">⚡ Follow-Up</span>`
        : isGambit
        ? `<span class="tag-gambit">⚡ Gambit</span>`
        : `<span class="tag-solid">Mainline</span>`;
      return `
        <div class="book-item">
          <div class="book-item-top">
            <span>${escapeHtml(m.san)} · ${escapeHtml(m.name)}</span>
            ${badge}
          </div>
          <div style="color: #a1a1aa;">${escapeHtml(m.idea)}</div>
        </div>
      `;
    })
    .join("");

  els.bookMovesCard.innerHTML = `
    <div class="book-title">${escapeHtml(bookData.opening)}</div>
    <div class="book-list">${itemsHtml}</div>
  `;
}

function renderEval(evalData) {
  if (!evalData) return;
  const turn = (evalData.fen || "").split(/\s+/)[1] || "w";
  const flip = turn === "b" ? -1 : 1;
  const whiteVal = (evalData.scoreValue || 0) * flip;

  if (evalData.scoreType === "mate") {
    const sign = whiteVal > 0 ? "+" : "-";
    els.evalScore.textContent = `${sign}M${Math.abs(whiteVal)}`;
  } else {
    const pawns = whiteVal / 100;
    const sign = pawns > 0 ? "+" : pawns < 0 ? "-" : "";
    els.evalScore.textContent = `${sign}${Math.abs(pawns).toFixed(2)}`;
  }
  els.evalPv.textContent = evalData.pv || evalData.bestMove || "—";
}

function renderHumanOptions(insight) {
  if (!insight) return;

  if (Array.isArray(insight.options) && insight.options.length > 0) {
    const sourceLabel = insight.engineSource === "maia3" ? "Maia-3" : "Heuristic";
    els.humanOptionsList.innerHTML = insight.options
      .map((opt, idx) => {
        const prob = `${Math.round(opt.probabilityPct)}%`;
        const tag = opt.horizonTag?.label ? ` · ${escapeHtml(opt.horizonTag.label)}` : "";
        return `
          <div class="human-opt-card">
            <div class="human-opt-head">
              <span class="human-opt-san">#${idx + 1} ${escapeHtml(opt.san)}</span>
              <span class="human-opt-prob">${sourceLabel} ${prob}${tag}</span>
            </div>
            <div class="human-opt-note">${escapeHtml(opt.positionalNote)}</div>
          </div>
        `;
      })
      .join("");
    return;
  }

  if (insight.insightText) {
    els.humanOptionsList.innerHTML = `<div class="human-insight-box">${escapeHtml(insight.insightText)}</div>`;
  }
}

function renderWholeGameReport(report) {
  if (!report) return;
  els.wholeGameReport.style.display = "flex";

  const momentsHtml =
    report.keyMoments.length > 0
      ? report.keyMoments
          .map(
            (m) => `
        <div class="moment-item">
          <div class="moment-header">
            <span>Move ${m.moveNumber} · ${escapeHtml(m.category)}</span>
            <span>${escapeHtml(m.playedSan)} → Best: ${escapeHtml(m.bestSan)}</span>
          </div>
          <div>${escapeHtml(m.coachingNote)}</div>
        </div>
      `
          )
          .join("")
      : `<div class="moment-item">Clean game! All moves closely matched ${report.targetRating} Elo &amp; engine expectations.</div>`;

  els.wholeGameReport.innerHTML = `
    <div class="report-summary">
      <div class="report-stat">
        <span class="report-stat-label">${escapeHtml(report.side)} Accuracy</span>
        <span class="report-stat-val">${report.accuracy}%</span>
      </div>
      <div class="report-stat">
        <span class="report-stat-label">Played Like</span>
        <span class="report-stat-val">~${report.estimatedPerformanceElo} Elo</span>
      </div>
      <div class="report-stat">
        <span class="report-stat-label">Target</span>
        <span class="report-stat-val">${report.targetRating}</span>
      </div>
    </div>
    <div class="report-badges">
      <span class="r-pill">Best: ${report.counts.Best}</span>
      <span class="r-pill">Natural: ${report.counts["Human Natural"]}</span>
      <span class="r-pill">Inacc: ${report.counts.Inaccuracy}</span>
      <span class="r-pill">Mistake: ${report.counts.Mistake}</span>
      <span class="r-pill">Blunder: ${report.counts.Blunder}</span>
    </div>
    <div class="moments-list">${momentsHtml}</div>
    <button type="button" id="copy-report-btn" class="btn-subtle">Copy Coaching Summary</button>
  `;

  const copyBtn = document.getElementById("copy-report-btn");
  if (copyBtn) {
    copyBtn.addEventListener("click", () => {
      const lines = [
        `Local Analyzer Pro — ${report.side} Review (Target ~${report.targetRating} Elo)`,
        `Accuracy: ${report.accuracy}% | Played Like: ~${report.estimatedPerformanceElo} Elo`,
        `Best: ${report.counts.Best}, Natural: ${report.counts["Human Natural"]}, Inacc: ${report.counts.Inaccuracy}, Mistake: ${report.counts.Mistake}, Blunder: ${report.counts.Blunder}`,
        "",
        ...report.keyMoments.map(
          (m) => `Move ${m.moveNumber} (${m.category}): ${m.playedSan} -> Best ${m.bestSan} | ${m.coachingNote}`
        )
      ];
      navigator.clipboard?.writeText(lines.join("\n")).then(() => {
        copyBtn.textContent = "Copied!";
        setTimeout(() => (copyBtn.textContent = "Copy Coaching Summary"), 1400);
      });
    });
  }
}

function updateDepthLabels(depth) {
  els.depthNum.textContent = depth;
  els.depthValue.textContent = `~${ELO_ESTIMATES[depth] || 2600}`;
}

function updateHumanRatingLabels(rating) {
  els.humanRatingValue.textContent = rating;
  els.humanRatingTier.textContent = getRatingTierLabel(rating);
}

async function refreshMaiaStatus() {
  try {
    const status = await chrome.runtime.sendMessage({ type: "MAIA_STATUS" });
    if (status?.ready) {
      els.maiaDot.className = "status-dot active";
      els.maiaStatusText.textContent = "Maia-3 5M FP16 active";
    } else if (status?.available) {
      els.maiaDot.className = "status-dot active";
      els.maiaStatusText.textContent = "Maia-3 5M ready";
    } else {
      els.maiaDot.className = "status-dot amber";
      els.maiaStatusText.textContent = "Heuristic (run setup-maia.ps1)";
    }
  } catch {
    els.maiaDot.className = "status-dot amber";
    els.maiaStatusText.textContent = "Heuristic fallback";
  }
}

async function init() {
  const stored = await chrome.storage.local.get([
    "extensionEnabled",
    "analysisEnabled",
    "evalBarEnabled",
    "selectedSide",
    "openingsEnabled",
    "openingStyle",
    "maxArrows",
    "myOpenings",
    "depth",
    "humanModeEnabled",
    "humanRating",
    "maiaEnabled",
    "blunderGuardEnabled",
    "humanPacingEnabled",
    "showEngineInHumanMode",
    "lastEval",
    "lastBookData",
    "lastHumanInsight",
    "lastWholeGameReport"
  ]);

  const extensionEnabled = stored.extensionEnabled !== false;
  const analysisEnabled = stored.analysisEnabled !== false;
  const evalBarEnabled = stored.evalBarEnabled !== false;
  const selectedSide = stored.selectedSide || "white";
  const openingsEnabled = stored.openingsEnabled !== false;
  const openingStyle = stored.openingStyle || "all";
  const maxArrows = stored.maxArrows ?? 3;
  selectedRepertoire = new Set(Array.isArray(stored.myOpenings) ? stored.myOpenings : []);
  const depth = stored.depth || 15;
  const humanModeEnabled = Boolean(stored.humanModeEnabled);
  const humanRating = stored.humanRating || 1200;

  els.enabledToggle.checked = extensionEnabled;
  els.container.classList.toggle("popup-disabled", !extensionEnabled);
  els.analysisToggle.checked = analysisEnabled;
  els.evalBarToggle.checked = evalBarEnabled;
  setActiveSideUI(selectedSide);

  els.openingsToggle.checked = openingsEnabled;
  els.openingsControls.style.display = openingsEnabled ? "flex" : "none";
  setActiveOpeningStyleUI(openingStyle);
  setActiveMaxArrowsUI(maxArrows);
  renderRepertoirePills();

  els.depthInput.value = depth;
  updateDepthLabels(depth);

  els.humanModeToggle.checked = humanModeEnabled;
  els.humanControls.style.display = humanModeEnabled ? "flex" : "none";
  els.maiaToggle.checked = stored.maiaEnabled !== false;
  els.blunderGuardToggle.checked = stored.blunderGuardEnabled !== false;
  els.humanPacingToggle.checked = stored.humanPacingEnabled !== false;
  els.showEngineHumanToggle.checked = Boolean(stored.showEngineInHumanMode);
  els.humanRatingInput.value = humanRating;
  updateHumanRatingLabels(humanRating);

  renderBookCard(stored.lastBookData);
  renderEval(stored.lastEval);
  renderHumanOptions(stored.lastHumanInsight);
  renderWholeGameReport(stored.lastWholeGameReport);
  refreshMaiaStatus();

  els.enabledToggle.addEventListener("change", (e) => {
    const checked = e.target.checked;
    els.container.classList.toggle("popup-disabled", !checked);
    chrome.storage.local.set({ extensionEnabled: checked });
  });

  els.analysisToggle.addEventListener("change", (e) => {
    chrome.storage.local.set({ analysisEnabled: e.target.checked });
  });

  els.evalBarToggle.addEventListener("change", (e) => {
    chrome.storage.local.set({ evalBarEnabled: e.target.checked });
  });

  els.sideButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const side = btn.dataset.side;
      setActiveSideUI(side);
      chrome.storage.local.set({ selectedSide: side });
    });
  });

  els.openingsToggle.addEventListener("change", (e) => {
    const enabled = e.target.checked;
    els.openingsControls.style.display = enabled ? "flex" : "none";
    chrome.storage.local.set({ openingsEnabled: enabled });
  });

  els.openingStyleButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const style = btn.dataset.style;
      setActiveOpeningStyleUI(style);
      chrome.storage.local.set({ openingStyle: style });
    });
  });

  els.maxArrowsButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = parseInt(btn.dataset.max, 10);
      setActiveMaxArrowsUI(val);
      chrome.storage.local.set({ maxArrows: val });
    });
  });

  els.clearRepertoireBtn.addEventListener("click", () => {
    selectedRepertoire.clear();
    renderRepertoirePills();
    chrome.storage.local.set({ myOpenings: [] });
  });

  els.depthInput.addEventListener("input", (e) => {
    updateDepthLabels(parseInt(e.target.value, 10));
  });

  els.depthInput.addEventListener("change", (e) => {
    chrome.storage.local.set({ depth: parseInt(e.target.value, 10) });
  });

  els.humanModeToggle.addEventListener("change", (e) => {
    const enabled = e.target.checked;
    els.humanControls.style.display = enabled ? "flex" : "none";
    chrome.storage.local.set({ humanModeEnabled: enabled });
    if (enabled) refreshMaiaStatus();
  });

  els.maiaToggle.addEventListener("change", (e) => {
    chrome.storage.local.set({ maiaEnabled: e.target.checked });
  });

  els.blunderGuardToggle.addEventListener("change", (e) => {
    chrome.storage.local.set({ blunderGuardEnabled: e.target.checked });
  });

  els.humanPacingToggle.addEventListener("change", (e) => {
    chrome.storage.local.set({ humanPacingEnabled: e.target.checked });
  });

  els.showEngineHumanToggle.addEventListener("change", (e) => {
    chrome.storage.local.set({ showEngineInHumanMode: e.target.checked });
  });

  els.humanRatingInput.addEventListener("input", (e) => {
    updateHumanRatingLabels(parseInt(e.target.value, 10));
  });

  els.humanRatingInput.addEventListener("change", (e) => {
    chrome.storage.local.set({ humanRating: parseInt(e.target.value, 10) });
  });

  els.analyzeGameBtn.addEventListener("click", async () => {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!activeTab?.id) return;

    els.analyzeGameBtn.disabled = true;
    els.wholeGameProgress.style.display = "flex";
    els.wholeGameBar.style.width = "5%";
    els.wholeGameStatus.textContent = "Reading game moves…";

    try {
      const response = await chrome.tabs.sendMessage(activeTab.id, {
        type: "ANALYZE_WHOLE_GAME"
      });
      if (response?.success && response.report) {
        renderWholeGameReport(response.report);
      } else {
        els.wholeGameStatus.textContent = response?.error || "Could not analyze game.";
      }
    } catch {
      els.wholeGameStatus.textContent = "Open an active or finished game on chess.com or lichess.org.";
    } finally {
      els.analyzeGameBtn.disabled = false;
      setTimeout(() => {
        els.wholeGameProgress.style.display = "none";
      }, 1200);
    }
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.lastEval) renderEval(changes.lastEval.newValue);
    if (changes.lastBookData) renderBookCard(changes.lastBookData.newValue);
    if (changes.lastHumanInsight) renderHumanOptions(changes.lastHumanInsight.newValue);
    if (changes.lastWholeGameReport) renderWholeGameReport(changes.lastWholeGameReport.newValue);
    if (changes.wholeGameProgress?.newValue?.running) {
      const p = changes.wholeGameProgress.newValue;
      const pct = Math.round((p.current / Math.max(1, p.total)) * 100);
      els.wholeGameProgress.style.display = "flex";
      els.wholeGameBar.style.width = `${pct}%`;
      els.wholeGameStatus.textContent = `Analyzing ${p.side} move ${p.current} of ${p.total}…`;
    }
  });

  const chessTabs = await chrome.tabs.query({ url: "*://*.chess.com/*" });
  const lichessTabs = await chrome.tabs.query({ url: "*://*.lichess.org/*" });
  if (chessTabs.length + lichessTabs.length > 0) {
    els.statusDot.classList.add("active");
    els.statusText.textContent = "Connected to active chess tab";
  } else {
    els.statusText.textContent = "Open chess.com or lichess.org";
  }
}

document.addEventListener("DOMContentLoaded", init);
