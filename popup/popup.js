const ELO_ESTIMATES = {
  1: 800, 2: 1000, 3: 1200, 4: 1350, 5: 1500,
  6: 1600, 7: 1700, 8: 1800, 9: 1900, 10: 2000,
  11: 2100, 12: 2200, 13: 2350, 14: 2500, 15: 2600,
  16: 2700, 17: 2800, 18: 2900, 19: 3000, 20: 3200
};

const els = {
  container: document.getElementById("popup-container"),
  enabledToggle: document.getElementById("enabled-toggle"),
  analysisToggle: document.getElementById("analysis-toggle"),
  sideButtons: document.querySelectorAll("#side-selector .seg-btn"),
  openingsToggle: document.getElementById("openings-toggle"),
  openingsControls: document.getElementById("openings-controls"),
  openingStyleButtons: document.querySelectorAll("#opening-style-selector .seg-btn"),
  bookMovesCard: document.getElementById("book-moves-card"),
  depthInput: document.getElementById("depth-input"),
  depthNum: document.getElementById("depth-num"),
  depthValue: document.getElementById("depth-value"),
  humanModeToggle: document.getElementById("human-mode-toggle"),
  humanControls: document.getElementById("human-controls"),
  humanRatingInput: document.getElementById("human-rating-input"),
  humanRatingValue: document.getElementById("human-rating-value"),
  humanRatingTier: document.getElementById("human-rating-tier"),
  liveHumanInsight: document.getElementById("live-human-insight"),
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
            <span>${m.san} · ${m.name}</span>
            ${badge}
          </div>
          <div style="color: #a1a1aa;">${m.idea}</div>
        </div>
      `;
    })
    .join("");

  els.bookMovesCard.innerHTML = `
    <div class="book-title">${bookData.opening}</div>
    <div class="book-list">${itemsHtml}</div>
  `;
}

function renderEval(evalData) {
  if (!evalData) return;
  if (evalData.scoreType === "mate") {
    const sign = evalData.scoreValue > 0 ? "+" : "-";
    els.evalScore.textContent = `${sign}M${Math.abs(evalData.scoreValue)}`;
  } else {
    const pawns = (evalData.scoreValue || 0) / 100;
    const sign = pawns > 0 ? "+" : pawns < 0 ? "-" : "";
    els.evalScore.textContent = `${sign}${Math.abs(pawns).toFixed(2)}`;
  }
  els.evalPv.textContent = evalData.pv || evalData.bestMove || "—";
}

function renderLiveInsight(insight) {
  if (!insight?.insightText) return;
  els.liveHumanInsight.textContent = insight.insightText;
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
            <span>Move ${m.moveNumber} · ${m.category}</span>
            <span>${m.playedSan} → Best: ${m.bestSan}</span>
          </div>
          <div>${m.coachingNote}</div>
        </div>
      `
          )
          .join("")
      : `<div class="moment-item">Clean game! All moves closely matched ${report.targetRating} Elo &amp; engine expectations.</div>`;

  els.wholeGameReport.innerHTML = `
    <div class="report-summary">
      <div class="report-stat">
        <span class="report-stat-label">${report.side} Accuracy</span>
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
  `;
}

function updateDepthLabels(depth) {
  els.depthNum.textContent = depth;
  els.depthValue.textContent = `~${ELO_ESTIMATES[depth] || 2600}`;
}

function updateHumanRatingLabels(rating) {
  els.humanRatingValue.textContent = rating;
  els.humanRatingTier.textContent = getRatingTierLabel(rating);
}

async function init() {
  const stored = await chrome.storage.local.get([
    "extensionEnabled",
    "analysisEnabled",
    "selectedSide",
    "openingsEnabled",
    "openingStyle",
    "depth",
    "humanModeEnabled",
    "humanRating",
    "lastEval",
    "lastBookData",
    "lastHumanInsight",
    "lastWholeGameReport"
  ]);

  const extensionEnabled = stored.extensionEnabled !== false;
  const analysisEnabled = stored.analysisEnabled !== false;
  const selectedSide = stored.selectedSide || "white";
  const openingsEnabled = stored.openingsEnabled !== false;
  const openingStyle = stored.openingStyle || "all";
  const depth = stored.depth || 15;
  const humanModeEnabled = Boolean(stored.humanModeEnabled);
  const humanRating = stored.humanRating || 1200;

  els.enabledToggle.checked = extensionEnabled;
  els.container.classList.toggle("popup-disabled", !extensionEnabled);
  els.analysisToggle.checked = analysisEnabled;
  setActiveSideUI(selectedSide);

  els.openingsToggle.checked = openingsEnabled;
  els.openingsControls.style.display = openingsEnabled ? "flex" : "none";
  setActiveOpeningStyleUI(openingStyle);

  els.depthInput.value = depth;
  updateDepthLabels(depth);

  els.humanModeToggle.checked = humanModeEnabled;
  els.humanControls.style.display = humanModeEnabled ? "flex" : "none";
  els.humanRatingInput.value = humanRating;
  updateHumanRatingLabels(humanRating);

  renderBookCard(stored.lastBookData);
  renderEval(stored.lastEval);
  renderLiveInsight(stored.lastHumanInsight);
  renderWholeGameReport(stored.lastWholeGameReport);

  els.enabledToggle.addEventListener("change", (e) => {
    const checked = e.target.checked;
    els.container.classList.toggle("popup-disabled", !checked);
    chrome.storage.local.set({ extensionEnabled: checked });
  });

  els.analysisToggle.addEventListener("change", (e) => {
    chrome.storage.local.set({ analysisEnabled: e.target.checked });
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
    if (changes.lastHumanInsight) renderLiveInsight(changes.lastHumanInsight.newValue);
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
