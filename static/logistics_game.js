// Top-Down Industrial Road Network, Supply-Chain & Power Grid Builder
window.LogisticsGame = (() => {
  const VW = 1160;
  const VH = 660;
  const COLS = 38;
  const ROWS = 24;
  const TILE = 44;
  const WORLD_W = COLS * TILE;
  const WORLD_H = ROWS * TILE;

  const INDUSTRY = [
    { id: "mine",    name: "Ércbánya",         cost: 180, mw: 1, out: "ore",   gated: false, col: "#d97706", desc: "Nyers ércet termel (barna ércmezőn 1.7x gyorsabb!)." },
    { id: "quarry",  name: "Szén- & Kőfejtő",  cost: 220, mw: 1, out: "coal",  gated: false, col: "#475569", desc: "Szenet és alapanyagot ad a Kohókhoz és Gyárakhoz." },
    { id: "smelter", name: "Kohó & Finomító",  cost: 380, mw: 2, out: "steel", gated: true,  col: "#ea580c", desc: "Ércből (és szénből) Acélrudat finomít -> 3x érték!" },
    { id: "factory", name: "Gépgyár",          cost: 680, mw: 3, out: "goods", gated: true,  col: "#0284c7", desc: "Acélból csúcstechnológiás Ipari Árut gyárt -> 8x érték!" },
    { id: "depot",   name: "Export Terminál",  cost: 440, mw: 1, out: null,    gated: true,  col: "#16a34a", desc: "Átveszi és eladja a beérkező kamionok rakományát!" },
  ];

  const POWER = [
    { id: "solar",   name: "Napelem-park (+4 MW)",     cost: 240,  mwProd: 4,  gated: true, col: "#1d4ed8", desc: "Olcsó, tiszta napenergia 4 MW teljesítménnyel." },
    { id: "wind",    name: "Szélerőmű (+9 MW)",        cost: 520,  mwProd: 9,  gated: true, col: "#0ea5e9", desc: "Forgó turbina: stabil 9 MW teljesítmény." },
    { id: "reactor", name: "Központi Erőmű (+22 MW)",  cost: 1180, mwProd: 22, gated: true, col: "#7c3aed", desc: "Óriási ipari áramforrás a teljes hálózathoz!" },
  ];

  const TRAFFIC = [
    { id: "signal",  name: "Jelzőlámpa (Kereszteződés)", cost: 90,  gated: true, desc: "Megelőzi a dugót a forgalmas útkötéseken (+30% áteresztés)." },
    { id: "express", name: "Gyorsforgalmi Aszfalt",      cost: 120, gated: true, desc: "Megduplázza a kamionok sebességét ezen az útszakaszon." },
    { id: "hub",     name: "Diszpécser Központ (+2 kocsi)", cost: 560, mw: 1, gated: true, desc: "Plusz 2 teherautót enged ki egyszerre minden üzemből." },
  ];

  const GLOBAL_UPGRADES = [
    { key: "truckSpd", name: "Kamion Motor",      base: 260, max: 6, desc: "+22% kamion haladási sebesség" },
    { key: "cargoCap", name: "Plató Kapacitás",   base: 320, max: 6, desc: "+35% rakománybevétel minden szállítmánynál" },
    { key: "prodSpd",  name: "Üzemi Automatika",  base: 360, max: 6, desc: "+28% kitermelési és gyártási ütem" },
  ];

  const CARGO_META = {
    ore:   { name: "Nyers Érc",   val: 32,  col: "#f59e0b" },
    coal:  { name: "Szén",        val: 28,  col: "#64748b" },
    steel: { name: "Acélrúd",     val: 95,  col: "#38bdf8" },
    goods: { name: "Ipari Áru",   val: 245, col: "#4ade80" },
  };

  const ALL_SPECS = [...INDUSTRY, ...POWER, ...TRAFFIC.filter((t) => t.id === "hub")];

  let g = null;
  let rafId = null;
  let lastMs = 0;
  let keys = new Set();
  let app = null;
  let dragState = null;

  function specById(id) {
    return ALL_SPECS.find((s) => s.id === id);
  }

  function riverCenterX(r) {
    return 6.5 - r * 0.22 + Math.sin(r * 0.35) * 1.4;
  }

  function makeTerrain() {
    const terrain = Array.from({ length: ROWS }, () => new Array(COLS).fill("grass"));
    const decor = [];
    for (let r = 0; r < ROWS; r++) {
      const rx = riverCenterX(r);
      for (let c = 0; c < COLS; c++) {
        if (Math.abs(c - rx) <= 1.15) {
          terrain[r][c] = "water";
        } else if (c >= 27 && c <= 35 && r >= 4 && r <= 12) {
          terrain[r][c] = (c + r) % 2 === 0 ? "iron_vein" : "coal_vein";
        } else if (c >= 11 && c <= 17 && r >= 2 && r <= 6) {
          terrain[r][c] = "iron_vein";
        } else if (c >= 12 && c <= 18 && r >= 17 && r <= 21) {
          terrain[r][c] = "coal_vein";
        } else if (Math.random() < 0.085 && !(c >= 10 && c <= 25 && r >= 8 && r <= 16)) {
          decor.push({ c, r, kind: Math.random() < 0.45 ? "tree" : "flower", phase: Math.random() * 6 });
        }
      }
    }
    return { terrain, decor };
  }

  function roadMask(c, r) {
    let m = 0;
    const isR = (cc, rr) => cc >= 0 && cc < COLS && rr >= 0 && rr < ROWS && (g.roads[rr][cc] || g.blds[rr][cc]);
    if (isR(c, r - 1)) m |= 1; // N
    if (isR(c + 1, r)) m |= 2; // E
    if (isR(c, r + 1)) m |= 4; // S
    if (isR(c - 1, r)) m |= 8; // W
    return m;
  }

  function calcPowerStats() {
    let prod = 0, need = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const b = g.blds[r][c];
        if (!b) continue;
        const sp = specById(b.type);
        if (!sp) continue;
        const lvBoost = 1 + ((b.lvl || 1) - 1) * 0.25;
        if (sp.mwProd) prod += Math.round(sp.mwProd * lvBoost);
        if (sp.mw) need += sp.mw;
      }
    }
    return { prod, need };
  }

  function countSites() {
    let n = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (g.blds[r][c]) n++;
      }
    }
    return n;
  }

  function start(_opts, appHooks) {
    stop();
    app = appHooks;
    const { terrain, decor } = makeTerrain();
    const roads = Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
    const blds = Array.from({ length: ROWS }, () => new Array(COLS).fill(null));

    // Clean starter hub (mimics screenshot layout: starter road + power + mine + smelter + waiting depot)
    for (let c = 11; c <= 23; c++) roads[12][c] = { signal: false, express: false, load: 0 };
    for (let r = 8; r <= 15; r++) roads[r][15] = { signal: r === 12, express: false, load: 0 };
    for (let c = 15; c <= 28; c++) roads[8][c] = { signal: false, express: false, load: 0 };

    blds[11][11] = { type: "solar", lvl: 1, work: 0, inOre: 0, inCoal: 0, inSteel: 0, outBuf: 0, outKind: null };
    blds[7][28]  = { type: "mine",  lvl: 1, work: 0, inOre: 0, inCoal: 0, inSteel: 0, outBuf: 2, outKind: "ore" };
    blds[11][16] = { type: "smelter", lvl: 1, work: 0, inOre: 1, inCoal: 0, inSteel: 0, outBuf: 1, outKind: "steel" };
    // Depot is placed slightly off-road at (15, 22) -> player connects 2 tiles from (12,22) to (14,22) to trigger instant income!
    blds[15][22] = { type: "depot", lvl: 1, work: 0, inOre: 0, inCoal: 0, inSteel: 0, outBuf: 0, outKind: null };

    g = {
      money: 1150,
      shipments: 0,
      goalShipments: 80,
      elapsed: 0,
      simSpeed: 1,
      toolGroup: "roads", // roads | industry | power | traffic | pan | bulldoze
      subTool: { industry: "mine", power: "solar", traffic: "signal" },
      levels: { truckSpd: 1, cargoCap: 1, prodSpd: 1 },
      terrain,
      decor,
      roads,
      blds,
      trucks: [],
      nextTruckId: 1,
      selectedTruckId: null,
      selectedCell: null,
      hoverCell: null,
      history: [],
      popups: [],
      cam: { x: 18.5 * TILE, y: 11.5 * TILE, zoom: 1.0 },
      wrongStreak: 0,
      brownoutUntil: 0,
      gridlockUntil: 0,
      pausedModal: false,
      won: false,
      lastTaskId: null,
      sideDirty: false,
      tickHud: 0,
    };

    keys.clear();
    dragState = null;

    const cv = document.getElementById("log-canvas");
    cv.onmousedown = onMouseDown;
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    cv.onwheel = onWheel;
    cv.oncontextmenu = (e) => e.preventDefault();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onWindowBlur);

    document.getElementById("log-win-box").classList.add("hidden");
    document.getElementById("log-bonus-btn").onclick = solveForContract;
    document.getElementById("log-save-btn").onclick = saveToLocal;
    document.getElementById("log-load-btn").onclick = loadFromLocal;
    [0, 1, 2, 4].forEach((spd) => {
      const btn = document.getElementById(`log-spd-${spd}`);
      if (btn) btn.onclick = () => { if (!g) return; g.simSpeed = spd; syncSpeedBtns(); };
    });
    document.getElementById("log-zoom-in").onclick = () => zoomBy(1.18);
    document.getElementById("log-zoom-home").onclick = () => { if (!g) return; g.cam = { x: 18.5 * TILE, y: 11.5 * TILE, zoom: 1.0 }; };
    document.getElementById("log-zoom-out").onclick = () => zoomBy(0.84);
    document.getElementById("log-undo-btn").onclick = undoLast;

    document.querySelectorAll("[data-log-dock]").forEach((btn) => {
      btn.onclick = () => {
        if (!g) return;
        g.toolGroup = btn.dataset.logDock;
        syncDockBtns();
        renderSide();
        updateHud();
      };
    });

    syncSpeedBtns();
    syncDockBtns();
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
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onWindowBlur);
    const cv = document.getElementById("log-canvas");
    if (cv) {
      cv.onmousedown = null;
      cv.onwheel = null;
      cv.oncontextmenu = null;
    }
    g = null;
  }

  function syncSpeedBtns() {
    if (!g) return;
    [0, 1, 2, 4].forEach((spd) => {
      const btn = document.getElementById(`log-spd-${spd}`);
      if (btn) btn.className = `btn sm ${g.simSpeed === spd ? "good" : ""}`;
    });
  }

  function syncDockBtns() {
    if (!g) return;
    document.querySelectorAll("[data-log-dock]").forEach((btn) => {
      const active = btn.dataset.logDock === g.toolGroup;
      btn.className = `btn sm ${active ? "warn" : ""}`;
    });
  }

  function zoomBy(factor) {
    if (!g) return;
    g.cam.zoom = Math.max(0.55, Math.min(2.1, g.cam.zoom * factor));
  }

  function screenToWorld(clientX, clientY) {
    const cv = document.getElementById("log-canvas");
    const r = cv.getBoundingClientRect();
    const sx = (clientX - r.left) * (VW / r.width);
    const sy = (clientY - r.top) * (VH / r.height);
    const wx = g.cam.x + (sx - VW * 0.5) / g.cam.zoom;
    const wy = g.cam.y + (sy - VH * 0.5) / g.cam.zoom;
    return { wx, wy, c: Math.floor(wx / TILE), r: Math.floor(wy / TILE) };
  }

  function pickTruckAt(wx, wy) {
    let best = null, bestD = 26 / g.cam.zoom;
    for (const tr of g.trucks) {
      const d = Math.hypot(tr.x - wx, tr.y - wy);
      if (d < bestD) { bestD = d; best = tr; }
    }
    return best;
  }

  function onMouseDown(e) {
    if (!g || g.pausedModal || app.isModalOpen()) return;
    const pt = screenToWorld(e.clientX, e.clientY);
    if (e.button === 2 || g.toolGroup === "pan") {
      // Check if clicking a truck or building first
      const tr = e.button === 0 ? pickTruckAt(pt.wx, pt.wy) : null;
      if (tr) {
        g.selectedTruckId = tr.id;
        app.showToast(`Kamion #${tr.id}: ${CARGO_META[tr.cargo].name} -> útvonal kijelölve!`, "good", 2200);
        renderSide();
        return;
      }
      dragState = { mode: "pan", sx: e.clientX, sy: e.clientY, cx: g.cam.x, cy: g.cam.y, moved: false, c: pt.c, r: pt.r };
      return;
    }
    if (e.button === 0) {
      const tr = pickTruckAt(pt.wx, pt.wy);
      if (tr && g.toolGroup !== "bulldoze") {
        g.selectedTruckId = tr.id;
        app.showToast(`Kamion #${tr.id}: ${CARGO_META[tr.cargo].name} útvonal kijelölve!`, "good", 2200);
        renderSide();
        return;
      }
      dragState = { mode: "paint", lastKey: "" };
      applyToolAt(pt.c, pt.r);
    }
  }

  function onMouseMove(e) {
    if (!g) return;
    const pt = screenToWorld(e.clientX, e.clientY);
    g.hoverCell = pt.c >= 0 && pt.c < COLS && pt.r >= 0 && pt.r < ROWS ? { c: pt.c, r: pt.r } : null;
    if (!dragState) return;
    if (dragState.mode === "pan") {
      const cv = document.getElementById("log-canvas");
      const rect = cv.getBoundingClientRect();
      const dx = (e.clientX - dragState.sx) * (VW / rect.width);
      const dy = (e.clientY - dragState.sy) * (VH / rect.height);
      if (Math.hypot(dx, dy) > 5) dragState.moved = true;
      g.cam.x = Math.max(120, Math.min(WORLD_W - 120, dragState.cx - dx / g.cam.zoom));
      g.cam.y = Math.max(100, Math.min(WORLD_H - 100, dragState.cy - dy / g.cam.zoom));
    } else if (dragState.mode === "paint" && (g.toolGroup === "roads" || g.toolGroup === "bulldoze")) {
      const key = `${pt.c},${pt.r}`;
      if (key !== dragState.lastKey) {
        dragState.lastKey = key;
        applyToolAt(pt.c, pt.r, true);
      }
    }
  }

  function onMouseUp() {
    if (!g || !dragState) return;
    if (dragState.mode === "pan" && !dragState.moved) {
      const { c, r } = dragState;
      if (c >= 0 && c < COLS && r >= 0 && r < ROWS && g.blds[r][c]) {
        g.selectedCell = { c, r };
        g.selectedTruckId = null;
        renderSide();
      } else {
        g.selectedCell = null;
        g.selectedTruckId = null;
        renderSide();
      }
    }
    dragState = null;
  }

  function onWheel(e) {
    if (!g) return;
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? 1.1 : 0.9);
  }

  function onKeyDown(e) {
    if (!g || g.pausedModal || app.isModalOpen()) return;
    const k = e.key.toLowerCase();
    keys.add(k);
    if (k === " ") {
      e.preventDefault();
      g.simSpeed = g.simSpeed === 0 ? 1 : 0;
      syncSpeedBtns();
    } else if (k === "1") { g.toolGroup = "roads"; syncDockBtns(); renderSide(); }
    else if (k === "2") { g.toolGroup = "industry"; syncDockBtns(); renderSide(); }
    else if (k === "3") { g.toolGroup = "power"; syncDockBtns(); renderSide(); }
    else if (k === "4") { g.toolGroup = "traffic"; syncDockBtns(); renderSide(); }
    else if (k === "5") { g.toolGroup = "pan"; syncDockBtns(); renderSide(); }
    else if (k === "6") { g.toolGroup = "bulldoze"; syncDockBtns(); renderSide(); }
  }

  function onKeyUp(e) { keys.delete(e.key.toLowerCase()); }

  function addPopup(wx, wy, txt, col = "#fde047") {
    if (!g) return;
    g.popups.push({ x: wx, y: wy, txt, col, exp: performance.now() / 1000 + 1.25 });
  }

  function pushUndo(entry) {
    g.history.push(entry);
    if (g.history.length > 50) g.history.shift();
  }

  function undoLast() {
    if (!g || g.history.length === 0) return;
    const h = g.history.pop();
    if (h.kind === "road") {
      g.roads[h.r][h.c] = h.prev;
      g.money += h.cost;
    } else if (h.kind === "bld") {
      g.blds[h.r][h.c] = h.prev;
      g.money += h.cost;
    }
    app.playSfx("good");
    renderSide();
    updateHud();
  }

  async function requireTask(label, onPass) {
    if (!g || g.pausedModal) return;
    g.pausedModal = true;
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
        g.pausedModal = false;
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
          const jamSec = ws === 1 ? 4 : ws === 2 ? 7 : 10;
          g.brownoutUntil = performance.now() / 1000 + jamSec;
          app.showToast(`${ws}. hiba: -${loss} Ft és ${jamSec} mp hálózati zavar! (${res.explanation})`, "bad", 4200);
          renderSide();
          updateHud();
        }
      },
      () => {
        app.closeTaskModal(true);
        g.pausedModal = false;
        lastMs = performance.now();
      }
    );
  }

  function applyToolAt(c, r, fromDrag = false) {
    if (!g || c < 0 || c >= COLS || r < 0 || r >= ROWS) return;
    const terr = g.terrain[r][c];
    const exRoad = g.roads[r][c];
    const exBld = g.blds[r][c];

    if (g.toolGroup === "bulldoze") {
      if (exBld) {
        const sp = specById(exBld.type);
        const ref = sp ? Math.round(sp.cost * 0.5) : 0;
        g.money += ref;
        g.blds[r][c] = null;
        if (g.selectedCell && g.selectedCell.c === c && g.selectedCell.r === r) g.selectedCell = null;
        addPopup((c + 0.5) * TILE, (r + 0.5) * TILE, `+${ref} Ft`, "#fde047");
        app.playSfx("good");
      } else if (exRoad) {
        g.roads[r][c] = null;
        g.money += 10;
      }
      renderSide();
      updateHud();
      return;
    }

    if (g.toolGroup === "roads") {
      if (exRoad || exBld) return;
      const cost = terr === "water" ? 75 : 20;
      if (g.money < cost) {
        if (!fromDrag) app.showToast(`Kell ${cost} Ft az útépítéshez!`, "bad", 1800);
        return;
      }
      pushUndo({ kind: "road", c, r, prev: null, cost });
      g.money -= cost;
      g.roads[r][c] = { signal: false, express: false, load: 0 };
      app.playSfx("good");
      updateHud();
      renderSide();
      return;
    }

    if (g.toolGroup === "traffic") {
      const tid = g.subTool.traffic;
      const tSpec = TRAFFIC.find((t) => t.id === tid);
      if (!tSpec) return;
      if (tid === "hub") {
        if (exBld || exRoad || terr === "water") {
          app.showToast("A Diszpécser Központhoz üres szárazföldi mező kell!", "bad", 2000);
          return;
        }
        if (g.money < tSpec.cost) { app.showToast(`Kell ${tSpec.cost} Ft!`, "bad", 2000); return; }
        requireTask(`${tSpec.name} építése (${tSpec.cost} Ft)`, () => {
          if (g.money < tSpec.cost || g.blds[r][c]) return;
          g.money -= tSpec.cost;
          g.blds[r][c] = { type: "hub", lvl: 1, work: 0, inOre: 0, inCoal: 0, inSteel: 0, outBuf: 0, outKind: null };
          addPopup((c + 0.5) * TILE, (r + 0.5) * TILE, "Diszpécser +2 kocsi", "#38bdf8");
        });
        return;
      }
      if (!exRoad) {
        app.showToast(`${tSpec.name} csak meglévő Út mezőre tehető!`, "bad", 2100);
        return;
      }
      if (tid === "signal" && exRoad.signal) return;
      if (tid === "express" && exRoad.express) return;
      if (g.money < tSpec.cost) { app.showToast(`Kell ${tSpec.cost} Ft!`, "bad", 1900); return; }
      requireTask(`${tSpec.name} telepítése (${tSpec.cost} Ft)`, () => {
        if (g.money < tSpec.cost || !g.roads[r][c]) return;
        g.money -= tSpec.cost;
        if (tid === "signal") g.roads[r][c].signal = true;
        else g.roads[r][c].express = true;
        addPopup((c + 0.5) * TILE, (r + 0.5) * TILE, tSpec.name, "#4ade80");
      });
      return;
    }

    // Industry or Power
    if (exBld) {
      g.selectedCell = { c, r };
      renderSide();
      return;
    }
    if (exRoad || terr === "water") {
      app.showToast("Épületet csak szabad szárazföldre tudsz letenni!", "bad", 2000);
      return;
    }
    const pickId = g.toolGroup === "power" ? g.subTool.power : g.subTool.industry;
    const sp = specById(pickId);
    if (!sp) return;
    if (g.money < sp.cost) {
      app.showToast(`Nincs elég tőke! Kell: ${sp.cost} Ft`, "bad", 2000);
      return;
    }

    const doPlace = () => {
      if (g.money < sp.cost || g.blds[r][c]) return;
      pushUndo({ kind: "bld", c, r, prev: null, cost: sp.cost });
      g.money -= sp.cost;
      g.blds[r][c] = {
        type: sp.id,
        lvl: 1,
        work: 0,
        inOre: 0,
        inCoal: 0,
        inSteel: 0,
        outBuf: 0,
        outKind: sp.out || null,
      };
      g.selectedCell = { c, r };
      addPopup((c + 0.5) * TILE, (r + 0.5) * TILE, sp.name, "#4ade80");
      app.playSfx("good");
      renderSide();
      updateHud();
    };

    if (sp.gated) {
      requireTask(`${sp.name} építése (${sp.cost} Ft)`, doPlace);
    } else {
      doPlace();
    }
  }

  function upgradeBuilding(c, r) {
    const b = g.blds[r] && g.blds[r][c];
    if (!b || (b.lvl || 1) >= 5) return;
    const sp = specById(b.type);
    const nxt = (b.lvl || 1) + 1;
    const cost = Math.round(sp.cost * 0.85 * nxt);
    if (g.money < cost) { app.showToast(`Kell ${cost} Ft a fejlesztéshez!`, "bad", 2000); return; }
    requireTask(`${sp.name} fejlesztése Lv.${nxt}-re (${cost} Ft)`, () => {
      if (g.money < cost) return;
      g.money -= cost;
      b.lvl = nxt;
      addPopup((c + 0.5) * TILE, (r + 0.5) * TILE, `Lv.${nxt}!`, "#fde047");
    });
  }

  function buyGlobalUpgrade(key) {
    const upg = GLOBAL_UPGRADES.find((u) => u.key === key);
    if (!upg) return;
    const lv = g.levels[key];
    if (lv >= upg.max) return;
    const cost = Math.round(upg.base * Math.pow(1.85, lv - 1));
    if (g.money < cost) { app.showToast(`Kell ${cost} Ft!`, "bad", 2000); return; }
    requireTask(`${upg.name} fejlesztése Lv.${lv + 1}-re (${cost} Ft)`, () => {
      if (g.money < cost) return;
      g.money -= cost;
      g.levels[key] += 1;
      app.showToast(`${upg.name} Lv.${g.levels[key]} kész!`, "good", 2400);
    });
  }

  function solveForContract() {
    const bonus = Math.round(280 + g.shipments * 18);
    requireTask(`Logisztikai Szerződés (+${bonus} Ft)`, () => {
      g.money += bonus;
      app.showToast(`+${bonus} Ft állami logisztikai támogatás jóváírva!`, "good", 2500);
    });
  }

  function saveToLocal() {
    if (!g) return;
    try {
      const snap = {
        money: g.money,
        shipments: g.shipments,
        elapsed: g.elapsed,
        levels: g.levels,
        roads: g.roads,
        blds: g.blds,
        terrain: g.terrain,
      };
      window.localStorage.setItem("fla_logistics_save_v1", JSON.stringify(snap));
      app.showToast("Játékállás elmentve a böngészőbe!", "good", 2200);
    } catch {
      app.showToast("Mentés nem sikerült.", "bad", 2000);
    }
  }

  function loadFromLocal() {
    if (!g) return;
    try {
      const raw = window.localStorage.getItem("fla_logistics_save_v1");
      if (!raw) { app.showToast("Nincs még mentett állás.", "bad", 2000); return; }
      const snap = JSON.parse(raw);
      g.money = snap.money || 1000;
      g.shipments = snap.shipments || 0;
      g.elapsed = snap.elapsed || 0;
      g.levels = snap.levels || { truckSpd: 1, cargoCap: 1, prodSpd: 1 };
      g.roads = snap.roads;
      g.blds = snap.blds;
      if (snap.terrain) g.terrain = snap.terrain;
      g.trucks = [];
      g.selectedTruckId = null;
      app.showToast("Mentett hálózat betöltve!", "good", 2200);
      renderSide();
      updateHud();
    } catch {
      app.showToast("Hibás mentésadat.", "bad", 2000);
    }
  }

  // ---------- BFS SHORTEST ROAD PATHFINDING ----------
  const DIRS4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];

  function adjacentRoads(c, r) {
    const out = [];
    for (const [dc, dr] of DIRS4) {
      const nc = c + dc, nr = r + dr;
      if (nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS && g.roads[nr][nc]) out.push([nc, nr]);
    }
    return out;
  }

  function findRoadPath(srcC, srcR, acceptFn) {
    const starts = adjacentRoads(srcC, srcR);
    if (starts.length === 0) return null;
    const prev = new Map();
    const q = [];
    for (const [sc, sr] of starts) {
      const k = sr * COLS + sc;
      prev.set(k, -1);
      q.push(k);
    }
    let qi = 0;
    while (qi < q.length) {
      const cur = q[qi++];
      const cc = cur % COLS, cr = Math.floor(cur / COLS);
      // Check adjacent buildings for destination match
      for (const [dc, dr] of DIRS4) {
        const bc = cc + dc, br = cr + dr;
        if (bc < 0 || bc >= COLS || br < 0 || br >= ROWS) continue;
        if (bc === srcC && br === srcR) continue;
        const dst = g.blds[br][bc];
        if (dst && acceptFn(dst, bc, br)) {
          const path = [];
          let t = cur;
          while (t !== -1) {
            path.push({ c: t % COLS, r: Math.floor(t / COLS) });
            t = prev.get(t);
          }
          path.reverse();
          return { destC: bc, destR: br, path };
        }
      }
      // Step to neighbor road tiles
      for (const [dc, dr] of DIRS4) {
        const nc = cc + dc, nr = cr + dr;
        if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS || !g.roads[nr][nc]) continue;
        const nk = nr * COLS + nc;
        if (!prev.has(nk)) {
          prev.set(nk, cur);
          q.push(nk);
        }
      }
    }
    return null;
  }

  function step(realDt) {
    if (!g || g.pausedModal || app.isModalOpen()) return;
    const now = performance.now() / 1000;

    // Camera WASD works even while paused
    const panSpd = (360 / g.cam.zoom) * realDt;
    const dx = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
    const dy = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0);
    if (dx || dy) {
      g.cam.x = Math.max(120, Math.min(WORLD_W - 120, g.cam.x + dx * panSpd));
      g.cam.y = Math.max(100, Math.min(WORLD_H - 100, g.cam.y + dy * panSpd));
    }

    g.popups = g.popups.filter((pp) => pp.exp > now);

    if (g.simSpeed <= 0) return;
    const dt = realDt * g.simSpeed;
    g.elapsed += dt;

    const { prod, need } = calcPowerStats();
    const brownout = g.brownoutUntil > now;
    const powerEff = brownout ? 0.3 : (need === 0 ? 1.0 : Math.min(1.0, prod / Math.max(1, need)));
    const prodMult = (1 + (g.levels.prodSpd - 1) * 0.28) * Math.max(0.35, powerEff);

    let hubBonus = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (g.roads[r][c]) g.roads[r][c].load = 0;
        if (g.blds[r][c] && g.blds[r][c].type === "hub") hubBonus += 2;
      }
    }
    for (const tr of g.trucks) {
      const tc = Math.floor(tr.x / TILE), trr = Math.floor(tr.y / TILE);
      if (tc >= 0 && tc < COLS && trr >= 0 && trr < ROWS && g.roads[trr][tc]) {
        g.roads[trr][tc].load += 1;
      }
    }

    // Production + Truck Dispatch
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const b = g.blds[r][c];
        if (!b) continue;
        const lvBoost = 1 + ((b.lvl || 1) - 1) * 0.38;
        const terr = g.terrain[r][c];

        if (b.type === "mine") {
          const vein = terr === "iron_vein" ? 1.7 : 1.0;
          b.work += dt * 0.55 * lvBoost * vein * prodMult;
          if (b.work >= 1 && b.outBuf < 10) { b.work -= 1; b.outBuf += 1; }
        } else if (b.type === "quarry") {
          const vein = terr === "coal_vein" ? 1.7 : 1.0;
          b.work += dt * 0.55 * lvBoost * vein * prodMult;
          if (b.work >= 1 && b.outBuf < 10) { b.work -= 1; b.outBuf += 1; }
        } else if (b.type === "smelter" && b.inOre >= 1) {
          const coalBoost = b.inCoal >= 1 ? 1.45 : 1.0;
          b.work += dt * 0.72 * lvBoost * coalBoost * prodMult;
          if (b.work >= 1 && b.outBuf < 10) {
            b.work -= 1;
            b.inOre -= 1;
            if (b.inCoal >= 1) b.inCoal -= 1;
            b.outBuf += 1;
          }
        } else if (b.type === "factory" && b.inSteel >= 1) {
          b.work += dt * 0.68 * lvBoost * prodMult;
          if (b.work >= 1 && b.outBuf < 10) {
            b.work -= 1;
            b.inSteel -= 1;
            b.outBuf += 1;
          }
        }

        // Dispatch truck if outBuf > 0
        if (b.outBuf >= 1 && b.outKind) {
          const activeFromHere = g.trucks.filter((t) => t.srcC === c && t.srcR === r).length;
          const cap = 2 + Math.floor((b.lvl || 1) / 2) + hubBonus;
          if (activeFromHere < cap) {
            let route = null;
            if (b.outKind === "ore") {
              route = findRoadPath(c, r, (d) => d.type === "smelter" && d.inOre < 12)
                   || findRoadPath(c, r, (d) => d.type === "depot");
            } else if (b.outKind === "coal") {
              route = findRoadPath(c, r, (d) => d.type === "smelter" && d.inCoal < 12)
                   || findRoadPath(c, r, (d) => d.type === "depot");
            } else if (b.outKind === "steel") {
              route = findRoadPath(c, r, (d) => d.type === "factory" && d.inSteel < 12)
                   || findRoadPath(c, r, (d) => d.type === "depot");
            } else if (b.outKind === "goods") {
              route = findRoadPath(c, r, (d) => d.type === "depot");
            }
            if (route && route.path.length > 0) {
              b.outBuf -= 1;
              const p0 = route.path[0];
              g.trucks.push({
                id: g.nextTruckId++,
                cargo: b.outKind,
                srcC: c,
                srcR: r,
                destC: route.destC,
                destR: route.destR,
                path: route.path,
                idx: 0,
                x: (p0.c + 0.5) * TILE,
                y: (p0.r + 0.5) * TILE,
                ang: 0,
              });
            }
          }
        }
      }
    }

    // Move trucks
    const baseSpd = 98 * (1 + (g.levels.truckSpd - 1) * 0.22);
    const keep = [];
    for (const tr of g.trucks) {
      if (tr.idx >= tr.path.length) {
        // Deliver!
        const dst = g.blds[tr.destR] && g.blds[tr.destR][tr.destC];
        if (dst) {
          if (dst.type === "smelter") {
            if (tr.cargo === "ore") dst.inOre += 1;
            else if (tr.cargo === "coal") dst.inCoal += 1;
          } else if (dst.type === "factory") {
            if (tr.cargo === "steel") dst.inSteel += 1;
          } else if (dst.type === "depot") {
            const meta = CARGO_META[tr.cargo];
            const capMult = 1 + (g.levels.cargoCap - 1) * 0.35;
            const dBoost = 1 + ((dst.lvl || 1) - 1) * 0.25;
            const earn = Math.round(meta.val * capMult * dBoost);
            g.money += earn;
            g.shipments += 1;
            addPopup((tr.destC + 0.5) * TILE, tr.destR * TILE, `+${earn} Ft`, "#4ade80");
            if (g.shipments >= g.goalShipments && !g.won) {
              g.won = true;
              app.playSfx("win");
              document.getElementById("log-win-box").classList.remove("hidden");
            }
          }
        }
        if (g.selectedTruckId === tr.id) g.selectedTruckId = null;
        continue;
      }

      const tgtCell = tr.path[tr.idx];
      const rd = g.roads[tgtCell.r] && g.roads[tgtCell.r][tgtCell.c];
      if (!rd) {
        // Road bulldozed underneath
        if (g.selectedTruckId === tr.id) g.selectedTruckId = null;
        continue;
      }
      let tileMult = rd.express ? 1.85 : 1.0;
      if (rd.load >= 2) tileMult *= rd.signal ? 0.92 : 0.62;
      if (brownout) tileMult *= 0.5;

      const tx = (tgtCell.c + 0.5) * TILE, ty = (tgtCell.r + 0.5) * TILE;
      const vx = tx - tr.x, vy = ty - tr.y;
      const dist = Math.hypot(vx, vy);
      const stepDist = baseSpd * tileMult * dt;
      if (dist <= stepDist + 1) {
        tr.x = tx; tr.y = ty;
        tr.idx += 1;
      } else {
        tr.x += (vx / dist) * stepDist;
        tr.y += (vy / dist) * stepDist;
        tr.ang = Math.atan2(vy, vx);
      }
      keep.push(tr);
    }
    g.trucks = keep;

    g.tickHud += realDt;
    if (g.tickHud >= 0.25) {
      g.tickHud = 0;
      updateHud();
    }
  }

  function getLiveCoach() {
    if (!g) return { cls: "", title: "Súgó", text: "" };
    if (g.won) return { cls: "good", title: "Súgó — Kampány teljesítve!", text: "Elérted a 80 szállítmányt! Szabadon építhetsz nagyobb ipari hálózatot!" };
    const { prod, need } = calcPowerStats();
    if (g.trucks.length === 0 && g.shipments === 0) {
      return { cls: "warn", title: "Súgó — Kezdő lépés!", text: "Az Ércbánya (jobbra fent) és Kohó már áll! Húzz aszfaltutat [Út] a zöld Export Terminál (lent középen) felé, és azonnal elindulnak a kamionok!" };
    }
    if (need > prod) {
      return { cls: "warn", title: `Súgó — Kevés az Áram (${prod}/${need} MW)!`, text: "Lassabban mennek a gépek! Válts [Energia]-ra és építs Napelem-parkot vagy Szélerőművet (feladattal)!" };
    }
    if (g.selectedTruckId) {
      return { cls: "good", title: "Súgó — Kamion útvonala aktív", text: "A kijelölt kamion fénylő sávon mutatja, honnan hová szállít. Jelzőlámpával és Gyorsforgalmi aszfalttal gyorsíthatod!" };
    }
    let depCount = 0, facCount = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const b = g.blds[r][c];
        if (!b) continue;
        if (b.type === "depot") depCount++;
        if (b.type === "factory") facCount++;
      }
    }
    if (depCount === 0) {
      return { cls: "warn", title: "Súgó — Nincs Export Terminál!", text: "Építs [Ipar -> Export Terminál]-t és kösd össze úttal, különben nincs hová eladni a termékeket!" };
    }
    if (facCount === 0 && g.money >= 680) {
      return { cls: "good", title: "Súgó — Gépgyár elérhető!", text: "Építs [Ipar -> Gépgyár]-at a Kohó mellé: az Acélból 245 Ft-os Ipari Árut gyárt!" };
    }
    return { cls: "", title: "Súgó — Mit csinálj?", text: "Kösd össze a Bányákat -> Kohót -> Gépgyárat -> Export Terminált utakkal! Kattints bármelyik kamionra az útvonalához, vagy fejlesztésekre jobbra!" };
  }

  function updateCoachDom() {
    const el = document.getElementById("log-coach");
    if (!el || !g) return;
    const c = getLiveCoach();
    el.className = `live-coach ${c.cls}`;
    el.innerHTML = `<strong>${c.title}</strong><span>${c.text}</span>`;
  }

  function updateHud() {
    if (!g) return;
    const mm = String(Math.floor(g.elapsed / 60)).padStart(2, "0");
    const ss = String(Math.floor(g.elapsed % 60)).padStart(2, "0");
    const { prod, need } = calcPowerStats();
    document.getElementById("log-time").textContent = `${mm}:${ss}`;
    document.getElementById("log-money").textContent = `Tőke: ${Math.floor(g.money).toLocaleString("hu-HU")} Ft`;
    document.getElementById("log-sites").textContent = `Épületek: ${countSites()}`;
    document.getElementById("log-power").textContent = `Áram: ${prod} / ${need} MW`;
    document.getElementById("log-ship").textContent = `Szállítmány: ${g.shipments} / ${g.goalShipments}`;
    updateCoachDom();
  }

  function renderSide() {
    if (!g) return;
    const side = document.getElementById("log-side");
    side.innerHTML = "";

    const coach = document.createElement("div");
    coach.id = "log-coach";
    side.appendChild(coach);
    updateCoachDom();

    // Selected Building or Selected Truck card
    if (g.selectedCell) {
      const { c, r } = g.selectedCell;
      const b = g.blds[r] && g.blds[r][c];
      if (b) {
        const sp = specById(b.type);
        const lv = b.lvl || 1;
        const cost = Math.round(sp.cost * 0.85 * (lv + 1));
        const card = document.createElement("div");
        card.className = "ty-sec";
        card.style.borderColor = "#fbbf24";
        card.innerHTML = `<h4>Kijelölt: ${sp.name} (Lv.${lv}/5)</h4>` +
          `<div style="font-size:11.5px; color:#cbd5e1; margin-bottom:5px;">${sp.desc}<br>Raktár: Érc ${b.inOre} | Szén ${b.inCoal} | Acél ${b.inSteel} | Kész ${b.outBuf}</div>`;
        const up = document.createElement("button");
        up.className = "btn warn full sm";
        up.disabled = lv >= 5;
        up.textContent = lv >= 5 ? "Maximális szint (Lv.5)" : `Fejlesztés Lv.${lv + 1} (${cost} Ft — Feladat)`;
        up.onclick = () => upgradeBuilding(c, r);
        card.appendChild(up);
        side.appendChild(card);
      }
    } else if (g.selectedTruckId) {
      const tr = g.trucks.find((t) => t.id === g.selectedTruckId);
      if (tr) {
        const card = document.createElement("div");
        card.className = "ty-sec";
        card.style.borderColor = "#38bdf8";
        card.innerHTML = `<h4>Kamion #${tr.id}</h4><div style="font-size:12px; color:#e0f2fe;">Rakomány: <b>${CARGO_META[tr.cargo].name}</b><br>Hátralévő útszakasz: ${Math.max(0, tr.path.length - tr.idx)} mező</div>`;
        side.appendChild(card);
      }
    }

    // Active Category Palette
    const pal = document.createElement("div");
    pal.className = "ty-sec";
    if (g.toolGroup === "roads") {
      pal.innerHTML = `<h4>Útépítés (Roads)</h4><div style="font-size:12px; color:#e2e8f0;">Kattints és húzd az egeret a zöld mezőn utak építéséhez (<b>20 Ft/mező</b>). Kék folyó felett automatikusan <b>Híd</b> épül (<b>75 Ft</b>).</div>`;
    } else if (g.toolGroup === "industry") {
      pal.innerHTML = `<h4>Ipar — Épületek választása</h4>`;
      INDUSTRY.forEach((it) => {
        const act = g.subTool.industry === it.id;
        const b = document.createElement("button");
        b.className = `btn sm full shop-btn-col ${act ? "primary" : ""}`;
        b.style.marginBottom = "4px";
        b.innerHTML = `<span class="shop-btn-top"><span>${it.name}${it.gated ? " (Feladat)" : ""}</span><span>${it.cost} Ft · ${it.mw} MW</span></span><span class="shop-btn-desc">${it.desc}</span>`;
        b.onclick = () => { g.subTool.industry = it.id; renderSide(); };
        pal.appendChild(b);
      });
    } else if (g.toolGroup === "power") {
      pal.innerHTML = `<h4>Energia Hálózat (MW — Feladattal)</h4>`;
      POWER.forEach((it) => {
        const act = g.subTool.power === it.id;
        const b = document.createElement("button");
        b.className = `btn sm full shop-btn-col ${act ? "primary" : ""}`;
        b.style.marginBottom = "4px";
        b.innerHTML = `<span class="shop-btn-top"><span>${it.name}</span><span>${it.cost} Ft</span></span><span class="shop-btn-desc">${it.desc}</span>`;
        b.onclick = () => { g.subTool.power = it.id; renderSide(); };
        pal.appendChild(b);
      });
    } else if (g.toolGroup === "traffic") {
      pal.innerHTML = `<h4>Forgalomirányítás (Feladattal)</h4>`;
      TRAFFIC.forEach((it) => {
        const act = g.subTool.traffic === it.id;
        const b = document.createElement("button");
        b.className = `btn sm full shop-btn-col ${act ? "primary" : ""}`;
        b.style.marginBottom = "4px";
        b.innerHTML = `<span class="shop-btn-top"><span>${it.name}</span><span>${it.cost} Ft</span></span><span class="shop-btn-desc">${it.desc}</span>`;
        b.onclick = () => { g.subTool.traffic = it.id; renderSide(); };
        pal.appendChild(b);
      });
    } else if (g.toolGroup === "pan") {
      pal.innerHTML = `<h4>Mozgatás & Vizsgálat</h4><div style="font-size:12px; color:#e2e8f0;">Húzd az egeret a térkép mozgatásához, kattints egy <b>kamionra</b> az útvonala kiemeléséhez, vagy egy <b>épületre</b> a fejlesztéshez!</div>`;
    } else {
      pal.innerHTML = `<h4>Bontás (Bulldoze)</h4><div style="font-size:12px; color:#fca5a5;">Kattints vagy húzd el az utakon/épületeken a lebontáshoz (50% pénzvisszatérítés).</div>`;
    }
    side.appendChild(pal);

    // Global Logistics Upgrades (strictly task-gated!)
    const upBox = document.createElement("div");
    upBox.className = "ty-sec";
    upBox.innerHTML = `<h4>Flotta & Hálózat Fejlesztések (Feladattal)</h4>`;
    GLOBAL_UPGRADES.forEach((u) => {
      const lv = g.levels[u.key];
      const cost = Math.round(u.base * Math.pow(1.85, lv - 1));
      const b = document.createElement("button");
      b.className = "btn sm full shop-btn-col";
      b.style.marginBottom = "4px";
      b.disabled = lv >= u.max;
      b.innerHTML = `<span class="shop-btn-top"><span>${u.name} Lv.${lv}/${u.max}</span><span>${lv >= u.max ? "MAX" : cost + " Ft"}</span></span><span class="shop-btn-desc">${u.desc}</span>`;
      b.onclick = () => buyGlobalUpgrade(u.key);
      upBox.appendChild(b);
    });
    side.appendChild(upBox);

    const leg = document.createElement("details");
    leg.className = "ty-sec sugo-details";
    leg.innerHTML = `<summary>Mi mire való? (Gyártási lánc)</summary><ul>` +
      `<li><b>1. Lánc:</b> Ércbánya (32 Ft) -> Kohó (Acélrúd, 95 Ft) -> Gépgyár (Ipari Áru, 245 Ft) -> Export Terminál.</li>` +
      `<li><b>2. Energia:</b> Ha Áram termelt &lt; igényelt MW, minden gyár lelassul. Építs Napelemet / Szélerőművet!</li>` +
      `<li><b>3. Forgalom:</b> Sok kamionnál torlódás alakul ki — tégy Jelzőlámpát a csomópontokra vagy Gyorsforgalmi Aszfaltot!</li>` +
      `</ul>`;
    side.appendChild(leg);
  }

  // ---------- CRISP PIXEL-INSPIRED TOP-DOWN RENDERER ----------
  function drawBuilding(ctx, x, y, b, now) {
    const pad = 3, w = TILE - pad * 2, h = TILE - pad * 2;
    const bx = x + pad, by = y + pad;

    // Pad concrete slab + shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
    ctx.fillRect(bx + 2, by + 3, w, h);
    ctx.fillStyle = "#64748b";
    ctx.fillRect(bx, by, w, h);
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, by, w, h);

    if (b.type === "mine") {
      ctx.fillStyle = "#92400e";
      ctx.fillRect(bx + 4, by + 4, w - 8, h - 8);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(bx + 8, by + 8, 12, 12);
      ctx.fillStyle = "#1e293b";
      ctx.beginPath(); ctx.arc(bx + w * 0.68, by + h * 0.62, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(bx + 6, by + 24, 14, 5);
    } else if (b.type === "quarry") {
      ctx.fillStyle = "#334155";
      ctx.fillRect(bx + 4, by + 4, w - 8, h - 8);
      ctx.fillStyle = "#0f172a";
      ctx.beginPath(); ctx.arc(bx + w * 0.5, by + h * 0.52, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(bx + 6, by + 6, 9, 9);
    } else if (b.type === "smelter") {
      ctx.fillStyle = "#7c2d12";
      ctx.fillRect(bx + 3, by + 3, w - 6, h - 6);
      ctx.fillStyle = "#fb923c";
      ctx.fillRect(bx + 7, by + 18, 13, 12);
      ctx.fillStyle = Math.floor(now * 5) % 2 === 0 ? "#fde047" : "#f97316";
      ctx.beginPath(); ctx.arc(bx + 13, by + 24, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#1e293b";
      ctx.beginPath(); ctx.arc(bx + w - 10, by + 11, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(bx + w - 10, by + 23, 5, 0, Math.PI * 2); ctx.fill();
    } else if (b.type === "factory") {
      ctx.fillStyle = "#1e3a8a";
      ctx.fillRect(bx + 3, by + 3, w - 6, h - 6);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(bx + 6, by + 7, w - 12, 8);
      ctx.fillStyle = "#93c5fd";
      ctx.fillRect(bx + 6, by + 19, 12, 12);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(bx + 22, by + 21, 10, 9);
    } else if (b.type === "depot") {
      ctx.fillStyle = "#14532d";
      ctx.fillRect(bx + 3, by + 3, w - 6, h - 6);
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(bx + 6, by + 6, w - 12, 10);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(bx + 7, by + 20, 8, 11);
      ctx.fillStyle = "#f87171";
      ctx.fillRect(bx + 19, by + 20, 8, 11);
    } else if (b.type === "solar") {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(bx + 3, by + 3, w - 6, h - 6);
      for (let py = 0; py < 2; py++) {
        for (let px = 0; px < 3; px++) {
          ctx.fillStyle = "#2563eb";
          ctx.fillRect(bx + 5 + px * 10, by + 6 + py * 14, 8, 11);
          ctx.strokeStyle = "#93c5fd"; ctx.lineWidth = 0.7;
          ctx.strokeRect(bx + 5 + px * 10, by + 6 + py * 14, 8, 11);
        }
      }
    } else if (b.type === "wind") {
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(bx + 4, by + 4, w - 8, h - 8);
      const cx = bx + w * 0.5, cy = by + h * 0.5;
      ctx.fillStyle = "#0ea5e9";
      ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 2.6;
      for (let k = 0; k < 3; k++) {
        const a = now * 3.2 + (k * Math.PI * 2) / 3;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14); ctx.stroke();
      }
    } else if (b.type === "reactor") {
      ctx.fillStyle = "#4c1d95";
      ctx.fillRect(bx + 3, by + 3, w - 6, h - 6);
      ctx.fillStyle = "#c084fc";
      ctx.beginPath(); ctx.arc(bx + w * 0.5, by + h * 0.5, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fde047";
      ctx.beginPath(); ctx.arc(bx + w * 0.5, by + h * 0.5, 5, 0, Math.PI * 2); ctx.fill();
    } else if (b.type === "hub") {
      ctx.fillStyle = "#0e7490";
      ctx.fillRect(bx + 3, by + 3, w - 6, h - 6);
      ctx.fillStyle = "#67e8f9";
      ctx.fillRect(bx + 8, by + 8, w - 16, h - 16);
    }

    if ((b.lvl || 1) > 1) {
      ctx.fillStyle = "#fde047";
      ctx.font = "900 10px system-ui";
      ctx.textAlign = "right";
      ctx.fillText(`L${b.lvl}`, bx + w - 2, by + 10);
    }
    if (b.outBuf > 0) {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(bx + 2, by + h - 11, 14, 10);
      ctx.fillStyle = "#4ade80";
      ctx.font = "900 9px system-ui";
      ctx.textAlign = "center";
      ctx.fillText(String(b.outBuf), bx + 9, by + h - 3);
    }
  }

  function draw() {
    if (!g) return;
    const cv = document.getElementById("log-canvas");
    const ctx = cv.getContext("2d");
    const now = performance.now() / 1000;

    ctx.fillStyle = "#8bc34a";
    ctx.fillRect(0, 0, VW, VH);

    ctx.save();
    ctx.translate(VW * 0.5, VH * 0.5);
    ctx.scale(g.cam.zoom, g.cam.zoom);
    ctx.translate(-g.cam.x, -g.cam.y);

    // 1. Terrain tiles
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = c * TILE, y = r * TILE;
        const t = g.terrain[r][c];
        if (t === "water") {
          ctx.fillStyle = "#d9c793";
          ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = "#0284c7";
          ctx.fillRect(x + 2, y, TILE - 4, TILE);
          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(x + 6, y + ((Math.floor(now * 6) + r * 7) % 24), TILE - 14, 5);
        } else if (t === "iron_vein") {
          ctx.fillStyle = "#84b942";
          ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = "#926239";
          ctx.fillRect(x + 4, y + 6, TILE - 8, TILE - 12);
          ctx.fillStyle = "#f59e0b";
          ctx.fillRect(x + 12, y + 14, 8, 6);
          ctx.fillRect(x + 25, y + 24, 7, 5);
        } else if (t === "coal_vein") {
          ctx.fillStyle = "#84b942";
          ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = "#475569";
          ctx.fillRect(x + 5, y + 5, TILE - 10, TILE - 10);
          ctx.fillStyle = "#1e293b";
          ctx.fillRect(x + 12, y + 12, 9, 8);
          ctx.fillRect(x + 24, y + 22, 8, 7);
        } else {
          ctx.fillStyle = (c + r) % 2 === 0 ? "#95cb4c" : "#8ec545";
          ctx.fillRect(x, y, TILE, TILE);
        }
        ctx.strokeStyle = "rgba(0,0,0,0.06)";
        ctx.lineWidth = 0.7;
        ctx.strokeRect(x, y, TILE, TILE);
      }
    }

    // 2. Meadow trees & flowers
    for (const d of g.decor) {
      if (g.roads[d.r][d.c] || g.blds[d.r][d.c]) continue;
      const x = (d.c + 0.5) * TILE, y = (d.r + 0.5) * TILE;
      if (d.kind === "tree") {
        ctx.fillStyle = "rgba(0,0,0,0.18)";
        ctx.beginPath(); ctx.arc(x + 2, y + 4, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#15803d";
        ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#4ade80";
        ctx.beginPath(); ctx.arc(x - 3, y - 3, 5, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = "#fde047";
        ctx.fillRect(x - 5, y - 3, 3, 3);
        ctx.fillStyle = "#f87171";
        ctx.fillRect(x + 3, y + 4, 3, 3);
      }
    }

    // 3. Asphalt Roads + Bridges + Lane Markings + Traffic Signals
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const rd = g.roads[r][c];
        if (!rd) continue;
        const x = c * TILE, y = r * TILE, cx = x + TILE * 0.5, cy = y + TILE * 0.5;
        const m = roadMask(c, r);
        const rw = 26;
        const isBridge = g.terrain[r][c] === "water";

        if (isBridge) {
          ctx.fillStyle = "#94a3b8";
          ctx.fillRect(x, y + 4, TILE, TILE - 8);
        }
        ctx.fillStyle = rd.express ? "#1e293b" : "#334155";
        ctx.fillRect(cx - rw * 0.5, cy - rw * 0.5, rw, rw);
        if (m & 1) ctx.fillRect(cx - rw * 0.5, y, rw, TILE * 0.5);
        if (m & 2) ctx.fillRect(cx, cy - rw * 0.5, TILE * 0.5, rw);
        if (m & 4) ctx.fillRect(cx - rw * 0.5, cy, rw, TILE * 0.5);
        if (m & 8) ctx.fillRect(x, cy - rw * 0.5, TILE * 0.5, rw);

        // White dashed center markings
        ctx.strokeStyle = rd.express ? "#fde047" : "#f8fafc";
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        if (m & 1) { ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx, cy); ctx.stroke(); }
        if (m & 4) { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, y + TILE); ctx.stroke(); }
        if (m & 2) { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x + TILE, cy); ctx.stroke(); }
        if (m & 8) { ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(cx, cy); ctx.stroke(); }
        ctx.setLineDash([]);

        if (rd.load >= 3) {
          ctx.fillStyle = "rgba(239, 68, 68, 0.36)";
          ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
        }
        if (rd.signal) {
          ctx.fillStyle = "#0f172a";
          ctx.fillRect(x + 2, y + 2, 10, 18);
          const greenNS = Math.floor(now * 1.2) % 2 === 0;
          ctx.fillStyle = greenNS ? "#22c55e" : "#ef4444";
          ctx.fillRect(x + 4, y + 4, 6, 6);
          ctx.fillStyle = greenNS ? "#ef4444" : "#22c55e";
          ctx.fillRect(x + 4, y + 12, 6, 6);
        }
      }
    }

    // 4. Buildings
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const b = g.blds[r][c];
        if (b) drawBuilding(ctx, c * TILE, r * TILE, b, now);
      }
    }

    // Selected building highlight
    if (g.selectedCell) {
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 3;
      ctx.strokeRect(g.selectedCell.c * TILE + 1, g.selectedCell.r * TILE + 1, TILE - 2, TILE - 2);
    }

    // 5. Highlight Selected Truck Route!
    if (g.selectedTruckId) {
      const tr = g.trucks.find((t) => t.id === g.selectedTruckId);
      if (tr && tr.path.length > 0) {
        ctx.save();
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 5;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -now * 40;
        ctx.beginPath();
        ctx.moveTo(tr.x, tr.y);
        for (let i = tr.idx; i < tr.path.length; i++) {
          ctx.lineTo((tr.path[i].c + 0.5) * TILE, (tr.path[i].r + 0.5) * TILE);
        }
        ctx.lineTo((tr.destC + 0.5) * TILE, (tr.destR + 0.5) * TILE);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 6. Animated Trucks
    for (const tr of g.trucks) {
      const sel = tr.id === g.selectedTruckId;
      ctx.save();
      ctx.translate(tr.x, tr.y);
      ctx.rotate(tr.ang);
      if (sel) {
        ctx.fillStyle = "rgba(56, 189, 248, 0.45)";
        ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.fillRect(-9, -4, 18, 10);
      ctx.fillStyle = CARGO_META[tr.cargo].col;
      ctx.fillRect(-9, -5, 11, 10);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(2, -4.5, 6, 9);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(4, -3, 3, 6);
      ctx.restore();
    }

    // 7. Hover preview
    if (g.hoverCell) {
      const hc = g.hoverCell;
      ctx.strokeStyle = g.toolGroup === "bulldoze" ? "#ef4444" : "#38bdf8";
      ctx.lineWidth = 2;
      ctx.strokeRect(hc.c * TILE + 2, hc.r * TILE + 2, TILE - 4, TILE - 4);
    }

    // 8. Popups
    for (const pp of g.popups) {
      ctx.fillStyle = pp.col;
      ctx.font = "900 13px system-ui";
      ctx.textAlign = "center";
      ctx.fillText(pp.txt, pp.x, pp.y - (1.25 - (pp.exp - now)) * 18);
    }

    ctx.restore();

    // Top-left live Súgó pill + Pause banner
    const coach = getLiveCoach();
    ctx.font = "700 11.5px system-ui";
    const cTxt = `Súgó: ${coach.text}`;
    const cW = Math.min(VW - 24, Math.max(360, ctx.measureText(cTxt).width + 20));
    ctx.fillStyle = "rgba(9, 15, 29, 0.86)";
    ctx.fillRect(12, 12, cW, 26);
    ctx.strokeStyle = coach.cls === "good" ? "#4ade80" : coach.cls === "warn" ? "#fbbf24" : "#38bdf8";
    ctx.lineWidth = 1.4;
    ctx.strokeRect(12, 12, cW, 26);
    ctx.fillStyle = "#fde68a";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(cTxt, 20, 25);

    if (g.simSpeed === 0) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.fillRect(VW * 0.5 - 110, 12, 220, 26);
      ctx.strokeStyle = "#fbbf24"; ctx.strokeRect(VW * 0.5 - 110, 12, 220, 26);
      ctx.fillStyle = "#fef08a"; ctx.textAlign = "center";
      ctx.fillText("SZÜNETELTETVE [Space]", VW * 0.5, 25);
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

  return { start, stop };
})();
