const DEFAULT_SETTINGS = {
  extensionEnabled: true,
  analysisEnabled: true,
  depth: 15,
  selectedSide: "white",
  humanModeEnabled: false,
  humanRating: 1200,
  openingsEnabled: true,
  openingStyle: "all"
};

let creatingOffscreen = null;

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
    justification: "Host local Stockfish WebAssembly worker for chess position evaluation"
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

chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === "install") {
    await chrome.storage.local.set(DEFAULT_SETTINGS);
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "GET_SETTINGS") {
    chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS)).then((stored) => {
      sendResponse({ settings: { ...DEFAULT_SETTINGS, ...stored } });
    });
    return true;
  }

  if (message.type === "ANALYZE_FEN") {
    (async () => {
      try {
        await ensureOffscreenDocument();
        const result = await chrome.runtime.sendMessage({
          type: "ENGINE_EVALUATE",
          fen: message.fen,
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

  chrome.tabs.query({ url: ["*://*.chess.com/*", "*://*.lichess.org/*"] }).then((tabs) => {
    for (const tab of tabs) {
      if (tab.id) {
        chrome.tabs.sendMessage(tab.id, { type: "SETTINGS_CHANGED", settings: updated }).catch(() => {});
      }
    }
  });
});