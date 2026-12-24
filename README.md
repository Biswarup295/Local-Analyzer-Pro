# Local Analyzer Pro

A lightweight, single-extension Chrome tool for local chess position analysis. It pairs a bundled **Stockfish WebAssembly (WASM)** engine with the **Maia-3** neural network (**ONNX** pipeline) for rating-calibrated, human-like move predictions—alongside an expanded opening & gambit book, coaching insights, and an in-page board overlay.

> **Note:** Update any placeholder details below (such as supported websites, repository URL, screenshots, and license) to match your `manifest.json` and preferences before publishing.

## Features

- **Dual Engine Analysis (Stockfish WASM + Maia-3 ONNX)**
  - **Local Stockfish (`engine/stockfish.js`, `engine/stockfish.wasm`)** — Runs objective engine evaluation directly on your machine with no external servers.
  - **Maia-3 Human Move Prediction (`content/human-analyzer.js`)** — Uses the Maia-3 ONNX pipeline to generate rating-calibrated human move distributions for a chosen Elo, rather than relying solely on high-depth Stockfish MultiPV candidates.
- **Offscreen Engine Execution (`offscreen/`)** — Runs engine workloads cleanly inside an offscreen document (`offscreen.html`, `offscreen.js`) alongside the Manifest V3 background service worker.
- **In-Page Board Overlay (`content/overlay.js`)** — Renders analysis overlays directly on supported chess pages with side selection / customizable board orientation.
- **Expanded Opening & Gambit Book (`content/opening-book.js`)** — Identifies openings, tracks gambit lines, and detects tactical pivots during analysis.
- **Whole-Game Analysis & Coaching Insights** — Highlights practical tactical motifs such as forks, pins, and skewers to support study and review.
- **Position Utilities (`content/position-utils.js` & `lib/chess.min.js`)** — Parses board state and handles move/FEN validation via `chess.js`.
- **Extension Popup (`popup/`)** — Quick controls, Elo calibration, side selection, and settings UI (`popup.html`, `popup.css`, `popup.js`).

## Project Structure

```text
Local Analyzer Pro/
├── manifest.json               # Extension manifest (MV3 configuration)
├── background/
│   └── service-worker.js       # Background service worker & message routing
├── content/
│   ├── content.js              # Main content script injected into chess pages
│   ├── human-analyzer.js       # Maia-3 ONNX human-style move prediction & coaching
│   ├── opening-book.js         # Opening & gambit repertoire book + pivot detection
│   ├── overlay.js              # On-page visual analysis overlay
│   └── position-utils.js       # Board/FEN/position parsing utilities
├── engine/
│   ├── stockfish.js            # Stockfish JS glue code
│   └── stockfish.wasm          # Stockfish WebAssembly binary
├── lib/
│   └── chess.min.js            # chess.js library for move/board logic
├── offscreen/
│   ├── offscreen.html          # Offscreen document host
│   └── offscreen.js            # Runs Stockfish in an offscreen context
└── popup/
    ├── popup.html              # Extension popup markup
    ├── popup.css               # Popup styling
    └── popup.js                # Popup interaction logic
```

## Installation (Load Unpacked)

1. Clone or download this repository:
   ```bash
   git clone https://github.com/<your-username>/<your-repo-name>.git
   ```
2. Open your Chromium-based browser (Chrome, Edge, Brave, etc.) and navigate to `chrome://extensions/`.
3. Enable **Developer mode** (toggle in the top-right corner).
4. Click **Load unpacked** and select the `Local Analyzer Pro` directory.
5. Pin **Local Analyzer Pro** to your toolbar for quick access.

## Usage

1. Open a supported chess website (configured in `manifest.json`).
2. Click the **Local Analyzer Pro** extension icon to open the popup, select your side, and set your target Elo rating for Maia-3 human-like move predictions.
3. The extension runs Stockfish locally via the offscreen document alongside the Maia-3 human-move model, rendering evaluation details, opening info, and coaching insights in the on-page overlay.

## Built With

- [Stockfish](https://stockfishchess.org/) (WebAssembly)
- [Maia Chess / Maia-3](https://www.maiachess.com/) (ONNX neural network pipeline for human-like moves)
- [chess.js](https://github.com/jhlywa/chess.js)
- Chrome Extensions API (Manifest V3 — Service Worker & Offscreen Documents)

## Disclaimer

This tool is intended for **post-game analysis, study, and educational use**. Do not use automated chess engines or move-prediction models during live, rated, or competitive games where assistance violates the platform's Terms of Service or Fair Play policies.

## License

Add your preferred license here (e.g., MIT).
