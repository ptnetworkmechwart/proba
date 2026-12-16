// 3D Perspective Winter Football Arena with Task-Earned Superpowers (2P Local or vs Bot)
window.SoccerGame = (() => {
  const VW = 1200;
  const VH = 640;
  const FW = 1400; // pitch width (X: 0..1400)
  const FD = 820;  // pitch depth (Z: 0..820)
  const GOAL_Z0 = 285;
  const GOAL_Z1 = 535;
  const FOV = 760;
  const NEAR = 40;

  const POWERS = [
    { id: "turbo", name: "Turbó Cipő", dur: 8.5, desc: "1.55x futási sebesség" },
    { id: "power_shot", name: "Szuper Lövés", dur: 10.0, desc: "1.75x lövéserő" },
    { id: "wall", name: "Óriás Kapufal", dur: 10.0, desc: "Jégpajzs védi a kapudat" },
    { id: "magnet", name: "Mágneses Labda", dur: 8.0, desc: "Közelről magadhoz húzza a labdát" },
    { id: "freeze", name: "Fagyasztó Fuvallat", dur: 6.0, desc: "Az ellenfél 50%-ra lassul" },
    { id: "giant", name: "Óriás Méret", dur: 9.0, desc: "Nagyobb ütközési sugár és test" },
  ];

  let g = null;
  let rafId = null;
  let lastMs = 0;
  let keys = new Set();
  let app = null;

  let eyeX = 700, eyeY = 560, eyeZ = 1080;
  let Rx = 1, Rz = 0, Ux = 0, Uy = 1, Uz = 0, Fx = 0, Fy = 0, Fz = -1;
  let horizonY = 120;

  function makePlayer(id, isBot, x, z, dirX, coatColor, hatColor) {
    return {
      id,
      name: id === 1 ? "Kék Csapat (P1)" : (isBot ? "Bot (P2)" : "Piros Csapat (P2)"),
      isBot,
      x,
      z,
      vx: 0,
      vz: 0,
      aimX: dirX,
      aimZ: 0,
      radius: 22,
      walkPhase: 0,
      score: 0,
      storedPower: null,
      activePower: null,
      powerTimer: 0,
      wallTimer: 0,
      chilledTimer: 0,
      wrongStreak: 0,
      kickCd: 0,
      coatColor,
      hatColor,
    };
  }

  function buildTerminals() {
    return [
      { id: "s1", x: 380, z: 54, cd: 0, label: "Terminál 1" },
      { id: "s2", x: 1020, z: 54, cd: 0, label: "Terminál 2" },
      { id: "s3", x: 380, z: FD - 54, cd: 0, label: "Terminál 3" },
      { id: "s4", x: 1020, z: FD - 54, cd: 0, label: "Terminál 4" },
    ];
  }

  function start(opts, appHooks) {
    stop();
    app = appHooks;
    keys.clear();
    const vsBot = (opts && opts.mode === "bot");
    const goalLimit = Number((opts && opts.goalLimit) || 5);

    g = {
      vsBot,
      goalLimit,
      ended: false,
      goalFreeze: 0,
      botPowerCd: 15,
      elapsed: 0,
      p1: makePlayer(1, false, 300, FD / 2, 1, "#0284c7", "#38bdf8"),
      p2: makePlayer(2, vsBot, FW - 300, FD / 2, -1, "#dc2626", "#fbbf24"),
      ball: { x: FW / 2, y: 14, z: FD / 2, vx: 0, vy: 0, vz: 0, r: 14 },
      terminals: buildTerminals(),
      camX: FW / 2,
      snow: Array.from({ length: 48 }, () => ({
        x: Math.random() * VW,
        y: Math.random() * VH,
        r: 1 + Math.random() * 2,
        s: 15 + Math.random() * 32,
      })),
    };

    document.getElementById("soc-win-box").classList.add("hidden");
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

  function resetPositions() {
    if (!g) return;
    g.p1.x = 300; g.p1.z = FD / 2; g.p1.vx = 0; g.p1.vz = 0; g.p1.aimX = 1; g.p1.aimZ = 0;
    g.p2.x = FW - 300; g.p2.z = FD / 2; g.p2.vx = 0; g.p2.vz = 0; g.p2.aimX = -1; g.p2.aimZ = 0;
    g.ball.x = FW / 2; g.ball.y = 48; g.ball.z = FD / 2;
    g.ball.vx = 0; g.ball.vy = 0; g.ball.vz = 0;
  }

  function onKeyDown(e) {
    if (!g || g.ended) return;
    if (app.isModalOpen()) return;
    const k = e.key.toLowerCase();
    keys.add(k);
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "enter"].includes(k)) e.preventDefault();

    if (k === "f") kickBall(g.p1);
    if (k === "e") tryPowerTask(g.p1);
    if (k === "q") activateStoredPower(g.p1, g.p2);

    if (!g.p2.isBot) {
      if (k === " " || k === "m") kickBall(g.p2);
      if (k === "enter" || k === "k") tryPowerTask(g.p2);
      if (k === "l") activateStoredPower(g.p2, g.p1);
    }
  }

  function onKeyUp(e) {
    keys.delete(e.key.toLowerCase());
  }

  function kickBall(pl) {
    if (!g || g.goalFreeze > 0 || pl.kickCd > 0) return;
    const b = g.ball;
    const dx = b.x - pl.x;
    const dz = b.z - pl.z;
    const dist = Math.hypot(dx, dz);
    const reach = pl.activePower === "giant" ? 76 : 62;
    if (dist > reach) return;

    pl.kickCd = 0.28;
    let kx = dist > 5 ? dx / dist : pl.aimX;
    let kz = dist > 5 ? dz / dist : pl.aimZ;
    // Blend aiming direction so shots feel responsive
    kx = kx * 0.45 + pl.aimX * 0.55;
    kz = kz * 0.45 + pl.aimZ * 0.55;
    const norm = Math.hypot(kx, kz) || 1;
    kx /= norm; kz /= norm;

    const mult = pl.activePower === "power_shot" ? 1.75 : 1.0;
    const power = 780 * mult;
    b.vx = kx * power + pl.vx * 0.35;
    b.vz = kz * power + pl.vz * 0.35;
    b.vy = 220 * mult;
    app.playSfx("shoot");
  }

  function activateStoredPower(pl, opp) {
    if (!pl.storedPower) {
      app.showToast(`${pl.name}: Nincs kész szuperképességed! Menj egy terminálhoz!`, "bad", 2000);
      return;
    }
    const pwr = pl.storedPower;
    pl.storedPower = null;
    if (pwr.id === "freeze") {
      opp.chilledTimer = pwr.dur;
      app.showToast(`${pl.name} lefagyasztotta az ellenfelet!`, "good", 2400);
    } else if (pwr.id === "wall") {
      pl.wallTimer = pwr.dur;
      app.showToast(`${pl.name}: Óriás Kapufal aktív!`, "good", 2400);
    } else {
      pl.activePower = pwr.id;
      pl.powerTimer = pwr.dur;
      app.showToast(`${pl.name}: ${pwr.name} aktív!`, "good", 2400);
    }
    app.playSfx("good");
    updateHud();
  }

  async function tryPowerTask(pl) {
    const nearTerm = g.terminals.find((tm) => tm.cd <= 0 && Math.hypot(pl.x - tm.x, pl.z - tm.z) < 88);
    if (!nearTerm) {
      app.showToast(`${pl.name}: Állj egy zöld terminál mellé a szuperképességhez!`, "bad", 2000);
      return;
    }

    try {
      keys.clear();
      const currentTask = await app.drawTask("mixed", nearTerm.lastTaskId || g.lastTaskId || null);
      app.openTaskModal(currentTask, `${pl.name} · Szuperképesség Terminál`, async (sub) => {
        const res = await app.checkTask(currentTask.id, sub);
        nearTerm.lastTaskId = currentTask.id;
        g.lastTaskId = currentTask.id;
        keys.clear();
        app.closeTaskModal(true);
        if (res.correct) {
          pl.wrongStreak = 0;
          nearTerm.cd = 14.0;
          const pwr = POWERS[Math.floor(Math.random() * POWERS.length)];
          pl.storedPower = pwr;
          app.playSfx("good");
          app.showToast(
            `${pl.name} szuperképessége kész: ${pwr.name}! (${pl.id === 1 ? "Q" : "L"})`,
            "good",
            3200
          );
          updateHud();
        } else {
          pl.wrongStreak += 1;
          app.playSfx("bad");
          const opp = pl.id === 1 ? g.p2 : g.p1;
          if (pl.wrongStreak >= 3) {
            pl.chilledTimer = 5.5;
            opp.score += 1;
            app.showToast(`${pl.name} 3. hiba! +1 büntető gól az ellenfélnek és 5.5 mp fagyasztás! (${res.explanation})`, "bad", 4500);
            checkGoalWin();
          } else if (pl.wrongStreak === 2) {
            pl.chilledTimer = 4.0;
            opp.storedPower = POWERS[1]; // Szuper Lövés az ellenfélnek
            app.showToast(`${pl.name} 2. hiba! Ellenfél Szuper Lövést kapott! (${res.explanation})`, "bad", 4200);
          } else {
            pl.chilledTimer = 3.0;
            app.showToast(`Hibás válasz! 3 mp fagyasztás (${res.explanation})`, "bad", 3800);
          }
          updateHud();
        }
      }, () => {
        keys.clear();
        app.closeTaskModal(true);
      });
    } catch {
      app.showToast("Hiba a feladat betöltésekor.", "bad");
    }
  }

  function checkGoalWin() {
    if (!g || g.ended) return;
    if (g.p1.score >= g.goalLimit || g.p2.score >= g.goalLimit) {
      g.ended = true;
      const winner = g.p1.score >= g.goalLimit ? g.p1 : g.p2;
      app.playSfx("win");
      document.getElementById("soc-win-box").classList.remove("hidden");
      document.getElementById("soc-win-title").textContent = `${winner.name} NYERT!`;
      document.getElementById("soc-win-reason").textContent =
        `Végeredmény: Kék ${g.p1.score} - ${g.p2.score} Piros · Játékidő: ${g.elapsed.toFixed(1)} mp`;
    }
  }

  function updateBot(dt) {
    const bot = g.p2;
    const b = g.ball;

    g.botPowerCd -= dt;
    if (g.botPowerCd <= 0) {
      g.botPowerCd = 18;
      const pwr = POWERS[Math.floor(Math.random() * POWERS.length)];
      if (pwr.id === "wall") bot.wallTimer = 7.0;
      else if (pwr.id !== "freeze") {
        bot.activePower = pwr.id;
        bot.powerTimer = 6.5;
      }
    }

    // Target position behind the ball so bot drives toward left goal (x = 0)
    const tx = b.x < 120 ? b.x + 26 : Math.min(FW - 45, b.x + 38);
    const tz = b.z + ((FD / 2 - b.z) * -0.18);
    const dx = tx - bot.x;
    const dz = tz - bot.z;
    const d = Math.hypot(dx, dz) || 1;
    const spd = (bot.chilledTimer > 0 ? 155 : 275) * (bot.activePower === "turbo" ? 1.45 : 1);
    if (d > 8) {
      bot.vx = (dx / d) * spd;
      bot.vz = (dz / d) * spd;
      bot.aimX = -1;
      bot.aimZ = (FD / 2 - b.z) / 500;
      bot.walkPhase += dt * 10;
    } else {
      bot.vx = 0; bot.vz = 0;
    }

    const db = Math.hypot(b.x - bot.x, b.z - bot.z);
    if (db < 54 && b.x < bot.x + 15) kickBall(bot);
  }

  function update(dt) {
    if (!g || g.ended) return;
    if (app.isModalOpen()) return;

    g.elapsed += dt;
    if (g.goalFreeze > 0) {
      g.goalFreeze -= dt;
      if (g.goalFreeze <= 0) resetPositions();
      return;
    }

    for (const tm of g.terminals) {
      if (tm.cd > 0) tm.cd = Math.max(0, tm.cd - dt);
    }

    for (const pl of [g.p1, g.p2]) {
      if (pl.kickCd > 0) pl.kickCd = Math.max(0, pl.kickCd - dt);
      if (pl.powerTimer > 0) {
        pl.powerTimer -= dt;
        if (pl.powerTimer <= 0) { pl.powerTimer = 0; pl.activePower = null; updateHud(); }
      }
      if (pl.wallTimer > 0) pl.wallTimer = Math.max(0, pl.wallTimer - dt);
      if (pl.chilledTimer > 0) pl.chilledTimer = Math.max(0, pl.chilledTimer - dt);
    }

    // Player 1 input
    {
      const p1 = g.p1;
      let mx = 0, mz = 0;
      if (keys.has("a")) mx -= 1;
      if (keys.has("d")) mx += 1;
      if (keys.has("w")) mz -= 1;
      if (keys.has("s")) mz += 1;
      const len = Math.hypot(mx, mz);
      const spd = (p1.chilledTimer > 0 ? 165 : 310) * (p1.activePower === "turbo" ? 1.55 : 1);
      if (len > 0) {
        p1.vx = (mx / len) * spd;
        p1.vz = (mz / len) * spd;
        p1.aimX = mx / len;
        p1.aimZ = mz / len;
        p1.walkPhase += dt * 11;
      } else {
        p1.vx = 0; p1.vz = 0;
      }
    }

    // Player 2 input or AI
    if (g.p2.isBot) {
      updateBot(dt);
    } else {
      const p2 = g.p2;
      let mx = 0, mz = 0;
      if (keys.has("arrowleft")) mx -= 1;
      if (keys.has("arrowright")) mx += 1;
      if (keys.has("arrowup")) mz -= 1;
      if (keys.has("arrowdown")) mz += 1;
      const len = Math.hypot(mx, mz);
      const spd = (p2.chilledTimer > 0 ? 165 : 310) * (p2.activePower === "turbo" ? 1.55 : 1);
      if (len > 0) {
        p2.vx = (mx / len) * spd;
        p2.vz = (mz / len) * spd;
        p2.aimX = mx / len;
        p2.aimZ = mz / len;
        p2.walkPhase += dt * 11;
      } else {
        p2.vx = 0; p2.vz = 0;
      }
    }

    // Move players & handle player-player bump
    for (const pl of [g.p1, g.p2]) {
      pl.x = Math.max(26, Math.min(FW - 26, pl.x + pl.vx * dt));
      pl.z = Math.max(36, Math.min(FD - 36, pl.z + pl.vz * dt));
    }

    const dxP = g.p2.x - g.p1.x, dzP = g.p2.z - g.p1.z;
    const distP = Math.hypot(dxP, dzP) || 1;
    const rSumP = (g.p1.activePower === "giant" ? 34 : 22) + (g.p2.activePower === "giant" ? 34 : 22);
    if (distP < rSumP) {
      const push = (rSumP - distP) * 0.5;
      const nx = dxP / distP, nz = dzP / distP;
      g.p1.x -= nx * push; g.p1.z -= nz * push;
      g.p2.x += nx * push; g.p2.z += nz * push;
    }

    // Ball physics
    const b = g.ball;
    b.x += b.vx * dt;
    b.z += b.vz * dt;
    b.y += b.vy * dt;
    b.vy -= 920 * dt;
    if (b.y < b.r) {
      b.y = b.r;
      if (Math.abs(b.vy) > 45) b.vy = -b.vy * 0.48;
      else b.vy = 0;
    }
    const drag = Math.pow(0.24, dt);
    b.vx *= drag;
    b.vz *= drag;

    // Magnet powerup pull
    for (const pl of [g.p1, g.p2]) {
      if (pl.activePower === "magnet") {
        const mx = pl.x + pl.aimX * 34 - b.x;
        const mz = pl.z + pl.aimZ * 34 - b.z;
        const md = Math.hypot(mx, mz);
        if (md > 4 && md < 190) {
          b.vx += (mx / md) * 650 * dt;
          b.vz += (mz / md) * 650 * dt;
        }
      }
    }

    // Player-ball dribble collision
    for (const pl of [g.p1, g.p2]) {
      const pr = pl.activePower === "giant" ? 34 : 22;
      const bx = b.x - pl.x, bz = b.z - pl.z;
      const bd = Math.hypot(bx, bz) || 1;
      const minD = pr + b.r;
      if (bd < minD) {
        const nx = bx / bd, nz = bz / bd;
        b.x = pl.x + nx * minD;
        b.z = pl.z + nz * minD;
        b.vx = pl.vx * 1.15 + nx * 195;
        b.vz = pl.vz * 1.15 + nz * 195;
      }
    }

    // Ice Wall goalkeeper shield collision
    if (g.p1.wallTimer > 0 && b.x < 52 && b.z >= GOAL_Z0 - 20 && b.z <= GOAL_Z1 + 20 && b.vx < 0) {
      b.x = 54; b.vx = Math.abs(b.vx) * 0.9 + 220;
      app.playSfx("shoot");
    }
    if (g.p2.wallTimer > 0 && b.x > FW - 52 && b.z >= GOAL_Z0 - 20 && b.z <= GOAL_Z1 + 20 && b.vx > 0) {
      b.x = FW - 54; b.vx = -Math.abs(b.vx) * 0.9 - 220;
      app.playSfx("shoot");
    }

    // Pitch walls & goal check
    if (b.z < b.r + 12) { b.z = b.r + 12; b.vz = Math.abs(b.vz) * 0.8; }
    if (b.z > FD - b.r - 12) { b.z = FD - b.r - 12; b.vz = -Math.abs(b.vz) * 0.8; }

    const inGoalMouth = b.z > GOAL_Z0 && b.z < GOAL_Z1;
    if (b.x < -10 && inGoalMouth) {
      g.p2.score += 1;
      g.goalFreeze = 1.6;
      app.playSfx("win");
      app.showToast(`GÓÓÓL! ${g.p2.name} betalált!`, "good", 2200);
      updateHud();
      checkGoalWin();
      return;
    }
    if (b.x > FW + 10 && inGoalMouth) {
      g.p1.score += 1;
      g.goalFreeze = 1.6;
      app.playSfx("win");
      app.showToast(`GÓÓÓL! ${g.p1.name} betalált!`, "good", 2200);
      updateHud();
      checkGoalWin();
      return;
    }

    if (!inGoalMouth) {
      if (b.x < b.r + 12) { b.x = b.r + 12; b.vx = Math.abs(b.vx) * 0.82; }
      if (b.x > FW - b.r - 12) { b.x = FW - b.r - 12; b.vx = -Math.abs(b.vx) * 0.82; }
    }

    g.camX += (b.x * 0.4 + FW * 0.3 - g.camX) * Math.min(1, dt * 4);
  }

  function powerText(pl) {
    if (pl.activePower) {
      const p = POWERS.find((q) => q.id === pl.activePower);
      return `Aktív: ${p ? p.name : ""} (${Math.ceil(pl.powerTimer)}mp)`;
    }
    if (pl.wallTimer > 0) return `Kapufal (${Math.ceil(pl.wallTimer)}mp)`;
    if (pl.storedPower) return `Kész [${pl.id === 1 ? "Q" : "L"}]: ${pl.storedPower.name}`;
    return "Képesség: -";
  }

  function updateHud() {
    if (!g) return;
    document.getElementById("soc-p1-score").textContent = `Kék: ${g.p1.score}`;
    document.getElementById("soc-p2-score").textContent = `${g.p2.isBot ? "Bot" : "Piros"}: ${g.p2.score}`;
    document.getElementById("soc-goal").textContent = `Cél: ${g.goalLimit} gól`;
    document.getElementById("soc-p1-pwr").textContent = `Kék -> ${powerText(g.p1)}`;
    document.getElementById("soc-p2-pwr").textContent = `${g.p2.isBot ? "Bot" : "Piros"} -> ${powerText(g.p2)}`;
  }

  // ---------- 3D STADIUM CAMERA & HELPERS ----------
  function updateCamera() {
    const yaw = 0.0, pitch = 0.62;
    const sinP = Math.sin(pitch), cosP = Math.cos(pitch);
    Rx = 1; Rz = 0;
    Fx = 0; Fy = -sinP; Fz = -cosP;
    Ux = 0; Uy = cosP;  Uz = -sinP;
    eyeX = g.camX;
    eyeY = 670;
    eyeZ = FD + 470;
    horizonY = VW * 0; // unused in pitched view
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
    return { x: VW * 0.5 + cx * inv, y: VH * 0.52 - cy * inv, s: inv, z: cz };
  }

  function drawWorldQuad(ctx, pts3, fill, stroke = null, lw = 1) {
    const cpts = pts3.map((q) => toCam(q[0], q[1], q[2]));
    if (cpts.some((q) => q.cz < NEAR)) return;
    ctx.beginPath();
    for (let i = 0; i < cpts.length; i++) {
      const inv = FOV / cpts[i].cz;
      const sx = VW * 0.5 + cpts[i].cx * inv;
      const sy = VH * 0.52 - cpts[i].cy * inv;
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
    drawWorldQuad(ctx, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], topCol, stroke);
  }

  function draw3DPlayer(ctx, pl) {
    const sc = pl.activePower === "giant" ? 1.45 : 1.0;
    const sw = Math.sin(pl.walkPhase) * 5 * sc;
    const coat = pl.chilledTimer > 0 ? "#67e8f9" : pl.coatColor;
    const cx = pl.x, cz = pl.z;

    // Ground shadow
    drawWorldQuad(ctx, [[cx - 16 * sc, 1, cz - 14 * sc], [cx + 16 * sc, 1, cz - 14 * sc], [cx + 16 * sc, 1, cz + 14 * sc], [cx - 16 * sc, 1, cz + 14 * sc]], "rgba(0,0,0,0.34)");
    draw3DBox(ctx, cx - 10 * sc, 0, cz - 5 * sc + sw, cx - 2 * sc, 16 * sc, cz + 5 * sc + sw, "#1e293b", "#0f172a", "#0f172a");
    draw3DBox(ctx, cx + 2 * sc, 0, cz - 5 * sc - sw, cx + 10 * sc, 16 * sc, cz + 5 * sc - sw, "#1e293b", "#0f172a", "#0f172a");
    draw3DBox(ctx, cx - 13 * sc, 16 * sc, cz - 9 * sc, cx + 13 * sc, 38 * sc, cz + 9 * sc, coat, "#0f172a", coat, "rgba(255,255,255,0.22)");
    draw3DBox(ctx, cx - 9 * sc, 38 * sc, cz - 8 * sc, cx + 9 * sc, 53 * sc, cz + 8 * sc, "#fde68a", "#eab308", "#facc15");
    draw3DBox(ctx, cx - 10 * sc, 53 * sc, cz - 9 * sc, cx + 10 * sc, 62 * sc, cz + 9 * sc, pl.hatColor, "#7f1d1d", pl.hatColor);

    const lbl = projPoint(cx, 72 * sc, cz);
    if (lbl) {
      ctx.font = "800 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(8,19,28,0.78)";
      ctx.fillRect(lbl.x - 24, lbl.y - 12, 48, 16);
      ctx.fillStyle = pl.id === 1 ? "#7dd3fc" : "#fca5a5";
      ctx.fillText(pl.id === 1 ? "KÉK" : (pl.isBot ? "BOT" : "PIROS"), lbl.x, lbl.y);
    }
  }

  function render() {
    const cv = document.getElementById("soc-canvas");
    if (!cv || !g) return;
    const ctx = cv.getContext("2d");
    updateCamera();

    const skyGrad = ctx.createLinearGradient(0, 0, 0, VH);
    skyGrad.addColorStop(0, "#05101d");
    skyGrad.addColorStop(0.5, "#0d2236");
    skyGrad.addColorStop(1, "#071422");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, VW, VH);

    for (const s of g.snow) {
      s.y += s.s * 0.016;
      if (s.y > VH) { s.y = -4; s.x = Math.random() * VW; }
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }

    // 3D Snowy Stadium outer deck & striped turf
    drawWorldQuad(ctx, [[-110, -2, -90], [FW + 110, -2, -90], [FW + 110, -2, FD + 90], [-110, -2, FD + 90]], "#cbd5e1");
    for (let i = 0; i < 10; i++) {
      const sx0 = (FW / 10) * i, sx1 = (FW / 10) * (i + 1);
      drawWorldQuad(ctx, [[sx0, 0, 0], [sx1, 0, 0], [sx1, 0, FD], [sx0, 0, FD]], i % 2 === 0 ? "#166534" : "#15803d");
    }

    // White pitch lines
    drawWorldQuad(ctx, [[0, 1, 0], [FW, 1, 0], [FW, 1, FD], [0, 1, FD]], null, "rgba(255,255,255,0.8)", 3);
    drawWorldQuad(ctx, [[FW / 2 - 2, 1, 0], [FW / 2 + 2, 1, 0], [FW / 2 + 2, 1, FD], [FW / 2 - 2, 1, FD]], "rgba(255,255,255,0.75)");
    drawWorldQuad(ctx, [[0, 1, GOAL_Z0 - 70], [180, 1, GOAL_Z0 - 70], [180, 1, GOAL_Z1 + 70], [0, 1, GOAL_Z1 + 70]], null, "rgba(255,255,255,0.65)", 2);
    drawWorldQuad(ctx, [[FW - 180, 1, GOAL_Z0 - 70], [FW, 1, GOAL_Z0 - 70], [FW, 1, GOAL_Z1 + 70], [FW - 180, 1, GOAL_Z1 + 70]], null, "rgba(255,255,255,0.65)", 2);

    // Depth-sorted dynamic actors & goals
    const items = [];
    const pushItem = (wx, wz, drawFn) => {
      const cz = (wx - eyeX) * Fx + (20 - eyeY) * Fy + (wz - eyeZ) * Fz;
      items.push({ z: cz, draw: drawFn });
    };

    // North perimeter wall
    pushItem(FW * 0.5, -10, () => {
      draw3DBox(ctx, 0, 0, -16, FW, 28, 0, "#e2e8f0", "#475569", "#94a3b8");
    });

    // Left Goal (Blue defends) & Right Goal (Red defends)
    pushItem(0, FD * 0.5, () => {
      draw3DBox(ctx, -45, 0, GOAL_Z0, 0, 96, GOAL_Z0 + 10, "#38bdf8", "#0369a1", "#0284c7");
      draw3DBox(ctx, -45, 0, GOAL_Z1 - 10, 0, 96, GOAL_Z1, "#38bdf8", "#0369a1", "#0284c7");
      draw3DBox(ctx, -45, 86, GOAL_Z0, 0, 98, GOAL_Z1, "#f8fafc", "#0284c7", "#38bdf8");
      if (g.p1.wallTimer > 0) {
        draw3DBox(ctx, 22, 0, GOAL_Z0 - 10, 42, 85, GOAL_Z1 + 10, "#bae6fd", "#0284c7", "rgba(56,189,248,0.75)");
      }
    });

    pushItem(FW, FD * 0.5, () => {
      draw3DBox(ctx, FW, 0, GOAL_Z0, FW + 45, 96, GOAL_Z0 + 10, "#fca5a5", "#991b1b", "#dc2626");
      draw3DBox(ctx, FW, 0, GOAL_Z1 - 10, FW + 45, 96, GOAL_Z1, "#fca5a5", "#991b1b", "#dc2626");
      draw3DBox(ctx, FW, 86, GOAL_Z0, FW + 45, 98, GOAL_Z1, "#f8fafc", "#dc2626", "#f87171");
      if (g.p2.wallTimer > 0) {
        draw3DBox(ctx, FW - 42, 0, GOAL_Z0 - 10, FW - 22, 85, GOAL_Z1 + 10, "#fecaca", "#991b1b", "rgba(248,113,113,0.75)");
      }
    });

    // 4 Powerup Terminals
    for (const tm of g.terminals) {
      pushItem(tm.x, tm.z, () => {
        const ready = tm.cd <= 0;
        const col = ready ? "#4ade80" : "#64748b";
        draw3DBox(ctx, tm.x - 16, 0, tm.z - 16, tm.x + 16, 46, tm.z + 16, col, "#0f172a", "#1e293b", "rgba(255,255,255,0.3)");
        const tp = projPoint(tm.x, 60, tm.z);
        if (tp) {
          ctx.font = "800 12px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillStyle = ready ? "#4ade80" : "#cbd5e1";
          ctx.fillText(ready ? "[E / K] Erő" : `${Math.ceil(tm.cd)} mp`, tp.x, tp.y);
        }
      });
    }

    // Players & Ball
    pushItem(g.p1.x, g.p1.z, () => draw3DPlayer(ctx, g.p1));
    pushItem(g.p2.x, g.p2.z, () => draw3DPlayer(ctx, g.p2));
    pushItem(g.ball.x, g.ball.z, () => {
      const b = g.ball;
      const sh = projPoint(b.x, 1, b.z);
      const bp = projPoint(b.x, b.y, b.z);
      if (sh) {
        ctx.fillStyle = "rgba(0,0,0,0.38)";
        ctx.beginPath();
        ctx.ellipse(sh.x, sh.y, b.r * sh.s, b.r * sh.s * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (bp) {
        const rr = Math.max(6, b.r * bp.s);
        const grad = ctx.createRadialGradient(bp.x - rr * 0.3, bp.y - rr * 0.3, rr * 0.15, bp.x, bp.y, rr);
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.75, "#e2e8f0");
        grad.addColorStop(1, "#64748b");
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(bp.x, bp.y, rr, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1.5; ctx.stroke();
      }
    });

    items.sort((a, b) => b.z - a.z);
    for (let i = 0; i < items.length; i++) items[i].draw();

    // Bottom HUD controls reminder bar
    ctx.fillStyle = "rgba(8,19,28,0.82)";
    ctx.fillRect(14, VH - 40, 860, 26);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(
      "KÉK: WASD + F (Lövés) + E (Terminál) + Q (Képesség)   |   PIROS: Nyilak + Space/M (Lövés) + Enter/K (Terminál) + L (Képesség)",
      24,
      VH - 23
    );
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
