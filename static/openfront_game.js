// OpenFront.io-style Real-Time Territory Conquest, Trade, Naval & Nuclear Strategy Game (Task-Gated)
window.OpenFrontGame = (() => {
  const VW = 1160;
  const VH = 660;
  const COLS = 64;
  const ROWS = 40;
  const TILE = 18; // 1152 x 720 world grid (zoom & pan supported)
  const WORLD_W = COLS * TILE;
  const WORLD_H = ROWS * TILE;

  const BUILDINGS = [
    { id: "city",    name: "Város",            cost: 240,  short: "V",  col: "#fbbf24", desc: "+450 max katonaszám és folyamatos aranybevétel." },
    { id: "port",    name: "Kikötő (Partra)",  cost: 300,  short: "K",  col: "#38bdf8", desc: "Kereskedőhajókat indít (+Arany) és tengeri partraszállást enged!" },
    { id: "fort",    name: "Erődítmény",       cost: 210,  short: "E",  col: "#cbd5e1", desc: "+80% védelmi erő 4 mezős körzetben a támadókkal szemben." },
    { id: "sam",     name: "SAM Légvédelem",   cost: 460,  short: "S",  col: "#4ade80", desc: "Elfogja a közelítő ellenséges atom- és hidrogénbombákat!" },
    { id: "silo",    name: "Rakétasiló",       cost: 720,  short: "R",  col: "#f87171", desc: "Atombomba, Hidrogénbomba és MIRV indításához kötelező." },
    { id: "warship", name: "Hadiflotta (Víz)", cost: 360,  short: "H",  col: "#60a5fa", desc: "Járőrözik a tengeren és lövi a part menti ellenséges csapatokat." },
  ];

  const NUKES = [
    { id: "atom",  name: "Atombomba",     cost: 650,  rad: 4.2, count: 1, col: "#fb923c", desc: "Nagy helyi pusztítás: megsemmisíti az épületeket és seregeket." },
    { id: "hydro", name: "Hidrogénbomba", cost: 1450, rad: 7.0, count: 1, col: "#ef4444", desc: "Hatalmas robbanási sugár: egész régiókat söpör el!" },
    { id: "mirv",  name: "MIRV Csapás",   cost: 2900, rad: 4.5, count: 4, col: "#c084fc", desc: "4 szétváló robbanófej egyszerre a nagy birodalmak ellen!" },
  ];

  const AI_PRESETS = [
    { name: "Vörös Kánátus",   fill: "rgba(239, 68, 68, 0.56)",  edge: "#ef4444", solid: "#dc2626" },
    { name: "Arany Köztársaság",fill: "rgba(234, 179, 8, 0.56)",  edge: "#facc15", solid: "#ca8a04" },
    { name: "Lila Birodalom",  fill: "rgba(168, 85, 247, 0.56)", edge: "#c084fc", solid: "#9333ea" },
    { name: "Narancs Liga",    fill: "rgba(249, 115, 22, 0.56)", edge: "#fb923c", solid: "#ea580c" },
    { name: "Türkiz Flotta",   fill: "rgba(20, 184, 166, 0.56)", edge: "#2dd4bf", solid: "#0d9488" },
    { name: "Rózsaszín Paktum",fill: "rgba(236, 72, 153, 0.56)", edge: "#f472b6", solid: "#db2777" },
    { name: "Acél Észak",      fill: "rgba(100, 116, 139, 0.62)",edge: "#cbd5e1", solid: "#475569" },
  ];

  const DIRS4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];

  let g = null;
  let rafId = null;
  let lastMs = 0;
  let keys = new Set();
  let app = null;
  let dragState = null;

  function makeContinentMap() {
    // Smooth procedural continents + archipelago + central inland sea + mountain ranges
    const seeds = Array.from({ length: 18 }, () => ({
      x: 8 + Math.random() * (COLS - 16),
      y: 6 + Math.random() * (ROWS - 12),
      rx: 6 + Math.random() * 11,
      ry: 5 + Math.random() * 8,
      w: 0.7 + Math.random() * 0.6,
    }));
    const mtnSeeds = Array.from({ length: 10 }, () => ({
      x: 6 + Math.random() * (COLS - 12),
      y: 5 + Math.random() * (ROWS - 10),
      r: 2.2 + Math.random() * 2.8,
    }));

    const terrain = new Uint8Array(COLS * ROWS); // 0=water, 1=plains, 2=highland, 3=mountain, 4=fallout
    let landTotal = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        // Keep 2-cell ocean rim on outer edges for clean naval flanks
        if (c <= 1 || c >= COLS - 2 || r <= 1 || r >= ROWS - 2) {
          terrain[r * COLS + c] = 0;
          continue;
        }
        let h = 0;
        for (const s of seeds) {
          const dx = (c - s.x) / s.rx, dy = (r - s.y) / s.ry;
          const d2 = dx * dx + dy * dy;
          if (d2 < 1.3) h += (1.3 - d2) * s.w;
        }
        if (h < 0.78) {
          terrain[r * COLS + c] = 0;
        } else {
          let mh = 0;
          for (const m of mtnSeeds) {
            const d = Math.hypot(c - m.x, r - m.y);
            if (d < m.r) mh += (1 - d / m.r);
          }
          if (mh > 0.72) terrain[r * COLS + c] = 3;
          else if (h < 1.15 || mh > 0.35) terrain[r * COLS + c] = 2;
          else terrain[r * COLS + c] = 1;
          landTotal += 1;
        }
      }
    }
    return { terrain, landTotal: Math.max(1, landTotal) };
  }

  function isCoastal(c, r) {
    if (g.terrain[r * COLS + c] === 0) return false;
    for (const [dc, dr] of DIRS4) {
      const nc = c + dc, nr = r + dr;
      if (nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS && g.terrain[nr * COLS + nc] === 0) return true;
    }
    return false;
  }

  function recomputeNationStats() {
    for (const nat of g.nations) {
      nat.cells = 0;
      nat.cities = 0;
      nat.ports = 0;
      nat.silos = 0;
      nat.sams = 0;
      nat.forts = 0;
    }
    for (let i = 0; i < COLS * ROWS; i++) {
      const o = g.owner[i];
      if (o >= 0 && g.nations[o]) g.nations[o].cells += 1;
    }
    for (const b of g.buildings) {
      const nat = g.nations[b.owner];
      if (!nat) continue;
      if (b.type === "city") nat.cities += 1;
      else if (b.type === "port") nat.ports += 1;
      else if (b.type === "silo") nat.silos += 1;
      else if (b.type === "sam") nat.sams += 1;
      else if (b.type === "fort") nat.forts += 1;
    }
    for (const nat of g.nations) {
      nat.maxTroops = Math.max(200, nat.cells * 16 + nat.cities * 450);
      if (nat.troops > nat.maxTroops) nat.troops = nat.maxTroops;
      if (nat.alive && nat.cells === 0) {
        nat.alive = false;
      }
    }
  }

  function claimRadius(natId, cx, cy, rad) {
    for (let r = Math.max(0, Math.floor(cy - rad)); r <= Math.min(ROWS - 1, Math.ceil(cy + rad)); r++) {
      for (let c = Math.max(0, Math.floor(cx - rad)); c <= Math.min(COLS - 1, Math.ceil(cx + rad)); c++) {
        const idx = r * COLS + c;
        if (g.terrain[idx] > 0 && Math.hypot(c - cx, r - cy) <= rad && g.owner[idx] === -1) {
          g.owner[idx] = natId;
        }
      }
    }
  }

  function spawnAiNations(avoidC, avoidR) {
    let spawned = 0;
    let tries = 0;
    while (spawned < AI_PRESETS.length && tries < 240) {
      tries++;
      const c = 4 + Math.floor(Math.random() * (COLS - 8));
      const r = 4 + Math.floor(Math.random() * (ROWS - 8));
      const idx = r * COLS + c;
      if (g.terrain[idx] === 0 || g.terrain[idx] === 3) continue;
      if (Math.hypot(c - avoidC, r - avoidR) < 11) continue;
      let tooClose = false;
      for (let k = 1; k < g.nations.length; k++) {
        if (Math.hypot(c - g.nations[k].homeC, r - g.nations[k].homeR) < 10) { tooClose = true; break; }
      }
      if (tooClose) continue;
      const p = AI_PRESETS[spawned];
      const id = g.nations.length;
      g.nations.push({
        id, name: p.name, isPlayer: false,
        fill: p.fill, edge: p.edge, solid: p.solid,
        troops: 260, maxTroops: 900, gold: 320,
        cells: 0, cities: 1, ports: 0, silos: 0, sams: 0, forts: 0,
        homeC: c, homeR: r, alive: true, alliedUntil: 0,
      });
      claimRadius(id, c, r, 1.8);
      g.buildings.push({ type: "city", owner: id, c, r });
      spawned++;
    }
    recomputeNationStats();
  }

  function start(_opts, appHooks) {
    stop();
    app = appHooks;
    const { terrain, landTotal } = makeContinentMap();
    const owner = new Int16Array(COLS * ROWS);
    owner.fill(-1);

    const nations = [
      {
        id: 0, name: "Te (Kék Birodalom)", isPlayer: true,
        fill: "rgba(37, 99, 235, 0.58)", edge: "#38bdf8", solid: "#2563eb",
        troops: 450, maxTroops: 1200, gold: 480,
        cells: 0, cities: 0, ports: 0, silos: 0, sams: 0, forts: 0,
        homeC: -1, homeR: -1, alive: true, traitorUntil: 0,
      },
    ];

    g = {
      phase: "spawn", // "spawn" | "play" | "won" | "lost"
      elapsed: 0,
      simSpeed: 1,
      attackPct: 35,
      mode: "expand", // "expand" | "build" | "nuke"
      selectedBuild: "city",
      selectedNuke: "atom",
      terrain,
      landTotal,
      owner,
      nations,
      buildings: [],
      waves: [],
      boats: [],
      ships: [], // trade ships + patrolling warships
      missiles: [],
      explosions: [],
      popups: [],
      cam: { x: WORLD_W * 0.5, y: WORLD_H * 0.5, zoom: 1.0 },
      hoverCell: null,
      wrongStreak: 0,
      lastTaskId: null,
      pausedModal: false,
      tickAi: 0,
      tickHud: 0,
    };

    keys.clear();
    dragState = null;

    const cv = document.getElementById("of-canvas");
    cv.onmousedown = onMouseDown;
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    cv.onwheel = onWheel;
    cv.oncontextmenu = (e) => e.preventDefault();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onWindowBlur);

    document.getElementById("of-win-box").classList.add("hidden");
    document.getElementById("of-bonus-btn").onclick = solveForSupply;
    const slider = document.getElementById("of-ratio-slider");
    slider.value = String(g.attackPct);
    slider.oninput = () => {
      if (!g) return;
      g.attackPct = Number(slider.value);
      document.getElementById("of-ratio-val").textContent = `${g.attackPct}%`;
    };
    document.getElementById("of-ratio-val").textContent = `${g.attackPct}%`;

    const autoSpawnBtn = document.getElementById("of-autospawn-btn");
    autoSpawnBtn.classList.remove("hidden");
    autoSpawnBtn.onclick = quickSpawn;

    [0, 1, 2].forEach((spd) => {
      const b = document.getElementById(`of-spd-${spd}`);
      if (b) b.onclick = () => { if (!g) return; g.simSpeed = spd; syncSpeedBtns(); };
    });

    syncSpeedBtns();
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
    const cv = document.getElementById("of-canvas");
    if (cv) {
      cv.onmousedown = null;
      cv.onwheel = null;
      cv.oncontextmenu = null;
    }
    g = null;
  }

  function syncSpeedBtns() {
    if (!g) return;
    [0, 1, 2].forEach((spd) => {
      const b = document.getElementById(`of-spd-${spd}`);
      if (b) b.className = `btn sm ${g.simSpeed === spd ? "good" : ""}`;
    });
  }

  function quickSpawn() {
    if (!g || g.phase !== "spawn") return;
    for (let tries = 0; tries < 200; tries++) {
      const c = 8 + Math.floor(Math.random() * (COLS - 16));
      const r = 6 + Math.floor(Math.random() * (ROWS - 12));
      if (g.terrain[r * COLS + c] === 1 || g.terrain[r * COLS + c] === 2) {
        completeSpawn(c, r);
        return;
      }
    }
  }

  function completeSpawn(c, r) {
    const p = g.nations[0];
    p.homeC = c; p.homeR = r;
    claimRadius(0, c, r, 2.1);
    g.buildings.push({ type: "city", owner: 0, c, r });
    spawnAiNations(c, r);
    g.phase = "play";
    document.getElementById("of-autospawn-btn").classList.add("hidden");
    app.playSfx("good");
    app.showToast("Birodalmad megalapítva! Kattints a határon kívülre a hódításhoz!", "good", 2800);
    renderSide();
    updateHud();
  }

  function screenToWorld(clientX, clientY) {
    const cv = document.getElementById("of-canvas");
    const rect = cv.getBoundingClientRect();
    const sx = (clientX - rect.left) * (VW / rect.width);
    const sy = (clientY - rect.top) * (VH / rect.height);
    const wx = g.cam.x + (sx - VW * 0.5) / g.cam.zoom;
    const wy = g.cam.y + (sy - VH * 0.5) / g.cam.zoom;
    return { wx, wy, c: Math.floor(wx / TILE), r: Math.floor(wy / TILE) };
  }

  function onMouseDown(e) {
    if (!g || g.pausedModal || app.isModalOpen()) return;
    const pt = screenToWorld(e.clientX, e.clientY);
    if (e.button === 2) {
      dragState = { sx: e.clientX, sy: e.clientY, cx: g.cam.x, cy: g.cam.y };
      return;
    }
    if (e.button === 0 && pt.c >= 0 && pt.c < COLS && pt.r >= 0 && pt.r < ROWS) {
      handleMapClick(pt.c, pt.r);
    }
  }

  function onMouseMove(e) {
    if (!g) return;
    const pt = screenToWorld(e.clientX, e.clientY);
    g.hoverCell = pt.c >= 0 && pt.c < COLS && pt.r >= 0 && pt.r < ROWS ? { c: pt.c, r: pt.r } : null;
    if (!dragState) return;
    const cv = document.getElementById("of-canvas");
    const rect = cv.getBoundingClientRect();
    const dx = (e.clientX - dragState.sx) * (VW / rect.width);
    const dy = (e.clientY - dragState.sy) * (VH / rect.height);
    g.cam.x = Math.max(150, Math.min(WORLD_W - 150, dragState.cx - dx / g.cam.zoom));
    g.cam.y = Math.max(120, Math.min(WORLD_H - 120, dragState.cy - dy / g.cam.zoom));
  }

  function onMouseUp() { dragState = null; }

  function onWheel(e) {
    if (!g) return;
    e.preventDefault();
    g.cam.zoom = Math.max(0.85, Math.min(2.3, g.cam.zoom * (e.deltaY < 0 ? 1.12 : 0.89)));
  }

  function onKeyDown(e) {
    if (!g || g.pausedModal || app.isModalOpen()) return;
    const k = e.key.toLowerCase();
    keys.add(k);
    if (k === " ") {
      e.preventDefault();
      g.simSpeed = g.simSpeed === 0 ? 1 : 0;
      syncSpeedBtns();
    } else if (k === "q") {
      g.mode = "expand";
      renderSide();
    }
  }

  function onKeyUp(e) { keys.delete(e.key.toLowerCase()); }

  function addPopup(c, r, txt, col = "#fde047") {
    if (!g) return;
    g.popups.push({ x: (c + 0.5) * TILE, y: (r + 0.5) * TILE, txt, col, exp: performance.now() / 1000 + 1.35 });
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
          const pct = ws === 1 ? 0.12 : ws === 2 ? 0.24 : 0.38;
          const me = g.nations[0];
          const lostG = Math.round(me.gold * pct);
          const lostT = Math.round(me.troops * pct * 0.6);
          me.gold = Math.max(0, me.gold - lostG);
          me.troops = Math.max(30, me.troops - lostT);
          app.showToast(`${ws}. hiba: -${lostG} Arany és -${lostT} katona! (${res.explanation})`, "bad", 4200);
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

  function solveForSupply() {
    if (!g || g.phase !== "play") return;
    const me = g.nations[0];
    const goldGain = Math.round(220 + me.cells * 1.4);
    const troopGain = Math.round(Math.max(180, me.maxTroops * 0.25));
    requireTask(`Hadellátmány (+${goldGain} Arany, +${troopGain} katona)`, () => {
      me.gold += goldGain;
      me.troops = Math.min(me.maxTroops, me.troops + troopGain);
      app.showToast(`+${goldGain} Arany és +${troopGain} katona érkezett!`, "good", 2500);
    });
  }

  function signAlliance(targetId) {
    if (!g || g.phase !== "play") return;
    const tgt = g.nations[targetId];
    if (!tgt || !tgt.alive || tgt.isPlayer) return;
    const now = performance.now() / 1000;
    if (tgt.alliedUntil > now) return;
    requireTask(`Szövetségkötés: ${tgt.name} (60 mp béke + kereskedelem)`, () => {
      tgt.alliedUntil = performance.now() / 1000 + 60;
      g.nations[0].gold += 140;
      app.showToast(`Szövetségkötés ${tgt.name}-val! +140 Arany kereskedelmi bónusz!`, "good", 2800);
    });
  }

  function launchAttack(natId, targetOwner, tc, tr) {
    const nat = g.nations[natId];
    if (!nat || !nat.alive || nat.troops < 35) return false;
    const pct = nat.isPlayer ? g.attackPct / 100 : 0.32;
    const sendTroops = Math.floor(nat.troops * pct);
    if (sendTroops < 20) return false;

    // Break alliance penalty if player attacks an allied AI!
    const now = performance.now() / 1000;
    if (nat.isPlayer && targetOwner >= 1 && g.nations[targetOwner] && g.nations[targetOwner].alliedUntil > now) {
      g.nations[targetOwner].alliedUntil = 0;
      nat.traitorUntil = now + 25;
      app.showToast(`Árulás! ${g.nations[targetOwner].name} elleni támadás miatt 25 mp védelmi gyengülés!`, "bad", 3200);
    }

    nat.troops -= sendTroops;
    // Find frontier cells bordering targetOwner (or nearest own land if overseas)
    const frontier = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const idx = r * COLS + c;
        if (g.owner[idx] !== natId) continue;
        for (const [dc, dr] of DIRS4) {
          const nc = c + dc, nr = r + dr;
          if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
          const nidx = nr * COLS + nc;
          if (g.terrain[nidx] > 0 && g.owner[nidx] === targetOwner) {
            frontier.push(nidx);
          }
        }
      }
    }

    if (frontier.length > 0) {
      g.waves.push({
        natId,
        targetOwner,
        power: sendTroops,
        tc,
        tr,
        q: frontier,
        queued: new Set(frontier),
      });
      return true;
    }

    // Overseas Naval Invasion! Requires at least 1 port for player/AI
    if (nat.ports > 0 && g.terrain[tr * COLS + tc] > 0) {
      const port = g.buildings.find((b) => b.owner === natId && b.type === "port");
      if (port) {
        g.boats.push({
          natId,
          power: sendTroops,
          x: (port.c + 0.5) * TILE,
          y: (port.r + 0.5) * TILE,
          tc,
          tr,
        });
        if (nat.isPlayer) addPopup(port.c, port.r, "Partraszálló Hajó!", "#38bdf8");
        return true;
      }
    }
    // Refund if unreachable
    nat.troops += sendTroops;
    return false;
  }

  function handleMapClick(c, r) {
    const idx = r * COLS + c;
    const terr = g.terrain[idx];
    const me = g.nations[0];

    if (g.phase === "spawn") {
      if (terr === 0 || terr === 3) {
        app.showToast("Válassz síkságot vagy dombvidéket (zöld területet) a kezdéshez!", "bad", 2200);
        return;
      }
      completeSpawn(c, r);
      return;
    }
    if (g.phase !== "play") return;

    if (g.mode === "nuke") {
      const nk = NUKES.find((n) => n.id === g.selectedNuke);
      if (!nk) return;
      if (me.silos < 1) {
        app.showToast("Rakétaindításhoz először építs legalább 1 Rakétasilót!", "bad", 2400);
        return;
      }
      const silo = g.buildings.find((b) => b.owner === 0 && b.type === "silo");
      const cost = nk.cost;
      if (me.gold < cost) { app.showToast(`Kell ${cost} Arany!`, "bad", 2000); return; }
      requireTask(`${nk.name} indítása (${cost} Arany)`, () => {
        if (me.gold < cost) return;
        me.gold -= cost;
        const count = nk.count || 1;
        for (let k = 0; k < count; k++) {
          const ox = k === 0 ? 0 : (Math.random() - 0.5) * 8;
          const oy = k === 0 ? 0 : (Math.random() - 0.5) * 6;
          const tc = Math.max(2, Math.min(COLS - 3, Math.round(c + ox)));
          const tr = Math.max(2, Math.min(ROWS - 3, Math.round(r + oy)));
          g.missiles.push({
            owner: 0,
            kind: nk.id,
            rad: nk.rad,
            col: nk.col,
            sx: (silo.c + 0.5) * TILE,
            sy: (silo.r + 0.5) * TILE,
            x: (silo.c + 0.5) * TILE,
            y: (silo.r + 0.5) * TILE,
            tx: (tc + 0.5) * TILE,
            ty: (tr + 0.5) * TILE,
            tc,
            tr,
            prog: 0,
          });
        }
        app.showToast(`${nk.name} kilőve!`, "good", 2200);
      });
      return;
    }

    if (g.mode === "build") {
      const sp = BUILDINGS.find((b) => b.id === g.selectedBuild);
      if (!sp) return;
      if (sp.id === "warship") {
        if (terr !== 0) { app.showToast("Hadiflottát vízre (óceánra) tudsz tenni!", "bad", 2200); return; }
        if (me.ports < 1) { app.showToast("Előbb építs egy Kikötőt a partra!", "bad", 2200); return; }
        const cost = sp.cost;
        if (me.gold < cost) { app.showToast(`Kell ${cost} Arany!`, "bad", 2000); return; }
        requireTask(`Hadiflotta vízre bocsátása (${cost} Arany)`, () => {
          if (me.gold < cost) return;
          me.gold -= cost;
          g.ships.push({
            kind: "warship", owner: 0,
            x: (c + 0.5) * TILE, y: (r + 0.5) * TILE,
            ang: 0, cd: 0, hp: 100,
          });
          addPopup(c, r, "Hadiflotta!", "#60a5fa");
        });
        return;
      }

      if (g.owner[idx] !== 0) {
        app.showToast("Épületet csak a saját (kék) területedre építhetsz!", "bad", 2100);
        return;
      }
      if (sp.id === "port" && !isCoastal(c, r)) {
        app.showToast("Kikötőt csak vízparti szárazföldi mezőre építhetsz!", "bad", 2200);
        return;
      }
      if (g.buildings.some((b) => b.c === c && b.r === r)) {
        app.showToast("Ezen a mezőn már áll épület!", "bad", 1800);
        return;
      }
      const existingOfType = g.buildings.filter((b) => b.owner === 0 && b.type === sp.id).length;
      const cost = Math.round(sp.cost * Math.pow(1.25, existingOfType));
      if (me.gold < cost) { app.showToast(`Kell ${cost} Arany!`, "bad", 2000); return; }
      requireTask(`${sp.name} építése (${cost} Arany)`, () => {
        if (me.gold < cost) return;
        me.gold -= cost;
        g.buildings.push({ type: sp.id, owner: 0, c, r });
        recomputeNationStats();
        addPopup(c, r, sp.name, sp.col);
      });
      return;
    }

    // EXPAND / ATTACK MODE
    if (terr === 0) {
      app.showToast("A tengerre kattintva válassz ellenséges partot (Kikötővel) vagy szárazföldet!", "bad", 2100);
      return;
    }
    const targetOwner = g.owner[idx];
    if (targetOwner === 0) {
      app.showToast("Ez már a saját területed! Kattints szürke semleges vagy ellenséges földre!", "good", 1800);
      return;
    }
    const ok = launchAttack(0, targetOwner, c, r);
    if (ok) app.playSfx("good");
    else app.showToast("Nem érhető el innen (kell több katona vagy Kikötő tengerentúli támadáshoz)!", "bad", 2200);
  }

  function hasDefensePostNear(ownerId, c, r) {
    if (ownerId < 0) return false;
    for (const b of g.buildings) {
      if (b.owner === ownerId && b.type === "fort" && Math.hypot(b.c - c, b.r - r) <= 4.5) return true;
    }
    return false;
  }

  function annexNation(winnerId, loserId) {
    const loser = g.nations[loserId];
    const winner = g.nations[winnerId];
    if (!loser || !loser.alive || !winner) return;
    loser.alive = false;
    for (let i = 0; i < COLS * ROWS; i++) {
      if (g.owner[i] === loserId) g.owner[i] = winnerId;
    }
    for (const b of g.buildings) {
      if (b.owner === loserId) b.owner = winnerId;
    }
    const loot = Math.round(loser.gold);
    winner.gold += loot;
    loser.gold = 0;
    if (winner.isPlayer) {
      app.playSfx("good");
      app.showToast(`${loser.name} meghódítva! +${loot} Arany hadizsákmány!`, "good", 3000);
    }
    recomputeNationStats();
  }

  function detonateMissile(m) {
    const rad = m.rad;
    for (let r = Math.max(0, Math.floor(m.tr - rad)); r <= Math.min(ROWS - 1, Math.ceil(m.tr + rad)); r++) {
      for (let c = Math.max(0, Math.floor(m.tc - rad)); c <= Math.min(COLS - 1, Math.ceil(m.tc + rad)); c++) {
        const d = Math.hypot(c - m.tc, r - m.tr);
        if (d <= rad) {
          const idx = r * COLS + c;
          if (g.terrain[idx] > 0 && d <= rad * 0.55) g.terrain[idx] = 4; // fallout
          const prevOwn = g.owner[idx];
          if (prevOwn >= 0 && g.nations[prevOwn] && prevOwn !== m.owner) {
            g.nations[prevOwn].troops = Math.max(0, g.nations[prevOwn].troops - 28);
            if (d <= rad * 0.6) g.owner[idx] = -1;
          }
        }
      }
    }
    g.buildings = g.buildings.filter((b) => Math.hypot(b.c - m.tc, b.r - m.tr) > rad * 0.72);
    g.explosions.push({ x: m.tx, y: m.ty, rad: rad * TILE, col: m.col, t: 0, maxT: 1.0 });
    addPopup(m.tc, m.tr, m.kind === "atom" ? "ATOMCSAPÁS!" : "NUKLEÁRIS CSAPÁS!", m.col);
    recomputeNationStats();
  }

  function step(realDt) {
    if (!g || g.pausedModal || app.isModalOpen()) return;
    const now = performance.now() / 1000;

    // WASD camera pan
    const panSpd = (340 / g.cam.zoom) * realDt;
    const pdx = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0);
    const pdy = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0);
    if (pdx || pdy) {
      g.cam.x = Math.max(150, Math.min(WORLD_W - 150, g.cam.x + pdx * panSpd));
      g.cam.y = Math.max(120, Math.min(WORLD_H - 120, g.cam.y + pdy * panSpd));
    }

    g.popups = g.popups.filter((pp) => pp.exp > now);
    if (g.phase !== "play" || g.simSpeed <= 0) return;

    const dt = realDt * g.simSpeed;
    g.elapsed += dt;

    // 1. Troop & Gold economy growth
    for (const nat of g.nations) {
      if (!nat.alive) continue;
      const ratio = nat.troops / Math.max(1, nat.maxTroops);
      // Classic sweet spot fastest around 40-55% of cap
      const sweet = Math.max(0.25, 1.35 - Math.abs(ratio - 0.45) * 1.4);
      const rate = (18 + nat.cells * 0.45 + nat.cities * 14) * sweet;
      nat.troops = Math.min(nat.maxTroops, nat.troops + rate * dt);
      const goldIncome = (2.5 + nat.cells * 0.08 + nat.cities * 3.2 + nat.ports * 4.5) * dt;
      nat.gold += goldIncome;
    }

    // 2. Trade Ships between coastal ports + Warships coastal fire
    if (Math.random() < dt * 0.65 && g.ships.length < 22) {
      const ports = g.buildings.filter((b) => b.type === "port");
      if (ports.length >= 2) {
        const p1 = ports[Math.floor(Math.random() * ports.length)];
        const p2 = ports[Math.floor(Math.random() * ports.length)];
        if (p1 !== p2) {
          g.ships.push({
            kind: "trade", owner: p1.owner,
            x: (p1.c + 0.5) * TILE, y: (p1.r + 0.5) * TILE,
            tx: (p2.c + 0.5) * TILE, ty: (p2.r + 0.5) * TILE,
            tc: p2.c, tr: p2.r, ang: 0,
          });
        }
      }
    }
    const nextShips = [];
    for (const sh of g.ships) {
      if (sh.kind === "trade") {
        const dx = sh.tx - sh.x, dy = sh.ty - sh.y, d = Math.hypot(dx, dy);
        if (d < 14) {
          if (g.nations[sh.owner] && g.nations[sh.owner].alive) {
            const earn = 42;
            g.nations[sh.owner].gold += earn;
            if (sh.owner === 0) addPopup(sh.tc, sh.tr, `+${earn} Arany`, "#fde047");
          }
          continue;
        }
        sh.x += (dx / d) * 65 * dt;
        sh.y += (dy / d) * 65 * dt;
        sh.ang = Math.atan2(dy, dx);
        nextShips.push(sh);
      } else {
        // Warship patrols and fires on nearest hostile border troop pool
        sh.ang += dt * 0.85;
        sh.x += Math.cos(sh.ang) * 28 * dt;
        sh.y += Math.sin(sh.ang) * 28 * dt;
        sh.cd -= dt;
        if (sh.cd <= 0) {
          sh.cd = 1.6;
          const sc = Math.floor(sh.x / TILE), sr = Math.floor(sh.y / TILE);
          for (let rr = Math.max(0, sr - 6); rr <= Math.min(ROWS - 1, sr + 6); rr++) {
            let fired = false;
            for (let cc = Math.max(0, sc - 6); cc <= Math.min(COLS - 1, sc + 6); cc++) {
              const own = g.owner[rr * COLS + cc];
              if (own >= 0 && own !== sh.owner && g.nations[own] && g.nations[own].alive) {
                g.nations[own].troops = Math.max(0, g.nations[own].troops - 22);
                g.explosions.push({ x: (cc + 0.5) * TILE, y: (rr + 0.5) * TILE, rad: 18, col: "#60a5fa", t: 0, maxT: 0.45 });
                fired = true;
                break;
              }
            }
            if (fired) break;
          }
        }
        nextShips.push(sh);
      }
    }
    g.ships = nextShips;

    // 3. Transport invasion boats
    const nextBoats = [];
    for (const bt of g.boats) {
      const tx = (bt.tc + 0.5) * TILE, ty = (bt.tr + 0.5) * TILE;
      const dx = tx - bt.x, dy = ty - bt.y, d = Math.hypot(dx, dy);
      if (d < 14) {
        const idx = bt.tr * COLS + bt.tc;
        const prev = g.owner[idx];
        g.owner[idx] = bt.natId;
        g.waves.push({
          natId: bt.natId,
          targetOwner: prev,
          power: bt.power,
          tc: bt.tc,
          tr: bt.tr,
          q: [idx],
          queued: new Set([idx]),
        });
        continue;
      }
      bt.x += (dx / d) * 84 * dt;
      bt.y += (dy / d) * 84 * dt;
      nextBoats.push(bt);
    }
    g.boats = nextBoats;

    // 4. Advance Territory Conquest Frontier Waves
    const activeWaves = [];
    for (const w of g.waves) {
      const att = g.nations[w.natId];
      if (!att || !att.alive || w.power <= 4 || w.q.length === 0) continue;

      // Sort front close to target click or expand outward evenly
      const stepsThisFrame = Math.min(w.q.length, Math.max(2, Math.round(dt * 42)));
      for (let s = 0; s < stepsThisFrame && w.power > 4 && w.q.length > 0; s++) {
        const idx = w.q.shift();
        const cc = idx % COLS, cr = Math.floor(idx / COLS);
        const terr = g.terrain[idx];
        if (terr === 0) continue;
        const curOwner = g.owner[idx];
        if (curOwner === w.natId) continue;

        let cost = terr === 3 ? 28 : terr === 2 ? 15 : 9;
        if (curOwner >= 0) {
          const def = g.nations[curOwner];
          const defDensity = def ? Math.min(28, def.troops / Math.max(12, def.cells)) : 6;
          cost += defDensity * 1.15;
          if (hasDefensePostNear(curOwner, cc, cr)) cost *= 1.75;
          if (curOwner === 0 && g.nations[0].traitorUntil > now) cost *= 0.65;
          if (def) def.troops = Math.max(0, def.troops - Math.min(cost * 0.45, def.troops * 0.05));
        }

        if (w.power < cost) { w.power = 0; break; }
        w.power -= cost;
        g.owner[idx] = w.natId;

        // Destroy enemy building on captured tile (or capture city!)
        for (const b of g.buildings) {
          if (b.c === cc && b.r === cr && b.owner !== w.natId) {
            b.owner = w.natId;
          }
        }

        // Expand frontier neighbors targeting same owner (or wilderness)
        for (const [dc, dr] of DIRS4) {
          const nc = cc + dc, nr = cr + dr;
          if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
          const nidx = nr * COLS + nc;
          if (g.terrain[nidx] > 0 && g.owner[nidx] === curOwner && !w.queued.has(nidx)) {
            w.queued.add(nidx);
            w.q.push(nidx);
          }
        }
      }
      if (w.power > 4 && w.q.length > 0) activeWaves.push(w);
    }
    if (g.waves.length !== activeWaves.length || activeWaves.length > 0) {
      g.waves = activeWaves;
      recomputeNationStats();
      // Annex collapsed enemies
      for (let k = 1; k < g.nations.length; k++) {
        const nat = g.nations[k];
        if (nat.alive && nat.cells <= 3) annexNation(0, k);
      }
    }

    // 5. Advance Missiles & SAM interception
    const nextMissiles = [];
    for (const m of g.missiles) {
      m.prog += dt * 0.42;
      m.x = m.sx + (m.tx - m.sx) * m.prog;
      m.y = m.sy + (m.ty - m.sy) * m.prog;
      // Check SAM interception near destination
      let intercepted = false;
      if (m.prog >= 0.72) {
        const mc = m.x / TILE, mr = m.y / TILE;
        const sam = g.buildings.find((b) => b.type === "sam" && b.owner !== m.owner && Math.hypot(b.c - mc, b.r - mr) <= 6.5);
        if (sam && Math.random() < 0.75) {
          intercepted = true;
          g.explosions.push({ x: m.x, y: m.y, rad: 28, col: "#4ade80", t: 0, maxT: 0.65 });
          addPopup(sam.c, sam.r, "SAM ELFOGVA!", "#4ade80");
        }
      }
      if (intercepted) continue;
      if (m.prog >= 1.0) {
        detonateMissile(m);
        continue;
      }
      nextMissiles.push(m);
    }
    g.missiles = nextMissiles;

    g.explosions = g.explosions.filter((ex) => {
      ex.t += dt;
      return ex.t < ex.maxT;
    });

    // 6. AI nations expand & build
    g.tickAi += dt;
    if (g.tickAi >= 1.6) {
      g.tickAi = 0;
      for (let k = 1; k < g.nations.length; k++) {
        const nat = g.nations[k];
        if (!nat.alive) continue;
        if (nat.troops >= nat.maxTroops * 0.42) {
          // Prefer neutral wilderness first, otherwise border rival (unless allied!)
          let targetOwner = -1;
          let foundBorder = false;
          for (let tries = 0; tries < 25; tries++) {
            const c = Math.max(2, Math.min(COLS - 3, nat.homeC + Math.floor((Math.random() - 0.5) * 26)));
            const r = Math.max(2, Math.min(ROWS - 3, nat.homeR + Math.floor((Math.random() - 0.5) * 20)));
            const own = g.owner[r * COLS + c];
            if (g.terrain[r * COLS + c] > 0 && own === -1) {
              targetOwner = -1; foundBorder = true;
              launchAttack(k, -1, c, r);
              break;
            }
          }
          if (!foundBorder && nat.troops >= 260) {
            // Attack non-allied neighbor
            const candidates = [];
            for (let i = 0; i < COLS * ROWS; i += 3) {
              if (g.owner[i] !== k) continue;
              const cc = i % COLS, cr = Math.floor(i / COLS);
              for (const [dc, dr] of DIRS4) {
                const nc = cc + dc, nr = cr + dr;
                if (nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS) {
                  const o = g.owner[nr * COLS + nc];
                  if (o >= 0 && o !== k && !(o === 0 && nat.alliedUntil > now)) {
                    candidates.push({ o, nc, nr });
                  }
                }
              }
            }
            if (candidates.length > 0) {
              const pk = candidates[Math.floor(Math.random() * candidates.length)];
              launchAttack(k, pk.o, pk.nc, pk.nr);
            }
          }
        }
        // AI builds cities / ports
        if (nat.gold >= 300 && nat.cities < 4) {
          for (let tries = 0; tries < 15; tries++) {
            const c = Math.max(2, Math.min(COLS - 3, nat.homeC + Math.floor((Math.random() - 0.5) * 14)));
            const r = Math.max(2, Math.min(ROWS - 3, nat.homeR + Math.floor((Math.random() - 0.5) * 12)));
            if (g.owner[r * COLS + c] === k && !g.buildings.some((b) => b.c === c && b.r === r)) {
              nat.gold -= 240;
              g.buildings.push({ type: isCoastal(c, r) && nat.ports < 1 ? "port" : "city", owner: k, c, r });
              recomputeNationStats();
              break;
            }
          }
        }
      }

      // Check Victory (>= 80% land OR all AI eliminated) or Loss
      const me = g.nations[0];
      const pct = (me.cells / g.landTotal) * 100;
      const aliveAi = g.nations.filter((n, i) => i > 0 && n.alive).length;
      if ((pct >= 80 || aliveAi === 0) && g.phase === "play") {
        g.phase = "won";
        app.playSfx("win");
        document.getElementById("of-win-box").classList.remove("hidden");
        document.getElementById("of-win-text").textContent =
          `GYŐZELEM! Birodalmad uralja a térkép ${pct.toFixed(1)}%-át!`;
      } else if (!me.alive && g.phase === "play") {
        g.phase = "lost";
        app.playSfx("bad");
        app.showToast("Elvesztetted az összes területedet! Nyomj Újra gombot.", "bad", 4500);
      }
    }

    g.tickHud += realDt;
    if (g.tickHud >= 0.25) {
      g.tickHud = 0;
      updateHud();
    }
  }

  function getLiveCoach() {
    if (!g) return { cls: "", title: "Súgó", text: "" };
    if (g.phase === "spawn") {
      return { cls: "warn", title: "Súgó — Kezdés!", text: "Kattints bárhová a zöld szárazföldre a fővárosod lerakásához (vagy nyomd meg a [Gyors indítás] gombot)!" };
    }
    if (g.phase === "won") {
      return { cls: "good", title: "Súgó — Világhódítás!", text: "Győztél! Indíthatsz új térképet az [Új térkép] gombbal." };
    }
    const me = g.nations[0];
    if (me.cells < 25) {
      return { cls: "good", title: "Súgó — Gyors terjeszkedés!", text: "Maradj [Hódítás / Támadás] módban, és kattints a szürke semleges területekre a gyors terjeszkedéshez!" };
    }
    if (me.cities < 2 && me.gold >= 240) {
      return { cls: "good", title: "Súgó — Építs Várost!", text: "Válts [Építés -> Város]-ra és tedd le a kék területedre (+450 max katona és több Arany)!" };
    }
    if (me.ports === 0 && me.gold >= 300) {
      return { cls: "", title: "Súgó — Kikötő a partra", text: "Építs [Kikötő]-t a partvidékre: Kereskedőhajókat indít és partraszállást ad!" };
    }
    return { cls: "", title: "Súgó — Háború & Rakéták", text: `Állítsd a Támadási Arányt (~35%), támadd a gyengébb szomszédokat, vagy építs Silót atomcsapáshoz! Cél: 80% terület (${((me.cells / g.landTotal) * 100).toFixed(1)}%).` };
  }

  function updateCoachDom() {
    const el = document.getElementById("of-coach");
    if (!el || !g) return;
    const c = getLiveCoach();
    el.className = `live-coach ${c.cls}`;
    el.innerHTML = `<strong>${c.title}</strong><span>${c.text}</span>`;
  }

  function updateHud() {
    if (!g) return;
    const me = g.nations[0];
    const pct = ((me.cells / g.landTotal) * 100).toFixed(1);
    document.getElementById("of-land").textContent = `Terület: ${pct}% / 80%`;
    document.getElementById("of-troops").textContent = `Sereg: ${Math.floor(me.troops)} / ${me.maxTroops}`;
    document.getElementById("of-gold").textContent = `Arany: ${Math.floor(me.gold).toLocaleString("hu-HU")}`;
    const aliveAi = g.nations.filter((n, i) => i > 0 && n.alive).length;
    document.getElementById("of-rivals").textContent = `Ellenfelek: ${aliveAi}`;
    updateCoachDom();
  }

  function renderSide() {
    if (!g) return;
    const side = document.getElementById("of-side");
    side.innerHTML = "";

    const coach = document.createElement("div");
    coach.id = "of-coach";
    side.appendChild(coach);
    updateCoachDom();

    // 1. Mode Switcher
    const modeBox = document.createElement("div");
    modeBox.className = "ty-sec";
    modeBox.innerHTML = `<h4>1. Vezérlési Mód [Q = Hódítás]</h4>`;
    const mRow = document.createElement("div");
    mRow.style = "display:flex; gap:5px; margin-bottom:4px;";
    [
      { id: "expand", l: "Hódítás" },
      { id: "build",  l: "Építés" },
      { id: "nuke",   l: "Rakéta" },
    ].forEach((m) => {
      const b = document.createElement("button");
      b.className = `btn sm ${g.mode === m.id ? (m.id === "nuke" ? "danger" : m.id === "build" ? "warn" : "primary") : ""}`;
      b.style.flex = "1";
      b.textContent = m.l;
      b.onclick = () => { g.mode = m.id; renderSide(); };
      mRow.appendChild(b);
    });
    modeBox.appendChild(mRow);
    side.appendChild(modeBox);

    // 2. Buildings / Nukes Palette (Task-Gated)
    if (g.mode === "build") {
      const bBox = document.createElement("div");
      bBox.className = "ty-sec";
      bBox.innerHTML = `<h4>Épületek & Flotta (Feladattal)</h4>`;
      BUILDINGS.forEach((b) => {
        const cnt = g.buildings.filter((x) => x.owner === 0 && x.type === b.id).length;
        const cost = b.id === "warship" ? b.cost : Math.round(b.cost * Math.pow(1.25, cnt));
        const act = g.selectedBuild === b.id;
        const btn = document.createElement("button");
        btn.className = `btn sm full shop-btn-col ${act ? "primary" : ""}`;
        btn.style.marginBottom = "4px";
        btn.innerHTML = `<span class="shop-btn-top"><span>[${b.short}] ${b.name}</span><span>${cost} Arany</span></span><span class="shop-btn-desc">${b.desc}</span>`;
        btn.onclick = () => { g.selectedBuild = b.id; renderSide(); };
        bBox.appendChild(btn);
      });
      side.appendChild(bBox);
    } else if (g.mode === "nuke") {
      const nBox = document.createElement("div");
      nBox.className = "ty-sec";
      nBox.innerHTML = `<h4>Nukleáris Arzenál (Siló + Feladat)</h4>`;
      NUKES.forEach((n) => {
        const act = g.selectedNuke === n.id;
        const btn = document.createElement("button");
        btn.className = `btn sm full shop-btn-col ${act ? "danger" : ""}`;
        btn.style.marginBottom = "4px";
        btn.innerHTML = `<span class="shop-btn-top"><span>${n.name}</span><span>${n.cost} Arany</span></span><span class="shop-btn-desc">${n.desc}</span>`;
        btn.onclick = () => { g.selectedNuke = n.id; renderSide(); };
        nBox.appendChild(btn);
      });
      side.appendChild(nBox);
    }

    // 3. Leaderboard & Diplomacy
    const dipBox = document.createElement("div");
    dipBox.className = "ty-sec";
    dipBox.innerHTML = `<h4>Birodalmak & Diplomácia (Szövetség = Feladat)</h4>`;
    const now = performance.now() / 1000;
    const sorted = [...g.nations].filter((n) => n.alive).sort((a, b) => b.cells - a.cells);
    sorted.forEach((nat) => {
      const row = document.createElement("div");
      row.style = "display:flex; align-items:center; justify-content:space-between; gap:4px; font-size:11.5px; padding:3px 4px; border-radius:6px; margin-bottom:2px; background:rgba(15,23,42,0.55);";
      const pct = ((nat.cells / g.landTotal) * 100).toFixed(1);
      const info = document.createElement("span");
      info.innerHTML = `<span style="display:inline-block; width:9px; height:9px; border-radius:2px; background:${nat.solid}; margin-right:5px;"></span><b>${nat.name}</b> (${pct}%)`;
      row.appendChild(info);
      if (!nat.isPlayer && g.phase === "play") {
        const allied = nat.alliedUntil > now;
        const ab = document.createElement("button");
        ab.className = `btn sm ${allied ? "good" : ""}`;
        ab.style.padding = "2px 6px"; ab.style.fontSize = "10.5px";
        ab.disabled = allied;
        ab.textContent = allied ? `Szöv (${Math.ceil(nat.alliedUntil - now)}s)` : "Szövetség";
        ab.onclick = () => signAlliance(nat.id);
        row.appendChild(ab);
      }
      dipBox.appendChild(row);
    });
    side.appendChild(dipBox);

    const sugo = document.createElement("details");
    sugo.className = "ty-sec sugo-details";
    sugo.innerHTML = `<summary>Mi mire való? (Gyors Súgó)</summary><ul>` +
      `<li><b>Hódítás:</b> Kattints szürke semleges vagy ellenséges területre — a csúszkával beállított % katona indul meg!</li>` +
      `<li><b>Terepek:</b> Zöld = gyors; Dombság = +25% védelem; Szürke Hegység = nagyon nehéz bevenni!</li>` +
      `<li><b>Kikötő & Hajók:</b> Partra építve aranyhajókat indít és lehetővé teszi a tengerentúli partraszállást.</li>` +
      `<li><b>Atom & SAM:</b> Rakétasilóval atombombát lőhetsz, a SAM Légvédelem pedig lelövi a bejövő rakétákat!</li>` +
      `</ul>`;
    side.appendChild(sugo);
  }

  // ---------- RENDER ----------
  function draw() {
    if (!g) return;
    const cv = document.getElementById("of-canvas");
    const ctx = cv.getContext("2d");
    const now = performance.now() / 1000;

    ctx.fillStyle = "#082f49";
    ctx.fillRect(0, 0, VW, VH);

    ctx.save();
    ctx.translate(VW * 0.5, VH * 0.5);
    ctx.scale(g.cam.zoom, g.cam.zoom);
    ctx.translate(-g.cam.x, -g.cam.y);

    // 1. Base Terrain + Nation Territory Overlay + Borders
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const idx = r * COLS + c;
        const t = g.terrain[idx];
        const x = c * TILE, y = r * TILE;

        if (t === 0) {
          ctx.fillStyle = (c + r) % 2 === 0 ? "#0c4a6e" : "#075985";
          ctx.fillRect(x, y, TILE, TILE);
          continue;
        }
        ctx.fillStyle = t === 3 ? "#64748b" : t === 2 ? "#7aa644" : t === 4 ? "#422c20" : "#89be4d";
        ctx.fillRect(x, y, TILE, TILE);
        if (t === 3) {
          // Crisp mountain peak highlight
          ctx.fillStyle = "#cbd5e1";
          ctx.beginPath();
          ctx.moveTo(x + 3, y + TILE - 3);
          ctx.lineTo(x + TILE * 0.5, y + 3);
          ctx.lineTo(x + TILE - 3, y + TILE - 3);
          ctx.fill();
        }

        const own = g.owner[idx];
        if (own >= 0 && g.nations[own]) {
          const nat = g.nations[own];
          ctx.fillStyle = nat.fill;
          ctx.fillRect(x, y, TILE, TILE);
          // Crisp darker edge border wherever neighbor differs
          ctx.fillStyle = nat.edge;
          if (r === 0 || g.owner[(r - 1) * COLS + c] !== own) ctx.fillRect(x, y, TILE, 2);
          if (r === ROWS - 1 || g.owner[(r + 1) * COLS + c] !== own) ctx.fillRect(x, y + TILE - 2, TILE, 2);
          if (c === 0 || g.owner[r * COLS + c - 1] !== own) ctx.fillRect(x, y, 2, TILE);
          if (c === COLS - 1 || g.owner[r * COLS + c + 1] !== own) ctx.fillRect(x + TILE - 2, y, 2, TILE);
        } else if (t !== 4) {
          // Subtle land grid / coastline highlight if next to water
          for (const [dc, dr] of DIRS4) {
            const nc = c + dc, nr = r + dr;
            if (nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS && g.terrain[nr * COLS + nc] === 0) {
              ctx.fillStyle = "#e5d3a3";
              if (dr === -1) ctx.fillRect(x, y, TILE, 2);
              if (dr === 1) ctx.fillRect(x, y + TILE - 2, TILE, 2);
              if (dc === -1) ctx.fillRect(x, y, 2, TILE);
              if (dc === 1) ctx.fillRect(x + TILE - 2, y, 2, TILE);
            }
          }
        }
      }
    }

    // 2. Buildings
    for (const b of g.buildings) {
      const sp = BUILDINGS.find((x) => x.id === b.type);
      const nat = g.nations[b.owner];
      const cx = (b.c + 0.5) * TILE, cy = (b.r + 0.5) * TILE;
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(cx - 7, cy - 7, 14, 14);
      ctx.fillStyle = nat ? nat.solid : "#fff";
      ctx.fillRect(cx - 6, cy - 6, 12, 12);
      ctx.fillStyle = sp ? sp.col : "#fff";
      ctx.font = "900 9px system-ui";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(sp ? sp.short : "?", cx, cy + 0.5);
    }

    // 3. Ships & Invasion Boats
    for (const sh of g.ships) {
      ctx.save();
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.ang);
      ctx.fillStyle = sh.kind === "trade" ? "#fde047" : "#60a5fa";
      ctx.beginPath();
      ctx.moveTo(8, 0); ctx.lineTo(-6, -4); ctx.lineTo(-6, 4); ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    for (const bt of g.boats) {
      const nat = g.nations[bt.natId];
      ctx.fillStyle = nat ? nat.edge : "#fff";
      ctx.beginPath(); ctx.arc(bt.x, bt.y, 5, 0, Math.PI * 2); ctx.fill();
    }

    // 4. Flying Missiles & Blast Shockwaves
    for (const m of g.missiles) {
      ctx.strokeStyle = m.col;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(m.sx, m.sy); ctx.lineTo(m.x, m.y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(m.x, m.y, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    for (const ex of g.explosions) {
      const p = ex.t / ex.maxT;
      ctx.strokeStyle = ex.col;
      ctx.lineWidth = 3 * (1 - p);
      ctx.beginPath(); ctx.arc(ex.x, ex.y, ex.rad * p, 0, Math.PI * 2); ctx.stroke();
    }

    // 5. Nation Capital Troop Counters
    for (const nat of g.nations) {
      if (!nat.alive || nat.homeC < 0) continue;
      const hx = (nat.homeC + 0.5) * TILE, hy = (nat.homeR + 0.5) * TILE - 14;
      const label = String(Math.floor(nat.troops));
      ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
      ctx.fillRect(hx - 20, hy - 8, 40, 15);
      ctx.strokeStyle = nat.edge;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(hx - 20, hy - 8, 40, 15);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "900 10px system-ui";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, hx, hy);
    }

    // 6. Hover targeting circle / square
    if (g.hoverCell) {
      const hc = g.hoverCell;
      if (g.mode === "nuke") {
        const nk = NUKES.find((n) => n.id === g.selectedNuke);
        ctx.strokeStyle = nk.col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc((hc.c + 0.5) * TILE, (hc.r + 0.5) * TILE, nk.rad * TILE, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.strokeStyle = g.mode === "build" ? "#fde047" : "#38bdf8";
        ctx.lineWidth = 2;
        ctx.strokeRect(hc.c * TILE, hc.r * TILE, TILE, TILE);
      }
    }

    // 7. Floating Popups
    for (const pp of g.popups) {
      ctx.fillStyle = pp.col;
      ctx.font = "900 12px system-ui";
      ctx.textAlign = "center";
      ctx.fillText(pp.txt, pp.x, pp.y - (1.35 - (pp.exp - now)) * 18);
    }

    ctx.restore();

    // Top-left live Súgó pill
    const coach = getLiveCoach();
    ctx.font = "700 11.5px system-ui";
    const cTxt = `Súgó: ${coach.text}`;
    const cW = Math.min(VW - 24, Math.max(360, ctx.measureText(cTxt).width + 20));
    ctx.fillStyle = "rgba(9, 15, 29, 0.86)"; ctx.fillRect(12, 12, cW, 26);
    ctx.strokeStyle = coach.cls === "good" ? "#4ade80" : coach.cls === "warn" ? "#fbbf24" : "#38bdf8";
    ctx.lineWidth = 1.4; ctx.strokeRect(12, 12, cW, 26);
    ctx.fillStyle = "#fde68a"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(cTxt, 20, 25);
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
