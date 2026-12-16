// Single-Player Christmas Tower Defense (20 Waves, 1400x800 Map, 5 Towers, Harder Progression)
window.TDGame = (() => {
  const VW = 1400;
  const VH = 800;

  const PATH = [
    { x: -20, y: 120 },
    { x: 320, y: 120 },
    { x: 320, y: 660 },
    { x: 640, y: 660 },
    { x: 640, y: 140 },
    { x: 980, y: 140 },
    { x: 980, y: 650 },
    { x: 1260, y: 650 },
    { x: 1260, y: 380 },
    { x: 1345, y: 380 },
  ];

  const PADS = [
    { x: 170, y: 215 }, { x: 170, y: 460 },
    { x: 455, y: 230 }, { x: 455, y: 410 }, { x: 480, y: 560 },
    { x: 525, y: 165 }, { x: 795, y: 255 }, { x: 795, y: 430 },
    { x: 830, y: 565 }, { x: 850, y: 740 },
    { x: 1120, y: 240 }, { x: 1120, y: 415 }, { x: 1120, y: 555 },
    { x: 1170, y: 745 },
  ];

  const TOWERS = {
    snow:  { name: "Hógolyó Ágyú",    tag: "H", cost: 65,  rng: 195, rate: 0.45, dmg: 24, color: "#38bdf8", desc: "Gyors, olcsó alaptorony egyes célpontokra." },
    pine:  { name: "Fagyasztó Fenyő", tag: "F", cost: 95,  rng: 175, rate: 0.85, dmg: 18, slow: true, color: "#4ade80", desc: "Lassítja az eltalált támadókat!" },
    tesla: { name: "Tesla Tekercs",   tag: "T", cost: 125, rng: 180, rate: 0.82, dmg: 42, chain: 3, color: "#fbbf24", desc: "Villámcsapás: egyszerre 3 célpontba ugrik." },
    fire:  { name: "Tűz-Ágyú",        tag: "L", cost: 145, rng: 190, rate: 0.90, dmg: 48, burn: true, color: "#fb923c", desc: "Magas sebzés + folyamatos égetés." },
    gift:  { name: "Ajándék Rakéta",  tag: "R", cost: 185, rng: 235, rate: 1.25, dmg: 76, splash: 78, color: "#f43f5e", desc: "Óriási távolság és területi robbanás!" },
  };

  let g = null;
  let rafId = null;
  let lastMs = 0;
  let app = null;

  function start(_opts, appHooks) {
    stop();
    app = appHooks;
    g = {
      money: 140,
      lives: 15,
      wave: 0,
      maxWaves: 20,
      paused: false,
      won: false,
      gameOver: false,
      selectedPad: 0,
      lastTaskId: null,
      wrongStreak: 0,
      towersFrozenUntil: 0,
      pads: PADS.map((p) => ({ ...p, tower: null })),
      enemies: [],
      projectiles: [],
      zaps: [],
      spawnQueue: [],
      spawnTimer: 0,
    };

    const canvas = document.getElementById("td-canvas");
    canvas.onclick = onCanvasClick;
    document.getElementById("td-win-box").classList.add("hidden");
    document.getElementById("td-wave-btn").onclick = startNextWave;
    document.getElementById("td-cash-btn").onclick = solveForGold;

    renderSide();
    updateHud();
    lastMs = performance.now();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    cancelAnimationFrame(rafId);
    rafId = null;
    const canvas = document.getElementById("td-canvas");
    if (canvas) canvas.onclick = null;
    g = null;
  }

  function loseLives(n) {
    if (!g || g.gameOver) return;
    g.lives -= n;
    app.playSfx("bad");
    if (g.lives <= 0) {
      g.lives = 0;
      g.gameOver = true;
      document.getElementById("td-win-box").classList.remove("hidden");
      document.getElementById("td-win-title").textContent = "Elesett a Hóvár!";
      document.getElementById("td-win-reason").textContent = `Elért hullám: ${g.wave} / ${g.maxWaves}`;
    }
    updateHud();
  }

  function onWrongTask(explanation) {
    const now = performance.now() / 1000;
    g.wrongStreak = (g.wrongStreak || 0) + 1;
    const ws = g.wrongStreak;
    const goldLoss = ws === 1 ? 30 : ws === 2 ? 75 : 140;
    g.money = Math.max(0, g.money - goldLoss);
    let desc = `-${goldLoss} Arany`;
    if (ws === 2) {
      loseLives(1);
      desc += ", -1 Élet";
    } else if (ws >= 3) {
      g.towersFrozenUntil = now + 3.5;
      loseLives(2);
      desc += ", -2 Élet, tornyok 3.5s fagyva";
    } else {
      app.playSfx("bad");
      updateHud();
    }
    app.showToast(`${ws}. hiba (${desc})! (${explanation})`, "bad", 4200);
  }

  function onCanvasClick(e) {
    if (!g || g.won || g.gameOver) return;
    const canvas = document.getElementById("td-canvas");
    const rect = canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * VW;
    const my = ((e.clientY - rect.top) / rect.height) * VH;
    let bestIdx = -1, bestD = 44;
    g.pads.forEach((pd, i) => {
      const d = Math.hypot(mx - pd.x, my - pd.y);
      if (d < bestD) { bestD = d; bestIdx = i; }
    });
    if (bestIdx >= 0) {
      g.selectedPad = bestIdx;
      renderSide();
    }
  }

  async function solveForGold() {
    if (!g || g.won || g.gameOver) return;
    g.paused = true;
    const reward = 110 + g.wave * 10;
    const task = await app.drawTask("mixed", g.lastTaskId);
    app.openTaskModal(
      task,
      `Feladat megoldása -> +${reward} Arany`,
      async (sub) => {
        const res = await app.checkTask(task.id, sub);
        g.lastTaskId = task.id;
        app.closeTaskModal(true);
        g.paused = false;
        lastMs = performance.now();
        if (res.correct) {
          g.wrongStreak = 0;
          app.playSfx("good");
          g.money += reward;
          updateHud();
          app.showToast(`+${reward} Arany!`, "good", 2200);
        } else {
          onWrongTask(res.explanation);
        }
      },
      () => {
        app.closeTaskModal(true);
        g.paused = false;
        lastMs = performance.now();
      }
    );
  }

  function startNextWave() {
    if (!g || g.won || g.gameOver || g.spawnQueue.length > 0 || g.enemies.length > 0) return;
    g.wave += 1;
    const w = g.wave;
    const count = 8 + w * 3;
    const hpScale = Math.pow(1.22, w - 1);

    for (let i = 0; i < count; i++) {
      const isBoss = (w % 5 === 0) && (i === count - 1);
      const isYeti = !isBoss && w >= 8 && i % 5 === 4;
      const isGolem = !isBoss && !isYeti && w >= 3 && i % 4 === 3;
      const isFast = !isBoss && !isYeti && !isGolem && w >= 2 && i % 3 === 2;

      let col = w % 2 === 0 ? "#dc2626" : "#e2e8f0";
      let tag = w % 2 === 0 ? "M" : "H";
      let baseHp = 55;
      let speed = 84 + Math.min(45, w * 2.2);
      let reward = 12;
      let radius = 15;
      let armor = 0;

      if (isBoss) {
        col = w === 20 ? "#fbbf24" : "#991b1b";
        tag = "B";
        baseHp = 750 + w * 140;
        speed = 54 + w * 0.8;
        reward = 220 + w * 15;
        radius = 26;
        armor = 0.25;
      } else if (isYeti) {
        col = "#38bdf8";
        tag = "Y";
        baseHp = 230;
        speed = 66;
        reward = 26;
        radius = 20;
        armor = 0.2;
      } else if (isGolem) {
        col = "#94a3b8";
        tag = "G";
        baseHp = 150;
        speed = 64;
        reward = 20;
        radius = 18;
        armor = 0.15;
      } else if (isFast) {
        col = "#f472b6";
        tag = "S";
        baseHp = 42;
        speed = 135 + Math.min(40, w * 2);
        reward = 13;
        radius = 14;
      }

      const hp = Math.round(baseHp * hpScale);
      g.spawnQueue.push({
        col, tag, hp, maxHp: hp, speed, reward, radius, armor,
        wp: 1, x: PATH[0].x, y: PATH[0].y,
        slowUntil: 0, burnUntil: 0, burnDps: 0,
      });
    }
    g.spawnTimer = 0.15;
    updateHud();
  }

  async function buildTower(key) {
    const pad = g.pads[g.selectedPad];
    if (!pad || pad.tower) return;
    const sp = TOWERS[key];
    if (g.money < sp.cost) {
      app.showToast(`Nincs elég aranyad (${sp.cost})!`, "bad", 1800);
      return;
    }
    g.paused = true;
    const task = await app.drawTask("mixed", g.lastTaskId);
    app.openTaskModal(
      task,
      `${sp.name} építése (${sp.cost} Arany)`,
      async (sub) => {
        const res = await app.checkTask(task.id, sub);
        g.lastTaskId = task.id;
        app.closeTaskModal(true);
        g.paused = false;
        lastMs = performance.now();
        if (res.correct && !pad.tower && g.money >= sp.cost) {
          g.wrongStreak = 0;
          g.money -= sp.cost;
          pad.tower = { type: key, level: 1, cd: 0 };
          app.playSfx("good");
          updateHud();
          renderSide();
        } else if (!res.correct) {
          onWrongTask(res.explanation);
        }
      },
      () => {
        app.closeTaskModal(true);
        g.paused = false;
        lastMs = performance.now();
      }
    );
  }

  async function upgradeTower() {
    const pad = g.pads[g.selectedPad];
    if (!pad || !pad.tower || pad.tower.level >= 5) return;
    const cost = Math.round(TOWERS[pad.tower.type].cost * Math.pow(1.45, pad.tower.level));
    if (g.money < cost) { app.showToast(`Kell ${cost} Arany!`, "bad", 1800); return; }
    g.paused = true;
    const task = await app.drawTask("mixed", g.lastTaskId);
    app.openTaskModal(
      task,
      `${TOWERS[pad.tower.type].name} fejlesztése Lv.${pad.tower.level + 1}-re (${cost} Arany)`,
      async (sub) => {
        const res = await app.checkTask(task.id, sub);
        g.lastTaskId = task.id;
        app.closeTaskModal(true);
        g.paused = false;
        lastMs = performance.now();
        if (res.correct && g.money >= cost) {
          g.wrongStreak = 0;
          g.money -= cost;
          pad.tower.level += 1;
          app.playSfx("good");
          app.showToast(`Torony Szint ${pad.tower.level}!`, "good", 2200);
          updateHud();
          renderSide();
        } else if (!res.correct) {
          onWrongTask(res.explanation);
        }
      },
      () => {
        app.closeTaskModal(true);
        g.paused = false;
        lastMs = performance.now();
      }
    );
  }

  function hitEnemy(en, rawDmg, isFire = false) {
    if (isFire) en.armor = Math.max(0, en.armor - 0.08);
    const mult = 1 - (en.armor || 0);
    en.hp -= rawDmg * mult;
  }

  function step(dt) {
    if (g.paused || app.isModalOpen() || g.won || g.gameOver) return;
    const now = performance.now() / 1000;

    if (g.spawnQueue.length > 0) {
      g.spawnTimer -= dt;
      if (g.spawnTimer <= 0) {
        g.enemies.push(g.spawnQueue.shift());
        g.spawnTimer = Math.max(0.35, 0.72 - g.wave * 0.015);
      }
    }

    const aliveE = [];
    for (const en of g.enemies) {
      if (en.burnUntil > now) en.hp -= en.burnDps * dt;
      const target = PATH[en.wp];
      const dx = target.x - en.x, dy = target.y - en.y;
      const dist = Math.hypot(dx, dy);
      const spd = en.speed * (en.slowUntil > now ? 0.52 : 1);
      if (dist <= spd * dt + 2) {
        en.x = target.x; en.y = target.y;
        en.wp += 1;
        if (en.wp >= PATH.length) {
          loseLives(1);
          continue;
        }
      } else {
        en.x += (dx / dist) * spd * dt;
        en.y += (dy / dist) * spd * dt;
      }
      aliveE.push(en);
    }
    g.enemies = aliveE;

    const towersFrozen = now < g.towersFrozenUntil;
    for (const pad of g.pads) {
      if (!pad.tower || towersFrozen) continue;
      const tw = pad.tower;
      const sp = TOWERS[tw.type];
      tw.cd -= dt;
      if (tw.cd > 0) continue;
      const inRng = g.enemies.filter((e) => Math.hypot(e.x - pad.x, e.y - pad.y) <= sp.rng + (tw.level - 1) * 20);
      if (!inRng.length) continue;

      tw.cd = sp.rate / (1 + (tw.level - 1) * 0.24);
      const dmg = sp.dmg * Math.pow(1.65, tw.level - 1);

      if (sp.chain) {
        const hits = inRng.slice(0, sp.chain + Math.floor(tw.level / 2));
        hits.forEach((h) => {
          hitEnemy(h, dmg);
          g.zaps.push({ x1: pad.x, y1: pad.y, x2: h.x, y2: h.y, col: sp.color, exp: now + 0.16 });
        });
      } else {
        const tgt = inRng[0];
        const ang = Math.atan2(tgt.y - pad.y, tgt.x - pad.x);
        g.projectiles.push({
          x: pad.x, y: pad.y, vx: Math.cos(ang) * 520, vy: Math.sin(ang) * 520,
          dmg, color: sp.color, splash: sp.splash || 0, slow: Boolean(sp.slow), burn: Boolean(sp.burn),
        });
      }
    }

    const aliveP = [];
    for (const pr of g.projectiles) {
      pr.x += pr.vx * dt; pr.y += pr.vy * dt;
      if (pr.x < 0 || pr.x > VW || pr.y < 0 || pr.y > VH) continue;
      const hit = g.enemies.find((e) => Math.hypot(e.x - pr.x, e.y - pr.y) <= e.radius + 7);
      if (hit) {
        if (pr.splash) {
          g.enemies.forEach((e) => {
            if (Math.hypot(e.x - pr.x, e.y - pr.y) <= pr.splash) hitEnemy(e, pr.dmg);
          });
          g.zaps.push({ circle: true, x1: pr.x, y1: pr.y, r: pr.splash, col: pr.color, exp: now + 0.22 });
        } else {
          hitEnemy(hit, pr.dmg, pr.burn);
          if (pr.slow) hit.slowUntil = now + 2.2;
          if (pr.burn) { hit.burnUntil = now + 3.0; hit.burnDps = pr.dmg * 0.35; }
        }
      } else {
        aliveP.push(pr);
      }
    }
    g.projectiles = aliveP;
    g.zaps = g.zaps.filter((z) => z.exp > now);

    let killed = false;
    g.enemies = g.enemies.filter((e) => {
      if (e.hp <= 0) { g.money += e.reward; killed = true; return false; }
      return true;
    });
    if (killed) updateHud();

    if (g.wave === g.maxWaves && g.spawnQueue.length === 0 && g.enemies.length === 0 && !g.gameOver && !g.won) {
      g.won = true;
      app.playSfx("win");
      document.getElementById("td-win-box").classList.remove("hidden");
      document.getElementById("td-win-title").textContent = "MEGVÉDTED A HÓVÁRAT!";
      document.getElementById("td-win-reason").textContent = `Mind a ${g.maxWaves} hullámot visszaverted! Maradt élet: ${g.lives}`;
    } else if (g.spawnQueue.length === 0 && g.enemies.length === 0) {
      document.getElementById("td-wave-btn").disabled = false;
    }
  }

  function updateHud() {
    if (!g) return;
    document.getElementById("td-money").textContent = `Arany: ${g.money}`;
    document.getElementById("td-lives").textContent = `Élet: ${g.lives}`;
    document.getElementById("td-wave").textContent = `Hullám: ${g.wave} / ${g.maxWaves}`;
    document.getElementById("td-wave-btn").disabled = g.spawnQueue.length > 0 || g.enemies.length > 0 || g.wave >= g.maxWaves;
  }

  function getLiveCoach() {
    if (!g) return { cls: "", title: "Súgó", text: "" };
    const builtCount = g.pads.filter((p) => p.tower).length;
    if (builtCount === 0) {
      return { cls: "warn", title: "Súgó — Kezdő lépés", text: "Válassz egy tornyot lent a kiválasztott (+) helyre (feladattal), majd indítsd a [Következő hullám] gombot!" };
    }
    if (g.spawnQueue.length === 0 && g.enemies.length === 0 && g.wave < g.maxWaves) {
      return { cls: "good", title: "Súgó — Készen állsz!", text: "Építhetsz még tornyot másik (+) körre, vagy nyomd meg a zöld [Következő hullám] gombot!" };
    }
    return { cls: "", title: `Súgó — ${g.wave}. hullám zajlik`, text: "Kattints meglévő toronyra fejlesztéshez, vagy a [+Arany (Feladat)] gombra extra keretért!" };
  }

  function renderSide() {
    if (!g) return;
    const box = document.getElementById("td-side");
    const coach = getLiveCoach();
    const pad = g.pads[g.selectedPad];
    if (!pad.tower) {
      box.innerHTML = `<div class="live-coach ${coach.cls}" style="margin-bottom:8px;"><strong>${coach.title}</strong><span>${coach.text}</span></div>` +
        `<div style="font-weight:800; color:#fde68a; margin-bottom:6px;">Torony építése (#${g.selectedPad + 1}):</div>`;
      for (const [k, sp] of Object.entries(TOWERS)) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "btn sm full shop-btn-col";
        b.style.marginBottom = "6px";
        b.innerHTML = `<span class="shop-btn-top"><span>${sp.name}</span><span style="color:#fde047;">${sp.cost} Arany</span></span><span class="shop-btn-desc">${sp.desc}</span>`;
        b.onclick = () => buildTower(k);
        box.appendChild(b);
      }
    } else {
      const tw = pad.tower;
      const sp = TOWERS[tw.type];
      const cost = Math.round(sp.cost * Math.pow(1.45, tw.level));
      box.innerHTML = `<div class="live-coach ${coach.cls}" style="margin-bottom:8px;"><strong>${coach.title}</strong><span>${coach.text}</span></div>` +
        `<div style="font-weight:800; color:#fef3c7; margin-bottom:2px;">${sp.name} (Szint ${tw.level}/5)</div>` +
        `<div style="font-size:11.5px; color:#cbd5e1; margin-bottom:8px;">${sp.desc}</div>`;
      if (tw.level < 5) {
        const b1 = document.createElement("button");
        b1.type = "button"; b1.className = "btn primary sm full";
        b1.textContent = `Fejlesztés Lv.${tw.level + 1} (${cost} Arany — Feladat)`;
        b1.onclick = () => upgradeTower();
        box.appendChild(b1);
      } else {
        box.innerHTML += `<div style="font-size:12px; color:#4ade80;">Maximális szint!</div>`;
      }
    }
  }

  function draw() {
    const canvas = document.getElementById("td-canvas");
    const ctx = canvas.getContext("2d");

    WinterGfx.drawWinterFloor(ctx, VW, VH, "#0f2922");

    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 54;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    PATH.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 40;
    ctx.stroke();

    WinterGfx.drawSnowBlock(ctx, 1310, 335, 76, 92, "#38bdf8", "#0369a1", true);
    ctx.fillStyle = "#fde047"; ctx.font = "900 16px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("HÓVÁR", 1348, 382);

    g.pads.forEach((pd, idx) => {
      const sel = idx === g.selectedPad;
      ctx.beginPath(); ctx.arc(pd.x, pd.y, 26, 0, Math.PI * 2);
      ctx.fillStyle = pd.tower ? "rgba(15, 23, 42, 0.75)" : "rgba(251, 191, 36, 0.16)";
      ctx.fill();
      ctx.strokeStyle = sel ? "#fbbf24" : "#475569";
      ctx.lineWidth = sel ? 3.5 : 2;
      ctx.stroke();

      if (pd.tower) {
        const sp = TOWERS[pd.tower.type];
        if (sel) {
          ctx.beginPath(); ctx.arc(pd.x, pd.y, sp.rng + (pd.tower.level - 1) * 20, 0, Math.PI * 2);
          ctx.strokeStyle = "rgba(251, 191, 36, 0.25)"; ctx.lineWidth = 2; ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(pd.x, pd.y, 17, 0, Math.PI * 2);
        ctx.fillStyle = sp.color; ctx.fill();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
        ctx.font = "900 15px system-ui"; ctx.fillStyle = "#0f172a"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(sp.tag, pd.x, pd.y);
        ctx.font = "800 11px system-ui"; ctx.fillStyle = "#fde047";
        ctx.fillText(`Lv.${pd.tower.level}`, pd.x, pd.y + 32);
      } else {
        ctx.font = "800 16px system-ui"; ctx.fillStyle = "#fde047"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("+", pd.x, pd.y);
      }
    });

    g.enemies.forEach((e) => {
      ctx.beginPath(); ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
      ctx.fillStyle = e.col; ctx.fill();
      ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#0f172a"; ctx.font = "900 12px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(e.tag, e.x, e.y);
      ctx.fillStyle = "#0f172a"; ctx.fillRect(e.x - 20, e.y - e.radius - 10, 40, 5);
      ctx.fillStyle = "#ef4444"; ctx.fillRect(e.x - 20, e.y - e.radius - 10, 40 * Math.max(0, e.hp / e.maxHp), 5);
    });

    g.projectiles.forEach((pr) => {
      ctx.beginPath(); ctx.arc(pr.x, pr.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = pr.color; ctx.fill();
    });
    g.zaps.forEach((z) => {
      ctx.strokeStyle = z.col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (z.circle) ctx.arc(z.x1, z.y1, z.r, 0, Math.PI * 2);
      else { ctx.moveTo(z.x1, z.y1); ctx.lineTo(z.x2, z.y2); }
      ctx.stroke();
    });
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
