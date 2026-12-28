# Local Analyzer Pro

A lightweight **Manifest V3 Chrome extension** (`v2.0.0`) that combines **local Stockfish WebAssembly (WASM)** with an optional local **Maia-3 5M FP16 neural human-move engine (ONNX)** for **Chess.com** and **Lichess.org**. It renders a non-intrusive Shadow DOM board overlay with opening-name hover tooltips, a vertical evaluation bar, live move-quality feedback, an expanded opening & gambit repertoire, and rating-calibrated **Human Coach Mode**.

## Features

- **100% Local Dual-Engine Architecture (`engine/`, `models/`, `offscreen/`)**
  - **Stockfish WASM (`offscreen/offscreen.js`):** Runs offline inside a Manifest V3 Offscreen Document with **progressive depth streaming** (renders early depths quickly and refines live), a **300-entry FEN LRU cache**, and shallow depth-2/3 capture for Horizon Gap trap detection.
  - **Maia-3 5M FP16 ONNX (`offscreen/maia-engine.js`):** Runs locally via single-threaded `onnxruntime-web` WASM (`~10.3 MB` model, installed via `setup-maia.ps1`) with continuous Elo conditioning (`600–2800` with smooth tanh soft-cap above 2400), a **400-entry LRU cache**, and strict `chess.js` legal-move masking. Falls back cleanly to a zero-dependency Horizon Gap + CCT heuristic if Maia-3 is not installed.
- **Interactive Shadow DOM Board Overlay (`content/overlay.js`)**
  - Mounted in a **closed Shadow DOM** with `pointer-events: none` so piece dragging is never blocked, and toggleable anytime with **`Alt+A`**.
  - **Hover Tooltips on Arrows:** Hover over any arrow to dim non-hovered lines and view the **opening name**, move source/likelihood badge, positional explanation, next 3-move SAN principal variation, and a **red dashed ghost arrow** showing the opponent's expected reply.
  - **Vertical White/Black Eval Bar:** Normalized to White's perspective along the left edge of the board (toggleable).
  - **Live Move-Quality Badges:** Compares each played move against cached candidates at zero extra engine cost (`Book`, `Best`, `Good`, `Inaccuracy`, `Mistake`, `Blunder`).
  - **Max Arrows Cap:** Keep the board clean by capping visible arrows to `2`, `3`, `4`, or `All`.
  - **Arrow Color Legend:**
    - **Amber (Solid / Dashed + `%` pill)** — Human Coach Mode's 2–3 natural human move options
    - **Cyan (Solid)** — Stockfish best move *(plus dashed cyan rook arrow for castling; hidden by default in Human Coach Mode)*
    - **Green (Solid)** — Opening book mainlines
    - **Purple (Dashed / Solid Glow)** — Gambits, accepted gambit follow-ups, and sneaky tactical pivots
    - **Red (Dashed Ghost on Hover)** — Opponent's expected reply (`ponder`)
- **Human Coach Mode (`content/human-analyzer.js`)**
  - **Target Human Rating (`600–2800` Elo):** Surfaces **2–3 natural human move options** with likelihood percentages and deterministic positional coaching notes (knight outposts, open files, 7th-rank rooks, passed pawns, pawn breaks, king safety, and tactical motifs).
  - **Blunder Guard:** Filters out forced-mate misses, heavy centipawn drops, and obvious 1-ply hanging pieces while preserving human move variety.
  - **Human Pacing:** Scales the reveal delay naturally by position complexity and policy entropy (snappy in book or obvious recaptures, thoughtful pause in sharp or ambiguous middlegames).
  - **Analyze Whole Game (Human Mode):** Replays the game move-by-move, calculates accuracy % and estimated performance Elo, classifies moves (`Best`, `Human Natural`, `Inaccuracy`, `Mistake`, `Blunder`), highlights up to 8 key moments, and lets you **Copy Coaching Summary** to the clipboard.
- **Expanded Opening Book, Repertoire Filter & Gambit Tracker (`content/opening-book.js`)**
  - **White Systems:** Ruy Lopez, Italian Game, Scotch Game, Vienna Game, King's Gambit (incl. Kieseritzky & Muzio), Four Knights, Queen's Gambit, London System, Catalan, Trompowsky, Colle System, English Opening, Réti / King's Indian Attack, and Bird's Opening.
  - **Black Systems:** Sicilian Najdorf, Dragon & Sveshnikov, Caro-Kann, French, Petroff, Berlin, Marshall Attack, Scandinavian, Pirc, Alekhine, QGD, QGA, Slav & Semi-Slav, Nimzo-Indian, Ragozin, Queen's Indian, Grünfeld, King's Indian (including `1.c4` and `1.Nf3` move orders), Modern Benoni, Benko Gambit, Budapest, and Leningrad Dutch.
  - **Classic Traps & Gambit Pivots:** Covers Fried Liver (`5...Na5` defense & `6.Nxf7`), Noah's Ark Trap, Elephant Trap, Magnus Smith Trap, Caro-Kann `6.Nd6#` smothered mate, Petroff Copycat trap, Danish, Evans, Traxler, Stafford, Blackburne Shilling, Smith-Morra, Englund, and dynamic declined-gambit pivot scanning (`scanSneakyTactics`).
  - **"My Openings" Filter:** Pin your preferred White and Black openings in the popup alongside the `All Lines` / `Solid` / `Gambits` style filter.
- **Strict Legal-Move Validation & Scoped DOM Watching (`content/content.js`, `content/position-utils.js`)**
  - Verifies en-passant squares against the live piece grid and sanitizes every arrow candidate through `chess.js` before rendering so illegal arrows never appear.
  - Scopes `MutationObserver` to the board and move list to reduce CPU overhead from ticking game clocks.

## Supported Platforms & Pages

Configured via `manifest.json` (`minimum_chrome_version: 109`) and filtered in `content/position-utils.js`:

- **Chess.com:** `/game/live/`, `/game/daily/`, `/game/computer/`, `/game/<id>`, `/play`, `/live`, `/analysis`
- **Lichess.org:** `/analysis` and live/finished game URLs (non-game routes like `/training`, `/practice`, `/openings`, `/settings`, etc. are excluded)

## Project Structure

```text
Local-Analyzer-Pro/
├── manifest.json               # MV3 manifest (v2.0.0, Chrome 109+, Alt+A command)
├── setup-maia.ps1              # Downloads Maia-3 5M FP16 ONNX + ONNX Runtime WASM locally
├── .gitignore                  # Ignores downloaded models/ and engine/ort* binaries
├── background/
│   └── service-worker.js       # Settings, Alt+A handler, streaming port & Maia routing
├── content/
│   ├── content.js              # Scoped board/move scraper, pacing & legal-move sanitizer
│   ├── human-analyzer.js       # Maia-3 + heuristic 2–3 human options, Blunder Guard & coach
│   ├── opening-book.js         # Expanded repertoire book, traps, gambit & motif scanner
│   ├── overlay.js              # Closed Shadow DOM arrows, hover tooltips, eval bar & badges
│   └── position-utils.js       # FEN legality checks & analyzable page detection
├── engine/
│   ├── stockfish.js            # Stockfish JS loader
│   ├── stockfish.wasm          # Bundled Stockfish WebAssembly binary
│   └── ort*                    # (Installed by setup-maia.ps1) ONNX Runtime Web WASM
├── models/
│   └── maia3-5m.fp16.onnx      # (Installed by setup-maia.ps1) Maia-3 5M FP16 weights
├── lib/
│   └── chess.min.js            # chess.js for FEN, SAN/UCI & move legality/replay logic
├── offscreen/
│   ├── offscreen.html          # Offscreen document host
│   ├── offscreen.js            # Streaming Stockfish worker + LRU cache + Maia queue
│   └── maia-engine.js          # Maia-3 5M ONNX inference, mirroring & legal masking
└── popup/
    ├── popup.html              # Extension popup UI
    ├── popup.css               # Popup styling
    └── popup.js                # Controls, repertoire pills, Maia status & game report
```

## Installation (Load Unpacked)

1. Clone this repository:
   ```bash
   git clone https://github.com/Biswarup295/Local-Analyzer-Pro.git
   cd Local-Analyzer-Pro
   ```
2. *(Recommended for Maia-3 Human Coach Mode)* Download the local Maia-3 5M FP16 model (`~10.3 MB`) and ONNX Runtime Web WASM files on Windows PowerShell (requires `npm` and `tar` on PATH):
   ```powershell
   .\setup-maia.ps1
   ```
   *(Skip this step if you only want Stockfish + the zero-dependency heuristic fallback.)*
3. Open Chrome (or another Chromium-based browser, version `109+`) and navigate to `chrome://extensions/`.
4. Enable **Developer mode** (top-right corner).
5. Click **Load unpacked** and select the `Local-Analyzer-Pro` folder.
6. Pin **Local Analyzer Pro** to your toolbar for quick access.

## Usage

1. Open a game or analysis board on **chess.com** or **lichess.org** (press **`Alt+A`** anytime to toggle the overlay).
2. Click the extension icon to configure:
   - **Board Overlay** (`Alt+A`) and **Vertical Eval Bar** toggles
   - **Display Overlay For Side** (`White`, `Black`, or `Auto`)
   - **Openings & Gambits** toggle, line filter (`All Lines`, `Solid`, `Gambits`), **Max Arrows** cap (`2 / 3 / 4 / All`), and collapsible **My Openings Filter**
   - **Stockfish Depth** slider (`1–20`)
   - **Human Coach Mode** toggle, **Maia-3** toggle & status indicator, **Target Human Rating** (`600–2800`), **Blunder Guard**, **Human Pacing**, and optional **Engine Arrow** toggle
3. Hover your cursor over any arrow on the board to see the **opening name**, positional explanation, 3-move SAN line, and expected opponent reply.
4. *(Optional)* Click **Analyze Whole Game (Human Mode)** for an accuracy breakdown, estimated performance Elo, key coaching moments, and a copyable summary.

## Permissions

- `activeTab` — Interact with the currently open chess tab for analysis requests.
- `storage` — Persist settings, last evaluation, opening book state, human options, and whole-game reports in `chrome.storage.local`.
- `offscreen` — Run Stockfish WASM and Maia-3 ONNX inference locally inside an offscreen document under Manifest V3.
- Host permissions: `*://*.chess.com/*`, `*://*.lichess.org/*`.

## Built With

- [Stockfish](https://stockfishchess.org/) (WebAssembly)
- [Maia-3](https://github.com/CSSLab/maia3) (`maia3-5m.fp16.onnx` via [ONNX Runtime Web](https://onnxruntime.ai/))
- [chess.js](https://github.com/jhlywa/chess.js)
- Chrome Extensions API (Manifest V3 — Service Worker, Offscreen Documents, Closed Shadow DOM)

## Disclaimer

This tool is intended for **post-game analysis, study, and educational use**. Do not use automated chess engines during live, rated, or competitive games where engine assistance violates the platform's Terms of Service or Fair Play policies.

## License

This project is licensed under the GNU General Public License v3.0 (GPL-3.0) — see the `LICENSE` file for details.
