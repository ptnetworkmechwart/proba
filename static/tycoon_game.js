// True 3D Perspective Snow Clearing & Automation Simulator (1+ Hour Campaign)
window.TycoonGame = (() => {
  const VW = 1100;
  const VH = 640;
  const CELL = 40;
  const COLS = 90; // 3600
  const ROWS = 60; // 2400
  const WORLD_W = COLS * CELL;
  const WORLD_H = ROWS * CELL;
  const FOV = 680;
  const NEAR = 28;

  const TOOLS = [
    { name: "Vékony Kis Lapát",  cost: 0,      rad: 24,  power: 1.0,  desc: "Nagyon vékony kezdő lapát" },
    { name: "Széles Seprű",       cost: 140,    rad: 40,  power: 1.4,  desc: "Szélesebb sávot söpör" },
    { name: "Acél Hólapát",       cost: 480,    rad: 56,  power: 2.0,  desc: "Mély havat is könnyen bír" },
    { name: "Kézi Hóporszívó",    cost: 1400,   rad: 78,  power: 2.8,  desc: "Beszívja a közeli havat!" },
    { name: "Hómaró Gép",         cost: 4200,   rad: 100, power: 3.8,  desc: "Erős marófej" },
    { name: "Mini Hókotró",       cost: 12000,  rad: 128, power: 5.2,  desc: "Széles tolólap" },
    { name: "Óriás Tolószán",     cost: 34000,  rad: 156, power: 7.5,  desc: "Ipari szántalp" },
    { name: "Termikus Hóágyú",    cost: 95000,  rad: 186, power: 11.0, desc: "Hőhullámos takarítás" },
    { name: "Ion Hóporlasztó",    cost: 260000, rad: 220, power: 16.0, desc: "Elektromágneses sugár" },
    { name: "Kvantum Olvasztó",   cost: 700000, rad: 262, power: 24.0, desc: "Végső szupereszköz!" },
  ];

  const BAGS = [
    { name: "Kis Zsák (25)",         cap: 25,     cost: 0 },
    { name: "Közepes Zsák (70)",     cap: 70,     cost: 110 },
    { name: "Nagy Zsák (180)",       cap: 180,    cost: 420 },
    { name: "Szánkó (500)",          cap: 500,    cost: 1500 },
    { name: "Teherszán (1400)",      cap: 1400,   cost: 5200 },
    { name: "Konténer (4500)",       cap: 4500,   cost: 18000 },
    { name: "Hó-Raktár (16000)",     cap: 16000,  cost: 65000 },
    { name: "Kvantum Zseb (60000)",  cap: 60000,  cost: 220000 },
  ];

  const BOOTS = [
    { name: "Téli Bakancs", speed: 225, cost: 0 },
    { name: "Gyors Sítalp", speed: 295, cost: 280 },
    { name: "Turbó Csizma", speed: 365, cost: 1400 },
    { name: "Légpárnás Talp", speed: 435, cost: 6800 },
    { name: "Rakéta-Szán",  speed: 515, cost: 28000 },
    { name: "Fénysebesség", speed: 600, cost: 110000 },
  ];

  const COATS = [
    { name: "Alap Kabát (1-3. zóna)",   tier: 1, cost: 0 },
    { name: "Bélelt Parka (4-5. zóna)", tier: 2, cost: 3200 },
    { name: "Termo-Ruha (6. zóna)",     tier: 3, cost: 35000 },
    { name: "Fűtött Páncél (7-8. zóna)",tier: 4, cost: 140000 },
  ];

  const ZONES = [
    { id: 0, name: "1. Kiskert",         x0: 0,  y0: 0,  x1: 22, y1: 20, depth: 1, val: 2,   cold: 1, cost: 0,      top: [244, 248, 255], sideZ: [190, 210, 232], sideX: [152, 176, 204], floor: "#1c382e" },
    { id: 1, name: "2. Kocsibeálló",     x0: 22, y0: 0,  x1: 48, y1: 20, depth: 2, val: 5,   cold: 1, cost: 350,    top: [224, 244, 255], sideZ: [150, 206, 246], sideX: [110, 174, 224], floor: "#1b3142" },
    { id: 2, name: "3. Főtér & Vásár",   x0: 0,  y0: 20, x1: 48, y1: 40, depth: 3, val: 12,  cold: 1, cost: 1800,   top: [219, 234, 254], sideZ: [130, 178, 248], sideX: [92,  144, 222], floor: "#202b42" },
    { id: 3, name: "4. Jégpálya",        x0: 48, y0: 0,  x1: 90, y1: 20, depth: 4, val: 28,  cold: 2, cost: 6500,   top: [207, 250, 254], sideZ: [80,  218, 238], sideX: [40,  182, 208], floor: "#143a45" },
    { id: 4, name: "5. Síparadicsom",    x0: 48, y0: 20, x1: 90, y1: 40, depth: 5, val: 65,  cold: 2, cost: 22000,  top: [224, 231, 255], sideZ: [148, 162, 250], sideX: [110, 124, 222], floor: "#1d2747" },
    { id: 5, name: "6. Gleccser-Bánya",  x0: 0,  y0: 40, x1: 32, y1: 60, depth: 6, val: 150, cold: 3, cost: 75000,  top: [233, 213, 255], sideZ: [184, 120, 250], sideX: [148, 84,  220], floor: "#2b1c40" },
    { id: 6, name: "7. Sarkkutató Bázis",x0: 32, y0: 40, x1: 62, y1: 60, depth: 7, val: 340, cold: 4, cost: 240000, top: [252, 222, 240], sideZ: [244, 138, 194], sideX: [216, 98,  164], floor: "#381c33" },
    { id: 7, name: "8. Örök Hóhegy",     x0: 62, y0: 40, x1: 90, y1: 60, depth: 8, val: 850, cold: 4, cost: 800000, top: [254, 245, 205], sideZ: [250, 200, 72],  sideX: [218, 164, 34],  floor: "#362a16" },
  ];

  const BASE_FACILITIES = [
    { id: "furnace", name: "Olvasztó Kemence", baseCost: 600,  desc: "+25% eladási ár szintenként" },
    { id: "crystal", name: "Kristály-Labor",   baseCost: 1100, desc: "+35% kincs-érték szintenként" },
    { id: "tower",   name: "Robot-Torony",     baseCost: 2200, desc: "+28% robot sebesség & sugár" },
  ];

  const AUTOMATION = [
    { id: "teleSell", name: "Hó-Teleport Drón",    cost: 3500,    desc: "Ha megtelik a zsák, helyben eladja!" },
    { id: "melter",   name: "Hordozható Olvasztó", cost: 14000,   desc: "Gyűjtés közben azonnal pénzzé olvaszt!" },
    { id: "bot1",     name: "Kis Seprő-Bot",       cost: 9000,    desc: "1. autonóm takarító robot" },
    { id: "bot2",     name: "Hókotró-Bot",         cost: 28000,   desc: "2. széles sávú hókotró gép" },
    { id: "bot3",     name: "Hószívó-Mesterbot",   cost: 85000,   desc: "3. óriás automata hószívó" },
    { id: "bot4",     name: "Ion-Kotró Flotta",    cost: 240000,  desc: "4. nagysebességű kiber-kotró" },
    { id: "bot5",     name: "Kvantum-Takarító",    cost: 650000,  desc: "5. végső automata hómaró" },
    { id: "crown",    name: "Északi Korona (Cél)", cost: 1500000, desc: "Kampány főcélja!" },
  ];

  const SELL_PAD = { x: 200, z: 360, r: 64 };
  const FOG_COL = [20, 44, 68];

  let g = null;
  let rafId = null;
  let lastMs = 0;
  let keys = new Set();
  let app = null;
  let dragState = null;

  // Per-frame camera basis globals (zero allocation inside tight loops)
  let eyeX = 0, eyeY = 0, eyeZ = 0;
  let Rx = 1, Rz = 0;
  let Ux = 0, Uy = 1, Uz = 0;
  let Fx = 0, Fy = 0, Fz = 1;
  let horizonY = 160;

  function zoneAtCell(c, r) {
    for (const z of ZONES) {
      if (c >= z.x0 && c < z.x1 && r >= z.y0 && r < z.y1) return z;
    }
    return ZONES[0];
  }

  function makeGrid() {
    const grid = new Array(COLS * ROWS);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const z = zoneAtCell(c, r);
        const wx = c * CELL + CELL / 2, wz = r * CELL + CELL / 2;
        const nearPad = wx < 420 && wz < 460;
        let bonus = null;
        if (!nearPad && z.id >= 1 && Math.random() < 0.032) {
          const rnd = Math.random();
          bonus = rnd < 0.45 ? "gem" : (rnd < 0.78 ? "gift" : "cocoa");
        }
        grid[r * COLS + c] = { hp: nearPad ? 0 : z.depth, max: z.depth, val: z.val, bonus };
      }
    }
    return grid;
  }

  function makeDecor() {
    const trees = [];
    const lamps = [
      { x: 110, z: 200 }, { x: 350, z: 200 }, { x: 350, z: 460 },
      { x: 1150, z: 400 }, { x: 1650, z: 400 }, { x: 1650, z: 1200 }, { x: 2500, z: 1200 },
    ];
    for (let i = 0; i < 52; i++) {
      const x = 120 + Math.random() * (WORLD_W - 240);
      const z = 120 + Math.random() * (WORLD_H - 240);
      if (x < 480 && z < 520) continue;
      trees.push({ x, z, s: 0.85 + Math.random() * 0.5 });
    }
    const stars = Array.from({ length: 70 }, () => ({
      u: Math.random(), y: Math.random() * 145, r: 0.9 + Math.random() * 1.8, tw: Math.random() * 6.28,
    }));
    const mountains = Array.from({ length: 24 }, (_, i) => ({
      ang: (i / 24) * Math.PI * 2,
      w: 140 + (i % 3) * 55,
      h: 72 + ((i * 37) % 65),
    }));
    return { trees, lamps, stars, mountains };
  }

  function start(_opts, appHooks) {
    stop();
    app = appHooks;
    const dec = makeDecor();
    g = {
      money: 0,
      bag: 0,
      bagValue: 0,
      toolIdx: 0,
      bagIdx: 0,
      bootIdx: 0,
      coatIdx: 0,
      facilities: { furnace: 1, crystal: 1, tower: 1 },
      unlockedZones: new Set([0]),
      upgrades: { teleSell: false, melter: false, bot1: false, bot2: false, bot3: false, bot4: false, bot5: false, crown: false },
      bots: [],
      grid: makeGrid(),
      trees: dec.trees,
      lamps: dec.lamps,
      stars: dec.stars,
      mountains: dec.mountains,
      flakes: Array.from({ length: 65 }, () => ({ x: Math.random() * VW, y: Math.random() * VH, r: 1.5 + Math.random() * 2.5, s: 25 + Math.random() * 45 })),
      p: { x: 200, z: 360, aim: 0.35, walkPhase: 0, moving: false, cocoaUntil: 0, frozenUntil: 0, fullFreezeUntil: 0 },
      cam: { yaw: 0.42, pitch: 0.37, dist: 420 },
      botsPausedUntil: 0,
      wrongStreak: 0,
      particles: [],
      popups: [],
      lastTaskId: null,
      paused: false,
      won: false,
      lastHudSync: 0,
      snowRegenAcc: 0,
      remainingSnow: 0,
      resetCountdown: 0,
    };
    g.remainingSnow = countRemainingSnow();

    const winBox = document.getElementById("ty-win-box");
    winBox.classList.add("hidden");
    winBox.style.background = "rgba(34,197,94,0.22)";
    winBox.style.borderColor = "var(--good)";

    keys.clear();
    dragState = null;
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onWindowBlur);

    const canvas = document.getElementById("ty-canvas");
    canvas.onmousedown = onMouseDown;
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    canvas.onwheel = onWheel;

    document.getElementById("ty-task-btn").onclick = solveForBonusCash;

    renderShop();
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
    const canvas = document.getElementById("ty-canvas");
    if (canvas) {
      canvas.onmousedown = null;
      canvas.onwheel = null;
    }
    keys.clear();
    dragState = null;
    g = null;
  }

  function onMouseDown(e) {
    if (!g || app.isModalOpen()) return;
    dragState = { x: e.clientX, y: e.clientY, yaw: g.cam.yaw, pitch: g.cam.pitch };
  }
  function onMouseMove(e) {
    if (!g || !dragState) return;
    const dx = e.clientX - dragState.x;
    const dy = e.clientY - dragState.y;
    g.cam.yaw = dragState.yaw + dx * 0.0065;
    g.cam.pitch = Math.max(0.22, Math.min(0.66, dragState.pitch + dy * 0.004));
  }
  function onMouseUp() { dragState = null; }
  function onWheel(e) {
    if (!g) return;
    e.preventDefault();
    g.cam.dist = Math.max(250, Math.min(660, g.cam.dist + e.deltaY * 0.35));
  }

  function onKeyDown(e) {
    if (!g) return;
    if (app.isModalOpen()) {
      if (e.key === "Escape") app.cancelModal();
      return;
    }
    const k = e.key.toLowerCase();
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
    keys.add(e.code);
    keys.add(k);
    if (k === "e" && g.upgrades.teleSell && g.bag > 0) sellBag(true);
  }

  function onKeyUp(e) {
    keys.delete(e.code);
    keys.delete(e.key.toLowerCase());
  }

  async function requireTask(label, onPass) {
    g.paused = true;
    keys.clear();
    const task = await app.drawTask("mixed", g.lastTaskId);
    const warn = g.wrongStreak > 0 ? ` · Figyelem: ${g.wrongStreak}x hibasorozat!` : "";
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
          renderShop();
          updateHud();
        } else {
          g.wrongStreak += 1;
          app.playSfx("bad");
          applyEscalatingPenalty(res.explanation);
          renderShop();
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

  function applyEscalatingPenalty(explanation) {
    const now = performance.now() / 1000;
    const s = g.wrongStreak;
    let penMsg = "";
    if (s === 1) {
      const loss = Math.round(g.money * 0.10);
      g.money = Math.max(0, g.money - loss);
      g.p.frozenUntil = now + 3.5;
      penMsg = `1. hiba: -${loss} pénz (10%) + 3.5 mp fagyás!`;
    } else if (s === 2) {
      const loss = Math.round(g.money * 0.20);
      g.money = Math.max(0, g.money - loss);
      g.bag = Math.floor(g.bag * 0.5);
      g.bagValue *= 0.5;
      g.p.frozenUntil = now + 6.5;
      penMsg = `2. hiba: -${loss} pénz (20%) + felezett zsák + 6.5 mp fagyás!`;
    } else {
      const loss = Math.round(g.money * 0.35);
      g.money = Math.max(0, g.money - loss);
      g.bag = 0; g.bagValue = 0;
      g.p.fullFreezeUntil = now + 7.0;
      g.botsPausedUntil = now + 8.0;
      penMsg = `${s}. hiba! SÚLYOS BÜNTETÉS: -${loss} pénz (35%) + 7 mp bénulás + 8 mp robotleállás!`;
    }
    app.showToast(`${penMsg} (${explanation})`, "bad", 5000);
  }

  function solveForBonusCash() {
    const bonus = Math.max(100, Math.round(80 + Math.pow(2.1, g.toolIdx) * 45 + g.unlockedZones.size * 220));
    requireTask(`Hókotró Bónusz -> +${bonus.toLocaleString("hu-HU")} pénz és 15 mp Turbó`, () => {
      g.money += bonus;
      g.p.cocoaUntil = performance.now() / 1000 + 15;
      app.showToast(`+${bonus.toLocaleString("hu-HU")} pénz és 15 mp Turbó!`, "good", 2800);
    });
  }

  function buyStepUpgrade(arr, idxKey, titlePrefix) {
    const nxt = arr[g[idxKey] + 1];
    if (!nxt) return;
    if (g.money < nxt.cost) { app.showToast(`Kell ${nxt.cost.toLocaleString("hu-HU")} pénz!`, "bad", 2000); return; }
    requireTask(`${titlePrefix}: ${nxt.name} (${nxt.cost.toLocaleString("hu-HU")} pénz)`, () => {
      if (g.money < nxt.cost) return;
      g.money -= nxt.cost;
      g[idxKey] += 1;
      app.showToast(`Megszerezted: ${nxt.name}!`, "good", 2600);
    });
  }

  function upgradeFacility(fId) {
    const f = BASE_FACILITIES.find((x) => x.id === fId);
    const lvl = g.facilities[fId];
    if (!f || lvl >= 6) return;
    const cost = Math.round(f.baseCost * Math.pow(2.4, lvl - 1));
    if (g.money < cost) { app.showToast(`Kell ${cost.toLocaleString("hu-HU")} pénz!`, "bad", 2000); return; }
    requireTask(`${f.name} fejlesztése Lv.${lvl + 1}-re (${cost.toLocaleString("hu-HU")} pénz)`, () => {
      if (g.money < cost) return;
      g.money -= cost;
      g.facilities[fId] += 1;
      app.showToast(`${f.name} mostantól Lv.${g.facilities[fId]}!`, "good", 2600);
    });
  }

  function unlockZone(zid) {
    if (g.unlockedZones.has(zid)) return;
    const z = ZONES.find((zz) => zz.id === zid);
    if (!z || g.money < z.cost) {
      if (z) app.showToast(`Kell ${z.cost.toLocaleString("hu-HU")} pénz!`, "bad", 2000);
      return;
    }
    requireTask(`Terület feloldása: ${z.name} (${z.cost.toLocaleString("hu-HU")} pénz)`, () => {
      if (g.money < z.cost) return;
      g.money -= z.cost;
      g.unlockedZones.add(zid);
      app.showToast(`Megnyílt: ${z.name}!`, "good", 3000);
    });
  }

  function buyAutomation(uid) {
    if (g.upgrades[uid]) return;
    const up = AUTOMATION.find((u) => u.id === uid);
    if (!up || g.money < up.cost) {
      if (up) app.showToast(`Kell ${up.cost.toLocaleString("hu-HU")} pénz!`, "bad", 2000);
      return;
    }
    requireTask(`${up.name} (${up.cost.toLocaleString("hu-HU")} pénz)`, () => {
      if (g.money < up.cost) return;
      g.money -= up.cost;
      g.upgrades[uid] = true;
      if (uid === "bot1") g.bots.push({ x: 260, z: 360, rad: 48, speed: 170, power: 1.8, kind: 1, icon: "B1", col: "#38bdf8" });
      if (uid === "bot2") g.bots.push({ x: 300, z: 420, rad: 80, speed: 230, power: 3.4, kind: 2, icon: "B2", col: "#f59e0b" });
      if (uid === "bot3") g.bots.push({ x: 260, z: 280, rad: 118, speed: 285, power: 6.5, kind: 3, icon: "B3", col: "#a855f7" });
      if (uid === "bot4") g.bots.push({ x: 320, z: 320, rad: 148, speed: 340, power: 11.0, kind: 4, icon: "B4", col: "#22c55e" });
      if (uid === "bot5") g.bots.push({ x: 340, z: 380, rad: 185, speed: 400, power: 18.0, kind: 5, icon: "B5", col: "#f43f5e" });
      if (uid === "crown") {
        // Stop snowfall and open all zones so every remaining snow block can be collected
        ZONES.forEach((z) => g.unlockedZones.add(z.id));
        g.remainingSnow = countRemainingSnow();
        if (g.remainingSnow === 0) {
          triggerCampaignWin();
        } else {
          const winBox = document.getElementById("ty-win-box");
          winBox.style.background = "rgba(56,189,248,0.20)";
          winBox.style.borderColor = "#38bdf8";
          winBox.classList.remove("hidden");
          syncCrownBanner();
          app.playSfx("good");
          app.showToast("Elállt a hóesés! Szedd fel az összes maradék havat a pályáról!", "good", 4500);
        }
        return;
      }
      app.showToast(`Aktiválva: ${up.name}!`, "good", 3000);
    });
  }

  function countRemainingSnow() {
    if (!g) return 0;
    let cnt = 0;
    for (let i = 0; i < g.grid.length; i++) {
      if (g.grid[i].hp > 0) cnt += 1;
    }
    return cnt;
  }

  function syncCrownBanner() {
    if (!g) return;
    const txt = document.getElementById("ty-win-text");
    if (!txt) return;
    if (g.won) {
      const sec = Math.max(1, Math.ceil(g.resetCountdown));
      txt.textContent = `Sikeresen végigvitted a hótakarító játékot! Minden havat felszedtél! Új játék indul: ${sec} mp...`;
    } else if (g.upgrades.crown) {
      txt.textContent = `Elállt a hóesés! Szedd fel az összes maradék havat a pályáról — hátralévő hó: ${g.remainingSnow.toLocaleString("hu-HU")} blokk!`;
    }
  }

  function triggerCampaignWin() {
    if (!g || g.won) return;
    g.won = true;
    g.resetCountdown = 5.0;
    app.playSfx("win");
    const winBox = document.getElementById("ty-win-box");
    winBox.style.background = "rgba(34,197,94,0.24)";
    winBox.style.borderColor = "var(--good)";
    winBox.classList.remove("hidden");
    syncCrownBanner();
    app.showToast("Sikeresen végigvitted! Minden hó el lett takarítva!", "good", 4800);
  }

  function sellMult() { return 1 + (g.facilities.furnace - 1) * 0.25; }

  function sellBag(remote = false) {
    if (g.bag <= 0) return;
    const earned = Math.round(g.bagValue * sellMult());
    g.money += earned;
    g.bag = 0;
    g.bagValue = 0;
    app.playSfx("good");
    g.popups.push({ x: g.p.x, y: 65, z: g.p.z, text: `+${earned.toLocaleString("hu-HU")}${remote ? " (Drón)" : ""}`, exp: performance.now() / 1000 + 1.3 });
    updateHud();
  }

  function scoopAround(cx, cz, rad, power, dt, isBot) {
    const now = performance.now() / 1000;
    const bagCap = BAGS[g.bagIdx].cap;
    const cMin = Math.max(0, Math.floor((cx - rad) / CELL));
    const cMax = Math.min(COLS - 1, Math.floor((cx + rad) / CELL));
    const rMin = Math.max(0, Math.floor((cz - rad) / CELL));
    const rMax = Math.min(ROWS - 1, Math.floor((cz + rad) / CELL));
    const crystalMult = 1 + (g.facilities.crystal - 1) * 0.35;

    for (let r = rMin; r <= rMax; r++) {
      for (let c = cMin; c <= cMax; c++) {
        const z = zoneAtCell(c, r);
        if (!g.unlockedZones.has(z.id)) continue;
        const cell = g.grid[r * COLS + c];
        if (cell.hp <= 0) continue;

        const wx = c * CELL + CELL / 2, wz = r * CELL + CELL / 2;
        if (Math.hypot(wx - cx, wz - cz) > rad) continue;

        if (!isBot && !g.upgrades.melter && g.bag >= bagCap) {
          if (g.upgrades.teleSell) sellBag(true);
          else return;
        }

        const coldSlow = (!isBot && COATS[g.coatIdx].tier < z.cold) ? 0.55 : 1.0;
        cell.hp -= Math.min(cell.hp, power * coldSlow * dt * 3.8);

        if (cell.hp <= 0.01) {
          cell.hp = 0;
          const snowPts = cell.max;
          const moneyVal = cell.val * cell.max;

          if (isBot || g.upgrades.melter) {
            const gain = Math.round(moneyVal * sellMult());
            g.money += gain;
            if (!isBot && Math.random() < 0.35) g.popups.push({ x: wx, y: 24, z: wz, text: `+${gain}`, exp: now + 0.8 });
          } else {
            g.bag = Math.min(bagCap, g.bag + snowPts);
            g.bagValue += moneyVal;
          }

          if (cell.bonus && !isBot) {
            const b = cell.bonus;
            cell.bonus = null;
            if (b === "gem") {
              const gVal = Math.round(cell.val * 10 * crystalMult);
              g.money += gVal;
              g.popups.push({ x: wx, y: 40, z: wz, text: `Kristály +${gVal.toLocaleString("hu-HU")}`, exp: now + 1.3 });
              app.playSfx("good");
            } else if (b === "gift") {
              const gVal = Math.round(cell.val * 14 * crystalMult);
              g.money += gVal;
              g.popups.push({ x: wx, y: 40, z: wz, text: `Ajándék +${gVal.toLocaleString("hu-HU")}`, exp: now + 1.3 });
              app.playSfx("good");
            } else {
              g.p.cocoaUntil = now + 8;
              g.popups.push({ x: wx, y: 40, z: wz, text: "TURBÓ!", exp: now + 1.3 });
              app.playSfx("good");
            }
          }

          if (Math.random() < 0.42) {
            g.particles.push({
              x: wx, y: 12, z: wz,
              vx: (Math.random() - 0.5) * 85, vy: 55 + Math.random() * 65, vz: (Math.random() - 0.5) * 85,
              exp: now + 0.5,
            });
          }
        }
      }
    }
  }

  function step(dt) {
    const now = performance.now() / 1000;
    g.flakes.forEach((f) => {
      if (f.gone) return;
      f.y += f.s * dt;
      if (f.y > VH) {
        if (g.upgrades.crown) f.gone = true;
        else { f.y = -4; f.x = Math.random() * VW; }
      }
    });
    if (g.paused || app.isModalOpen()) return;
    if (g.won) {
      g.resetCountdown -= dt;
      if (now - g.lastHudSync > 0.2) {
        g.lastHudSync = now;
        syncCrownBanner();
      }
      if (g.resetCountdown <= 0) {
        const savedApp = app;
        start({}, savedApp);
        savedApp.showToast("Sikeres teljesítés után új játék indult!", "good", 3000);
        return true;
      }
      return false;
    }
    const p = g.p;

    // 3D Camera keyboard rotation (Q / R or [ / ])
    const rotIn = (keys.has("r") || keys.has("]") ? 1 : 0) - (keys.has("q") || keys.has("[") ? 1 : 0);
    if (rotIn) g.cam.yaw += rotIn * 1.85 * dt;

    // Movement relative to 3D camera yaw
    const inRight = (keys.has("d") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("a") || keys.has("ArrowLeft") ? 1 : 0);
    const inFwd   = (keys.has("w") || keys.has("ArrowUp") ? 1 : 0)    - (keys.has("s") || keys.has("ArrowDown") ? 1 : 0);

    let dx = 0, dz = 0;
    if (p.fullFreezeUntil <= now && (inRight || inFwd)) {
      const sinY = Math.sin(g.cam.yaw), cosY = Math.cos(g.cam.yaw);
      dx = inFwd * sinY + inRight * cosY;
      dz = inFwd * cosY - inRight * sinY;
      const m = Math.hypot(dx, dz);
      dx /= m; dz /= m;
      p.aim = Math.atan2(dx, dz); // heading in XZ (0 = +Z, PI/2 = +X)
      p.moving = true;
      p.walkPhase += dt * 11;
    } else {
      p.moving = false;
    }

    const curZ = zoneAtCell(Math.floor(p.x / CELL), Math.floor(p.z / CELL));
    const coldMult = COATS[g.coatIdx].tier < curZ.cold ? 0.6 : 1.0;
    const freezeMult = p.frozenUntil > now ? 0.5 : 1.0;
    const spd = BOOTS[g.bootIdx].speed * (p.cocoaUntil > now ? 1.45 : 1.0) * coldMult * freezeMult;

    const nx = Math.max(24, Math.min(WORLD_W - 24, p.x + dx * spd * dt));
    const nz = Math.max(24, Math.min(WORLD_H - 24, p.z + dz * spd * dt));
    if (g.unlockedZones.has(zoneAtCell(Math.floor(nx / CELL), Math.floor(p.z / CELL)).id)) p.x = nx;
    if (g.unlockedZones.has(zoneAtCell(Math.floor(p.x / CELL), Math.floor(nz / CELL)).id)) p.z = nz;

    if (p.fullFreezeUntil <= now) {
      const tool = TOOLS[g.toolIdx];
      const sx = p.x + Math.sin(p.aim) * Math.min(28, tool.rad * 0.45);
      const sz = p.z + Math.cos(p.aim) * Math.min(28, tool.rad * 0.45);
      scoopAround(sx, sz, tool.rad, tool.power, dt, false);
    }

    if (g.bag > 0 && Math.hypot(p.x - SELL_PAD.x, p.z - SELL_PAD.z) <= SELL_PAD.r + 14) {
      sellBag(false);
    }

    // Autonomous 3D bots
    if (g.botsPausedUntil <= now) {
      const towerMult = 1 + (g.facilities.tower - 1) * 0.28;
      g.bots.forEach((bot) => {
        if (!bot.tx || Math.random() < dt * 0.6) {
          let picked = false;
          for (let tries = 0; tries < 14; tries++) {
            const rc = Math.floor(Math.random() * COLS), rr = Math.floor(Math.random() * ROWS);
            if (g.unlockedZones.has(zoneAtCell(rc, rr).id) && g.grid[rr * COLS + rc].hp > 0) {
              bot.tx = rc * CELL + CELL / 2; bot.tz = rr * CELL + CELL / 2; picked = true; break;
            }
          }
          if (!picked && g.upgrades.crown) {
            let bestD = Infinity, bestC = -1, bestR = -1;
            for (let rr = 0; rr < ROWS; rr++) {
              for (let rc = 0; rc < COLS; rc++) {
                if (g.grid[rr * COLS + rc].hp > 0) {
                  const wx = rc * CELL + CELL / 2, wz = rr * CELL + CELL / 2;
                  const d = Math.hypot(wx - bot.x, wz - bot.z);
                  if (d < bestD) { bestD = d; bestC = rc; bestR = rr; }
                }
              }
            }
            if (bestC >= 0) { bot.tx = bestC * CELL + CELL / 2; bot.tz = bestR * CELL + CELL / 2; }
          }
        }
        if (bot.tx != null) {
          const bdx = bot.tx - bot.x, bdz = bot.tz - bot.z, dist = Math.hypot(bdx, bdz);
          if (dist < 18) bot.tx = null;
          else {
            bot.x += (bdx / dist) * bot.speed * towerMult * dt;
            bot.z += (bdz / dist) * bot.speed * towerMult * dt;
            bot.aim = Math.atan2(bdx, bdz);
          }
        }
        scoopAround(bot.x, bot.z, bot.rad * towerMult, bot.power * towerMult, dt, true);
      });
    }

    if (!g.upgrades.crown) {
      g.snowRegenAcc += dt;
      if (g.snowRegenAcc > 0.28) {
        g.snowRegenAcc = 0;
        for (let k = 0; k < 8; k++) {
          const rc = Math.floor(Math.random() * COLS), rr = Math.floor(Math.random() * ROWS);
          const z = zoneAtCell(rc, rr);
          if (!g.unlockedZones.has(z.id)) continue;
          const wx = rc * CELL + CELL / 2, wz = rr * CELL + CELL / 2;
          if (wx < 420 && wz < 460) continue;
          const cell = g.grid[rr * COLS + rc];
          if (cell.hp === 0 && Math.hypot(wx - p.x, wz - p.z) > 240) cell.hp = z.depth;
        }
      }
    } else {
      g.remainingSnow = countRemainingSnow();
      if (g.remainingSnow === 0) {
        triggerCampaignWin();
      }
    }

    g.particles.forEach((pt) => { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy -= 180 * dt; pt.z += pt.vz * dt; });
    g.particles = g.particles.filter((pt) => pt.exp > now && pt.y >= 0);
    g.popups = g.popups.filter((pp) => pp.exp > now);

    if (now - g.lastHudSync > 0.14) {
      g.lastHudSync = now;
      updateHud();
      if (g.upgrades.crown && !g.won) syncCrownBanner();
    }
    return false;
  }

  function getLiveCoach() {
    if (!g) return { cls: "", title: "Súgó", text: "" };
    if (g.won) return { cls: "good", title: "Súgó — Győzelem!", text: "Minden havat megtisztítottál!" };
    const bagCap = BAGS[g.bagIdx].cap;
    const curZ = zoneAtCell(Math.floor(g.p.x / CELL), Math.floor(g.p.z / CELL));
    if (g.upgrades.crown) {
      return { cls: "good", title: "Súgó — Végső tisztítás!", text: `Elállt a hó! Szedd fel a maradék ${g.remainingSnow.toLocaleString("hu-HU")} adag havat a pályáról a győzelemhez!` };
    }
    if (!g.upgrades.melter && g.bag >= bagCap * 0.9) {
      return {
        cls: "warn",
        title: "Súgó — Megtelt a zsák!",
        text: g.upgrades.teleSell
          ? "Nyomd meg az [E] gombot távoli eladáshoz vagy állj a sárga Eladó Zónára!"
          : "Sétálj vissza a bázison lévő sárga Eladó Zónára a pénzért!",
      };
    }
    if (COATS[g.coatIdx].tier < curZ.cold) {
      return { cls: "warn", title: `Súgó — Hideg (${curZ.name})!`, text: "Fagy miatt lassabb vagy! Fejlessz jobb Kabátot a jobb oldali boltban!" };
    }
    const nxtTool = TOOLS[g.toolIdx + 1];
    if (nxtTool && g.money >= nxtTool.cost) {
      return { cls: "good", title: "Súgó — Elérhető eszköz!", text: `Megveheted jobbra: ${nxtTool.name} (${nxtTool.cost.toLocaleString("hu-HU")} Ft) feladattal!` };
    }
    const nxtZone = ZONES.find((z) => !g.unlockedZones.has(z.id));
    if (nxtZone && g.money >= nxtZone.cost) {
      return { cls: "good", title: "Súgó — Új Zóna nyitható!", text: `Nyisd meg a(z) ${nxtZone.name} területet (${nxtZone.val}x több pénz havanként)!` };
    }
    return { cls: "", title: "Súgó — Mit csinálj?", text: "Szedj havat WASD-vel, majd a bázison add el! Fejleszd a Lapátot, Zsákot, Épületeket és nyiss értékesebb Zónákat az Északi Koronáig!" };
  }

  function updateCoachDom() {
    const el = document.getElementById("ty-coach");
    if (!el || !g) return;
    const c = getLiveCoach();
    el.className = `live-coach ${c.cls}`;
    el.innerHTML = `<strong>${c.title}</strong><span>${c.text}</span>`;
  }

  function updateHud() {
    if (!g) return;
    const bagCap = BAGS[g.bagIdx].cap;
    document.getElementById("ty-money").textContent = `Pénz: ${Math.floor(g.money).toLocaleString("hu-HU")}`;
    document.getElementById("ty-bag").textContent = g.upgrades.melter
      ? "Azonnali olvasztás"
      : `Zsák: ${Math.floor(g.bag)} / ${bagCap}`;
    document.getElementById("ty-tool").textContent = TOOLS[g.toolIdx].name;
    document.getElementById("ty-zones").textContent = g.upgrades.crown
      ? `Maradék hó: ${g.remainingSnow.toLocaleString("hu-HU")}`
      : `Zónák: ${g.unlockedZones.size} / ${ZONES.length}`;
    updateCoachDom();
  }

  function renderShop() {
    if (!g) return;
    const side = document.getElementById("ty-shop");
    side.innerHTML = "";

    const coachBox = document.createElement("div");
    coachBox.id = "ty-coach";
    side.appendChild(coachBox);
    updateCoachDom();

    const addHeader = (txt) => {
      const h = document.createElement("div");
      h.style = "font-weight:800; font-size:12px; color:#fde68a; margin:5px 0 2px;";
      h.textContent = txt;
      side.appendChild(h);
    };

    addHeader("Eszközök & Felszerelés (Feladattal)");
    const nxtTool = TOOLS[g.toolIdx + 1];
    if (nxtTool) {
      const b = document.createElement("button");
      b.className = "btn primary sm full shop-btn-col";
      b.innerHTML = `<span class="shop-btn-top"><span>${nxtTool.name}</span><span>${nxtTool.cost.toLocaleString("hu-HU")}</span></span><span class="shop-btn-desc">${nxtTool.desc} (sugár: ${nxtTool.rad}, erő: ${nxtTool.power}x)</span>`;
      b.onclick = () => buyStepUpgrade(TOOLS, "toolIdx", "Eszköz");
      side.appendChild(b);
    }
    const nxtBag = BAGS[g.bagIdx + 1];
    if (nxtBag && !g.upgrades.melter) {
      const b = document.createElement("button");
      b.className = "btn sm full shop-btn-col";
      b.innerHTML = `<span class="shop-btn-top"><span>${nxtBag.name}</span><span>${nxtBag.cost.toLocaleString("hu-HU")}</span></span><span class="shop-btn-desc">Több hó fér a zsákba eladás előtt (${nxtBag.cap} hely)</span>`;
      b.onclick = () => buyStepUpgrade(BAGS, "bagIdx", "Hózsák");
      side.appendChild(b);
    }
    const nxtBoot = BOOTS[g.bootIdx + 1];
    if (nxtBoot) {
      const b = document.createElement("button");
      b.className = "btn sm full shop-btn-col";
      b.innerHTML = `<span class="shop-btn-top"><span>${nxtBoot.name}</span><span>${nxtBoot.cost.toLocaleString("hu-HU")}</span></span><span class="shop-btn-desc">Gyorsabb mozgás a hóban</span>`;
      b.onclick = () => buyStepUpgrade(BOOTS, "bootIdx", "Sebesség");
      side.appendChild(b);
    }
    const nxtCoat = COATS[g.coatIdx + 1];
    if (nxtCoat) {
      const b = document.createElement("button");
      b.className = "btn sm full shop-btn-col";
      b.innerHTML = `<span class="shop-btn-top"><span>${nxtCoat.name}</span><span>${nxtCoat.cost.toLocaleString("hu-HU")}</span></span><span class="shop-btn-desc">Véd a mélyebb zónák fagyos lassítása ellen</span>`;
      b.onclick = () => buyStepUpgrade(COATS, "coatIdx", "Fagyvédelem");
      side.appendChild(b);
    }

    addHeader("3D Bázis Épületek");
    BASE_FACILITIES.forEach((f) => {
      const lvl = g.facilities[f.id];
      const cost = Math.round(f.baseCost * Math.pow(2.4, lvl - 1));
      const b = document.createElement("button");
      b.className = "btn sm full shop-btn-col"; b.disabled = lvl >= 6;
      b.innerHTML = `<span class="shop-btn-top"><span>${f.name} (Lv.${lvl}/6)</span><span>${lvl >= 6 ? "MAX" : cost.toLocaleString("hu-HU")}</span></span><span class="shop-btn-desc">${f.desc}</span>`;
      b.onclick = () => upgradeFacility(f.id);
      side.appendChild(b);
    });

    addHeader("Területek Feloldása (8 Zóna)");
    ZONES.slice(1).forEach((z) => {
      const owned = g.unlockedZones.has(z.id);
      const b = document.createElement("button");
      b.className = `btn sm full ${owned ? "good" : ""}`;
      b.disabled = owned;
      b.style.justifyContent = "space-between";
      b.innerHTML = `<span>${z.name} (${z.val}x ár)</span><span>${owned ? "OK" : z.cost.toLocaleString("hu-HU")}</span>`;
      b.onclick = () => unlockZone(z.id);
      side.appendChild(b);
    });

    addHeader("Eladás & Automatizálás");
    AUTOMATION.forEach((u) => {
      const owned = g.upgrades[u.id];
      const b = document.createElement("button");
      b.className = `btn sm full shop-btn-col ${owned ? "good" : "warn"}`;
      b.disabled = owned;
      b.innerHTML = `<span class="shop-btn-top"><span>${u.name}</span><span>${owned ? "OK" : u.cost.toLocaleString("hu-HU")}</span></span><span class="shop-btn-desc">${u.desc}</span>`;
      b.onclick = () => buyAutomation(u.id);
      side.appendChild(b);
    });
  }

  // ---------- TRUE 3D CAMERA & RASTER HELPERS ----------
  function updateCamera() {
    const yaw = g.cam.yaw, pitch = g.cam.pitch, dist = g.cam.dist;
    const sinY = Math.sin(yaw), cosY = Math.cos(yaw);
    const sinP = Math.sin(pitch), cosP = Math.cos(pitch);
    Rx = cosY; Rz = -sinY;
    Fx = sinY * cosP; Fy = -sinP; Fz = cosY * cosP;
    Ux = sinY * sinP; Uy = cosP;  Uz = cosY * sinP;
    const tgtY = 34;
    eyeX = g.p.x - Fx * dist;
    eyeY = tgtY - Fy * dist;
    eyeZ = g.p.z - Fz * dist;
    horizonY = VH * 0.67 - Math.tan(pitch) * FOV;
  }

  function toCam(wx, wy, wz) {
    const dx = wx - eyeX, dy = wy - eyeY, dz = wz - eyeZ;
    return {
      cx: dx * Rx + dz * Rz,
      cy: dx * Ux + dy * Uy + dz * Uz,
      cz: dx * Fx + dy * Fy + dz * Fz,
    };
  }

  function projPoint(wx, wy, wz) {
    const dx = wx - eyeX, dy = wy - eyeY, dz = wz - eyeZ;
    const cz = dx * Fx + dy * Fy + dz * Fz;
    if (cz < NEAR) return null;
    const cx = dx * Rx + dz * Rz;
    const cy = dx * Ux + dy * Uy + dz * Uz;
    const inv = FOV / cz;
    return { x: VW * 0.5 + cx * inv, y: VH * 0.67 - cy * inv, s: inv, z: cz };
  }

  function clipNearPoly(camPts) {
    const out = [];
    const n = camPts.length;
    for (let i = 0; i < n; i++) {
      const a = camPts[i];
      const b = camPts[(i + 1) % n];
      const ina = a.cz >= NEAR;
      const inb = b.cz >= NEAR;
      if (ina && inb) {
        out.push(b);
      } else if (ina && !inb) {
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

  function drawWorldQuad(ctx, pts3, fill, stroke = null, lineWidth = 1) {
    const cpts = pts3.map((q) => toCam(q[0], q[1], q[2]));
    const allIn = cpts.every((q) => q.cz >= NEAR);
    const poly = allIn ? cpts : clipNearPoly(cpts);
    if (poly.length < 3) return;
    ctx.beginPath();
    for (let i = 0; i < poly.length; i++) {
      const inv = FOV / poly[i].cz;
      const sx = VW * 0.5 + poly[i].cx * inv;
      const sy = VH * 0.67 - poly[i].cy * inv;
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
  }

  function fogRgb(rgb, cz) {
    const f = Math.max(0, Math.min(0.75, (cz - 620) / 720));
    const r = Math.round(rgb[0] + (FOG_COL[0] - rgb[0]) * f);
    const gr = Math.round(rgb[1] + (FOG_COL[1] - rgb[1]) * f);
    const b = Math.round(rgb[2] + (FOG_COL[2] - rgb[2]) * f);
    return `rgb(${r},${gr},${b})`;
  }

  // Draw a true 3D axis-aligned box with back-face culling
  function draw3DBox(ctx, x0, y0, z0, x1, y1, z1, topCol, sideXCol, sideZCol, stroke = null) {
    // Bottom only if eye under box
    if (eyeY < y0) {
      drawWorldQuad(ctx, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], sideXCol, stroke);
    }
    // Side X face (west or east)
    if (eyeX < x0) {
      drawWorldQuad(ctx, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], sideXCol, stroke);
    } else if (eyeX > x1) {
      drawWorldQuad(ctx, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], sideXCol, stroke);
    }
    // Side Z face (south or north)
    if (eyeZ < z0) {
      drawWorldQuad(ctx, [[x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]], sideZCol, stroke);
    } else if (eyeZ > z1) {
      drawWorldQuad(ctx, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], sideZCol, stroke);
    }
    // Top face
    if (eyeY >= y1) {
      drawWorldQuad(ctx, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], topCol, stroke);
    }
  }

  // Draw an oriented 3D box rotated by yaw around local center (cx, cz)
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
    // Sort faces of convex rotated box by centroid cam Z back-to-front
    const scored = faces.map((fc) => {
      const pts = fc.idx.map((i) => verts[i]);
      let mz = 0;
      for (const p of pts) mz += (p[0] - eyeX) * Fx + (p[1] - eyeY) * Fy + (p[2] - eyeZ) * Fz;
      return { pts, col: fc.col, mz };
    }).sort((a, b) => b.mz - a.mz);
    for (let i = 0; i < scored.length; i++) {
      drawWorldQuad(ctx, scored[i].pts, scored[i].col, "rgba(255,255,255,0.12)");
    }
  }

  function draw3DPyramid(ctx, cx, y0, cz, r, h, c1, c2) {
    const apex = [cx, y0 + h, cz];
    const corners = [
      [cx - r, y0, cz - r], [cx + r, y0, cz - r],
      [cx + r, y0, cz + r], [cx - r, y0, cz + r],
    ];
    const faces = [];
    for (let i = 0; i < 4; i++) {
      const a = corners[i], b = corners[(i + 1) % 4];
      const mz = ((a[0] + b[0] + apex[0]) / 3 - eyeX) * Fx + ((y0 * 2 + y0 + h) / 3 - eyeY) * Fy + ((a[2] + b[2] + apex[2]) / 3 - eyeZ) * Fz;
      faces.push({ pts: [a, b, apex], col: i % 2 === 0 ? c1 : c2, mz });
    }
    faces.sort((a, b) => b.mz - a.mz);
    for (let i = 0; i < faces.length; i++) drawWorldQuad(ctx, faces[i].pts, faces[i].col);
  }

  function drawSkyAndMountains(ctx, now) {
    const hY = Math.max(40, Math.min(VH * 0.42, horizonY));
    const skyG = ctx.createLinearGradient(0, 0, 0, hY + 25);
    skyG.addColorStop(0, "#050d1c");
    skyG.addColorStop(0.55, "#0e2240");
    skyG.addColorStop(1, "#1e3e5c");
    ctx.fillStyle = skyG;
    ctx.fillRect(0, 0, VW, hY + 30);

    // Ground horizon base below horizon
    const grG = ctx.createLinearGradient(0, hY, 0, VH);
    grG.addColorStop(0, "#142c44");
    grG.addColorStop(0.28, "#10241d");
    grG.addColorStop(1, "#0b1a14");
    ctx.fillStyle = grG;
    ctx.fillRect(0, hY, VW, VH - hY);

    // Stars rotating with yaw
    const yawFrac = (g.cam.yaw / (Math.PI * 2)) % 1;
    ctx.fillStyle = "#ffffff";
    for (const s of g.stars) {
      if (s.y > hY - 12) continue;
      let sx = ((s.u - yawFrac + 2) % 1) * VW;
      ctx.globalAlpha = 0.45 + 0.5 * Math.sin(now * 2.2 + s.tw);
      ctx.fillRect(sx, s.y, s.r, s.r);
    }
    ctx.globalAlpha = 1;

    // Aurora Borealis ribbon
    ctx.save();
    ctx.beginPath();
    const aurY = hY * 0.45;
    ctx.moveTo(0, aurY);
    for (let x = 0; x <= VW; x += 40) {
      const wv = Math.sin(x * 0.008 + g.cam.yaw * 2 + now * 0.7) * 16 + Math.cos(x * 0.015 - now * 0.5) * 9;
      ctx.lineTo(x, aurY + wv);
    }
    ctx.lineTo(VW, 0); ctx.lineTo(0, 0); ctx.closePath();
    const ag = ctx.createLinearGradient(0, 0, 0, aurY + 30);
    ag.addColorStop(0, "rgba(16, 185, 129, 0)");
    ag.addColorStop(0.6, "rgba(52, 211, 153, 0.14)");
    ag.addColorStop(1, "rgba(56, 189, 248, 0.22)");
    ctx.fillStyle = ag;
    ctx.fill();
    ctx.restore();

    // Distant 3D snowy mountain silhouettes wrapping 360°
    for (const m of g.mountains) {
      let rel = ((m.ang - g.cam.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      if (Math.abs(rel) > 1.35) continue;
      const sx = VW * 0.5 + Math.tan(rel) * FOV * 0.85;
      const my = hY + 8;
      ctx.fillStyle = "#162d47";
      ctx.beginPath();
      ctx.moveTo(sx - m.w, my);
      ctx.lineTo(sx, my - m.h);
      ctx.lineTo(sx + m.w, my);
      ctx.closePath();
      ctx.fill();
      // Snow cap
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath();
      ctx.moveTo(sx - m.w * 0.34, my - m.h * 0.66);
      ctx.lineTo(sx, my - m.h);
      ctx.lineTo(sx + m.w * 0.34, my - m.h * 0.66);
      ctx.lineTo(sx, my - m.h * 0.56);
      ctx.closePath();
      ctx.fill();
    }
  }

  function draw3DCharacter(ctx, now) {
    const p = g.p;
    const isFrozen = p.fullFreezeUntil > now;
    const isCold = COATS[g.coatIdx].tier < zoneAtCell(Math.floor(p.x / CELL), Math.floor(p.z / CELL)).cold;
    const swing = p.moving ? Math.sin(p.walkPhase) * 9 : 0;
    const sinA = Math.sin(p.aim), cosA = Math.cos(p.aim);
    const rxA = cosA, rzA = -sinA; // local right vector of character

    // Ground shadow
    const sh = projPoint(p.x, 0.5, p.z);
    if (sh) {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath();
      ctx.ellipse(sh.x, sh.y, 17 * sh.s, 9 * sh.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Left & Right 3D boots/legs
    draw3DRotBox(ctx, p.x - rxA * 6 + sinA * swing, 8, p.z - rzA * 6 + cosA * swing, 4.5, 8, 5, p.aim, "#334155", "#0f172a", "#1e293b");
    draw3DRotBox(ctx, p.x + rxA * 6 - sinA * swing, 8, p.z + rzA * 6 - cosA * swing, 4.5, 8, 5, p.aim, "#334155", "#0f172a", "#1e293b");

    // Torso (winter coat, icy blue if frozen)
    const coatTop = isFrozen ? "#7dd3fc" : "#ef4444";
    const coatSX  = isFrozen ? "#0284c7" : "#b91c1c";
    const coatSZ  = isFrozen ? "#0369a1" : "#dc2626";
    draw3DRotBox(ctx, p.x, 26, p.z, 11, 10, 7, p.aim, coatTop, coatSX, coatSZ);

    // Scarf
    draw3DRotBox(ctx, p.x, 37, p.z, 9.5, 2.2, 7.5, p.aim, "#fde047", "#ca8a04", "#eab308");

    // Head
    draw3DRotBox(ctx, p.x, 46, p.z, 8.5, 8, 8.5, p.aim, "#fed7aa", "#d97706", "#f59e0b");

    // Christmas Santa Hat + white pom-pom
    draw3DRotBox(ctx, p.x, 55, p.z, 9.2, 2.5, 9.2, p.aim, "#f8fafc", "#cbd5e1", "#e2e8f0");
    draw3DPyramid(ctx, p.x, 57, p.z, 9, 13, "#dc2626", "#991b1b");

    // 3D Held Tool in front of player
    const ti = g.toolIdx;
    const tx = p.x + sinA * 22 + rxA * 7;
    const tz = p.z + cosA * 22 + rzA * 7;
    if (ti === 0) {
      draw3DRotBox(ctx, tx, 20, tz, 2, 1.5, 11, p.aim, "#cbd5e1", "#64748b", "#94a3b8");
      draw3DRotBox(ctx, tx + sinA * 10, 17, tz + cosA * 10, 4.5, 1.5, 4, p.aim, "#f8fafc", "#94a3b8", "#cbd5e1");
    } else if (ti <= 2) {
      draw3DRotBox(ctx, tx, 20, tz, 2.5, 2, 13, p.aim, "#b45309", "#78350f", "#92400e");
      const hCol = ti === 1 ? "#fbbf24" : "#38bdf8";
      draw3DRotBox(ctx, tx + sinA * 13, 15, tz + cosA * 13, 13, 2, 4.5, p.aim, hCol, "#0369a1", "#0284c7");
    } else if (ti <= 5) {
      draw3DRotBox(ctx, tx + sinA * 6, 22, tz + cosA * 6, 12, 6, 11, p.aim, "#38bdf8", "#0369a1", "#0284c7");
    } else {
      const pCol = ti >= 7 ? "#f43f5e" : "#fbbf24";
      draw3DRotBox(ctx, tx + sinA * 10, 22, tz + cosA * 10, 22, 7, 10, p.aim, pCol, "#991b1b", "#b45309");
    }

    // Status tag above player
    const hp = projPoint(p.x, 76, p.z);
    if (hp) {
      ctx.font = "800 12px system-ui"; ctx.textAlign = "center";
      if (isFrozen) {
        ctx.fillStyle = "#38bdf8";
        ctx.fillText("LEFAGYVA!", hp.x, hp.y);
      } else if (p.cocoaUntil > now) {
        ctx.fillStyle = "#fde047";
        ctx.fillText("TURBÓ!", hp.x, hp.y);
      } else if (isCold) {
        ctx.fillStyle = "#7dd3fc";
        ctx.fillText("Fázol! (Végy kabátot)", hp.x, hp.y);
      }
    }
  }

  function draw() {
    const canvas = document.getElementById("ty-canvas");
    const ctx = canvas.getContext("2d");
    const now = performance.now() / 1000;

    updateCamera();
    drawSkyAndMountains(ctx, now);

    // 1. 3D Floor Tiles (coarse 4x4 cell quads for crisp perspective grid)
    const p = g.p;
    const cMin = Math.max(0, Math.floor((p.x - 1200) / (CELL * 4)) * 4);
    const cMax = Math.min(COLS, Math.ceil((p.x + 1200) / (CELL * 4)) * 4);
    const rMin = Math.max(0, Math.floor((p.z - 1200) / (CELL * 4)) * 4);
    const rMax = Math.min(ROWS, Math.ceil((p.z + 1200) / (CELL * 4)) * 4);

    for (let r = rMin; r < rMax; r += 4) {
      for (let c = cMin; c < cMax; c += 4) {
        const z = zoneAtCell(c, r);
        const x0 = c * CELL, z0 = r * CELL;
        const x1 = Math.min(COLS, c + 4) * CELL;
        const z1 = Math.min(ROWS, r + 4) * CELL;
        const mid = toCam((x0 + x1) * 0.5, 0, (z0 + z1) * 0.5);
        if (mid.cz < -180 || mid.cz > 1350) continue;
        drawWorldQuad(ctx, [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]], z.floor, "rgba(255,255,255,0.06)", 1);
      }
    }

    // Locked / unlocked zone border lines in 3D
    ZONES.forEach((z) => {
      if (z.id === 0) return;
      const unlocked = g.unlockedZones.has(z.id);
      const col = unlocked ? "rgba(74, 222, 128, 0.35)" : "rgba(239, 68, 68, 0.85)";
      const x0 = z.x0 * CELL, z0 = z.y0 * CELL, x1 = z.x1 * CELL, z1 = z.y1 * CELL;
      const corners = [[x0, 2, z0], [x1, 2, z0], [x1, 2, z1], [x0, 2, z1]];
      drawWorldQuad(ctx, corners, null, col, unlocked ? 2 : 3.5);
    });

    // Sell pad in 3D ground layer
    const sp = projPoint(SELL_PAD.x, 2, SELL_PAD.z);
    if (sp) {
      const pr = SELL_PAD.r * sp.s;
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.scale(1, Math.max(0.32, Math.sin(g.cam.pitch) * 1.15));
      ctx.beginPath(); ctx.arc(0, 0, pr, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(251, 191, 36, 0.25)"; ctx.fill();
      ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 4; ctx.stroke();
      ctx.restore();
      ctx.font = `800 ${Math.max(10, Math.round(13 * sp.s * 0.7))}px system-ui`;
      ctx.fillStyle = "#fef08a"; ctx.textAlign = "center";
      ctx.fillText("HÓ ELADÁS", sp.x, sp.y - 14 * sp.s);
    }

    // 2. Collect all 3D above-ground objects and sort Back-to-Front
    const items = [];

    // 3D Snow blocks within range
    const scMin = Math.max(0, Math.floor((p.x - 1020) / CELL));
    const scMax = Math.min(COLS - 1, Math.ceil((p.x + 1020) / CELL));
    const srMin = Math.max(0, Math.floor((p.z - 1020) / CELL));
    const srMax = Math.min(ROWS - 1, Math.ceil((p.z + 1020) / CELL));

    for (let r = srMin; r <= srMax; r++) {
      for (let c = scMin; c <= scMax; c++) {
        const cell = g.grid[r * COLS + c];
        if (cell.hp <= 0) continue;
        const wx = c * CELL + CELL * 0.5, wz = r * CELL + CELL * 0.5;
        const cm = toCam(wx, 10, wz);
        if (cm.cz < -30 || cm.cz > 1080) continue;
        if (Math.abs(cm.cx) > cm.cz * 0.95 + 120) continue;
        const z = zoneAtCell(c, r);
        const ratio = Math.min(1, cell.hp / cell.max);
        const h = 8 + ratio * (6 + z.depth * 6.5);
        items.push({ depth: cm.cz, type: "snow", c, r, z, h, cz: cm.cz, bonus: cell.bonus });
      }
    }

    // 3D Base Facilities
    items.push({ depth: toCam(98, 20, 150).cz, type: "fac", id: "furnace", x: 98, z: 150 });
    items.push({ depth: toCam(213, 20, 150).cz, type: "fac", id: "crystal", x: 213, z: 150 });
    items.push({ depth: toCam(328, 20, 150).cz, type: "fac", id: "tower", x: 328, z: 150 });

    // Zone Lock Signs
    ZONES.forEach((z) => {
      if (z.id === 0 || g.unlockedZones.has(z.id)) return;
      const lx = (z.x0 + z.x1) * CELL * 0.5, lz = (z.y0 + z.y1) * CELL * 0.5;
      const cm = toCam(lx, 30, lz);
      if (cm.cz > 20 && cm.cz < 1300) items.push({ depth: cm.cz, type: "zoneSign", z, x: lx, cz: lz });
    });

    // Trees
    g.trees.forEach((t) => {
      const cm = toCam(t.x, 30, t.z);
      if (cm.cz > -40 && cm.cz < 1180 && Math.abs(cm.cx) < cm.cz * 0.98 + 140) {
        items.push({ depth: cm.cz, type: "tree", t });
      }
    });

    // Streetlamps
    g.lamps.forEach((lm) => {
      const cm = toCam(lm.x, 30, lm.z);
      if (cm.cz > -40 && cm.cz < 1180) items.push({ depth: cm.cz, type: "lamp", lm });
    });

    // Bots
    g.bots.forEach((b) => {
      const cm = toCam(b.x, 15, b.z);
      if (cm.cz > -40 && cm.cz < 1180) items.push({ depth: cm.cz, type: "bot", b });
    });

    // Player
    items.push({ depth: toCam(p.x, 22, p.z).cz, type: "player" });

    // Particles
    g.particles.forEach((pt) => {
      const cm = toCam(pt.x, pt.y, pt.z);
      if (cm.cz > NEAR && cm.cz < 1100) items.push({ depth: cm.cz, type: "part", pt });
    });

    items.sort((a, b) => b.depth - a.depth);

    // 3. Render sorted 3D scene!
    for (const it of items) {
      if (it.type === "snow") {
        const x0 = it.c * CELL + 1, z0 = it.r * CELL + 1;
        const x1 = x0 + CELL - 2, z1 = z0 + CELL - 2;
        const unlocked = g.unlockedZones.has(it.z.id);
        const tC = unlocked ? fogRgb(it.z.top, it.cz) : "#64748b";
        const xC = unlocked ? fogRgb(it.z.sideX, it.cz) : "#334155";
        const zC = unlocked ? fogRgb(it.z.sideZ, it.cz) : "#475569";
        draw3DBox(ctx, x0, 0, z0, x1, it.h, z1, tC, xC, zC);
        if (it.bonus && unlocked) {
          const spk = projPoint(x0 + CELL * 0.5, it.h + 4 + Math.sin(now * 4 + it.c) * 2, z0 + CELL * 0.5);
          if (spk) {
            ctx.fillStyle = it.bonus === "cocoa" ? "#fb923c" : "#fde047";
            ctx.beginPath(); ctx.arc(spk.x, spk.y, Math.max(2, 4.5 * spk.s), 0, Math.PI * 2); ctx.fill();
          }
        }
      } else if (it.type === "tree") {
        const t = it.t, s = t.s;
        draw3DBox(ctx, t.x - 6 * s, 0, t.z - 6 * s, t.x + 6 * s, 26 * s, t.z + 6 * s, "#78350f", "#451a03", "#5c2506");
        draw3DPyramid(ctx, t.x, 22 * s, t.z, 26 * s, 32 * s, "#166534", "#14532d");
        draw3DPyramid(ctx, t.x, 42 * s, t.z, 20 * s, 28 * s, "#16a34a", "#15803d");
        draw3DPyramid(ctx, t.x, 60 * s, t.z, 13 * s, 22 * s, "#f8fafc", "#cbd5e1");
      } else if (it.type === "lamp") {
        const lm = it.lm;
        draw3DBox(ctx, lm.x - 4, 0, lm.z - 4, lm.x + 4, 66, lm.z + 4, "#475569", "#1e293b", "#334155");
        draw3DBox(ctx, lm.x - 8, 66, lm.z - 8, lm.x + 8, 78, lm.z + 8, "#fef08a", "#eab308", "#facc15");
        const lp = projPoint(lm.x, 72, lm.z);
        if (lp) {
          const gr = ctx.createRadialGradient(lp.x, lp.y, 2, lp.x, lp.y, 55 * lp.s);
          gr.addColorStop(0, "rgba(251, 191, 36, 0.35)");
          gr.addColorStop(1, "rgba(251, 191, 36, 0)");
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(lp.x, lp.y, 55 * lp.s, 0, Math.PI * 2); ctx.fill();
        }
      } else if (it.type === "fac") {
        const lvl = g.facilities[it.id];
        const h = 42 + lvl * 10;
        if (it.id === "furnace") {
          draw3DBox(ctx, it.x - 36, 0, it.z - 28, it.x + 36, h, it.z + 28, "#fb923c", "#9a3412", "#c2410c", "rgba(255,255,255,0.2)");
          draw3DPyramid(ctx, it.x, h, it.z, 40, 22, "#ea580c", "#9a3412");
          const fp = projPoint(it.x, h + 30, it.z);
          if (fp) {
            ctx.font = "800 12px system-ui"; ctx.fillStyle = "#fef08a"; ctx.textAlign = "center";
            ctx.fillText(`Kemence Lv.${lvl}`, fp.x, fp.y);
          }
        } else if (it.id === "crystal") {
          draw3DBox(ctx, it.x - 34, 0, it.z - 28, it.x + 34, h, it.z + 28, "#38bdf8", "#0369a1", "#0284c7", "rgba(255,255,255,0.2)");
          draw3DRotBox(ctx, it.x, h + 18 + Math.sin(now * 3) * 4, it.z, 12, 12, 12, now * 1.6, "#bae6fd", "#0ea5e9", "#38bdf8");
          const cp = projPoint(it.x, h + 40, it.z);
          if (cp) {
            ctx.font = "800 12px system-ui"; ctx.fillStyle = "#bae6fd"; ctx.textAlign = "center";
            ctx.fillText(`Kristály Lv.${lvl}`, cp.x, cp.y);
          }
        } else {
          draw3DBox(ctx, it.x - 32, 0, it.z - 28, it.x + 32, h + 8, it.z + 28, "#4ade80", "#14532d", "#15803d", "rgba(255,255,255,0.2)");
          draw3DRotBox(ctx, it.x, h + 20, it.z, 22, 4, 14, now * 1.2, "#e2e8f0", "#64748b", "#94a3b8");
          const tp = projPoint(it.x, h + 38, it.z);
          if (tp) {
            ctx.font = "800 12px system-ui"; ctx.fillStyle = "#bbf7d0"; ctx.textAlign = "center";
            ctx.fillText(`Torony Lv.${lvl}`, tp.x, tp.y);
          }
        }
      } else if (it.type === "bot") {
        const b = it.b;
        const paused = g.botsPausedUntil > now;
        const sc = 8 + b.kind * 2.5;
        draw3DRotBox(ctx, b.x, sc * 0.8, b.z, sc, sc * 0.7, sc, b.aim || 0, paused ? "#93c5fd" : b.col, "#1e293b", "#334155");
        const bp = projPoint(b.x, sc * 2 + 16, b.z);
        if (bp) {
          ctx.font = `800 ${Math.max(11, Math.round(14 * bp.s * 0.65))}px system-ui`;
          ctx.fillStyle = paused ? "#93c5fd" : "#ffffff";
          ctx.textAlign = "center";
          ctx.fillText(paused ? "FAGY" : b.icon, bp.x, bp.y);
        }
      } else if (it.type === "player") {
        draw3DCharacter(ctx, now);
      } else if (it.type === "part") {
        const pp = projPoint(it.pt.x, it.pt.y, it.pt.z);
        if (pp) {
          const sz = Math.max(2, 5 * pp.s);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(pp.x - sz * 0.5, pp.y - sz * 0.5, sz, sz);
        }
      } else if (it.type === "zoneSign") {
        const sp2 = projPoint(it.x, 45, it.cz);
        if (sp2) {
          ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
          ctx.fillRect(sp2.x - 110, sp2.y - 16, 220, 32);
          ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 1.5;
          ctx.strokeRect(sp2.x - 110, sp2.y - 16, 220, 32);
          ctx.fillStyle = "#fde047"; ctx.font = "800 12px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(`ZÁRVA: ${it.z.name} (${it.z.cost.toLocaleString("hu-HU")})`, sp2.x, sp2.y);
        }
      }
    }

    // 4. Floating 3D popups
    g.popups.forEach((pp) => {
      const pr = projPoint(pp.x, pp.y + (1 - (pp.exp - now)) * 34, pp.z);
      if (!pr) return;
      ctx.fillStyle = "#fde047"; ctx.font = "900 15px system-ui"; ctx.textAlign = "center";
      ctx.fillText(pp.text, pr.x, pr.y);
    });

    // 5. Screen-space falling snow
    ctx.fillStyle = "rgba(255,255,255,0.52)";
    g.flakes.forEach((f) => {
      if (f.gone) return;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    });

    // 6. Camera & Live Coach hint badge (top-left)
    ctx.fillStyle = "rgba(9, 26, 20, 0.78)";
    ctx.fillRect(12, 12, 290, 28);
    ctx.strokeStyle = "#488e73"; ctx.lineWidth = 1.5; ctx.strokeRect(12, 12, 290, 28);
    ctx.fillStyle = "#e2e8f0"; ctx.font = "700 12px system-ui"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText("3D Kamera: Egérrel forgat / Q-R / Görgő zoom", 20, 26);

    const coach = getLiveCoach();
    ctx.font = "700 11.5px system-ui";
    const cTxt = `Súgó: ${coach.text}`;
    const cW = Math.min(VW - 205, Math.max(320, ctx.measureText(cTxt).width + 20));
    ctx.fillStyle = "rgba(9, 26, 20, 0.85)"; ctx.fillRect(12, 46, cW, 24);
    ctx.strokeStyle = coach.cls === "good" ? "#4ade80" : coach.cls === "warn" ? "#fbbf24" : "#38bdf8";
    ctx.lineWidth = 1.2; ctx.strokeRect(12, 46, cW, 24);
    ctx.fillStyle = "#fde68a"; ctx.fillText(cTxt, 20, 58);

    // 7. Minimap (top-right)
    const mw = 165, mh = 110, mx = VW - mw - 12, my = 12;
    ctx.fillStyle = "rgba(9, 26, 20, 0.86)"; ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = "#488e73"; ctx.lineWidth = 2; ctx.strokeRect(mx, my, mw, mh);
    ZONES.forEach((z) => {
      ctx.fillStyle = g.unlockedZones.has(z.id) ? "rgba(56, 189, 248, 0.28)" : "rgba(239, 68, 68, 0.25)";
      ctx.fillRect(mx + (z.x0 / COLS) * mw, my + (z.y0 / ROWS) * mh, ((z.x1 - z.x0) / COLS) * mw, ((z.y1 - z.y0) / ROWS) * mh);
    });
    if (g.upgrades.crown && !g.won) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      const cw = mw / COLS, ch = mh / ROWS;
      for (let rr = 0; rr < ROWS; rr++) {
        for (let rc = 0; rc < COLS; rc++) {
          if (g.grid[rr * COLS + rc].hp > 0) {
            ctx.fillRect(mx + rc * cw, my + rr * ch, Math.max(1.8, cw), Math.max(1.8, ch));
          }
        }
      }
    }
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(mx + (SELL_PAD.x / WORLD_W) * mw - 2, my + (SELL_PAD.z / WORLD_H) * mh - 2, 5, 5);
    const pxM = mx + (p.x / WORLD_W) * mw, pzM = my + (p.z / WORLD_H) * mh;
    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(pxM, pzM); ctx.lineTo(pxM + Math.sin(g.cam.yaw) * 14, pzM + Math.cos(g.cam.yaw) * 14); ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(pxM, pzM, 3.5, 0, Math.PI * 2); ctx.fill();

    // 8. Final Victory Overlay after clearing all snow
    if (g.won) {
      ctx.fillStyle = "rgba(4, 18, 12, 0.72)";
      ctx.fillRect(0, 0, VW, VH);
      ctx.fillStyle = "#0b291e";
      ctx.fillRect(VW * 0.5 - 330, VH * 0.5 - 95, 660, 190);
      ctx.strokeStyle = "#22c55e";
      ctx.lineWidth = 3;
      ctx.strokeRect(VW * 0.5 - 330, VH * 0.5 - 95, 660, 190);
      ctx.textAlign = "center";
      ctx.fillStyle = "#4ade80";
      ctx.font = "900 30px system-ui";
      ctx.fillText("SIKERESEN VÉGIGVITTED A JÁTÉKOT!", VW * 0.5, VH * 0.5 - 36);
      ctx.fillStyle = "#f1f5f9";
      ctx.font = "700 18px system-ui";
      ctx.fillText("Elállt a hóesés, és az összes maradék havat felszedted!", VW * 0.5, VH * 0.5 + 8);
      ctx.fillStyle = "#fde047";
      ctx.font = "800 17px system-ui";
      const sec = Math.max(1, Math.ceil(g.resetCountdown));
      ctx.fillText(`A játék elölről indul: ${sec} mp múlva...`, VW * 0.5, VH * 0.5 + 52);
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
