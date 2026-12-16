// 1-PC Split-Screen 3D & vs-Bot Christmas Shooting Arena (5 Maps, 6 Weapons)
window.LocalBrawl = (() => {
  const CW = 1280;
  const CH = 680;
  const W = 1800;
  const H = 1150;
  const PR = 20;
  const NEAR = 24;
  const FOG_COL = [18, 42, 66];

  const BRAWLERS = {
    volt:   { name: "Jég-Vadász", desc: "3-lövedékes sorozat · Ulti: Falon átütő Hóágyú", hp: 1800, speed: 270, dmg: 150, pellets: 3, burst: 0.08, spread: 0.06, pSpeed: 760, range: 600, pRad: 7, reload: 1.15, cd: 0.35, coat: "#0284c7", pants: "#1e3a8a", hat: "#dc2626", accent: "#38bdf8" },
    ohm:    { name: "Kandalló-Törő", desc: "5-lövedékes sörétes · Ulti: Pajzsos Szánkó-Roham", hp: 2600, speed: 246, dmg: 125, pellets: 5, burst: 0, spread: 0.45, pSpeed: 660, range: 360, pRad: 8, reload: 1.35, cd: 0.40, coat: "#ea580c", pants: "#7c2d12", hat: "#16a34a", accent: "#fb923c" },
    logic:  { name: "Csillag-Sniper", desc: "Hosszútávú fénysugár · Ulti: Torony", hp: 1450, speed: 274, dmg: 190, maxDmg: 440, pellets: 1, burst: 0, spread: 0, pSpeed: 940, range: 860, pRad: 7, reload: 1.25, cd: 0.43, coat: "#7c3aed", pants: "#3b0764", hat: "#fbbf24", accent: "#fde047" },
    lenz:   { name: "Mágnes-Manó", desc: "Pattanó varázskorong · Ulti: Téli Lökéshullám", hp: 2100, speed: 262, dmg: 170, pellets: 2, burst: 0, spread: 0.16, pSpeed: 680, range: 680, pRad: 9, reload: 1.25, cd: 0.41, coat: "#15803d", pants: "#064e3b", hat: "#dc2626", accent: "#34d399" },
    bomber: { name: "Ajándék-Bombázó", desc: "Robbanó gránát · Ulti: 5-ös Bombazápor", hp: 1950, speed: 256, dmg: 265, pellets: 1, burst: 0, spread: 0.08, pSpeed: 560, range: 520, pRad: 11, reload: 1.42, cd: 0.48, coat: "#dc2626", pants: "#7f1d1d", hat: "#fbbf24", accent: "#fbbf24" },
    candy:  { name: "Cukorpálca-Láng", desc: "Gyors fagyasztó sugár · Ulti: Láthatatlan Hóvihar", hp: 1750, speed: 282, dmg: 82, pellets: 2, burst: 0.05, spread: 0.22, pSpeed: 710, range: 390, pRad: 8, reload: 0.85, cd: 0.22, coat: "#db2777", pants: "#831843", hat: "#f8fafc", accent: "#f472b6" },
  };

  const MAPS = {
    arena: "Ajándékkapus Aréna (Nagy, 3 sávos)",
    maze: "Jégkockás Labirintus (Nagy, fedezékes)",
    stadium: "Csillagszóró Stadion (Nagy, nyílt)",
    express: "Mikulás Expressz (Nagy, vágányokkal)",
    fort: "Mézeskalács Erőd (Nagy, központi erőd)",
  };

  let g = null;
  let rafId = null;
  let lastMs = 0;
  let keys = new Set();
  let app = null;

  // Per-viewport camera basis
  let vpW = CW, vpH = CH, vpFOV = 540, vpCY = CH * 0.65;
  let eyeX = 0, eyeY = 0, eyeZ = 0;
  let Rx = 1, Rz = 0, Ux = 0, Uy = 1, Uz = 0, Fx = 0, Fy = 0, Fz = 1;
  let horizonY = 160;

  function outerWalls() {
    return [
      { x: 0, y: 0, w: W, h: 22 },
      { x: 0, y: H - 22, w: W, h: 22 },
      { x: 0, y: 22, w: 22, h: H - 44 },
      { x: W - 22, y: 22, w: 22, h: H - 44 },
    ];
  }

  function subdivideWalls(walls) {
    const out = [];
    const MAX_SEG = 160;
    for (const r of walls) {
      const cols = Math.max(1, Math.ceil(r.w / MAX_SEG));
      const rows = Math.max(1, Math.ceil(r.h / MAX_SEG));
      const sw = r.w / cols, sh = r.h / rows;
      for (let rr = 0; rr < rows; rr++) {
        for (let cc = 0; cc < cols; cc++) {
          out.push({ x: r.x + cc * sw, y: r.y + rr * sh, w: sw, h: sh });
        }
      }
    }
    return out;
  }

  function buildLayout(mapId) {
    if (mapId === "express") {
      return {
        walls: outerWalls().concat([
          { x: 310, y: 22, w: 26, h: 210 }, { x: 310, y: 360, w: 26, h: 430 }, { x: 310, y: 920, w: 26, h: 208 },
          { x: 1464, y: 22, w: 26, h: 210 }, { x: 1464, y: 360, w: 26, h: 430 }, { x: 1464, y: 920, w: 26, h: 208 },
          { x: 470, y: 390, w: 340, h: 34 }, { x: 990, y: 390, w: 340, h: 34 },
          { x: 470, y: 726, w: 340, h: 34 }, { x: 990, y: 726, w: 340, h: 34 },
          { x: 640, y: 545, w: 70, h: 60 }, { x: 1090, y: 545, w: 70, h: 60 },
        ]),
        gates: [
          { id: "g1", label: "Bal felső vágánykapu", x: 310, y: 232, w: 26, h: 128, open: false, task: null },
          { id: "g2", label: "Bal alsó vágánykapu", x: 310, y: 790, w: 26, h: 130, open: false, task: null },
          { id: "g3", label: "Jobb felső vágánykapu", x: 1464, y: 232, w: 26, h: 128, open: false, task: null },
          { id: "g4", label: "Jobb alsó vágánykapu", x: 1464, y: 790, w: 26, h: 130, open: false, task: null },
          { id: "g5", label: "Felső mozdonykapu", x: 810, y: 390, w: 180, h: 34, open: false, task: null },
          { id: "g6", label: "Alsó kocsikapu", x: 810, y: 726, w: 180, h: 34, open: false, task: null },
        ],
        trees: [
          { x: 560, y: 160, w: 120, h: 110 }, { x: 1120, y: 160, w: 120, h: 110 },
          { x: 560, y: 880, w: 120, h: 110 }, { x: 1120, y: 880, w: 120, h: 110 },
        ],
        pads: [{ x: 460, y: 575, r: 32 }, { x: 1340, y: 575, r: 32 }],
        nodes: [
          { id: "n1", kind: "frost_ammo", title: "Fagyasztó Ajándék", reward: "Lassító jéglövedék!", icon: "JÉG", x: 900, y: 180, opened: false, cdUntil: 0, task: null },
          { id: "n2", kind: "multi_shot", title: "Dupla Szórás", reward: "+2 extra lövedék!", icon: "+2", x: 900, y: 970, opened: false, cdUntil: 0, task: null },
          { id: "n3", kind: "power_up", title: "Csillag Erősítő", reward: "+35% fegyvererő!", icon: "ERŐ", x: 560, y: 575, opened: false, cdUntil: 0, task: null },
          { id: "n4", kind: "vampire", title: "Mézeskalács Szív", reward: "+25% Életelszívás!", icon: "+HP", x: 1240, y: 575, opened: false, cdUntil: 0, task: null },
          { id: "n5", kind: "shield", title: "Jégpajzs", reward: "+400 pajzs!", icon: "PAJZS", x: 750, y: 180, opened: false, cdUntil: 0, task: null },
          { id: "n6", kind: "rapid", title: "Villám Töltés", reward: "+35% tűzgyorsaság!", icon: "GYORS", x: 1050, y: 970, opened: false, cdUntil: 0, task: null },
          { id: "nc", kind: "master_cube", title: "Arany Csillag", reward: "+25% erő, +250 HP, +50% Ulti", icon: "KOCKA", x: 900, y: 575, opened: false, cdUntil: 0, task: null },
          { id: "r1", kind: "recharger", title: "Kék Töltőállomás", reward: "Full HP + Lőszer + Ulti", icon: "FULL", x: 120, y: 230, opened: false, cdUntil: 0, task: null },
          { id: "r2", kind: "recharger", title: "Piros Töltőállomás", reward: "Full HP + Lőszer + Ulti", icon: "FULL", x: 1680, y: 920, opened: false, cdUntil: 0, task: null },
        ],
      };
    }

    if (mapId === "fort") {
      return {
        walls: outerWalls().concat([
          { x: 300, y: 22, w: 26, h: 460 }, { x: 300, y: 668, w: 26, h: 460 },
          { x: 1474, y: 22, w: 26, h: 460 }, { x: 1474, y: 668, w: 26, h: 460 },
          { x: 640, y: 310, w: 520, h: 30 }, { x: 640, y: 810, w: 520, h: 30 },
          { x: 640, y: 340, w: 30, h: 150 }, { x: 640, y: 660, w: 30, h: 150 },
          { x: 1130, y: 340, w: 30, h: 150 }, { x: 1130, y: 660, w: 30, h: 150 },
          { x: 460, y: 210, w: 72, h: 72 }, { x: 1268, y: 210, w: 72, h: 72 },
          { x: 460, y: 868, w: 72, h: 72 }, { x: 1268, y: 868, w: 72, h: 72 },
        ]),
        gates: [
          { id: "g1", label: "Kék Báziskapu", x: 300, y: 482, w: 26, h: 186, open: false, task: null },
          { id: "g2", label: "Piros Báziskapu", x: 1474, y: 482, w: 26, h: 186, open: false, task: null },
          { id: "g3", label: "Erőd Bal Kapu", x: 640, y: 490, w: 30, h: 170, open: false, task: null },
          { id: "g4", label: "Erőd Jobb Kapu", x: 1130, y: 490, w: 30, h: 170, open: false, task: null },
        ],
        trees: [
          { x: 420, y: 110, w: 120, h: 100 }, { x: 1260, y: 110, w: 120, h: 100 },
          { x: 420, y: 940, w: 120, h: 100 }, { x: 1260, y: 940, w: 120, h: 100 },
        ],
        pads: [{ x: 900, y: 140, r: 32 }, { x: 900, y: 1010, r: 32 }],
        nodes: [
          { id: "n1", kind: "bounce", title: "Pattanó Dísz", reward: "Falról pattanó lövedék!", icon: "PATT", x: 480, y: 575, opened: false, cdUntil: 0, task: null },
          { id: "n2", kind: "frost_ammo", title: "Fagyasztó Dísz", reward: "Lassító jéglövedék!", icon: "JÉG", x: 1320, y: 575, opened: false, cdUntil: 0, task: null },
          { id: "n3", kind: "shield", title: "Jégpajzs Láda", reward: "+400 pajzs HP!", icon: "PAJZS", x: 900, y: 230, opened: false, cdUntil: 0, task: null },
          { id: "n4", kind: "rapid", title: "Villám Töltés", reward: "+35% tűzgyorsaság!", icon: "GYORS", x: 900, y: 920, opened: false, cdUntil: 0, task: null },
          { id: "n5", kind: "power_up", title: "Szuper Erő", reward: "+35% fegyvererő!", icon: "ERŐ", x: 750, y: 575, opened: false, cdUntil: 0, task: null },
          { id: "n6", kind: "multi_shot", title: "Dupla Szórás", reward: "+2 lövedék!", icon: "+2", x: 1050, y: 575, opened: false, cdUntil: 0, task: null },
          { id: "nc", kind: "master_cube", title: "Erőd Csillaga", reward: "+25% erő, +250 HP, +50% Ulti", icon: "KOCKA", x: 900, y: 575, opened: false, cdUntil: 0, task: null },
          { id: "r1", kind: "recharger", title: "Kék Töltő", reward: "Full HP + Lőszer + Ulti", icon: "FULL", x: 120, y: 220, opened: false, cdUntil: 0, task: null },
          { id: "r2", kind: "recharger", title: "Piros Töltő", reward: "Full HP + Lőszer + Ulti", icon: "FULL", x: 1680, y: 930, opened: false, cdUntil: 0, task: null },
        ],
      };
    }

    if (mapId === "maze") {
      return {
        walls: outerWalls().concat([
          { x: 310, y: 22, w: 26, h: 180 }, { x: 310, y: 340, w: 26, h: 165 },
          { x: 310, y: 645, w: 26, h: 165 }, { x: 310, y: 950, w: 26, h: 178 },
          { x: 1464, y: 22, w: 26, h: 180 }, { x: 1464, y: 340, w: 26, h: 165 },
          { x: 1464, y: 645, w: 26, h: 165 }, { x: 1464, y: 950, w: 26, h: 178 },
          { x: 560, y: 170, w: 32, h: 310 }, { x: 560, y: 670, w: 32, h: 310 },
          { x: 1208, y: 170, w: 32, h: 310 }, { x: 1208, y: 670, w: 32, h: 310 },
          { x: 760, y: 320, w: 280, h: 30 }, { x: 760, y: 800, w: 280, h: 30 },
        ]),
        gates: [
          { id: "g1", label: "Bal felső kapu", x: 310, y: 202, w: 26, h: 138, open: false, task: null },
          { id: "g2", label: "Bal főkapu", x: 310, y: 505, w: 26, h: 140, open: false, task: null },
          { id: "g3", label: "Bal alsó kapu", x: 310, y: 810, w: 26, h: 140, open: false, task: null },
          { id: "g4", label: "Jobb felső kapu", x: 1464, y: 202, w: 26, h: 138, open: false, task: null },
          { id: "g5", label: "Jobb főkapu", x: 1464, y: 505, w: 26, h: 140, open: false, task: null },
          { id: "g6", label: "Jobb alsó kapu", x: 1464, y: 810, w: 26, h: 140, open: false, task: null },
        ],
        trees: [
          { x: 400, y: 515, w: 110, h: 120 }, { x: 1290, y: 515, w: 110, h: 120 },
          { x: 680, y: 400, w: 120, h: 110 }, { x: 1000, y: 640, w: 120, h: 110 },
        ],
        pads: [{ x: 900, y: 140, r: 32 }, { x: 900, y: 1010, r: 32 }],
        nodes: [
          { id: "n1", kind: "bounce", title: "Pattanó Korong", reward: "Falról pattanó lövedék!", icon: "PATT", x: 900, y: 245, opened: false, cdUntil: 0, task: null },
          { id: "n2", kind: "vampire", title: "Életelszívó", reward: "+25% Életelszívás!", icon: "+HP", x: 900, y: 905, opened: false, cdUntil: 0, task: null },
          { id: "n3", kind: "multi_shot", title: "Dupla Szórás", reward: "+2 extra lövedék!", icon: "+2", x: 670, y: 170, opened: false, cdUntil: 0, task: null },
          { id: "n4", kind: "frost_ammo", title: "Fagyasztó Jég", reward: "Lassító lövedék!", icon: "JÉG", x: 1130, y: 980, opened: false, cdUntil: 0, task: null },
          { id: "nc", kind: "master_cube", title: "Arany Csillag", reward: "+25% erő, +250 HP, +50% Ulti", icon: "KOCKA", x: 900, y: 575, opened: false, cdUntil: 0, task: null },
          { id: "r1", kind: "recharger", title: "Kék Töltő", reward: "Full HP + Lőszer + Ulti", icon: "FULL", x: 120, y: 230, opened: false, cdUntil: 0, task: null },
          { id: "r2", kind: "recharger", title: "Piros Töltő", reward: "Full HP + Lőszer + Ulti", icon: "FULL", x: 1680, y: 920, opened: false, cdUntil: 0, task: null },
        ],
      };
    }

    if (mapId === "stadium") {
      return {
        walls: outerWalls().concat([
          { x: 310, y: 22, w: 26, h: 430 }, { x: 310, y: 698, w: 26, h: 430 },
          { x: 1464, y: 22, w: 26, h: 430 }, { x: 1464, y: 698, w: 26, h: 430 },
          { x: 640, y: 280, w: 80, h: 80 }, { x: 1080, y: 280, w: 80, h: 80 },
          { x: 640, y: 790, w: 80, h: 80 }, { x: 1080, y: 790, w: 80, h: 80 },
        ]),
        gates: [
          { id: "g2", label: "Kék Stadionkapu", x: 310, y: 452, w: 26, h: 246, open: false, task: null },
          { id: "g5", label: "Piros Stadionkapu", x: 1464, y: 452, w: 26, h: 246, open: false, task: null },
        ],
        trees: [
          { x: 830, y: 160, w: 140, h: 110 }, { x: 830, y: 880, w: 140, h: 110 },
          { x: 470, y: 515, w: 100, h: 120 }, { x: 1230, y: 515, w: 100, h: 120 },
        ],
        pads: [{ x: 680, y: 575, r: 32 }, { x: 1120, y: 575, r: 32 }],
        nodes: [
          { id: "n1", kind: "power_up", title: "Szuper Erő", reward: "+35% fegyvererő!", icon: "ERŐ", x: 900, y: 100, opened: false, cdUntil: 0, task: null },
          { id: "n2", kind: "rapid", title: "Villám Töltés", reward: "+35% tűzgyorsaság & sebesség!", icon: "GYORS", x: 900, y: 1050, opened: false, cdUntil: 0, task: null },
          { id: "n3", kind: "shield", title: "Jégpajzs", reward: "+400 pajzs HP!", icon: "PAJZS", x: 460, y: 180, opened: false, cdUntil: 0, task: null },
          { id: "n4", kind: "frost_ammo", title: "Fagyasztó Jég", reward: "Lassító lövedék!", icon: "JÉG", x: 1340, y: 970, opened: false, cdUntil: 0, task: null },
          { id: "nc", kind: "master_cube", title: "Arany Csillag", reward: "+25% erő, +250 HP, +50% Ulti", icon: "KOCKA", x: 900, y: 575, opened: false, cdUntil: 0, task: null },
          { id: "r1", kind: "recharger", title: "Kék Töltő", reward: "Full HP + Lőszer + Ulti", icon: "FULL", x: 120, y: 230, opened: false, cdUntil: 0, task: null },
          { id: "r2", kind: "recharger", title: "Piros Töltő", reward: "Full HP + Lőszer + Ulti", icon: "FULL", x: 1680, y: 920, opened: false, cdUntil: 0, task: null },
        ],
      };
    }

    // Default: "arena" (1800x1150)
    return {
      walls: outerWalls().concat([
        { x: 310, y: 22, w: 26, h: 120 }, { x: 310, y: 280, w: 26, h: 225 },
        { x: 310, y: 645, w: 26, h: 225 }, { x: 310, y: 1008, w: 26, h: 120 },
        { x: 1464, y: 22, w: 26, h: 120 }, { x: 1464, y: 280, w: 26, h: 225 },
        { x: 1464, y: 645, w: 26, h: 225 }, { x: 1464, y: 1008, w: 26, h: 120 },
        { x: 336, y: 340, w: 484, h: 28 }, { x: 980, y: 340, w: 484, h: 28 },
        { x: 336, y: 782, w: 484, h: 28 }, { x: 980, y: 782, w: 484, h: 28 },
        { x: 580, y: 455, w: 64, h: 64 }, { x: 580, y: 631, w: 64, h: 64 },
        { x: 1156, y: 455, w: 64, h: 64 }, { x: 1156, y: 631, w: 64, h: 64 },
        { x: 874, y: 455, w: 52, h: 52 }, { x: 874, y: 643, w: 52, h: 52 },
      ]),
      gates: [
        { id: "g1", label: "Bal felső kapu", x: 310, y: 142, w: 26, h: 138, open: false, task: null },
        { id: "g2", label: "Bal főkapu", x: 310, y: 505, w: 26, h: 140, open: false, task: null },
        { id: "g3", label: "Bal alsó kapu", x: 310, y: 870, w: 26, h: 138, open: false, task: null },
        { id: "g4", label: "Jobb felső kapu", x: 1464, y: 142, w: 26, h: 138, open: false, task: null },
        { id: "g5", label: "Jobb főkapu", x: 1464, y: 505, w: 26, h: 140, open: false, task: null },
        { id: "g6", label: "Jobb alsó kapu", x: 1464, y: 870, w: 26, h: 138, open: false, task: null },
        { id: "g7", label: "Fegyverlabor kapu", x: 820, y: 340, w: 160, h: 28, open: false, task: null },
        { id: "g8", label: "Pajzslabor kapu", x: 820, y: 782, w: 160, h: 28, open: false, task: null },
      ],
      trees: [
        { x: 700, y: 520, w: 120, h: 110 }, { x: 980, y: 520, w: 120, h: 110 },
        { x: 480, y: 120, w: 120, h: 110 }, { x: 1200, y: 120, w: 120, h: 110 },
        { x: 480, y: 920, w: 120, h: 110 }, { x: 1200, y: 920, w: 120, h: 110 },
      ],
      pads: [{ x: 450, y: 575, r: 30 }, { x: 1350, y: 575, r: 30 }],
      nodes: [
        { id: "n1", kind: "multi_shot", title: "Dupla Szórás", reward: "+2 extra lövedék!", icon: "+2", x: 700, y: 175, opened: false, cdUntil: 0, task: null },
        { id: "n2", kind: "power_up", title: "Szuper Erő", reward: "+35% fegyvererő!", icon: "ERŐ", x: 1100, y: 175, opened: false, cdUntil: 0, task: null },
        { id: "n3", kind: "shield", title: "Jégpajzs", reward: "+400 pajzs HP!", icon: "PAJZS", x: 700, y: 975, opened: false, cdUntil: 0, task: null },
        { id: "n4", kind: "rapid", title: "Villám Töltés", reward: "+35% tűzgyorsaság & sebesség!", icon: "GYORS", x: 1100, y: 975, opened: false, cdUntil: 0, task: null },
        { id: "nc", kind: "master_cube", title: "Arany Csillag", reward: "+25% erő, +250 HP, +50% Ulti", icon: "KOCKA", x: 900, y: 575, opened: false, cdUntil: 0, task: null },
        { id: "r1", kind: "recharger", title: "Kék Töltő", reward: "Full HP + Lőszer + Ulti", icon: "FULL", x: 120, y: 220, opened: false, cdUntil: 0, task: null },
        { id: "r2", kind: "recharger", title: "Piros Töltő", reward: "Full HP + Lőszer + Ulti", icon: "FULL", x: 1680, y: 930, opened: false, cdUntil: 0, task: null },
      ],
    };
  }

  function makePlayer(id, x, y, brawlerKey, aim, name, yaw) {
    const sp = BRAWLERS[brawlerKey] || BRAWLERS.volt;
    return {
      id, name, brawler: brawlerKey,
      x, y, spawnX: x, spawnY: y,
      aim, yaw, walkPhase: 0, moving: false,
      hp: sp.hp, maxHp: sp.hp, shield: 0,
      ammo: 3, maxAmmo: 3, ulti: 0, powerCubes: 0, wrongStreak: 0,
      upgrades: { multi_shot: false, power_up: false, rapid: false, bounce: false, vampire: false, frost_ammo: false },
      kills: 0, alive: true,
      respawnAt: 0, invulnUntil: 0, stunUntil: 0, chillUntil: 0, cloakUntil: 0, boostUntil: 0,
      dashUntil: 0, dashVx: 0, dashVy: 0, fireCdUntil: 0,
    };
  }

  function circleRectResolve(cx, cy, r, rect) {
    const kx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const ky = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - kx, dy = cy - ky;
    const d2 = dx * dx + dy * dy;
    if (d2 >= r * r) return [cx, cy];
    if (d2 > 1e-8) {
      const d = Math.sqrt(d2);
      const push = r - d;
      return [cx + (dx / d) * push, cy + (dy / d) * push];
    }
    return [cx, cy];
  }

  function circleHitsRect(cx, cy, r, rect) {
    const kx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const ky = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    return (cx - kx) ** 2 + (cy - ky) ** 2 <= r * r;
  }

  function start(opts, appHooks) {
    stop();
    app = appHooks;
    const layout = buildLayout(opts.mapId || "arena");
    g = {
      topic: "mixed",
      mapId: opts.mapId || "arena",
      targetKills: Number(opts.goal || 7),
      vsBot: Boolean(opts.vsBot),
      walls: layout.walls,
      renderWalls: subdivideWalls(layout.walls),
      gates: layout.gates,
      trees: layout.trees,
      pads: layout.pads,
      nodes: layout.nodes,
      p1: makePlayer("p1", 120, H / 2, opts.p1Brawler || "volt", 0, opts.p1Name || "1. Játékos", Math.PI / 2),
      p2: makePlayer("p2", W - 120, H / 2, opts.p2Brawler || "bomber", Math.PI, opts.vsBot ? "Télapó-Bot" : (opts.p2Name || "2. Játékos"), -Math.PI / 2),
      projectiles: [],
      turrets: [],
      bursts: [],
      effects: [],
      flakes: Array.from({ length: 55 }, () => ({ x: Math.random() * CW, y: Math.random() * CH, r: 1.5 + Math.random() * 2.2, s: 28 + Math.random() * 48 })),
      stars: Array.from({ length: 60 }, () => ({ u: Math.random(), y: Math.random() * 145, r: 1 + Math.random() * 1.6, tw: Math.random() * 6.28 })),
      mountains: Array.from({ length: 22 }, (_, i) => ({ ang: (i / 22) * Math.PI * 2, w: 120 + (i % 3) * 45, h: 68 + ((i * 31) % 58) })),
      events: ["3D Osztott Aréna! Nyissatok kapukat és ládákat feladatokkal!"],
      winner: null,
      winReason: "",
      paused: false,
      botThinkAt: 0,
      botInput: { dx: 0, dy: 0 },
    };

    keys.clear();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onWindowBlur);
    document.getElementById("lb-win-box").classList.add("hidden");
    updateHud();
    lastMs = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function onWindowBlur() { keys.clear(); }

  function stop() {
    cancelAnimationFrame(rafId);
    rafId = null;
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onWindowBlur);
    keys.clear();
    g = null;
  }

  function onKeyDown(e) {
    if (!g) return;
    if (app.isModalOpen()) {
      if (e.key === "Escape") app.cancelModal();
      return;
    }
    const code = e.code;
    const k = e.key.toLowerCase();
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) e.preventDefault();
    keys.add(code);
    keys.add(k);

    if (g.winner) return;
    if (k === "e") openNearbyTask(g.p1);
    if (k === "q" || k === "r") activateUlti(g.p1);

    if (!g.vsBot) {
      if (code === "Enter" || k === "k") { e.preventDefault(); openNearbyTask(g.p2); }
      if (k === "l" || code === "ShiftRight") activateUlti(g.p2);
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
    keys.delete(e.key.toLowerCase());
  }

  function findNearby(p) {
    const now = performance.now() / 1000;
    let best = 104;
    let found = null;
    for (const gt of g.gates) {
      if (gt.open) continue;
      const d = Math.hypot(p.x - (gt.x + gt.w / 2), p.y - (gt.y + gt.h / 2));
      if (d < best) { best = d; found = { kind: "gate", obj: gt }; }
    }
    for (const nd of g.nodes) {
      if (nd.opened || nd.cdUntil > now) continue;
      const d = Math.hypot(p.x - nd.x, p.y - nd.y);
      if (d < best) { best = d; found = { kind: "node", obj: nd }; }
    }
    return found;
  }

  async function openNearbyTask(p) {
    if (!p.alive || g.paused || g.winner) return;
    const now = performance.now() / 1000;
    if (p.stunUntil > now) { app.showToast("Rövidzárlat alatt vagy!", "bad", 1600); return; }
    const near = findNearby(p);
    if (!near) return;

    g.paused = true;
    keys.clear();
    if (!near.obj.task) near.obj.task = await app.drawTask("mixed", near.obj.lastTaskId || null);
    const targetTitle = near.kind === "gate" ? near.obj.label : near.obj.title;
    const reward = near.kind === "gate" ? "Átjáró kinyitása" : near.obj.reward;
    app.openTaskModal(
      near.obj.task,
      `${p.id === "p1" ? "[P1]" : "[P2]"} ${p.name} · ${targetTitle} -> ${reward}`,
      async (sub) => {
        const res = await app.checkTask(near.obj.task.id, sub);
        near.obj.lastTaskId = near.obj.task.id;
        app.closeTaskModal(true);
        applyTaskOutcome(p, near, res);
        g.paused = false;
        lastMs = performance.now();
      },
      () => {
        app.closeTaskModal(true);
        g.paused = false;
        lastMs = performance.now();
      }
    );
  }

  function applyTaskOutcome(p, near, res) {
    const now = performance.now() / 1000;
    if (!res.correct) {
      near.obj.task = null;
      app.playSfx("bad");
      p.wrongStreak = (p.wrongStreak || 0) + 1;
      const ws = p.wrongStreak;
      const stun = ws === 1 ? 2.0 : ws === 2 ? 3.5 : 5.0;
      const dmg = ws === 1 ? 75 : ws === 2 ? 160 : 280;
      p.stunUntil = now + stun;
      p.hp = Math.max(1, p.hp - dmg);
      if (ws >= 2) p.ammo = 0;
      if (ws >= 3 && p.powerCubes > 0) p.powerCubes -= 1;
      const extra = ws === 1 ? `-${dmg} HP, ${stun}s fagyás` : ws === 2 ? `-${dmg} HP, 0 lőszer, ${stun}s fagyás` : `-${dmg} HP, 0 lőszer, -1 kocka, ${stun}s fagyás`;
      g.effects.push({ x: p.x, y: p.y, color: "#ef4444", r: 28 + ws * 6, exp: now + 0.45 });
      g.events.push(`${p.name} ${ws}. hibája! (${extra})`);
      app.showToast(`${ws}. hiba (${extra})! ${res.explanation}`, "bad", 4500);
      return;
    }
    p.wrongStreak = 0;
    app.playSfx("good");
    near.obj.task = null;
    p.ulti = Math.min(100, p.ulti + 26);
    p.boostUntil = Math.max(p.boostUntil, now + 1.6);
    if (near.kind === "gate") {
      near.obj.open = true;
      g.effects.push({ x: near.obj.x + near.obj.w / 2, y: near.obj.y + near.obj.h / 2, color: "#22c55e", r: 34, exp: now + 0.45 });
      g.events.push(`NYITVA: ${p.name} kinyitotta (${near.obj.label})!`);
    } else {
      const nd = near.obj;
      if (nd.kind === "recharger") {
        nd.cdUntil = now + 12;
        p.hp = p.maxHp; p.ammo = p.maxAmmo; p.ulti = Math.min(100, p.ulti + 50);
      } else if (nd.kind === "master_cube") {
        nd.cdUntil = now + 22;
        p.powerCubes += 1; p.maxHp += 250; p.hp = Math.min(p.maxHp, p.hp + 300); p.ulti = Math.min(100, p.ulti + 50);
      } else {
        nd.opened = true;
        if (nd.kind === "shield") p.shield = Math.min(600, p.shield + 400);
        else p.upgrades[nd.kind] = true;
      }
      g.effects.push({ x: nd.x, y: nd.y, color: "#fbbf24", r: 30, exp: now + 0.45 });
      g.events.push(`${p.name}: ${nd.title}!`);
    }
    app.showToast(`Helyes! ${res.explanation}`, "good", 3000);
  }

  function dmgMult(p) {
    return 1 + p.powerCubes * 0.25 + (p.upgrades.power_up ? 0.35 : 0);
  }

  function spawnProj(owner, x, y, ang, spd, dmg, rng, rad, col, opts = {}) {
    g.projectiles.push({
      owner: owner.id,
      x, y, traveled: 0,
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
      dmg, range: rng, r: rad, color: col,
      pierce: Boolean(opts.pierce),
      bounces: opts.bounces || 0,
      bomb: Boolean(opts.bomb),
      frost: Boolean(opts.frost),
      sBase: opts.sBase || null, sMax: opts.sMax || null,
      hit: new Set(),
    });
  }

  function explodeBomb(pr, now) {
    g.effects.push({ x: pr.x, y: pr.y, color: "#fbbf24", r: 84, exp: now + 0.38 });
    const atk = pr.owner === "p1" ? g.p1 : g.p2;
    const en = pr.owner === "p1" ? g.p2 : g.p1;
    if (en.alive && Math.hypot(en.x - pr.x, en.y - pr.y) <= 94) {
      applyDamage(en, pr.dmg, atk, pr.frost);
    }
    for (const tr of g.turrets) {
      if (tr.owner !== pr.owner && Math.hypot(tr.x - pr.x, tr.y - pr.y) <= 94) tr.hp -= pr.dmg;
    }
  }

  function fireWeapon(p) {
    const now = performance.now() / 1000;
    const sp = BRAWLERS[p.brawler];
    const cd = sp.cd * (p.upgrades.rapid ? 0.72 : 1);
    if (p.ammo < 1 || p.fireCdUntil > now || p.stunUntil > now || !p.alive) return;
    p.ammo -= 1;
    p.fireCdUntil = now + cd;
    app.playSfx("shoot");
    const mult = dmgMult(p);
    const extra = p.upgrades.multi_shot ? 2 : 0;
    const baseB = p.upgrades.bounce ? 1 : 0;
    const frost = Boolean(p.upgrades.frost_ammo || p.brawler === "candy");

    if (p.brawler === "volt") {
      const cnt = sp.pellets + (extra ? 1 : 0);
      for (let i = 0; i < cnt; i++) {
        const ang = p.aim + (Math.random() - 0.5) * sp.spread + (extra && i === cnt - 1 ? 0.14 : 0);
        g.bursts.push({ at: now + i * sp.burst, owner: p, ang, sp, dmg: sp.dmg * mult, b: baseB, frost });
      }
    } else if (p.brawler === "ohm") {
      const cnt = sp.pellets + extra;
      for (let i = 0; i < cnt; i++) {
        const frac = i / Math.max(1, cnt - 1) - 0.5;
        const ang = p.aim + frac * sp.spread * (extra ? 1.2 : 1);
        spawnProj(p, p.x + Math.cos(ang) * 20, p.y + Math.sin(ang) * 20, ang, sp.pSpeed, sp.dmg * mult, sp.range, sp.pRad, sp.accent, { bounces: baseB, frost });
      }
    } else if (p.brawler === "lenz") {
      const cnt = sp.pellets + (extra ? 1 : 0);
      for (let i = 0; i < cnt; i++) {
        const frac = i / Math.max(1, cnt - 1) - 0.5;
        const ang = p.aim + frac * sp.spread * 1.4;
        spawnProj(p, p.x + Math.cos(ang) * 20, p.y + Math.sin(ang) * 20, ang, sp.pSpeed, sp.dmg * mult, sp.range, sp.pRad, sp.accent, { bounces: 1 + baseB, frost });
      }
    } else if (p.brawler === "bomber") {
      const angs = extra ? [p.aim - 0.12, p.aim, p.aim + 0.12] : [p.aim];
      angs.forEach((ang) => {
        spawnProj(p, p.x + Math.cos(ang) * 22, p.y + Math.sin(ang) * 22, ang, sp.pSpeed, sp.dmg * mult, sp.range, sp.pRad, sp.accent, { bomb: true, bounces: baseB, frost });
      });
    } else if (p.brawler === "candy") {
      const cnt = sp.pellets + extra;
      for (let i = 0; i < cnt; i++) {
        const ang = p.aim + (Math.random() - 0.5) * sp.spread;
        g.bursts.push({ at: now + i * sp.burst, owner: p, ang, sp, dmg: sp.dmg * mult, b: baseB, frost: true });
      }
    } else {
      const angs = extra ? [p.aim - 0.07, p.aim, p.aim + 0.07] : [p.aim];
      angs.forEach((ang) => {
        spawnProj(p, p.x + Math.cos(ang) * 20, p.y + Math.sin(ang) * 20, ang, sp.pSpeed, sp.dmg * mult, sp.range, sp.pRad, sp.accent, {
          bounces: baseB, frost, sBase: sp.dmg * mult, sMax: sp.maxDmg * mult,
        });
      });
    }
  }

  function activateUlti(p) {
    const now = performance.now() / 1000;
    if (!p.alive || p.ulti < 100 || p.stunUntil > now || g.paused || g.winner) return;
    p.ulti = 0;
    const mult = dmgMult(p);
    if (p.brawler === "volt") {
      for (const off of [-0.06, 0, 0.06]) {
        const ang = p.aim + off;
        spawnProj(p, p.x + Math.cos(ang) * 22, p.y + Math.sin(ang) * 22, ang, 950, 260 * mult, 1100, 12, "#fde047", { pierce: true });
      }
    } else if (p.brawler === "ohm") {
      p.dashUntil = now + 0.45;
      p.dashVx = Math.cos(p.aim) * 780;
      p.dashVy = Math.sin(p.aim) * 780;
      p.shield = Math.min(700, p.shield + 420);
    } else if (p.brawler === "lenz") {
      p.hp = Math.min(p.maxHp, p.hp + 380);
      const en = p.id === "p1" ? g.p2 : g.p1;
      if (en.alive && Math.hypot(en.x - p.x, en.y - p.y) <= 290) {
        en.stunUntil = Math.max(en.stunUntil, now + 1.3);
        applyDamage(en, 360 * mult, p, true);
      }
    } else if (p.brawler === "bomber") {
      for (let i = -2; i <= 2; i++) {
        const ang = p.aim + i * 0.14;
        spawnProj(p, p.x + Math.cos(ang) * 22, p.y + Math.sin(ang) * 22, ang, 600, 225 * mult, 580, 12, "#fbbf24", { bomb: true });
      }
    } else if (p.brawler === "candy") {
      p.cloakUntil = now + 3.5;
      p.boostUntil = Math.max(p.boostUntil, now + 3.5);
      p.ammo = p.maxAmmo;
    } else {
      g.turrets.push({
        owner: p.id,
        x: Math.max(50, Math.min(W - 50, p.x + Math.cos(p.aim) * 45)),
        y: Math.max(50, Math.min(H - 50, p.y + Math.sin(p.aim) * 45)),
        hp: 750, maxHp: 750, exp: now + 20, nextShot: now + 0.4, dmg: 105 * mult,
      });
    }
    g.effects.push({ x: p.x, y: p.y, color: "#fbbf24", r: 40, exp: now + 0.45 });
  }

  function applyDamage(target, dmg, attacker, frost = false) {
    const now = performance.now() / 1000;
    if (!target.alive || target.invulnUntil > now) return;
    if (frost) target.chillUntil = Math.max(target.chillUntil, now + 0.9);
    if (attacker) {
      attacker.ulti = Math.min(100, attacker.ulti + Math.min(28, dmg * 0.055));
      if (attacker.upgrades.vampire && attacker.alive) {
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + dmg * 0.25);
      }
    }
    let rem = dmg;
    if (target.shield > 0) {
      const used = Math.min(target.shield, rem);
      target.shield -= used;
      rem -= used;
    }
    target.hp -= rem;
    g.effects.push({ x: target.x, y: target.y, color: frost ? "#38bdf8" : "#f87171", r: 22, exp: now + 0.35 });
    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      target.respawnAt = now + 2.4;
      app.playSfx("bad");
      if (attacker && attacker.id !== target.id) {
        attacker.kills += 1;
        g.events.push(`${attacker.name} kilőtte ${target.name}-t!`);
        if (attacker.kills >= g.targetKills) {
          g.winner = attacker.id;
          g.winReason = `${attacker.name} elérte a ${g.targetKills} kiütést!`;
          app.playSfx("win");
          document.getElementById("lb-win-box").classList.remove("hidden");
          document.getElementById("lb-win-title").textContent = `${attacker.name} győzött!`;
          document.getElementById("lb-win-reason").textContent = g.winReason;
        }
      }
      updateHud();
    }
  }

  function botStep(now) {
    const bot = g.p2;
    const hum = g.p1;
    if (!bot.alive) return;
    const near = findNearby(bot);
    if (near && now > g.botThinkAt) {
      g.botThinkAt = now + 2.2;
      applyTaskOutcome(bot, near, { correct: Math.random() < 0.78, explanation: "Télapó-Bot" });
      return;
    }
    let tx = hum.x, ty = hum.y;
    const rightGate = g.gates.find((gt) => gt.x > 1200 && !gt.open);
    if (rightGate && bot.x > 1464) { tx = rightGate.x + 54; ty = rightGate.y + rightGate.h / 2; }

    const dx = tx - bot.x, dy = ty - bot.y;
    const d = Math.hypot(dx, dy) || 1;
    bot.aim = Math.atan2(hum.y - bot.y, hum.x - bot.x);
    if (d > 250 || bot.x > 1450) { g.botInput.dx = dx / d; g.botInput.dy = dy / d; }
    else { g.botInput.dx = (-dy / d) * 0.7; g.botInput.dy = (dx / d) * 0.7; }
    const dh = Math.hypot(hum.x - bot.x, hum.y - bot.y);
    if (dh < 600 && bot.ammo >= 1 && Math.abs(bot.x - hum.x) < 1050) fireWeapon(bot);
    if (bot.ulti >= 100 && dh < 480) activateUlti(bot);
  }

  function step(dt) {
    g.flakes.forEach((f) => { f.y += f.s * dt; if (f.y > CH) { f.y = -4; f.x = Math.random() * CW; } });
    if (g.paused || app.isModalOpen() || g.winner) return;
    const now = performance.now() / 1000;
    const solids = g.walls.concat(g.gates.filter((gt) => !gt.open));

    // P1 input relative to P1 3D camera (yaw1 = +PI/2 -> fwd = +X, right = -Z)
    const r1 = (keys.has("d") ? 1 : 0) - (keys.has("a") ? 1 : 0);
    const f1 = (keys.has("w") ? 1 : 0) - (keys.has("s") ? 1 : 0);
    let dx1 = 0, dy1 = 0;
    if (f1 || r1) {
      const sinY = Math.sin(g.p1.yaw), cosY = Math.cos(g.p1.yaw);
      dx1 = f1 * sinY + r1 * cosY;
      dy1 = f1 * cosY - r1 * sinY;
      const m = Math.hypot(dx1, dy1);
      dx1 /= m; dy1 /= m;
      g.p1.aim = Math.atan2(dy1, dx1);
    }
    if (keys.has("f")) fireWeapon(g.p1);

    // P2 input relative to P2 3D camera (yaw2 = -PI/2 -> fwd = -X, right = +Z)
    let dx2 = 0, dy2 = 0;
    if (g.vsBot) {
      botStep(now);
      dx2 = g.botInput.dx; dy2 = g.botInput.dy;
    } else {
      const r2 = (keys.has("ArrowRight") ? 1 : 0) - (keys.has("ArrowLeft") ? 1 : 0);
      const f2 = (keys.has("ArrowUp") ? 1 : 0)    - (keys.has("ArrowDown") ? 1 : 0);
      if (f2 || r2) {
        const sinY = Math.sin(g.p2.yaw), cosY = Math.cos(g.p2.yaw);
        dx2 = f2 * sinY + r2 * cosY;
        dy2 = f2 * cosY - r2 * sinY;
        const m = Math.hypot(dx2, dy2);
        dx2 /= m; dy2 /= m;
        g.p2.aim = Math.atan2(dy2, dx2);
      }
      if (keys.has("Space") || keys.has("m")) fireWeapon(g.p2);
    }

    const remBursts = [];
    for (const b of g.bursts) {
      if (now >= b.at) {
        if (b.owner.alive) {
          spawnProj(b.owner, b.owner.x + Math.cos(b.ang) * 20, b.owner.y + Math.sin(b.ang) * 20, b.ang, b.sp.pSpeed, b.dmg, b.sp.range, b.sp.pRad, b.sp.accent, { bounces: b.b, frost: b.frost });
        }
      } else remBursts.push(b);
    }
    g.bursts = remBursts;

    for (const [p, dx, dy] of [[g.p1, dx1, dy1], [g.p2, dx2, dy2]]) {
      if (!p.alive) {
        p.moving = false;
        if (now >= p.respawnAt) {
          p.alive = true; p.x = p.spawnX; p.y = p.spawnY; p.hp = p.maxHp; p.ammo = p.maxAmmo; p.invulnUntil = now + 2;
        }
        continue;
      }
      for (const pad of g.pads) {
        if (Math.hypot(p.x - pad.x, p.y - pad.y) <= pad.r + PR * 0.5) p.boostUntil = Math.max(p.boostUntil, now + 2.4);
      }
      const sp = BRAWLERS[p.brawler];
      p.ammo = Math.min(p.maxAmmo, p.ammo + dt / (sp.reload * (p.upgrades.rapid ? 0.7 : 1)));

      let vx = 0, vy = 0;
      if (p.dashUntil > now) {
        vx = p.dashVx; vy = p.dashVy;
        const en = p.id === "p1" ? g.p2 : g.p1;
        if (en.alive && Math.hypot(en.x - p.x, en.y - p.y) < PR * 2.2) {
          applyDamage(en, 400 * dmgMult(p), p);
          p.dashUntil = 0;
        }
      } else {
        let spd = sp.speed * (p.upgrades.rapid ? 1.18 : 1) * (p.boostUntil > now ? 1.35 : 1) * (p.chillUntil > now ? 0.58 : 1) * (p.stunUntil > now ? 0.35 : 1);
        vx = dx * spd; vy = dy * spd;
      }
      p.moving = Math.hypot(vx, vy) > 5;
      if (p.moving) p.walkPhase += dt * 11;
      let nx = p.x + vx * dt, ny = p.y + vy * dt;
      for (const r of solids) [nx, ny] = circleRectResolve(nx, ny, PR, r);
      p.x = Math.max(22 + PR, Math.min(W - 22 - PR, nx));
      p.y = Math.max(22 + PR, Math.min(H - 22 - PR, ny));
    }

    g.turrets = g.turrets.filter((tr) => {
      if (tr.exp <= now || tr.hp <= 0) return false;
      const en = tr.owner === "p1" ? g.p2 : g.p1;
      if (en.alive && now >= tr.nextShot && Math.hypot(en.x - tr.x, en.y - tr.y) <= 500) {
        const ang = Math.atan2(en.y - tr.y, en.x - tr.x);
        spawnProj({ id: tr.owner }, tr.x + Math.cos(ang) * 18, tr.y + Math.sin(ang) * 18, ang, 680, tr.dmg, 500, 6, "#fbbf24");
        tr.nextShot = now + 0.65;
      }
      return true;
    });

    const aliveP = [];
    for (const pr of g.projectiles) {
      let nx = pr.x + pr.vx * dt, ny = pr.y + pr.vy * dt;
      pr.traveled += Math.hypot(nx - pr.x, ny - pr.y);
      if (pr.traveled >= pr.range || nx < 10 || nx > W - 10 || ny < 10 || ny > H - 10) {
        if (pr.bomb) explodeBomb(pr, now);
        continue;
      }
      if (!pr.pierce) {
        const hitR = solids.find((r) => circleHitsRect(nx, ny, pr.r, r));
        if (hitR) {
          if (pr.bounces > 0) {
            pr.bounces -= 1;
            if (circleHitsRect(nx, pr.y, pr.r, hitR)) { pr.vx = -pr.vx; nx = pr.x; }
            if (circleHitsRect(pr.x, ny, pr.r, hitR)) { pr.vy = -pr.vy; ny = pr.y; }
            g.effects.push({ x: nx, y: ny, color: pr.color, r: 12, exp: now + 0.25 });
          } else {
            if (pr.bomb) explodeBomb(pr, now);
            else g.effects.push({ x: nx, y: ny, color: pr.color, r: 12, exp: now + 0.25 });
            continue;
          }
        }
      }
      pr.x = nx; pr.y = ny;

      let hit = false;
      const en = pr.owner === "p1" ? g.p2 : g.p1;
      const atk = pr.owner === "p1" ? g.p1 : g.p2;
      if (en.alive && !pr.hit.has(en.id) && Math.hypot(en.x - pr.x, en.y - pr.y) <= PR + pr.r) {
        if (pr.bomb) { explodeBomb(pr, now); hit = true; }
        else {
          let dmg = pr.dmg;
          if (pr.sBase != null) dmg = pr.sBase + (pr.sMax - pr.sBase) * Math.min(1, pr.traveled / pr.range);
          applyDamage(en, dmg, atk, pr.frost);
          pr.hit.add(en.id);
          if (!pr.pierce) hit = true;
        }
      }
      if (!hit) {
        for (const tr of g.turrets) {
          if (tr.owner !== pr.owner && Math.hypot(tr.x - pr.x, tr.y - pr.y) <= 18 + pr.r) {
            if (pr.bomb) explodeBomb(pr, now);
            else tr.hp -= pr.dmg;
            hit = true; break;
          }
        }
      }
      if (!hit) aliveP.push(pr);
    }
    g.projectiles = aliveP;
    g.effects = g.effects.filter((e) => e.exp > now);
  }

  function updateHud() {
    if (!g) return;
    document.getElementById("lb-p1-score").textContent = `[P1] ${g.p1.name}: ${g.p1.kills}`;
    document.getElementById("lb-p2-score").textContent = `[P2] ${g.p2.name}: ${g.p2.kills}`;
    document.getElementById("lb-goal").textContent = `Cél: ${g.targetKills} kiütés`;
  }

  // ---------- 3D PERSPECTIVE & SPLIT-SCREEN RENDERER ----------
  function setupCam(viewP, width, height) {
    vpW = width; vpH = height;
    vpFOV = width < 900 ? 480 : 620;
    vpCY = height * 0.67;
    const yaw = viewP.yaw, pitch = 0.42, dist = 310;
    const sinY = Math.sin(yaw), cosY = Math.cos(yaw);
    const sinP = Math.sin(pitch), cosP = Math.cos(pitch);
    Rx = cosY; Rz = -sinY;
    Fx = sinY * cosP; Fy = -sinP; Fz = cosY * cosP;
    Ux = sinY * sinP; Uy = cosP;  Uz = cosY * sinP;
    eyeX = viewP.x - Fx * dist;
    eyeY = 30 - Fy * dist;
    eyeZ = viewP.y - Fz * dist;
    horizonY = vpCY - Math.tan(pitch) * vpFOV;
  }

  function toCam(wx, wy, wz) {
    const dx = wx - eyeX, dy = wy - eyeY, dz = wz - eyeZ;
    return { cx: dx * Rx + dz * Rz, cy: dx * Ux + dy * Uy + dz * Uz, cz: dx * Fx + dy * Fy + dz * Fz };
  }

  function projPoint(wx, wy, wz) {
    const dx = wx - eyeX, dy = wy - eyeY, dz = wz - eyeZ;
    const cz = dx * Fx + dy * Fy + dz * Fz;
    if (cz < NEAR) return null;
    const cx = dx * Rx + dz * Rz;
    const cy = dx * Ux + dy * Uy + dz * Uz;
    const inv = vpFOV / cz;
    return { x: vpW * 0.5 + cx * inv, y: vpCY - cy * inv, s: inv, z: cz };
  }

  function clipNearPoly(camPts) {
    const out = [];
    for (let i = 0; i < camPts.length; i++) {
      const a = camPts[i], b = camPts[(i + 1) % camPts.length];
      const ina = a.cz >= NEAR, inb = b.cz >= NEAR;
      if (ina && inb) out.push(b);
      else if (ina && !inb) {
        const t = (NEAR - a.cz) / (b.cz - a.cz);
        out.push({ cx: a.cx + (b.cx - a.cx) * t, cy: a.cy + (b.cy - a.cy) * t, cz: NEAR });
      } else if (!ina && inb) {
        const t = (NEAR - a.cz) / (b.cz - a.cz);
        out.push({ cx: a.cx + (b.cx - a.cx) * t, cy: a.cy + (b.cy - a.cy) * t, cz: NEAR });
        out.push(b);
      }
    }
    return out;
  }

  function drawWorldQuad(ctx, pts3, fill, stroke = null, lw = 1) {
    const cpts = pts3.map((q) => toCam(q[0], q[1], q[2]));
    const poly = cpts.every((q) => q.cz >= NEAR) ? cpts : clipNearPoly(cpts);
    if (poly.length < 3) return;
    ctx.beginPath();
    for (let i = 0; i < poly.length; i++) {
      const inv = vpFOV / poly[i].cz;
      const sx = vpW * 0.5 + poly[i].cx * inv;
      const sy = vpCY - poly[i].cy * inv;
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }

  function draw3DBox(ctx, x0, y0, z0, x1, y1, z1, topCol, sideXCol, sideZCol, stroke = null) {
    if (eyeX < x0) drawWorldQuad(ctx, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], sideXCol, stroke);
    else if (eyeX > x1) drawWorldQuad(ctx, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], sideXCol, stroke);
    if (eyeZ < z0) drawWorldQuad(ctx, [[x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]], sideZCol, stroke);
    else if (eyeZ > z1) drawWorldQuad(ctx, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], sideZCol, stroke);
    if (eyeY >= y1) drawWorldQuad(ctx, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], topCol, stroke);
  }

  function draw3DRotBox(ctx, cx, cy, cz, hw, hh, hd, yaw, topCol, sideXCol, sideZCol) {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const pt = (lx, ly, lz) => [cx + lx * c + lz * s, cy + ly, cz - lx * s + lz * c];
    const verts = [
      pt(-hw, -hh, -hd), pt(hw, -hh, -hd), pt(hw, -hh, hd), pt(-hw, -hh, hd),
      pt(-hw,  hh, -hd), pt(hw,  hh, -hd), pt(hw,  hh, hd), pt(-hw,  hh, hd),
    ];
    const faces = [
      { idx: [4, 5, 6, 7], col: topCol },
      { idx: [0, 1, 5, 4], col: sideZCol },
      { idx: [2, 3, 7, 6], col: sideZCol },
      { idx: [1, 2, 6, 5], col: sideXCol },
      { idx: [3, 0, 4, 7], col: sideXCol },
    ];
    const scored = faces.map((fc) => {
      const pts = fc.idx.map((i) => verts[i]);
      let mz = 0;
      for (const p of pts) mz += (p[0] - eyeX) * Fx + (p[1] - eyeY) * Fy + (p[2] - eyeZ) * Fz;
      return { pts, col: fc.col, mz };
    }).sort((a, b) => b.mz - a.mz);
    for (let i = 0; i < scored.length; i++) drawWorldQuad(ctx, scored[i].pts, scored[i].col, "rgba(255,255,255,0.12)");
  }

  function draw3DPyramid(ctx, cx, y0, cz, r, h, c1, c2) {
    const apex = [cx, y0 + h, cz];
    const corners = [[cx - r, y0, cz - r], [cx + r, y0, cz - r], [cx + r, y0, cz + r], [cx - r, y0, cz + r]];
    const faces = [];
    for (let i = 0; i < 4; i++) {
      const a = corners[i], b = corners[(i + 1) % 4];
      const mz = ((a[0] + b[0] + apex[0]) / 3 - eyeX) * Fx + ((y0 * 2 + y0 + h) / 3 - eyeY) * Fy + ((a[2] + b[2] + apex[2]) / 3 - eyeZ) * Fz;
      faces.push({ pts: [a, b, apex], col: i % 2 === 0 ? c1 : c2, mz });
    }
    faces.sort((a, b) => b.mz - a.mz);
    for (let i = 0; i < faces.length; i++) drawWorldQuad(ctx, faces[i].pts, faces[i].col);
  }

  function drawSkyAndGround(ctx, viewP, now) {
    const hY = Math.max(45, Math.min(vpH * 0.42, horizonY));
    const skyG = ctx.createLinearGradient(0, 0, 0, hY + 25);
    skyG.addColorStop(0, "#050d1c");
    skyG.addColorStop(0.58, "#0e2342");
    skyG.addColorStop(1, "#1b3a58");
    ctx.fillStyle = skyG;
    ctx.fillRect(0, 0, vpW, hY + 26);

    const grG = ctx.createLinearGradient(0, hY, 0, vpH);
    grG.addColorStop(0, "#122b42");
    grG.addColorStop(0.3, "#0d241c");
    grG.addColorStop(1, "#091913");
    ctx.fillStyle = grG;
    ctx.fillRect(0, hY, vpW, vpH - hY);

    const yawFrac = (viewP.yaw / (Math.PI * 2)) % 1;
    ctx.fillStyle = "#ffffff";
    for (const s of g.stars) {
      if (s.y > hY - 10) continue;
      const sx = ((s.u - yawFrac + 2) % 1) * vpW;
      ctx.globalAlpha = 0.4 + 0.5 * Math.sin(now * 2.2 + s.tw);
      ctx.fillRect(sx, s.y, s.r, s.r);
    }
    ctx.globalAlpha = 1;

    // Aurora
    ctx.save();
    ctx.beginPath();
    const aurY = hY * 0.48;
    ctx.moveTo(0, aurY);
    for (let x = 0; x <= vpW; x += 40) {
      const wv = Math.sin(x * 0.01 + viewP.yaw * 2 + now * 0.8) * 14;
      ctx.lineTo(x, aurY + wv);
    }
    ctx.lineTo(vpW, 0); ctx.lineTo(0, 0); ctx.closePath();
    const ag = ctx.createLinearGradient(0, 0, 0, aurY + 28);
    ag.addColorStop(0, "rgba(16,185,129,0)");
    ag.addColorStop(1, "rgba(56,189,248,0.22)");
    ctx.fillStyle = ag; ctx.fill();
    ctx.restore();

    // Distant 3D snowy mountains
    for (const m of g.mountains) {
      const rel = ((m.ang - viewP.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      if (Math.abs(rel) > 1.35) continue;
      const sx = vpW * 0.5 + Math.tan(rel) * vpFOV * 0.82;
      const my = hY + 6;
      ctx.fillStyle = "#162d47";
      ctx.beginPath(); ctx.moveTo(sx - m.w, my); ctx.lineTo(sx, my - m.h); ctx.lineTo(sx + m.w, my); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath(); ctx.moveTo(sx - m.w * 0.33, my - m.h * 0.67); ctx.lineTo(sx, my - m.h); ctx.lineTo(sx + m.w * 0.33, my - m.h * 0.67); ctx.lineTo(sx, my - m.h * 0.56); ctx.closePath(); ctx.fill();
    }

    // 3D tiled arena floor (150x115 grid patches)
    const STEP_X = 150, STEP_Z = 115;
    for (let z = 0; z < H; z += STEP_Z) {
      for (let x = 0; x < W; x += STEP_X) {
        const cm = toCam(x + STEP_X * 0.5, 0, z + STEP_Z * 0.5);
        if (cm.cz < -150 || cm.cz > 1650) continue;
        let fl = "#0e2920";
        if (x + STEP_X <= 315) fl = "#0c2b3d";
        else if (x >= 1480) fl = "#33161b";
        drawWorldQuad(ctx, [[x, 0, z], [x + STEP_X, 0, z], [x + STEP_X, 0, z + STEP_Z], [x, 0, z + STEP_Z]], fl, "rgba(255,255,255,0.06)", 1);
      }
    }

    // Speed pads on ground
    g.pads.forEach((pad) => {
      const pp = projPoint(pad.x, 1, pad.y);
      if (!pp) return;
      const r = pad.r * pp.s;
      ctx.save(); ctx.translate(pp.x, pp.y); ctx.scale(1, 0.45);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(74,222,128,0.28)"; ctx.fill();
      ctx.strokeStyle = "#4ade80"; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
      ctx.font = `${Math.max(12, Math.round(18 * pp.s * 0.7))}px system-ui`;
      ctx.fillStyle = "#fde047"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("GYORS", pp.x, pp.y - 6 * pp.s);
    });

    // Aim laser sight on ground for viewP
    if (viewP.alive) {
      const ax = viewP.x + Math.cos(viewP.aim) * 165;
      const az = viewP.y + Math.sin(viewP.aim) * 165;
      const p0 = projPoint(viewP.x, 4, viewP.y), p1 = projPoint(ax, 4, az);
      if (p0 && p1) {
        ctx.save();
        ctx.strokeStyle = viewP.id === "p1" ? "rgba(56,189,248,0.55)" : "rgba(248,113,113,0.55)";
        ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        ctx.restore();
      }
    }
  }

  function draw3DAvatar(ctx, p, viewP, now) {
    if (!p.alive) return;
    if (p.cloakUntil > now && p.id !== viewP.id) return; // cloaked enemy is hidden!
    const sp = BRAWLERS[p.brawler];
    const yawHeading = Math.atan2(Math.cos(p.aim), Math.sin(p.aim)); // convert XY aim -> XZ heading
    const swing = p.moving ? Math.sin(p.walkPhase) * 9 : 0;
    const sinA = Math.sin(yawHeading), cosA = Math.cos(yawHeading);
    const rxA = cosA, rzA = -sinA;

    const sh = projPoint(p.x, 1, p.y);
    if (sh) {
      ctx.fillStyle = "rgba(0,0,0,0.36)";
      ctx.beginPath(); ctx.ellipse(sh.x, sh.y, 17 * sh.s, 8 * sh.s, 0, 0, Math.PI * 2); ctx.fill();
    }

    ctx.save();
    if (p.cloakUntil > now || p.invulnUntil > now) ctx.globalAlpha = 0.55;

    const coatTop = p.stunUntil > now ? "#93c5fd" : (p.id === "p1" ? "#38bdf8" : "#ef4444");
    const coatSX  = p.id === "p1" ? "#0369a1" : "#991b1b";
    const coatSZ  = p.id === "p1" ? "#0284c7" : "#dc2626";
    const pants   = p.id === "p1" ? "#1e3a8a" : "#7f1d1d";

    draw3DRotBox(ctx, p.x - rxA * 6 + sinA * swing, 8, p.y - rzA * 6 + cosA * swing, 4.5, 8, 5, yawHeading, pants, "#0f172a", "#1e293b");
    draw3DRotBox(ctx, p.x + rxA * 6 - sinA * swing, 8, p.y + rzA * 6 - cosA * swing, 4.5, 8, 5, yawHeading, pants, "#0f172a", "#1e293b");
    draw3DRotBox(ctx, p.x, 26, p.y, 11, 10, 7, yawHeading, coatTop, coatSX, coatSZ);
    draw3DRotBox(ctx, p.x, 37, p.y, 9.5, 2.2, 7.5, yawHeading, sp.accent, "#ca8a04", "#eab308");
    draw3DRotBox(ctx, p.x, 46, p.y, 8.5, 8, 8.5, yawHeading, "#fed7aa", "#d97706", "#f59e0b");
    draw3DRotBox(ctx, p.x, 55, p.y, 9.2, 2.5, 9.2, yawHeading, "#f8fafc", "#cbd5e1", "#e2e8f0");
    draw3DPyramid(ctx, p.x, 57, p.y, 9, 13, coatSZ, coatSX);

    // 3D Weapon barrel pointing in p.aim
    draw3DRotBox(ctx, p.x + sinA * 20, 26, p.y + cosA * 20, 4, 4, 12, yawHeading, sp.accent, "#1e293b", "#334155");
    ctx.restore();

    // Overhead HP & Nameplate
    const topP = projPoint(p.x, 82, p.y);
    if (topP) {
      const bw = Math.max(44, Math.min(82, 68 * topP.s * 0.7));
      const bx = topP.x - bw * 0.5, by = topP.y;
      ctx.fillStyle = "rgba(15,23,42,0.85)";
      ctx.fillRect(bx - 1, by - 1, bw + 2, 9);
      ctx.fillStyle = p.id === "p1" ? "#38bdf8" : "#ef4444";
      ctx.fillRect(bx, by, bw * Math.max(0, p.hp / p.maxHp), 7);
      if (p.shield > 0) {
        ctx.fillStyle = "#fde047";
        ctx.fillRect(bx, by - 4, bw * Math.min(1, p.shield / 600), 3);
      }
      ctx.font = "800 11px system-ui"; ctx.textAlign = "center";
      ctx.fillStyle = p.stunUntil > now ? "#7dd3fc" : "#ffffff";
      ctx.fillText(`${p.name}${p.powerCubes ? ` [+${p.powerCubes}]` : ""}`, topP.x, by - 8);
    }

    // Prompt if standing near unopened gate / crate for this viewport's player
    if (p.id === viewP.id && !g.paused && !g.winner) {
      const near = findNearby(p);
      if (near && topP) {
        ctx.fillStyle = "rgba(9, 26, 20, 0.9)";
        ctx.fillRect(topP.x - 68, topP.y + 14, 136, 22);
        ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2;
        ctx.strokeRect(topP.x - 68, topP.y + 14, 136, 22);
        ctx.fillStyle = "#fde047"; ctx.font = "800 11px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(p.id === "p1" ? "[E] Feladat!" : "[Enter/K] Feladat!", topP.x, topP.y + 25);
      }
    }
  }

  function renderViewport3D(ctx, viewP, vx, vw, vh, now) {
    ctx.save();
    ctx.beginPath(); ctx.rect(vx, 0, vw, vh); ctx.clip();
    ctx.translate(vx, 0);

    setupCam(viewP, vw, vh);
    drawSkyAndGround(ctx, viewP, now);

    const items = [];
    // Subdivided walls
    g.renderWalls.forEach((w) => {
      const cm = toCam(w.x + w.w * 0.5, 25, w.y + w.h * 0.5);
      if (cm.cz < -120 || cm.cz > 1650) return;
      items.push({ depth: cm.cz, type: "wall", w, cz: cm.cz });
    });

    // Gates
    g.gates.forEach((gt) => {
      const cm = toCam(gt.x + gt.w * 0.5, 30, gt.y + gt.h * 0.5);
      if (cm.cz < -120 || cm.cz > 1650) return;
      items.push({ depth: cm.cz, type: "gate", gt });
    });

    // Trees
    g.trees.forEach((tr) => {
      const cx = tr.x + tr.w * 0.5, cz = tr.y + tr.h * 0.5;
      const cm = toCam(cx, 40, cz);
      if (cm.cz > -100 && cm.cz < 1650) items.push({ depth: cm.cz, type: "tree", cx, cz, s: Math.min(tr.w, tr.h) / 95 });
    });

    // Powerup Nodes (Gift Crates)
    g.nodes.forEach((nd) => {
      if (nd.opened) return;
      const cm = toCam(nd.x, 22, nd.y);
      if (cm.cz > -40 && cm.cz < 1650) items.push({ depth: cm.cz, type: "node", nd });
    });

    // Turrets
    g.turrets.forEach((tr) => {
      const cm = toCam(tr.x, 22, tr.y);
      if (cm.cz > -40 && cm.cz < 1650) items.push({ depth: cm.cz, type: "turret", tr });
    });

    // Players
    [g.p1, g.p2].forEach((pl) => {
      if (!pl.alive) return;
      const cm = toCam(pl.x, 24, pl.y);
      if (cm.cz > -40) items.push({ depth: cm.cz, type: "player", pl });
    });

    // Projectiles
    g.projectiles.forEach((pr) => {
      const cm = toCam(pr.x, 26, pr.y);
      if (cm.cz > NEAR && cm.cz < 1650) items.push({ depth: cm.cz, type: "proj", pr });
    });

    // Effects
    g.effects.forEach((ef) => {
      const cm = toCam(ef.x, 22, ef.y);
      if (cm.cz > NEAR && cm.cz < 1650) items.push({ depth: cm.cz, type: "fx", ef });
    });

    items.sort((a, b) => b.depth - a.depth);

    for (const it of items) {
      if (it.type === "wall") {
        const w = it.w;
        // Fade wall slightly if it sits directly between eye and player so avatar stays visible
        const blocksSelf = it.depth < 275 && Math.abs(toCam(w.x + w.w * 0.5, 25, w.y + w.h * 0.5).cx) < 120;
        if (blocksSelf) { ctx.save(); ctx.globalAlpha = 0.28; }
        draw3DBox(ctx, w.x, 0, w.y, w.x + w.w, 54, w.y + w.h, "#e2e8f0", "#334155", "#475569", "rgba(255,255,255,0.12)");
        if (blocksSelf) ctx.restore();
      } else if (it.type === "gate") {
        const gt = it.gt;
        if (gt.open) {
          drawWorldQuad(ctx, [[gt.x, 2, gt.y], [gt.x + gt.w, 2, gt.y], [gt.x + gt.w, 2, gt.y + gt.h], [gt.x, 2, gt.y + gt.h]], "rgba(74,222,128,0.35)");
        } else {
          draw3DBox(ctx, gt.x, 0, gt.y, gt.x + gt.w, 66, gt.y + gt.h, "#fca5a5", "rgba(220,38,38,0.75)", "rgba(239,68,68,0.85)", "#fecaca");
          const gp = projPoint(gt.x + gt.w * 0.5, 76, gt.y + gt.h * 0.5);
          if (gp) {
            ctx.font = `800 ${Math.max(10, Math.round(13 * gp.s * 0.7))}px system-ui`;
            ctx.fillStyle = "#fde047";
            ctx.textAlign = "center"; ctx.fillText("ZÁRVA", gp.x, gp.y);
          }
        }
      } else if (it.type === "tree") {
        const s = it.s;
        draw3DBox(ctx, it.cx - 8 * s, 0, it.cz - 8 * s, it.cx + 8 * s, 28 * s, it.cz + 8 * s, "#78350f", "#451a03", "#5c2506");
        draw3DPyramid(ctx, it.cx, 24 * s, it.cz, 34 * s, 40 * s, "#166534", "#14532d");
        draw3DPyramid(ctx, it.cx, 50 * s, it.cz, 25 * s, 32 * s, "#16a34a", "#15803d");
        draw3DPyramid(ctx, it.cx, 72 * s, it.cz, 16 * s, 24 * s, "#f8fafc", "#cbd5e1");
      } else if (it.type === "node") {
        const nd = it.nd, ready = nd.cdUntil <= now;
        const bob = ready ? Math.sin(now * 3.5) * 4 : 0;
        draw3DBox(ctx, nd.x - 19, 0, nd.y - 19, nd.x + 19, 36, nd.y + 19, ready ? "#fbbf24" : "#64748b", ready ? "#991b1b" : "#334155", ready ? "#dc2626" : "#475569", "#fef08a");
        const np = projPoint(nd.x, 52 + bob, nd.y);
        if (np) {
          ctx.font = `${Math.max(13, Math.round(20 * np.s * 0.75))}px system-ui`;
          ctx.textAlign = "center"; ctx.fillStyle = "#fff";
          ctx.fillText(ready ? nd.icon : `${Math.ceil(nd.cdUntil - now)}s`, np.x, np.y);
          ctx.font = "800 11px system-ui"; ctx.fillStyle = ready ? "#fef08a" : "#94a3b8";
          ctx.fillText(nd.title, np.x, np.y - 16);
        }
      } else if (it.type === "turret") {
        const tr = it.tr;
        draw3DBox(ctx, tr.x - 16, 0, tr.y - 16, tr.x + 16, 40, tr.y + 16, "#4ade80", tr.owner === "p1" ? "#0369a1" : "#991b1b", tr.owner === "p1" ? "#0284c7" : "#dc2626");
        draw3DPyramid(ctx, tr.x, 40, tr.y, 20, 26, "#16a34a", "#15803d");
      } else if (it.type === "player") {
        draw3DAvatar(ctx, it.pl, viewP, now);
      } else if (it.type === "proj") {
        const pr = it.pr;
        const pp = projPoint(pr.x, 26, pr.y);
        const sp2 = projPoint(pr.x, 2, pr.y);
        if (sp2) {
          ctx.fillStyle = "rgba(0,0,0,0.3)";
          ctx.beginPath(); ctx.arc(sp2.x, sp2.y, Math.max(2, pr.r * sp2.s * 0.65), 0, Math.PI * 2); ctx.fill();
        }
        if (pp) {
          const rad = Math.max(3, pr.r * pp.s);
          ctx.beginPath(); ctx.arc(pp.x, pp.y, rad, 0, Math.PI * 2);
          ctx.fillStyle = pr.color; ctx.fill();
          ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
          if (pr.bomb) {
            ctx.font = `800 ${Math.max(9, Math.round(rad * 1.0))}px system-ui`;
            ctx.fillStyle = "#0f172a";
            ctx.textAlign = "center"; ctx.textBaseline = "middle";
            ctx.fillText("B", pp.x, pp.y);
          }
        }
      } else if (it.type === "fx") {
        const ef = it.ef;
        const ep = projPoint(ef.x, 22, ef.y);
        if (ep) {
          ctx.beginPath(); ctx.arc(ep.x, ep.y, Math.max(6, ef.r * ep.s), 0, Math.PI * 2);
          ctx.strokeStyle = ef.color; ctx.lineWidth = 3; ctx.stroke();
        }
      }
    }

    // Per-player Viewport HUD Card (left for P1, right for P2 in split-screen)
    const isP1 = viewP.id === "p1";
    const hx = (!isP1 && !g.vsBot) ? vw - 295 : 10;
    ctx.fillStyle = "rgba(9, 26, 20, 0.84)";
    ctx.fillRect(hx, 10, 285, 50);
    ctx.strokeStyle = isP1 ? "#38bdf8" : "#ef4444"; ctx.lineWidth = 2;
    ctx.strokeRect(hx, 10, 285, 50);
    ctx.font = "800 13px system-ui"; ctx.fillStyle = isP1 ? "#7dd3fc" : "#fca5a5";
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillText(`${isP1 ? "[P1]" : "[P2]"} ${viewP.name} (${BRAWLERS[viewP.brawler].name})`, hx + 8, 15);
    ctx.font = "700 12px system-ui"; ctx.fillStyle = "#f8fafc";
    const ammoStr = `Lőszer: ${Math.floor(viewP.ammo)}/3`;
    const ultiStr = viewP.ulti >= 100 ? "Ulti KÉSZ (" + (isP1 ? "Q" : "L") + ")" : `Ulti: ${Math.floor(viewP.ulti)}%`;
    ctx.fillText(`HP: ${Math.ceil(viewP.hp)}/${viewP.maxHp}  |  ${ammoStr}  |  ${ultiStr}`, hx + 8, 36);

    if (!viewP.alive) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.fillRect(vw * 0.5 - 140, vh * 0.45 - 24, 280, 48);
      ctx.fillStyle = "#fca5a5"; ctx.font = "900 18px system-ui";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(`Újraéledés: ${Math.max(0, viewP.respawnAt - now).toFixed(1)}s`, vw * 0.5, vh * 0.45);
    }

    ctx.restore();
  }

  function drawMinimap(ctx, x, y, w, h) {
    ctx.fillStyle = "rgba(9, 26, 20, 0.88)"; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = "#475569";
    g.walls.forEach((wl) => ctx.fillRect(x + (wl.x / W) * w, y + (wl.y / H) * h, Math.max(1.5, (wl.w / W) * w), Math.max(1.5, (wl.h / H) * h)));
    g.gates.forEach((gt) => {
      if (gt.open) return;
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(x + (gt.x / W) * w, y + (gt.y / H) * h, Math.max(2, (gt.w / W) * w), Math.max(2, (gt.h / H) * h));
    });
    if (g.p1.alive) {
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath(); ctx.arc(x + (g.p1.x / W) * w, y + (g.p1.y / H) * h, 4, 0, Math.PI * 2); ctx.fill();
    }
    if (g.p2.alive) {
      ctx.fillStyle = "#ef4444";
      ctx.beginPath(); ctx.arc(x + (g.p2.x / W) * w, y + (g.p2.y / H) * h, 4, 0, Math.PI * 2); ctx.fill();
    }
  }

  function draw() {
    const canvas = document.getElementById("brawl-canvas");
    const ctx = canvas.getContext("2d");
    const now = performance.now() / 1000;

    if (g.vsBot) {
      renderViewport3D(ctx, g.p1, 0, CW, CH, now);
      drawMinimap(ctx, CW - 144, 10, 134, 86);
    } else {
      const half = CW / 2;
      renderViewport3D(ctx, g.p1, 0, half, CH, now);
      renderViewport3D(ctx, g.p2, half, half, CH, now);

      // Festive Split-Screen Center Divider
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(half - 2, 0, 4, CH);
      drawMinimap(ctx, half - 66, 10, 132, 84);
    }

    // Screen snow overlay
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    g.flakes.forEach((f) => { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill(); });

    if (g.events.length) {
      ctx.fillStyle = "rgba(9, 26, 20, 0.85)";
      ctx.fillRect(CW / 2 - 280, CH - 38, 560, 28);
      ctx.fillStyle = "#fde047";
      ctx.font = "800 13px 'Trebuchet MS', system-ui";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(g.events[g.events.length - 1], CW / 2, CH - 24);
    }

    if (g.paused) {
      ctx.fillStyle = "rgba(5, 16, 12, 0.45)";
      ctx.fillRect(0, 0, CW, CH);
    }
  }

  function loop(nowMs) {
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
    lastMs = nowMs;
    if (!g) return;
    step(dt);
    draw();
  }

  return { start, stop, BRAWLERS, MAPS };
})();
