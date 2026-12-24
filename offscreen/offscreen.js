const engine = new Worker(chrome.runtime.getURL("engine/stockfish.js"));
let currentJob = null;
let configuredMultiPv = 1;

function finalizeCurrentJob(payload) {
  if (!currentJob) return;
  const { sendResponse } = currentJob;
  currentJob = null;
  sendResponse(payload);
}

engine.onmessage = (event) => {
  const line = typeof event.data === "string" ? event.data.trim() : "";
  if (!line || !currentJob) return;

  if (line.startsWith("info") && line.includes("score")) {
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
      currentJob.pvMap.set(pvIndex, {
        rank: pvIndex,
        move: primaryMove,
        ponder: moves[1] || null,
        scoreType,
        scoreValue,
        depth,
        pv: moves.slice(0, 5).join(" ")
      });
    }

    if (pvIndex === 1) {
      currentJob.depth = depth;
      currentJob.scoreType = scoreType;
      currentJob.scoreValue = scoreValue;
      currentJob.pv = moves.slice(0, 5).join(" ");
      currentJob.ponder = moves[1] || null;
    }
  }

  if (line.startsWith("bestmove")) {
    const bestMove = line.split(/\s+/)[1];
    const candidates = Array.from(currentJob.pvMap.values()).sort((a, b) => a.rank - b.rank);

    if (candidates.length === 0 && bestMove && bestMove !== "(none)") {
      candidates.push({
        rank: 1,
        move: bestMove,
        ponder: currentJob.ponder,
        scoreType: currentJob.scoreType,
        scoreValue: currentJob.scoreValue,
        depth: currentJob.depth,
        pv: currentJob.pv || bestMove
      });
    }

    const snapshot = {
      bestMove: bestMove && bestMove !== "(none)" ? bestMove : null,
      ponder: currentJob.ponder,
      scoreType: currentJob.scoreType,
      scoreValue: currentJob.scoreValue,
      depth: currentJob.depth,
      pv: currentJob.pv,
      candidates
    };
    finalizeCurrentJob({ success: true, analysis: snapshot });
  }
};

engine.postMessage("uci");
engine.postMessage("setoption name Contempt value 0");
engine.postMessage("isready");

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "ENGINE_STOP") {
    engine.postMessage("stop");
    finalizeCurrentJob({ success: false, cancelled: true });
    return false;
  }

  if (message.type !== "ENGINE_EVALUATE") return false;

  if (currentJob) {
    engine.postMessage("stop");
    finalizeCurrentJob({ success: false, cancelled: true });
  }

  const targetDepth = Math.min(20, Math.max(1, Number(message.depth) || 15));
  const timeBudget = Math.min(10000, Math.max(150, Number(message.maxTimeMs) || 2500));
  const desiredMultiPv = Math.min(5, Math.max(1, Number(message.multiPv) || 1));

  if (desiredMultiPv !== configuredMultiPv) {
    configuredMultiPv = desiredMultiPv;
    engine.postMessage(`setoption name MultiPV value ${desiredMultiPv}`);
  }

  currentJob = {
    sendResponse,
    scoreType: "cp",
    scoreValue: 0,
    depth: targetDepth,
    ponder: null,
    pv: "",
    pvMap: new Map()
  };

  engine.postMessage(`position fen ${message.fen}`);
  engine.postMessage(`go depth ${targetDepth} movetime ${timeBudget}`);

  return true;
});