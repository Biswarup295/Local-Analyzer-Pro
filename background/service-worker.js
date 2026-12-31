const DEFAULT_SETTINGS = {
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

let creatingOffscreen = null;
const activeStreams = new Map();

async function ensureOffscreenDocument() {
  const offscreenUrl = chrome.runtime.getURL("offscreen/offscreen.html");
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ["OFFSCREEN_DOCUMENT"],
    documentUrls: [offscreenUrl]
  });

  if (contexts.length > 0) return;

  if (creatingOffscreen) {
    await creatingOffscreen;
    return;
  }

  creatingOffscreen = chrome.offscreen.createDocument({
    url: "offscreen/offscreen.html",
    reasons: ["WORKERS"],
    justification: "Host local Stockfish WASM and Maia-3 ONNX inference workers"
  });

  try {
    await creatingOffscreen;
  } finally {
    creatingOffscreen = null;
  }
}

async function hasOffscreenDocument() {
  const offscreenUrl = chrome.runtime.getURL("offscreen/offscreen.html");
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ["OFFSCREEN_DOCUMENT"],
    documentUrls: [offscreenUrl]
  });
  return contexts.length > 0;
}

async function broadcastToChessTabs(payload) {
  const tabs = await chrome.tabs.query({
    url: ["*://*.chess.com/*", "*://*.lichess.org/*"]
  });
  for (const tab of tabs) {
    if (tab.id) {
      chrome.tabs.sendMessage(tab.id, payload).catch(() => {});
    }
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const stored = await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS));
  const missing = {};
  for (const [key, val] of Object.entries(DEFAULT_SETTINGS)) {
    if (!(key in stored)) missing[key] = val;
  }
  if (Object.keys(missing).length > 0) {
    await chrome.storage.local.set(missing);
  }
});

// Alt+A shortcut toggles overlay visibility on active chess tabs
chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "toggle-overlay") return;
  const { analysisEnabled } = await chrome.storage.local.get(["analysisEnabled"]);
  const next = analysisEnabled === false;
  await chrome.storage.local.set({ analysisEnabled: next });
});

// Streaming port relay between content script and offscreen Stockfish worker
chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== "analysis-stream") return;

  const streamId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  activeStreams.set(streamId, port);

  port.onDisconnect.addListener(() => {
    activeStreams.delete(streamId);
  });

  port.onMessage.addListener(async (msg) => {
    if (msg.type === "START_STREAM") {
      try {
        await ensureOffscreenDocument();
        await chrome.runtime.sendMessage({
          type: "ENGINE_EVALUATE_STREAM",
          streamId,
          requestId: msg.requestId,
          fen: msg.fen,
          uciMoves: Array.isArray(msg.uciMoves) ? msg.uciMoves : null,
          repSig: msg.repSig || "",
          depth: msg.depth || 15,
          maxTimeMs: msg.maxTimeMs || 2500,
          multiPv: msg.multiPv || 5,
          includeShallow: Boolean(msg.includeShallow)
        });
      } catch (err) {
        try {
          port.postMessage({
            type: "STREAM_ERROR",
            requestId: msg.requestId,
            error: err.message || "Engine stream failed"
          });
        } catch {}
      }
    } else if (msg.type === "STOP_STREAM") {
      hasOffscreenDocument().then((exists) => {
        if (exists) {
          chrome.runtime.sendMessage({ type: "ENGINE_STOP" }).catch(() => {});
        }
      });
    }
  });
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "GET_SETTINGS") {
    chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS)).then((stored) => {
      sendResponse({ settings: { ...DEFAULT_SETTINGS, ...stored } });
    });
    return true;
  }

  // Relay streaming progress/final snapshots from offscreen back to the requesting tab port
  if (message.type === "OFFSCREEN_STREAM_EVENT") {
    const port = activeStreams.get(message.streamId);
    if (port) {
      try {
        port.postMessage(message.payload);
      } catch {
        activeStreams.delete(message.streamId);
      }
    }

    if (
      message.payload?.type === "STREAM_FINAL" &&
      message.payload?.analysis &&
      !message.payload?.silent
    ) {
      chrome.storage.local
        .set({
          lastEval: {
            ...message.payload.analysis,
            fen: message.payload.fen,
            timestamp: Date.now()
          }
        })
        .catch(() => {});
    }
    return false;
  }

  if (message.type === "ANALYZE_FEN") {
    (async () => {
      try {
        await ensureOffscreenDocument();
        const result = await chrome.runtime.sendMessage({
          type: "ENGINE_EVALUATE",
          fen: message.fen,
          uciMoves: Array.isArray(message.uciMoves) ? message.uciMoves : null,
          repSig: message.repSig || "",
          depth: message.depth || 15,
          maxTimeMs: message.maxTimeMs || 2500,
          multiPv: message.multiPv || 1
        });

        if (result?.success && result.analysis && !message.silent) {
          await chrome.storage.local.set({
            lastEval: {
              ...result.analysis,
              fen: message.fen,
              timestamp: Date.now()
            }
          });
        }

        sendResponse(result);
      } catch (err) {
        sendResponse({ success: false, error: err.message || "Engine error" });
      }
    })();
    return true;
  }

  if (message.type === "MAIA_EVALUATE") {
    (async () => {
      try {
        await ensureOffscreenDocument();
        const result = await chrome.runtime.sendMessage({
          type: "ENGINE_MAIA_EVALUATE",
          fen: message.fen,
          eloSelf: message.eloSelf || 1200,
          eloOppo: message.eloOppo || message.eloSelf || 1200,
          topK: message.topK || 8
        });
        sendResponse(result);
      } catch (err) {
        sendResponse({ success: false, error: err.message || "Maia error" });
      }
    })();
    return true;
  }

  if (message.type === "MAIA_STATUS") {
    (async () => {
      try {
        await ensureOffscreenDocument();
        const status = await chrome.runtime.sendMessage({ type: "ENGINE_MAIA_STATUS" });
        sendResponse(status || { available: false, ready: false, reason: "No response" });
      } catch (err) {
        sendResponse({ available: false, ready: false, reason: err.message || "Unavailable" });
      }
    })();
    return true;
  }

  if (message.type === "STOP_ANALYSIS") {
    hasOffscreenDocument().then((exists) => {
      if (exists) {
        chrome.runtime.sendMessage({ type: "ENGINE_STOP" }).catch(() => {});
      }
    });
    return false;
  }

  return false;
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== "local") return;

  const updated = {};
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    if (key in changes) {
      updated[key] = changes[key].newValue;
    }
  }

  if (Object.keys(updated).length === 0) return;
  broadcastToChessTabs({ type: "SETTINGS_CHANGED", settings: updated });
});
