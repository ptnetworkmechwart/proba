// True 3D Survival City-Builder & Citizen Colony Strategy (Clear Manual vs Automation Modes)
window.ColonyGame = (() => {
  const VW = 1100;
  const VH = 640;
  const COLS = 20;
  const ROWS = 16;
  const TILE = 62;
  const WORLD_W = COLS * TILE;
  const WORLD_H = ROWS * TILE;
  const FOV = 700;
  const NEAR = 24;
  const HORIZON_FRAC = 0.64;

  const BUILDINGS = [
    { id: "house",      name: "Lakóház (+4 fő)",        wood: 30, stone: 5,  steel: 0,  tier: 1, maxW: 0, desc: "Növeli a maximális lakosságot (+4 fő)." },
    { id: "lumber",     name: "Favágó Műhely",          wood: 25, stone: 0,  steel: 0,  tier: 1, maxW: 4, desc: "Fát termel (zöld erdőn 2x gyorsabb!)." },
    { id: "coalmine",   name: "Szénbánya",              wood: 35, stone: 12, steel: 0,  tier: 1, maxW: 4, desc: "Automatikusan szenet termel a Generátornak." },
    { id: "quarry",     name: "Kő- és Vasbánya",        wood: 40, stone: 0,  steel: 0,  tier: 1, maxW: 4, desc: "Kő/Vas építőanyagot termel (sziklán 2x!)." },
    { id: "farm",       name: "Üvegház / Vadászház",    wood: 35, stone: 10, steel: 0,  tier: 1, maxW: 4, desc: "Élelmet termel a lakóknak." },
    { id: "steamhub",   name: "Hőtorony (Hő-Zóna)",     wood: 45, stone: 28, steel: 0,  tier: 2, maxW: 0, desc: "Meleg zónát ad a külső negyedeknek." },
    { id: "market",     name: "Kereskedő Piac",         wood: 55, stone: 35, steel: 0,  tier: 2, maxW: 3, desc: "Aranyat termel és javítja a Morált." },
    { id: "steelworks", name: "Acélkohó",               wood: 70, stone: 50, steel: 0,  tier: 3, maxW: 4, desc: "Szénből és Kőből Acélgerendát gyárt." },
    { id: "citadel",    name: "Citadella Torony (Cél)", wood: 140,stone: 110,steel: 35, tier: 4, maxW: 0, desc: "Építs 4-et a nagy Téli Metropoliszhoz!" },
    { id: "delete",     name: "Épület Bontása",         wood: 0,  stone: 0,  steel: 0,  tier: 1, maxW: 0, desc: "Lebontja az épületet." },
  ];

  const TECHS = [
    { tier: 2, name: "Gőzhálózat & Kereskedelem (T2)", gold: 160,  desc: "Feloldja: Hőtorony & Piac (+20% termelés)" },
    { tier: 3, name: "Ipari Acélkohászat (T3)",        gold: 420,  desc: "Feloldja: Acélkohó (+35% termelés)" },
    { tier: 4, name: "Citadella Mérnökség (T4)",       gold: 950,  desc: "Feloldja: Citadella Torony építése!" },
    { tier: 5, name: "Geotermikus Fűtés (T5)",         gold: 2100, desc: "-35% szénfogyasztás és +45% termelés!" },
    { tier: 6, name: "Aranykor Metropolisz (T6)",      gold: 4600, desc: "+80% minden termelés a hóviharban is!" },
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

  function isCore(c, r) {
    return c >= 9 && c <= 10 && r >= 7 && r <= 8;
  }

  function makeTerrain() {
    const terr = Array.from({ length: ROWS }, () => new Array(COLS).fill("snow"));
    const paint = (cx, cz, rad, kind) => {
      const r0 = Math.max(0, Math.floor(cz - rad)), r1 = Math.min(ROWS - 1, Math.ceil(cz + rad));
      const c0 = Math.max(0, Math.floor(cx - rad)), c1 = Math.min(COLS - 1, Math.ceil(cx + rad));
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          if (isCore(c, r)) continue;
          if (Math.hypot(c - cx, r - cz) <= rad + 0.35) terr[r][c] = kind;
        }
      }
    };
    paint(4, 3, 2, "forest");
    paint(15, 12, 2, "forest");
    paint(4, 12, 1.8, "forest");
    paint(15, 4, 2, "rock");
    paint(2, 8, 1.6, "rock");
    paint(17, 8, 1.6, "rock");
    return terr;
  }

  function makeBackdrop() {
    const stars = Array.from({ length: 75 }, () => ({
      u: Math.random(), y: Math.random() * 140, r: 0.9 + Math.random() * 1.8, tw: Math.random() * 6.28,
    }));
    const peaks = Array.from({ length: 24 }, (_, i) => ({
      ang: (i / 24) * Math.PI * 2, w: 135 + (i % 3) * 55, h: 68 + ((i * 31) % 64),
    }));
    return { stars, peaks };
  }

  function start(_opts, appHooks) {
    stop();
    app = appHooks;
    const terrain = makeTerrain();
    const cells = Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
    const settlers = Array.from({ length: 8 }, (_, i) => ({
      x: (8.5 + (i % 4)) * TILE,
      z: (6.5 + Math.floor(i / 4) * 2.5) * TILE,
      tx: 9.5 * TILE,
      tz: 7.5 * TILE,
      phase: Math.random() * 6.28,
      col: ["#38bdf8", "#fde047", "#f472b6", "#4ade80"][i % 4],
    }));
    const back = makeBackdrop();
    const cv = document.getElementById("col-canvas");

    g = {
      wood: 110,
      stone: 45,
      steel: 0,
      food: 70,
      coal: 90,
      gold: 180,
      pop: 8,
      maxPop: 10,
      morale: 85,
      tempC: -12,
      stormPhase: 0,
      stormTimer: 35,
      genLv: 1,
      techTier: 1,
      citadelsBuilt: 0,
      expCount: 0,
      workMode: "manual", // "manual" (Saját gyűjtés) OR "build" (Automatizált városépítés)
      selectedBuild: "house",
      selectedTile: null,
      hoverCell: null,
      terrain,
      cells,
      settlers,
      stars: back.stars,
      peaks: back.peaks,
      smoke: [],
      flakes: Array.from({ length: 75 }, () => ({ x: Math.random() * VW, y: Math.random() * VH, r: 1.5 + Math.random() * 2.4, s: 32 + Math.random() * 52 })),
      cam: { x: 10 * TILE, z: 8 * TILE, yaw: 0.44, pitch: 0.52, dist: 740 },
      wrongStreak: 0,
      chillUntil: 0,
      popups: [],
      lastTaskId: null,
      paused: false,
      won: false,
      tickProd: 0,
      tickSpawn: 0,
      tickHud: 0,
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

    document.getElementById("col-win-box").classList.add("hidden");
    document.getElementById("col-exp-btn").onclick = launchExpedition;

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
    const cv = document.getElementById("col-canvas");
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
    const cv = document.getElementById("col-canvas");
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
      const d = Math.hypot(e.clientX - dragState.x, e.clientY - dragState.y);
      if (d > 6 || dragState.isRight) {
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
    if (k === "m") {
      g.workMode = g.workMode === "manual" ? "build" : "manual";
      updateHud();
      renderSide();
    }
  }
  function onKeyUp(e) { keys.delete(e.key.toLowerCase()); }

  function addPopup(c, r, txt, col = "#fde047") {
    if (!g) return;
    g.popups.push({ x: (c + 0.5) * TILE, y: 45, z: (r + 0.5) * TILE, txt, col, exp: performance.now() / 1000 + 1.4 });
  }

  function spawnSmoke(wx, wy, wz, col) {
    if (!g || g.smoke.length > 75) return;
    const now = performance.now() / 1000;
    g.smoke.push({
      x: wx + (Math.random() - 0.5) * 10,
      y: wy,
      z: wz + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 12,
      vy: 26 + Math.random() * 18,
      vz: (Math.random() - 0.5) * 12,
      col,
      exp: now + 1.4,
    });
  }

  function assignedWorkersTotal() {
    if (!g) return 0;
    let total = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (g.cells[r][c]) total += g.cells[r][c].workers || 0;
      }
    }
    return total;
  }

  function isHeated(c, r) {
    const genRad = 2.8 + g.genLv * 0.75;
    if (Math.hypot(c - 9.5, r - 7.5) <= genRad) return true;
    for (let rr = 0; rr < ROWS; rr++) {
      for (let cc = 0; cc < COLS; cc++) {
        const b = g.cells[rr][cc];
        if (b && b.type === "steamhub" && Math.hypot(c - cc, r - rr) <= 3.6) return true;
      }
    }
    return false;
  }

  function handleTileClick(c, r) {
    if (!g) return;
    const existing = g.cells[r][c];
    const terr = g.terrain[r][c];

    // MODE 1: MANUAL GATHERING (separated from building/automation!)
    if (g.workMode === "manual") {
      if (isCore(c, r)) {
        g.coal += 6;
        app.playSfx("good");
        addPopup(c, r, "+6 Szén", "#fde047");
        updateHud();
        return;
      }
      if (existing) {
        g.selectedTile = { c, r };
        renderSide();
        return;
      }
      if (terr === "forest") {
        g.wood += 8;
        app.playSfx("good");
        addPopup(c, r, "+8 Fa", "#4ade80");
      } else if (terr === "rock") {
        g.stone += 6;
        app.playSfx("good");
        addPopup(c, r, "+6 Kő", "#cbd5e1");
      } else {
        g.coal += 3;
        g.food += 2;
        app.playSfx("good");
        addPopup(c, r, "+3 Szén, +2 Élelem", "#bae6fd");
      }
      updateHud();
      return;
    }

    // MODE 2: CITY BUILDING & WORKER AUTOMATION
    if (isCore(c, r)) {
      app.showToast("Központi Hőgenerátor! Fejleszteni a jobb oldali sávban tudod!", "good", 2200);
      return;
    }
    if (g.selectedBuild === "delete") {
      if (!existing) return;
      const spec = BUILDINGS.find((b) => b.id === existing.type);
      if (existing.type === "house") g.maxPop = Math.max(6, g.maxPop - 4);
      if (existing.type === "citadel") g.citadelsBuilt = Math.max(0, g.citadelsBuilt - 1);
      g.wood += Math.floor((spec.wood || 0) * 0.6);
      g.stone += Math.floor((spec.stone || 0) * 0.6);
      g.cells[r][c] = null;
      if (g.selectedTile && g.selectedTile.c === c && g.selectedTile.r === r) g.selectedTile = null;
      app.playSfx("good");
      renderSide();
      updateHud();
      return;
    }

    if (existing) {
      g.selectedTile = { c, r };
      renderSide();
      return;
    }

    const spec = BUILDINGS.find((b) => b.id === g.selectedBuild);
    if (!spec) return;
    if (spec.tier > g.techTier) {
      app.showToast(`Ehhez ${spec.tier}. Technológia szint kell!`, "bad", 2200);
      return;
    }
    if (g.wood < spec.wood || g.stone < spec.stone || g.steel < spec.steel) {
      app.showToast(`Nincs elég anyag! (${spec.wood} Fa, ${spec.stone} Kő, ${spec.steel} Acél)`, "bad", 2400);
      return;
    }

    g.wood -= spec.wood;
    g.stone -= spec.stone;
    g.steel -= spec.steel;

    const freeWorkers = Math.max(0, g.pop - assignedWorkersTotal());
    const autoW = spec.maxW > 0 ? Math.min(spec.maxW, freeWorkers) : 0;

    g.cells[r][c] = { type: spec.id, workers: autoW, lvl: 1 };
    g.selectedTile = { c, r };
    if (spec.id === "house") g.maxPop += 4;
    if (spec.id === "citadel") {
      g.citadelsBuilt += 1;
      checkWin();
    }
    app.playSfx("good");
    addPopup(c, r, spec.name, "#4ade80");
    renderSide();
    updateHud();
  }

  function changeWorkers(c, r, delta) {
    const b = g.cells[r] && g.cells[r][c];
    if (!b) return;
    const spec = BUILDINGS.find((x) => x.id === b.type);
    if (!spec || spec.maxW <= 0) return;
    const free = Math.max(0, g.pop - assignedWorkersTotal());
    if (delta > 0 && free > 0 && b.workers < spec.maxW) b.workers += 1;
    else if (delta < 0 && b.workers > 0) b.workers -= 1;
    renderSide();
    updateHud();
  }

  function upgradeBuilding(c, r) {
    const b = g.cells[r] && g.cells[r][c];
    if (!b || (b.lvl || 1) >= 4) return;
    const spec = BUILDINGS.find((x) => x.id === b.type);
    if (!spec) return;
    const nextLv = (b.lvl || 1) + 1;
    const costGold = 45 * nextLv + (spec.steel || 0) * 10;
    if (g.gold < costGold) {
      app.showToast(`Kell ${costGold} Arany a fejlesztéshez!`, "bad", 2000);
      return;
    }
    requireTask(`${spec.name} fejlesztése Lv.${nextLv}-re (${costGold} Arany)`, () => {
      if (g.gold < costGold) return;
      g.gold -= costGold;
      b.lvl = nextLv;
      if (b.type === "house") g.maxPop += 3;
      app.showToast(`${spec.name} Lv.${nextLv} kész!`, "good", 2600);
    });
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
          checkWin();
          renderSide();
          updateHud();
        } else {
          g.wrongStreak += 1;
          app.playSfx("bad");
          const ws = g.wrongStreak;
          const pct = ws === 1 ? 0.10 : ws === 2 ? 0.20 : 0.35;
          const lostCoal = Math.round(g.coal * pct);
          const lostGold = Math.round(g.gold * pct);
          g.coal = Math.max(0, g.coal - lostCoal);
          g.gold = Math.max(0, g.gold - lostGold);
          g.morale = Math.max(15, g.morale - ws * 6);
          g.chillUntil = performance.now() / 1000 + (ws === 1 ? 4 : 7);
          app.showToast(`${ws}. hiba: -${lostCoal} Szén, -${lostGold} Arany és hidegbetörés! (${res.explanation})`, "bad", 4600);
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

  function upgradeGenerator() {
    if (!g || g.genLv >= 8) return;
    const costGold = Math.round(140 * Math.pow(1.75, g.genLv - 1));
    const costCoal = 30 * g.genLv;
    if (g.gold < costGold || g.coal < costCoal) {
      app.showToast(`Kell ${costGold} Arany és ${costCoal} Szén!`, "bad", 2200);
      return;
    }
    requireTask(`Főgenerátor Lv.${g.genLv + 1} (${costGold} Arany, ${costCoal} Szén)`, () => {
      if (g.gold < costGold || g.coal < costCoal) return;
      g.gold -= costGold;
      g.coal -= costCoal;
      g.genLv += 1;
      g.morale = Math.min(100, g.morale + 10);
      app.showToast(`Főgenerátor Lv.${g.genLv}! A meleg zóna megnőtt!`, "good", 3000);
    });
  }

  function unlockTech() {
    const nxt = TECHS.find((t) => t.tier === g.techTier + 1);
    if (!nxt) return;
    if (g.gold < nxt.gold) {
      app.showToast(`Kell ${nxt.gold} Arany!`, "bad", 2000);
      return;
    }
    requireTask(`Technológia: ${nxt.name} (${nxt.gold} Arany)`, () => {
      if (g.gold < nxt.gold) return;
      g.gold -= nxt.gold;
      g.techTier = nxt.tier;
      app.showToast(`${nxt.desc}`, "good", 3400);
    });
  }

  function launchExpedition() {
    requireTask("Völgy-Felderítő Expedíció indítása (Lakosok + Nyersanyag)", () => {
      g.expCount += 1;
      const wGain = 35 + g.techTier * 18;
      const sGain = 22 + g.techTier * 12;
      const cGain = 30 + g.techTier * 16;
      const gGain = 95 + g.techTier * 85;
      g.wood += wGain;
      g.stone += sGain;
      g.coal += cGain;
      g.gold += gGain;
      if (g.pop < g.maxPop) {
        const added = Math.min(2, g.maxPop - g.pop);
        g.pop += added;
        for (let i = 0; i < added; i++) {
          g.settlers.push({ x: 9.5 * TILE, z: 14 * TILE, tx: 9.5 * TILE, tz: 7.5 * TILE, phase: Math.random() * 6, col: "#38bdf8" });
        }
      }
      g.morale = Math.min(100, g.morale + 5);
      app.showToast(`Expedíció siker: +${wGain} Fa, +${sGain} Kő, +${cGain} Szén, +${gGain} Arany!`, "good", 3400);
    });
  }

  function checkWin() {
    if (!g || g.won) return;
    if (g.citadelsBuilt >= 4 && g.pop >= 30 && g.genLv >= 5) {
      g.won = true;
      app.playSfx("win");
      document.getElementById("col-win-box").classList.remove("hidden");
    }
  }

  function step(dt) {
    const now = performance.now() / 1000;
    g.flakes.forEach((f) => { f.y += f.s * (g.tempC < -30 ? 1.8 : 1.0) * dt; if (f.y > VH) { f.y = -4; f.x = Math.random() * VW; } });
    if (g.paused || app.isModalOpen()) return;

    const panSpd = 460 * dt;
    const inR = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
    const inF = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0);
    if (inR || inF) {
      const sY = Math.sin(g.cam.yaw), cY = Math.cos(g.cam.yaw);
      g.cam.x = Math.max(80, Math.min(WORLD_W - 80, g.cam.x + (inF * sY + inR * cY) * panSpd));
      g.cam.z = Math.max(80, Math.min(WORLD_H - 80, g.cam.z + (inF * cY - inR * sY) * panSpd));
    }

    if (Math.random() < dt * 4.5 && g.coal > 0) {
      spawnSmoke(10 * TILE, 56 + g.genLv * 12, 8 * TILE, "rgba(226, 232, 240, 0.55)");
    }

    g.settlers.forEach((s) => {
      s.phase += dt * 10;
      const dx = s.tx - s.x, dz = s.tz - s.z, d = Math.hypot(dx, dz);
      if (d < 10) {
        s.tx = (5 + Math.random() * 10) * TILE;
        s.tz = (4 + Math.random() * 8) * TILE;
      } else {
        s.x += (dx / d) * 62 * dt;
        s.z += (dz / d) * 62 * dt;
      }
    });

    g.stormTimer -= dt;
    if (g.stormTimer <= 0) {
      g.stormPhase = (g.stormPhase + 1) % 4;
      const temps = [-12, -24, -40, -55];
      g.tempC = temps[g.stormPhase];
      g.stormTimer = g.stormPhase === 3 ? 25 : 35;
      app.showToast(g.stormPhase === 3 ? "FIGYELEM: -55°C Nagy Hóvihar érkezett! Tartsd melegen a várost!" : `Időjárás: ${g.tempC}°C`, g.stormPhase >= 2 ? "bad" : "good", 3400);
    }

    g.tickProd += dt;
    if (g.tickProd >= 2.0) {
      g.tickProd = 0;
      const techMult = 1 + (g.techTier - 1) * 0.28;
      const moraleMult = 0.55 + 0.55 * (g.morale / 100);
      const chillMult = g.chillUntil > now ? 0.5 : 1.0;

      let hubs = 0, heatedHouses = 0, totalHouses = 0;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const b = g.cells[r][c];
          if (!b) continue;
          if (b.type === "steamhub") hubs += 1;
          if (b.type === "house") {
            totalHouses += 1;
            if (isHeated(c, r)) heatedHouses += 1;
          }
          if (b.workers > 0) {
            const heated = isHeated(c, r);
            const heatEff = heated ? 1.0 : (g.tempC < -30 ? 0.35 : 0.65);
            const bLvMult = 1 + ((b.lvl || 1) - 1) * 0.45;
            const mult = b.workers * techMult * moraleMult * chillMult * heatEff * bLvMult;
            if (b.type === "lumber") g.wood += Math.round(3.5 * mult * (g.terrain[r][c] === "forest" ? 2.0 : 1.0));
            else if (b.type === "coalmine") g.coal += Math.round(3.8 * mult);
            else if (b.type === "quarry") g.stone += Math.round(2.8 * mult * (g.terrain[r][c] === "rock" ? 2.0 : 1.0));
            else if (b.type === "farm") g.food += Math.round(3.2 * mult);
            else if (b.type === "market") { g.gold += Math.round(11 * mult); g.morale = Math.min(100, g.morale + 0.4); }
            else if (b.type === "steelworks") {
              const canMake = Math.min(Math.floor(g.stone / 2), Math.floor(g.coal / 2), Math.max(1, Math.round(mult)));
              if (canMake > 0) { g.stone -= canMake * 2; g.coal -= canMake * 2; g.steel += canMake; }
            }
          }
        }
      }

      const coalBurn = Math.max(1, Math.round((2 + g.genLv * 1.4 + hubs * 2 + (g.tempC < -30 ? 3 : 0)) * (g.techTier >= 5 ? 0.65 : 1.0)));
      const foodEat = Math.max(1, Math.round(g.pop * 0.42));
      g.coal = Math.max(0, g.coal - coalBurn);
      g.food = Math.max(0, g.food - foodEat);
      g.gold += Math.round(g.pop * 1.4);

      if (g.coal === 0 || g.food === 0 || (totalHouses > 0 && heatedHouses < totalHouses * 0.5)) g.morale = Math.max(15, g.morale - 2.5);
      else g.morale = Math.min(100, g.morale + 1.0);
    }

    g.tickSpawn += dt;
    if (g.tickSpawn >= 5.5) {
      g.tickSpawn = 0;
      if (g.pop < g.maxPop && g.food > 10 && g.coal > 5) {
        g.pop += 1;
        g.settlers.push({ x: 9.5 * TILE, z: 14 * TILE, tx: 9.5 * TILE, tz: 7.5 * TILE, phase: 0, col: "#fde047" });
        checkWin();
      }
    }

    g.smoke.forEach((sm) => { sm.x += sm.vx * dt; sm.y += sm.vy * dt; sm.z += sm.vz * dt; });
    g.smoke = g.smoke.filter((sm) => sm.exp > now);
    g.popups = g.popups.filter((pp) => pp.exp > now);
    g.tickHud += dt;
    if (g.tickHud >= 0.25) {
      g.tickHud = 0;
      updateHud();
    }
  }

  function getLiveCoach() {
    if (!g) return { cls: "", title: "Súgó", text: "" };
    if (g.won) return { cls: "good", title: "Súgó — Győzelem!", text: "Mind a 4 Citadella áll! Szabadon építkezhetsz tovább." };
    const freeW = Math.max(0, g.pop - assignedWorkersTotal());
    let unheatedProd = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const b = g.cells[r][c];
        if (b && b.workers > 0 && !isHeated(c, r)) unheatedProd++;
      }
    }
    if (g.coal < 25) {
      return { cls: "warn", title: "Súgó — Kevés a Szén!", text: "Kézi módban [M] kattints a központi Főgenerátorra (+6 Szén) vagy tegyél munkást a Szénbányába!" };
    }
    if (g.food < 16) {
      return { cls: "warn", title: "Súgó — Kevés az Élelem!", text: "Építs Üvegház / Vadászházat és ossz be munkásokat, vagy indíts Expedíciót!" };
    }
    if (freeW > 0) {
      return { cls: "good", title: `Súgó — ${freeW} szabad munkás!`, text: "Kattints a pályán egy termelő épületre (Favágó, Szénbánya, Kőbánya), és nyomd meg a [+1 Munkás] gombot!" };
    }
    if (g.pop >= g.maxPop) {
      return { cls: "", title: "Súgó — Több lakos kell", text: "Megteltek a házak! Építs Lakóházat (+4 fő), majd indíts [Expedíció (Feladat)]-ot új lakókért!" };
    }
    if (g.tempC <= -30 && unheatedProd > 0) {
      return { cls: "warn", title: `Súgó — Fagy (${g.tempC}°C)!`, text: "Egyes épületeid hidegben vannak! Fejleszd a Főgenerátort vagy építs Hőtornyot (T2)!" };
    }
    if (g.techTier < 4) {
      return { cls: "", title: "Súgó — Következő cél", text: `Oldd fel a T4 Citadella Technológiát (Arany kell hozzá Piacról / Expedícióból)! Jelenlegi: Tier ${g.techTier}.` };
    }
    return { cls: "", title: "Súgó — Végső Citadella cél", text: `Építs 4 Citadellát (${g.citadelsBuilt}/4), érj el 30 lakost (${g.pop}/30) és Főgenerátor Lv.5-öt (Lv.${g.genLv}/5)!` };
  }

  function updateCoachDom() {
    const el = document.getElementById("col-coach");
    if (!el || !g) return;
    const c = getLiveCoach();
    el.className = `live-coach ${c.cls}`;
    el.innerHTML = `<strong>${c.title}</strong><span>${c.text}</span>`;
  }

  function updateHud() {
    if (!g) return;
    const freeW = Math.max(0, g.pop - assignedWorkersTotal());
    document.getElementById("col-res").textContent =
      `Fa: ${g.wood} | Kő: ${g.stone} | Acél: ${g.steel} | Élelem: ${g.food} | Szén: ${g.coal} | Arany: ${g.gold}`;
    document.getElementById("col-pop").textContent = `Lakosok: ${g.pop}/${g.maxPop} (Szabad: ${freeW}) · Morál: ${Math.round(g.morale)}%`;
    document.getElementById("col-weather").textContent = `${g.tempC}°C (${Math.ceil(g.stormTimer)} mp) · Gen Lv.${g.genLv} · Citadella: ${g.citadelsBuilt}/4`;
    updateCoachDom();
  }

  function renderSide() {
    if (!g) return;
    const side = document.getElementById("col-side");
    side.innerHTML = "";

    const coachBox = document.createElement("div");
    coachBox.id = "col-coach";
    side.appendChild(coachBox);
    updateCoachDom();

    // 0. CLEAR MODE SWITCHER: Manual Gathering vs Automated Building
    const modeBox = document.createElement("div");
    modeBox.className = "ty-sec";
    modeBox.style.borderColor = g.workMode === "manual" ? "#4ade80" : "#fb923c";
    modeBox.innerHTML = `<h4>1. Válassz Munkamódot [M]</h4>`;
    const mRow = document.createElement("div");
    mRow.style = "display:flex; gap:6px; margin-bottom:6px;";
    const mBtn = document.createElement("button");
    mBtn.className = `btn sm ${g.workMode === "manual" ? "good" : ""}`; mBtn.style.flex = "1";
    mBtn.textContent = "Saját Gyűjtés (Kézi)";
    mBtn.onclick = () => { g.workMode = "manual"; updateHud(); renderSide(); };
    const bBtn = document.createElement("button");
    bBtn.className = `btn sm ${g.workMode === "build" ? "primary" : ""}`; bBtn.style.flex = "1";
    bBtn.textContent = "Városépítés (Automatizálás)";
    bBtn.onclick = () => { g.workMode = "build"; updateHud(); renderSide(); };
    mRow.appendChild(mBtn); mRow.appendChild(bBtn);
    modeBox.appendChild(mRow);
    const hint = document.createElement("div");
    hint.style = "font-size:11.5px; color:#cbd5e1;";
    hint.textContent = g.workMode === "manual"
      ? "Aktív: Kattints fákra (+8 Fa), sziklákra (+6 Kő) vagy generátorra (+6 Szén)!"
      : `Aktív építés: ${BUILDINGS.find((x) => x.id === g.selectedBuild).name}`;
    modeBox.appendChild(hint);
    side.appendChild(modeBox);

    // 1. Selected Building Worker Assignment
    if (g.selectedTile) {
      const b = g.cells[g.selectedTile.r][g.selectedTile.c];
      if (b) {
        const spec = BUILDINGS.find((x) => x.id === b.type);
        const heated = isHeated(g.selectedTile.c, g.selectedTile.r);
        const box = document.createElement("div");
        box.className = "ty-sec";
        box.style.borderColor = heated ? "#fb923c" : "#38bdf8";
        const bLv = b.lvl || 1;
        box.innerHTML = `<h4>Kijelölt Épület: ${spec.name} (Lv.${bLv}/4)</h4><div style="font-size:12px; color:#cbd5e1; margin-bottom:6px;">Hőellátás: <b style="color:${heated ? "#4ade80" : "#f87171"}">${heated ? "MELEG (100%)" : "HIDEG!"}</b></div>`;
        if (spec.maxW > 0) {
          const row = document.createElement("div");
          row.style = "display:flex; align-items:center; justify-content:space-between; gap:6px;";
          const minus = document.createElement("button");
          minus.className = "btn sm"; minus.textContent = "-1 Munkás";
          minus.onclick = () => changeWorkers(g.selectedTile.c, g.selectedTile.r, -1);
          const lbl = document.createElement("b");
          lbl.textContent = `${b.workers} / ${spec.maxW} fő`;
          const plus = document.createElement("button");
          plus.className = "btn good sm"; plus.textContent = "+1 Munkás";
          plus.onclick = () => changeWorkers(g.selectedTile.c, g.selectedTile.r, 1);
          row.appendChild(minus); row.appendChild(lbl); row.appendChild(plus);
          box.appendChild(row);
        }
        const upgCost = 45 * (bLv + 1) + (spec.steel || 0) * 10;
        const upgBtn = document.createElement("button");
        upgBtn.className = "btn warn full sm";
        upgBtn.style.marginTop = "6px";
        upgBtn.disabled = bLv >= 4;
        upgBtn.textContent = bLv >= 4 ? "Épület MAX (Lv.4)" : `Épület Fejlesztése Lv.${bLv + 1} (${upgCost} Arany — Feladat)`;
        upgBtn.onclick = () => upgradeBuilding(g.selectedTile.c, g.selectedTile.r);
        box.appendChild(upgBtn);
        side.appendChild(box);
      }
    }

    // 2. Generator & Tech
    const coreBox = document.createElement("div");
    coreBox.className = "ty-sec";
    coreBox.innerHTML = `<h4>Központ & Technológia (Feladattal)</h4>`;
    const genBtn = document.createElement("button");
    genBtn.className = "btn warn full sm"; genBtn.style.marginBottom = "5px";
    const costG = Math.round(140 * Math.pow(1.75, g.genLv - 1));
    genBtn.disabled = g.genLv >= 8;
    genBtn.textContent = g.genLv >= 8 ? "Főgenerátor MAX (Lv.8)" : `Generátor Lv.${g.genLv + 1} (${costG} Arany, ${30 * g.genLv} Szén)`;
    genBtn.onclick = upgradeGenerator;
    coreBox.appendChild(genBtn);

    const nxtTech = TECHS.find((t) => t.tier === g.techTier + 1);
    if (nxtTech) {
      const tb = document.createElement("button");
      tb.className = "btn primary full sm shop-btn-col";
      tb.innerHTML = `<span class="shop-btn-top"><span>${nxtTech.name}</span><span>${nxtTech.gold} Arany</span></span><span class="shop-btn-desc">${nxtTech.desc}</span>`;
      tb.onclick = unlockTech;
      coreBox.appendChild(tb);
    }
    side.appendChild(coreBox);

    // 3. Automation Building List
    const bBox = document.createElement("div");
    bBox.className = "ty-sec";
    bBox.innerHTML = `<h4>Automatizálás — 3D Épületek</h4>`;
    BUILDINGS.forEach((b) => {
      const locked = b.tier > g.techTier;
      const active = g.workMode === "build" && g.selectedBuild === b.id;
      const btn = document.createElement("button");
      btn.className = `btn sm full shop-btn-col ${active ? "primary" : ""}`;
      btn.style.marginBottom = "4px";
      btn.disabled = locked;
      const costStr = b.id === "delete" ? "Bont" : locked ? `T${b.tier}` : `${b.wood}F/${b.stone}K${b.steel ? `/${b.steel}A` : ""}`;
      btn.innerHTML = `<span class="shop-btn-top"><span>${b.name}</span><span>${costStr}</span></span><span class="shop-btn-desc">${b.desc}</span>`;
      btn.onclick = () => { g.workMode = "build"; g.selectedBuild = b.id; updateHud(); renderSide(); };
      bBox.appendChild(btn);
    });
    side.appendChild(bBox);

    const sugo = document.createElement("details");
    sugo.className = "ty-sec sugo-details";
    sugo.innerHTML = `<summary>Mi mire való? (Kattints ide)</summary><ul>` +
      `<li><b>Központi Hőgenerátor:</b> Szént égetve narancs meleg zónát ad. Kézi módban rákattintva +6 Szenet ad!</li>` +
      `<li><b>Zöld erdő / Szürke szikla:</b> A Favágó az erdőn, a Kőbánya a sziklán <b>2x gyorsabban</b> termel.</li>` +
      `<li><b>Munkások:</b> Kattints bármely kész épületre a térképen, majd nyomd meg a <b>+1 Munkás</b> vagy <b>Épület Fejlesztése</b> gombot!</li>` +
      `<li><b>Győzelem feltétele:</b> 4 Citadella Torony + 30 Lakos + Főgenerátor Lv.5.</li>` +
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
    const cv = document.getElementById("col-canvas");
    if (!cv || !g) return;
    const ctx = cv.getContext("2d");
    const now = performance.now() / 1000;
    updateCamera();

    const showSky = horizonY > 20;
    const hClamped = Math.max(0, Math.min(VH - 40, horizonY));
    if (showSky) {
      const sky = ctx.createLinearGradient(0, 0, 0, hClamped);
      sky.addColorStop(0, g.stormPhase >= 2 ? "#020617" : "#071f33");
      sky.addColorStop(0.55, g.stormPhase >= 2 ? "#1e293b" : "#0e4363");
      sky.addColorStop(1, g.stormPhase >= 2 ? "#475569" : "#38bdf8");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, VW, hClamped + 2);

      g.stars.forEach((st) => {
        const a = 0.35 + 0.5 * Math.sin(now * 2.2 + st.tw);
        const sx = ((st.u * VW - g.cam.yaw * 165) % VW + VW) % VW;
        if (st.y < hClamped - 6) {
          ctx.fillStyle = `rgba(224, 242, 254, ${a.toFixed(2)})`;
          ctx.beginPath(); ctx.arc(sx, st.y, st.r, 0, Math.PI * 2); ctx.fill();
        }
      });

      g.peaks.forEach((m) => {
        let da = m.ang - g.cam.yaw;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        if (Math.abs(da) > 1.25) return;
        const sx = VW * 0.5 + Math.tan(da) * FOV;
        ctx.fillStyle = "#163b52";
        ctx.beginPath(); ctx.moveTo(sx - m.w, hClamped + 2); ctx.lineTo(sx, hClamped - m.h); ctx.lineTo(sx + m.w, hClamped + 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(241, 245, 249, 0.85)";
        ctx.beginPath(); ctx.moveTo(sx - m.w * 0.28, hClamped - m.h * 0.72); ctx.lineTo(sx, hClamped - m.h); ctx.lineTo(sx + m.w * 0.28, hClamped - m.h * 0.72); ctx.closePath(); ctx.fill();
      });
    }

    const gnd = ctx.createLinearGradient(0, hClamped, 0, VH);
    gnd.addColorStop(0, "#0c222e");
    gnd.addColorStop(1, "#1e293b");
    ctx.fillStyle = gnd;
    ctx.fillRect(0, hClamped, VW, VH - hClamped);

    // Clean solid shaded 3D terrain tiles (zero flat patterns when looking down!)
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const wx = c * TILE, wz = r * TILE;
        const heated = isHeated(c, r);
        const terr = g.terrain[r][c];
        const hovered = g.hoverCell && g.hoverCell.c === c && g.hoverCell.r === r;
        let fill = heated ? ((c + r) % 2 === 0 ? "#2c221b" : "#251d17") : ((c + r) % 2 === 0 ? "#1b3140" : "#172b38");
        if (terr === "forest") fill = heated ? "#193a24" : "#153322";
        if (terr === "rock") fill = "#2b303a";
        if (isCore(c, r)) fill = "#7c2d12";
        if (hovered) fill = g.workMode === "manual" ? "#15803d" : "#0284c7";
        drawQuad3D(ctx, [[wx, 0, wz], [wx + TILE, 0, wz], [wx + TILE, 0, wz + TILE], [wx, 0, wz + TILE]], fill, heated ? "rgba(251,146,60,0.24)" : "rgba(186,230,253,0.12)");
      }
    }

    const items = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const wx = (c + 0.5) * TILE, wz = (r + 0.5) * TILE;
        const cm = toCam(wx, 18, wz);
        if (cm.cz < 15 || cm.cz > 2400) continue;
        if (!g.cells[r][c] && !isCore(c, r)) {
          if (g.terrain[r][c] === "forest") items.push({ depth: cm.cz, type: "tree", c, r, wx, wz });
          if (g.terrain[r][c] === "rock") items.push({ depth: cm.cz, type: "rock", c, r, wx, wz });
        }
        if (g.cells[r][c]) items.push({ depth: cm.cz, type: "bld", c, r, wx, wz, b: g.cells[r][c] });
      }
    }
    items.push({ depth: toCam(10 * TILE, 50, 8 * TILE).cz, type: "gen", wx: 10 * TILE, wz: 8 * TILE });
    g.settlers.forEach((s) => {
      const cm = toCam(s.x, 12, s.z);
      if (cm.cz > 15 && cm.cz < 2200) items.push({ depth: cm.cz, type: "settler", s });
    });
    g.smoke.forEach((sm) => {
      const cm = toCam(sm.x, sm.y, sm.z);
      if (cm.cz > NEAR && cm.cz < 2200) items.push({ depth: cm.cz, type: "smoke", sm, now });
    });

    items.sort((a, b) => b.depth - a.depth);

    for (const it of items) {
      if (it.type === "tree") {
        const sway = Math.sin(now * 2.2 + it.c + it.r) * (g.stormPhase >= 2 ? 2.5 : 0.8);
        drawShadowPad(ctx, it.wx, it.wz, 18, 18);
        drawBox3D(ctx, it.wx, 0, it.wz, 9, 14, 9, 0, "#78350f", "#451a03", "#713f12");
        drawBox3D(ctx, it.wx + sway * 0.4, 14, it.wz, 34, 16, 34, 0.35, "#f8fafc", "#15803d", "#14532d");
        drawBox3D(ctx, it.wx + sway * 0.8, 30, it.wz, 24, 14, 24, 0.75, "#f1f5f9", "#16a34a", "#15803d");
        drawBox3D(ctx, it.wx + sway, 44, it.wz, 13, 12, 13, 0.2, "#ffffff", "#22c55e", "#16a34a");
      } else if (it.type === "rock") {
        drawShadowPad(ctx, it.wx, it.wz, 24, 24);
        drawBox3D(ctx, it.wx - 8, 0, it.wz - 4, 28, 26, 26, 0.35, "#cbd5e1", "#64748b", "#475569");
        drawBox3D(ctx, it.wx + 10, 0, it.wz + 8, 20, 17, 20, -0.4, "#f1f5f9", "#475569", "#334155");
      } else if (it.type === "gen") {
        const h = 42 + g.genLv * 12;
        drawShadowPad(ctx, it.wx, it.wz, TILE * 0.95, TILE * 0.95);
        drawBox3D(ctx, it.wx, 0, it.wz, TILE * 1.75, 16, TILE * 1.75, 0, "#334155", "#1e293b", "#0f172a", "#fb923c");
        drawBox3D(ctx, it.wx, 16, it.wz, 46, h, 46, 0, "#ea580c", "#9a3412", "#7c2d12", "#fde047");
        const pulse = Math.floor(now * 5) % 2 === 0 ? "#fde047" : "#f97316";
        drawBox3D(ctx, it.wx, 22, it.wz, 50, 14, 22, 0, pulse, pulse, "#ea580c");
        drawBox3D(ctx, it.wx, 16 + h, it.wz, 26, 22, 26, now * 1.4, "#fde047", "#ca8a04", "#f59e0b");
        const pr = projPoint(it.wx, 50 + h, it.wz);
        if (pr) {
          ctx.fillStyle = "#fde047"; ctx.font = "900 13px system-ui"; ctx.textAlign = "center";
          ctx.fillText(`FŐGENERÁTOR Lv.${g.genLv}`, pr.x, pr.y);
        }
      } else if (it.type === "settler") {
        const bob = Math.abs(Math.sin(it.s.phase)) * 2.5;
        drawBox3D(ctx, it.s.x, bob, it.s.z, 8, 13, 8, 0, it.s.col, "#334155", "#1e293b");
        drawBox3D(ctx, it.s.x, 13 + bob, it.s.z, 7, 7, 7, 0, "#fde68a", "#fbbf24", "#ca8a04");
      } else if (it.type === "bld") {
        const b = it.b;
        const heated = isHeated(it.c, it.r);
        drawShadowPad(ctx, it.wx, it.wz, 27, 27);
        if (b.type === "house") {
          drawBox3D(ctx, it.wx, 0, it.wz, 44, 22, 44, 0, "#cbd5e1", "#94a3b8", "#64748b", "#475569");
          drawBox3D(ctx, it.wx, 8, it.wz, 46, 8, 18, 0, heated ? "#fde047" : "#38bdf8", heated ? "#fde047" : "#38bdf8", "#0f172a");
          drawBox3D(ctx, it.wx, 22, it.wz, 48, 8, 48, 0, "#f8fafc", heated ? "#dc2626" : "#0284c7", heated ? "#991b1b" : "#0369a1");
          drawBox3D(ctx, it.wx - 12, 30, it.wz - 10, 8, 12, 8, 0, "#64748b", "#475569", "#334155");
        } else if (b.type === "lumber") {
          drawBox3D(ctx, it.wx, 0, it.wz, 46, 20, 38, 0, "#f1f5f9", "#b45309", "#78350f");
          drawBox3D(ctx, it.wx - 14, 0, it.wz + 22, 18, 8, 10, 0, "#d97706", "#92400e", "#78350f");
          drawBox3D(ctx, it.wx + 12, 20, it.wz, 14, 14, 4, now * 6, "#cbd5e1", "#94a3b8", "#64748b");
        } else if (b.type === "coalmine") {
          drawBox3D(ctx, it.wx, 0, it.wz, 48, 18, 48, 0, "#334155", "#1e293b", "#0f172a", "#fde047");
          drawBox3D(ctx, it.wx, 18, it.wz, 18, 28, 18, 0, "#78350f", "#451a03", "#0f172a");
          drawBox3D(ctx, it.wx, 38, it.wz, 24, 8, 6, now * 2.8, "#facc15", "#ca8a04", "#a16207");
        } else if (b.type === "quarry") {
          drawBox3D(ctx, it.wx, 0, it.wz, 50, 22, 50, 0, "#94a3b8", "#64748b", "#475569");
          drawBox3D(ctx, it.wx + 10, 22, it.wz, 8, 22, 8, 0.4, "#fde047", "#ca8a04", "#334155");
        } else if (b.type === "farm") {
          drawBox3D(ctx, it.wx, 0, it.wz, 50, 10, 50, 0, "#475569", "#334155", "#1e293b");
          drawBox3D(ctx, it.wx, 10, it.wz, 44, 18, 44, 0, "#a7f3d0", "#38bdf8", "#22c55e", "#ecfeff");
        } else if (b.type === "steamhub") {
          drawBox3D(ctx, it.wx, 0, it.wz, 30, 16, 30, 0, "#475569", "#334155", "#1e293b");
          drawBox3D(ctx, it.wx, 16, it.wz, 18, 40, 18, now, "#fb923c", "#f97316", "#c2410c", "#fde047");
          drawBox3D(ctx, it.wx, 56, it.wz, 26, 8, 26, -now * 1.5, "#fde047", "#ea580c", "#9a3412");
        } else if (b.type === "market") {
          drawBox3D(ctx, it.wx, 0, it.wz, 50, 18, 50, 0, "#fef08a", "#eab308", "#a16207");
          drawBox3D(ctx, it.wx - 12, 18, it.wz, 22, 10, 48, 0, "#dc2626", "#991b1b", "#7f1d1d");
          drawBox3D(ctx, it.wx + 12, 18, it.wz, 22, 10, 48, 0, "#facc15", "#ca8a04", "#854d0e");
        } else if (b.type === "steelworks") {
          drawBox3D(ctx, it.wx, 0, it.wz, 52, 34, 52, 0, "#64748b", "#475569", "#334155", "#fb923c");
          drawBox3D(ctx, it.wx - 14, 34, it.wz - 12, 12, 24, 12, 0, "#f97316", "#ea580c", "#1e293b");
          drawBox3D(ctx, it.wx + 14, 34, it.wz + 12, 12, 24, 12, 0, "#fde047", "#ca8a04", "#1e293b");
        } else if (b.type === "citadel") {
          drawBox3D(ctx, it.wx, 0, it.wz, 54, 48, 54, 0, "#38bdf8", "#1e40af", "#1e3a8a", "#fde047");
          drawBox3D(ctx, it.wx, 48, it.wz, 38, 44, 38, 0, "#fde047", "#0284c7", "#0369a1", "#fff");
          drawBox3D(ctx, it.wx, 92, it.wz, 20, 32, 20, now * 1.2, "#4ade80", "#fde047", "#38bdf8");
        }
        if (b.workers > 0) {
          const pr = projPoint(it.wx, 48, it.wz);
          if (pr) {
            ctx.fillStyle = "#4ade80"; ctx.font = "800 11px system-ui"; ctx.textAlign = "center";
            ctx.fillText(`${b.workers} fő`, pr.x, pr.y);
          }
        }
      } else if (it.type === "smoke") {
        const pr = projPoint(it.sm.x, it.sm.y, it.sm.z);
        if (pr) {
          const alpha = Math.max(0, Math.min(0.65, (it.sm.exp - it.now) * 0.5));
          ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`;
          ctx.beginPath(); ctx.arc(pr.x, pr.y, Math.max(3, 6 * pr.s * 0.4), 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    if (g.hoverCell && !isCore(g.hoverCell.c, g.hoverCell.r)) {
      const hc = g.hoverCell;
      const colH = g.workMode === "manual" ? "rgba(74,222,128,0.34)" : "rgba(251,146,60,0.35)";
      const edgeH = g.workMode === "manual" ? "#4ade80" : "#fb923c";
      drawBox3D(ctx, (hc.c + 0.5) * TILE, 0, (hc.r + 0.5) * TILE, TILE - 6, 12, TILE - 6, 0, colH, colH, colH, edgeH);
    }

    g.popups.forEach((pp) => {
      const pr = projPoint(pp.x, pp.y + (1 - (pp.exp - now)) * 28, pp.z);
      if (pr) {
        ctx.fillStyle = pp.col; ctx.font = "900 14px system-ui"; ctx.textAlign = "center";
        ctx.fillText(pp.txt, pr.x, pr.y);
      }
    });

    ctx.fillStyle = "rgba(255,255,255,0.52)";
    g.flakes.forEach((f) => { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill(); });

    ctx.fillStyle = "rgba(9, 15, 29, 0.86)"; ctx.fillRect(12, 12, 430, 28);
    ctx.strokeStyle = g.workMode === "manual" ? "#4ade80" : "#fb923c";
    ctx.lineWidth = 1.5; ctx.strokeRect(12, 12, 430, 28);
    ctx.fillStyle = "#ffedd5"; ctx.font = "700 12px system-ui"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    const badge = g.workMode === "manual"
      ? "SAJÁT GYŰJTÉS: Kattints fákra (+Fa), sziklákra (+Kő) vagy hóra!"
      : `VÁROSÉPÍTÉS (${BUILDINGS.find((b) => b.id === g.selectedBuild).name}): Kattints a térképre!`;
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
