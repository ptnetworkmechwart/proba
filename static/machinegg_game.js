// The MachinEGG-style Visual Egg Factory Automation & Idle Game (Task-Gated Upgrades)
window.MachineggGame = (() => {
  const VW = 1200;
  const VH = 640;

  const SHOP_ITEMS = [
    { key: "chicken", name: "Új Tyúk", baseCost: 25, max: 20, desc: "Több tojás folyamatosan a tyúkólból" },
    { key: "goldChicken", name: "Arany Tyúk", baseCost: 420, max: 8, desc: "3x értékű aranytojásokat tojik" },
    { key: "feedCap", name: "Nagy Etetővályú", baseCost: 65, max: 5, desc: "Ritkábban fogy ki a kukorica" },
    { key: "squirrel", name: "Mókus Etető Segítő", baseCost: 140, max: 3, desc: "Automatikusan újratölti az etetőt" },
    { key: "conveyor", name: "Futószalag Rendszer", baseCost: 180, max: 5, desc: "Automatikusan begyűjti és viszi a tojásokat" },
    { key: "washer", name: "Tojásmosó Gép", baseCost: 340, max: 3, desc: "+50% tojásérték (tiszta fényes héj)" },
    { key: "stamper", name: "Minőség-Bélyegző", baseCost: 780, max: 3, desc: "Duplázza az áthaladó tojások árát" },
    { key: "coater", name: "Aranyozó Kamra", baseCost: 1950, max: 3, desc: "3x szorzó: aranybevonat minden tojásra" },
    { key: "packer", name: "Dobozoló Robot", baseCost: 4600, max: 3, desc: "2.5x csomagolt díszdoboz bónusz" },
    { key: "truck", name: "Automata Piac Kamion", baseCost: 1200, max: 3, desc: "Önmagától eladja a kész tojásokat" },
  ];

  let g = null;
  let rafId = null;
  let lastMs = 0;
  let app = null;

  function itemCost(it, count) {
    return Math.round(it.baseCost * Math.pow(1.42, count));
  }

  function makeChicken(isGold = false) {
    return {
      x: 52 + Math.random() * 270,
      y: 265 + Math.random() * 265,
      vx: (Math.random() < 0.5 ? -1 : 1) * (24 + Math.random() * 26),
      vy: (Math.random() < 0.5 ? -1 : 1) * (14 + Math.random() * 18),
      isGold,
      timer: 1.5 + Math.random() * 2.5,
      interval: isGold ? 4.4 : 3.2,
      bob: Math.random() * 6.28,
    };
  }

  function start(opts, appHooks) {
    stop();
    app = appHooks;
    const mode = (opts && opts.mode) || "normal";
    const goalMoney = mode === "speedrun" ? 25000 : mode === "normal" ? 50000 : 0;

    g = {
      mode,
      goalMoney,
      money: 20,
      totalEarned: 20,
      eggsCollected: 0,
      eggsSold: 0,
      pendingEggs: 0,
      pendingValue: 0,
      feed: 100,
      maxFeed: 100,
      elapsed: 0,
      paused: false,
      won: false,
      powerOutUntil: 0,
      turboUntil: 0,
      wrongStreak: 0,
      lastTaskId: null,
      levels: {
        chicken: 1,
        goldChicken: 0,
        feedCap: 0,
        squirrel: 0,
        conveyor: 0,
        washer: 0,
        stamper: 0,
        coater: 0,
        packer: 0,
        truck: 0,
      },
      chickens: [makeChicken(false)],
      coopEggs: [],   // { x, y, isGold, val, age }
      beltEggs: [],   // { x, y, isGold, val, washed, stamped, coated, packed }
      popups: [],     // { x, y, text, color, exp }
      squirrelX: 210,
      squirrelDir: 1,
      truckX: 1070,
      truckTimer: 0,
      beltPhase: 0,
      flyChicken: null, // { x, y, vx, vy, flap }
      nextFlyIn: 16 + Math.random() * 14,
      retiredNames: ["Kukori", "Pöttyös"],
    };

    const cv = document.getElementById("egg-canvas");
    if (cv) cv.onclick = onCanvasClick;
    const bonusBtn = document.getElementById("egg-bonus-btn");
    if (bonusBtn) bonusBtn.onclick = solveForBonus;
    document.getElementById("egg-win-box").classList.add("hidden");

    renderSide();
    updateHud();
    lastMs = performance.now();
    loop(lastMs);
  }

  function stop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    const cv = document.getElementById("egg-canvas");
    if (cv) cv.onclick = null;
    g = null;
  }

  function addPopup(x, y, text, color = "#fde047") {
    if (!g) return;
    g.popups.push({ x, y, text, color, exp: g.elapsed + 1.3 });
  }

  function sellPending() {
    if (!g || g.pendingEggs <= 0) return;
    const earned = Math.round(g.pendingValue);
    const cnt = g.pendingEggs;
    g.money += earned;
    g.totalEarned += earned;
    g.eggsSold += cnt;
    g.pendingEggs = 0;
    g.pendingValue = 0;
    app.playSfx("good");
    addPopup(1040, 290, `+${earned.toLocaleString("hu-HU")} Ft (${cnt} db)`, "#4ade80");
    checkGoal();
    updateHud();
    renderSide();
  }

  function checkGoal() {
    if (!g || g.won || g.goalMoney <= 0) return;
    if (g.money >= g.goalMoney) {
      g.won = true;
      app.playSfx("win");
      document.getElementById("egg-win-box").classList.remove("hidden");
      document.getElementById("egg-win-title").textContent =
        g.mode === "speedrun" ? "SPEEDRUN CÉL TELJESÍTVE!" : "NYUGDÍJ CÉL ELÉRVE — TOJÁSMÁGNÁS!";
      document.getElementById("egg-win-reason").textContent =
        `Összegyűjtve: ${g.money.toLocaleString("hu-HU")} Ft · Eladott tojások: ${g.eggsSold} · Idő: ${g.elapsed.toFixed(1)} mp`;
    }
  }

  async function requireTask(title, onPass) {
    if (!g || g.paused) return;
    g.paused = true;
    try {
      const task = await app.drawTask("mixed", g.lastTaskId || null);
      app.openTaskModal(
        task,
        title,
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
            checkGoal();
            updateHud();
            renderSide();
          } else {
            g.wrongStreak += 1;
            app.playSfx("bad");
            const ws = g.wrongStreak;
            if (ws === 1) {
              const loss = Math.round(g.money * 0.10);
              g.money = Math.max(0, g.money - loss);
              g.powerOutUntil = g.elapsed + 3.0;
              app.showToast(`1. hiba: -${loss} Ft és 3 mp áramszünet! (${res.explanation})`, "bad", 4000);
            } else if (ws === 2) {
              const loss = Math.round(g.money * 0.20);
              g.money = Math.max(0, g.money - loss);
              g.feed = 0;
              g.powerOutUntil = g.elapsed + 5.0;
              app.showToast(`2. hiba: -${loss} Ft, üres etető és 5 mp áramszünet! (${res.explanation})`, "bad", 4300);
            } else {
              const loss = Math.round(g.money * 0.30);
              g.money = Math.max(0, g.money - loss);
              g.pendingEggs = Math.floor(g.pendingEggs * 0.5);
              g.pendingValue *= 0.5;
              g.powerOutUntil = g.elapsed + 7.0;
              app.showToast(`${ws}. hiba! -${loss} Ft, felezett raktár és 7 mp áramszünet! (${res.explanation})`, "bad", 4600);
            }
            updateHud();
            renderSide();
          }
        },
        () => {
          app.closeTaskModal(true);
          g.paused = false;
          lastMs = performance.now();
        }
      );
    } catch {
      g.paused = false;
      app.showToast("Hiba a feladat betöltésekor.", "bad");
    }
  }

  function buyItem(key) {
    if (!g) return;
    const it = SHOP_ITEMS.find((x) => x.key === key);
    if (!it) return;
    const cur = g.levels[key] || 0;
    if (cur >= it.max) return;
    const cost = itemCost(it, cur);
    if (g.money < cost) {
      app.showToast(`Nincs elég pénzed! Szükséges: ${cost.toLocaleString("hu-HU")} Ft`, "bad", 2000);
      return;
    }
    requireTask(`Vásárlás: ${it.name} (${cost.toLocaleString("hu-HU")} Ft)`, () => {
      if (g.money < cost) return;
      g.money -= cost;
      g.levels[key] += 1;
      if (key === "chicken") g.chickens.push(makeChicken(false));
      else if (key === "goldChicken") g.chickens.push(makeChicken(true));
      else if (key === "feedCap") {
        g.maxFeed = 100 + g.levels.feedCap * 60;
        g.feed = g.maxFeed;
      }
      app.showToast(`${it.name} megvásárolva!`, "good", 2400);
    });
  }

  function solveForBonus() {
    if (!g) return;
    const bonusCash = Math.max(45, Math.round(60 + g.totalEarned * 0.08));
    requireTask(`Gyári Bónusz -> +${bonusCash.toLocaleString("hu-HU")} Ft + 10 mp 2x Turbó`, () => {
      g.money += bonusCash;
      g.totalEarned += bonusCash;
      g.turboUntil = g.elapsed + 10.0;
      addPopup(360, 180, `BÓNUSZ +${bonusCash} Ft & 2x TURBÓ!`, "#38bdf8");
    });
  }

  function onCanvasClick(ev) {
    if (!g || g.paused || app.isModalOpen()) return;
    const cv = document.getElementById("egg-canvas");
    const rect = cv.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * (VW / rect.width);
    const y = (ev.clientY - rect.top) * (VH / rect.height);

    // 1. Check Flying Chicken bonus click!
    if (g.flyChicken && Math.hypot(x - g.flyChicken.x, y - g.flyChicken.y) < 42) {
      const bonus = Math.max(65, Math.round(70 + g.totalEarned * 0.10));
      g.money += bonus;
      g.totalEarned += bonus;
      g.turboUntil = g.elapsed + 12.0;
      addPopup(g.flyChicken.x, g.flyChicken.y, `REPÜLŐ TYÚK! +${bonus} Ft + 2x SEBESSÉG!`, "#fde047");
      g.flyChicken = null;
      app.playSfx("win");
      checkGoal();
      updateHud();
      renderSide();
      return;
    }

    // 2. Check clicking Feeder Silo/Bowl (left-top coop area x: 40..175, y: 155..255) -> free corn refill
    if (x >= 35 && x <= 185 && y >= 150 && y <= 255) {
      g.feed = Math.min(g.maxFeed, g.feed + 40);
      app.playSfx("good");
      addPopup(110, 165, "Etető feltöltve!", "#fde047");
      updateHud();
      return;
    }

    // 3. Check clicking Market Dock (x: 940..1170, y: 245..495) -> manual sell!
    if (x >= 930 && x <= 1185 && y >= 240 && y <= 500) {
      if (g.pendingEggs > 0) sellPending();
      else addPopup(1050, 260, "Nincs eladó tojás!", "#fca5a5");
      return;
    }

    // 4. Check clicking any egg in the coop yard (radius 28) -> collect to belt or market!
    for (let i = g.coopEggs.length - 1; i >= 0; i--) {
      const e = g.coopEggs[i];
      if (Math.hypot(x - e.x, y - e.y) < 34) {
        g.coopEggs.splice(i, 1);
        g.eggsCollected += 1;
        if (g.levels.conveyor > 0) {
          g.beltEggs.push({
            x: 375, y: 372 + (Math.random() - 0.5) * 14,
            isGold: e.isGold, val: e.val, washed: false, stamped: false, coated: false, packed: false,
          });
        } else {
          g.pendingEggs += 1;
          g.pendingValue += e.val;
        }
        app.playSfx("shoot");
        addPopup(e.x, e.y - 12, "+1 Tojás", "#f8fafc");
        updateHud();
        return;
      }
    }

    // 5. Clicking empty coop area gently urges chickens slightly faster
    if (x >= 40 && x <= 355 && y >= 250 && y <= 560) {
      for (const ch of g.chickens) ch.timer = Math.max(0, ch.timer - 0.35);
      addPopup(x, y - 10, "Kot-kot!", "#e2e8f0");
    }
  }

  function update(dt) {
    if (!g || g.paused || app.isModalOpen()) return;
    g.elapsed += dt;
    const blackout = g.elapsed < g.powerOutUntil;
    const turboMult = g.elapsed < g.turboUntil ? 2.0 : 1.0;

    g.popups = g.popups.filter((p) => p.exp > g.elapsed);

    // 1. Squirrel auto-feeder helper
    if (!blackout && g.levels.squirrel > 0) {
      g.squirrelX += g.squirrelDir * (65 + g.levels.squirrel * 25) * dt;
      if (g.squirrelX < 85) {
        g.squirrelX = 85;
        g.squirrelDir = 1;
        if (g.feed < g.maxFeed * 0.9) {
          g.feed = Math.min(g.maxFeed, g.feed + 28 * g.levels.squirrel);
        }
      } else if (g.squirrelX > 290) {
        g.squirrelX = 290;
        g.squirrelDir = -1;
      }
    }

    // 2. Chickens move, eat feed, and lay pixel eggs
    const hasFeed = g.feed > 0.2;
    if (hasFeed) {
      const feedUse = (0.85 + g.chickens.length * 0.22) / (1 + g.levels.feedCap * 0.35);
      g.feed = Math.max(0, g.feed - feedUse * dt);
    }

    for (const ch of g.chickens) {
      ch.bob += dt * (hasFeed ? 8 : 2);
      ch.x += ch.vx * (hasFeed ? 1 : 0.3) * dt;
      ch.y += ch.vy * (hasFeed ? 1 : 0.3) * dt;
      if (ch.x < 54) { ch.x = 54; ch.vx = Math.abs(ch.vx); }
      if (ch.x > 325) { ch.x = 325; ch.vx = -Math.abs(ch.vx); }
      if (ch.y < 275) { ch.y = 275; ch.vy = Math.abs(ch.vy); }
      if (ch.y > 535) { ch.y = 535; ch.vy = -Math.abs(ch.vy); }

      if (hasFeed && g.coopEggs.length < 28) {
        ch.timer -= dt * turboMult;
        if (ch.timer <= 0) {
          ch.timer = ch.interval;
          const baseVal = ch.isGold ? 24 : 8;
          if (g.levels.conveyor > 0 && !blackout) {
            // Conveyor auto-scoops laid egg straight onto the factory belt!
            g.eggsCollected += 1;
            g.beltEggs.push({
              x: 370, y: 372 + (Math.random() - 0.5) * 14,
              isGold: ch.isGold, val: baseVal, washed: false, stamped: false, coated: false, packed: false,
            });
          } else {
            g.coopEggs.push({ x: ch.x, y: ch.y + 10, isGold: ch.isGold, val: baseVal, age: 0 });
          }
        }
      }
    }

    // 3. Conveyor belt & Processing Machines along the belt!
    if (!blackout && g.levels.conveyor > 0) {
      const beltSpeed = (78 + g.levels.conveyor * 34) * turboMult;
      g.beltPhase = (g.beltPhase + beltSpeed * dt) % 32;

      const remaining = [];
      for (const egg of g.beltEggs) {
        egg.x += beltSpeed * dt;
        // Machine 1: Washer at x = 490
        if (g.levels.washer > 0 && !egg.washed && egg.x >= 490) {
          egg.washed = true;
          egg.val *= 1.5 + (g.levels.washer - 1) * 0.25;
        }
        // Machine 2: Stamper at x = 620
        if (g.levels.stamper > 0 && !egg.stamped && egg.x >= 620) {
          egg.stamped = true;
          egg.val *= 2.0 + (g.levels.stamper - 1) * 0.45;
        }
        // Machine 3: Golden Coater at x = 750
        if (g.levels.coater > 0 && !egg.coated && egg.x >= 750) {
          egg.coated = true;
          egg.isGold = true;
          egg.val *= 3.0 + (g.levels.coater - 1) * 0.6;
        }
        // Machine 4: Box Packer at x = 875
        if (g.levels.packer > 0 && !egg.packed && egg.x >= 875) {
          egg.packed = true;
          egg.val *= 2.5 + (g.levels.packer - 1) * 0.5;
        }

        if (egg.x >= 965) {
          g.pendingEggs += 1;
          g.pendingValue += egg.val;
        } else {
          remaining.push(egg);
        }
      }
      g.beltEggs = remaining;
    }

    // 4. Auto-Sell Market Truck
    if (!blackout && g.levels.truck > 0 && g.pendingEggs > 0) {
      g.truckTimer += dt * (1 + (g.levels.truck - 1) * 0.55);
      if (g.truckTimer >= 3.2) {
        g.truckTimer = 0;
        sellPending();
      }
    }

    // 5. Random Flying Chicken Bonus Event!
    if (g.flyChicken) {
      g.flyChicken.x += g.flyChicken.vx * dt;
      g.flyChicken.flap += dt * 15;
      g.flyChicken.y += Math.sin(g.flyChicken.flap * 0.5) * 35 * dt;
      if (g.flyChicken.x > VW + 60 || g.flyChicken.x < -60) g.flyChicken = null;
    } else {
      g.nextFlyIn -= dt;
      if (g.nextFlyIn <= 0) {
        g.nextFlyIn = 22 + Math.random() * 14;
        const fromLeft = Math.random() < 0.5;
        g.flyChicken = {
          x: fromLeft ? -30 : VW + 30,
          y: 80 + Math.random() * 65,
          vx: (fromLeft ? 1 : -1) * (155 + Math.random() * 55),
          flap: 0,
        };
      }
    }

    updateHud();
  }

  function getLiveCoach() {
    if (!g) return { cls: "", title: "Súgó", text: "" };
    if (g.feed < 15) {
      return { cls: "warn", title: "Súgó — Üresedik az Etető!", text: "Kattints a kék Kukorica Etetőre vagy az [Etető feltöltése] gombra, különben a tyúkok megállnak!" };
    }
    if (g.pendingEggs >= 6) {
      return { cls: "good", title: `Súgó — Eladásra vár ${g.pendingEggs} tojás!`, text: "Kattints a jobb oldali Piac pultra vagy az [Eladás] gombra a pénzért!" };
    }
    if (g.levels.chicken === 0 && g.money >= 50) {
      return { cls: "good", title: "Súgó — Vásárolhatsz Tyúkot!", text: "Nyiss egy Plusz Tyúkot jobbra (feladattal), így gyorsabban jönnek a tojások!" };
    }
    return { cls: "", title: "Súgó — Mit csinálj?", text: "Töltsd az Etetőt, szedd a tojásokat vagy automatizáld Futószalaggal, Mókus Segítővel, Mosóval és Piac Kamionnal!" };
  }

  function updateCoachDom() {
    const el = document.getElementById("egg-coach");
    if (!el || !g) return;
    const c = getLiveCoach();
    el.className = `live-coach ${c.cls}`;
    el.innerHTML = `<strong>${c.title}</strong><span>${c.text}</span>`;
  }

  function updateHud() {
    if (!g) return;
    document.getElementById("egg-money").textContent = `Pénz: ${g.money.toLocaleString("hu-HU")} Ft`;
    document.getElementById("egg-goal").textContent =
      g.goalMoney > 0
        ? `Cél: ${g.money.toLocaleString("hu-HU")} / ${g.goalMoney.toLocaleString("hu-HU")} Ft`
        : `Végtelen · Eladva: ${g.eggsSold} db`;
    document.getElementById("egg-feed").textContent = `Kukorica: ${Math.round(g.feed)} / ${g.maxFeed}`;
    document.getElementById("egg-stock").textContent =
      `Raktár: ${g.pendingEggs} db (${Math.round(g.pendingValue).toLocaleString("hu-HU")} Ft)`;
    updateCoachDom();
  }

  function renderSide() {
    const el = document.getElementById("egg-side");
    if (!el || !g) return;
    const c = getLiveCoach();

    let html = `<div id="egg-coach" class="live-coach ${c.cls}"><strong>${c.title}</strong><span>${c.text}</span></div>`;
    html += `<div class="ty-sec"><h4>Kézi Műveletek</h4>`;
    html += `<div style="display:flex; gap:6px; margin-bottom:6px;">`;
    html += `<button type="button" class="btn warn sm" id="egg-manual-feed" style="flex:1;">Etető feltöltése</button>`;
    html += `<button type="button" class="btn good sm" id="egg-manual-sell" style="flex:1;">Eladás (${g.pendingEggs} db)</button>`;
    html += `</div>`;
    html += `<button type="button" class="btn primary full sm" id="egg-side-bonus">Feladat -> Gyors Pénz + Turbó</button>`;
    html += `</div>`;

    html += `<div class="ty-sec"><h4>Gépek és Fejlesztések</h4>`;
    for (const it of SHOP_ITEMS) {
      const lv = g.levels[it.key] || 0;
      const maxed = lv >= it.max;
      const cost = itemCost(it, lv);
      html += `<div class="ty-item"><div><b>${it.name}</b> <span class="badge">${lv}/${it.max}</span><br><small>${it.desc}</small></div>`;
      if (maxed) html += `<span class="badge">MAX</span></div>`;
      else html += `<button type="button" class="btn sm ${g.money >= cost ? "good" : ""}" data-buy="${it.key}">${cost.toLocaleString("hu-HU")} Ft</button></div>`;
    }
    html += `</div>`;

    el.innerHTML = html;
    document.getElementById("egg-manual-feed").onclick = () => {
      if (!g) return;
      g.feed = Math.min(g.maxFeed, g.feed + 40);
      app.playSfx("good");
      addPopup(110, 165, "Etető feltöltve!", "#fde047");
      updateHud();
    };
    document.getElementById("egg-manual-sell").onclick = sellPending;
    document.getElementById("egg-side-bonus").onclick = solveForBonus;
    el.querySelectorAll("[data-buy]").forEach((btn) => {
      btn.onclick = () => buyItem(btn.dataset.buy);
    });
  }

  // ---------- RETRO PIXEL-ART 2D FACTORY RENDERER ----------
  function drawPixelChicken(ctx, x, y, facing, isGold, bob, flapping = false) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y + Math.sin(bob) * 2.5));
    if (facing < 0) ctx.scale(-1, 1);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.fillRect(-12, 12, 24, 5);
    // Legs
    ctx.fillStyle = "#f97316";
    ctx.fillRect(-6, 8, 3, 6);
    ctx.fillRect(3, 8, 3, 6);
    // Body (chunky pixel squares)
    ctx.fillStyle = isGold ? "#facc15" : "#f8fafc";
    ctx.fillRect(-13, -6, 24, 15);
    ctx.fillStyle = isGold ? "#ca8a04" : "#cbd5e1";
    ctx.fillRect(-13, 4, 24, 5);
    // Tail feathers
    ctx.fillStyle = isGold ? "#fde047" : "#e2e8f0";
    ctx.fillRect(-17, -9, 6, 8);
    // Head & Comb
    ctx.fillStyle = isGold ? "#fde047" : "#ffffff";
    ctx.fillRect(4, -15, 11, 12);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(6, -19, 7, 4); // red comb
    ctx.fillRect(11, -6, 4, 4); // wattle
    // Beak & Eye
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(15, -11, 5, 4);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(11, -13, 3, 3);
    // Wing
    const wy = flapping ? Math.sin(bob * 2.5) * 6 : 0;
    ctx.fillStyle = isGold ? "#eab308" : "#cbd5e1";
    ctx.fillRect(-6, -3 + wy, 12, 8);
    ctx.restore();
  }

  function drawPixelEgg(ctx, x, y, egg) {
    const px = Math.round(x), py = Math.round(y);
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.fillRect(px - 6, py + 7, 12, 3);

    if (egg.packed) {
      ctx.fillStyle = "#d97706";
      ctx.fillRect(px - 10, py - 8, 20, 16);
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 2;
      ctx.strokeRect(px - 10, py - 8, 20, 16);
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(px - 10, py - 2, 20, 4);
      return;
    }

    ctx.fillStyle = egg.isGold ? "#facc15" : (egg.washed ? "#ffffff" : "#f1e8d6");
    ctx.fillRect(px - 6, py - 8, 12, 16);
    ctx.fillRect(px - 8, py - 5, 16, 10);
    ctx.fillStyle = egg.isGold ? "#fef08a" : "#ffffff";
    ctx.fillRect(px - 4, py - 6, 3, 4);
    if (egg.stamped) {
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(px - 2, py - 1, 6, 4);
    }
  }

  function render() {
    const cv = document.getElementById("egg-canvas");
    if (!cv || !g) return;
    const ctx = cv.getContext("2d");
    const blackout = g.elapsed < g.powerOutUntil;

    // 1. Cozy Sky + Pixel Grass + Factory Floor
    const sky = ctx.createLinearGradient(0, 0, 0, 215);
    sky.addColorStop(0, "#1e3a5f");
    sky.addColorStop(1, "#38bdf8");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VW, 215);

    ctx.fillStyle = "#15803d";
    ctx.fillRect(0, 215, 370, VH - 215);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(370, 215, VW - 370, VH - 215);

    // Coop wooden fence
    ctx.fillStyle = "#78350f";
    ctx.fillRect(28, 210, 336, 12);
    ctx.fillRect(28, 560, 336, 12);
    ctx.fillRect(28, 210, 12, 362);
    for (let x = 40; x < 360; x += 48) ctx.fillRect(x, 204, 10, 18);

    // Coop Barn Sign + Feeder Silo (clickable!)
    ctx.fillStyle = "#991b1b";
    ctx.fillRect(38, 132, 138, 86);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "900 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("ETETŐ (Kattints!)", 107, 155);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(52, 168, 110, 18);
    ctx.fillStyle = g.feed > 25 ? "#facc15" : "#ef4444";
    ctx.fillRect(54, 170, Math.max(0, (g.feed / g.maxFeed) * 106), 14);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "800 11px system-ui, sans-serif";
    ctx.fillText(`Kukorica: ${Math.round(g.feed)}/${g.maxFeed}`, 107, 205);

    // Virtual Sanctuary (Cozy MachinEGG memorial touch)
    ctx.fillStyle = "#334155";
    ctx.fillRect(200, 150, 150, 52);
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.strokeRect(200, 150, 150, 52);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "700 11px system-ui, sans-serif";
    ctx.fillText("Emlék-Kert: " + g.retiredNames.join(", "), 275, 173);
    ctx.fillStyle = "#4ade80";
    ctx.fillText("Tyúkok: " + g.chickens.length + " db", 275, 191);

    // 2. Conveyor Belt (Active or Planned Outline)
    ctx.fillStyle = g.levels.conveyor > 0 ? "#334155" : "rgba(51,65,85,0.45)";
    ctx.fillRect(355, 342, 620, 62);
    ctx.strokeStyle = g.levels.conveyor > 0 ? "#64748b" : "#475569";
    ctx.lineWidth = 3;
    ctx.strokeRect(355, 342, 620, 62);

    if (g.levels.conveyor > 0) {
      ctx.fillStyle = "#475569";
      for (let x = 355 + Math.round(g.beltPhase); x < 965; x += 32) {
        ctx.fillRect(x, 346, 8, 54);
      }
    } else {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Vedd meg a Futószalagot az automatizáláshoz! (Addig kattints a tojásokra!)", 665, 378);
    }

    // 3. Visual Factory Processing Machines mounted over the Belt
    const machines = [
      { key: "washer",  x: 455, label: "MOSÓ", col: "#0284c7" },
      { key: "stamper", x: 585, label: "BÉLYEGZŐ", col: "#dc2626" },
      { key: "coater",  x: 715, label: "ARANYOZÓ", col: "#ca8a04" },
      { key: "packer",  x: 840, label: "DOBOZOLÓ", col: "#7c3aed" },
    ];
    for (const m of machines) {
      const lv = g.levels[m.key];
      ctx.fillStyle = lv > 0 ? m.col : "rgba(30,41,59,0.5)";
      ctx.fillRect(m.x, 265, 76, 77);
      ctx.strokeStyle = lv > 0 ? "#f8fafc" : "#475569";
      ctx.lineWidth = 2;
      ctx.strokeRect(m.x, 265, 76, 77);
      ctx.fillStyle = lv > 0 ? "#ffffff" : "#64748b";
      ctx.font = "900 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(m.label, m.x + 38, 294);
      ctx.fillText(lv > 0 ? `Lv.${lv}` : "ZÁRVA", m.x + 38, 314);
    }

    // 4. Market Dock & Delivery Truck on Right
    ctx.fillStyle = "#065f46";
    ctx.fillRect(975, 250, 200, 235);
    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = 3;
    ctx.strokeRect(975, 250, 200, 235);
    ctx.fillStyle = "#fef08a";
    ctx.font = "900 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PIAC & ELADÁS", 1075, 282);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 14px system-ui, sans-serif";
    ctx.fillText(`Kész: ${g.pendingEggs} db`, 1075, 314);
    ctx.fillStyle = "#4ade80";
    ctx.fillText(`${Math.round(g.pendingValue).toLocaleString("hu-HU")} Ft`, 1075, 338);

    ctx.fillStyle = g.pendingEggs > 0 ? "#16a34a" : "#334155";
    ctx.fillRect(1000, 358, 150, 36);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 13px system-ui, sans-serif";
    ctx.fillText("Kattints az Eladáshoz", 1075, 381);

    if (g.levels.truck > 0) {
      // Pixel Truck
      ctx.fillStyle = "#eab308";
      ctx.fillRect(1005, 412, 95, 42);
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(1100, 422, 42, 32);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(1020, 452, 18, 12);
      ctx.fillRect(1110, 452, 18, 12);
    }

    // 5. Chickens, Coop Eggs, Belt Eggs, Squirrel Helper
    for (const e of g.coopEggs) drawPixelEgg(ctx, e.x, e.y, e);
    for (const ch of g.chickens) drawPixelChicken(ctx, ch.x, ch.y, ch.vx, ch.isGold, ch.bob, false);
    for (const e of g.beltEggs) drawPixelEgg(ctx, e.x, e.y, e);

    if (g.levels.squirrel > 0) {
      const sx = Math.round(g.squirrelX), sy = 235;
      ctx.fillStyle = "#b45309";
      ctx.fillRect(sx - 10, sy - 6, 18, 12);
      ctx.fillRect(sx - 16, sy - 14, 8, 14); // bushy tail
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(sx + 6, sy - 10, 9, 9);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "800 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("MÓKUS", sx, sy - 18);
    }

    // 6. Flying Chicken Bonus Event!
    if (g.flyChicken) {
      const fc = g.flyChicken;
      drawPixelChicken(ctx, fc.x, fc.y, fc.vx, true, fc.flap, true);
      ctx.fillStyle = "#fde047";
      ctx.font = "900 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("KATTINTS RÁM!", fc.x, fc.y - 26);
    }

    // 7. Blackout / Turbo banners & floating popups
    if (blackout) {
      ctx.fillStyle = "rgba(153,27,27,0.85)";
      ctx.fillRect(360, 16, 480, 36);
      ctx.fillStyle = "#fef08a";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`ÁRAMSZÜNET! Gépek állnak (${Math.ceil(g.powerOutUntil - g.elapsed)} mp)`, 600, 39);
    } else if (g.elapsed < g.turboUntil) {
      ctx.fillStyle = "rgba(2,132,199,0.88)";
      ctx.fillRect(400, 16, 400, 32);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`2x TURBÓ AKTÍV (${Math.ceil(g.turboUntil - g.elapsed)} mp)`, 600, 37);
    }

    for (const p of g.popups) {
      ctx.fillStyle = p.color;
      ctx.font = "900 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(p.text, p.x, p.y - (1.3 - (p.exp - g.elapsed)) * 22);
    }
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
