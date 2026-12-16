// True 3D Conveyor & Production Chain Factory Builder (Clear Manual vs Automation Modes)
window.FactoryGame = (() => {
  const VW = 1100;
  const VH = 640;
  const COLS = 24;
  const ROWS = 18;
  const TILE = 60;
  const WORLD_W = COLS * TILE;
  const WORLD_H = ROWS * TILE;
  const FOV = 700;
  const NEAR = 24;
  const HORIZON_FRAC = 0.64;

  // Direction vectors: 0=North(-Z), 1=East(+X), 2=South(+Z), 3=West(-X)
  const DIRS = [
    { name: "Észak (Fel)",    dx: 0,  dz: -1, yaw: Math.PI },
    { name: "Kelet (Jobbra)", dx: 1,  dz: 0,  yaw: Math.PI * 0.5 },
    { name: "Dél (Le)",       dx: 0,  dz: 1,  yaw: 0 },
    { name: "Nyugat (Balra)", dx: -1, dz: 0,  yaw: -Math.PI * 0.5 },
  ];

  const ORES = {
    iron:     { name: "Vasérc",       col: "#94a3b8", accent: "#f97316", dark: "#475569", minTier: 1 },
    coal:     { name: "Szén",         col: "#475569", accent: "#94a3b8", dark: "#0f172a", minTier: 1 },
    copper:   { name: "Rézérc",       col: "#ea580c", accent: "#fdba74", dark: "#9a3412", minTier: 1 },
    quartz:   { name: "Kvarc",        col: "#67e8f9", accent: "#e0f2fe", dark: "#0284c7", minTier: 3 },
    titanium: { name: "Titánérc",     col: "#a855f7", accent: "#e9d5ff", dark: "#6b21a8", minTier: 4 },
    uranium:  { name: "Kvantum Urán", col: "#4ade80", accent: "#bbf7d0", dark: "#15803d", minTier: 5 },
  };

  const ITEMS = {
    iron_ore:     { name: "Vasérc",          val: 6,    col: "#94a3b8" },
    coal:         { name: "Szén",            val: 5,    col: "#334155" },
    copper_ore:   { name: "Rézérc",          val: 8,    col: "#fb923c" },
    quartz:       { name: "Kvarc",           val: 16,   col: "#67e8f9" },
    titanium_ore: { name: "Titánérc",        val: 30,   col: "#c084fc" },
    uranium_ore:  { name: "Uránérc",         val: 55,   col: "#4ade80" },
    iron_bar:     { name: "Vasrúd",          val: 18,   col: "#e2e8f0" },
    copper_bar:   { name: "Réztekercs",      val: 24,   col: "#f97316" },
    titanium_bar: { name: "Titánötvözet",    val: 95,   col: "#a855f7" },
    uranium_bar:  { name: "Dúsított Urán",   val: 190,  col: "#22c55e" },
    circuit:      { name: "Áramkör",         val: 75,   col: "#10b981" },
    processor:    { name: "Processzor",      val: 185,  col: "#38bdf8" },
    heatshield:   { name: "Hőpajzs",         val: 420,  col: "#f59e0b" },
    warp_core:    { name: "Kvantum Hajtómű", val: 1150, col: "#f43f5e" },
  };

  const SMELT_RECIPES = {
    iron_ore: "iron_bar",
    copper_ore: "copper_bar",
    titanium_ore: "titanium_bar",
    uranium_ore: "uranium_bar",
  };

  const ASSEMBLER_RECIPES = [
    { a: "iron_bar",    b: "copper_bar",   out: "circuit" },
    { a: "circuit",     b: "quartz",       out: "processor" },
    { a: "processor",   b: "titanium_bar", out: "heatshield" },
    { a: "heatshield",  b: "uranium_bar",  out: "warp_core" },
  ];

  // Clear separation: Manual action vs Automation machines
  const AUTO_MACHINES = [
    { id: "drill",     name: "Bányász Fúró",        cost: 45,  tier: 1, desc: "Ércmezőre tedd! Magától termel kifelé." },
    { id: "belt",      name: "Futószalag",          cost: 10,  tier: 1, desc: "Elviszi az anyagot a nyíl irányába." },
    { id: "smelter",   name: "Kohó",                cost: 85,  tier: 1, desc: "Nyers ércből rudat/tekercset olvaszt." },
    { id: "assembler", name: "Összeszerelő (2 db)", cost: 220, tier: 2, desc: "2 alapanyagból készít új terméket." },
    { id: "splitter",  name: "Elosztó (T-Út)",      cost: 70,  tier: 2, desc: "Szétosztja az anyagokat 3 irányba." },
    { id: "overpass",  name: "Alagút-Híd (2 mező)", cost: 110, tier: 3, desc: "Átugorja a keresztező szalagot." },
    { id: "power",     name: "Erőmű Torony (3x3)",  cost: 260, tier: 2, desc: "+120% sebesség a közeli gépeknek." },
    { id: "delete",    name: "Gép Bontása",         cost: 0,   tier: 1, desc: "Eltávolítja a gépet (100% pénz vissza)." },
  ];

  const PROJECTS = [
    { tier: 1, name: "1. Alap Finomítás",       req: { iron_bar: 15 },                       reward: 240,   unlock: "Feloldja: Összeszerelő, Elosztó, Erőmű!" },
    { tier: 2, name: "2. Elektronikai Korszak",  req: { circuit: 20, copper_bar: 25 },        reward: 650,   unlock: "Feloldja: Kvarc Ércek & Alagút-Híd!" },
    { tier: 3, name: "3. Kvarc Számítástechnika",req: { processor: 28 },                      reward: 1600,  unlock: "Feloldja: Titán Lelőhelyek!" },
    { tier: 4, name: "4. Hőpajzs Program",       req: { heatshield: 32, circuit: 50 },        reward: 3800,  unlock: "Feloldja: Kvantum Urán Lelőhelyek!" },
    { tier: 5, name: "5. Rakétahajtómű Teszt",   req: { warp_core: 25, processor: 60 },       reward: 8500,  unlock: "Rakéta 2. fázis épül!" },
    { tier: 6, name: "6. Orbitális Gyár",        req: { warp_core: 65, heatshield: 80 },      reward: 18000, unlock: "Rakéta 3. fázis épül!" },
    { tier: 7, name: "7. Csillagközi Indítás",   req: { warp_core: 140, uranium_bar: 120 },   reward: 45000, unlock: "Végső Rakéta Kilövés!" },
  ];

  const GLOBAL_UPGRADES = [
    { key: "handPow",  name: "Kézi Csákány Erő",   base: 90,  max: 8, desc: "+1 nyers érc kattintásonként (Saját bányászat)" },
    { key: "beltSpd",  name: "Szalag Sebesség",    base: 140, max: 8, desc: "+28% szállítási sebesség (Automatizálás)" },
    { key: "drillSpd", name: "Fúró Teljesítmény",  base: 180, max: 8, desc: "+30% fúrási ütem (Automatizálás)" },
    { key: "craftSpd", name: "Kohó/Gép Gyorsítás", base: 220, max: 8, desc: "+32% feldolgozás (Automatizálás)" },
    { key: "valMult",  name: "Export Árrés",       base: 260, max: 8, desc: "+25% kredit minden eladásnál" },
  ];

  let g = null;
  let rafId = null;
  let lastMs = 0;
  let keys = new Set();
  let app = null;
  let dragState = null;

  let eyeX = 0, eyeY = 0, eyeZ = 0;
  let Rx = 1, Rz = 0;
  let Ux = 0, Uy = 1, Uz = 0;
  let Fx = 0, Fy = 0, Fz = 1;
  let horizonY = 160;

  function isHub(c, r) {
    return c >= 11 && c <= 13 && r >= 8 && r <= 10;
  }

  function makeOreMap() {
    const ores = Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
    const paintPatch = (cx, cz, rad, kind) => {
      const r0 = Math.max(0, Math.floor(cz - rad)), r1 = Math.min(ROWS - 1, Math.ceil(cz + rad));
      const c0 = Math.max(0, Math.floor(cx - rad)), c1 = Math.min(COLS - 1, Math.ceil(cx + rad));
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          if (isHub(c, r)) continue;
          if (Math.hypot(c - cx, r - cz) <= rad + 0.35) ores[r][c] = kind;
        }
      }
    };
    paintPatch(7, 8, 1.5, "iron");
    paintPatch(16, 6, 1.5, "iron");
    paintPatch(8, 13, 1.5, "copper");
    paintPatch(17, 12, 1.5, "copper");
    paintPatch(12, 5, 1.4, "coal");
    paintPatch(4, 4, 1.4, "quartz");
    paintPatch(20, 14, 1.4, "quartz");
    paintPatch(3, 14, 1.4, "titanium");
    paintPatch(20, 3, 1.4, "titanium");
    paintPatch(12, 15, 1.4, "uranium");
    paintPatch(2, 9, 1.2, "iron");
    return ores;
  }

  function makeBackdrop() {
    const stars = Array.from({ length: 85 }, () => ({
      u: Math.random(), y: Math.random() * 145, r: 0.8 + Math.random() * 1.7, tw: Math.random() * 6.28,
    }));
    const skyline = Array.from({ length: 28 }, (_, i) => ({
      ang: (i / 28) * Math.PI * 2,
      w: 50 + (i % 4) * 28,
      h: 38 + ((i * 37) % 85),
      silo: i % 3 === 0,
    }));
    return { stars, skyline };
  }

  function start(_opts, appHooks) {
    stop();
    app = appHooks;
    const ores = makeOreMap();
    const cells = Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
    const backdrop = makeBackdrop();
    const cv = document.getElementById("fac-canvas");

    g = {
      money: 220,
      techTier: 1,
      projectIdx: 0,
      delivered: {},
      manualInv: { iron_ore: 0, copper_ore: 0, coal: 0, quartz: 0, titanium_ore: 0, uranium_ore: 0 },
      levels: { handPow: 1, beltSpd: 1, drillSpd: 1, craftSpd: 1, valMult: 1 },
      workMode: "manual", // "manual" (Saját bányászat) OR "auto" (Automatizálás / Gépépítés)
      selectedMachine: "drill",
      placeDir: 1,
      hoverCell: null,
      ores,
      cells,
      stars: backdrop.stars,
      skyline: backdrop.skyline,
      cam: { x: 12.5 * TILE, z: 9.5 * TILE, yaw: 0.45, pitch: 0.52, dist: 760 },
      brownoutUntil: 0,
      wrongStreak: 0,
      particles: [],
      popups: [],
      lastTaskId: null,
      paused: false,
      won: false,
      tickHud: 0,
      sideDirty: false,
    };

    keys.clear();
    dragState = null;
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onWindowBlur);

    cv.onmousedown = onMouseDown;
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    cv.onwheel = onWheel;
    cv.oncontextmenu = (e) => e.preventDefault();

    document.getElementById("fac-win-box").classList.add("hidden");
    document.getElementById("fac-bonus-btn").onclick = solveForResearchGrant;

    updateCamera();
    renderSide();
    updateHud();
    lastMs = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function onWindowBlur() { keys.clear(); dragState = null; }

  function stop() {
    cancelAnimationFrame(rafId);
    rafId = null;
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onWindowBlur);
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);
    const cv = document.getElementById("fac-canvas");
    if (cv) {
      cv.onmousedown = null;
      cv.onwheel = null;
      cv.oncontextmenu = null;
    }
    keys.clear();
    dragState = null;
    g = null;
  }

  function screenToTile(clientX, clientY) {
    const cv = document.getElementById("fac-canvas");
    if (!cv || !g) return null;
    const rect = cv.getBoundingClientRect();
    const sx = ((clientX - rect.left) / Math.max(1, rect.width)) * VW;
    const sy = ((clientY - rect.top) / Math.max(1, rect.height)) * VH;
    const cx = (sx - VW * 0.5) / FOV;
    const cy = (VH * HORIZON_FRAC - sy) / FOV;
    const dx = cx * Rx + cy * Ux + Fx;
    const dy = cy * Uy + Fy;
    const dz = cx * Rz + cy * Uz + Fz;
    if (dy >= -0.02) return null;
    const t = -eyeY / dy;
    if (t <= 0 || t > 5000) return null;
    const wx = eyeX + dx * t;
    const wz = eyeZ + dz * t;
    const c = Math.floor(wx / TILE);
    const r = Math.floor(wz / TILE);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return null;
    return { c, r };
  }

  function onMouseDown(e) {
    if (!g || app.isModalOpen()) return;
    if (e.button === 2) {
      dragState = { x: e.clientX, y: e.clientY, yaw: g.cam.yaw, pitch: g.cam.pitch, isRight: true };
      return;
    }
    dragState = { x: e.clientX, y: e.clientY, yaw: g.cam.yaw, pitch: g.cam.pitch, moved: false };
  }

  function onMouseMove(e) {
    if (!g) return;
    if (dragState) {
      const dist = Math.hypot(e.clientX - dragState.x, e.clientY - dragState.y);
      if (dist > 6 || dragState.isRight) {
        dragState.moved = true;
        g.cam.yaw = dragState.yaw + (e.clientX - dragState.x) * 0.007;
        g.cam.pitch = Math.max(0.24, Math.min(0.86, dragState.pitch + (e.clientY - dragState.y) * 0.005));
      }
    }
    g.hoverCell = screenToTile(e.clientX, e.clientY);
  }

  function onMouseUp(e) {
    if (dragState && !dragState.moved && !dragState.isRight && g && !app.isModalOpen()) {
      const cell = screenToTile(e.clientX, e.clientY);
      if (cell) handleTileClick(cell.c, cell.r);
    }
    dragState = null;
  }

  function onWheel(e) {
    if (!g) return;
    e.preventDefault();
    g.cam.dist = Math.max(360, Math.min(1300, g.cam.dist + Math.sign(e.deltaY) * 45));
  }

  function onKeyDown(e) {
    if (!g || g.paused || app.isModalOpen()) return;
    const k = e.key.toLowerCase();
    keys.add(k);
    if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
    if (k === "r") {
      g.placeDir = (g.placeDir + 1) % 4;
      app.showToast(`Építési irány: ${DIRS[g.placeDir].name}`, "good", 1200);
      renderSide();
    }
    if (k === "m") {
      g.workMode = g.workMode === "manual" ? "auto" : "manual";
      renderSide();
    }
    if (k >= "1" && k <= "8") {
      const mach = AUTO_MACHINES[Number(k) - 1];
      if (mach && mach.tier <= g.techTier) {
        g.workMode = "auto";
        g.selectedMachine = mach.id;
        renderSide();
      }
    }
  }
  function onKeyUp(e) { keys.delete(e.key.toLowerCase()); }

  function addPopup(c, r, txt, col = "#fde047") {
    if (!g) return;
    g.popups.push({ x: (c + 0.5) * TILE, y: 46, z: (r + 0.5) * TILE, txt, col, exp: performance.now() / 1000 + 1.3 });
  }

  function spawnSpark(wx, wz, col) {
    if (!g || g.particles.length > 90) return;
    const now = performance.now() / 1000;
    g.particles.push({
      x: wx + (Math.random() - 0.5) * 16,
      y: 26 + Math.random() * 14,
      z: wz + (Math.random() - 0.5) * 16,
      vx: (Math.random() - 0.5) * 24,
      vy: 34 + Math.random() * 24,
      vz: (Math.random() - 0.5) * 24,
      col,
      exp: now + 0.85,
    });
  }

  function handleTileClick(c, r) {
    if (!g) return;
    if (isHub(c, r)) {
      app.showToast("Központi Export Dokk: az ide futó Futószalagok automatikusan leadják az árut!", "good", 2400);
      return;
    }
    const existing = g.cells[r][c];
    const ore = g.ores[r][c];

    // MODE 1: MANUAL MINING (completely separate from automation building!)
    if (g.workMode === "manual") {
      if (!ore) {
        app.showToast("Kézi bányászat módban kattints egy színes ércmezőre (vagy válts Automatizálás módra)!", "bad", 2300);
        return;
      }
      const oreSpec = ORES[ore];
      if (oreSpec.minTier > g.techTier) {
        app.showToast(`${oreSpec.name} csak a(z) ${oreSpec.minTier}. Projektfázistól bányászható!`, "bad", 2400);
        return;
      }
      const itemKey = ore === "quartz" ? "quartz" : `${ore}_ore`;
      const amt = g.levels.handPow;
      g.manualInv[itemKey] = (g.manualInv[itemKey] || 0) + amt;
      app.playSfx("good");
      spawnSpark((c + 0.5) * TILE, (r + 0.5) * TILE, oreSpec.accent);
      addPopup(c, r, `+${amt} ${ITEMS[itemKey].name}`, "#4ade80");
      renderSide();
      return;
    }

    // MODE 2: AUTOMATION / FACTORY BUILDING
    const tid = g.selectedMachine;
    if (tid === "delete") {
      if (!existing) return;
      const spec = AUTO_MACHINES.find((t) => t.id === existing.type);
      const ref = spec ? spec.cost : 0;
      g.money += ref;
      g.cells[r][c] = null;
      app.playSfx("good");
      addPopup(c, r, `+${ref} Cr`, "#4ade80");
      renderSide();
      updateHud();
      return;
    }

    const tool = AUTO_MACHINES.find((t) => t.id === tid);
    if (!tool || tool.tier > g.techTier) {
      app.showToast("Még zárolva! Teljesítsd az aktuális Projektfázist.", "bad", 2200);
      return;
    }
    if (existing) {
      existing.dir = (existing.dir + 1) % 4;
      addPopup(c, r, `Elforgatva: ${DIRS[existing.dir].name}`, "#fde047");
      return;
    }
    if (tid === "drill") {
      if (!ore) { app.showToast("Fúrót csak színes ércmezőre tudsz letenni!", "bad", 2200); return; }
      if (ORES[ore].minTier > g.techTier) {
        app.showToast(`${ORES[ore].name} a(z) ${ORES[ore].minTier}. Projektfázisnál nyílik!`, "bad", 2400);
        return;
      }
    }
    if (g.money < tool.cost) {
      app.showToast(`Nincs elég kredit! Kell: ${tool.cost} Cr (bányássz kézzel vagy adj el ércet!)`, "bad", 2400);
      return;
    }

    g.money -= tool.cost;
    g.cells[r][c] = {
      type: tid,
      dir: g.placeDir,
      oreKind: ore,
      item: null,
      prog: 0,
      work: 0,
      slotA: null,
      slotB: null,
      splitIdx: 0,
      outBuf: null,
    };
    app.playSfx("good");
    addPopup(c, r, tool.name, "#38bdf8");
    updateHud();
    renderSide();
  }

  async function requireTask(label, onPass) {
    if (!g || g.paused) return;
    g.paused = true;
    keys.clear();
    const task = await app.drawTask("mixed", g.lastTaskId);
    const warn = g.wrongStreak > 0 ? ` · ${g.wrongStreak}x hiba!` : "";
    app.openTaskModal(
      task,
      label + warn,
      async (sub) => {
        const res = await app.checkTask(task.id, sub);
        g.lastTaskId = task.id;
        app.closeTaskModal(true);
        g.paused = false;
        lastMs = performance.now();
        if (res.correct) {
          g.wrongStreak = 0;
          app.playSfx("good");
          onPass();
          renderSide();
          updateHud();
        } else {
          g.wrongStreak += 1;
          app.playSfx("bad");
          const ws = g.wrongStreak;
          const pct = ws === 1 ? 0.10 : ws === 2 ? 0.20 : 0.35;
          const loss = Math.round(g.money * pct);
          g.money = Math.max(0, g.money - loss);
          const stormSec = ws === 1 ? 4 : ws === 2 ? 7 : 10;
          g.brownoutUntil = performance.now() / 1000 + stormSec;
          app.showToast(`${ws}. hiba: -${loss} Cr és ${stormSec} mp áramszünet! (${res.explanation})`, "bad", 4500);
          renderSide();
          updateHud();
        }
      },
      () => {
        app.closeTaskModal(true);
        g.paused = false;
        lastMs = performance.now();
      }
    );
  }

  function solveForResearchGrant() {
    const bonus = Math.max(120, Math.round(120 * Math.pow(1.65, g.projectIdx)));
    requireTask(`Gyári Kutatási Támogatás (+${bonus} Cr)`, () => {
      g.money += bonus;
      app.showToast(`+${bonus} Cr támogatás jóváírva!`, "good", 2600);
    });
  }

  function buyGlobalUpgrade(key) {
    const upg = GLOBAL_UPGRADES.find((u) => u.key === key);
    if (!upg) return;
    const lv = g.levels[key];
    if (lv >= upg.max) return;
    const cost = Math.round(upg.base * Math.pow(1.9, lv - 1));
    if (g.money < cost) { app.showToast(`Kell ${cost} Cr!`, "bad", 2000); return; }
    requireTask(`${upg.name} fejlesztése Lv.${lv + 1}-re (${cost} Cr)`, () => {
      if (g.money < cost) return;
      g.money -= cost;
      g.levels[key] += 1;
      app.showToast(`${upg.name} Lv.${g.levels[key]} kész!`, "good", 2600);
    });
  }

  function advanceProjectTier() {
    const proj = PROJECTS[g.projectIdx];
    if (!proj) return;
    for (const [k, need] of Object.entries(proj.req)) {
      if ((g.delivered[k] || 0) < need) {
        app.showToast("Még nem szállítottad le az összes alkatrészt!", "bad", 2400);
        return;
      }
    }
    requireTask(`${proj.name} lezárása és új technológia feloldása`, () => {
      g.money += proj.reward;
      g.projectIdx += 1;
      g.techTier = Math.max(g.techTier, g.projectIdx + 1);
      app.showToast(`${proj.unlock} (+${proj.reward} Cr)`, "good", 4000);
      if (g.projectIdx >= PROJECTS.length && !g.won) {
        g.won = true;
        app.playSfx("win");
        document.getElementById("fac-win-box").classList.remove("hidden");
      }
    });
  }

  function manualProcess(rawKey, outKey) {
    if ((g.manualInv[rawKey] || 0) < 1) return;
    g.manualInv[rawKey] -= 1;
    deliverItem(outKey);
    app.playSfx("good");
    renderSide();
    updateHud();
  }

  function manualSellAll() {
    let earned = 0;
    const valBoost = 1 + (g.levels.valMult - 1) * 0.25;
    for (const [k, cnt] of Object.entries(g.manualInv)) {
      if (cnt > 0 && ITEMS[k]) {
        earned += Math.round(cnt * ITEMS[k].val * valBoost);
        g.manualInv[k] = 0;
      }
    }
    if (earned <= 0) return;
    g.money += earned;
    app.playSfx("good");
    app.showToast(`Kézi érc eladva: +${earned} Cr!`, "good", 2000);
    renderSide();
    updateHud();
  }

  function deliverItem(itemKey) {
    const spec = ITEMS[itemKey];
    if (!spec) return;
    const valBoost = 1 + (g.levels.valMult - 1) * 0.25;
    const earn = Math.round(spec.val * valBoost);
    g.money += earn;
    g.delivered[itemKey] = (g.delivered[itemKey] || 0) + 1;
    const proj = PROJECTS[g.projectIdx];
    if (proj && proj.req[itemKey] && g.delivered[itemKey] <= proj.req[itemKey]) {
      g.sideDirty = true;
    }
  }

  function powerBonusAt(c, r) {
    for (let rr = Math.max(0, r - 2); rr <= Math.min(ROWS - 1, r + 2); rr++) {
      for (let cc = Math.max(0, c - 2); cc <= Math.min(COLS - 1, c + 2); cc++) {
        if (g.cells[rr][cc] && g.cells[rr][cc].type === "power") return 2.2;
      }
    }
    return 1.0;
  }

  function pushItemInto(tc, tr, itemKey) {
    if (tc < 0 || tc >= COLS || tr < 0 || tr >= ROWS) return false;
    if (isHub(tc, tr)) {
      deliverItem(itemKey);
      return true;
    }
    const target = g.cells[tr][tc];
    if (!target) return false;

    if (target.type === "belt" || target.type === "splitter" || target.type === "overpass") {
      if (!target.item) {
        target.item = itemKey;
        target.prog = 0;
        return true;
      }
      return false;
    }
    if (target.type === "smelter") {
      if (!target.slotA && SMELT_RECIPES[itemKey]) {
        target.slotA = itemKey;
        return true;
      }
      return false;
    }
    if (target.type === "assembler") {
      if (!target.slotA && ASSEMBLER_RECIPES.some((rc) => rc.a === itemKey || rc.b === itemKey)) {
        target.slotA = itemKey;
        return true;
      }
      if (target.slotA && !target.slotB && ASSEMBLER_RECIPES.some((rc) => (rc.a === target.slotA && rc.b === itemKey) || (rc.b === target.slotA && rc.a === itemKey))) {
        target.slotB = itemKey;
        return true;
      }
      return false;
    }
    return false;
  }

  function step(dt) {
    if (g.paused || app.isModalOpen()) return;
    const now = performance.now() / 1000;

    const panSpd = 460 * dt;
    const inR = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
    const inF = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0);
    if (inR || inF) {
      const sY = Math.sin(g.cam.yaw), cY = Math.cos(g.cam.yaw);
      g.cam.x = Math.max(80, Math.min(WORLD_W - 80, g.cam.x + (inF * sY + inR * cY) * panSpd));
      g.cam.z = Math.max(80, Math.min(WORLD_H - 80, g.cam.z + (inF * cY - inR * sY) * panSpd));
    }

    const brownoutMult = g.brownoutUntil > now ? 0.35 : 1.0;
    const beltRate = (1.15 + (g.levels.beltSpd - 1) * 0.32) * brownoutMult;
    const drillRate = (0.70 + (g.levels.drillSpd - 1) * 0.24) * brownoutMult;
    const craftRate = (0.65 + (g.levels.craftSpd - 1) * 0.25) * brownoutMult;

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const m = g.cells[r][c];
        if (!m) continue;
        const pwr = powerBonusAt(c, r);
        const dv = DIRS[m.dir];

        if (m.type === "drill" && m.oreKind) {
          m.work += drillRate * pwr * dt;
          if (Math.random() < dt * 0.9) spawnSpark((c + 0.5) * TILE, (r + 0.5) * TILE, "#fde047");
          if (m.work >= 1.0) {
            const outKey = m.oreKind === "quartz" ? "quartz" : `${m.oreKind}_ore`;
            if (pushItemInto(c + dv.dx, r + dv.dz, outKey)) m.work -= 1.0;
            else m.work = 1.0;
          }
        } else if (m.type === "smelter") {
          if (m.slotA && !m.outBuf) {
            m.work += craftRate * pwr * dt;
            if (Math.random() < dt * 1.4) spawnSpark((c + 0.5) * TILE, (r + 0.5) * TILE, "rgba(251, 146, 60, 0.85)");
            if (m.work >= 1.0) {
              m.outBuf = SMELT_RECIPES[m.slotA] || null;
              m.slotA = null;
              m.work = 0;
            }
          }
          if (m.outBuf && pushItemInto(c + dv.dx, r + dv.dz, m.outBuf)) m.outBuf = null;
        } else if (m.type === "assembler") {
          if (m.slotA && m.slotB && !m.outBuf) {
            const rec = ASSEMBLER_RECIPES.find((rc) => (rc.a === m.slotA && rc.b === m.slotB) || (rc.b === m.slotA && rc.a === m.slotB));
            if (rec) {
              m.work += craftRate * 0.85 * pwr * dt;
              if (Math.random() < dt * 1.2) spawnSpark((c + 0.5) * TILE, (r + 0.5) * TILE, "#38bdf8");
              if (m.work >= 1.0) {
                m.outBuf = rec.out;
                m.slotA = null; m.slotB = null; m.work = 0;
              }
            }
          }
          if (m.outBuf && pushItemInto(c + dv.dx, r + dv.dz, m.outBuf)) m.outBuf = null;
        } else if (m.type === "belt" && m.item) {
          m.prog = Math.min(1.0, m.prog + beltRate * dt);
          if (m.prog >= 1.0) {
            if (pushItemInto(c + dv.dx, r + dv.dz, m.item)) { m.item = null; m.prog = 0; }
          }
        } else if (m.type === "overpass" && m.item) {
          m.prog = Math.min(1.0, m.prog + beltRate * dt);
          if (m.prog >= 1.0) {
            if (pushItemInto(c + dv.dx * 2, r + dv.dz * 2, m.item)) { m.item = null; m.prog = 0; }
          }
        } else if (m.type === "splitter" && m.item) {
          m.prog = Math.min(1.0, m.prog + beltRate * 1.2 * dt);
          if (m.prog >= 1.0) {
            const tryDirs = [m.dir, (m.dir + 1) % 4, (m.dir + 3) % 4];
            for (let k = 0; k < 3; k++) {
              const d = DIRS[tryDirs[(m.splitIdx + k) % 3]];
              if (pushItemInto(c + d.dx, r + d.dz, m.item)) {
                m.item = null; m.prog = 0; m.splitIdx = (m.splitIdx + k + 1) % 3;
                break;
              }
            }
          }
        }
      }
    }

    g.particles.forEach((pt) => { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.z += pt.vz * dt; });
    g.particles = g.particles.filter((pt) => pt.exp > now);
    g.popups = g.popups.filter((pp) => pp.exp > now);
    g.tickHud += dt;
    if (g.tickHud >= 0.25) {
      g.tickHud = 0;
      updateHud();
      if (g.sideDirty) {
        g.sideDirty = false;
        renderSide();
      }
    }
  }

  function getLiveCoach() {
    if (!g) return { cls: "", title: "Súgó", text: "" };
    if (g.won) return { cls: "good", title: "Súgó — Győzelem!", text: "Elindult a Rakéta! Bővítsd tovább szabadon a gyárat." };
    const proj = PROJECTS[g.projectIdx];
    let drills = 0, belts = 0, smelters = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const m = g.cells[r][c];
        if (!m) continue;
        if (m.type === "drill") drills++;
        else if (m.type === "belt" || m.type === "splitter" || m.type === "overpass") belts++;
        else if (m.type === "smelter") smelters++;
      }
    }
    if (proj) {
      const missing = [];
      for (const [k, need] of Object.entries(proj.req)) {
        const left = need - (g.delivered[k] || 0);
        if (left > 0) missing.push(`${left} ${ITEMS[k].name}`);
      }
      if (missing.length === 0) {
        return { cls: "good", title: "Következő lépés — FÁZIS KÉSZ!", text: "Minden alkatrész megvan! Kattints lent a zöld [Fázis Leadása (Feladat)] gombra!" };
      }
    }
    const rawCount = Object.values(g.manualInv).reduce((a, b) => a + b, 0);
    if (drills === 0 && rawCount === 0) {
      return g.workMode === "manual"
        ? { cls: "", title: "Súgó — Kezdő lépés", text: "Kattints a színes Vasérc (szürke) vagy Rézérc (narancs) mezőkre bányászathoz, majd lent add el vagy kovácsolj rudat!" }
        : { cls: "", title: "Súgó — Automata indulás", text: "Kattints a Fúróval ([1]) egy színes ércmezőre, majd kösd össze Futószalaggal ([2]) a kék Export Dokk vagy egy Kohó felé!" };
    }
    if (rawCount > 0 && drills === 0) {
      return { cls: "warn", title: "Súgó — Van érced!", text: "Lent a [Kovácsol: Vasrúd] leadja a projektcélhoz, az [Eladás] pedig Kreditet ad a Fúrókra!" };
    }
    if (drills > 0 && belts === 0) {
      return { cls: "warn", title: "Súgó — Kösd össze!", text: "A Fúró elé tegyél Futószalagot ([2], forgatás [R]-rel), hogy elvigye az ércet egy Kohóba vagy a kék Export Dokkba!" };
    }
    if (drills > 0 && smelters === 0 && g.projectIdx === 0) {
      return { cls: "", title: "Súgó — Kohó kell a Vasrúdhoz", text: "Tégy egy Kohót ([3]) a szalag útjába: a nyers vasércből értékes Vasrudat olvaszt!" };
    }
    if (proj) {
      const rem = Object.entries(proj.req)
        .filter(([k, v]) => (g.delivered[k] || 0) < v)
        .map(([k, v]) => `${v - (g.delivered[k] || 0)} ${ITEMS[k].name}`)
        .join(", ");
      return { cls: "", title: `Súgó — Aktív cél (${proj.name})`, text: `Még kell az Export Dokkba: ${rem}. (Fejlesztéshez használj Kreditet + Feladatot!)` };
    }
    return { cls: "", title: "Súgó", text: "Építs új termelő láncokat!" };
  }

  function updateCoachDom() {
    const el = document.getElementById("fac-coach");
    if (!el || !g) return;
    const c = getLiveCoach();
    el.className = `live-coach ${c.cls}`;
    el.innerHTML = `<strong>${c.title}</strong><span>${c.text}</span>`;
  }

  function updateHud() {
    if (!g) return;
    document.getElementById("fac-money").textContent = `Kredit: ${Math.floor(g.money).toLocaleString("hu-HU")} Cr`;
    const proj = PROJECTS[g.projectIdx];
    if (proj) {
      const reqText = Object.entries(proj.req)
        .map(([k, v]) => `${ITEMS[k].name}: ${Math.min(v, g.delivered[k] || 0)}/${v}`)
        .join(" | ");
      document.getElementById("fac-proj").textContent = `${proj.name} -> ${reqText}`;
    } else {
      document.getElementById("fac-proj").textContent = "Minden Projektfázis Teljesítve! (Végtelen Gyár)";
    }
    document.getElementById("fac-dir").textContent = g.workMode === "manual"
      ? "Mód [M]: SAJÁT KÉZI BÁNYÁSZAT"
      : `Mód [M]: AUTOMATIZÁLÁS · ${DIRS[g.placeDir].name}`;
    updateCoachDom();
  }

  function renderSide() {
    if (!g) return;
    const side = document.getElementById("fac-side");
    side.innerHTML = "";

    // -1. LIVE CONTEXTUAL COACH
    const coachBox = document.createElement("div");
    coachBox.id = "fac-coach";
    side.appendChild(coachBox);
    updateCoachDom();

    // 0. CLEAR MODE SWITCHER: Manual Mining vs Automation Building!
    const modeBox = document.createElement("div");
    modeBox.className = "ty-sec";
    modeBox.style.borderColor = g.workMode === "manual" ? "#4ade80" : "#38bdf8";
    modeBox.innerHTML = `<h4>1. Válassz Munkamódot [M]</h4>`;
    const mRow = document.createElement("div");
    mRow.style = "display:flex; gap:6px; margin-bottom:6px;";
    const mBtn = document.createElement("button");
    mBtn.className = `btn sm ${g.workMode === "manual" ? "good" : ""}`; mBtn.style.flex = "1";
    mBtn.textContent = "Saját Kézi Bányászat";
    mBtn.onclick = () => { g.workMode = "manual"; updateHud(); renderSide(); };
    const aBtn = document.createElement("button");
    aBtn.className = `btn sm ${g.workMode === "auto" ? "primary" : ""}`; aBtn.style.flex = "1";
    aBtn.textContent = "Automatizálás (Gépek)";
    aBtn.onclick = () => { g.workMode = "auto"; updateHud(); renderSide(); };
    mRow.appendChild(mBtn); mRow.appendChild(aBtn);
    modeBox.appendChild(mRow);
    const modeHint = document.createElement("div");
    modeHint.style = "font-size:11.5px; color:#cbd5e1;";
    modeHint.textContent = g.workMode === "manual"
      ? "Aktív: Kattints a színes ércekre a térképen saját bányászathoz!"
      : `Aktív építés: ${AUTO_MACHINES.find((m) => m.id === g.selectedMachine).name} (${DIRS[g.placeDir].name})`;
    modeBox.appendChild(modeHint);
    side.appendChild(modeBox);

    // 1. DEDICATED MANUAL MINING & HAND-CRAFT SECTION
    const manBox = document.createElement("div");
    manBox.className = "ty-sec";
    manBox.style.display = g.workMode === "manual" ? "block" : "block";
    const mInv = g.manualInv;
    manBox.innerHTML = `<h4>Saját Bányászati Raktár</h4><div style="font-size:12px; color:#e2e8f0; margin-bottom:6px;">Vasérc: <b>${mInv.iron_ore}</b> | Rézérc: <b>${mInv.copper_ore}</b> | Szén: <b>${mInv.coal}</b> | Kvarc: <b>${mInv.quartz}</b></div>`;
    const r1 = document.createElement("div");
    r1.style = "display:flex; gap:5px; margin-bottom:5px;";
    const c1 = document.createElement("button");
    c1.className = "btn sm"; c1.style.flex = "1"; c1.textContent = "Kovácsol: 1 Vasrúd";
    c1.disabled = mInv.iron_ore < 1;
    c1.onclick = () => manualProcess("iron_ore", "iron_bar");
    const c2 = document.createElement("button");
    c2.className = "btn sm"; c2.style.flex = "1"; c2.textContent = "Készít: 1 Réztekercs";
    c2.disabled = mInv.copper_ore < 1;
    c2.onclick = () => manualProcess("copper_ore", "copper_bar");
    r1.appendChild(c1); r1.appendChild(c2);
    manBox.appendChild(r1);
    const sellBtn = document.createElement("button");
    sellBtn.className = "btn warn full sm";
    const hasAny = Object.values(mInv).some((v) => v > 0);
    sellBtn.textContent = "Összes Kézi Érc Eladása Kreditre";
    sellBtn.disabled = !hasAny;
    sellBtn.onclick = manualSellAll;
    manBox.appendChild(sellBtn);
    side.appendChild(manBox);

    // 2. AUTOMATION MACHINE PALETTE
    const palBox = document.createElement("div");
    palBox.className = "ty-sec";
    palBox.innerHTML = `<h4>Automatizálás — Gépek Építése [1-8]</h4>`;
    const dirBtn = document.createElement("button");
    dirBtn.className = "btn sm full"; dirBtn.style.marginBottom = "6px";
    dirBtn.textContent = `Irány forgatása [R]: ${DIRS[g.placeDir].name}`;
    dirBtn.onclick = () => { g.placeDir = (g.placeDir + 1) % 4; updateHud(); renderSide(); };
    palBox.appendChild(dirBtn);

    AUTO_MACHINES.forEach((t, idx) => {
      const locked = t.tier > g.techTier;
      const active = g.workMode === "auto" && g.selectedMachine === t.id;
      const b = document.createElement("button");
      b.className = `btn sm full shop-btn-col ${active ? "primary" : ""}`;
      b.style.marginBottom = "4px";
      b.disabled = locked;
      b.innerHTML = `<span class="shop-btn-top"><span>[${idx + 1}] ${t.name}</span><span>${locked ? `T${t.tier}` : (t.cost ? t.cost + " Cr" : "Ingyen")}</span></span><span class="shop-btn-desc">${t.desc}</span>`;
      b.onclick = () => { g.workMode = "auto"; g.selectedMachine = t.id; updateHud(); renderSide(); };
      palBox.appendChild(b);
    });
    side.appendChild(palBox);

    // 3. PROJECT MILESTONE CARD
    const proj = PROJECTS[g.projectIdx];
    if (proj) {
      const box = document.createElement("div");
      box.className = "ty-sec";
      box.style.borderColor = "#fde047";
      let ready = true;
      const lines = Object.entries(proj.req).map(([k, v]) => {
        const have = g.delivered[k] || 0;
        if (have < v) ready = false;
        return `<div style="display:flex; justify-content:space-between; font-size:12px;"><span>${ITEMS[k].name}</span><b>${Math.min(v, have)} / ${v}</b></div>`;
      }).join("");
      box.innerHTML = `<h4>Projektcél: ${proj.name} (+${proj.reward} Cr)</h4>${lines}<small style="color:#86efac;">${proj.unlock}</small>`;
      const btn = document.createElement("button");
      btn.className = `btn full sm ${ready ? "good" : ""}`;
      btn.style.marginTop = "6px";
      btn.textContent = ready ? "Fázis Leadása (Feladat)" : "Még nincs kész";
      btn.disabled = !ready;
      btn.onclick = advanceProjectTier;
      box.appendChild(btn);
      side.appendChild(box);
    }

    // 4. UPGRADES
    const upBox = document.createElement("div");
    upBox.className = "ty-sec";
    upBox.innerHTML = `<h4>Fejlesztések (Feladattal)</h4>`;
    GLOBAL_UPGRADES.forEach((u) => {
      const lv = g.levels[u.key];
      const cost = Math.round(u.base * Math.pow(1.9, lv - 1));
      const b = document.createElement("button");
      b.className = "btn sm full shop-btn-col"; b.style.marginBottom = "4px";
      b.disabled = lv >= u.max;
      b.innerHTML = `<span class="shop-btn-top"><span>${u.name} Lv.${lv}/${u.max}</span><span>${lv >= u.max ? "MAX" : cost + " Cr"}</span></span><span class="shop-btn-desc">${u.desc}</span>`;
      b.onclick = () => buyGlobalUpgrade(u.key);
      upBox.appendChild(b);
    });
    side.appendChild(upBox);

    const sugo = document.createElement("details");
    sugo.className = "ty-sec sugo-details";
    sugo.innerHTML = `<summary>Mi mire való? (Kattints ide)</summary><ul>` +
      `<li><b>Kék Export Dokk (középen):</b> Minden ide érkező Futószalag automatikusan eladja és beszámítja a terméket a Projektcélba.</li>` +
      `<li><b>Színes Ércek:</b> Vas (szürke), Réz (narancs), Szén (fekete), Kvarc (cián, T3+), Titán (lila, T4+), Urán (zöld, T5+).</li>` +
      `<li><b>Receptek az Összeszerelőben:</b> Vasrúd + Réztekercs = Áramkör | Áramkör + Kvarc = Processzor | Proc. + Titánötvözet = Hőpajzs | Hőpajzs + Urán = Hajtómű.</li>` +
      `<li><b>Tippek:</b> Bal-kattintás egy meglévő gépre elforgatja; <b>[R]</b> építés előtt forgat; <b>[M]</b> Kézi és Automata mód közt vált.</li>` +
      `</ul>`;
    side.appendChild(sugo);
  }

  // ---------- 3D RENDERER (PURE PERSPECTIVE — ZERO SCREEN-SPACE PATTERNS) ----------
  function updateCamera() {
    const yaw = g.cam.yaw, pitch = g.cam.pitch, dist = g.cam.dist;
    const sinY = Math.sin(yaw), cosY = Math.cos(yaw);
    const sinP = Math.sin(pitch), cosP = Math.cos(pitch);
    Rx = cosY; Rz = -sinY;
    Fx = sinY * cosP; Fy = -sinP; Fz = cosY * cosP;
    Ux = sinY * sinP; Uy = cosP; Uz = cosY * sinP;
    eyeX = g.cam.x - Fx * dist;
    eyeY = 20 - Fy * dist;
    eyeZ = g.cam.z - Fz * dist;
    horizonY = VH * HORIZON_FRAC - Math.tan(pitch) * FOV;
  }

  function toCam(wx, wy, wz) {
    const dx = wx - eyeX, dy = wy - eyeY, dz = wz - eyeZ;
    return { cx: dx * Rx + dz * Rz, cy: dx * Ux + dy * Uy + dz * Uz, cz: dx * Fx + dy * Fy + dz * Fz };
  }

  function projPoint(wx, wy, wz) {
    const c = toCam(wx, wy, wz);
    if (c.cz < NEAR) return null;
    const inv = FOV / c.cz;
    return { x: VW * 0.5 + c.cx * inv, y: VH * HORIZON_FRAC - c.cy * inv, s: inv, z: c.cz };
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

  function drawQuad3D(ctx, pts3, fillCol, strokeCol) {
    const camPts = pts3.map((q) => toCam(q[0], q[1], q[2]));
    if (camPts[0].cz < NEAR && camPts[1].cz < NEAR && camPts[2].cz < NEAR && camPts[3].cz < NEAR) return;
    const poly = (camPts[0].cz >= NEAR && camPts[1].cz >= NEAR && camPts[2].cz >= NEAR && camPts[3].cz >= NEAR) ? camPts : clipNearPoly(camPts);
    if (poly.length < 3) return;
    ctx.beginPath();
    for (let i = 0; i < poly.length; i++) {
      const inv = FOV / poly[i].cz;
      const sx = VW * 0.5 + poly[i].cx * inv, sy = VH * HORIZON_FRAC - poly[i].cy * inv;
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fillStyle = fillCol; ctx.fill();
    if (strokeCol) { ctx.strokeStyle = strokeCol; ctx.lineWidth = 1; ctx.stroke(); }
  }

  function drawShadowPad(ctx, wx, wz, hw, hl) {
    drawQuad3D(ctx, [
      [wx - hw, 0.35, wz - hl], [wx + hw, 0.35, wz - hl],
      [wx + hw, 0.35, wz + hl], [wx - hw, 0.35, wz + hl],
    ], "rgba(2, 6, 18, 0.36)", null);
  }

  function drawBox3D(ctx, cx, y0, cz, sx, sy, sz, yaw, topCol, sideXCol, sideZCol, outline = null) {
    const hx = sx * 0.5, hy = sy, hz = sz * 0.5;
    const cY = Math.cos(yaw), sY = Math.sin(yaw);
    const local = [
      [-hx, 0, -hz], [hx, 0, -hz], [hx, 0, hz], [-hx, 0, hz],
      [-hx, hy, -hz], [hx, hy, -hz], [hx, hy, hz], [-hx, hy, hz],
    ];
    const camV = local.map(([lx, ly, lz]) => toCam(cx + lx * cY + lz * sY, y0 + ly, cz - lx * sY + lz * cY));
    if (camV.reduce((s, v) => s + v.cz, 0) / 8 < -80) return;
    const faces = [
      { idx: [0, 1, 5, 4], col: sideZCol },
      { idx: [2, 3, 7, 6], col: sideZCol },
      { idx: [1, 2, 6, 5], col: sideXCol },
      { idx: [3, 0, 4, 7], col: sideXCol },
      { idx: [4, 5, 6, 7], col: topCol },
    ].map((f) => {
      const pts = f.idx.map((i) => camV[i]);
      const avgZ = (pts[0].cz + pts[1].cz + pts[2].cz + pts[3].cz) * 0.25;
      return { pts, col: f.col, avgZ };
    }).sort((a, b) => b.avgZ - a.avgZ);

    for (const f of faces) {
      if (f.pts[0].cz < NEAR && f.pts[1].cz < NEAR && f.pts[2].cz < NEAR && f.pts[3].cz < NEAR) continue;
      const poly = (f.pts[0].cz >= NEAR && f.pts[1].cz >= NEAR && f.pts[2].cz >= NEAR && f.pts[3].cz >= NEAR) ? f.pts : clipNearPoly(f.pts);
      if (poly.length < 3) continue;
      ctx.beginPath();
      for (let i = 0; i < poly.length; i++) {
        const inv = FOV / poly[i].cz;
        const px = VW * 0.5 + poly[i].cx * inv, py = VH * HORIZON_FRAC - poly[i].cy * inv;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = f.col; ctx.fill();
      if (outline) { ctx.strokeStyle = outline; ctx.lineWidth = 1; ctx.stroke(); }
    }
  }

  function draw() {
    const cv = document.getElementById("fac-canvas");
    if (!cv || !g) return;
    const ctx = cv.getContext("2d");
    const now = performance.now() / 1000;
    updateCamera();

    const showSky = horizonY > 20;
    const hClamped = Math.max(0, Math.min(VH - 40, horizonY));
    if (showSky) {
      const sky = ctx.createLinearGradient(0, 0, 0, hClamped);
      sky.addColorStop(0, "#030712");
      sky.addColorStop(0.55, "#0f172a");
      sky.addColorStop(1, "#1e293b");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, VW, hClamped + 2);

      g.stars.forEach((st) => {
        const a = 0.35 + 0.5 * Math.sin(now * 2.0 + st.tw);
        const sx = ((st.u * VW - g.cam.yaw * 175) % VW + VW) % VW;
        if (st.y < hClamped - 4) {
          ctx.fillStyle = `rgba(224, 242, 254, ${a.toFixed(2)})`;
          ctx.beginPath(); ctx.arc(sx, st.y, st.r, 0, Math.PI * 2); ctx.fill();
        }
      });

      g.skyline.forEach((b) => {
        let da = b.ang - g.cam.yaw;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        if (Math.abs(da) > 1.25) return;
        const sx = VW * 0.5 + Math.tan(da) * FOV;
        ctx.fillStyle = b.silo ? "#172554" : "#0f172a";
        ctx.fillRect(sx - b.w * 0.5, hClamped - b.h, b.w, b.h + 2);
      });
    }

    const gnd = ctx.createLinearGradient(0, hClamped, 0, VH);
    gnd.addColorStop(0, "#0b1120");
    gnd.addColorStop(1, "#111827");
    ctx.fillStyle = gnd;
    ctx.fillRect(0, hClamped, VW, VH - hClamped);

    // Clean solid shaded 3D floor tiles (zero flat wallpaper patterns when looking down!)
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const wx = c * TILE, wz = r * TILE;
        const ore = g.ores[r][c];
        const hub = isHub(c, r);
        const hovered = g.hoverCell && g.hoverCell.c === c && g.hoverCell.r === r;
        let fill = (c + r) % 2 === 0 ? "#182334" : "#141e2d";
        if (hub) fill = "#0a3652";
        else if (ore) fill = "#232e42";
        if (hovered) fill = g.workMode === "manual" ? "#15803d" : "#1e40af";

        drawQuad3D(ctx, [[wx, 0, wz], [wx + TILE, 0, wz], [wx + TILE, 0, wz + TILE], [wx, 0, wz + TILE]], fill, hovered ? "#fde047" : "rgba(148,163,184,0.13)");
        if (!hub && powerBonusAt(c, r) > 1.0 && !hovered) {
          drawQuad3D(ctx, [
            [wx + 4, 0.25, wz + 4], [wx + TILE - 4, 0.25, wz + 4],
            [wx + TILE - 4, 0.25, wz + TILE - 4], [wx + 4, 0.25, wz + TILE - 4],
          ], "rgba(168, 85, 247, 0.14)", "rgba(192, 132, 252, 0.35)");
        }
      }
    }

    const items = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const wx = (c + 0.5) * TILE, wz = (r + 0.5) * TILE;
        const cm = toCam(wx, 14, wz);
        if (cm.cz < 15 || cm.cz > 2400) continue;
        if (g.ores[r][c] && !g.cells[r][c]) items.push({ depth: cm.cz, type: "ore", c, r, wx, wz, ore: ORES[g.ores[r][c]] });
        if (g.cells[r][c]) items.push({ depth: cm.cz, type: "mach", c, r, wx, wz, m: g.cells[r][c] });
      }
    }
    items.push({ depth: toCam(12.5 * TILE, 40, 9.5 * TILE).cz, type: "hub", wx: 12.5 * TILE, wz: 9.5 * TILE });
    g.particles.forEach((pt) => {
      const cm = toCam(pt.x, pt.y, pt.z);
      if (cm.cz > NEAR && cm.cz < 2000) items.push({ depth: cm.cz, type: "part", pt });
    });

    items.sort((a, b) => b.depth - a.depth);
    const beltRollPhase = (now * (1.2 + g.levels.beltSpd * 0.3)) % 1.0;

    for (const it of items) {
      if (it.type === "ore") {
        const locked = it.ore.minTier > g.techTier;
        const col = locked ? "#475569" : it.ore.col;
        const acc = locked ? "#64748b" : it.ore.accent;
        const drk = locked ? "#1e293b" : it.ore.dark;
        drawShadowPad(ctx, it.wx, it.wz, 24, 24);
        drawBox3D(ctx, it.wx, 0, it.wz, 40, 5, 40, 0.1, drk, "#1e293b", "#0f172a");
        drawBox3D(ctx, it.wx - 9, 5, it.wz - 6, 14, 15, 14, 0.35, acc, col, drk);
        drawBox3D(ctx, it.wx + 10, 5, it.wz + 7, 13, 21, 13, -0.45, acc, col, drk);
        drawBox3D(ctx, it.wx - 4, 5, it.wz + 10, 11, 11, 11, 0.7, acc, drk, col);
      } else if (it.type === "hub") {
        const stg = g.projectIdx + 1;
        drawShadowPad(ctx, it.wx, it.wz, TILE * 1.5, TILE * 1.5);
        drawBox3D(ctx, it.wx, 0, it.wz, TILE * 2.85, 10, TILE * 2.85, 0, "#0284c7", "#0369a1", "#1e3a8a", "#bae6fd");
        drawBox3D(ctx, it.wx, 10, it.wz, TILE * 2.1, 6, TILE * 2.1, 0, "#1e293b", "#0f172a", "#334155", "#fde047");
        for (const [ox, oz] of [[-70, -70], [70, -70], [-70, 70], [70, 70]]) {
          drawBox3D(ctx, it.wx + ox, 10, it.wz + oz, 8, 28, 8, 0, "#fde047", "#475569", "#334155");
        }
        drawBox3D(ctx, it.wx - 36, 16, it.wz, 16, 44 + stg * 14, 16, 0, "#dc2626", "#991b1b", "#7f1d1d", "#fca5a5");
        const rH = 26 + stg * 14;
        drawBox3D(ctx, it.wx, 16, it.wz, 28, rH, 28, 0, "#f8fafc", "#cbd5e1", "#94a3b8", "#38bdf8");
        drawBox3D(ctx, it.wx, 16 + rH * 0.45, it.wz, 30, 8, 30, 0, "#0f172a", "#1e293b", "#0284c7");
        if (stg >= 3) {
          drawBox3D(ctx, it.wx, 16 + rH, it.wz, 18, 24, 18, 0, "#f43f5e", "#dc2626", "#991b1b");
          drawBox3D(ctx, it.wx, 40 + rH, it.wz, 8, 16, 8, 0, "#fde047", "#f59e0b", "#ca8a04");
        }
        if (stg >= 5) {
          drawBox3D(ctx, it.wx - 22, 16, it.wz, 14, 42, 14, 0, "#f97316", "#ea580c", "#9a3412", "#fed7aa");
          drawBox3D(ctx, it.wx + 22, 16, it.wz, 14, 42, 14, 0, "#f97316", "#ea580c", "#9a3412", "#fed7aa");
        }
        if (g.won) drawBox3D(ctx, it.wx, 62 + rH, it.wz, 26, 22, 26, now * 2.2, "#4ade80", "#fde047", "#38bdf8");
        const pr = projPoint(it.wx, 82 + rH, it.wz);
        if (pr) {
          ctx.fillStyle = "#fde047"; ctx.font = "900 13px system-ui"; ctx.textAlign = "center";
          ctx.fillText(`EXPORT & RAKÉTA (Fázis ${Math.min(7, stg)}/7)`, pr.x, pr.y);
        }
      } else if (it.type === "mach") {
        const m = it.m;
        const d = DIRS[m.dir];
        if (m.type === "belt" || m.type === "overpass") {
          const baseH = m.type === "overpass" ? 13 : 6;
          drawBox3D(ctx, it.wx, 0, it.wz, TILE - 6, baseH, TILE - 6, d.yaw, m.type === "overpass" ? "#4f46e5" : "#1e293b", "#0f172a", "#334155", "#64748b");
          for (let k = 0; k < 3; k++) {
            const p = ((k / 3) + beltRollPhase) % 1.0 - 0.5;
            const cx = it.wx + d.dx * p * (TILE - 18), cz = it.wz + d.dz * p * (TILE - 18);
            drawBox3D(ctx, cx, baseH, cz, 28, 2.2, 6, d.yaw, "#facc15", "#ca8a04", "#a16207");
          }
          if (m.item) {
            const off = (m.prog - 0.5) * TILE * 0.72;
            const ix = it.wx + d.dx * off, iz = it.wz + d.dz * off;
            drawShadowPad(ctx, ix, iz, 9, 9);
            drawBox3D(ctx, ix, baseH + 3, iz, 17, 15, 17, now * 1.4, ITEMS[m.item].col, "#f8fafc", "#1e293b", "#fff");
          }
        } else if (m.type === "splitter") {
          drawShadowPad(ctx, it.wx, it.wz, 26, 26);
          drawBox3D(ctx, it.wx, 0, it.wz, TILE - 6, 14, TILE - 6, d.yaw, "#0891b2", "#164e63", "#0e7490", "#67e8f9");
          drawBox3D(ctx, it.wx, 14, it.wz, 28, 8, 28, d.yaw, "#38bdf8", "#0284c7", "#0369a1");
          if (m.item) drawBox3D(ctx, it.wx, 22, it.wz, 15, 14, 15, now * 1.5, ITEMS[m.item].col, "#fff", "#0f172a");
        } else if (m.type === "drill") {
          drawShadowPad(ctx, it.wx, it.wz, 26, 26);
          drawBox3D(ctx, it.wx, 0, it.wz, TILE - 8, 8, TILE - 8, d.yaw, "#475569", "#334155", "#1e293b", "#facc15");
          drawBox3D(ctx, it.wx, 8, it.wz, 36, 20, 36, d.yaw, "#eab308", "#ca8a04", "#a16207");
          const bob = Math.sin(now * 6) * 3;
          drawBox3D(ctx, it.wx, 28 + bob, it.wz, 14, 22, 14, now * 5.0, "#38bdf8", "#e2e8f0", "#64748b");
          drawBox3D(ctx, it.wx + d.dx * 20, 8, it.wz + d.dz * 20, 12, 10, 14, d.yaw, "#38bdf8", "#0284c7", "#0369a1");
        } else if (m.type === "smelter") {
          drawShadowPad(ctx, it.wx, it.wz, 27, 27);
          drawBox3D(ctx, it.wx, 0, it.wz, TILE - 8, 26, TILE - 8, d.yaw, "#7c2d12", "#9a3412", "#431407", "#fb923c");
          const heatCol = m.slotA ? (Math.floor(now * 6) % 2 === 0 ? "#fde047" : "#f97316") : "#ea580c";
          drawBox3D(ctx, it.wx, 6, it.wz, 26, 14, 48, d.yaw, heatCol, heatCol, "#ef4444");
          drawBox3D(ctx, it.wx - 10, 26, it.wz - 10, 12, 24, 12, 0, "#334155", "#1e293b", "#0f172a", "#94a3b8");
          drawBox3D(ctx, it.wx + d.dx * 20, 10, it.wz + d.dz * 20, 14, 10, 14, d.yaw, "#fde047", "#ca8a04", "#a16207");
        } else if (m.type === "assembler") {
          drawShadowPad(ctx, it.wx, it.wz, 28, 28);
          drawBox3D(ctx, it.wx, 0, it.wz, TILE - 6, 20, TILE - 6, d.yaw, "#1e3a8a", "#172554", "#0f172a", "#38bdf8");
          drawBox3D(ctx, it.wx, 20, it.wz, 36, 12, 36, d.yaw, "#0284c7", "#0369a1", "#1e40af");
          const swing = Math.sin(now * 4) * 5;
          drawBox3D(ctx, it.wx - 12, 32, it.wz + swing, 8, 16, 8, d.yaw, "#fde047", "#facc15", "#ca8a04");
          drawBox3D(ctx, it.wx + 12, 32, it.wz - swing, 8, 16, 8, d.yaw, "#fde047", "#facc15", "#ca8a04");
          drawBox3D(ctx, it.wx + d.dx * 20, 12, it.wz + d.dz * 20, 14, 12, 14, d.yaw, "#4ade80", "#16a34a", "#14532d");
          if (m.slotA) drawBox3D(ctx, it.wx - 10, 36, it.wz, 11, 10, 11, 0, ITEMS[m.slotA].col, "#fff", "#1e293b");
          if (m.slotB) drawBox3D(ctx, it.wx + 10, 36, it.wz, 11, 10, 11, 0, ITEMS[m.slotB].col, "#fff", "#1e293b");
        } else if (m.type === "power") {
          drawShadowPad(ctx, it.wx, it.wz, 24, 24);
          drawBox3D(ctx, it.wx, 0, it.wz, TILE - 12, 18, TILE - 12, 0, "#4c1d95", "#3b0764", "#2e1065", "#c084fc");
          drawBox3D(ctx, it.wx, 18, it.wz, 22, 42, 22, now * 0.7, "#a855f7", "#7e22ce", "#6b21a8", "#e9d5ff");
          drawBox3D(ctx, it.wx, 52 + Math.sin(now * 3) * 3, it.wz, 36, 9, 12, now * 2.5, "#fde047", "#38bdf8", "#a855f7");
          drawBox3D(ctx, it.wx, 52 - Math.sin(now * 3) * 3, it.wz, 12, 9, 36, -now * 2.5, "#38bdf8", "#fde047", "#c084fc");
        }
      } else if (it.type === "part") {
        const pr = projPoint(it.pt.x, it.pt.y, it.pt.z);
        if (pr) {
          ctx.fillStyle = it.pt.col;
          ctx.fillRect(pr.x - 3, pr.y - 3, 6, 6);
        }
      }
    }

    if (g.hoverCell && !isHub(g.hoverCell.c, g.hoverCell.r)) {
      const hc = g.hoverCell;
      const hx = (hc.c + 0.5) * TILE, hz = (hc.r + 0.5) * TILE;
      if (g.workMode === "auto") {
        const d = DIRS[g.placeDir];
        drawBox3D(ctx, hx, 0, hz, TILE - 8, 14, TILE - 8, d.yaw, "rgba(56,189,248,0.35)", "rgba(56,189,248,0.2)", "rgba(56,189,248,0.2)", "#38bdf8");
        if (g.selectedMachine !== "delete" && g.selectedMachine !== "power") {
          drawBox3D(ctx, hx + d.dx * 24, 14, hz + d.dz * 24, 10, 8, 10, d.yaw, "#fde047", "#facc15", "#ca8a04");
        }
      } else if (g.ores[hc.r][hc.c]) {
        drawBox3D(ctx, hx, 0, hz, TILE - 8, 28, TILE - 8, 0, "rgba(74,222,128,0.32)", "rgba(74,222,128,0.18)", "rgba(74,222,128,0.18)", "#4ade80");
      }
    }

    g.popups.forEach((pp) => {
      const pr = projPoint(pp.x, pp.y + (1 - (pp.exp - now)) * 28, pp.z);
      if (pr) {
        ctx.fillStyle = pp.col; ctx.font = "900 14px system-ui"; ctx.textAlign = "center";
        ctx.fillText(pp.txt, pr.x, pr.y);
      }
    });

    ctx.fillStyle = "rgba(9, 15, 29, 0.86)"; ctx.fillRect(12, 12, 430, 28);
    ctx.strokeStyle = g.workMode === "manual" ? "#4ade80" : "#38bdf8";
    ctx.lineWidth = 1.5; ctx.strokeRect(12, 12, 430, 28);
    ctx.fillStyle = "#e0f2fe"; ctx.font = "700 12px system-ui"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    let badge = g.workMode === "manual"
      ? "SAJÁT BÁNYÁSZAT: Kattints egy színes ércmezőre!"
      : `AUTOMATIZÁLÁS (${AUTO_MACHINES.find((m) => m.id === g.selectedMachine).name}): Kattints a mezőre [R=Forgat]`;
    if (g.hoverCell) {
      const hc = g.hoverCell;
      const ore = g.ores[hc.r][hc.c];
      const mac = g.cells[hc.r][hc.c];
      if (mac) badge = `Gép: ${AUTO_MACHINES.find((t) => t.id === mac.type).name} (${DIRS[mac.dir].name})`;
      else if (ore) badge = `${ORES[ore].name} (${ORES[ore].minTier}. Fázistól) · ${g.workMode === "manual" ? "Kattints: +1 bányászat" : "Tegyél rá Fúrót!"}`;
    }
    ctx.fillText(badge, 20, 26);

    const coach = getLiveCoach();
    ctx.font = "700 11.5px system-ui";
    const cTxt = `Súgó: ${coach.text}`;
    const cW = Math.min(VW - 24, Math.max(360, ctx.measureText(cTxt).width + 20));
    ctx.fillStyle = "rgba(9, 15, 29, 0.84)"; ctx.fillRect(12, 46, cW, 24);
    ctx.strokeStyle = coach.cls === "good" ? "#4ade80" : coach.cls === "warn" ? "#fbbf24" : "#38bdf8";
    ctx.lineWidth = 1.2; ctx.strokeRect(12, 46, cW, 24);
    ctx.fillStyle = "#fde68a"; ctx.fillText(cTxt, 20, 58);
  }

  function loop(nowMs) {
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
    lastMs = nowMs;
    if (!g) return;
    step(dt);
    draw();
  }

  return { start, stop };
})();
