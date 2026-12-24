# Local Chess Analysis Overlay (Local Analyzer Pro)

A lightweight **Manifest V3 Chrome extension** (`v1.2.0`) that runs **Stockfish WebAssembly (WASM)** locally in your browser for **Chess.com** and **Lichess.org**. It renders a non-intrusive Shadow DOM board overlay featuring multi-arrow opening & gambit lines, declined-gambit pivot detection, side locking, and a rating-calibrated **Human Mode** with whole-game review.

## Features

- **100% Local Stockfish WASM Engine (`engine/`, `offscreen/`)**
  - Runs completely offline inside a Manifest V3 **Offscreen Document** (`offscreen/offscreen.html`) backed by a service worker (`background/service-worker.js`). No external API or server is required.
  - Adjustable search depth slider (`1–20`, default `15`; live board analysis uses a minimum effective depth of `10` with MultiPV up to 5 candidates).
- **Multi-Arrow Board Overlay (`content/overlay.js`)**
  - Mounted in a **closed Shadow DOM** with a `ResizeObserver` so it scales cleanly without interfering with site styles.
  - Displays side lock status, opening/gambit pill, live centipawn/mate evaluation badge, promotion badge, and a coaching insight banner.
  - **Arrow Color Legend:**
    - **Cyan (Solid)** — Stockfish best move *(plus dashed cyan rook arrow for castling)*
    - **Amber (Dashed)** — Human Mode rating-calibrated move
    - **Green (Solid)** — Opening book mainline move
    - **Purple (Dashed / Solid Glow)** — Gambit options, accepted gambit follow-ups, and sneaky tactical pivots
- **Side Lock (`White` / `Black` / `Auto`)**
  - Lock the overlay to White, Black, or automatically follow the current board orientation.
- **Openings, Gambits & Tactical Pivot Detection (`content/opening-book.js`)**
  - Filter repertoire arrows by **All Lines**, **Solid**, or **Gambits**.
  - Tracks whether your opponent **accepted** or **declined** a gambit during the first 16 plies (`detectGambitState`).
  - When a gambit is declined (or Gambits mode is active), `scanSneakyTactics` scans Stockfish MultiPV candidates for traps and sharp pivots.
  - Built-in tactical motif detector covering poisoned bait traps, sacrifices (`!!`), dynamic pawn gambits, discovered & double checks, forks (including royal forks), pins, skewers, and batteries.
  - Includes lines for King's Gambit (incl. Muzio & Falkbeer), Danish / Double Danish, Vienna Gambit, Urusov, Latvian & Elephant Gambits, Stafford Gambit, Blackburne Shilling, Rousseau, Evans Gambit, Fried Liver, Traxler, Smith-Morra, Sicilian Wing Gambit, Englund Gambit, Queen's Gambit, Diemer-Duhm, Slav Gambit, Blackmar-Diemer, Albin Countergambit, Budapest, and Benko Gambit.
- **Human Mode & Whole-Game Review (`content/human-analyzer.js`)**
  - Rating slider from **600 to 2800 Elo** (step `100`, default `1200`) across six tiers: *Beginner*, *Casual Club*, *Intermediate*, *Club Tournament*, *Expert*, and *Master*.
  - Scores Stockfish MultiPV candidates using a **JavaScript heuristic human-intuition model** (centipawn loss tolerance, passed-pawn pushes, promotions, checks, captures, castling, development, center control, opening book entries, and tactical motifs) rather than an external neural network.
  - **Analyze Whole Game (Human Mode):** Replays the current game move-by-move, calculates accuracy % and estimated performance Elo, classifies moves (`Best`, `Human Natural`, `Inaccuracy`, `Mistake`, `Blunder`), and highlights up to 8 key coaching moments.

## Supported Platforms & Pages

Configured via `manifest.json` (`minimum_chrome_version: 109`) and filtered in `content/position-utils.js`:

- **Chess.com:** `/game/live/`, `/game/daily/`, `/game/computer/`, `/game/<id>`, `/play`, `/live`, `/analysis`
- **Lichess.org:** `/analysis` and live/finished game URLs (non-game routes like `/training`, `/practice`, `/openings`, `/settings`, etc. are excluded)

## Project Structure

```text
Local-Analyzer-Pro-/
├── manifest.json               # MV3 manifest (v1.2.0, Chrome 109+)
├── background/
│   └── service-worker.js       # Settings defaults, message routing & offscreen lifecycle
├── content/
│   ├── content.js              # Board/move scraper (Chess.com & Lichess) + analysis loop
│   ├── human-analyzer.js       # Elo-calibrated heuristic Human Mode & whole-game summary
│   ├── opening-book.js         # Repertoire book, gambit state & tactical motif scanner
│   ├── overlay.js              # Closed Shadow DOM SVG arrows, pills, badges & banner
│   └── position-utils.js       # FEN legality checks & analyzable page detection
├── engine/
│   ├── stockfish.js            # Stockfish JS loader
│   └── stockfish.wasm          # Bundled Stockfish WebAssembly binary
├── lib/
│   └── chess.min.js            # chess.js for FEN, SAN/UCI & move replay logic
├── offscreen/
│   ├── offscreen.html          # Offscreen document host
│   └── offscreen.js            # Stockfish UCI Web Worker wrapper (MultiPV 1–5)
└── popup/
    ├── popup.html              # Extension popup UI
    ├── popup.css               # Popup styling
    └── popup.js                # Controls, live insight & whole-game report rendering
```

## Installation (Load Unpacked)

1. Clone this repository:
   ```bash
   git clone https://github.com/Biswarup295/Local-Analyzer-Pro-.git
   ```
2. Open Chrome (or another Chromium-based browser, version `109+`) and navigate to `chrome://extensions/`.
3. Enable **Developer mode** (top-right corner).
4. Click **Load unpacked** and select the cloned repository folder.
5. Pin **Local Chess Analysis** to your toolbar for quick access.

## Usage

1. Open a game or analysis board on **chess.com** or **lichess.org**.
2. Click the extension icon to configure:
   - **Board Overlay** toggle (show/hide arrows and badges)
   - **Display Overlay For Side** (`White`, `Black`, or `Auto`)
   - **Openings & Gambits** toggle and line filter (`All Lines`, `Solid`, `Gambits`)
   - **Stockfish Depth** slider (`1–20`)
   - **Human Mode** toggle and **Target Human Rating** (`600–2800`)
3. *(Optional)* With Human Mode enabled on a live or finished game, click **Analyze Whole Game (Human Mode)** for an accuracy breakdown, estimated performance Elo, and coaching notes on key moments.

## Permissions

- `activeTab` — Interact with the currently open chess tab for analysis requests.
- `storage` — Persist settings, last evaluation, opening book state, and whole-game reports in `chrome.storage.local`.
- `offscreen` — Run the Stockfish WebAssembly worker in an offscreen document under Manifest V3.
- Host permissions: `*://*.chess.com/*`, `*://*.lichess.org/*`.

## Built With

- [Stockfish](https://stockfishchess.org/) (WebAssembly)
- [chess.js](https://github.com/jhlywa/chess.js)
- Chrome Extensions API (Manifest V3 — Service Worker, Offscreen Documents, Closed Shadow DOM)

## Disclaimer

This tool is intended for **post-game analysis, study, and educational use**. Do not use automated chess engines during live, rated, or competitive games where engine assistance violates the platform's Terms of Service or Fair Play policies.

## License

This project is licensed under the GNU General Public License v3.0 (GPL-3.0) — see the LICENSE file for details.
