// Two-Player Cooperative 3D Puzzle Platformer ("Teli Paros Kaland" - It Takes Two style)
window.CoopGame = (() => {
  const VW = 1200;
  const VH = 640;
  const GRAV = 1580;
  const FOV = 700;
  const NEAR = 40;

  let g = null;
  let rafId = null;
  let lastMs = 0;
  let keys = new Set();
  let app = null;

  // Per-frame 3D camera basis
  let eyeX = 0, eyeY = 0, eyeZ = 0;
  let Rx = 1, Rz = 0, Ux = 0, Uy = 1, Uz = 0, Fx = 0, Fy = 0, Fz = 1;
  let horizonY = 170;

  function buildStage(num) {
    if (num === 1) {
      return {
        name: "1. Pálya: A Kettős Híd Műhelye",
        width: 1900,
        spawn1: { x: 70, y: 490 },
        spawn2: { x: 130, y: 490 },
        platforms: [
          { x: 0, y: 550, w: 480, h: 90, kind: "floor" },
          { x: 720, y: 550, w: 540, h: 90, kind: "floor" },
          { x: 860, y: 445, w: 280, h: 26 },
          { x: 1480, y: 550, w: 420, h: 90, kind: "floor" },
        ],
        bridges: [
          { id: "br1", x: 480, y: 550, w: 240, h: 26, color: "#38bdf8", openByPlate: "pl1", openByTerminal: "t1", lockedOpen: false },
          { id: "br2", x: 1260, y: 550, w: 220, h: 26, color: "#fbbf24", openByPlate: "pl2", openByTerminal: null, lockedOpen: false },
        ],
        elevators: [],
        plates: [
          { id: "pl1", x: 350, y: 538, w: 68, h: 12, color: "#38bdf8", label: "Kék Híd", active: false },
          { id: "pl2", x: 1170, y: 538, w: 72, h: 12, color: "#fbbf24", label: "Arany Híd", active: false },
        ],
        crates: [
          { id: "c1", x: 960, y: 405, homeX: 960, homeY: 405, w: 40, h: 40, vx: 0, vy: 0, color: "#fbbf24" },
        ],
        barriers: [],
        movers: [],
        lavas: [
          { x: 480, y: 605, w: 240, h: 35 },
          { x: 1260, y: 605, w: 220, h: 35 },
        ],
        jumpPads: [{ x: 775, y: 534, w: 52, h: 16 }],
        checkpoints: [{ x: 745, y: 500 }],
        terminals: [
          { id: "t1", x: 800, y: 498, w: 38, h: 52, color: "#38bdf8", solved: false, title: "Hídzár Rögzítése", unlocksBridge: "br1" },
          { id: "t2", x: 1580, y: 498, w: 38, h: 52, color: "#4ade80", solved: false, title: "Páros Portál Aktiválása", unlocksPortal: true },
        ],
        portal: { x: 1740, y: 458, w: 74, h: 92 },
      };
    }

    if (num === 2) {
      return {
        name: "2. Pálya: A Fagyos Lift-Torony",
        width: 2040,
        spawn1: { x: 65, y: 490 },
        spawn2: { x: 125, y: 490 },
        platforms: [
          { x: 0, y: 550, w: 520, h: 90, kind: "floor" },
          { x: 760, y: 550, w: 620, h: 90, kind: "floor" },
          { x: 940, y: 425, w: 380, h: 26 },
          { x: 1560, y: 510, w: 480, h: 130, kind: "floor" },
        ],
        bridges: [
          { id: "br1", x: 520, y: 550, w: 240, h: 26, color: "#38bdf8", openByPlate: "pl1", openByTerminal: "t1", lockedOpen: false },
          { id: "br2", x: 1380, y: 510, w: 180, h: 26, color: "#4ade80", openByPlate: null, openByTerminal: "t2", lockedOpen: false },
        ],
        elevators: [
          { id: "el1", x: 800, y: 534, w: 110, h: 24, lowY: 534, highY: 425, plateId: "pl2", dy: 0 },
        ],
        plates: [
          { id: "pl1", x: 390, y: 538, w: 68, h: 12, color: "#38bdf8", label: "Belépő Híd", active: false },
          { id: "pl2", x: 1120, y: 538, w: 72, h: 12, color: "#fbbf24", label: "Lift Emelés", active: false },
        ],
        crates: [
          { id: "c1", x: 240, y: 510, homeX: 240, homeY: 510, w: 40, h: 40, vx: 0, vy: 0, color: "#fbbf24" },
        ],
        barriers: [
          { id: "bar1", x: 1350, y: 390, w: 22, h: 160, color: "#f87171", openByTerminal: "t2", open: false },
        ],
        movers: [],
        lavas: [
          { x: 520, y: 605, w: 240, h: 35 },
          { x: 1380, y: 605, w: 180, h: 35 },
        ],
        jumpPads: [],
        checkpoints: [{ x: 785, y: 500 }],
        terminals: [
          { id: "t1", x: 960, y: 498, w: 38, h: 52, color: "#38bdf8", solved: false, title: "Híd Rögzítés", unlocksBridge: "br1" },
          { id: "t2", x: 1180, y: 373, w: 38, h: 52, color: "#fbbf24", solved: false, title: "Felső Vészkapcsoló", unlocksBridge: "br2", unlocksBarrier: "bar1" },
          { id: "t3", x: 1680, y: 458, w: 38, h: 52, color: "#4ade80", solved: false, title: "Páros Portál Aktiválása", unlocksPortal: true },
        ],
        portal: { x: 1860, y: 418, w: 74, h: 92 },
      };
    }

    if (num === 3) {
      return {
        name: "3. Pálya: Kétszintes Jéglabirintus",
        width: 2150,
        spawn1: { x: 65, y: 490 },
        spawn2: { x: 125, y: 490 },
        platforms: [
          { x: 0, y: 550, w: 460, h: 90, kind: "floor" },
          { x: 320, y: 435, w: 220, h: 24 },
          { x: 600, y: 355, w: 360, h: 26 },
          { x: 680, y: 550, w: 560, h: 90, kind: "floor" },
          { x: 1180, y: 425, w: 310, h: 26 },
          { x: 1510, y: 530, w: 640, h: 110, kind: "floor" },
        ],
        bridges: [
          { id: "br1", x: 460, y: 550, w: 220, h: 26, color: "#38bdf8", openByPlate: "pl1", openByTerminal: "t1", lockedOpen: false },
          { id: "br2", x: 1240, y: 530, w: 270, h: 26, color: "#fbbf24", openByPlate: "pl2", openByTerminal: "t2", lockedOpen: false },
        ],
        elevators: [
          { id: "el1", x: 1030, y: 534, w: 110, h: 24, lowY: 534, highY: 425, plateId: "pl3", dy: 0 },
        ],
        plates: [
          { id: "pl1", x: 680, y: 343, w: 68, h: 12, color: "#38bdf8", label: "Alsó Híd", active: false },
          { id: "pl2", x: 1360, y: 413, w: 68, h: 12, color: "#fbbf24", label: "Keleti Híd", active: false },
          { id: "pl3", x: 860, y: 538, w: 68, h: 12, color: "#f472b6", label: "Középső Lift", active: false },
        ],
        crates: [
          { id: "c1", x: 820, y: 315, homeX: 820, homeY: 315, w: 40, h: 40, vx: 0, vy: 0, color: "#38bdf8" },
        ],
        barriers: [
          { id: "bar1", x: 1620, y: 390, w: 22, h: 140, color: "#f87171", openByTerminal: "t2", open: false },
        ],
        movers: [],
        lavas: [
          { x: 460, y: 605, w: 220, h: 35 },
          { x: 1240, y: 605, w: 270, h: 35 },
        ],
        jumpPads: [{ x: 240, y: 534, w: 50, h: 16 }],
        checkpoints: [{ x: 720, y: 500 }],
        terminals: [
          { id: "t1", x: 750, y: 498, w: 38, h: 52, color: "#38bdf8", solved: false, title: "Alsó Híd Rögzítése", unlocksBridge: "br1" },
          { id: "t2", x: 1260, y: 373, w: 38, h: 52, color: "#fbbf24", solved: false, title: "Lézerkapu Kioldása", unlocksBridge: "br2", unlocksBarrier: "bar1" },
          { id: "t3", x: 1780, y: 478, w: 38, h: 52, color: "#4ade80", solved: false, title: "Páros Portál Aktiválása", unlocksPortal: true },
        ],
        portal: { x: 1960, y: 438, w: 74, h: 92 },
      };
    }

    if (num === 4) {
      return {
        name: "4. Pálya: Szánok és Ikernyomólapok",
        width: 2240,
        spawn1: { x: 65, y: 490 },
        spawn2: { x: 125, y: 490 },
        platforms: [
          { x: 0, y: 550, w: 380, h: 90, kind: "floor" },
          { x: 780, y: 530, w: 540, h: 110, kind: "floor" },
          { x: 840, y: 410, w: 220, h: 24 },
          { x: 1580, y: 510, w: 660, h: 130, kind: "floor" },
        ],
        bridges: [
          { id: "br1", x: 1320, y: 510, w: 260, h: 26, color: "#fbbf24", openByDualPlates: ["pl1", "pl2"], openByTerminal: "t2", lockedOpen: false },
        ],
        elevators: [],
        plates: [
          { id: "pl1", x: 920, y: 398, w: 68, h: 12, color: "#fbbf24", label: "Ikerlap A", active: false },
          { id: "pl2", x: 1160, y: 518, w: 68, h: 12, color: "#fbbf24", label: "Ikerlap B", active: false },
        ],
        crates: [
          { id: "c1", x: 260, y: 510, homeX: 260, homeY: 510, w: 40, h: 40, vx: 0, vy: 0, color: "#38bdf8" },
          { id: "c2", x: 1000, y: 490, homeX: 1000, homeY: 490, w: 40, h: 40, vx: 0, vy: 0, color: "#fbbf24" },
        ],
        barriers: [
          { id: "bar1", x: 1700, y: 370, w: 22, h: 140, color: "#f87171", openByTerminal: "t2", open: false },
        ],
        movers: [
          { x: 430, y: 530, w: 140, h: 24, ax: 430, ay: 530, bx: 610, by: 515, speed: 0.95, t: 0, dx: 0, dy: 0 },
        ],
        lavas: [
          { x: 380, y: 605, w: 400, h: 35 },
          { x: 1320, y: 605, w: 260, h: 35 },
        ],
        jumpPads: [{ x: 795, y: 514, w: 50, h: 16 }],
        checkpoints: [{ x: 860, y: 480 }],
        terminals: [
          { id: "t1", x: 170, y: 498, w: 38, h: 52, color: "#38bdf8", solved: false, title: "Szán Indítása", customBoost: true },
          { id: "t2", x: 1245, y: 478, w: 38, h: 52, color: "#fbbf24", solved: false, title: "Ikerzár Rögzítése", unlocksBridge: "br1", unlocksBarrier: "bar1" },
          { id: "t3", x: 1840, y: 458, w: 38, h: 52, color: "#4ade80", solved: false, title: "Páros Portál Aktiválása", unlocksPortal: true },
        ],
        portal: { x: 2040, y: 418, w: 74, h: 92 },
      };
    }

    return {
      name: "5. Pálya: A Kristály Mag Csúcsa",
      width: 2380,
      spawn1: { x: 65, y: 490 },
      spawn2: { x: 125, y: 490 },
      platforms: [
        { x: 0, y: 550, w: 440, h: 90, kind: "floor" },
        { x: 660, y: 540, w: 480, h: 100, kind: "floor" },
        { x: 740, y: 410, w: 300, h: 24 },
        { x: 1400, y: 510, w: 380, h: 130, kind: "floor" },
        { x: 1960, y: 480, w: 420, h: 160, kind: "floor" },
      ],
      bridges: [
        { id: "br1", x: 440, y: 540, w: 220, h: 26, color: "#38bdf8", openByPlate: "pl1", openByTerminal: "t1", lockedOpen: false },
        { id: "br2", x: 1780, y: 480, w: 180, h: 26, color: "#f472b6", openByDualPlates: ["pl2", "pl3"], openByTerminal: "t2", lockedOpen: false },
      ],
      elevators: [
        { id: "el1", x: 685, y: 524, w: 96, h: 24, lowY: 524, highY: 410, plateId: "pl2", dy: 0 },
      ],
      plates: [
        { id: "pl1", x: 310, y: 538, w: 68, h: 12, color: "#38bdf8", label: "Nyugati Híd", active: false },
        { id: "pl2", x: 980, y: 528, w: 68, h: 12, color: "#f472b6", label: "Torony Lift", active: false },
        { id: "pl3", x: 840, y: 398, w: 68, h: 12, color: "#fbbf24", label: "Felső Kapcsoló", active: false },
      ],
      crates: [
        { id: "c1", x: 190, y: 510, homeX: 190, homeY: 510, w: 40, h: 40, vx: 0, vy: 0, color: "#38bdf8" },
        { id: "c2", x: 770, y: 370, homeX: 770, homeY: 370, w: 40, h: 40, vx: 0, vy: 0, color: "#fbbf24" },
      ],
      barriers: [
        { id: "bar1", x: 1580, y: 370, w: 22, h: 140, color: "#f87171", openByPlate: "pl3", openByTerminal: "t2", open: false },
      ],
      movers: [
        { x: 1160, y: 520, w: 140, h: 24, ax: 1160, ay: 520, bx: 1260, by: 495, speed: 1.0, t: 0, dx: 0, dy: 0 },
      ],
      lavas: [
        { x: 440, y: 605, w: 220, h: 35 },
        { x: 1140, y: 605, w: 260, h: 35 },
        { x: 1780, y: 605, w: 180, h: 35 },
      ],
      jumpPads: [{ x: 1420, y: 494, w: 50, h: 16 }],
      checkpoints: [{ x: 700, y: 490 }, { x: 1445, y: 460 }],
      terminals: [
        { id: "t1", x: 840, y: 488, w: 38, h: 52, color: "#38bdf8", solved: false, title: "Nyugati Híd Rögzítése", unlocksBridge: "br1" },
        { id: "t2", x: 1660, y: 458, w: 38, h: 52, color: "#fbbf24", solved: false, title: "Végső Híd Kioldása", unlocksBridge: "br2", unlocksBarrier: "bar1" },
        { id: "t3", x: 2040, y: 428, w: 38, h: 52, color: "#4ade80", solved: false, title: "Kristály Portál Nyitása", unlocksPortal: true },
      ],
      portal: { x: 2210, y: 388, w: 74, h: 92 },
    };
  }

  function makePlayer(id, name, spawn, coatColor, hatColor, zOff) {
    return {
      id,
      name,
      x: spawn.x,
      y: spawn.y,
      w: 28,
      h: 44,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: false,
      cpX: spawn.x,
      cpY: spawn.y,
      walkPhase: 0,
      coatColor,
      hatColor,
      zOff,
    };
  }

  function start(opts, appHooks) {
    stop();
    app = appHooks;
    keys.clear();
    const st = buildStage(1);
    g = {
      stageNum: 1,
      totalStages: 5,
      stage: st,
      hp: 8,
      maxHp: 8,
      score: 0,
      tasksSolved: 0,
      wrongStreak: 0,
      chilledTimer: 0,
      invuln: 0,
      elapsed: 0,
      won: false,
      gameOver: false,
      portalReady: false,
      p1: makePlayer(1, "1. Játékos", st.spawn1, "#0284c7", "#38bdf8", -14),
      p2: makePlayer(2, "2. Játékos", st.spawn2, "#dc2626", "#fbbf24", 14),
      camX: 300,
      camY: 220,
      camDist: 620,
      snow: Array.from({ length: 50 }, () => ({
        x: Math.random() * VW,
        y: Math.random() * VH,
        r: 1 + Math.random() * 2.2,
        s: 16 + Math.random() * 34,
      })),
    };

    document.getElementById("coop-win-box").classList.add("hidden");
    updateHud();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onWindowBlur);
    lastMs = performance.now();
    loop(lastMs);
  }

  function onWindowBlur() { keys.clear(); }

  function stop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onWindowBlur);
    keys.clear();
    g = null;
  }

  function onKeyDown(e) {
    if (!g || g.gameOver || g.won) return;
    if (app.isModalOpen()) return;
    const k = e.key.toLowerCase();
    keys.add(k);
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "enter"].includes(k)) e.preventDefault();

    if (k === "e") interactForPlayer(g.p1);
    if (k === "enter" || k === "k") interactForPlayer(g.p2);
    if (k === "r") resetCratesToHome();
  }

  function onKeyUp(e) {
    keys.delete(e.key.toLowerCase());
  }

  function resetCratesToHome() {
    if (!g) return;
    for (const cr of g.stage.crates) {
      cr.x = cr.homeX;
      cr.y = cr.homeY;
      cr.vx = 0;
      cr.vy = 0;
    }
    app.showToast("Ládák visszaállítva az induló helyükre!", "good", 2200);
  }

  function interactForPlayer(pl) {
    const st = g.stage;
    const px = pl.x + pl.w / 2;
    const py = pl.y + pl.h / 2;

    for (const tm of st.terminals) {
      if (tm.solved) continue;
      const cx = tm.x + tm.w / 2;
      const cy = tm.y + tm.h / 2;
      if (Math.hypot(px - cx, py - cy) < 86) {
        triggerTerminalTask(pl, tm);
        return;
      }
    }
    app.showToast(`${pl.name}: Állj közelebb egy aktív terminálhoz!`, "bad", 1800);
  }

  async function triggerTerminalTask(pl, tm) {
    try {
      keys.clear();
      const excl = tm.lastTaskId || g.lastTaskId || null;
      const task = await app.drawTask("mixed", excl);
      tm.task = task;
      app.openTaskModal(task, `${pl.name} · ${tm.title}`, async (sub) => {
        const res = await app.checkTask(tm.task.id, sub);
        const doneId = tm.task.id;
        tm.lastTaskId = doneId;
        g.lastTaskId = doneId;
        tm.task = null;
        keys.clear();
        app.closeTaskModal(true);
        if (res.correct) {
          g.wrongStreak = 0;
          tm.solved = true;
          g.tasksSolved += 1;
          g.score += 180;
          if (tm.unlocksBridge) {
            const br = g.stage.bridges.find((b) => b.id === tm.unlocksBridge);
            if (br) br.lockedOpen = true;
          }
          if (tm.unlocksBarrier) {
            const ba = g.stage.barriers.find((b) => b.id === tm.unlocksBarrier);
            if (ba) ba.open = true;
          }
          if (tm.unlocksPortal) {
            g.portalReady = true;
            app.showToast("Páros Portál aktív! Álljatok be mindketten a kijárathoz!", "good", 3400);
          } else {
            app.showToast(`${tm.title} kész! (+180 pont)`, "good", 2600);
          }
          app.playSfx("good");
          updateHud();
        } else {
          g.wrongStreak = (g.wrongStreak || 0) + 1;
          app.playSfx("bad");
          if (g.wrongStreak >= 3) {
            hurtTeam(3, true, true);
            g.chilledTimer = 6.0;
            resetCratesToHome();
            app.showToast(`3. hiba: -3 közös szív, fagyasztás és ládák alaphelyzetben! (${res.explanation})`, "bad", 4500);
          } else if (g.wrongStreak === 2) {
            hurtTeam(2, true, true);
            app.showToast(`2. hiba: -2 közös szív és visszaesés az ellenőrzőponthoz! (${res.explanation})`, "bad", 4200);
          } else {
            hurtTeam(1, false, true);
            app.showToast(`Hibás válasz! (-1 közös szív) (${res.explanation})`, "bad", 3800);
          }
        }
      }, () => {
        keys.clear();
        app.closeTaskModal(true);
      });
    } catch {
      app.showToast("Hiba a feladat betöltésekor.", "bad");
    }
  }

  function hurtTeam(dmg, rewindToCp, force = false) {
    if (!g || g.gameOver || g.won) return;
    if (!force && !rewindToCp && g.invuln > 0) return;
    g.hp = Math.max(0, g.hp - dmg);
    g.invuln = 1.0;
    app.playSfx("bad");
    if (rewindToCp) {
      g.p1.x = g.p1.cpX; g.p1.y = g.p1.cpY; g.p1.vx = 0; g.p1.vy = 0;
      g.p2.x = g.p2.cpX; g.p2.y = g.p2.cpY; g.p2.vx = 0; g.p2.vy = 0;
    }
    updateHud();
    if (g.hp <= 0) {
      g.gameOver = true;
      document.getElementById("coop-win-box").classList.remove("hidden");
      document.getElementById("coop-win-title").textContent = "ELFOGYOTT A KÖZÖS ÉLET!";
      document.getElementById("coop-win-reason").textContent =
        `Elért pálya: ${g.stageNum}/${g.totalStages} · Pontszám: ${g.score} · Feladatok: ${g.tasksSolved}`;
    }
  }

  function aabb(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function getSolids() {
    const st = g.stage;
    const solids = [...st.platforms, ...st.movers];
    for (const br of st.bridges) {
      if (br.isOpen) solids.push(br);
    }
    for (const el of st.elevators) {
      solids.push(el);
    }
    return solids;
  }

  function stepEntity(ent, dt, solids, allowBumpCrates) {
    const st = g.stage;
    const prevY = ent.y;

    ent.vy = Math.min(920, ent.vy + GRAV * dt);
    ent.x += ent.vx * dt;
    if (ent.x < 0) { ent.x = 0; ent.vx = 0; }
    if (ent.x + ent.w > st.width) { ent.x = st.width - ent.w; ent.vx = 0; }

    for (const ba of st.barriers) {
      if (ba.open) continue;
      if (aabb(ent, ba)) {
        if (ent.vx > 0) ent.x = ba.x - ent.w;
        else if (ent.vx < 0) ent.x = ba.x + ba.w;
        ent.vx = 0;
      }
    }

    if (allowBumpCrates) {
      for (const cr of st.crates) {
        if (aabb(ent, cr)) {
          const pushDir = (ent.x + ent.w / 2) < (cr.x + cr.w / 2) ? 1 : -1;
          cr.x += pushDir * Math.max(95, Math.abs(ent.vx)) * dt * 0.92;
          if (pushDir > 0) ent.x = cr.x - ent.w;
          else ent.x = cr.x + cr.w;
        }
      }
    }

    ent.y += ent.vy * dt;
    ent.grounded = false;

    for (const s of solids) {
      if (ent.x + ent.w <= s.x + 2 || ent.x >= s.x + s.w - 2) continue;
      const prevBottom = prevY + ent.h;
      const nextBottom = ent.y + ent.h;
      if (ent.vy >= 0 && prevBottom <= s.y + 16 && nextBottom >= s.y) {
        ent.y = s.y - ent.h;
        ent.vy = 0;
        ent.grounded = true;
        if (s.dx) ent.x += s.dx;
        if (s.dy) ent.y += s.dy;
      }
    }
  }

  function update(dt) {
    if (!g || g.gameOver || g.won) return;
    if (app.isModalOpen()) return;

    g.elapsed += dt;
    if (g.invuln > 0) g.invuln = Math.max(0, g.invuln - dt);
    if (g.chilledTimer > 0) g.chilledTimer = Math.max(0, g.chilledTimer - dt);

    const st = g.stage;
    const now = performance.now() / 1000;

    // 1. Update movers
    for (const m of st.movers) {
      const oldX = m.x, oldY = m.y;
      const s = (Math.sin(now * m.speed + m.t) + 1) * 0.5;
      m.x = m.ax + (m.bx - m.ax) * s;
      m.y = m.ay + (m.by - m.ay) * s;
      m.dx = m.x - oldX;
      m.dy = m.y - oldY;
    }

    // 2. Evaluate pressure plates
    for (const pl of st.plates) {
      const pad = { x: pl.x, y: pl.y - 12, w: pl.w, h: pl.h + 14 };
      const p1On = aabb(g.p1, pad);
      const p2On = aabb(g.p2, pad);
      const crOn = st.crates.some((c) => aabb(c, pad));
      pl.active = p1On || p2On || crOn;
    }

    // 3. Evaluate bridges, elevators, barriers
    const plateActive = (id) => {
      const p = st.plates.find((q) => q.id === id);
      return !!(p && p.active);
    };

    for (const br of st.bridges) {
      let open = !!br.lockedOpen;
      if (br.openByPlate && plateActive(br.openByPlate)) open = true;
      if (br.openByDualPlates && br.openByDualPlates.every(plateActive)) open = true;
      br.isOpen = open;
    }

    for (const ba of st.barriers) {
      let open = false;
      if (ba.openByTerminal) {
        const tm = st.terminals.find((t) => t.id === ba.openByTerminal);
        if (tm && tm.solved) open = true;
      }
      if (ba.openByPlate && plateActive(ba.openByPlate)) open = true;
      ba.open = open;
    }

    for (const el of st.elevators) {
      const oldY = el.y;
      const targetY = plateActive(el.plateId) ? el.highY : el.lowY;
      const diff = targetY - el.y;
      const step = Math.sign(diff) * Math.min(Math.abs(diff), 185 * dt);
      el.y += step;
      el.dy = el.y - oldY;
    }

    // 4. Player inputs
    const speed = g.chilledTimer > 0 ? 195 : 295;
    const p1 = g.p1;
    const p2 = g.p2;

    let mv1 = 0;
    if (keys.has("a")) mv1 -= 1;
    if (keys.has("d")) mv1 += 1;
    p1.vx = mv1 * speed;
    if (mv1 !== 0) { p1.facing = mv1; p1.walkPhase += dt * 11; }
    if (keys.has("w") && p1.grounded) { p1.vy = -685; p1.grounded = false; }

    let mv2 = 0;
    if (keys.has("arrowleft")) mv2 -= 1;
    if (keys.has("arrowright")) mv2 += 1;
    p2.vx = mv2 * speed;
    if (mv2 !== 0) { p2.facing = mv2; p2.walkPhase += dt * 11; }
    if (keys.has("arrowup") && p2.grounded) { p2.vy = -685; p2.grounded = false; }

    const solids = getSolids();

    // 5. Step crates + players
    for (const cr of st.crates) {
      cr.vx *= Math.pow(0.05, dt);
      stepEntity(cr, dt, solids, false);
      if (cr.y > VH + 40) {
        cr.x = cr.homeX; cr.y = cr.homeY; cr.vx = 0; cr.vy = 0;
      }
    }

    stepEntity(p1, dt, solids, true);
    stepEntity(p2, dt, solids, true);

    // 6. Jump pads, checkpoints, hazards
    for (const pl of [p1, p2]) {
      for (const jp of st.jumpPads) {
        if (aabb(pl, jp)) { pl.vy = -880; pl.grounded = false; app.playSfx("shoot"); }
      }
      for (const cp of st.checkpoints) {
        if (Math.hypot(pl.x - cp.x, pl.y - cp.y) < 62 && (p1.cpX !== cp.x)) {
          p1.cpX = cp.x; p1.cpY = cp.y;
          p2.cpX = cp.x + 36; p2.cpY = cp.y;
          app.showToast("Közös ellenőrzőpont mentve!", "good", 2000);
        }
      }
      if (pl.y > VH + 40 || st.lavas.some((lv) => aabb(pl, lv))) {
        hurtTeam(1, false);
        if (!g.gameOver) {
          pl.x = pl.cpX; pl.y = pl.cpY; pl.vx = 0; pl.vy = 0;
        }
      }
    }

    // 7. Co-op Portal exit check: both players must enter while portalReady!
    if (g.portalReady && aabb(p1, st.portal) && aabb(p2, st.portal)) {
      if (g.stageNum < g.totalStages) {
        g.stageNum += 1;
        g.score += 300;
        const nextSt = buildStage(g.stageNum);
        g.stage = nextSt;
        g.portalReady = false;
        g.p1 = makePlayer(1, "1. Játékos", nextSt.spawn1, "#0284c7", "#38bdf8", -14);
        g.p2 = makePlayer(2, "2. Játékos", nextSt.spawn2, "#dc2626", "#fbbf24", 14);
        app.playSfx("good");
        app.showToast(`Teljesítve! Következő: ${nextSt.name}`, "good", 3000);
        updateHud();
      } else {
        g.won = true;
        g.score += 500;
        app.playSfx("win");
        document.getElementById("coop-win-box").classList.remove("hidden");
        document.getElementById("coop-win-title").textContent = "TÉLI PÁROS KALAND TELJESÍTVE!";
        document.getElementById("coop-win-reason").textContent =
          `Mind az 5 pálya megoldva! Pontszám: ${g.score} · Megoldott feladatok: ${g.tasksSolved} · Idő: ${g.elapsed.toFixed(1)} mp`;
        updateHud();
      }
    }

    // 8. Smooth co-op 3D follow camera (widens automatically if partners separate)
    const midX = (p1.x + p2.x) * 0.5 + 14;
    const midY = VH - ((p1.y + p2.y) * 0.5 + 22);
    const spread = Math.abs(p1.x - p2.x);
    const targetDist = 560 + Math.min(540, spread * 0.65);

    g.camX += (midX - g.camX) * Math.min(1, dt * 7);
    g.camY += (midY - g.camY) * Math.min(1, dt * 5);
    g.camDist += (targetDist - g.camDist) * Math.min(1, dt * 5);
  }

  function updateHud() {
    if (!g) return;
    document.getElementById("coop-stage").textContent = g.stage.name;
    document.getElementById("coop-hp").textContent = `Közös Szív: ${Math.max(0, g.hp)} / ${g.maxHp}`;
    document.getElementById("coop-score").textContent = `Pont: ${g.score} · Terminálok: ${g.tasksSolved}`;
  }

  // ---------- TRUE 3D PROJECTION & HELPERS ----------
  function updateCamera() {
    const yaw = 0.16, pitch = 0.19, dist = g.camDist || 600;
    const sinY = Math.sin(yaw), cosY = Math.cos(yaw);
    const sinP = Math.sin(pitch), cosP = Math.cos(pitch);
    Rx = cosY; Rz = -sinY;
    Fx = sinY * cosP; Fy = -sinP; Fz = cosY * cosP;
    Ux = sinY * sinP; Uy = cosP;  Uz = cosY * sinP;
    eyeX = g.camX - Fx * dist;
    eyeY = Math.max(220, g.camY + 70) - Fy * dist;
    eyeZ = -Fz * dist;
    horizonY = VH * 0.54 - Math.tan(pitch) * FOV;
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
    const inv = FOV / cz;
    return { x: VW * 0.5 + cx * inv, y: VH * 0.54 - cy * inv, s: inv, z: cz };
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
      const inv = FOV / poly[i].cz;
      const sx = VW * 0.5 + poly[i].cx * inv;
      const sy = VH * 0.54 - poly[i].cy * inv;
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
    else drawWorldQuad(ctx, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], sideZCol, stroke);
  }

  function draw3DFigure(ctx, pl) {
    const cx = pl.x + pl.w / 2;
    const y0 = VH - (pl.y + pl.h);
    const cz = pl.zOff || 0;
    const sw = Math.sin(pl.walkPhase) * 4;
    const flash = g.invuln > 0 && Math.floor(g.invuln * 14) % 2 === 0;
    const coat = flash ? "#f8fafc" : (g.chilledTimer > 0 ? "#67e8f9" : pl.coatColor);

    draw3DBox(ctx, cx - 9, y0, cz - 5 + sw, cx - 2, y0 + 16, cz + 5 + sw, "#1e3a8a", "#0f172a", "#172554");
    draw3DBox(ctx, cx + 2, y0, cz - 5 - sw, cx + 9, y0 + 16, cz + 5 - sw, "#1e3a8a", "#0f172a", "#172554");
    draw3DBox(ctx, cx - 12, y0 + 16, cz - 8, cx + 12, y0 + 36, cz + 8, coat, "#0c4a6e", coat, "rgba(255,255,255,0.18)");
    draw3DBox(ctx, cx - 9, y0 + 36, cz - 8, cx + 9, y0 + 50, cz + 8, "#fde68a", "#eab308", "#facc15");
    draw3DBox(ctx, cx - 10, y0 + 50, cz - 9, cx + 10, y0 + 58, cz + 9, pl.hatColor, "#7f1d1d", pl.hatColor);

    const lbl = projPoint(cx, y0 + 68, cz);
    if (lbl) {
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(15,23,42,0.75)";
      ctx.fillRect(lbl.x - 28, lbl.y - 12, 56, 17);
      ctx.fillStyle = pl.id === 1 ? "#7dd3fc" : "#fca5a5";
      ctx.fillText(pl.id === 1 ? "P1 [WASD]" : "P2 [Nyilak]", lbl.x, lbl.y);
    }
  }

  function render() {
    const cv = document.getElementById("coop-canvas");
    if (!cv || !g) return;
    const ctx = cv.getContext("2d");
    const st = g.stage;
    const now = performance.now() / 1000;

    updateCamera();

    const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(240, horizonY + 80));
    skyGrad.addColorStop(0, "#051120");
    skyGrad.addColorStop(1, "#122a3e");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, VW, VH);

    const gndGrad = ctx.createLinearGradient(0, Math.max(120, horizonY), 0, VH);
    gndGrad.addColorStop(0, "#0b1a2a");
    gndGrad.addColorStop(1, "#020617");
    ctx.fillStyle = gndGrad;
    ctx.fillRect(0, Math.max(120, horizonY), VW, VH);

    for (const s of g.snow) {
      s.y += s.s * 0.016;
      if (s.y > VH) { s.y = -4; s.x = Math.random() * VW; }
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }

    const items = [];
    const pushItem = (wx, wz, drawFn) => {
      const cz = (wx - eyeX) * Fx + (200 - eyeY) * Fy + (wz - eyeZ) * Fz;
      items.push({ z: cz, draw: drawFn });
    };

    for (const lv of st.lavas) {
      const yTop = VH - lv.y;
      pushItem(lv.x + lv.w * 0.5, 0, () => {
        draw3DBox(ctx, lv.x, -40, -100, lv.x + lv.w, yTop, 100, "#dc2626", "#991b1b", "#b91c1c");
      });
    }

    for (const p of st.platforms) {
      const y0 = VH - (p.y + p.h), y1 = VH - p.y;
      pushItem(p.x + p.w * 0.5, 0, () => {
        draw3DBox(ctx, p.x, y0, -68, p.x + p.w, y1, 68, "#e2e8f0", "#1e293b", "#334155", "rgba(255,255,255,0.12)");
      });
    }

    for (const m of st.movers) {
      const y0 = VH - (m.y + m.h), y1 = VH - m.y;
      pushItem(m.x + m.w * 0.5, 0, () => {
        draw3DBox(ctx, m.x, y0, -60, m.x + m.w, y1, 60, "#fde047", "#78350f", "#b45309", "rgba(255,255,255,0.22)");
      });
    }

    for (const el of st.elevators) {
      const y0 = VH - (el.y + el.h), y1 = VH - el.y;
      pushItem(el.x + el.w * 0.5, 0, () => {
        draw3DBox(ctx, el.x, y0, -60, el.x + el.w, y1, 60, "#f472b6", "#831843", "#be185d", "rgba(255,255,255,0.25)");
      });
    }

    for (const br of st.bridges) {
      const y0 = VH - (br.y + br.h), y1 = VH - br.y;
      pushItem(br.x + br.w * 0.5, 0, () => {
        if (br.isOpen) {
          draw3DBox(ctx, br.x, y0, -56, br.x + br.w, y1, 56, br.color, "#1e293b", br.color, "rgba(255,255,255,0.28)");
        } else {
          drawWorldQuad(ctx, [[br.x, y1 - 4, -46], [br.x + br.w, y1 - 4, -46], [br.x + br.w, y1 - 4, 46], [br.x, y1 - 4, 46]], "rgba(148,163,184,0.12)", "rgba(148,163,184,0.4)", 2);
        }
      });
    }

    for (const pl of st.plates) {
      const y0 = VH - (pl.y + pl.h), y1 = VH - pl.y;
      pushItem(pl.x + pl.w * 0.5, 0, () => {
        const lift = pl.active ? 3 : 8;
        draw3DBox(ctx, pl.x, y0, -34, pl.x + pl.w, y0 + lift, 34, pl.active ? "#4ade80" : pl.color, "#0f172a", "#334155");
        const tp = projPoint(pl.x + pl.w * 0.5, y1 + 14, 0);
        if (tp) {
          ctx.font = "700 11px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = pl.active ? "#4ade80" : "#e2e8f0";
          ctx.fillText(pl.label, tp.x, tp.y);
        }
      });
    }

    for (const cr of st.crates) {
      const y0 = VH - (cr.y + cr.h), y1 = VH - cr.y;
      pushItem(cr.x + cr.w * 0.5, 0, () => {
        draw3DBox(ctx, cr.x, y0, -22, cr.x + cr.w, y1, 22, "#fde68a", "#92400e", cr.color, "rgba(255,255,255,0.35)");
      });
    }

    for (const ba of st.barriers) {
      if (ba.open) continue;
      const y0 = VH - (ba.y + ba.h), y1 = VH - ba.y;
      pushItem(ba.x + ba.w * 0.5, 0, () => {
        draw3DBox(ctx, ba.x, y0, -56, ba.x + ba.w, y1, 56, "#fca5a5", "#7f1d1d", "rgba(239,68,68,0.68)");
      });
    }

    for (const jp of st.jumpPads) {
      const y0 = VH - (jp.y + jp.h), y1 = VH - jp.y;
      pushItem(jp.x + jp.w * 0.5, 0, () => {
        draw3DBox(ctx, jp.x, y0, -28, jp.x + jp.w, y1, 28, "#4ade80", "#14532d", "#16a34a");
      });
    }

    for (const cp of st.checkpoints) {
      const y0 = VH - (cp.y + 50);
      const reached = g.p1.cpX === cp.x;
      pushItem(cp.x + 12, -32, () => {
        draw3DBox(ctx, cp.x + 6, y0, -34, cp.x + 12, y0 + 54, -28, "#e2e8f0", "#475569", "#64748b");
        draw3DBox(ctx, cp.x + 12, y0 + 30, -34, cp.x + 36, y0 + 52, -30, reached ? "#4ade80" : "#fbbf24", "#14532d", reached ? "#22c55e" : "#d97706");
      });
    }

    for (const tm of st.terminals) {
      const y0 = VH - (tm.y + tm.h), y1 = VH - tm.y;
      pushItem(tm.x + tm.w * 0.5, -24, () => {
        const col = tm.solved ? "#4ade80" : tm.color;
        draw3DBox(ctx, tm.x, y0, -38, tm.x + tm.w, y1, -10, col, "#0f172a", "#1e293b", "rgba(255,255,255,0.35)");
        draw3DBox(ctx, tm.x + 6, y0 + 20, -9, tm.x + tm.w - 6, y1 - 8, -7, tm.solved ? "#86efac" : "#fef08a", "#0f172a", col);
        const tp = projPoint(tm.x + tm.w * 0.5, y1 + 18, -24);
        if (tp) {
          ctx.font = "800 12px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = tm.solved ? "#4ade80" : "#fde047";
          ctx.fillText(tm.solved ? "KÉSZ" : "[E / K] Terminál", tp.x, tp.y);
        }
      });
    }

    const pt = st.portal;
    const py0 = VH - (pt.y + pt.h), py1 = VH - pt.y;
    pushItem(pt.x + pt.w * 0.5, 0, () => {
      const pCol = g.portalReady ? "#22c55e" : "#475569";
      draw3DBox(ctx, pt.x, py0, -36, pt.x + 12, py1, 36, pCol, "#0f172a", "#1e293b");
      draw3DBox(ctx, pt.x + pt.w - 12, py0, -36, pt.x + pt.w, py1, 36, pCol, "#0f172a", "#1e293b");
      draw3DBox(ctx, pt.x, py1 - 12, -36, pt.x + pt.w, py1, 36, pCol, "#0f172a", "#1e293b");
      if (g.portalReady) {
        drawWorldQuad(ctx, [[pt.x + 12, py0, 0], [pt.x + pt.w - 12, py0, 0], [pt.x + pt.w - 12, py1 - 12, 0], [pt.x + 12, py1 - 12, 0]], `rgba(74,222,128,${0.32 + 0.14 * Math.sin(now * 5)})`);
      }
      const lp = projPoint(pt.x + pt.w * 0.5, py1 + 18, 0);
      if (lp) {
        ctx.font = "800 13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = g.portalReady ? "#4ade80" : "#cbd5e1";
        ctx.fillText(g.portalReady ? "PÁROS KIJÁRAT NYITVA" : "PORTÁL (Zárva)", lp.x, lp.y);
      }
    });

    pushItem(g.p1.x + g.p1.w * 0.5, g.p1.zOff, () => draw3DFigure(ctx, g.p1));
    pushItem(g.p2.x + g.p2.w * 0.5, g.p2.zOff, () => draw3DFigure(ctx, g.p2));

    items.sort((a, b) => b.z - a.z);
    for (let i = 0; i < items.length; i++) items[i].draw();

    // Compact bottom-left controls reminder
    ctx.fillStyle = "rgba(8,19,28,0.82)";
    ctx.fillRect(14, VH - 42, 665, 28);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("P1: A/D + W + E (Terminál)  |  P2: Bal/Jobb + Fel + Enter vagy K  |  R: Ládák vissza", 26, VH - 23);
  }

  function loop(ms) {
    if (!g) return;
    const dt = Math.min(0.05, (ms - lastMs) / 1000);
    lastMs = ms;
    update(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  return { start, stop };
})();
