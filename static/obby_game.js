// Single-Player 3D Perspective Winter Obstacle Course & Boss Battle
window.ObbyGame = (() => {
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

  function buildStage(stageNum) {
    if (stageNum === 1) {
      return {
        name: "1. Szint: A Téli Műhely Kijárata",
        width: 2200,
        spawn: { x: 70, y: 470 },
        platforms: [
          { x: 0, y: 560, w: 520, h: 80, kind: "floor" },
          { x: 580, y: 490, w: 170, h: 28 },
          { x: 810, y: 420, w: 170, h: 28 },
          { x: 1030, y: 500, w: 280, h: 140, kind: "floor" },
          { x: 1380, y: 430, w: 160, h: 28 },
          { x: 1600, y: 520, w: 600, h: 120, kind: "floor" },
        ],
        movers: [],
        lavas: [{ x: 520, y: 605, w: 510, h: 35 }, { x: 1310, y: 605, w: 290, h: 35 }],
        lasers: [{ x: 1160, y: 360, w: 14, h: 140, period: 2.4, offset: 0 }],
        jumpPads: [{ x: 430, y: 544, w: 46, h: 16 }],
        checkpoints: [{ x: 1065, y: 455 }],
        coins: [{ x: 645, y: 445 }, { x: 895, y: 375 }, { x: 1220, y: 455 }, { x: 1455, y: 385 }],
        crates: [{ id: "c1", x: 1700, y: 476, kind: "weapon", title: "Hőágyú +1", reward: "Dupla lézerlövés!", opened: false, task: null }],
        drones: [
          { x: 1180, y: 462, minX: 1060, maxX: 1270, vx: 95, hp: 90, maxHp: 90, shootCd: 1.5 },
          { x: 1850, y: 482, minX: 1740, maxX: 2020, vx: 115, hp: 100, maxHp: 100, shootCd: 1.4 },
        ],
        gate: { x: 2080, y: 400, w: 36, h: 120, open: false, task: null, label: "1. Szint Kijárat" },
        boss: null,
      };
    }
    if (stageNum === 2) {
      return {
        name: "2. Szint: Forró Kakaó & Mozgó Szánok",
        width: 2400,
        spawn: { x: 70, y: 470 },
        platforms: [
          { x: 0, y: 560, w: 360, h: 80, kind: "floor" },
          { x: 960, y: 480, w: 260, h: 160, kind: "floor" },
          { x: 1760, y: 500, w: 640, h: 140, kind: "floor" },
        ],
        movers: [
          { x: 420, y: 510, w: 140, h: 26, ax: 420, ay: 510, bx: 680, by: 460, speed: 0.9, t: 0, dx: 0, dy: 0 },
          { x: 740, y: 440, w: 140, h: 26, ax: 740, ay: 440, bx: 740, by: 340, speed: 1.1, t: 1, dx: 0, dy: 0 },
          { x: 1290, y: 460, w: 150, h: 26, ax: 1290, ay: 460, bx: 1540, by: 460, speed: 1.15, t: 0.4, dx: 0, dy: 0 },
        ],
        lavas: [{ x: 360, y: 605, w: 600, h: 35 }, { x: 1220, y: 605, w: 540, h: 35 }],
        lasers: [
          { x: 1090, y: 340, w: 14, h: 140, period: 2.0, offset: 0.5 },
          { x: 1960, y: 360, w: 14, h: 140, period: 2.2, offset: 1.1 },
        ],
        jumpPads: [{ x: 1620, y: 580, w: 46, h: 16 }],
        checkpoints: [{ x: 1010, y: 435 }],
        coins: [{ x: 540, y: 410 }, { x: 805, y: 290 }, { x: 1420, y: 410 }, { x: 1880, y: 450 }],
        crates: [{ id: "c2", x: 1830, y: 456, kind: "shield", title: "Jégpajzs Ajándék", reward: "+1 Élet & Pajzs!", opened: false, task: null }],
        drones: [
          { x: 1110, y: 442, minX: 980, maxX: 1190, vx: 110, hp: 110, maxHp: 110, shootCd: 1.2 },
          { x: 2050, y: 462, minX: 1900, maxX: 2220, vx: 130, hp: 120, maxHp: 120, shootCd: 1.1 },
        ],
        gate: { x: 2280, y: 380, w: 36, h: 120, open: false, task: null, label: "2. Szint Kijárat" },
        boss: null,
      };
    }
    if (stageNum === 3) {
      return {
        name: "3. Szint: Cukorpálca Lézerfolyosó",
        width: 2450,
        spawn: { x: 70, y: 470 },
        platforms: [
          { x: 0, y: 560, w: 460, h: 80, kind: "floor" },
          { x: 520, y: 450, w: 180, h: 28 },
          { x: 760, y: 360, w: 180, h: 28 },
          { x: 1000, y: 480, w: 340, h: 160, kind: "floor" },
          { x: 1410, y: 400, w: 170, h: 28 },
          { x: 1650, y: 500, w: 800, h: 140, kind: "floor" },
        ],
        movers: [{ x: 1120, y: 320, w: 130, h: 24, ax: 1050, ay: 320, bx: 1240, by: 320, speed: 1.4, t: 0, dx: 0, dy: 0 }],
        lavas: [{ x: 460, y: 605, w: 540, h: 35 }, { x: 1340, y: 605, w: 310, h: 35 }],
        lasers: [
          { x: 600, y: 320, w: 14, h: 130, period: 1.8, offset: 0 },
          { x: 1820, y: 360, w: 14, h: 140, period: 1.8, offset: 0.9 },
          { x: 2040, y: 360, w: 14, h: 140, period: 1.8, offset: 0 },
        ],
        jumpPads: [{ x: 400, y: 544, w: 46, h: 16 }],
        checkpoints: [{ x: 1040, y: 435 }],
        coins: [{ x: 605, y: 400 }, { x: 845, y: 315 }, { x: 1170, y: 270 }, { x: 1490, y: 350 }, { x: 1930, y: 450 }],
        crates: [{ id: "c3", x: 1710, y: 456, kind: "coil", title: "Rénszarvas Turbó", reward: "Gyorsabb futás & nagyobb ugrás!", opened: false, task: null }],
        drones: [
          { x: 1160, y: 442, minX: 1020, maxX: 1310, vx: 130, hp: 130, maxHp: 130, shootCd: 1.0 },
          { x: 1920, y: 462, minX: 1770, maxX: 2220, vx: 145, hp: 140, maxHp: 140, shootCd: 0.95 },
        ],
        gate: { x: 2320, y: 380, w: 36, h: 120, open: false, task: null, label: "4. Szint Kapu" },
        boss: null,
      };
    }
    if (stageNum === 4) {
      return {
        name: "4. Szint: Jégkirály Erőd",
        width: 2650,
        spawn: { x: 70, y: 470 },
        platforms: [
          { x: 0, y: 560, w: 380, h: 80, kind: "floor" },
          { x: 460, y: 450, w: 140, h: 26 },
          { x: 680, y: 360, w: 140, h: 26 },
          { x: 1120, y: 480, w: 380, h: 160, kind: "floor" },
          { x: 1920, y: 500, w: 730, h: 140, kind: "floor" },
        ],
        movers: [
          { x: 880, y: 400, w: 150, h: 24, ax: 860, ay: 400, bx: 1030, by: 480, speed: 1.35, t: 0, dx: 0, dy: 0 },
          { x: 1570, y: 450, w: 140, h: 24, ax: 1550, ay: 450, bx: 1780, by: 360, speed: 1.45, t: 0.7, dx: 0, dy: 0 },
        ],
        lavas: [{ x: 380, y: 605, w: 740, h: 35 }, { x: 1500, y: 605, w: 420, h: 35 }],
        lasers: [
          { x: 1260, y: 340, w: 14, h: 140, period: 1.7, offset: 0 },
          { x: 2140, y: 360, w: 14, h: 140, period: 1.6, offset: 0.8 },
          { x: 2340, y: 360, w: 14, h: 140, period: 1.6, offset: 0 },
        ],
        jumpPads: [{ x: 320, y: 544, w: 46, h: 16 }],
        checkpoints: [{ x: 1160, y: 435 }],
        coins: [{ x: 525, y: 405 }, { x: 745, y: 315 }, { x: 1680, y: 310 }, { x: 2240, y: 450 }],
        crates: [{ id: "c4a", x: 1990, y: 456, kind: "shield", title: "Extra Jégpajzs", reward: "+1 Élet & Pajzs!", opened: false, task: null }],
        drones: [
          { x: 1280, y: 442, minX: 1140, maxX: 1460, vx: 145, hp: 160, maxHp: 160, shootCd: 0.95 },
          { x: 2220, y: 462, minX: 2040, maxX: 2440, vx: 160, hp: 180, maxHp: 180, shootCd: 0.9 },
        ],
        gate: { x: 2530, y: 380, w: 36, h: 120, open: false, task: null, label: "4. Szint Kijárat" },
        boss: null,
      };
    }
    if (stageNum === 5) {
      return {
        name: "5. Szint: Kiber-Alagút & Drónraj",
        width: 2700,
        spawn: { x: 70, y: 470 },
        platforms: [
          { x: 0, y: 560, w: 450, h: 80, kind: "floor" },
          { x: 540, y: 460, w: 150, h: 26 },
          { x: 780, y: 380, w: 150, h: 26 },
          { x: 1020, y: 480, w: 440, h: 160, kind: "floor" },
          { x: 1560, y: 390, w: 180, h: 26 },
          { x: 1840, y: 500, w: 860, h: 140, kind: "floor" },
        ],
        movers: [
          { x: 1200, y: 300, w: 140, h: 24, ax: 1080, ay: 300, bx: 1360, by: 300, speed: 1.6, t: 0, dx: 0, dy: 0 },
        ],
        lavas: [{ x: 450, y: 605, w: 570, h: 35 }, { x: 1460, y: 605, w: 380, h: 35 }],
        lasers: [
          { x: 610, y: 320, w: 14, h: 140, period: 1.5, offset: 0 },
          { x: 1980, y: 360, w: 14, h: 140, period: 1.5, offset: 0.5 },
          { x: 2200, y: 360, w: 14, h: 140, period: 1.5, offset: 1.0 },
          { x: 2420, y: 360, w: 14, h: 140, period: 1.5, offset: 0.2 },
        ],
        jumpPads: [{ x: 390, y: 544, w: 46, h: 16 }, { x: 1400, y: 464, w: 46, h: 16 }],
        checkpoints: [{ x: 1060, y: 435 }, { x: 1880, y: 455 }],
        coins: [{ x: 615, y: 410 }, { x: 855, y: 330 }, { x: 1240, y: 250 }, { x: 2100, y: 450 }, { x: 2320, y: 450 }],
        crates: [{ id: "c5a", x: 1900, y: 456, kind: "heal", title: "Mester Vésztöltő", reward: "Teljes Gyógyulás + Pajzs!", opened: false, task: null }],
        drones: [
          { x: 1180, y: 442, minX: 1040, maxX: 1420, vx: 165, hp: 190, maxHp: 190, shootCd: 0.85 },
          { x: 2050, y: 462, minX: 1900, maxX: 2260, vx: 170, hp: 200, maxHp: 200, shootCd: 0.85 },
          { x: 2350, y: 462, minX: 2150, maxX: 2520, vx: -175, hp: 210, maxHp: 210, shootCd: 0.8 },
        ],
        gate: { x: 2580, y: 380, w: 36, h: 120, open: false, task: null, label: "Végső Boss Kapu" },
        boss: null,
      };
    }
    return {
      name: "6. Szint: MEGA GRINCS-OHM BOSS",
      width: 1550,
      spawn: { x: 90, y: 470 },
      platforms: [
        { x: 0, y: 560, w: 1550, h: 80, kind: "floor" },
        { x: 240, y: 430, w: 190, h: 26 },
        { x: 580, y: 330, w: 200, h: 26 },
        { x: 940, y: 430, w: 190, h: 26 },
      ],
      movers: [],
      lavas: [],
      lasers: [],
      jumpPads: [{ x: 180, y: 544, w: 46, h: 16 }],
      checkpoints: [{ x: 80, y: 515 }],
      coins: [{ x: 335, y: 385 }, { x: 680, y: 285 }, { x: 1035, y: 385 }],
      crates: [{ id: "c6", x: 320, y: 516, kind: "heal", title: "Karácsonyi Vésztöltő", reward: "Teljes Gyógyulás + Pajzs!", opened: false, task: null }],
      drones: [{ x: 850, y: 522, minX: 600, maxX: 1150, vx: 155, hp: 220, maxHp: 220, shootCd: 1.0 }],
      gate: { x: 1440, y: 440, w: 38, h: 120, open: false, task: null, label: "VÉGSŐ KIJÁRAT" },
      boss: {
        name: "MEGA GRINCS-OHM BOSS",
        x: 1180, y: 420, w: 94, h: 140,
        vx: -145, hp: 2400, maxHp: 2400,
        shootCd: 0.85, alive: true,
      },
    };
  }

  function start(opts, appHooks) {
    stop();
    app = appHooks;
    g = {
      topic: opts.topic || "mixed",
      stageNum: 1,
      stage: buildStage(1),
      camX: 120,
      camY: 260,
      score: 0,
      tasksSolved: 0,
      wrongStreak: 0,
      elapsed: 0,
      paused: false,
      won: false,
      gameOver: false,
      flakes: Array.from({ length: 48 }, () => ({ x: Math.random() * VW, y: Math.random() * VH, r: 1.5 + Math.random() * 2.4, s: 24 + Math.random() * 45 })),
      stars: Array.from({ length: 65 }, () => ({ x: Math.random() * VW, y: Math.random() * 145, r: 1 + Math.random() * 1.6, tw: Math.random() * 6.28 })),
      bgTrees: Array.from({ length: 34 }, (_, i) => ({ x: i * 95 + (i % 3) * 20, z: 130 + (i % 4) * 55, s: 0.8 + (i % 3) * 0.25 })),
      p: {
        x: 70, y: 470, w: 28, h: 56,
        vx: 0, vy: 0,
        facing: 1,
        onGround: false,
        ridingMover: null,
        jumpsLeft: 2,
        walkPhase: 0,
        hp: 7, maxHp: 7,
        invulnUntil: 0, shieldUntil: 0, shieldCdUntil: 0,
        weaponLevel: 1, coil: false, fireCdUntil: 0,
        cpX: 70, cpY: 470,
      },
      bullets: [],
      enemyBullets: [],
    };

    keys.clear();
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onWindowBlur);
    document.getElementById("obby-win-box").classList.add("hidden");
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
    const k = e.key.toLowerCase();
    const code = e.code;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) e.preventDefault();
    keys.add(k); keys.add(code);

    if (g.paused || app.isModalOpen() || g.won || g.gameOver) return;

    if ((k === "w" || code === "ArrowUp" || code === "Space") && !e.repeat) {
      if (g.p.jumpsLeft > 0) {
        g.p.vy = g.p.coil ? -670 : -595;
        g.p.jumpsLeft -= 1;
        g.p.onGround = false;
        g.p.ridingMover = null;
        app.playSfx("shoot");
      }
    }
    if (k === "q" && !e.repeat) {
      const now = performance.now() / 1000;
      if (now >= g.p.shieldCdUntil) {
        g.p.shieldUntil = now + 2.8;
        g.p.shieldCdUntil = now + 8.0;
        app.playSfx("good");
        app.showToast("Pajzs aktiválva (2.8 mp)!", "good", 1800);
      }
    }
    if ((k === "e" || code === "Enter") && !e.repeat) {
      tryInteract();
    }
  }

  function onKeyUp(e) {
    keys.delete(e.key.toLowerCase());
    keys.delete(e.code);
  }

  function fireBlaster() {
    const now = performance.now() / 1000;
    const p = g.p;
    if (now < p.fireCdUntil) return;
    p.fireCdUntil = now + 0.24;
    app.playSfx("shoot");
    const bx = p.x + p.w / 2 + p.facing * 16;
    const by = p.y + 22;
    g.bullets.push({ x: bx, y: by, vx: p.facing * 680, vy: 0, r: 5, dmg: p.weaponLevel >= 2 ? 42 : 26 });
    if (p.weaponLevel >= 2) {
      g.bullets.push({ x: bx, y: by - 8, vx: p.facing * 680, vy: -45, r: 4, dmg: 22 });
    }
  }

  function tryInteract() {
    const p = g.p;
    const st = g.stage;
    for (const cr of st.crates) {
      if (!cr.opened && Math.hypot(p.x - cr.x, p.y - cr.y) <= 85) {
        openTaskFor("crate", cr, `${cr.title} -> ${cr.reward}`);
        return;
      }
    }
    const gt = st.gate;
    if (!gt.open && Math.hypot((p.x + p.w / 2) - (gt.x + gt.w / 2), (p.y + p.h / 2) - (gt.y + gt.h / 2)) <= 95) {
      if (st.boss && st.boss.alive) {
        app.showToast("Előbb győzd le a Boss-t!", "bad", 2200);
        return;
      }
      openTaskFor("gate", gt, `${gt.label} kinyitása`);
    }
  }

  async function openTaskFor(kind, obj, label) {
    g.paused = true;
    keys.clear();
    if (!obj.task) obj.task = await app.drawTask("mixed", obj.lastTaskId || null);
    app.openTaskModal(
      obj.task,
      label,
      async (sub) => {
        const res = await app.checkTask(obj.task.id, sub);
        obj.lastTaskId = obj.task.id;
        app.closeTaskModal(true);
        if (res.correct) {
          app.playSfx("good");
          g.wrongStreak = 0;
          obj.task = null;
          g.tasksSolved += 1;
          g.score += 150;
          if (kind === "gate") {
            obj.open = true;
            app.showToast("Kapu kinyitva! Menj át rajta!", "good", 2600);
          } else {
            obj.opened = true;
            if (obj.kind === "weapon") g.p.weaponLevel = 2;
            else if (obj.kind === "coil") g.p.coil = true;
            else if (obj.kind === "shield") { g.p.maxHp += 1; g.p.hp = g.p.maxHp; g.p.shieldUntil = performance.now() / 1000 + 6; }
            else if (obj.kind === "heal") { g.p.hp = g.p.maxHp; g.p.shieldUntil = performance.now() / 1000 + 5; }
            app.showToast(`${obj.title}: ${obj.reward}`, "good", 3200);
          }
          updateHud();
        } else {
          obj.task = null;
          app.playSfx("bad");
          g.wrongStreak = (g.wrongStreak || 0) + 1;
          const ws = g.wrongStreak;
          const dmg = ws === 1 ? 1 : ws === 2 ? 2 : 3;
          hurtPlayer(dmg, true);
          let extra = `-${dmg} Élet`;
          if (ws >= 3 && !g.gameOver) {
            g.p.x = g.p.cpX;
            g.p.y = g.p.cpY;
            g.p.vx = 0;
            g.p.vy = 0;
            extra += " + vissza a checkpointhoz";
          }
          app.showToast(`${ws}. hiba (${extra})! (${res.explanation})`, "bad", 4400);
        }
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

  function hurtPlayer(dmg, force = false) {
    const now = performance.now() / 1000;
    const p = g.p;
    if (!force && (p.invulnUntil > now || p.shieldUntil > now)) return;
    p.hp -= dmg;
    p.invulnUntil = now + 1.2;
    app.playSfx("bad");
    if (p.hp <= 0) {
      p.hp = 0;
      g.gameOver = true;
      document.getElementById("obby-win-box").classList.remove("hidden");
      document.getElementById("obby-win-title").textContent = "Elfogytak az életeid!";
      document.getElementById("obby-win-reason").textContent = `Elért szint: ${g.stage.name} · Pontszám: ${g.score}`;
    }
    updateHud();
  }

  function aabb(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function step(dt) {
    g.flakes.forEach((f) => {
      f.y += f.s * dt;
      if (f.y > VH) { f.y = -4; f.x = Math.random() * VW; }
    });
    if (g.paused || app.isModalOpen() || g.won || g.gameOver) return;
    const now = performance.now() / 1000;
    g.elapsed += dt;
    const st = g.stage;
    const p = g.p;

    st.movers.forEach((m) => {
      m.t += dt * m.speed;
      const f = (Math.sin(m.t) + 1) / 2;
      const nx = m.ax + (m.bx - m.ax) * f;
      const ny = m.ay + (m.by - m.ay) * f;
      m.dx = nx - m.x; m.dy = ny - m.y;
      m.x = nx; m.y = ny;
    });

    // Carry player cleanly with the moving platform BEFORE applying player movement
    if (p.ridingMover) {
      p.x = Math.max(0, Math.min(st.width - p.w, p.x + p.ridingMover.dx));
      p.y += p.ridingMover.dy;
    }

    const moveDir = (keys.has("d") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("a") || keys.has("ArrowLeft") ? 1 : 0);
    if (moveDir !== 0) p.facing = moveDir;
    p.vx = moveDir * (p.coil ? 390 : 300);
    if (moveDir !== 0) p.walkPhase += dt * 11;

    if (keys.has("f") || keys.has("k")) fireBlaster();
    p.vy = Math.min(950, p.vy + GRAV * dt);

    const solids = st.platforms.concat(st.movers);
    if (!st.gate.open) solids.push(st.gate);

    // Horizontal walls only (floors & closed gate), never push horizontally off thin platforms/movers
    const sideWalls = st.platforms.filter((s) => s.kind === "floor");
    if (!st.gate.open) sideWalls.push(st.gate);

    p.x = Math.max(0, Math.min(st.width - p.w, p.x + p.vx * dt));
    for (const s of sideWalls) {
      if (p.y + p.h > s.y + 8 && p.y < s.y + s.h - 4 && aabb(p, s)) {
        if (p.vx > 0) p.x = s.x - p.w;
        else if (p.vx < 0) p.x = s.x + s.w;
      }
    }

    // Swept vertical collision prevents tunneling through moving blocks and keeps riding solid
    const prevBottom = p.y + p.h;
    const prevTop = p.y;
    p.y += p.vy * dt;
    p.onGround = false;
    p.ridingMover = null;

    for (const s of solids) {
      if (p.x + p.w <= s.x + 2 || p.x >= s.x + s.w - 2) continue;
      if (p.vy >= 0 && prevBottom <= s.y + 18 && p.y + p.h >= s.y - 2) {
        p.y = s.y - p.h;
        p.vy = 0;
        p.onGround = true;
        p.jumpsLeft = 2;
        if (s.ax !== undefined) p.ridingMover = s;
      } else if (p.vy < 0 && s.kind === "floor" && prevTop >= s.y + s.h - 14 && p.y <= s.y + s.h) {
        p.y = s.y + s.h;
        p.vy = 0;
      }
    }

    for (const jp of st.jumpPads) {
      if (aabb(p, jp)) { p.vy = -860; p.onGround = false; p.ridingMover = null; p.jumpsLeft = 1; app.playSfx("shoot"); }
    }
    st.checkpoints.forEach((cp) => {
      if (Math.hypot(p.x - cp.x, p.y - cp.y) < 55) { p.cpX = cp.x; p.cpY = cp.y - 30; }
    });
    st.coins = st.coins.filter((c) => {
      if (Math.hypot(p.x + p.w / 2 - c.x, p.y + p.h / 2 - c.y) < 30) {
        g.score += 50; app.playSfx("good"); updateHud(); return false;
      }
      return true;
    });

    if (p.y > VH + 40 || st.lavas.some((lv) => aabb(p, lv))) {
      hurtPlayer(1);
      if (!g.gameOver) { p.x = p.cpX; p.y = p.cpY; p.vx = 0; p.vy = 0; p.ridingMover = null; }
    }
    for (const ls of st.lasers) {
      ls.active = ((now + ls.offset) % ls.period) < (ls.period * 0.52);
      if (ls.active && aabb(p, ls)) hurtPlayer(1);
    }

    st.drones = st.drones.filter((dr) => {
      dr.x += dr.vx * dt;
      if (dr.x < dr.minX) { dr.x = dr.minX; dr.vx = Math.abs(dr.vx); }
      if (dr.x > dr.maxX) { dr.x = dr.maxX; dr.vx = -Math.abs(dr.vx); }
      dr.shootCd -= dt;
      if (dr.shootCd <= 0 && Math.abs(dr.x - p.x) < 520) {
        dr.shootCd = 1.65;
        g.enemyBullets.push({ x: dr.x + 16, y: dr.y + 16, vx: (p.x < dr.x ? -1 : 1) * 360, vy: 0, r: 6 });
      }
      if (aabb(p, { x: dr.x, y: dr.y, w: 34, h: 34 })) hurtPlayer(1);
      return dr.hp > 0;
    });

    const bs = st.boss;
    if (bs && bs.alive) {
      bs.x += bs.vx * dt;
      if (bs.x < 700) { bs.x = 700; bs.vx = Math.abs(bs.vx); }
      if (bs.x > 1220) { bs.x = 1220; bs.vx = -Math.abs(bs.vx); }
      bs.shootCd -= dt;
      if (bs.shootCd <= 0) {
        bs.shootCd = 1.15;
        const ang = Math.atan2((p.y + 24) - (bs.y + 50), (p.x + 14) - (bs.x + bs.w / 2));
        g.enemyBullets.push({ x: bs.x + bs.w / 2, y: bs.y + 50, vx: Math.cos(ang) * 420, vy: Math.sin(ang) * 420, r: 9 });
      }
      if (aabb(p, bs)) hurtPlayer(1);
    }

    g.bullets = g.bullets.filter((b) => {
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < 0 || b.x > st.width) return false;
      for (const dr of st.drones) {
        if (b.x > dr.x && b.x < dr.x + 34 && b.y > dr.y && b.y < dr.y + 34) {
          dr.hp -= b.dmg;
          if (dr.hp <= 0) { g.score += 100; updateHud(); }
          return false;
        }
      }
      if (bs && bs.alive && b.x > bs.x && b.x < bs.x + bs.w && b.y > bs.y && b.y < bs.y + bs.h) {
        bs.hp -= b.dmg;
        if (bs.hp <= 0) {
          bs.alive = false; g.score += 500; app.playSfx("win");
          app.showToast("GRINCS-OHM BOSS legyőzve! Nyisd ki a végső kaput [E]!", "good", 4500);
          updateHud();
        }
        return false;
      }
      return true;
    });

    g.enemyBullets = g.enemyBullets.filter((b) => {
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < 0 || b.x > st.width || b.y < 0 || b.y > VH) return false;
      if (b.x > p.x && b.x < p.x + p.w && b.y > p.y && b.y < p.y + p.h) { hurtPlayer(1); return false; }
      return true;
    });

    if (st.gate.open && p.x + p.w > st.gate.x + 12) {
      if (g.stageNum < 6) {
        g.stageNum += 1;
        g.stage = buildStage(g.stageNum);
        p.x = g.stage.spawn.x; p.y = g.stage.spawn.y; p.vx = 0; p.vy = 0;
        p.ridingMover = null;
        p.cpX = p.x; p.cpY = p.y;
        g.bullets = []; g.enemyBullets = [];
        app.playSfx("good");
        app.showToast(`Következő szint: ${g.stage.name}`, "good", 3000);
        updateHud();
      } else {
        g.won = true; g.score += 300; app.playSfx("win");
        document.getElementById("obby-win-box").classList.remove("hidden");
        document.getElementById("obby-win-title").textContent = "SIKERES TÉLI SZÖKÉS!";
        document.getElementById("obby-win-reason").textContent = `Végső pontszám: ${g.score} · Megoldott feladatok: ${g.tasksSolved} · Idő: ${g.elapsed.toFixed(1)} mp`;
        updateHud();
      }
    }

    const tx = p.x + 120;
    const ty = VH - (p.y + 20);
    g.camX += (tx - g.camX) * Math.min(1, dt * 8);
    g.camY += (ty - g.camY) * Math.min(1, dt * 5);
  }

  function updateHud() {
    if (!g) return;
    document.getElementById("obby-stage").textContent = g.stage.name;
    document.getElementById("obby-hp").textContent = `Élet: ${Math.max(0, g.p.hp)} / ${g.p.maxHp}`;
    document.getElementById("obby-score").textContent = `Pont: ${g.score} · Kapuk/Ládák: ${g.tasksSolved}`;
  }

  // ---------- TRUE 3D CAMERA & RASTER HELPERS ----------
  function updateCamera() {
    const yaw = 0.25, pitch = 0.16, dist = 540;
    const sinY = Math.sin(yaw), cosY = Math.cos(yaw);
    const sinP = Math.sin(pitch), cosP = Math.cos(pitch);
    Rx = cosY; Rz = -sinY;
    Fx = sinY * cosP; Fy = -sinP; Fz = cosY * cosP;
    Ux = sinY * sinP; Uy = cosP;  Uz = cosY * sinP;
    eyeX = g.camX - Fx * dist;
    eyeY = Math.max(210, g.camY + 60) - Fy * dist;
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
      for (const q of pts) mz += (q[0] - eyeX) * Fx + (q[1] - eyeY) * Fy + (q[2] - eyeZ) * Fz;
      return { pts, col: fc.col, mz };
    }).sort((a, b) => b.mz - a.mz);
    for (let i = 0; i < scored.length; i++) drawWorldQuad(ctx, scored[i].pts, scored[i].col, "rgba(255,255,255,0.14)");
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

  function drawSkyAndBackdrop(ctx, now) {
    const hY = Math.max(90, Math.min(260, horizonY));
    const skyG = ctx.createLinearGradient(0, 0, 0, VH);
    skyG.addColorStop(0, "#050d1c");
    skyG.addColorStop(0.36, "#0d223f");
    skyG.addColorStop(0.65, "#153243");
    skyG.addColorStop(1, "#0b1a17");
    ctx.fillStyle = skyG;
    ctx.fillRect(0, 0, VW, VH);

    ctx.fillStyle = "#ffffff";
    g.stars.forEach((s) => {
      const sx = ((s.x - g.camX * 0.05) % VW + VW) % VW;
      ctx.globalAlpha = 0.4 + 0.5 * Math.sin(now * 2 + s.tw);
      ctx.fillRect(sx, s.y, s.r, s.r);
    });
    ctx.globalAlpha = 1;

    // Aurora wave
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, hY * 0.55);
    for (let x = 0; x <= VW; x += 50) {
      ctx.lineTo(x, hY * 0.55 + Math.sin(x * 0.008 + now * 0.7 - g.camX * 0.001) * 18);
    }
    ctx.lineTo(VW, 0); ctx.lineTo(0, 0); ctx.closePath();
    const ag = ctx.createLinearGradient(0, 0, 0, hY * 0.75);
    ag.addColorStop(0, "rgba(16,185,129,0)");
    ag.addColorStop(1, "rgba(56,189,248,0.2)");
    ctx.fillStyle = ag; ctx.fill();
    ctx.restore();

    // Parallax snowy peaks
    for (let i = -2; i < 10; i++) {
      const sx = i * 240 - ((g.camX * 0.14) % 240);
      const mh = 85 + ((i + 4) % 3) * 35;
      ctx.fillStyle = "#162d47";
      ctx.beginPath(); ctx.moveTo(sx - 150, hY + 20); ctx.lineTo(sx, hY + 20 - mh); ctx.lineTo(sx + 150, hY + 20); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath(); ctx.moveTo(sx - 50, hY + 20 - mh * 0.67); ctx.lineTo(sx, hY + 20 - mh); ctx.lineTo(sx + 50, hY + 20 - mh * 0.67); ctx.lineTo(sx, hY + 20 - mh * 0.55); ctx.closePath(); ctx.fill();
    }

    // Background 3D pine forest behind the track
    g.bgTrees.forEach((t) => {
      if (Math.abs(t.x - g.camX) > 1250) return;
      const s = t.s;
      draw3DBox(ctx, t.x - 6 * s, 0, t.z - 6 * s, t.x + 6 * s, 30 * s, t.z + 6 * s, "#78350f", "#451a03", "#5c2506");
      draw3DPyramid(ctx, t.x, 26 * s, t.z, 26 * s, 36 * s, "#166534", "#14532d");
      draw3DPyramid(ctx, t.x, 50 * s, t.z, 18 * s, 28 * s, "#16a34a", "#15803d");
      draw3DPyramid(ctx, t.x, 70 * s, t.z, 10 * s, 18 * s, "#f8fafc", "#cbd5e1");
    });
  }

  function draw3DRunner(ctx, now) {
    const p = g.p;
    const wx = p.x + p.w * 0.5;
    const wyBottom = VH - (p.y + p.h);
    const yawH = p.facing > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    const swing = Math.abs(p.vx) > 10 ? Math.sin(p.walkPhase) * 7 : 0;

    // Shadow on ground/platform directly below player
    let shadowY = -999;
    for (const s of g.stage.platforms.concat(g.stage.movers)) {
      if (wx >= s.x && wx <= s.x + s.w && s.y >= p.y + p.h - 4) {
        const sy3 = VH - s.y;
        if (sy3 > shadowY) shadowY = sy3;
      }
    }
    if (shadowY > -200) {
      const sh = projPoint(wx, shadowY + 1, 0);
      if (sh) {
        ctx.fillStyle = "rgba(0,0,0,0.4)";
        ctx.beginPath(); ctx.ellipse(sh.x, sh.y, 16 * sh.s, 7 * sh.s, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    ctx.save();
    if (p.invulnUntil > now && Math.floor(now * 16) % 2 === 0) ctx.globalAlpha = 0.5;

    // Boots, Coat, Scarf, Head, Hat, Weapon
    draw3DRotBox(ctx, wx + swing, wyBottom + 8, -4, 5, 8, 4, yawH, "#334155", "#0f172a", "#1e293b");
    draw3DRotBox(ctx, wx - swing, wyBottom + 8, 4,  5, 8, 4, yawH, "#334155", "#0f172a", "#1e293b");
    draw3DRotBox(ctx, wx, wyBottom + 26, 0, 10, 10, 8, yawH, "#ef4444", "#b91c1c", "#dc2626");
    draw3DRotBox(ctx, wx, wyBottom + 37, 0, 9, 2.2, 8.5, yawH, "#fde047", "#ca8a04", "#eab308");
    draw3DRotBox(ctx, wx, wyBottom + 46, 0, 8, 7.5, 8, yawH, "#fed7aa", "#d97706", "#f59e0b");
    draw3DRotBox(ctx, wx, wyBottom + 54, 0, 8.8, 2.5, 8.8, yawH, "#f8fafc", "#cbd5e1", "#e2e8f0");
    draw3DPyramid(ctx, wx, wyBottom + 56, 0, 8.5, 12, "#dc2626", "#991b1b");

    // 3D Blaster in hand
    draw3DRotBox(ctx, wx + p.facing * 18, wyBottom + 27, -6, 3.5, 3.5, 9, yawH, p.weaponLevel >= 2 ? "#fbbf24" : "#38bdf8", "#0f172a", "#1e293b");

    if (p.shieldUntil > now) {
      const sp = projPoint(wx, wyBottom + 28, 0);
      if (sp) {
        ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 3;
        ctx.fillStyle = "rgba(56, 189, 248, 0.2)";
        ctx.beginPath(); ctx.arc(sp.x, sp.y, 38 * sp.s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function draw() {
    const canvas = document.getElementById("obby-canvas");
    const ctx = canvas.getContext("2d");
    const st = g.stage;
    const p = g.p;
    const now = performance.now() / 1000;

    updateCamera();
    drawSkyAndBackdrop(ctx, now);

    const items = [];
    const pushBox = (x, y, w, h, z0, z1, topCol, sideXCol, sideZCol, kind, obj = null) => {
      const yTop = VH - y, yBot = VH - (y + h);
      const cm = toCam(x + w * 0.5, (yTop + yBot) * 0.5, (z0 + z1) * 0.5);
      if (cm.cz < -80) return;
      items.push({ depth: cm.cz, kind, x0: x, y0: yBot, z0, x1: x + w, y1: yTop, z1, topCol, sideXCol, sideZCol, obj });
    };

    st.lavas.forEach((lv) => pushBox(lv.x, lv.y, lv.w, lv.h, -60, 60, "#fb923c", "#9a3412", "#ea580c", "box"));
    st.platforms.forEach((pl) => pushBox(
      pl.x, pl.y, pl.w, pl.h, -58, 58,
      "#e2e8f0", pl.kind === "floor" ? "#14532d" : "#075985", pl.kind === "floor" ? "#166534" : "#0369a1", "box"
    ));
    st.movers.forEach((m) => pushBox(m.x, m.y, m.w, m.h, -50, 50, "#fef08a", "#78350f", "#b45309", "box"));
    st.jumpPads.forEach((jp) => pushBox(jp.x, jp.y, jp.w, jp.h, -32, 32, "#fde047", "#a16207", "#eab308", "box"));

    st.checkpoints.forEach((cp) => {
      const cm = toCam(cp.x, VH - cp.y + 20, 0);
      items.push({ depth: cm.cz, kind: "cp", cp });
    });

    st.coins.forEach((c) => {
      const cm = toCam(c.x, VH - c.y, 0);
      items.push({ depth: cm.cz, kind: "coin", c });
    });

    st.lasers.forEach((ls) => {
      const cm = toCam(ls.x + ls.w * 0.5, VH - (ls.y + ls.h * 0.5), 0);
      items.push({ depth: cm.cz, kind: "laser", ls });
    });

    st.crates.forEach((cr) => {
      if (cr.opened) return;
      const cm = toCam(cr.x + 21, VH - (cr.y + 21), 0);
      items.push({ depth: cm.cz, kind: "crate", cr });
    });

    st.drones.forEach((dr) => {
      const cm = toCam(dr.x + 17, VH - (dr.y + 17), 0);
      items.push({ depth: cm.cz, kind: "drone", dr });
    });

    if (st.boss && st.boss.alive) {
      const bs = st.boss;
      const cm = toCam(bs.x + bs.w * 0.5, VH - (bs.y + bs.h * 0.5), 0);
      items.push({ depth: cm.cz, kind: "boss", bs });
    }

    const gt = st.gate;
    const gcm = toCam(gt.x + gt.w * 0.5, VH - (gt.y + gt.h * 0.5), 0);
    items.push({ depth: gcm.cz, kind: "gate", gt });

    const pcm = toCam(p.x + p.w * 0.5, VH - (p.y + p.h * 0.5), 0);
    items.push({ depth: pcm.cz, kind: "player" });

    g.bullets.forEach((b) => {
      const cm = toCam(b.x, VH - b.y, 0);
      items.push({ depth: cm.cz, kind: "bullet", b, enemy: false });
    });
    g.enemyBullets.forEach((b) => {
      const cm = toCam(b.x, VH - b.y, 0);
      items.push({ depth: cm.cz, kind: "bullet", b, enemy: true });
    });

    items.sort((a, b) => b.depth - a.depth);

    for (const it of items) {
      if (it.kind === "box") {
        draw3DBox(ctx, it.x0, it.y0, it.z0, it.x1, it.y1, it.z1, it.topCol, it.sideXCol, it.sideZCol, "rgba(255,255,255,0.12)");
      } else if (it.kind === "cp") {
        const cp = it.cp, yBase = VH - cp.y;
        draw3DBox(ctx, cp.x - 3, yBase, -3, cp.x + 3, yBase + 46, 3, "#e2e8f0", "#64748b", "#94a3b8");
        draw3DBox(ctx, cp.x + 3, yBase + 28, -2, cp.x + 30, yBase + 46, 2, "#4ade80", "#15803d", "#22c55e");
      } else if (it.kind === "coin") {
        const c = it.c;
        draw3DRotBox(ctx, c.x, VH - c.y + Math.sin(now * 4 + c.x) * 4, 0, 10, 10, 4, now * 2.5, "#fef08a", "#ca8a04", "#fbbf24");
      } else if (it.kind === "laser") {
        const ls = it.ls, yTop = VH - ls.y, yBot = VH - (ls.y + ls.h);
        if (ls.active) {
          draw3DBox(ctx, ls.x, yBot, -8, ls.x + ls.w, yTop, 8, "#fecaca", "#b91c1c", "#ef4444");
        } else {
          drawWorldQuad(ctx, [[ls.x, yBot, 0], [ls.x + ls.w, yBot, 0], [ls.x + ls.w, yTop, 0], [ls.x, yTop, 0]], null, "rgba(239,68,68,0.4)", 1.5);
        }
      } else if (it.kind === "crate") {
        const cr = it.cr, cx = cr.x + 21, yBot = VH - (cr.y + 42);
        draw3DBox(ctx, cx - 21, yBot, -21, cx + 21, yBot + 42, 21, "#fbbf24", "#991b1b", "#dc2626", "#fef08a");
        if (Math.hypot(p.x - cr.x, p.y - cr.y) <= 95) {
          const cp2 = projPoint(cx, yBot + 58, 0);
          if (cp2) {
            ctx.fillStyle = "#fde047"; ctx.font = "800 13px system-ui"; ctx.textAlign = "center";
            ctx.fillText("[E / Enter] Láda nyitás!", cp2.x, cp2.y);
          }
        }
      } else if (it.kind === "drone") {
        const dr = it.dr, cx = dr.x + 17, cy = VH - (dr.y + 17);
        draw3DRotBox(ctx, cx, cy, 0, 17, 15, 17, now * 1.4, "#22c55e", "#991b1b", "#15803d");
        const dp = projPoint(cx, cy + 28, 0);
        if (dp) {
          ctx.fillStyle = "#0f172a"; ctx.fillRect(dp.x - 18, dp.y, 36, 5);
          ctx.fillStyle = "#22c55e"; ctx.fillRect(dp.x - 18, dp.y, 36 * (dr.hp / dr.maxHp), 5);
        }
      } else if (it.kind === "boss") {
        const bs = it.bs, cx = bs.x + bs.w * 0.5, yBot = VH - (bs.y + bs.h);
        draw3DBox(ctx, bs.x, yBot, -36, bs.x + bs.w, yBot + bs.h, 36, "#22c55e", "#052e16", "#15803d");
        draw3DPyramid(ctx, cx, yBot + bs.h, 0, 38, 34, "#dc2626", "#991b1b");
        const bp = projPoint(cx, yBot + bs.h + 50, 0);
        if (bp) {
          ctx.fillStyle = "#fff"; ctx.font = "900 14px system-ui"; ctx.textAlign = "center";
          ctx.fillText(bs.name, bp.x, bp.y - 12);
          ctx.fillStyle = "#0f172a"; ctx.fillRect(bp.x - 55, bp.y - 4, 110, 9);
          ctx.fillStyle = "#ef4444"; ctx.fillRect(bp.x - 55, bp.y - 4, 110 * (bs.hp / bs.maxHp), 9);
        }
      } else if (it.kind === "gate") {
        const gtt = it.gt, yTop = VH - gtt.y, yBot = VH - (gtt.y + gtt.h);
        if (!gtt.open) {
          draw3DBox(ctx, gtt.x, yBot, -46, gtt.x + gtt.w, yTop, 46, "#fca5a5", "#7f1d1d", "#dc2626", "#fecaca");
          const gp = projPoint(gtt.x + gtt.w * 0.5, yTop + 24, 0);
          if (gp) {
            ctx.fillStyle = "#fde047"; ctx.font = "800 13px system-ui"; ctx.textAlign = "center";
            ctx.fillText("ZÁRVA [E / Enter]", gp.x, gp.y);
          }
        } else {
          draw3DBox(ctx, gtt.x, yBot, -46, gtt.x + gtt.w, yBot + 8, 46, "#4ade80", "#14532d", "#16a34a");
          const gp = projPoint(gtt.x + gtt.w * 0.5, yTop + 20, 0);
          if (gp) {
            ctx.fillStyle = "#4ade80"; ctx.font = "800 13px system-ui"; ctx.textAlign = "center";
            ctx.fillText("NYITVA!", gp.x, gp.y);
          }
        }
      } else if (it.kind === "player") {
        draw3DRunner(ctx, now);
      } else if (it.kind === "bullet") {
        const b = it.b;
        const bp = projPoint(b.x, VH - b.y, 0);
        if (bp) {
          ctx.beginPath(); ctx.arc(bp.x, bp.y, Math.max(3, b.r * bp.s), 0, Math.PI * 2);
          ctx.fillStyle = it.enemy ? "#ef4444" : "#38bdf8"; ctx.fill();
          ctx.strokeStyle = it.enemy ? "#fde047" : "#ffffff"; ctx.lineWidth = 2; ctx.stroke();
        }
      }
    }

    // Screen falling snow
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    g.flakes.forEach((f) => {
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    });
  }

  function loop(nowMs) {
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.04, Math.max(0.001, (nowMs - lastMs) / 1000));
    lastMs = nowMs;
    if (!g) return;
    step(dt);
    draw();
  }

  return { start, stop };
})();
