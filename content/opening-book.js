(function (global) {
  "use strict";

  const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
  const PIECE_NAMES = {
    p: "pawn",
    n: "knight",
    b: "bishop",
    r: "rook",
    q: "queen",
    k: "king"
  };

  // Curated catalog for "My Openings" repertoire filter in popup
  const REPERTOIRE_CATALOG = [
    // White
    { id: "ruy-lopez", label: "Ruy Lopez", side: "w" },
    { id: "italian", label: "Italian Game", side: "w" },
    { id: "scotch", label: "Scotch Game", side: "w" },
    { id: "vienna", label: "Vienna Game", side: "w" },
    { id: "kings-gambit", label: "King's Gambit", side: "w" },
    { id: "four-knights", label: "Four Knights", side: "w" },
    { id: "queens-gambit", label: "Queen's Gambit", side: "w" },
    { id: "london", label: "London System", side: "w" },
    { id: "catalan", label: "Catalan", side: "w" },
    { id: "trompowsky", label: "Trompowsky", side: "w" },
    { id: "colle", label: "Colle System", side: "w" },
    { id: "english", label: "English", side: "w" },
    { id: "reti", label: "Réti / KIA", side: "w" },
    { id: "birds", label: "Bird's", side: "w" },
    // Black
    { id: "najdorf", label: "Sicilian Najdorf", side: "b" },
    { id: "dragon", label: "Sicilian Dragon", side: "b" },
    { id: "sveshnikov", label: "Sveshnikov", side: "b" },
    { id: "caro-kann", label: "Caro-Kann", side: "b" },
    { id: "french", label: "French", side: "b" },
    { id: "petroff", label: "Petroff", side: "b" },
    { id: "berlin", label: "Berlin", side: "b" },
    { id: "marshall", label: "Marshall Attack", side: "b" },
    { id: "scandinavian", label: "Scandinavian", side: "b" },
    { id: "pirc", label: "Pirc / Alekhine", side: "b" },
    { id: "qgd", label: "QGD / QGA", side: "b" },
    { id: "slav", label: "Slav / Semi-Slav", side: "b" },
    { id: "nimzo", label: "Nimzo / Ragozin", side: "b" },
    { id: "grunfeld", label: "Grünfeld", side: "b" },
    { id: "kid", label: "King's Indian", side: "b" },
    { id: "benoni", label: "Benoni / Benko", side: "b" },
    { id: "dutch", label: "Dutch", side: "b" }
  ];

  const REPERTOIRE_ENTRIES = [
    // ==================== WHITE: MOVE 1 ====================
    {
      path: [],
      opening: "Starting Position",
      options: [
        { san: "e4", name: "King's Pawn Opening", repIds: ["ruy-lopez", "italian", "scotch", "vienna", "kings-gambit", "four-knights"], category: "mainline", idea: "Claims central space and opens lines for Queen and Bishop" },
        { san: "d4", name: "Queen's Pawn Opening", repIds: ["queens-gambit", "london", "catalan", "trompowsky", "colle"], category: "mainline", idea: "Controls d4/e5 with long-term central pressure" },
        { san: "c4", name: "English Opening", repIds: ["english"], category: "mainline", idea: "Controls d5 from the flank with flexible transpositions" },
        { san: "Nf3", name: "Réti / King's Indian Attack", repIds: ["reti"], category: "mainline", idea: "Hypermodern control over e5 and d4" },
        { san: "f4", name: "Bird's Opening", repIds: ["birds"], category: "mainline", idea: "Grips the e5 square from move one; watch for From's Gambit (1...e5)" }
      ]
    },

    // ==================== BLACK: RESPONSES TO 1. e4 ====================
    {
      path: ["e4"],
      opening: "King's Pawn Game (1. e4)",
      options: [
        { san: "e5", name: "Open Game (1...e5)", repIds: ["petroff", "berlin", "marshall"], category: "mainline", idea: "Symmetrical central stake leading to Ruy Lopez, Berlin, Marshall, or Petroff" },
        { san: "c5", name: "Sicilian Defense", repIds: ["najdorf", "dragon", "sveshnikov"], category: "mainline", idea: "Asymmetrical counterattack fighting for d4 from the c-file" },
        { san: "c6", name: "Caro-Kann Defense", repIds: ["caro-kann"], category: "mainline", idea: "Rock-solid structure preparing ...d5 while keeping the light-squared bishop free" },
        { san: "e6", name: "French Defense", repIds: ["french"], category: "mainline", idea: "Solid light-square chain preparing ...d5 to attack White's center" },
        { san: "d6", name: "Pirc Defense", repIds: ["pirc"], category: "mainline", idea: "Hypermodern setup letting White build a center before striking it" },
        { san: "d5", name: "Scandinavian Defense", repIds: ["scandinavian"], category: "gambit", gambitId: "scandi", acceptSquares: ["d5"], idea: "Breaks the center at once for quick piece activity" },
        { san: "Nf6", name: "Alekhine Defense", repIds: ["pirc"], category: "gambit", gambitId: "alekhine", acceptSans: ["e5"], idea: "Tempts White's pawns forward to attack them as targets later" },
        { san: "g6", name: "Modern Defense", repIds: ["pirc"], category: "mainline", idea: "Flexible fianchetto targeting the a1-h8 diagonal" }
      ]
    },

    // ==================== WHITE: 1. e4 e5 ====================
    {
      path: ["e4", "e5"],
      opening: "Open Game (1. e4 e5)",
      options: [
        { san: "Nf3", name: "King's Knight Opening", repIds: ["ruy-lopez", "italian", "scotch", "four-knights"], category: "mainline", idea: "Develops with tempo attacking e5" },
        { san: "Nc3", name: "Vienna Game", repIds: ["vienna"], category: "mainline", idea: "Gets King's Gambit play with less risk; prepares f2-f4" },
        { san: "f4", name: "King's Gambit", repIds: ["kings-gambit"], category: "gambit", gambitId: "kings-gambit", acceptSquares: ["f4"], idea: "Trades a pawn for open lines, rapid development, and f7 pressure" },
        { san: "Bc4", name: "Bishop's Opening", repIds: ["italian"], category: "mainline", idea: "Targets f7 immediately and keeps f2-f4 or Urusov d4 flexible" },
        { san: "d4", name: "Center / Danish Gambit", repIds: ["kings-gambit"], category: "gambit", gambitId: "danish-gambit", acceptSquares: ["d4"], idea: "Opens central files immediately for rapid bishop and queen activity" }
      ]
    },

    // ==================== KING'S GAMBIT & DECLINED PIVOTS ====================
    {
      path: ["e4", "e5", "f4"],
      opening: "King's Gambit (2. f4)",
      options: [
        { san: "exf4", name: "King's Gambit Accepted", category: "mainline", idea: "Accepts the pawn; Black prepares ...g5 or ...d5 counterplay" },
        { san: "d5", name: "Falkbeer Countergambit", category: "gambit", gambitId: "falkbeer", acceptSquares: ["d5", "e5"], idea: "Declines the pawn and strikes the center immediately" },
        { san: "Bc5", name: "King's Gambit Declined", category: "mainline", idea: "Controls the a7-g1 diagonal and stops White from castling" }
      ]
    },
    {
      path: ["e4", "e5", "f4", "exf4"],
      opening: "King's Gambit Accepted",
      options: [
        { san: "Nf3", name: "King's Knight Gambit Follow-Up", repIds: ["kings-gambit"], category: "gambit", gambitId: "kings-gambit", acceptSans: ["g5", "d5", "Be7", "Nf6"], idea: "Prevents ...Qh4+ and prepares d4, Bxf4, and Nc3" },
        { san: "Bc4", name: "Bishop's Gambit Follow-Up", repIds: ["kings-gambit"], category: "gambit", gambitId: "kings-gambit", acceptSans: ["Qh4+", "Nf6", "d5", "Nc6"], idea: "Develops aggressively toward f7 and invites ...Qh4+ Kf1" }
      ]
    },
    {
      path: ["e4", "e5", "f4", "exf4", "Nf3", "g5"],
      opening: "King's Gambit: Classical 3...g5",
      options: [
        { san: "h4", name: "King's Gambit: 4. h4 Attack", repIds: ["kings-gambit"], category: "gambit", gambitId: "kings-gambit", idea: "Undermines Black's g5 pawn chain; prepares Ne5 after 4...g4" },
        { san: "Bc4", name: "Muzio Gambit Setup", repIds: ["kings-gambit"], category: "gambit", gambitId: "kings-gambit", acceptSans: ["g4"], idea: "Prepares to sacrifice the f3 knight on 4...g4 5. O-O!" }
      ]
    },
    {
      path: ["e4", "e5", "f4", "exf4", "Nf3", "g5", "h4", "g4"],
      opening: "King's Gambit: Kieseritzky (4...g4)",
      options: [
        { san: "Ne5", name: "Kieseritzky Gambit (5. Ne5)", repIds: ["kings-gambit"], category: "gambit", gambitId: "kings-gambit", idea: "Centralizes the knight attacking g4 and f7; follow with d4 and Bxf4" }
      ]
    },
    {
      path: ["e4", "e5", "f4", "exf4", "Nf3", "g5", "Bc4", "g4"],
      opening: "Muzio Gambit Opportunity!",
      options: [
        { san: "O-O", name: "Muzio Gambit Sacrifice!!", repIds: ["kings-gambit"], category: "gambit", gambitId: "kings-gambit", acceptSquares: ["f3"], idea: "Leaves the knight en prise to unleash Qxf3 and Bxf7+ down the f-file" }
      ]
    },
    {
      path: ["e4", "e5", "f4", "Bc5"],
      opening: "King's Gambit Declined (2...Bc5)",
      options: [
        { san: "Nf3", name: "KGD: Setup for d4 / b4 Pivot", repIds: ["kings-gambit"], category: "mainline", idea: "Develops and prepares a sharp d4 or b4 wing-gambit pivot" },
        { san: "Nc3", name: "KGD: Vienna-Hybrid Attack", repIds: ["kings-gambit"], category: "mainline", idea: "Prepares Na4 to hunt the c5 bishop or f5 thrust" }
      ]
    },
    {
      path: ["e4", "e5", "f4", "Bc5", "Nf3", "d6"],
      opening: "King's Gambit Declined (3...d6)",
      options: [
        { san: "b4", name: "KGD Wing-Gambit Pivot!", repIds: ["kings-gambit"], category: "gambit", gambitId: "kgd-wing-pivot", acceptSquares: ["b4"], idea: "Deflects the c5 bishop to seize c3 + d4" },
        { san: "c3", name: "KGD: Central d4 Surge", repIds: ["kings-gambit"], category: "mainline", idea: "Prepares d4 with tempo against the c5 bishop" }
      ]
    },
    {
      path: ["e4", "e5", "f4", "d5"],
      opening: "Falkbeer Countergambit (2...d5)",
      options: [
        { san: "exd5", name: "Accept Falkbeer Pawn", category: "mainline", idea: "Captures centrally; meets 3...e4 with 4. d3" },
        { san: "Nc3", name: "Falkbeer: 3. Nc3 Pressure", category: "gambit", gambitId: "falkbeer-pivot", idea: "Keeps tension on both e5 and d5 for sharp piece play" }
      ]
    },

    // ==================== DANISH GAMBIT ====================
    {
      path: ["e4", "e5", "d4", "exd4"],
      opening: "Danish / Center Game (2...exd4)",
      options: [
        { san: "c3", name: "Danish Gambit Follow-Up", category: "gambit", gambitId: "danish-gambit", acceptSquares: ["c3"], idea: "Offers a second pawn to open both bishop diagonals" },
        { san: "Qxd4", name: "Center Game Mainline", category: "mainline", idea: "Recaptures centrally with early queen activity" }
      ]
    },
    {
      path: ["e4", "e5", "d4", "exd4", "c3", "dxc3"],
      opening: "Danish Gambit Accepted",
      options: [
        { san: "Bc4", name: "Danish Gambit: 4. Bc4", category: "gambit", gambitId: "danish-gambit", acceptSquares: ["b2"], idea: "Aims directly at f7; invites 4...cxb2 5. Bxb2!" }
      ]
    },
    {
      path: ["e4", "e5", "d4", "exd4", "c3", "dxc3", "Bc4", "cxb2"],
      opening: "Double Danish Gambit!",
      options: [
        { san: "Bxb2", name: "Double Danish Complete", category: "gambit", gambitId: "danish-gambit", idea: "Both bishops rake across Black's kingside with huge lead in development" }
      ]
    },

    // ==================== VIENNA GAME & VIENNA GAMBIT ====================
    {
      path: ["e4", "e5", "Nc3"],
      opening: "Vienna Game (2. Nc3)",
      options: [
        { san: "Nf6", name: "Vienna: Falkbeer Defense", category: "mainline", idea: "Develops naturally and pressures e4" },
        { san: "Nc6", name: "Vienna: Max Lange Defense", category: "mainline", idea: "Symmetrical knight development" }
      ]
    },
    {
      path: ["e4", "e5", "Nc3", "Nf6"],
      opening: "Vienna Game (2...Nf6)",
      options: [
        { san: "f4", name: "Vienna Gambit", repIds: ["vienna"], category: "gambit", gambitId: "vienna-gambit", acceptSquares: ["f4"], idea: "Sound central gambit; meets ...exf4 with e5 chasing Black's knight" },
        { san: "Bc4", name: "Vienna: Bishop Variation", repIds: ["vienna"], category: "mainline", idea: "Targets f7 with flexible kingside buildup" }
      ]
    },
    {
      path: ["e4", "e5", "Nc3", "Nf6", "f4"],
      opening: "Vienna Gambit (3. f4)",
      options: [
        { san: "d5", name: "Vienna Gambit: Best Counter (3...d5)", category: "mainline", idea: "Best defense to 3.f4 — counterstrikes the center immediately" }
      ]
    },
    {
      path: ["e4", "e5", "Nc3", "Nf6", "f4", "exf4"],
      opening: "Vienna Gambit Accepted",
      options: [
        { san: "e5", name: "Vienna Gambit: 4. e5 Spear", repIds: ["vienna"], category: "gambit", gambitId: "vienna-gambit", idea: "Drives the f6 knight back to g8 and seizes huge central space" }
      ]
    },
    {
      path: ["e4", "e5", "Nc3", "Nf6", "f4", "d5"],
      opening: "Vienna Gambit Mainline (3...d5)",
      options: [
        { san: "fxe5", name: "Vienna Game: 4. fxe5", repIds: ["vienna"], category: "gambit", gambitId: "vienna-pivot", idea: "Attacks the f6 knight; after 4...Nxe4 5.Nf3 play d4/d3, Bd3, O-O and use the f-file" }
      ]
    },
    {
      path: ["e4", "e5", "Nc3", "Nf6", "f4", "d5", "fxe5", "Nxe4"],
      opening: "Vienna Game (4...Nxe4)",
      options: [
        { san: "Nf3", name: "Vienna: 5. Nf3 Mainline", repIds: ["vienna"], category: "mainline", idea: "Follow up with d3/d4, Bd3, O-O and attack down the open f-file" }
      ]
    },

    // ==================== BISHOP'S OPENING & URUSOV GAMBIT ====================
    {
      path: ["e4", "e5", "Bc4"],
      opening: "Bishop's Opening (2. Bc4)",
      options: [
        { san: "Nf6", name: "Berlin Defense to Bishop's", category: "mainline", idea: "Attacks e4 immediately" },
        { san: "Bc5", name: "Classical Bishop's Opening", category: "mainline", idea: "Symmetrical bishop pressure" }
      ]
    },
    {
      path: ["e4", "e5", "Bc4", "Nf6"],
      opening: "Bishop's Opening (2...Nf6)",
      options: [
        { san: "d4", name: "Urusov Gambit", category: "gambit", gambitId: "urusov-gambit", acceptSquares: ["d4", "e4"], idea: "Sacrifices the e4 pawn to open lines against f7" },
        { san: "d3", name: "Quiet Bishop's Opening", category: "mainline", idea: "Solid buildup avoiding early theory" }
      ]
    },
    {
      path: ["e4", "e5", "Bc4", "Nf6", "d4", "exd4"],
      opening: "Urusov Gambit Accepted",
      options: [
        { san: "Nf3", name: "Urusov Gambit: 4. Nf3", category: "gambit", gambitId: "urusov-gambit", idea: "Prepares Ng5 or Qxd4 with rapid kingside attack" }
      ]
    },

    // ==================== PETROFF DEFENSE (1. e4 e5 2. Nf3 Nf6) & COPYCAT TRAP ====================
    {
      path: ["e4", "e5", "Nf3"],
      opening: "King's Knight Opening (2. Nf3)",
      options: [
        { san: "Nc6", name: "Classical Defense (2...Nc6)", repIds: ["berlin", "marshall"], category: "mainline", idea: "Defends e5 and prepares Berlin or Marshall against Ruy Lopez" },
        { san: "Nf6", name: "Petroff Defense", repIds: ["petroff"], category: "mainline", idea: "Ultra-solid counterattack on e4 fighting for equality right away" },
        { san: "d6", name: "Philidor Defense", category: "mainline", idea: "Solid pawn reinforcement for e5" },
        { san: "f5", name: "Latvian Gambit", category: "gambit", gambitId: "latvian-gambit", acceptSquares: ["f5", "e5"], idea: "Aggressive countergambit challenging White's center on move 2" },
        { san: "d5", name: "Elephant Gambit", category: "gambit", gambitId: "elephant-gambit", acceptSquares: ["d5", "e5"], idea: "Immediate central counter-strike opening lines for Black's pieces" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nf6"],
      opening: "Petroff Defense (2...Nf6)",
      options: [
        { san: "Nxe5", name: "Petroff: Classical (3. Nxe5)", category: "mainline", idea: "Captures e5; watch out for Black's 3...d6 or Stafford 3...Nc6" },
        { san: "d4", name: "Petroff: Steinitz Attack (3. d4)", category: "mainline", idea: "Challenges Black's center immediately (Grischuk-Caruana 2018)" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nf6", "d4"],
      opening: "Petroff: Steinitz Attack (3. d4)",
      options: [
        { san: "Nxe4", name: "Petroff: 3...Nxe4 (Caruana Line)", repIds: ["petroff"], category: "mainline", idea: "Captures e4 cleanly; after 4.dxe5 d5 Black gets rock-solid piece play" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nf6", "Nxe5"],
      opening: "Petroff Defense (3. Nxe5)",
      options: [
        { san: "d6", name: "Petroff: Classical (3...d6)", repIds: ["petroff"], category: "mainline", idea: "Forces White's knight back before taking e4 (NEVER copy with 3...Nxe4!)" },
        { san: "Nc6", name: "Stafford Gambit", category: "gambit", gambitId: "stafford-gambit", acceptSquares: ["c6"], idea: "Tricky pawn sacrifice setting up ...Bc5, ...Ng4, and ...Qh4 traps" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nf6", "Nxe5", "Nxe4"],
      opening: "Petroff: Copycat Trap Triggered!",
      options: [
        { san: "Qe2", name: "Copycat Trap Punisher (4. Qe2!)", category: "gambit", gambitId: "petroff-copycat", idea: "Pins the e4 knight to the king — if 4...Nf6 5.Nc6+ wins Black's queen!" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nf6", "Nxe5", "Nxe4", "Qe2", "Nf6"],
      opening: "Petroff: Copycat Trap — Win the Queen!",
      options: [
        { san: "Nc6+", name: "Copycat Trap: 5. Nc6+!!", category: "gambit", gambitId: "petroff-copycat", idea: "Discovered check from Qe2 wins Black's queen on d8" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nf6", "Nxe5", "d6", "Nf3", "Nxe4"],
      opening: "Petroff Defense Mainline",
      options: [
        { san: "d4", name: "Petroff: 5. d4 Mainline", category: "mainline", idea: "Seizes central space; follow with Bd3, O-O, and c4" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nf6", "Nxe5", "d6", "Nf3", "Nxe4", "d4"],
      opening: "Petroff: 5. d4",
      options: [
        { san: "d5", name: "Petroff: 5...d5 Anchor", repIds: ["petroff"], category: "mainline", idea: "Supports the e4 knight; develop ...Be7/...Bd6 and castle" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nf6", "Nxe5", "d6", "Nf3", "Nxe4", "d4", "d5"],
      opening: "Petroff: Classical Structure",
      options: [
        { san: "Bd3", name: "Petroff: 6. Bd3", category: "mainline", idea: "Develops and challenges the active e4 knight" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nf6", "Nxe5", "Nc6", "Nxc6", "dxc6", "d3"],
      opening: "Stafford Gambit Follow-Up",
      options: [
        { san: "Bc5", name: "Stafford Gambit: 5...Bc5", category: "gambit", gambitId: "stafford-gambit", idea: "Eyes f2 and prepares ...Ng4 or ...h5 mating traps" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nf6", "Nxe5", "Nc6", "Nxc6", "dxc6", "Nc3"],
      opening: "Stafford Gambit Follow-Up",
      options: [
        { san: "Bc5", name: "Stafford Gambit: 5...Bc5", category: "gambit", gambitId: "stafford-gambit", idea: "Targets f2 and sets up ...Ng4 attacking f2 and h2" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nf6", "Nxe5", "Nc6", "Nf3"],
      opening: "Stafford Declined (4. Nf3)",
      options: [
        { san: "Nxe4", name: "Stafford Pivot: 4...Nxe4", category: "gambit", gambitId: "stafford-pivot", idea: "Reclaims e4 with tempo and prepares ...Bc5 / ...d5" }
      ]
    },

    // ==================== WHITE: 1. e4 e5 2. Nf3 Nc6 ====================
    {
      path: ["e4", "e5", "Nf3", "Nc6"],
      opening: "Open Game (2...Nc6)",
      options: [
        { san: "Bb5", name: "Ruy Lopez (Spanish)", repIds: ["ruy-lopez"], category: "mainline", idea: "Pressures the c6 knight defending e5 for rich long-term strategy" },
        { san: "Bc4", name: "Italian Game", repIds: ["italian"], category: "mainline", idea: "Targets f7 and builds the center with c3-d3/d4 or Evans Gambit" },
        { san: "d4", name: "Scotch Game", repIds: ["scotch"], category: "mainline", idea: "Opens the center immediately to claim extra space" },
        { san: "Nc3", name: "Four Knights Game", repIds: ["four-knights"], category: "mainline", idea: "Safe, symmetrical classical development" }
      ]
    },

    // ==================== RUY LOPEZ, BERLIN, MARSHALL & NOAH'S ARK TRAP ====================
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5"],
      opening: "Ruy Lopez (3. Bb5)",
      options: [
        { san: "a6", name: "Ruy Lopez: Morphy Defense", repIds: ["marshall"], category: "mainline", idea: "Questions the b5 bishop; leads to Closed Ruy Lopez or Marshall Attack" },
        { san: "Nf6", name: "Berlin Defense", repIds: ["berlin"], category: "mainline", idea: "Ultra-solid counterattack on e4 leading to the famous Berlin Endgame" }
      ]
    },
    // Berlin Defense (4.O-O Nxe4 5.d4 Nd6 6.Bxc6 dxc6 7.dxe5 Nf5 8.Qxd8+ Kxd8)
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5", "Nf6"],
      opening: "Berlin Defense (3...Nf6)",
      options: [
        { san: "O-O", name: "Berlin: Mainline (4. O-O)", repIds: ["ruy-lopez"], category: "mainline", idea: "Allows 4...Nxe4 leading to the deep strategic Berlin Endgame" },
        { san: "d3", name: "Anti-Berlin (4. d3)", repIds: ["ruy-lopez"], category: "mainline", idea: "Keeps queens on the board for a slow maneuvering middlegame" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5", "Nf6", "O-O"],
      opening: "Berlin Defense (4. O-O)",
      options: [
        { san: "Nxe4", name: "Berlin Endgame Line (4...Nxe4)", repIds: ["berlin"], category: "mainline", idea: "Captures e4 and enters the rock-solid Berlin structure" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5", "Nf6", "O-O", "Nxe4"],
      opening: "Berlin Defense (4...Nxe4)",
      options: [
        { san: "d4", name: "Berlin Endgame: 5. d4", repIds: ["ruy-lopez"], category: "mainline", idea: "Opens the e-file and prepares Bxc6 + Qxd8+ kingside pawn majority" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5", "Nf6", "O-O", "Nxe4", "d4"],
      opening: "Berlin Defense (5. d4)",
      options: [
        { san: "Nd6", name: "Berlin Wall (5...Nd6)", repIds: ["berlin"], category: "mainline", idea: "Forces Bxc6 and heads straight into the resilient Berlin Endgame" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5", "Nf6", "O-O", "Nxe4", "d4", "Nd6"],
      opening: "Berlin Wall (5...Nd6)",
      options: [
        { san: "Bxc6", name: "Berlin: 6. Bxc6", repIds: ["ruy-lopez"], category: "mainline", idea: "Doubles Black's c-pawns before winning back e5" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5", "Nf6", "O-O", "Nxe4", "d4", "Nd6", "Bxc6", "dxc6", "dxe5"],
      opening: "Berlin Endgame (7. dxe5)",
      options: [
        { san: "Nf5", name: "Berlin Wall: 7...Nf5", repIds: ["berlin"], category: "mainline", idea: "After 8.Qxd8+ Kxd8 Black uses the bishop pair and centralizes the king" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5", "Nf6", "O-O", "Nxe4", "d4", "Nd6", "Bxc6", "dxc6", "dxe5", "Nf5"],
      opening: "Berlin Endgame Transition",
      options: [
        { san: "Qxd8+", name: "Berlin Endgame (8. Qxd8+)", repIds: ["ruy-lopez"], category: "mainline", idea: "Trades queens and plays with the healthy 4-vs-3 kingside pawn majority" }
      ]
    },
    // Ruy Lopez Morphy & Closed & Marshall Attack
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6"],
      opening: "Ruy Lopez: Morphy Defense (3...a6)",
      options: [
        { san: "Ba4", name: "Ruy Lopez: 4. Ba4 Mainline", repIds: ["ruy-lopez"], category: "mainline", idea: "Maintains the pin and keeps the prized Spanish bishop alive" },
        { san: "Bxc6", name: "Ruy Lopez: Exchange Variation", repIds: ["ruy-lopez"], category: "mainline", idea: "Damages Black's queenside pawns immediately" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4"],
      opening: "Ruy Lopez (4. Ba4)",
      options: [
        { san: "Nf6", name: "Closed Ruy Lopez / Marshall Setup", repIds: ["marshall"], category: "mainline", idea: "Develops and pressures e4; prepares ...Be7, ...b5, ...O-O" },
        { san: "d6", name: "Modern Steinitz (Noah's Ark Trap Watch)", category: "mainline", idea: "Solid defense — sets the Noah's Ark Trap if White gets greedy on d4" }
      ]
    },
    // Noah's Ark Trap against White: 4...d6 5.d4 b5 6.Bb3 Nxd4 7.Nxd4 exd4 8.Qxd4?? c5!
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "d6", "d4", "b5", "Bb3", "Nxd4", "Nxd4", "exd4"],
      opening: "Ruy Lopez: Watch Out for Noah's Ark Trap!",
      options: [
        { san: "Bd5", name: "Safe Anti-Trap (8. Bd5)", repIds: ["ruy-lopez"], category: "mainline", idea: "Avoids Noah's Ark Trap (8.Qxd4?? loses the b3 bishop to 8...c5 and ...c4!)" },
        { san: "c3", name: "Safe Gambit (8. c3)", repIds: ["ruy-lopez"], category: "mainline", idea: "Avoids 8.Qxd4?? c5! and keeps a strong central attack" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "d6", "d4", "b5", "Bb3", "Nxd4", "Nxd4", "exd4", "Qxd4"],
      opening: "Noah's Ark Trap Sprung!",
      options: [
        { san: "c5", name: "Noah's Ark Trap: 8...c5!!", category: "gambit", gambitId: "noahs-ark", idea: "Traps White's b3 bishop after 9.Qd5 Be6 10.Qc6+ Bd7 11.Qd5 c4!" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6"],
      opening: "Ruy Lopez: Closed (4...Nf6)",
      options: [
        { san: "O-O", name: "Ruy Lopez: 5. O-O", repIds: ["ruy-lopez"], category: "mainline", idea: "Tucks the king safely and prepares Re1, c3, and d4" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O"],
      opening: "Ruy Lopez (5. O-O)",
      options: [
        { san: "Be7", name: "Closed Ruy Lopez (5...Be7)", repIds: ["marshall"], category: "mainline", idea: "Prepares ...b5 and ...O-O; leads to Closed Ruy Lopez or Marshall Attack" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7"],
      opening: "Closed Ruy Lopez (5...Be7)",
      options: [
        { san: "Re1", name: "Ruy Lopez: 6. Re1", repIds: ["ruy-lopez"], category: "mainline", idea: "Defends e4 so Bxc6 + Nxe5 becomes a real threat" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3"],
      opening: "Closed Ruy Lopez (7. Bb3)",
      options: [
        { san: "O-O", name: "Marshall Attack Setup (7...O-O)", repIds: ["marshall"], category: "gambit", gambitId: "marshall-attack", acceptSans: ["c3"], idea: "Invites 8.c3 d5! — the fierce Marshall Attack pawn sacrifice" },
        { san: "d6", name: "Closed Ruy Lopez: 7...d6", category: "mainline", idea: "Classical defense keeping e5 rock solid before ...O-O and ...Na5" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3", "d6"],
      opening: "Closed Ruy Lopez (7...d6)",
      options: [
        { san: "c3", name: "Ruy Lopez: 8. c3 (Prepares d4)", repIds: ["ruy-lopez"], category: "mainline", idea: "Opens the c2 retreat for the bishop and prepares d4 + Nbd2-f1-g3" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3", "d6", "c3", "O-O"],
      opening: "Closed Ruy Lopez Mainline (8...O-O)",
      options: [
        { san: "h3", name: "Ruy Lopez: 9. h3 (Prevents ...Bg4)", repIds: ["ruy-lopez"], category: "mainline", idea: "Stops ...Bg4, then pushes d4 and reroutes Nbd2-f1-g3" },
        { san: "d4", name: "Ruy Lopez: Immediate 9. d4 (Fischer Line)", repIds: ["ruy-lopez"], category: "mainline", idea: "Direct central push played in Fischer vs Korchnoi (1962)" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3", "O-O"],
      opening: "Ruy Lopez: Marshall Territory (7...O-O)",
      options: [
        { san: "c3", name: "Mainline 8. c3 (Invites Marshall 8...d5)", repIds: ["ruy-lopez"], category: "mainline", idea: "Classical central buildup; allows 8...d5 Marshall Attack" },
        { san: "a4", name: "Anti-Marshall (8. a4)", repIds: ["ruy-lopez"], category: "mainline", idea: "Sidesteps the Marshall gambit by attacking Black's b5 pawn" },
        { san: "h3", name: "Anti-Marshall (8. h3)", repIds: ["ruy-lopez"], category: "mainline", idea: "Quiet prophylactic Anti-Marshall avoiding 8...d5" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3", "O-O", "c3"],
      opening: "Marshall Attack Opportunity!",
      options: [
        { san: "d5", name: "Marshall Attack (8...d5!!)", repIds: ["marshall"], category: "gambit", gambitId: "marshall-attack", acceptSquares: ["e5"], idea: "Sacrifices the e5 pawn for rapid development and a fierce kingside attack" },
        { san: "d6", name: "Closed Ruy Lopez (8...d6)", category: "mainline", idea: "Solid classical continuation avoiding the gambit" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3", "O-O", "c3", "d5", "exd5", "Nxd5", "Nxe5", "Nxe5", "Rxe5"],
      opening: "Marshall Attack Accepted (Anand-Aronian 2008)",
      options: [
        { san: "c6", name: "Marshall Mainline: 11...c6!", repIds: ["marshall"], category: "gambit", gambitId: "marshall-attack", idea: "Reinforces d5 and prepares ...Bd6 + ...Qh4 launching a devastating attack" }
      ]
    },

    // ==================== SCOTCH GAME & FOUR KNIGHTS ====================
    {
      path: ["e4", "e5", "Nf3", "Nc6", "d4"],
      opening: "Scotch Game (3. d4)",
      options: [
        { san: "exd4", name: "Scotch Mainline (3...exd4)", category: "mainline", idea: "Captures centrally before challenging White's d4 knight" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "d4", "exd4", "Nxd4", "Nf6"],
      opening: "Scotch Game: Schmidt Variation (4...Nf6)",
      options: [
        { san: "Nxc6", name: "Scotch Mieses: 5. Nxc6", repIds: ["scotch"], category: "mainline", idea: "After 5...bxc6 6.e5 Qe7 7.Qe2 Nd5 8.c4 White grabs central space" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "d4", "exd4", "Nxd4", "Nf6", "Nxc6", "bxc6"],
      opening: "Scotch Game (5...bxc6)",
      options: [
        { san: "e5", name: "Scotch Mieses Spear (6. e5)", repIds: ["scotch"], category: "mainline", idea: "Seizes central space; follow with Qe2, c4, b3, and Bb2" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Nc3", "Nf6"],
      opening: "Four Knights Game (3...Nf6)",
      options: [
        { san: "Bb5", name: "Four Knights Spanish (4. Bb5)", repIds: ["four-knights"], category: "mainline", idea: "Safe classical play; watch out for copying moves too long against pins" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Nc3", "Nf6", "Bb5", "Bb4", "O-O", "O-O", "d3", "d6"],
      opening: "Four Knights Spanish",
      options: [
        { san: "Bg5", name: "Four Knights: 7. Bg5 Pin", repIds: ["four-knights"], category: "mainline", idea: "Pins f6 and prepares Nd5 / Re1 / d4; avoid blind symmetry" }
      ]
    },

    // ==================== ITALIAN, EVANS, FRIED LIVER & TRAXLER ====================
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4"],
      opening: "Italian Game (3. Bc4)",
      options: [
        { san: "Bc5", name: "Giuoco Piano", category: "mainline", idea: "Mirrors White's active bishop on the a7-g1 diagonal" },
        { san: "Nf6", name: "Two Knights Defense", category: "mainline", idea: "Counterattacks e4; invites Fried Liver or Traxler lines" },
        { san: "Nd4", name: "Blackburne Shilling Gambit", category: "gambit", gambitId: "blackburne-gambit", acceptSquares: ["e5"], idea: "Baits Nxe5 with a venomous ...Qg5 and ...Qxg2 trap" },
        { san: "f5", name: "Rousseau Gambit", category: "gambit", gambitId: "rousseau-gambit", acceptSquares: ["f5"], idea: "King's Gambit in reverse seeking rapid f-file counterattack" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5"],
      opening: "Italian Game: Giuoco Piano (3...Bc5)",
      options: [
        { san: "c3", name: "Italian Mainline (4. c3)", repIds: ["italian"], category: "mainline", idea: "Builds the center slowly with d3, O-O, Re1, h3, Nbd2-f1-g3, then d4" },
        { san: "b4", name: "Evans Gambit", repIds: ["italian"], category: "gambit", gambitId: "evans-gambit", acceptSquares: ["b4"], idea: "Sacrifices the b-pawn to gain huge central tempo with c3 and d4" },
        { san: "O-O", name: "Italian: Castling", repIds: ["italian"], category: "mainline", idea: "Secures the king before central tension opens" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6"],
      opening: "Italian Game (4...Nf6)",
      options: [
        { san: "d3", name: "Giuoco Pianissimo (5. d3)", repIds: ["italian"], category: "mainline", idea: "Solid buildup: follow with O-O, Re1, h3, Nbd2-f1-g3, and d4" },
        { san: "d4", name: "Italian Center Attack (5. d4)", repIds: ["italian"], category: "mainline", idea: "Strikes the center immediately while Black's king is uncastled" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6", "d3", "d6", "O-O", "O-O"],
      opening: "Italian: Giuoco Pianissimo Complete",
      options: [
        { san: "Re1", name: "Italian Plan: Re1 & Nbd2-f1-g3", repIds: ["italian"], category: "mainline", idea: "Protects e4, prepares h3 (stopping ...Bg4), Nbd2-f1-g3, and d4" },
        { san: "h3", name: "Italian Plan: h3 Prophylaxis", repIds: ["italian"], category: "mainline", idea: "Prevents Black's ...Bg4 pin before routing Nbd2-f1-g3" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nd4", "Nxe5"],
      opening: "Blackburne Shilling Trap Sprung!",
      options: [
        { san: "Qg5", name: "Blackburne Shilling: 4...Qg5!", category: "gambit", gambitId: "blackburne-gambit", idea: "Double-attacks the e5 knight and g2 pawn simultaneously" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "b4", "Bxb4"],
      opening: "Evans Gambit Accepted",
      options: [
        { san: "c3", name: "Evans Gambit: 5. c3 Follow-Up", repIds: ["italian"], category: "gambit", gambitId: "evans-gambit", idea: "Gains a free tempo attacking the bishop before playing d4" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "b4", "Bb6"],
      opening: "Evans Gambit Declined (4...Bb6)",
      options: [
        { san: "b5", name: "Evans Declined Trap: 5. b5!", repIds: ["italian"], category: "gambit", gambitId: "evans-pivot", idea: "Kicks the c6 defender so Nxe5 wins e5 with tactical f7 pressure" },
        { san: "a4", name: "Evans Declined: 5. a4 Space Grab", repIds: ["italian"], category: "gambit", gambitId: "evans-pivot", idea: "Threatens a5 trapping the bishop on b6" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6"],
      opening: "Two Knights Defense (3...Nf6)",
      options: [
        { san: "Ng5", name: "Fried Liver / Knight Attack", repIds: ["italian"], category: "gambit", gambitId: "fried-liver", acceptSans: ["d5"], idea: "Targets f7 directly; springs Fried Liver Attack after 4...d5 5.exd5 Nxd5?" },
        { san: "d3", name: "Quiet Two Knights (4. d3)", repIds: ["italian"], category: "mainline", idea: "Solid Italian positional buildup" },
        { san: "d4", name: "Two Knights: 4. d4", repIds: ["italian"], category: "mainline", idea: "Opens the center while Black's king is uncastled" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5"],
      opening: "Two Knights: 4. Ng5",
      options: [
        { san: "d5", name: "Two Knights: 4...d5 (Follow with 5...Na5)", category: "mainline", idea: "Blocks the c4 bishop — avoid 5...Nxd5?? (Fried Liver) and play 5...Na5!" },
        { san: "Bc5", name: "Traxler Counterattack", category: "gambit", gambitId: "traxler-gambit", acceptSquares: ["f7"], idea: "Ignores f7 to launch a devastating ...Bxf2+ tactical counterattack" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "d5", "exd5"],
      opening: "Two Knights: Avoid the Fried Liver!",
      options: [
        { san: "Na5", name: "Polerio Defense (5...Na5 — Safe!)", category: "mainline", idea: "Refutes the Fried Liver trap by kicking the c4 bishop instead of falling for 5...Nxd5?" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "d5", "exd5", "Nxd5"],
      opening: "Fried Liver Attack Ready!",
      options: [
        { san: "Nxf7", name: "Fried Liver Sacrifice (6. Nxf7!!)", repIds: ["italian"], category: "gambit", gambitId: "fried-liver", acceptSquares: ["f7"], idea: "Drags Black's king into the center via 6...Kxf7 7.Qf3+ Ke6 8.Nc3!" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "d5", "exd5", "Nxd5", "Nxf7", "Kxf7"],
      opening: "Fried Liver Follow-Up!",
      options: [
        { san: "Qf3+", name: "Fried Liver: 7. Qf3+! (Pin d5)", repIds: ["italian"], category: "gambit", gambitId: "fried-liver", idea: "Pins the d5 knight to the king; after 7...Ke6 8.Nc3 piles up decisively" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "d5", "exd5", "Nxd5", "Nxf7", "Kxf7", "Qf3+", "Ke6"],
      opening: "Fried Liver: Pile Up on d5!",
      options: [
        { san: "Nc3", name: "Fried Liver: 8. Nc3!", repIds: ["italian"], category: "gambit", gambitId: "fried-liver", idea: "Adds a third attacker against the pinned d5 knight with a crushing attack" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "Bc5", "Nxf7"],
      opening: "Traxler Counterattack: 5. Nxf7",
      options: [
        { san: "Bxf2+", name: "Traxler: 5...Bxf2+!! Follow-Up", category: "gambit", gambitId: "traxler-gambit", idea: "Shatters White's king safety; follows with ...Nxe4+ and ...Qh4" }
      ]
    },

    // ==================== SICILIAN: NAJDORF, DRAGON, SVESHNIKOV, SMITH-MORRA ====================
    {
      path: ["e4", "c5"],
      opening: "Sicilian Defense (1...c5)",
      options: [
        { san: "Nf3", name: "Open Sicilian", category: "mainline", idea: "Prepares d4 to open lines for White's pieces" },
        { san: "d4", name: "Smith-Morra Gambit", category: "gambit", gambitId: "smith-morra", acceptSquares: ["d4"], idea: "Sacrifices the c-pawn for rapid development and open c/d files" },
        { san: "b4", name: "Sicilian Wing Gambit", category: "gambit", gambitId: "wing-gambit", acceptSquares: ["b4"], idea: "Deflects Black's c5 pawn to build an unchallenged e4+d4 center" },
        { san: "c3", name: "Alapin Sicilian", category: "mainline", idea: "Builds a classical e4+d4 pawn center" }
      ]
    },
    {
      path: ["e4", "c5", "Nf3"],
      opening: "Open Sicilian (2. Nf3)",
      options: [
        { san: "d6", name: "Sicilian Najdorf / Dragon Setup (2...d6)", repIds: ["najdorf", "dragon"], category: "mainline", idea: "Prepares ...Nf6 and either 5...a6 (Najdorf) or 5...g6 (Dragon)" },
        { san: "Nc6", name: "Sicilian Sveshnikov Setup (2...Nc6)", repIds: ["sveshnikov"], category: "mainline", idea: "Prepares ...Nf6 and the dynamic 5...e5 Sveshnikov thrust" }
      ]
    },
    {
      path: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3"],
      opening: "Open Sicilian: Choose Variation",
      options: [
        { san: "a6", name: "Sicilian Najdorf (5...a6)", repIds: ["najdorf"], category: "mainline", idea: "Stops Bb5/Nb5 and prepares ...e5/...e6, ...b5, ...Bb7, and ...Rc8" },
        { san: "g6", name: "Sicilian Dragon (5...g6)", repIds: ["dragon"], category: "mainline", idea: "Fianchettoes the g7 bishop to rake the long diagonal; follow with ...Rc8 and ...Ne5-c4" }
      ]
    },
    {
      path: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6"],
      opening: "Sicilian Najdorf (5...a6)",
      options: [
        { san: "Be3", name: "Najdorf: English Attack (6. Be3)", category: "mainline", idea: "Prepares f3, Qd2, O-O-O, and a fierce g4-h4 kingside pawn storm" },
        { san: "Bg5", name: "Najdorf: Mainline (6. Bg5)", category: "mainline", idea: "Sharpest classical try putting instant pressure on f6 and d5" },
        { san: "Be2", name: "Najdorf: Classical (6. Be2)", category: "mainline", idea: "Solid positional setup preparing O-O and f4" }
      ]
    },
    {
      path: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "Be3"],
      opening: "Najdorf: English Attack (6. Be3)",
      options: [
        { san: "e5", name: "Najdorf: 6...e5 (Active Central Fight)", repIds: ["najdorf"], category: "mainline", idea: "Claims central space and prepares ...Be6, ...Be7, ...O-O, ...b5" },
        { san: "e6", name: "Najdorf: 6...e6 (Flexible Scheveningen)", repIds: ["najdorf"], category: "mainline", idea: "Keeps d5 covered and prepares ...b5, ...Bb7, and ...Rc8" }
      ]
    },
    {
      path: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "g6"],
      opening: "Sicilian Dragon (5...g6)",
      options: [
        { san: "Be3", name: "Dragon: Yugoslav Attack (6. Be3)", category: "mainline", idea: "Prepares f3, Qd2, O-O-O, Bh6, and h4-h5 against Black's kingside" }
      ]
    },
    {
      path: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "g6", "Be3", "Bg7", "f3", "O-O", "Qd2"],
      opening: "Sicilian Dragon: Yugoslav Attack",
      options: [
        { san: "Nc6", name: "Dragon Mainline: 8...Nc6", repIds: ["dragon"], category: "mainline", idea: "Follow with ...Bd7, ...Rc8, and ...Ne5-c4 attacking White's queenside" }
      ]
    },
    // Magnus Smith Trap in Sicilian Dragon: 1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 d6 6.Bc4 g6 7.Nxc6 bxc6 8.e5 dxe5?? 9.Bxf7+!
    {
      path: ["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "d6", "Bc4", "g6", "Nxc6", "bxc6", "e5"],
      opening: "Sicilian: Magnus Smith Trap Warning!",
      options: [
        { san: "Ng4", name: "Avoid Trap: 8...Ng4 (Safe)", repIds: ["dragon"], category: "mainline", idea: "Avoids 8...dxe5?? 9.Bxf7+! which wins Black's queen on d8" },
        { san: "Nd7", name: "Avoid Trap: 8...Nd7 (Safe)", repIds: ["dragon"], category: "mainline", idea: "Sidesteps the Magnus Smith Trap safely" }
      ]
    },
    {
      path: ["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "d6", "Bc4", "g6", "Nxc6", "bxc6", "e5", "dxe5"],
      opening: "Magnus Smith Trap Sprung!",
      options: [
        { san: "Bxf7+", name: "Magnus Smith Trap: 9. Bxf7+!!", category: "gambit", gambitId: "magnus-smith", idea: "Deflects Black's king so 9...Kxf7 10.Qxd8 wins the queen!" }
      ]
    },
    // Sicilian Sveshnikov
    {
      path: ["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3"],
      opening: "Open Sicilian (4...Nf6)",
      options: [
        { san: "e5", name: "Sicilian Sveshnikov (5...e5!)", repIds: ["sveshnikov"], category: "mainline", idea: "Dynamic fighting Sicilian: accepts weak d5/d6 squares for active piece play" },
        { san: "d6", name: "Classical Sicilian (5...d6)", repIds: ["dragon"], category: "mainline", idea: "Flexible development leading to Classical or Dragon structures" }
      ]
    },
    {
      path: ["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "e5"],
      opening: "Sicilian Sveshnikov (5...e5)",
      options: [
        { san: "Ndb5", name: "Sveshnikov Mainline (6. Ndb5)", category: "mainline", idea: "Aims directly at the weakened d6 and d5 squares" }
      ]
    },
    {
      path: ["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "e5", "Ndb5", "d6"],
      opening: "Sveshnikov (6...d6)",
      options: [
        { san: "Bg5", name: "Sveshnikov: 7. Bg5 Mainline", category: "mainline", idea: "Prepares Nd5 and fights directly for the d5 outpost" },
        { san: "Nd5", name: "Sveshnikov: 7. Nd5 (Modern Line)", category: "mainline", idea: "Immediately trades the f6 knight to claim space (Tsolakidou-Buksa 2023)" }
      ]
    },
    {
      path: ["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "e5", "Ndb5", "d6", "Bg5", "a6", "Na3"],
      opening: "Sveshnikov Mainline (8. Na3)",
      options: [
        { san: "b5", name: "Sveshnikov: 8...b5!", repIds: ["sveshnikov"], category: "mainline", idea: "Seizes queenside space and threatens ...b4; follow with ...Be7 and ...f5" }
      ]
    },
    // Smith-Morra
    {
      path: ["e4", "c5", "d4", "cxd4"],
      opening: "Smith-Morra Gambit (2...cxd4)",
      options: [
        { san: "c3", name: "Smith-Morra: 3. c3 Follow-Up", category: "gambit", gambitId: "smith-morra", acceptSquares: ["c3"], idea: "Offers the c3 pawn so Nxc3 opens the c-file and d-file" }
      ]
    },
    {
      path: ["e4", "c5", "d4", "cxd4", "c3", "dxc3"],
      opening: "Smith-Morra Accepted",
      options: [
        { san: "Nxc3", name: "Smith-Morra: 4. Nxc3 Follow-Up", category: "gambit", gambitId: "smith-morra", idea: "Completes the gambit; follows with Nf3, Bc4, O-O, Qe2, Rd1" }
      ]
    },
    {
      path: ["e4", "c5", "d4", "cxd4", "c3", "Nf6"],
      opening: "Smith-Morra Declined (3...Nf6)",
      options: [
        { san: "e5", name: "Morra Declined Spear: 4. e5!", category: "gambit", gambitId: "morra-pivot", idea: "Drives the knight to d5 and launches Bc4 + Nf3 + O-O" }
      ]
    },

    // ==================== CARO-KANN DEFENSE & SMOTHERED MATE TRAP ====================
    {
      path: ["e4", "c6"],
      opening: "Caro-Kann Defense (1...c6)",
      options: [
        { san: "d4", name: "Caro-Kann Mainline (2. d4)", category: "mainline", idea: "Claims full center; meets 2...d5 with Nc3, e5, or exd5" }
      ]
    },
    {
      path: ["e4", "c6", "d4"],
      opening: "Caro-Kann (2. d4)",
      options: [
        { san: "d5", name: "Caro-Kann: 2...d5 Strike", repIds: ["caro-kann"], category: "mainline", idea: "Challenges e4 immediately with a solid pawn structure" }
      ]
    },
    {
      path: ["e4", "c6", "d4", "d5"],
      opening: "Caro-Kann Defense (2...d5)",
      options: [
        { san: "Nc3", name: "Caro-Kann: Classical (3. Nc3)", category: "mainline", idea: "Defends e4 and leads to Classical 4...Bf5 or Karpov 4...Nd7" },
        { san: "e5", name: "Caro-Kann: Advance Variation (3. e5)", category: "mainline", idea: "Gains space; Black develops ...Bf5 before ...e6 and ...c5" }
      ]
    },
    {
      path: ["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4"],
      opening: "Caro-Kann: Classical (4. Nxe4)",
      options: [
        { san: "Bf5", name: "Caro-Kann Classical (4...Bf5)", repIds: ["caro-kann"], category: "mainline", idea: "Activates the light-squared bishop before playing ...e6, ...Nf6, and ...c5" },
        { san: "Nd7", name: "Caro-Kann: Karpov (4...Nd7)", repIds: ["caro-kann"], category: "mainline", idea: "Prepares ...Ngf6 — watch out for 5.Qe2 Ngf6?? 6.Nd6# smothered mate!" }
      ]
    },
    {
      path: ["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Bf5", "Ng3", "Bg6", "h4", "h6", "Nf3"],
      opening: "Caro-Kann Classical Mainline",
      options: [
        { san: "Nd7", name: "Caro-Kann: 7...Nd7", repIds: ["caro-kann"], category: "mainline", idea: "Prepares ...e6, ...Ngf6, ...Be7, and the freeing ...c5 break" }
      ]
    },
    {
      path: ["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Nd7", "Qe2"],
      opening: "Caro-Kann: Smothered Mate Trap Watch!",
      options: [
        { san: "Ndf6", name: "Safe Defense: 5...Ndf6 (Stops Nd6#)", repIds: ["caro-kann"], category: "mainline", idea: "Avoids the famous 5...Ngf6?? 6.Nd6# smothered mate trap!" }
      ]
    },
    {
      path: ["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Nd7", "Qe2", "Ngf6"],
      opening: "Caro-Kann Smothered Mate!",
      options: [
        { san: "Nd6#", name: "Smothered Mate (6. Nd6#!!)", category: "gambit", gambitId: "caro-smothered", idea: "Checkmate! The e7 pawn is pinned by the Queen on e2" }
      ]
    },

    // ==================== FRENCH, SCANDINAVIAN, PIRC, ALEKHINE ====================
    {
      path: ["e4", "e6", "d4", "d5"],
      opening: "French Defense (2...d5)",
      options: [
        { san: "e5", name: "French: Advance Variation (3. e5)", category: "mainline", idea: "Seizes central space; Black counterattacks the d4 base with ...c5" },
        { san: "Nc3", name: "French: Classical / Winawer (3. Nc3)", category: "mainline", idea: "Maintains central tension; meets ...Bb4 or ...Nf6" }
      ]
    },
    {
      path: ["e4", "e6", "d4", "d5", "e5"],
      opening: "French Advance (3. e5)",
      options: [
        { san: "c5", name: "French Advance: 3...c5 Strike", repIds: ["french"], category: "mainline", idea: "Attacks the base of White's pawn chain; follow with ...Nc6, ...Qb6, ...Nge7-f5" }
      ]
    },
    {
      path: ["e4", "e6", "d4", "d5", "e5", "c5", "c3", "Nc6", "Nf3"],
      opening: "French Advance Mainline",
      options: [
        { san: "Qb6", name: "French: 5...Qb6 (Pressure d4 & b2)", repIds: ["french"], category: "mainline", idea: "Piles pressure onto d4 and b2; prepare ...cxd4, ...Nge7-f5, and ...f6" }
      ]
    },
    {
      path: ["e4", "d5", "exd5", "Qxd5", "Nc3"],
      opening: "Scandinavian Defense (3. Nc3)",
      options: [
        { san: "Qa5", name: "Scandinavian Mainline (3...Qa5)", repIds: ["scandinavian"], category: "mainline", idea: "Safe queen square; follow with ...Nf6, ...c6, ...Bf5, ...e6, ...Bb4" }
      ]
    },
    {
      path: ["e4", "d5", "exd5", "Qxd5", "Nc3", "Qa5", "d4", "Nf6", "Nf3", "c6", "Bc4"],
      opening: "Scandinavian: Classical Setup",
      options: [
        { san: "Bf5", name: "Scandinavian: 6...Bf5", repIds: ["scandinavian"], category: "mainline", idea: "Develops the light bishop outside the pawn chain before ...e6 and ...Nbd7" }
      ]
    },
    {
      path: ["e4", "d6", "d4", "Nf6", "Nc3", "g6", "Nf3", "Bg7", "Be2", "O-O", "O-O"],
      opening: "Pirc Defense: Classical Setup",
      options: [
        { san: "c6", name: "Pirc: 6...c6 (Prepares ...b5 / ...e5)", repIds: ["pirc"], category: "mainline", idea: "Flexible counterattack preparing ...b5 or ...Nbd7 and ...e5" }
      ]
    },
    {
      path: ["e4", "Nf6", "e5", "Nd5", "d4", "d6", "Nf3"],
      opening: "Alekhine Defense: Modern (4. Nf3)",
      options: [
        { san: "Bg4", name: "Alekhine: 4...Bg4 Pin", repIds: ["pirc"], category: "mainline", idea: "Pressures d4/e5; follow with ...e6, ...Be7, ...O-O, ...Nb6, and ...c5" }
      ]
    },

    // ==================== 1. d4: QUEEN'S GAMBIT, LONDON, CATALAN, TROMPOWSKY, COLLE ====================
    {
      path: ["d4"],
      opening: "Queen's Pawn Game (1. d4)",
      options: [
        { san: "Nf6", name: "Indian Defense (1...Nf6)", repIds: ["nimzo", "grunfeld", "kid", "benoni"], category: "mainline", idea: "Prevents e4; leads to Nimzo-Indian, Ragozin, Grünfeld, King's Indian, or Benoni" },
        { san: "d5", name: "Closed Game (1...d5)", repIds: ["qgd", "slav"], category: "mainline", idea: "Claims an equal central foothold; leads to QGD, QGA, Slav, or Semi-Slav" },
        { san: "f5", name: "Dutch Defense (1...f5)", repIds: ["dutch"], category: "mainline", idea: "Claims e4 and fights for a sharp kingside attack" },
        { san: "e5", name: "Englund Gambit", category: "gambit", gambitId: "englund-gambit", acceptSquares: ["e5"], idea: "Surprise countergambit aiming for early queen/bishop traps" }
      ]
    },
    {
      path: ["d4", "Nf6"],
      opening: "Indian Defense (1. d4 Nf6)",
      options: [
        { san: "c4", name: "Queen's Gambit / Catalan / Indian", repIds: ["queens-gambit", "catalan"], category: "mainline", idea: "Seizes central space and prepares Nc3, Nf3, or g3 Catalan" },
        { san: "Bf4", name: "London System (2. Bf4)", repIds: ["london"], category: "mainline", idea: "Solid familiar setup with e3, c3, Nf3, and Bd3" },
        { san: "Bg5", name: "Trompowsky Attack (2. Bg5)", repIds: ["trompowsky"], category: "mainline", idea: "Sidesteps heavy Indian theory early by threatening Bxf6" },
        { san: "Nf3", name: "Flexible 2. Nf3 (London / Catalan / Colle)", repIds: ["london", "catalan", "colle"], category: "mainline", idea: "Keeps Bf4 (Carlsen London), c4, or e3 Colle options open" }
      ]
    },
    // Trompowsky Attack
    {
      path: ["d4", "Nf6", "Bg5"],
      opening: "Trompowsky Attack (2. Bg5)",
      options: [
        { san: "Ne4", name: "Trompowsky: 2...Ne4 Mainline", category: "mainline", idea: "Gains tempo on the bishop and prepares ...c5 / ...Qa5+" }
      ]
    },
    {
      path: ["d4", "Nf6", "Bg5", "Ne4", "Bf4", "c5", "f3", "Qa5+", "c3"],
      opening: "Trompowsky: Sharp Center Battle",
      options: [
        { san: "Nf6", name: "Trompowsky: 5...Nf6", category: "mainline", idea: "Retreats safely while pressuring d4 and White's weakened dark squares" }
      ]
    },
    // Englund Gambit
    {
      path: ["d4", "e5", "dxe5"],
      opening: "Englund Gambit Accepted",
      options: [
        { san: "Nc6", name: "Englund Gambit: 2...Nc6 Follow-Up", category: "gambit", gambitId: "englund-gambit", idea: "Attacks e5 and prepares ...Qe7 + ...Qb4+ tactical traps" }
      ]
    },
    {
      path: ["d4", "e5", "dxe5", "Nc6", "Nf3", "Qe7", "Bf4"],
      opening: "Englund Gambit Trap!",
      options: [
        { san: "Qb4+", name: "Englund Fork: 4...Qb4+!!", category: "gambit", gambitId: "englund-gambit", idea: "Checks the King while simultaneously attacking the f4 bishop and b2 pawn" }
      ]
    },
    {
      path: ["d4", "e5", "Nf3"],
      opening: "Englund Gambit Declined (2. Nf3)",
      options: [
        { san: "e4", name: "Englund Declined Spear: 2...e4!", category: "gambit", gambitId: "englund-pivot", idea: "Kicks the f3 knight immediately and seizes space" }
      ]
    },

    // ==================== 1. d4 d5: QUEEN'S GAMBIT, LONDON, COLLE ====================
    {
      path: ["d4", "d5"],
      opening: "Closed Game (1. d4 d5)",
      options: [
        { san: "c4", name: "Queen's Gambit", repIds: ["queens-gambit"], category: "mainline", idea: "Challenges Black's d5 pawn to dominate the center" },
        { san: "Bf4", name: "London System", repIds: ["london"], category: "mainline", idea: "Reliable low-theory pyramid: Bf4, e3, c3, Nd2, Ngf3, Bd3" },
        { san: "Nf3", name: "Colle System / Zukertort Setup", repIds: ["colle", "london"], category: "mainline", idea: "Prepares e3, Bd3, c3, Nbd2, and a strong e3-e4 break (or Bf4 London)" },
        { san: "e4", name: "Blackmar-Diemer Gambit", category: "gambit", gambitId: "blackmar-diemer", acceptSquares: ["e4"], idea: "Sacrifices a pawn for open central files and fast kingside attack" }
      ]
    },
    // London System (1.d4 d5 2.Bf4 & Carlsen 1.d4 Nf6 2.Nf3 d5 3.Bf4)
    {
      path: ["d4", "d5", "Bf4", "Nf6"],
      opening: "London System (2. Bf4 Nf6)",
      options: [
        { san: "e3", name: "London System: 3. e3", repIds: ["london"], category: "mainline", idea: "Locks in the bishop outside the pawn chain; follow with c3, Nd2, Ngf3, Bd3" }
      ]
    },
    {
      path: ["d4", "d5", "Bf4", "Nf6", "e3", "c5"],
      opening: "London System (3...c5)",
      options: [
        { san: "c3", name: "London Pyramid: 4. c3", repIds: ["london"], category: "mainline", idea: "Reinforces d4 and opens the Qb3 answer against early ...Qb6" }
      ]
    },
    {
      path: ["d4", "d5", "Bf4", "Nf6", "e3", "c5", "c3", "Nc6", "Nd2", "e6", "Ngf3", "Bd6"],
      opening: "London System (6...Bd6)",
      options: [
        { san: "Bg3", name: "London: 7. Bg3 Retreat", repIds: ["london"], category: "mainline", idea: "Welcomes ...Bxg3 hxg3 opening the h-file; follow with Bd3, Ne5, f4, Qf3" }
      ]
    },
    {
      path: ["d4", "Nf6", "Nf3", "d5"],
      opening: "1. d4 Nf6 2. Nf3 d5",
      options: [
        { san: "Bf4", name: "London System (Carlsen Move Order)", repIds: ["london"], category: "mainline", idea: "Magnus Carlsen's 2019 Blitz tiebreak setup against Nakamura" },
        { san: "c4", name: "Queen's Gambit / Ragozin / QGD", repIds: ["queens-gambit"], category: "mainline", idea: "Challenges d5 immediately" },
        { san: "e3", name: "Colle System (3. e3)", repIds: ["colle"], category: "mainline", idea: "Prepares Bd3, c3, Nbd2, O-O, and the e3-e4 attack toward h7" }
      ]
    },
    // Colle System
    {
      path: ["d4", "d5", "Nf3", "Nf6", "e3", "e6"],
      opening: "Colle System (3. e3 e6)",
      options: [
        { san: "Bd3", name: "Colle System: 4. Bd3", repIds: ["colle"], category: "mainline", idea: "Aims directly at h7; follow with c3, Nbd2, O-O, dxc5, and e4!" }
      ]
    },
    {
      path: ["d4", "d5", "Nf3", "Nf6", "e3", "e6", "Bd3", "c5", "c3", "Nc6", "Nbd2", "Bd6", "O-O", "O-O"],
      opening: "Colle System Complete",
      options: [
        { san: "dxc5", name: "Colle Plan: dxc5 & e4 Break", repIds: ["colle"], category: "mainline", idea: "Clears d4 and unleashes the central e3-e4 thrust toward Black's king" }
      ]
    },

    // ==================== QUEEN'S GAMBIT, QGD, QGA, SLAV, SEMI-SLAV & ELEPHANT TRAP ====================
    {
      path: ["d4", "d5", "c4"],
      opening: "Queen's Gambit (2. c4)",
      options: [
        { san: "e6", name: "Queen's Gambit Declined (QGD)", repIds: ["qgd"], category: "mainline", idea: "Orthodox rock-solid defense supporting d5; solve c8 bishop later" },
        { san: "c6", name: "Slav Defense", repIds: ["slav"], category: "mainline", idea: "Supports d5 while keeping the light-squared bishop free to reach f5" },
        { san: "dxc4", name: "Queen's Gambit Accepted (QGA)", repIds: ["qgd"], category: "mainline", idea: "Releases central tension for free development and ...c5 counterplay" },
        { san: "e5", name: "Albin Countergambit", category: "gambit", gambitId: "albin-countergambit", acceptSquares: ["e5"], idea: "Sharp countergambit creating a dangerous d4 pawn wedge" }
      ]
    },
    {
      path: ["d4", "d5", "c4", "e6"],
      opening: "Queen's Gambit Declined (2...e6)",
      options: [
        { san: "Nc3", name: "QGD: Mainline (3. Nc3)", repIds: ["queens-gambit"], category: "mainline", idea: "Pressures d5 and fights for the e4 square" },
        { san: "Nf3", name: "QGD / Catalan Setup (3. Nf3)", repIds: ["queens-gambit", "catalan"], category: "mainline", idea: "Flexible development keeping g3 Catalan or Bg5/Bf4 open" },
        { san: "e4", name: "Diemer-Duhm Gambit Pivot!", category: "gambit", gambitId: "diemer-duhm", acceptSquares: ["e4"], idea: "Pivots into an aggressive central gambit against Black's king" }
      ]
    },
    {
      path: ["d4", "d5", "c4", "e6", "Nc3", "Nf6"],
      opening: "QGD (3...Nf6)",
      options: [
        { san: "Bg5", name: "QGD: Classical (4. Bg5)", repIds: ["queens-gambit"], category: "mainline", idea: "Pins the f6 knight; prepares e3, Nf3, Rc1, cxd5, and b4-b5 minority attack" },
        { san: "cxd5", name: "QGD: Exchange Variation (4. cxd5)", repIds: ["queens-gambit"], category: "mainline", idea: "Fixes the Carlsbad structure for a queenside minority attack (Kasparov-Karpov 1986)" }
      ]
    },
    {
      path: ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5"],
      opening: "QGD: 4. Bg5",
      options: [
        { san: "Be7", name: "QGD: Orthodox (4...Be7)", repIds: ["qgd"], category: "mainline", idea: "Unpins solidly; follow with ...O-O, ...h6, ...b6, ...Bb7, and ...c5" },
        { san: "Nbd7", name: "QGD: 4...Nbd7 (Sets Elephant Trap)", repIds: ["qgd"], category: "mainline", idea: "Baits 5.cxd5 exd5 6.Nxd5?? Nxd5! 7.Bxd8 Bb4+!" }
      ]
    },
    // Elephant Trap against White: 4.Bg5 Nbd7 5.cxd5 exd5 6.Nxd5?? Nxd5!
    {
      path: ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5", "Nbd7", "cxd5", "exd5"],
      opening: "QGD: Watch Out for Elephant Trap!",
      options: [
        { san: "e3", name: "Safe Mainline: 6. e3 (Avoids Trap)", repIds: ["queens-gambit"], category: "mainline", idea: "Never grab d5 with 6.Nxd5?? — Black wins a piece via 6...Nxd5 7.Bxd8 Bb4+!" }
      ]
    },
    {
      path: ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5", "Nbd7", "cxd5", "exd5", "Nxd5"],
      opening: "Elephant Trap Sprung!",
      options: [
        { san: "Nxd5", name: "Elephant Trap: 6...Nxd5!!", repIds: ["qgd"], category: "gambit", gambitId: "elephant-trap", idea: "Ignores the pin! After 7.Bxd8 Bb4+ 8.Qd2 Bxd2+ 9.Kxd2 Kxd8 Black wins a full piece!" }
      ]
    },
    {
      path: ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5", "Be7", "e3", "O-O", "Nf3"],
      opening: "QGD Orthodox Mainline",
      options: [
        { san: "h6", name: "QGD: Tartakower Prep (6...h6)", repIds: ["qgd"], category: "mainline", idea: "Follows 7.Bh4 with ...b6, ...Bb7, ...Nbd7, and ...c5" },
        { san: "Nbd7", name: "QGD: Classical (6...Nbd7)", repIds: ["qgd"], category: "mainline", idea: "Solid classical defense; prepares ...c6 and ...dxc4" }
      ]
    },
    // Queen's Gambit Accepted
    {
      path: ["d4", "d5", "c4", "dxc4"],
      opening: "Queen's Gambit Accepted (2...dxc4)",
      options: [
        { san: "Nf3", name: "QGA: 3. Nf3 Mainline", repIds: ["queens-gambit"], category: "mainline", idea: "Prevents ...e5 and prepares e3 + Bxc4 with smooth central control" }
      ]
    },
    {
      path: ["d4", "d5", "c4", "dxc4", "Nf3", "Nf6", "e3", "e6", "Bxc4"],
      opening: "QGA Mainline (5. Bxc4)",
      options: [
        { san: "c5", name: "QGA: 5...c5 Counterstrike", repIds: ["qgd"], category: "mainline", idea: "Strikes White's center immediately; follow with ...a6, ...b5, and ...Bb7" }
      ]
    },
    // Slav & Semi-Slav Defense
    {
      path: ["d4", "d5", "c4", "c6"],
      opening: "Slav Defense (2...c6)",
      options: [
        { san: "Nf3", name: "Slav: Mainline (3. Nf3)", repIds: ["queens-gambit"], category: "mainline", idea: "Develops cleanly and stops early ...b5 tricks" },
        { san: "e4", name: "Slav Gambit Pivot (3. e4!)", category: "gambit", gambitId: "slav-gambit", acceptSquares: ["e4"], idea: "Sacrifices the e-pawn for immediate central and kingside initiative" }
      ]
    },
    {
      path: ["d4", "d5", "c4", "c6", "Nf3", "Nf6", "Nc3"],
      opening: "Slav vs Semi-Slav Choice",
      options: [
        { san: "dxc4", name: "Slav Mainline (4...dxc4)", repIds: ["slav"], category: "mainline", idea: "Prepares 5.a4 Bf5! freeing the light-squared bishop before ...e6" },
        { san: "e6", name: "Semi-Slav Defense (4...e6)", repIds: ["slav"], category: "mainline", idea: "Rock-solid triangle; prepares ...Nbd7, ...dxc4, ...b5, ...Bb7, and ...c5" }
      ]
    },
    {
      path: ["d4", "d5", "c4", "c6", "Nf3", "Nf6", "Nc3", "dxc4", "a4"],
      opening: "Slav Mainline (5. a4)",
      options: [
        { san: "Bf5", name: "Slav: 5...Bf5 Active Bishop", repIds: ["slav"], category: "mainline", idea: "Solves the c8 bishop before playing ...e6, ...Bb4, and ...O-O" }
      ]
    },
    {
      path: ["d4", "d5", "c4", "c6", "Nf3", "Nf6", "Nc3", "e6", "e3", "Nbd7", "Bd3", "dxc4", "Bxc4"],
      opening: "Semi-Slav: Meran Setup",
      options: [
        { san: "b5", name: "Meran Semi-Slav: 7...b5!", repIds: ["slav"], category: "mainline", idea: "Sharp queenside expansion; follow with ...Bb7, ...a6, and ...c5" }
      ]
    },

    // ==================== CATALAN, NIMZO-INDIAN, RAGOZIN, QUEEN'S INDIAN ====================
    {
      path: ["d4", "Nf6", "c4"],
      opening: "Indian Defense (2. c4)",
      options: [
        { san: "e6", name: "Nimzo / Ragozin / Queen's Indian / Catalan", repIds: ["nimzo", "qgd"], category: "mainline", idea: "Flexible reply preparing ...Bb4, ...d5, or ...b6" },
        { san: "g6", name: "King's Indian / Grünfeld Setup", repIds: ["kid", "grunfeld"], category: "mainline", idea: "Fianchettoes the g7 bishop; prepares 3...Bg7 (KID) or 3...d5 (Grünfeld)" },
        { san: "c5", name: "Modern Benoni / Benko Gambit", repIds: ["benoni"], category: "mainline", idea: "Challenges d4 immediately; meets 3.d5 with ...e6 or ...b5" },
        { san: "e5", name: "Budapest Gambit", category: "gambit", gambitId: "budapest-gambit", acceptSquares: ["e5"], idea: "Immediate central countergambit targeting e4 and g4" }
      ]
    },
    {
      path: ["d4", "Nf6", "c4", "e6"],
      opening: "1. d4 Nf6 2. c4 e6",
      options: [
        { san: "g3", name: "Catalan Opening (3. g3)", repIds: ["catalan"], category: "mainline", idea: "Fianchettoes Bg2 for relentless long-term queenside and central pressure" },
        { san: "Nc3", name: "3. Nc3 (Invites Nimzo-Indian)", repIds: ["queens-gambit"], category: "mainline", idea: "Fights for e4 directly; meets 3...Bb4 with e3, Qc2, or f3" },
        { san: "Nf3", name: "3. Nf3 (Anti-Nimzo: Ragozin / QID / Catalan)", repIds: ["catalan", "queens-gambit"], category: "mainline", idea: "Avoids Nimzo-Indian; prepares g3 Catalan or Nc3" }
      ]
    },
    // Catalan Opening (Kramnik vs Deep Fritz 2006 + Guide mainline)
    {
      path: ["d4", "Nf6", "c4", "e6", "g3", "d5", "Bg2"],
      opening: "Catalan Opening (4. Bg2)",
      options: [
        { san: "Be7", name: "Closed Catalan (4...Be7)", repIds: ["qgd", "nimzo"], category: "mainline", idea: "Solid development; prepares ...O-O and ...dxc4 or ...c6" },
        { san: "dxc4", name: "Open Catalan (4...dxc4)", repIds: ["qgd"], category: "mainline", idea: "Takes c4 early; White replies Qa4+ or Nf3 to regain the pawn with pressure" }
      ]
    },
    {
      path: ["d4", "Nf6", "c4", "e6", "g3", "d5", "Bg2", "Be7", "Nf3", "O-O", "O-O", "dxc4"],
      opening: "Catalan Mainline (6...dxc4)",
      options: [
        { san: "Qc2", name: "Catalan: 7. Qc2 (Regain c4)", repIds: ["catalan"], category: "mainline", idea: "Regains c4 cleanly while keeping the g2 monster active; follow with Rd1 and e4" }
      ]
    },
    {
      path: ["d4", "Nf6", "c4", "e6", "g3", "d5", "Bg2", "dxc4"],
      opening: "Open Catalan (Kramnik Line)",
      options: [
        { san: "Qa4+", name: "Catalan: 5. Qa4+ (Kramnik-Deep Fritz)", repIds: ["catalan"], category: "mainline", idea: "Immediately regains c4 with check while preserving long-diagonal pressure" },
        { san: "Nf3", name: "Catalan: 5. Nf3 Gambit", repIds: ["catalan"], category: "mainline", idea: "Castles quickly and squeezes Black's queenside" }
      ]
    },
    // Nimzo-Indian Defense
    {
      path: ["d4", "Nf6", "c4", "e6", "Nc3"],
      opening: "Nimzo-Indian Opportunity (3. Nc3)",
      options: [
        { san: "Bb4", name: "Nimzo-Indian Defense (3...Bb4)", repIds: ["nimzo"], category: "mainline", idea: "Pins the c3 knight to control e4 and damage White's pawn structure" },
        { san: "d5", name: "Queen's Gambit Declined (3...d5)", repIds: ["qgd"], category: "mainline", idea: "Transposes cleanly into Classical QGD" }
      ]
    },
    {
      path: ["d4", "Nf6", "c4", "e6", "Nc3", "Bb4"],
      opening: "Nimzo-Indian Defense (3...Bb4)",
      options: [
        { san: "e3", name: "Nimzo: Rubinstein (4. e3)", repIds: ["queens-gambit"], category: "mainline", idea: "Solid flexible setup (Kasparov-Kramnik 1997); follow with Bd3 and Nf3" },
        { san: "Qc2", name: "Nimzo: Classical (4. Qc2)", repIds: ["queens-gambit"], category: "mainline", idea: "Prevents doubled c-pawns and prepares e4" }
      ]
    },
    {
      path: ["d4", "Nf6", "c4", "e6", "Nc3", "Bb4", "e3", "O-O", "Bd3", "d5", "Nf3"],
      opening: "Nimzo-Indian: Rubinstein Mainline",
      options: [
        { san: "c5", name: "Nimzo: 6...c5 Central Strike", repIds: ["nimzo"], category: "mainline", idea: "Challenges d4 immediately; trade on c3 when useful and target c4" }
      ]
    },
    // Ragozin Defense & Queen's Indian Defense (after 3. Nf3)
    {
      path: ["d4", "Nf6", "c4", "e6", "Nf3"],
      opening: "Anti-Nimzo (3. Nf3)",
      options: [
        { san: "d5", name: "Ragozin / QGD Setup (3...d5)", repIds: ["nimzo", "qgd"], category: "mainline", idea: "Prepares the active 4...Bb4 Ragozin Defense after 4.Nc3" },
        { san: "b6", name: "Queen's Indian Defense (3...b6)", repIds: ["nimzo"], category: "mainline", idea: "Fianchettoes ...Bb7 to control e4 with pieces" }
      ]
    },
    {
      path: ["d4", "Nf6", "c4", "e6", "Nf3", "d5", "Nc3"],
      opening: "Ragozin Opportunity (4. Nc3)",
      options: [
        { san: "Bb4", name: "Ragozin Defense (4...Bb4!)", repIds: ["nimzo"], category: "mainline", idea: "Combines QGD solidity with active Nimzo piece play (Ding-Caruana 2024)" },
        { san: "Be7", name: "QGD Orthodox (4...Be7)", repIds: ["qgd"], category: "mainline", idea: "Solid classical QGD structure" }
      ]
    },
    {
      path: ["d4", "Nf6", "c4", "e6", "Nf3", "d5", "Nc3", "Bb4"],
      opening: "Ragozin Defense (4...Bb4)",
      options: [
        { san: "Qa4+", name: "Ragozin: 5. Qa4+ (Ding-Caruana 2024)", repIds: ["queens-gambit"], category: "mainline", idea: "Forces ...Nc6 blocking Black's c-pawn before e3 and Qc2" },
        { san: "Bg5", name: "Ragozin: 5. Bg5 (Vienna Complex)", repIds: ["queens-gambit"], category: "mainline", idea: "Leads to sharp double-edged play after 5...dxc4" }
      ]
    },
    {
      path: ["d4", "Nf6", "c4", "e6", "Nf3", "b6", "g3", "Bb7", "Bg2", "Be7", "O-O"],
      opening: "Queen's Indian Defense Mainline",
      options: [
        { san: "O-O", name: "QID: 6...O-O", repIds: ["nimzo"], category: "mainline", idea: "Follow with ...Ne4, ...f5, or ...d5; watch out for White's d5 push" }
      ]
    },

    // ==================== GRÜNFELD & KING'S INDIAN DEFENSE (ALL MOVE ORDERS: 1.d4, 1.c4, 1.Nf3) ====================
    {
      path: ["d4", "Nf6", "c4", "g6", "Nc3"],
      opening: "King's Indian vs Grünfeld (3. Nc3)",
      options: [
        { san: "Bg7", name: "King's Indian Defense (3...Bg7)", repIds: ["kid"], category: "mainline", idea: "Allows White a huge center before launching a fierce ...e5 and ...f5 kingside storm" },
        { san: "d5", name: "Grünfeld Defense (3...d5!)", repIds: ["grunfeld"], category: "mainline", idea: "Hypermodern counterattack inviting White to build a center to target with ...Bg7, ...c5, ...Nc6" }
      ]
    },
    // Grünfeld Defense (Karpov vs Kasparov 1987)
    {
      path: ["d4", "Nf6", "c4", "g6", "Nc3", "d5"],
      opening: "Grünfeld Defense (3...d5)",
      options: [
        { san: "cxd5", name: "Grünfeld: Exchange Variation (4. cxd5)", repIds: ["queens-gambit"], category: "mainline", idea: "Builds a huge e4+d4 center (4...Nxd5 5.e4 Nxc3 6.bxc3)" }
      ]
    },
    {
      path: ["d4", "Nf6", "c4", "g6", "Nc3", "d5", "cxd5", "Nxd5", "e4", "Nxc3", "bxc3"],
      opening: "Grünfeld Exchange (6. bxc3)",
      options: [
        { san: "Bg7", name: "Grünfeld: 6...Bg7 (Target d4)", repIds: ["grunfeld"], category: "mainline", idea: "Attacks d4 immediately; follow with ...c5, ...O-O, ...Nc6, and ...Bg4" }
      ]
    },
    {
      path: ["d4", "Nf6", "c4", "g6", "Nc3", "d5", "cxd5", "Nxd5", "e4", "Nxc3", "bxc3", "Bg7", "Bc4"],
      opening: "Grünfeld Exchange: 7. Bc4 (Karpov-Kasparov 1987)",
      options: [
        { san: "c5", name: "Grünfeld: 7...c5! Center Strike", repIds: ["grunfeld"], category: "mainline", idea: "Immediately undermines White's d4 pawn before it consolidates" }
      ]
    },
    // King's Indian Defense Mainline (So vs Nakamura 2015)
    {
      path: ["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4"],
      opening: "King's Indian Defense (4. e4)",
      options: [
        { san: "d6", name: "King's Indian: 4...d6", repIds: ["kid"], category: "mainline", idea: "Stops e5 and prepares ...O-O, ...e5, ...Nc6, ...Ne7, and ...f5-f4!" }
      ]
    },
    {
      path: ["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "Nf3", "O-O", "Be2"],
      opening: "King's Indian Classical (6. Be2)",
      options: [
        { san: "e5", name: "King's Indian: 6...e5 Strike", repIds: ["kid"], category: "mainline", idea: "Challenges the center (So-Nakamura 2015); after 7.O-O Nc6 8.d5 Ne7 storm with ...f5!" }
      ]
    },
    {
      path: ["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "Nf3", "O-O", "Be2", "e5", "O-O", "Nc6", "d5"],
      opening: "King's Indian: Mar del Plata (8. d5)",
      options: [
        { san: "Ne7", name: "KID Mar del Plata: 8...Ne7", repIds: ["kid"], category: "mainline", idea: "Clears the way for ...Nd7/...Ne8, ...f5-f4, and ...g5 kingside mate attack" }
      ]
    },
    // King's Indian vs 1. c4 (English move order) & vs 1. Nf3 (Réti move order)
    {
      path: ["c4"],
      opening: "English Opening (1. c4)",
      options: [
        { san: "e5", name: "Reversed Sicilian (1...e5)", repIds: ["najdorf", "sveshnikov"], category: "mainline", idea: "Active piece play; prepare ...Nf6, ...Nc6, ...Bb4, ...O-O, ...Re8" },
        { san: "Nf6", name: "King's Indian / Anglo-Indian (1...Nf6)", repIds: ["kid", "grunfeld", "nimzo"], category: "mainline", idea: "Universal KID move order against 1.c4 — follow with ...g6, ...Bg7, ...O-O, ...d6" }
      ]
    },
    {
      path: ["c4", "Nf6", "Nc3"],
      opening: "English: Anglo-Indian (2. Nc3)",
      options: [
        { san: "g6", name: "King's Indian vs 1.c4 (2...g6)", repIds: ["kid", "grunfeld"], category: "mainline", idea: "Fianchettoes ...Bg7, ...O-O, ...d6; transposes to KID if White plays d4" }
      ]
    },
    {
      path: ["c4", "Nf6", "Nf3"],
      opening: "English: 2. Nf3",
      options: [
        { san: "g6", name: "King's Indian vs 1.c4 (2...g6)", repIds: ["kid"], category: "mainline", idea: "Flexible King's Indian setup (...Bg7, ...O-O, ...d6, ...e5)" }
      ]
    },
    {
      path: ["c4", "Nf6", "g3"],
      opening: "English: Fianchetto (2. g3)",
      options: [
        { san: "g6", name: "King's Indian vs English Fianchetto", repIds: ["kid"], category: "mainline", idea: "Mirrors with ...Bg7, ...O-O, ...d6, and ...e5" }
      ]
    },
    {
      path: ["c4", "e5", "Nc3", "Nf6", "Nf3", "Nc6", "g3"],
      opening: "English Four Knights (4. g3)",
      options: [
        { san: "Bb4", name: "Black vs English: 4...Bb4!", category: "mainline", idea: "Active Reversed Sicilian; follow with ...O-O, ...Re8, ...Bxc3, and ...e4" },
        { san: "d5", name: "English: 4...d5 Central Break", category: "mainline", idea: "Opens the center; White replies 5.cxd5 Nxd5 6.Bg2 Nb6 7.O-O Be7" }
      ]
    },
    {
      path: ["c4", "e5", "Nc3", "Nf6", "Nf3", "Nc6", "g3", "d5", "cxd5", "Nxd5", "Bg2", "Nb6", "O-O", "Be7"],
      opening: "English Opening Mainline",
      options: [
        { san: "d3", name: "English Plan: d3, a3 & b4", repIds: ["english"], category: "mainline", idea: "Controls d5 from the side; use the c-file and g2 bishop while watching ...f5" }
      ]
    },
    // 1. Nf3 (Réti, King's Indian Attack, KID vs 1.Nf3, and Sturdy Slav vs 1.Nf3)
    {
      path: ["Nf3"],
      opening: "Réti / Zukertort Opening (1. Nf3)",
      options: [
        { san: "d5", name: "Classical vs 1.Nf3 (1...d5)", repIds: ["qgd", "slav"], category: "mainline", idea: "Claims the center; prepares sturdy ...Nf6, ...c6, ...Bf5 setup" },
        { san: "Nf6", name: "King's Indian vs 1.Nf3 (1...Nf6)", repIds: ["kid"], category: "mainline", idea: "Flexible KID setup (...g6, ...Bg7, ...O-O, ...d6) against 1.Nf3" }
      ]
    },
    {
      path: ["Nf3", "Nf6", "c4"],
      opening: "Réti / English Transposition (2. c4)",
      options: [
        { san: "g6", name: "King's Indian vs 1.Nf3 (2...g6)", repIds: ["kid"], category: "mainline", idea: "Universal KID setup: ...Bg7, ...O-O, ...d6, and ...e5" }
      ]
    },
    {
      path: ["Nf3", "Nf6", "g3"],
      opening: "Réti / KIA vs 1...Nf6 (2. g3)",
      options: [
        { san: "g6", name: "King's Indian Setup vs 1.Nf3 (2...g6)", repIds: ["kid"], category: "mainline", idea: "Fianchettoes ...Bg7, ...O-O, ...d6 with rich counterplay" }
      ]
    },
    {
      path: ["Nf3", "d5"],
      opening: "Réti / KIA (1. Nf3 d5)",
      options: [
        { san: "c4", name: "Réti Opening (2. c4)", repIds: ["reti"], category: "mainline", idea: "Undermines d5 from the flank; follow with g3, Bg2, O-O, b3, Bb2" },
        { san: "g3", name: "King's Indian Attack (2. g3)", repIds: ["reti"], category: "mainline", idea: "Fixed setup: Bg2, O-O, d3, Nbd2, e4, Re1, e5, Nf1, h4!" }
      ]
    },
    {
      path: ["Nf3", "d5", "c4", "e6", "g3", "Nf6", "Bg2", "Be7", "O-O", "O-O"],
      opening: "Réti Opening Mainline",
      options: [
        { san: "b3", name: "Réti: 6. b3 & Bb2", repIds: ["reti"], category: "mainline", idea: "Double fianchetto undermining Black's center before d3 or d4" }
      ]
    },
    {
      path: ["Nf3", "d5", "g3", "Nf6", "Bg2"],
      opening: "King's Indian Attack (3. Bg2)",
      options: [
        { san: "c6", name: "Sturdy Setup vs 1.Nf3 (3...c6)", repIds: ["slav"], category: "mainline", idea: "Follows 4.O-O with ...Bf5, ...h6, ...e6, ...Be7, ...O-O" },
        { san: "e6", name: "Classical vs KIA (3...e6)", repIds: ["qgd"], category: "mainline", idea: "Solid central structure; follow with ...Be7, ...c5, ...Nc6" }
      ]
    },
    {
      path: ["Nf3", "d5", "g3", "Nf6", "Bg2", "e6", "O-O", "Be7", "d3", "c5", "Nbd2", "Nc6"],
      opening: "King's Indian Attack Launch",
      options: [
        { san: "e4", name: "KIA Launch: 7. e4!", repIds: ["reti"], category: "mainline", idea: "Launches the kingside attack: follow with Re1, e5, Nf1, h4, and Bf4" }
      ]
    },
    // Bird's Opening
    {
      path: ["f4"],
      opening: "Bird's Opening (1. f4)",
      options: [
        { san: "d5", name: "Classical vs Bird's (1...d5)", category: "mainline", idea: "Controls e4 and prepares ...Nf6, ...g6, ...Bg7" },
        { san: "e5", name: "From's Gambit (1...e5!)", category: "gambit", gambitId: "froms-gambit", acceptSquares: ["e5"], idea: "Sharp gambit immediately targeting White's weakened kingside diagonal" }
      ]
    },
    {
      path: ["f4", "d5", "Nf3", "Nf6", "e3", "g6", "Be2", "Bg7", "O-O", "O-O"],
      opening: "Bird's Opening Setup",
      options: [
        { san: "d3", name: "Bird's Plan: d3, Qe1-h4 & Ne5", repIds: ["birds"], category: "mainline", idea: "Keeps grip on e5 and routes Qe1-h4 + Ne5 for a kingside attack" }
      ]
    },

    // ==================== BENONI, BENKO, BUDAPEST & DUTCH ====================
    {
      path: ["d4", "Nf6", "c4", "e5", "dxe5"],
      opening: "Budapest Gambit Accepted",
      options: [
        { san: "Ng4", name: "Budapest: 3...Ng4 Follow-Up", category: "gambit", gambitId: "budapest-gambit", idea: "Attacks e5 and prepares ...Nc6 + ...Bb4+ + ...Qe7" },
        { san: "Ne4", name: "Budapest: Fajarowicz Variation", category: "gambit", gambitId: "budapest-gambit", idea: "Sacrifices e5 for rapid piece activity on c5 and b4" }
      ]
    },
    {
      path: ["d4", "Nf6", "c4", "c5", "d5"],
      opening: "Benoni Structure (3. d5)",
      options: [
        { san: "e6", name: "Modern Benoni (3...e6)", repIds: ["benoni"], category: "mainline", idea: "Dynamic queenside pawn majority; follow with ...exd5, ...d6, ...g6, ...Bg7, ...a6, ...b5" },
        { san: "b5", name: "Benko Gambit (3...b5!)", repIds: ["benoni"], category: "gambit", gambitId: "benko-gambit", acceptSquares: ["b5"], idea: "Sacrifices a pawn for lasting queenside pressure down the a- and b-files" }
      ]
    },
    {
      path: ["d4", "Nf6", "c4", "c5", "d5", "b5", "cxb5", "a6", "bxa6"],
      opening: "Benko Gambit Accepted (5. bxa6)",
      options: [
        { san: "g6", name: "Benko Gambit: 5...g6 (Follow with ...Bxa6 & ...Bg7)", repIds: ["benoni"], category: "gambit", gambitId: "benko-gambit", idea: "Fianchettoes the g7 bishop and swings rooks to the open a- and b-files" }
      ]
    },
    {
      path: ["d4", "f5", "g3", "Nf6", "Bg2", "g6", "Nf3", "Bg7", "O-O", "O-O", "c4"],
      opening: "Leningrad Dutch Defense",
      options: [
        { san: "d6", name: "Leningrad Dutch: 6...d6", repIds: ["dutch"], category: "mainline", idea: "Prepares ...Qe8, ...e5, and ...Qh5 for a kingside storm" }
      ]
    }
  ];

  const BOOK_INDEX = new Map();

  function normalizeFenKey(fen) {
    return String(fen || "").trim().split(/\s+/).slice(0, 3).join(" ");
  }

  function buildBookIndex() {
    if (typeof Chess === "undefined") return;
    BOOK_INDEX.clear();

    for (const entry of REPERTOIRE_ENTRIES) {
      const game = new Chess();
      let validPath = true;

      for (const san of entry.path) {
        if (!game.move(san, { sloppy: true })) {
          validPath = false;
          break;
        }
      }
      if (!validPath) continue;

      const key = normalizeFenKey(game.fen());
      const existing = BOOK_INDEX.get(key) || { opening: entry.opening, moves: [] };

      for (const opt of entry.options) {
        const probe = new Chess(game.fen());
        const moveObj = probe.move(opt.san, { sloppy: true });
        if (!moveObj) continue;

        const uci = `${moveObj.from}${moveObj.to}${moveObj.promotion || ""}`;
        if (existing.moves.some((m) => m.uci === uci)) continue;

        existing.moves.push({
          uci,
          san: moveObj.san,
          name: opt.name,
          openingName: opt.name,
          repIds: opt.repIds || [],
          category: opt.category,
          gambitId: opt.gambitId || null,
          acceptSquares: opt.acceptSquares || null,
          acceptSans: opt.acceptSans || null,
          idea: opt.idea
        });
      }

      if (existing.moves.length > 0) {
        BOOK_INDEX.set(key, existing);
      }
    }
  }

  // Identifies the opening name if a given move is played from `fen` (used for arrow hover tooltips)
  function getOpeningInfoForMove(fen, uciMove) {
    if (BOOK_INDEX.size === 0) buildBookIndex();
    const entry = BOOK_INDEX.get(normalizeFenKey(fen));
    if (entry) {
      const hit = entry.moves.find((m) => m.uci === uciMove);
      if (hit) {
        return { openingName: hit.name, parentOpening: entry.opening, idea: hit.idea };
      }
    }
    // Check if the resulting position after playing uciMove is a named opening in our book
    if (typeof Chess !== "undefined" && uciMove && uciMove.length >= 4) {
      try {
        const g = new Chess(fen);
        const m = g.move({
          from: uciMove.slice(0, 2),
          to: uciMove.slice(2, 4),
          promotion: uciMove[4] ? uciMove[4].toLowerCase() : undefined
        });
        if (m) {
          const nextEntry = BOOK_INDEX.get(normalizeFenKey(g.fen()));
          if (nextEntry) {
            return { openingName: nextEntry.opening, parentOpening: entry?.opening || null, idea: null };
          }
        }
      } catch {}
    }
    return entry ? { openingName: entry.opening, parentOpening: null, idea: null } : null;
  }

  // Detect the last known opening name from the game's move history (useful once out of book)
  function detectGameOpeningName(moveList) {
    if (typeof Chess === "undefined" || !Array.isArray(moveList) || moveList.length === 0) {
      return null;
    }
    if (BOOK_INDEX.size === 0) buildBookIndex();

    const replay = new Chess();
    let lastKnown = null;
    const maxPlies = Math.min(moveList.length, 22);

    for (let i = 0; i < maxPlies; i++) {
      const fenBefore = replay.fen();
      const entryBefore = BOOK_INDEX.get(normalizeFenKey(fenBefore));
      const m = replay.move(moveList[i], { sloppy: true });
      if (!m) break;

      const uci = `${m.from}${m.to}${m.promotion || ""}`;
      if (entryBefore) {
        const matched = entryBefore.moves.find((opt) => opt.uci === uci);
        if (matched) lastKnown = matched.name;
      }
      const entryAfter = BOOK_INDEX.get(normalizeFenKey(replay.fen()));
      if (entryAfter && entryAfter.opening !== "Starting Position") {
        lastKnown = entryAfter.opening;
      }
    }
    return lastKnown;
  }

  function detectGambitState(moveList, playerColor) {
    if (typeof Chess === "undefined" || !Array.isArray(moveList) || moveList.length === 0) {
      return { activeGambit: null, declinedGambit: null };
    }
    if (BOOK_INDEX.size === 0) buildBookIndex();

    const replay = new Chess();
    let activeGambit = null;
    let declinedGambit = null;
    let awaitingAcceptanceFor = null;

    const maxPlies = Math.min(moveList.length, 16);
    for (let i = 0; i < maxPlies; i++) {
      const fenBefore = replay.fen();
      const turn = replay.turn();
      const entry = BOOK_INDEX.get(normalizeFenKey(fenBefore));

      const moveObj = replay.move(moveList[i], { sloppy: true });
      if (!moveObj) break;

      if (turn === playerColor) {
        awaitingAcceptanceFor = null;
        if (entry) {
          const uci = `${moveObj.from}${moveObj.to}${moveObj.promotion || ""}`;
          const matched = entry.moves.find((m) => m.uci === uci && m.category === "gambit");
          if (matched) {
            const candidateGambit = {
              gambitId: matched.gambitId || matched.name,
              name: matched.name.replace(/ Follow-Up.*$/, "").replace(/ Pivot!.*$/, ""),
              acceptSquares: matched.acceptSquares,
              acceptSans: matched.acceptSans,
              playedAtPly: i + 1
            };
            if (matched.acceptSquares || matched.acceptSans) {
              awaitingAcceptanceFor = candidateGambit;
            } else {
              activeGambit = candidateGambit;
              declinedGambit = null;
            }
          }
        }
      } else if (awaitingAcceptanceFor) {
        const g = awaitingAcceptanceFor;
        awaitingAcceptanceFor = null;

        const capturedOfferedSquare =
          Boolean(moveObj.captured) &&
          Array.isArray(g.acceptSquares) &&
          g.acceptSquares.includes(moveObj.to);

        const matchedAcceptedSan =
          Array.isArray(g.acceptSans) && g.acceptSans.includes(moveObj.san);

        if (capturedOfferedSquare || matchedAcceptedSan) {
          activeGambit = { ...g, status: "accepted" };
          declinedGambit = null;
        } else {
          activeGambit = null;
          declinedGambit = {
            gambitId: g.gambitId,
            name: g.name,
            opponentReply: moveObj.san,
            declinedAtPly: i + 1
          };
        }
      }
    }

    return { activeGambit, declinedGambit };
  }

  function lookupBook(fen, styleFilter = "all", moveList = [], playerColor = "w", myOpenings = []) {
    if (BOOK_INDEX.size === 0) buildBookIndex();
    const entry = BOOK_INDEX.get(normalizeFenKey(fen));
    const { activeGambit, declinedGambit } = detectGambitState(moveList, playerColor);
    const detectedOpening = detectGameOpeningName(moveList);

    if (!entry) {
      if (activeGambit) {
        return {
          opening: `${activeGambit.name} (Accepted)`,
          detectedOpening: detectedOpening || activeGambit.name,
          moves: [],
          allMoves: [],
          activeGambit,
          declinedGambit: null
        };
      }
      if (declinedGambit) {
        return {
          opening: `${declinedGambit.name} Declined · Hunting Pivots`,
          detectedOpening: detectedOpening || declinedGambit.name,
          moves: [],
          allMoves: [],
          activeGambit: null,
          declinedGambit
        };
      }
      if (detectedOpening) {
        return {
          opening: detectedOpening,
          detectedOpening,
          moves: [],
          allMoves: [],
          activeGambit: null,
          declinedGambit: null
        };
      }
      return null;
    }

    let filtered = entry.moves.map((m) => {
      const isFollowUp =
        Boolean(activeGambit) &&
        (m.category === "gambit" || m.gambitId === activeGambit.gambitId);
      const isPivot = Boolean(declinedGambit) && m.category === "gambit";
      return {
        ...m,
        category: isFollowUp || isPivot ? "gambit" : m.category,
        isGambitFollowUp: isFollowUp,
        isGambitPivot: isPivot
      };
    });

    // Apply "My Openings" custom repertoire filter if the user pinned openings for this side
    if (Array.isArray(myOpenings) && myOpenings.length > 0) {
      const sidePinned = new Set(
        myOpenings.filter((id) => {
          const item = REPERTOIRE_CATALOG.find((c) => c.id === id);
          return !item || item.side === playerColor;
        })
      );
      if (sidePinned.size > 0) {
        const pinnedMatches = filtered.filter(
          (m) => Array.isArray(m.repIds) && m.repIds.some((r) => sidePinned.has(r))
        );
        if (pinnedMatches.length > 0) {
          filtered = pinnedMatches;
        }
      }
    }

    if (activeGambit) {
      const followUps = filtered.filter((m) => m.isGambitFollowUp);
      if (followUps.length > 0) filtered = followUps;
    } else if (declinedGambit) {
      const pivots = filtered.filter((m) => m.isGambitPivot);
      if (pivots.length > 0) filtered = pivots;
    } else if (styleFilter === "gambit") {
      const gambits = filtered.filter((m) => m.category === "gambit");
      if (gambits.length > 0) filtered = gambits;
    } else if (styleFilter === "solid") {
      const solids = filtered.filter((m) => m.category === "mainline");
      if (solids.length > 0) filtered = solids;
    }

    return {
      opening: activeGambit
        ? `${activeGambit.name} Follow-Up`
        : declinedGambit
        ? `${declinedGambit.name} Declined → Gambit Pivot`
        : entry.opening,
      detectedOpening: detectedOpening || entry.opening,
      moves: filtered,
      allMoves: entry.moves,
      activeGambit,
      declinedGambit
    };
  }

  function isSquareAttackedBy(board, targetRow, targetCol, attackerColor) {
    const pawnDir = attackerColor === "w" ? 1 : -1;
    for (const dc of [-1, 1]) {
      const p = board[targetRow + pawnDir]?.[targetCol + dc];
      if (p && p.color === attackerColor && p.type === "p") return true;
    }

    const knightSteps = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
    for (const [dr, dc] of knightSteps) {
      const p = board[targetRow + dr]?.[targetCol + dc];
      if (p && p.color === attackerColor && p.type === "n") return true;
    }

    const kingSteps = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
    for (const [dr, dc] of kingSteps) {
      const p = board[targetRow + dr]?.[targetCol + dc];
      if (p && p.color === attackerColor && p.type === "k") return true;
    }

    const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dr, dc] of diagDirs) {
      let r = targetRow + dr;
      let c = targetCol + dc;
      while (r >= 0 && r < 8 && c >= 0 && c < 8) {
        const p = board[r][c];
        if (p) {
          if (p.color === attackerColor && (p.type === "b" || p.type === "q")) return true;
          break;
        }
        r += dr;
        c += dc;
      }
    }

    const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of orthoDirs) {
      let r = targetRow + dr;
      let c = targetCol + dc;
      while (r >= 0 && r < 8 && c >= 0 && c < 8) {
        const p = board[r][c];
        if (p) {
          if (p.color === attackerColor && (p.type === "r" || p.type === "q")) return true;
          break;
        }
        r += dr;
        c += dc;
      }
    }

    return false;
  }

  function detectPoisonedBaitTrap(gameAfterMove, toSq, movedPieceType, moverColor) {
    try {
      const enemyCaptures = gameAfterMove
        .moves({ verbose: true })
        .filter((m) => m.to === toSq && m.captured);

      if (enemyCaptures.length === 0) return null;

      enemyCaptures.sort((a, b) => PIECE_VALUES[a.piece] - PIECE_VALUES[b.piece]);
      const enemyCap = enemyCaptures[0];
      const captorVal = PIECE_VALUES[enemyCap.piece];
      const sacrificedVal = PIECE_VALUES[movedPieceType];

      gameAfterMove.move(enemyCap);
      const ourReplies = gameAfterMove.moves({ verbose: true });
      let bestTrap = null;

      for (const reply of ourReplies) {
        gameAfterMove.move(reply);

        if (gameAfterMove.in_checkmate()) {
          gameAfterMove.undo();
          bestTrap = `sneaky bait trap (${reply.san}# checkmate if captured!)`;
          break;
        }

        const boardNow = gameAfterMove.board();
        const rCol = reply.to.charCodeAt(0) - 97;
        const rRow = 8 - parseInt(reply.to[1], 10);
        const enemyColor = moverColor === "w" ? "b" : "w";

        const wonBackVal = reply.captured ? PIECE_VALUES[reply.captured] : 0;
        if (wonBackVal > sacrificedVal + 1) {
          bestTrap = `poisoned bait trap (wins ${PIECE_NAMES[reply.captured]} via ${reply.san} if taken)`;
        }

        if (!bestTrap && reply.piece === "n") {
          const knightSteps = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
          const targets = [];
          for (const [dr, dc] of knightSteps) {
            const cell = boardNow[rRow + dr]?.[rCol + dc];
            if (cell && cell.color === enemyColor && ["k", "q", "r"].includes(cell.type)) {
              targets.push(cell.type);
            }
          }
          if (targets.includes("k") && (targets.includes("q") || targets.includes("r"))) {
            bestTrap = `sneaky knight-fork trap (${reply.san} forks ${targets.map((t) => PIECE_NAMES[t]).join(" & ")} if taken!)`;
          }
        }

        if (!bestTrap && ["b", "r", "q"].includes(reply.piece) && gameAfterMove.in_check()) {
          const safeSquare = !isSquareAttackedBy(boardNow, rRow, rCol, enemyColor);
          if (safeSquare && captorVal >= sacrificedVal) {
            bestTrap = `sneaky check trap (${reply.san} punishes capture)`;
          }
        }

        gameAfterMove.undo();
        if (bestTrap) break;
      }

      gameAfterMove.undo();
      return bestTrap;
    } catch {
      return null;
    }
  }

  function detectTacticalMotifs(fen, uciMove, evalContext = null) {
    if (typeof Chess === "undefined" || !uciMove || uciMove.length < 4) return [];

    try {
      const game = new Chess(fen);
      const fromSq = uciMove.slice(0, 2);
      const toSq = uciMove.slice(2, 4);
      const promo = uciMove[4] ? uciMove[4].toLowerCase() : undefined;
      const moverColor = game.turn();
      const enemyColor = moverColor === "w" ? "b" : "w";

      const fromCol = fromSq.charCodeAt(0) - 97;
      const fromRow = 8 - parseInt(fromSq[1], 10);

      const moveObj = game.move({ from: fromSq, to: toSq, promotion: promo });
      if (!moveObj) return [];

      const board = game.board();
      const toCol = toSq.charCodeAt(0) - 97;
      const toRow = 8 - parseInt(toSq[1], 10);
      const movedPiece = board[toRow]?.[toCol];
      if (!movedPiece) return [];

      const motifs = [];
      const attackDirs = {
        n: [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]],
        k: [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]],
        b: [[-1, -1], [-1, 1], [1, -1], [1, 1]],
        r: [[-1, 0], [1, 0], [0, -1], [0, 1]],
        q: [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]
      };

      const attackedByEnemy = isSquareAttackedBy(board, toRow, toCol, enemyColor);
      const capturedVal = moveObj.captured ? PIECE_VALUES[moveObj.captured] : 0;
      const netRisk = PIECE_VALUES[movedPiece.type] - capturedVal;

      if (attackedByEnemy) {
        const trapDesc = detectPoisonedBaitTrap(game, toSq, movedPiece.type, moverColor);
        if (trapDesc) motifs.push(trapDesc);
      }

      if (["n", "b", "r", "q"].includes(movedPiece.type)) {
        const isWinningOrStrong =
          evalContext &&
          ((evalContext.scoreType === "mate" && evalContext.scoreValue > 0) ||
            (evalContext.scoreType === "cp" && evalContext.scoreValue >= 110)) &&
          (evalContext.cpLoss ?? 0) <= 25;

        if (attackedByEnemy && netRisk >= 2 && isWinningOrStrong) {
          motifs.push(`!! brilliant ${PIECE_NAMES[movedPiece.type]} sacrifice`);
        }
      }

      if (
        movedPiece.type === "p" &&
        !moveObj.captured &&
        attackedByEnemy &&
        (evalContext?.cpLoss ?? 0) <= 45
      ) {
        motifs.push(`dynamic pawn gambit (${toSq})`);
      }

      if (game.in_check()) {
        let kingRow = -1;
        let kingCol = -1;
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            const cell = board[r][c];
            if (cell && cell.color === enemyColor && cell.type === "k") {
              kingRow = r;
              kingCol = c;
            }
          }
        }

        if (kingRow !== -1) {
          const allDirs = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
          for (const [dr, dc] of allDirs) {
            let r = kingRow + dr;
            let c = kingCol + dc;
            let passedOrigin = false;
            while (r >= 0 && r < 8 && c >= 0 && c < 8) {
              if (r === fromRow && c === fromCol) passedOrigin = true;
              const cell = board[r][c];
              if (cell) {
                if (
                  passedOrigin &&
                  cell.color === moverColor &&
                  (cell.type === "q" ||
                    (cell.type === "r" && (dr === 0 || dc === 0)) ||
                    (cell.type === "b" && dr !== 0 && dc !== 0))
                ) {
                  const directCheck = isSquareAttackedBy(board, kingRow, kingCol, moverColor);
                  motifs.push(directCheck ? "!! double check" : "discovered check");
                }
                break;
              }
              r += dr;
              c += dc;
            }
          }
        }
      }

      const attackedTargets = [];
      if (movedPiece.type === "p") {
        const dir = moverColor === "w" ? -1 : 1;
        for (const dc of [-1, 1]) {
          const target = board[toRow + dir]?.[toCol + dc];
          if (target && target.color === enemyColor && PIECE_VALUES[target.type] >= 3) {
            attackedTargets.push(target.type);
          }
        }
      } else {
        const dirs = attackDirs[movedPiece.type] || [];
        const isSlider = ["b", "r", "q"].includes(movedPiece.type);

        for (const [dr, dc] of dirs) {
          let r = toRow + dr;
          let c = toCol + dc;
          while (r >= 0 && r < 8 && c >= 0 && c < 8) {
            const cell = board[r][c];
            if (cell) {
              if (
                cell.color === enemyColor &&
                (PIECE_VALUES[cell.type] > PIECE_VALUES[movedPiece.type] ||
                  ["k", "q", "r"].includes(cell.type))
              ) {
                attackedTargets.push(cell.type);
              }
              break;
            }
            if (!isSlider) break;
            r += dr;
            c += dc;
          }
        }
      }

      if (attackedTargets.length >= 2) {
        if (attackedTargets.includes("k") && attackedTargets.includes("q")) {
          motifs.push("royal fork (king & queen)");
        } else {
          const names = attackedTargets.slice(0, 2).map((t) => PIECE_NAMES[t]).join(" & ");
          motifs.push(`forks ${names}`);
        }
      }

      if (["b", "r", "q"].includes(movedPiece.type)) {
        const dirs = attackDirs[movedPiece.type];
        for (const [dr, dc] of dirs) {
          let r = toRow + dr;
          let c = toCol + dc;
          let firstEnemy = null;

          while (r >= 0 && r < 8 && c >= 0 && c < 8) {
            const cell = board[r][c];
            if (cell) {
              if (cell.color === moverColor && !firstEnemy) {
                const isDiag = dr !== 0 && dc !== 0;
                if (
                  (movedPiece.type === "q" && ((isDiag && cell.type === "b") || (!isDiag && cell.type === "r"))) ||
                  (cell.type === "q" && ((isDiag && movedPiece.type === "b") || (!isDiag && movedPiece.type === "r")))
                ) {
                  motifs.push(isDiag ? "forms diagonal battery" : "forms heavy file/rank battery");
                }
                break;
              }
              if (!firstEnemy) {
                firstEnemy = cell;
              } else {
                const v1 = PIECE_VALUES[firstEnemy.type];
                const v2 = PIECE_VALUES[cell.type];
                if (v1 < v2 && (cell.type === "k" || cell.type === "q" || v2 >= 5)) {
                  motifs.push(
                    cell.type === "k"
                      ? `absolute pin on ${PIECE_NAMES[firstEnemy.type]}`
                      : `pins ${PIECE_NAMES[firstEnemy.type]} to ${PIECE_NAMES[cell.type]}`
                  );
                } else if (v1 > v2 && (firstEnemy.type === "k" || firstEnemy.type === "q")) {
                  motifs.push(`skewers ${PIECE_NAMES[firstEnemy.type]} & ${PIECE_NAMES[cell.type]}`);
                }
                break;
              }
            }
            r += dr;
            c += dc;
          }
        }
      }

      return motifs;
    } catch {
      return [];
    }
  }

  function scanSneakyTactics(fen, candidates, options = {}) {
    if (!Array.isArray(candidates) || candidates.length === 0) return null;

    const topCand = candidates[0];
    const topCp =
      topCand.scoreType === "mate"
        ? topCand.scoreValue > 0
          ? 10000
          : -10000
        : Number(topCand.scoreValue) || 0;

    const maxCpLoss = options.huntAggressively ? 55 : 25;
    let bestTactical = null;

    for (const cand of candidates) {
      const cp =
        cand.scoreType === "mate"
          ? cand.scoreValue > 0
            ? 10000
            : -10000
          : Number(cand.scoreValue) || 0;
      const cpLoss = Math.max(0, topCp - cp);
      if (cpLoss > maxCpLoss) continue;

      const motifs = detectTacticalMotifs(fen, cand.move, {
        scoreType: cand.scoreType,
        scoreValue: cand.scoreValue,
        cpLoss
      });

      if (motifs.length === 0) continue;

      let score = 100 - cpLoss;
      for (const m of motifs) {
        if (m.includes("trap")) score += 80;
        if (m.startsWith("!!")) score += 75;
        if (m.includes("fork") || m.includes("skewer") || m.includes("pin")) score += 50;
        if (m.includes("gambit")) score += 45;
        if (m.includes("battery")) score += 30;
      }

      if (!bestTactical || score > bestTactical.score) {
        let san = cand.move;
        try {
          const g = new Chess(fen);
          const m = g.move({
            from: cand.move.slice(0, 2),
            to: cand.move.slice(2, 4),
            promotion: cand.move[4]
          });
          if (m) san = m.san;
        } catch {}

        bestTactical = {
          uci: cand.move,
          san,
          motifs,
          cpLoss,
          score
        };
      }
    }

    return bestTactical;
  }

  buildBookIndex();

  global.ChessOpeningBook = {
    REPERTOIRE_CATALOG,
    lookupBook,
    getOpeningInfoForMove,
    detectGameOpeningName,
    detectGambitState,
    detectTacticalMotifs,
    scanSneakyTactics
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
