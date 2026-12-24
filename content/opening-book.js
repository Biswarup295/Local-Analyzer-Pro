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

  const REPERTOIRE_ENTRIES = [
    // ==================== WHITE: MOVE 1 ====================
    {
      path: [],
      opening: "Starting Position",
      options: [
        { san: "e4", name: "King's Pawn Opening", category: "mainline", idea: "Claims central space and opens lines for Queen and Bishop" },
        { san: "d4", name: "Queen's Pawn Opening", category: "mainline", idea: "Controls d4/e5 with long-term central pressure" },
        { san: "c4", name: "English Opening", category: "mainline", idea: "Flank control over d5 with flexible transpositions" },
        { san: "Nf3", name: "Réti Opening", category: "mainline", idea: "Hypermodern control over e5 and d4" }
      ]
    },

    // ==================== BLACK: RESPONSES TO 1. e4 ====================
    {
      path: ["e4"],
      opening: "King's Pawn Game (1. e4)",
      options: [
        { san: "e5", name: "Open Game (1...e5)", category: "mainline", idea: "Symmetrical central stake leading to Italian, Ruy Lopez, or sharp gambits" },
        { san: "c5", name: "Sicilian Defense", category: "mainline", idea: "Asymmetrical counterattack fighting for d4 from the c-file" },
        { san: "e6", name: "French Defense", category: "mainline", idea: "Solid light-square chain preparing ...d5" },
        { san: "c6", name: "Caro-Kann Defense", category: "mainline", idea: "Supports ...d5 while keeping the c8 bishop free" },
        { san: "d6", name: "Pirc Defense", category: "mainline", idea: "Hypermodern kingside fianchetto setup inviting White's center" },
        { san: "g6", name: "Modern Defense", category: "mainline", idea: "Flexible fianchetto targeting the a1-h8 diagonal" },
        { san: "d5", name: "Scandinavian Defense", category: "gambit", gambitId: "scandi", acceptSquares: ["d5"], idea: "Immediate central challenge forcing early piece action" },
        { san: "Nf6", name: "Alekhine's Defense", category: "gambit", gambitId: "alekhine", acceptSans: ["e5"], idea: "Provokes White's pawns forward to undermine them later" }
      ]
    },

    // ==================== WHITE: 1. e4 e5 ====================
    {
      path: ["e4", "e5"],
      opening: "Open Game (1. e4 e5)",
      options: [
        { san: "Nf3", name: "King's Knight Opening", category: "mainline", idea: "Develops with tempo attacking e5" },
        { san: "f4", name: "King's Gambit", category: "gambit", gambitId: "kings-gambit", acceptSquares: ["f4"], idea: "Sacrifices the f-pawn to blast open the f-file and seize rapid initiative" },
        { san: "Bc4", name: "Bishop's Opening", category: "mainline", idea: "Targets f7 immediately and keeps f2-f4 flexible" },
        { san: "Nc3", name: "Vienna Game", category: "mainline", idea: "Supports e4 and prepares the Vienna Gambit f2-f4" },
        { san: "d4", name: "Center / Danish Gambit", category: "gambit", gambitId: "danish-gambit", acceptSquares: ["d4"], idea: "Opens central files immediately for rapid bishop and queen activity" }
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
        { san: "Nf3", name: "King's Knight Gambit Follow-Up", category: "gambit", gambitId: "kings-gambit", acceptSans: ["g5", "d5", "Be7", "Nf6"], idea: "Prevents ...Qh4+ and prepares Bc4 + d4 central domination" },
        { san: "Bc4", name: "Bishop's Gambit Follow-Up", category: "gambit", gambitId: "kings-gambit", acceptSans: ["Qh4+", "Nf6", "d5", "Nc6"], idea: "Develops aggressively toward f7 and invites ...Qh4+ Kf1" }
      ]
    },
    {
      path: ["e4", "e5", "f4", "exf4", "Nf3", "g5"],
      opening: "King's Gambit: Classical 3...g5",
      options: [
        { san: "h4", name: "King's Gambit: 4. h4 Attack", category: "gambit", gambitId: "kings-gambit", idea: "Undermines Black's kingside pawn chain immediately" },
        { san: "Bc4", name: "Muzio Gambit Setup", category: "gambit", gambitId: "kings-gambit", acceptSans: ["g4"], idea: "Prepares to sacrifice the f3 knight on 4...g4 5. O-O! for a ferocious attack" }
      ]
    },
    {
      path: ["e4", "e5", "f4", "exf4", "Nf3", "g5", "Bc4", "g4"],
      opening: "Muzio Gambit Opportunity!",
      options: [
        { san: "O-O", name: "Muzio Gambit Sacrifice!!", category: "gambit", gambitId: "kings-gambit", acceptSquares: ["f3"], idea: "Leaves the knight en prise to unleash Qxf3 and Bxf7+ down the f-file" }
      ]
    },
    {
      path: ["e4", "e5", "f4", "Bc5"],
      opening: "King's Gambit Declined (2...Bc5)",
      options: [
        { san: "Nf3", name: "KGD: Setup for 4. b4 / d4 Pivot", category: "mainline", idea: "Develops and prepares a sharp d4 or b4 wing-gambit pivot" },
        { san: "Nc3", name: "KGD: Vienna-Hybrid Attack", category: "mainline", idea: "Prepares Na4 to hunt the c5 bishop or f5 thrust" }
      ]
    },
    {
      path: ["e4", "e5", "f4", "Bc5", "Nf3", "d6"],
      opening: "King's Gambit Declined (3...d6)",
      options: [
        { san: "b4", name: "KGD Wing-Gambit Pivot!", category: "gambit", gambitId: "kgd-wing-pivot", acceptSquares: ["b4"], idea: "Pivots to a wing gambit to deflect the c5 bishop and seize c3 + d4" },
        { san: "c3", name: "KGD: Central d4 Surge", category: "mainline", idea: "Prepares d4 with tempo against the c5 bishop" }
      ]
    },
    {
      path: ["e4", "e5", "f4", "d5"],
      opening: "Falkbeer Countergambit (2...d5)",
      options: [
        { san: "exd5", name: "Accept Falkbeer Pawn", category: "mainline", idea: "Captures centrally; meets 3...e4 with 4. d3" },
        { san: "Nc3", name: "Falkbeer: 3. Nc3 Counter-Pressure", category: "gambit", gambitId: "falkbeer-pivot", idea: "Keeps tension on both e5 and d5 for sharp piece play" }
      ]
    },

    // ==================== DANISH GAMBIT & FOLLOW-UPS ====================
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
        { san: "Bxb2", name: "Double Danish Complete", category: "gambit", gambitId: "danish-gambit", idea: "Both bishops rake across Black's kingside with a massive lead in development" }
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
        { san: "f4", name: "Vienna Gambit", category: "gambit", gambitId: "vienna-gambit", acceptSquares: ["f4"], idea: "Sound central gambit; meets ...exf4 with e5 chasing Black's knight" },
        { san: "Bc4", name: "Vienna: Bishop Variation", category: "mainline", idea: "Targets f7 with flexible kingside buildup" }
      ]
    },
    {
      path: ["e4", "e5", "Nc3", "Nf6", "f4", "exf4"],
      opening: "Vienna Gambit Accepted",
      options: [
        { san: "e5", name: "Vienna Gambit: 4. e5 Spear", category: "gambit", gambitId: "vienna-gambit", idea: "Drives the f6 knight back to g8 and seizes huge central space" }
      ]
    },
    {
      path: ["e4", "e5", "Nc3", "Nf6", "f4", "d5"],
      opening: "Vienna Gambit Declined (3...d5)",
      options: [
        { san: "fxe5", name: "Vienna Sharp Pivot: 4. fxe5", category: "gambit", gambitId: "vienna-pivot", idea: "Attacks the f6 knight and prepares Qf3 / d4 kingside pressure" }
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

    // ==================== BLACK: 1. e4 e5 2. Nf3 ====================
    {
      path: ["e4", "e5", "Nf3"],
      opening: "King's Knight Opening (2. Nf3)",
      options: [
        { san: "Nc6", name: "Classical Defense (2...Nc6)", category: "mainline", idea: "Defends e5 and develops toward the center" },
        { san: "Nf6", name: "Petrov's Defense", category: "mainline", idea: "Counterattacks e4 immediately" },
        { san: "d6", name: "Philidor Defense", category: "mainline", idea: "Solid pawn reinforcement for e5" },
        { san: "f5", name: "Latvian Gambit", category: "gambit", gambitId: "latvian-gambit", acceptSquares: ["f5", "e5"], idea: "Aggressive countergambit challenging White's center on move 2" },
        { san: "d5", name: "Elephant Gambit", category: "gambit", gambitId: "elephant-gambit", acceptSquares: ["d5", "e5"], idea: "Immediate central counter-strike opening lines for Black's pieces" }
      ]
    },

    // ==================== STAFFORD GAMBIT & SIDESTEP PIVOTS ====================
    {
      path: ["e4", "e5", "Nf3", "Nf6", "Nxe5"],
      opening: "Petrov's Defense (3. Nxe5)",
      options: [
        { san: "d6", name: "Petrov: Classical Mainline", category: "mainline", idea: "Forces the knight back before recapturing on e4" },
        { san: "Nc6", name: "Stafford Gambit", category: "gambit", gambitId: "stafford-gambit", acceptSquares: ["c6"], idea: "Tricky pawn sacrifice setting up rapid ...Bc5, ...Ng4, and ...Qh4 traps" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nf6", "Nxe5", "Nc6", "Nxc6", "dxc6", "d3"],
      opening: "Stafford Gambit Follow-Up",
      options: [
        { san: "Bc5", name: "Stafford Gambit: 5...Bc5", category: "gambit", gambitId: "stafford-gambit", idea: "Eyes f2 and prepares ...Ng4 or ...h5 to spring mating traps" }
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
        { san: "Nxe4", name: "Stafford Pivot: 4...Nxe4", category: "gambit", gambitId: "stafford-pivot", idea: "Reclaims e4 with tempo and prepares ...Bc5 / ...d5 attacking setup" }
      ]
    },

    // ==================== WHITE: 1. e4 e5 2. Nf3 Nc6 ====================
    {
      path: ["e4", "e5", "Nf3", "Nc6"],
      opening: "Open Game (2...Nc6)",
      options: [
        { san: "Bc4", name: "Italian Game", category: "mainline", idea: "Targets f7 and sets up Evans Gambit or c3-d4" },
        { san: "Bb5", name: "Ruy Lopez (Spanish)", category: "mainline", idea: "Pressures the c6 defender of e5" },
        { san: "d4", name: "Scotch Game", category: "mainline", idea: "Opens the center immediately for active piece play" },
        { san: "Nc3", name: "Three / Four Knights", category: "mainline", idea: "Harmonious classical development" }
      ]
    },

    // ==================== ITALIAN, EVANS, ROUSSEAU & BLACKBURNE SHILLING ====================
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
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nd4", "Nxe5"],
      opening: "Blackburne Shilling Trap Sprung!",
      options: [
        { san: "Qg5", name: "Blackburne Shilling: 4...Qg5!", category: "gambit", gambitId: "blackburne-gambit", idea: "Double-attacks the e5 knight and g2 pawn simultaneously" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nd4", "Nxd4", "exd4", "O-O"],
      opening: "Blackburne Declined (5. O-O)",
      options: [
        { san: "Bc5", name: "Diagonal Pressure Pivot: 5...Bc5", category: "gambit", gambitId: "blackburne-pivot", idea: "Eyes f2 and prepares ...Qh4 + ...Nf6 + ...Ng4 kingside storm" },
        { san: "Qh4", name: "Early Queen Attack: 5...Qh4", category: "gambit", gambitId: "blackburne-pivot", idea: "Targets e4 and h2 immediately" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5"],
      opening: "Giuoco Piano (3...Bc5)",
      options: [
        { san: "b4", name: "Evans Gambit", category: "gambit", gambitId: "evans-gambit", acceptSquares: ["b4"], idea: "Sacrifices the b-pawn to gain huge central tempo with c3 and d4" },
        { san: "c3", name: "Italian Mainline (c3)", category: "mainline", idea: "Prepares a strong supported d4 central advance" },
        { san: "O-O", name: "Italian: Castling", category: "mainline", idea: "Secures the king before central tension opens" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "b4", "Bxb4"],
      opening: "Evans Gambit Accepted",
      options: [
        { san: "c3", name: "Evans Gambit: 5. c3 Follow-Up", category: "gambit", gambitId: "evans-gambit", idea: "Gains a free tempo attacking the bishop before playing d4" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "b4", "Bb6"],
      opening: "Evans Gambit Declined (4...Bb6)",
      options: [
        { san: "b5", name: "Evans Declined Trap: 5. b5!", category: "gambit", gambitId: "evans-pivot", idea: "Kicks the c6 defender so Nxe5 wins the e5 pawn with tactical f7 pressure" },
        { san: "a4", name: "Evans Declined: 5. a4 Space Grab", category: "gambit", gambitId: "evans-pivot", idea: "Threatens a5 trapping the bishop on b6" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "b4", "Bb6", "b5", "Na5"],
      opening: "Evans Declined: 5...Na5",
      options: [
        { san: "Nxe5", name: "Tactical Pawn Strike: 6. Nxe5!", category: "gambit", gambitId: "evans-pivot", idea: "Exploits the displaced knight on a5 to attack f7 and win e5" }
      ]
    },

    // ==================== TWO KNIGHTS, FRIED LIVER & TRAXLER ====================
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6"],
      opening: "Two Knights Defense (3...Nf6)",
      options: [
        { san: "Ng5", name: "Knight Attack (Fried Liver)", category: "gambit", gambitId: "fried-liver", acceptSans: ["d5"], idea: "Concentrates knight and bishop directly on the weak f7 square" },
        { san: "d4", name: "Two Knights: Modern", category: "mainline", idea: "Blasts open the center while Black's king is uncastled" },
        { san: "d3", name: "Quiet Two Knights", category: "mainline", idea: "Solid positional setup" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5"],
      opening: "Two Knights: 4. Ng5",
      options: [
        { san: "d5", name: "Two Knights: Mainline", category: "mainline", idea: "Blocks the c4 bishop's diagonal to f7" },
        { san: "Bc5", name: "Traxler Counterattack", category: "gambit", gambitId: "traxler-gambit", acceptSquares: ["f7"], idea: "Ignores f7 to launch a devastating ...Bxf2+ tactical counterattack" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "d5", "exd5", "Nxd5"],
      opening: "Fried Liver Attack Ready!",
      options: [
        { san: "Nxf7", name: "Fried Liver Sacrifice!!", category: "gambit", gambitId: "fried-liver", acceptSquares: ["f7"], idea: "Forks Queen and Rook on f7, dragging Black's king into the center" }
      ]
    },
    {
      path: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "Bc5", "Nxf7"],
      opening: "Traxler Counterattack: 5. Nxf7",
      options: [
        { san: "Bxf2+", name: "Traxler: 5...Bxf2+!! Follow-Up", category: "gambit", gambitId: "traxler-gambit", idea: "Shatters White's king safety; follows with ...Nxe4+ and ...Qh4" }
      ]
    },

    // ==================== SICILIAN & SMITH-MORRA DECLINED PIVOTS ====================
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
    {
      path: ["e4", "c5", "d4", "cxd4", "c3", "d3"],
      opening: "Smith-Morra Declined (3...d3)",
      options: [
        { san: "c4", name: "Maróczy Bind Pivot: 4. c4", category: "gambit", gambitId: "morra-pivot", idea: "Clamps down on d5 and traps the overextended d3 pawn" },
        { san: "Bxd3", name: "Tempo Capture: 4. Bxd3", category: "mainline", idea: "Develops the bishop with clear central control" }
      ]
    },

    // ==================== BLACK: 1. d4 & ENGLUND DECLINED PIVOTS ====================
    {
      path: ["d4"],
      opening: "Queen's Pawn Game (1. d4)",
      options: [
        { san: "Nf6", name: "Indian Defense", category: "mainline", idea: "Prevents e4 immediately and keeps King's Indian, Nimzo, or Grünfeld open" },
        { san: "d5", name: "Closed Game (1...d5)", category: "mainline", idea: "Claims an equal central foothold" },
        { san: "e5", name: "Englund Gambit", category: "gambit", gambitId: "englund-gambit", acceptSquares: ["e5"], idea: "Surprise countergambit aiming for early queen/bishop traps" },
        { san: "f5", name: "Dutch Defense", category: "mainline", idea: "Unbalanced fight for e4 and kingside attacking chances" }
      ]
    },
    {
      path: ["d4", "e5", "Nf3"],
      opening: "Englund Gambit Declined (2. Nf3)",
      options: [
        { san: "e4", name: "Englund Declined Spear: 2...e4!", category: "gambit", gambitId: "englund-pivot", idea: "Kicks the f3 knight immediately and seizes kingside attacking space" }
      ]
    },
    {
      path: ["d4", "e5", "d5"],
      opening: "Englund Gambit Declined (2. d5)",
      options: [
        { san: "Bc5", name: "Englund Declined: 2...Bc5", category: "gambit", gambitId: "englund-pivot", idea: "Targets f2 and prepares ...d6 + ...f5 kingside storm" }
      ]
    },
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

    // ==================== QUEEN'S GAMBIT & DIEMER-DUHM GAMBIT PIVOTS ====================
    {
      path: ["d4", "d5"],
      opening: "Closed Game (1. d4 d5)",
      options: [
        { san: "c4", name: "Queen's Gambit", category: "gambit", gambitId: "queens-gambit", acceptSquares: ["c4"], idea: "Offers the c-pawn to deflect Black's d5 center pawn" },
        { san: "Bf4", name: "London System", category: "mainline", idea: "Reliable pyramid setup with e3, Nf3, and Bd3" },
        { san: "e4", name: "Blackmar-Diemer Gambit", category: "gambit", gambitId: "blackmar-diemer", acceptSquares: ["e4"], idea: "Sacrifices a pawn for open central files and fast kingside attack" }
      ]
    },
    {
      path: ["d4", "d5", "c4"],
      opening: "Queen's Gambit (2. c4)",
      options: [
        { san: "e6", name: "Queen's Gambit Declined", category: "mainline", idea: "Reinforces d5 solidly with a pawn" },
        { san: "c6", name: "Slav Defense", category: "mainline", idea: "Supports d5 while keeping the light-squared bishop free" },
        { san: "dxc4", name: "Queen's Gambit Accepted", category: "mainline", idea: "Releases central tension for active piece play" },
        { san: "e5", name: "Albin Countergambit", category: "gambit", gambitId: "albin-countergambit", acceptSquares: ["e5"], idea: "Sharp countergambit creating a dangerous d4 pawn wedge" }
      ]
    },
    {
      path: ["d4", "d5", "c4", "e6"],
      opening: "Queen's Gambit Declined (2...e6)",
      options: [
        { san: "Nc3", name: "QGD: Mainline 3. Nc3", category: "mainline", idea: "Pressures d5 and sets up 4. e4 Diemer-Duhm Gambit" },
        { san: "e4", name: "Diemer-Duhm Gambit Pivot!", category: "gambit", gambitId: "diemer-duhm", acceptSquares: ["e4"], idea: "Pivots into an aggressive central pawn gambit to open lines against Black's king" }
      ]
    },
    {
      path: ["d4", "d5", "c4", "c6"],
      opening: "Slav Defense (2...c6)",
      options: [
        { san: "Nf3", name: "Slav: Mainline 3. Nf3", category: "mainline", idea: "Prevents ...dxc4 followed by ...b5" },
        { san: "e4", name: "Slav Gambit Pivot (3. e4!)", category: "gambit", gambitId: "slav-gambit", acceptSquares: ["e4"], idea: "Sacrifices the e-pawn to seize immediate central and kingside attacking initiative" }
      ]
    },

    // ==================== INDIAN DEFENSES, BUDAPEST & BENKO GAMBIT ====================
    {
      path: ["d4", "Nf6", "c4"],
      opening: "Indian Defense (2. c4)",
      options: [
        { san: "e6", name: "Nimzo / Queen's Indian / Catalan", category: "mainline", idea: "Prepares ...Bb4 pinning Nc3 or ...b6" },
        { san: "g6", name: "King's Indian / Grünfeld", category: "mainline", idea: "Fianchettoes the dark-squared bishop to pressure d4" },
        { san: "c5", name: "Benoni / Benko Setup", category: "mainline", idea: "Challenges d4 immediately; prepares ...b5 after 3. d5" },
        { san: "e5", name: "Budapest Gambit", category: "gambit", gambitId: "budapest-gambit", acceptSquares: ["e5"], idea: "Immediate central countergambit targeting e4 and g4" }
      ]
    },
    {
      path: ["d4", "Nf6", "c4", "e5", "dxe5"],
      opening: "Budapest Gambit Accepted",
      options: [
        { san: "Ng4", name: "Budapest: 3...Ng4 Follow-Up", category: "gambit", gambitId: "budapest-gambit", idea: "Attacks e5 and prepares ...Nc6 + ...Bb4+ + ...Qe7" },
        { san: "Ne4", name: "Budapest: Fajarowicz Variation", category: "gambit", gambitId: "budapest-gambit", idea: "Sacrifices the e5 pawn for rapid piece activity on c5 and b4" }
      ]
    },
    {
      path: ["d4", "Nf6", "c4", "c5", "d5"],
      opening: "Benoni Structure (3. d5)",
      options: [
        { san: "b5", name: "Benko Gambit", category: "gambit", gambitId: "benko-gambit", acceptSquares: ["b5"], idea: "Sacrifices a flank pawn for lasting pressure along the a- and b-files" },
        { san: "e6", name: "Modern Benoni", category: "mainline", idea: "Creates asymmetrical queenside vs central pawn tension" }
      ]
    }
  ];

  const BOOK_INDEX = new Map();

  function normalizeFenKey(fen) {
    return String(fen || "").trim().split(/\s+/).slice(0, 3).join(" ");
  }

  function buildBookIndex() {
    if (typeof Chess === "undefined") return;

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
      const resolvedMoves = [];

      for (const opt of entry.options) {
        const probe = new Chess(game.fen());
        const moveObj = probe.move(opt.san, { sloppy: true });
        if (!moveObj) continue;

        resolvedMoves.push({
          uci: `${moveObj.from}${moveObj.to}${moveObj.promotion || ""}`,
          san: moveObj.san,
          name: opt.name,
          category: opt.category,
          gambitId: opt.gambitId || null,
          acceptSquares: opt.acceptSquares || null,
          acceptSans: opt.acceptSans || null,
          idea: opt.idea
        });
      }

      if (resolvedMoves.length > 0) {
        BOOK_INDEX.set(key, {
          opening: entry.opening,
          moves: resolvedMoves
        });
      }
    }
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

  function lookupBook(fen, styleFilter = "all", moveList = [], playerColor = "w") {
    if (BOOK_INDEX.size === 0) buildBookIndex();
    const entry = BOOK_INDEX.get(normalizeFenKey(fen));
    const { activeGambit, declinedGambit } = detectGambitState(moveList, playerColor);

    if (!entry) {
      if (activeGambit) {
        return {
          opening: `${activeGambit.name} (Accepted)`,
          moves: [],
          allMoves: [],
          activeGambit,
          declinedGambit: null
        };
      }
      if (declinedGambit) {
        return {
          opening: `${declinedGambit.name} Declined · Hunting Pivots`,
          moves: [],
          allMoves: [],
          activeGambit: null,
          declinedGambit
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

    if (activeGambit) {
      const followUps = filtered.filter((m) => m.isGambitFollowUp);
      if (followUps.length > 0) filtered = followUps;
    } else if (declinedGambit) {
      const pivots = filtered.filter((m) => m.isGambitPivot);
      if (pivots.length > 0) {
        filtered = pivots;
      }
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
        if (trapDesc) {
          motifs.push(trapDesc);
        }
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
    lookupBook,
    detectGambitState,
    detectTacticalMotifs,
    scanSneakyTactics
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
