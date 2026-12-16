// 3D Formula-1 World Championship (10 Real F1 Silhouettes, Separate Pitlane, Separate Fuel/Tire/Damage Alerts, Between-Race Garage)
window.F1Game = (() => {
  const VW = 1200;
  const VH = 640;
  const FOV = 700;
  const NEAR = 10;
  const STORAGE_KEY = "f1_career_championship_v3";

  // 10 Real F1 Circuit Silhouettes matching the Grand Prix track maps (pts[0]->pts[1] is the Start/Finish straight)
  const CALENDAR = [
    {
      name: "1. Ausztrál Nagydíj (Melbourne)",
      skyTop: "#0c4a6e", skyBot: "#38bdf8", gndTop: "#15803d", gndBot: "#14532d",
      kerbA: "#dc2626", kerbB: "#f8fafc", wall: "#cbd5e1", night: false, pace: 0.78,
      pts: [[-0.70,-0.62],[0.10,-0.82],[0.38,-0.78],[0.52,-0.55],[0.30,-0.32],[0.62,-0.12],[0.45,0.08],[0.82,0.28],[0.92,0.62],[0.70,0.85],[0.42,0.72],[0.25,0.88],[0.05,0.48],[-0.22,0.32],[-0.38,0.68],[-0.68,0.74],[-0.88,0.44],[-0.68,0.12],[-0.92,-0.15],[-0.84,-0.48]],
    },
    {
      name: "2. Bahreini Éjszakai Futam (Sakhir)",
      skyTop: "#090d16", skyBot: "#312e81", gndTop: "#78350f", gndBot: "#451a03",
      kerbA: "#dc2626", kerbB: "#fde047", wall: "#e2e8f0", night: true, pace: 0.82,
      pts: [[-0.70,-0.80],[0.48,-0.80],[0.86,-0.65],[0.78,-0.38],[0.45,-0.25],[0.22,-0.46],[-0.05,-0.28],[0.12,0.02],[0.52,0.12],[0.80,0.32],[0.68,0.64],[0.32,0.42],[0.15,0.70],[-0.18,0.52],[-0.40,0.86],[-0.75,0.82],[-0.88,0.46],[-0.62,0.22],[-0.86,-0.10],[-0.82,-0.48]],
    },
    {
      name: "3. Monacói Nagydíj (Monte Carlo)",
      skyTop: "#0369a1", skyBot: "#7dd3fc", gndTop: "#166534", gndBot: "#0f172a",
      kerbA: "#ef4444", kerbB: "#ffffff", wall: "#94a3b8", night: false, pace: 0.85,
      pts: [[-0.64,0.80],[-0.76,0.22],[-0.55,-0.02],[-0.28,-0.18],[-0.02,-0.42],[0.32,-0.35],[0.68,-0.78],[0.92,-0.62],[0.85,-0.36],[0.58,-0.28],[0.80,-0.02],[0.62,0.24],[0.30,0.12],[0.08,0.32],[-0.14,0.06],[-0.38,0.28],[-0.18,0.58],[-0.36,0.88]],
    },
    {
      name: "4. Brit Nagydíj (Silverstone)",
      skyTop: "#1e293b", skyBot: "#64748b", gndTop: "#166534", gndBot: "#052e16",
      kerbA: "#dc2626", kerbB: "#f8fafc", wall: "#e2e8f0", night: false, pace: 0.89,
      pts: [[-0.68,0.22],[-0.18,-0.24],[-0.28,-0.58],[-0.62,-0.74],[-0.32,-0.92],[0.08,-0.74],[0.36,-0.86],[0.58,-0.56],[0.34,-0.34],[0.66,-0.12],[0.48,0.12],[0.84,0.24],[0.80,0.66],[0.46,0.86],[0.18,0.64],[-0.08,0.86],[-0.42,0.72],[-0.78,0.58]],
    },
    {
      name: "5. Belga Nagydíj (Spa-Francorchamps)",
      skyTop: "#0f172a", skyBot: "#475569", gndTop: "#14532d", gndBot: "#064e3b",
      kerbA: "#eab308", kerbB: "#dc2626", wall: "#cbd5e1", night: false, pace: 0.93,
      pts: [[-0.50,-0.86],[0.12,-0.42],[0.26,0.02],[0.52,0.18],[0.40,0.44],[0.82,0.68],[0.62,0.92],[0.24,0.76],[-0.02,0.86],[0.12,0.48],[-0.14,0.14],[-0.42,0.34],[-0.62,0.66],[-0.86,0.40],[-0.58,0.08],[-0.80,-0.22],[-0.42,-0.38],[-0.68,-0.68]],
    },
    {
      name: "6. Magyar Nagydíj (Hungaroring)",
      skyTop: "#0284c7", skyBot: "#bae6fd", gndTop: "#15803d", gndBot: "#14532d",
      kerbA: "#dc2626", kerbB: "#22c55e", wall: "#f8fafc", night: false, pace: 0.97,
      pts: [[-0.22,-0.84],[0.42,-0.36],[0.78,-0.10],[0.60,0.16],[0.88,0.42],[0.64,0.62],[0.86,0.84],[0.34,0.90],[0.08,0.64],[-0.18,0.46],[-0.44,0.82],[-0.84,0.64],[-0.62,0.34],[-0.88,0.10],[-0.46,-0.06],[-0.78,-0.34],[-0.40,-0.48],[-0.32,-0.72]],
    },
    {
      name: "7. Olasz Nagydíj (Monza)",
      skyTop: "#0369a1", skyBot: "#7dd3fc", gndTop: "#15803d", gndBot: "#064e3b",
      kerbA: "#16a34a", kerbB: "#f8fafc", wall: "#cbd5e1", night: false, pace: 1.01,
      pts: [[-0.58,0.84],[-0.42,-0.28],[-0.18,-0.38],[-0.06,-0.64],[0.28,-0.72],[0.66,-0.86],[0.90,-0.62],[0.64,-0.38],[0.38,-0.46],[0.20,-0.18],[0.42,0.10],[0.10,0.32],[-0.18,0.14],[-0.26,0.46],[-0.08,0.72],[-0.34,0.90]],
    },
    {
      name: "8. Japán Nagydíj (Suzuka)",
      skyTop: "#1e1b4b", skyBot: "#f472b6", gndTop: "#166534", gndBot: "#052e16",
      kerbA: "#dc2626", kerbB: "#f8fafc", wall: "#e2e8f0", night: false, pace: 1.05,
      pts: [[-0.72,-0.60],[0.02,-0.80],[0.28,-0.60],[0.08,-0.42],[0.36,-0.24],[0.04,-0.10],[0.38,0.10],[0.88,0.44],[0.78,0.80],[0.44,0.68],[0.28,0.38],[-0.02,0.14],[-0.26,0.38],[-0.56,0.20],[-0.88,0.32],[-0.92,-0.08],[-0.62,-0.22],[-0.88,-0.42]],
    },
    {
      name: "9. Szingapúri Éjszakai Futam",
      skyTop: "#020617", skyBot: "#1e3a8a", gndTop: "#1e293b", gndBot: "#0f172a",
      kerbA: "#38bdf8", kerbB: "#f8fafc", wall: "#60a5fa", night: true, pace: 1.09,
      pts: [[-0.80,0.68],[-0.56,-0.32],[-0.30,-0.16],[-0.10,-0.44],[0.18,-0.32],[0.44,-0.62],[0.78,-0.46],[0.64,-0.14],[0.90,0.14],[0.84,0.58],[0.52,0.74],[0.28,0.46],[0.14,0.16],[-0.14,0.36],[-0.36,0.14],[-0.28,0.56],[-0.54,0.82]],
    },
    {
      name: "10. Abu Dhabi Téli Finálé (Yas Marina)",
      skyTop: "#04111f", skyBot: "#0f3d5c", gndTop: "#0b2942", gndBot: "#020617",
      kerbA: "#38bdf8", kerbB: "#fde047", wall: "#cbd5e1", night: true, pace: 1.13,
      pts: [[-0.22,-0.88],[0.42,-0.02],[0.78,0.22],[0.54,0.42],[0.86,0.62],[0.56,0.86],[0.22,0.60],[-0.02,0.82],[-0.38,0.84],[-0.78,0.68],[-0.56,0.38],[-0.82,0.14],[-0.42,0.08],[-0.12,0.28],[0.08,-0.04],[-0.28,-0.20],[-0.52,-0.48],[-0.38,-0.74]],
    },
  ];

  const UPGRADES = [
    { key: "engine", name: "Motor (Végsebesség)", baseCost: 220, max: 7, desc: "+Végsebesség és gyorsulás" },
    { key: "aero", name: "Aerodinamika (DRS)", baseCost: 200, max: 7, desc: "+Kanyarsebesség és DRS erő" },
    { key: "tires", name: "Gumi és Fékrendszer", baseCost: 180, max: 7, desc: "Lassabb kopás, erősebb fék" },
    { key: "fuel", name: "Üzemanyag Rendszer", baseCost: 170, max: 7, desc: "Kisebb fogyasztás" },
    { key: "pitcrew", name: "Boxcsapat Szerviz", baseCost: 190, max: 7, desc: "+Díjpénz bónusz futam után" },
  ];

  const AI_CARS = [
    { name: "Verstappen-AI", body: "#1d4ed8", wing: "#facc15", mult: 1.03 },
    { name: "Leclerc-AI", body: "#dc2626", wing: "#f8fafc", mult: 1.00 },
    { name: "Norris-AI", body: "#ea580c", wing: "#0f172a", mult: 0.97 },
    { name: "Hamilton-AI", body: "#0d9488", wing: "#e2e8f0", mult: 0.94 },
    { name: "Alonso-AI", body: "#15803d", wing: "#fde047", mult: 0.91 },
  ];

  const TIRE_COLORS = { Lágy: "#ef4444", Közepes: "#facc15", Kemény: "#f8fafc" };

  let g = null;
  let rafId = null;
  let lastMs = 0;
  let keys = new Set();
  let app = null;

  // Catmull-Rom closed spline sampler + Start/Finish Pit straight enforcement
  function catmullRom(p0, p1, p2, p3, t) {
    const t2 = t * t, t3 = t2 * t;
    return [
      0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
      0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
    ];
  }

  function buildTrack(circuit) {
    const ctrl = circuit.pts;
    const M = ctrl.length;
    const samplesPerEdge = 28;
    const scaleX = 4500;
    const scaleZ = 3500;
    const raw = [];
    for (let i = 0; i < M; i++) {
      const p0 = ctrl[(i - 1 + M) % M];
      const p1 = ctrl[i];
      const p2 = ctrl[(i + 1) % M];
      const p3 = ctrl[(i + 2) % M];
      for (let s = 0; s < samplesPerEdge; s++) {
        const pt = catmullRom(p0, p1, p2, p3, s / samplesPerEdge);
        raw.push({ x: pt[0] * scaleX, z: pt[1] * scaleZ });
      }
    }

    const N = raw.length;
    const pitSpan = Math.max(18, Math.round(N * 0.052));
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    const pts = [];
    for (let i = 0; i < N; i++) {
      const p0 = raw[(i - 2 + N) % N];
      const p1 = raw[i];
      const p2 = raw[(i + 2) % N];
      const dx = p2.x - p0.x;
      const dz = p2.z - p0.z;
      const len = Math.hypot(dx, dz) || 1;
      const dirX = dx / len;
      const dirZ = dz / len;
      const rightX = -dirZ;
      const rightZ = dirX;
      if (p1.x < minX) minX = p1.x;
      if (p1.x > maxX) maxX = p1.x;
      if (p1.z < minZ) minZ = p1.z;
      if (p1.z > maxZ) maxZ = p1.z;
      const hasPit = i <= pitSpan || i >= N - pitSpan;
      const isPitEntry = i >= N - pitSpan - 6 && i <= N - pitSpan + 2;
      const isPitExit = i >= pitSpan - 2 && i <= pitSpan + 6;
      const hasWall = i <= pitSpan - 4 || i >= N - (pitSpan - 4);
      pts.push({ i, x: p1.x, z: p1.z, dirX, dirZ, rightX, rightZ, hasPit, isPitEntry, isPitExit, hasWall });
    }
    pts.pitSpan = pitSpan;
    pts.bounds = { minX, maxX, minZ, maxZ };
    return pts;
  }

  function pointToSegDist2(ax, az, bx, bz, px, pz) {
    const abx = bx - ax, abz = bz - az;
    const abLen2 = abx * abx + abz * abz;
    if (abLen2 <= 1e-6) return (px - ax) * (px - ax) + (pz - az) * (pz - az);
    const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / abLen2));
    const cx = ax + abx * t, cz = az + abz * t;
    return (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
  }

  function isSafeOffTrack(track, px, pz, minTrackDist, minPitDist) {
    const N = track.length;
    const minT2 = minTrackDist * minTrackDist;
    const minP2 = minPitDist * minPitDist;
    for (let j = 0; j < N; j++) {
      const a = track[j];
      const b = track[(j + 1) % N];
      if (pointToSegDist2(a.x, a.z, b.x, b.z, px, pz) < minT2) return false;
      if (a.hasPit) {
        const pdx = px - (a.x + a.rightX * 120);
        const pdz = pz - (a.z + a.rightZ * 120);
        if (pdx * pdx + pdz * pdz < minP2) return false;
      }
    }
    return true;
  }

  function defaultSeasonPoints(playerSeed = 0) {
    const sp = { "Te (F1)": playerSeed || 0 };
    AI_CARS.forEach((ai) => { sp[ai.name] = 0; });
    return sp;
  }

  function computeSeasonTable(sp) {
    const rows = [{ name: "Te (F1)", isMe: true, pts: (sp && sp["Te (F1)"]) || 0, col: "#38bdf8" }];
    AI_CARS.forEach((ai) => {
      rows.push({ name: ai.name, isMe: false, pts: (sp && sp[ai.name]) || 0, col: ai.body });
    });
    rows.sort((a, b) => (b.pts - a.pts) || (a.isMe ? -1 : b.isMe ? 1 : 0));
    return rows;
  }

  function loadCareer() {
    const def = {
      roundIdx: 0,
      points: 0,
      credits: 450,
      races: 0,
      wins: 0,
      wrongStreak: 0,
      completedRounds: [],
      seasonPoints: defaultSeasonPoints(0),
      levels: { engine: 1, aero: 1, tires: 1, fuel: 1, pitcrew: 1 },
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      const p = JSON.parse(raw);
      const pts = p.points || 0;
      return {
        roundIdx: Number.isInteger(p.roundIdx) ? (p.roundIdx % CALENDAR.length) : 0,
        points: pts,
        credits: Number.isFinite(p.credits) ? p.credits : 450,
        races: p.races || 0,
        wins: p.wins || 0,
        wrongStreak: p.wrongStreak || 0,
        completedRounds: Array.isArray(p.completedRounds) ? p.completedRounds : [],
        seasonPoints: { ...defaultSeasonPoints(pts), ...(p.seasonPoints || {}) },
        levels: { ...def.levels, ...(p.levels || {}) },
      };
    } catch {
      return def;
    }
  }

  function saveCareer(c) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(c)); } catch {}
  }

  function nearestSeg(track, x, z, hint = -1) {
    const N = track.length;
    let bestI = 0, bestD = Infinity;
    if (hint >= 0) {
      // Narrow local window prevents crossover jumps
      for (let off = -24; off <= 24; off++) {
        const idx = (hint + off + N) % N;
        const p = track[idx];
        const d = (x - p.x) * (x - p.x) + (z - p.z) * (z - p.z);
        if (d < bestD) { bestD = d; bestI = idx; }
      }
      if (bestD < 360 * 360) return bestI;
    }
    for (let i = 0; i < N; i++) {
      const p = track[i];
      const d = (x - p.x) * (x - p.x) + (z - p.z) * (z - p.z);
      if (d < bestD) { bestD = d; bestI = i; }
    }
    return bestI;
  }

  function makeCar(track, name, startSeg, latOff, bodyCol, wingCol, isAi, pace) {
    const N = track.length;
    const seg = track[(startSeg + N) % N];
    return {
      name, isAi, pace,
      x: seg.x + seg.rightX * latOff,
      z: seg.z + seg.rightZ * latOff,
      yaw: Math.atan2(seg.dirX, seg.dirZ),
      speed: 0,
      segIdx: (startSeg + N) % N,
      lap: 1,
      sectors: 0,
      finished: false,
      finishTime: 0,
      pitStops: 0,
      inPitLane: false,
      fuel: 100,
      tireWear: 100,
      tireType: "Közepes",
      health: 100,
      drs: 100,
      drsActive: false,
      braking: false,
      bodyCol, wingCol,
      aiTargetLat: latOff,
      aiDidPit: false,
      aiPitPhase: "none",
      aiPitTimer: 0,
      aiPitLap: 2,
    };
  }

  function start(opts, appHooks) {
    stop();
    app = appHooks;
    keys.clear();
    const career = loadCareer();
    if (opts && opts.roundIdx !== undefined && opts.roundIdx !== null) {
      career.roundIdx = Number(opts.roundIdx) % CALENDAR.length;
      saveCareer(career);
    }
    const totalLaps = Math.max(2, Math.min(15, Number((opts && opts.laps) || 5)));
    const circuit = CALENDAR[career.roundIdx];
    const track = buildTrack(circuit);
    const N = track.length;

    const cars = [];
    AI_CARS.forEach((ai, idx) => {
      const seg = N - 5 - idx * 3;
      const lat = idx % 2 === 0 ? -24 : 24;
      const aiCar = makeCar(track, ai.name, seg, lat, ai.body, ai.wing, true, circuit.pace * ai.mult);
      aiCar.aiPitLap = totalLaps <= 2 ? 2 : Math.max(2, Math.min(totalLaps, Math.floor(totalLaps * 0.5) + (idx % 2)));
      cars.push(aiCar);
    });
    const player = makeCar(track, "Te (F1)", N - 22, -22, "#0284c7", "#38bdf8", false, 1.0);
    cars.push(player);

    const props = [];
    const pitSpan = track.pitSpan || 20;
    for (let i = 0; i < N; i += 7) {
      const pt = track[i];
      if (i <= pitSpan || i >= N - pitSpan) {
        const sx = pt.x - pt.rightX * 165;
        const sz = pt.z - pt.rightZ * 165;
        if (isSafeOffTrack(track, sx, sz, 140, 65)) {
          props.push({
            kind: "stand",
            x: sx,
            z: sz,
            yaw: Math.atan2(pt.dirX, pt.dirZ),
          });
        }
      } else {
        const side = i % 14 === 0 ? 1 : -1;
        for (const dist of [165, 235]) {
          const tx = pt.x + pt.rightX * (dist * side);
          const tz = pt.z + pt.rightZ * (dist * side);
          if (isSafeOffTrack(track, tx, tz, 132, 68)) {
            props.push({
              kind: "tree",
              x: tx,
              z: tz,
              col: circuit.night ? "#0e7490" : "#15803d",
            });
            break;
          }
        }
      }
    }
    for (let i = 0; i <= Math.min(14, pitSpan - 4); i += 4) {
      const pt = track[i];
      const gx = pt.x + pt.rightX * 172;
      const gz = pt.z + pt.rightZ * 172;
      if (isSafeOffTrack(track, gx, gz, 132, 48)) {
        props.push({
          kind: "garage",
          x: gx,
          z: gz,
          yaw: Math.atan2(pt.dirX, pt.dirZ),
        });
      }
    }

    g = {
      totalLaps,
      career,
      circuit,
      track,
      props,
      cars,
      player,
      inPit: false,
      pitServicesDoneThisStop: 0,
      paused: false,
      ended: false,
      seasonComplete: false,
      finalStandings: null,
      overallRank: 0,
      overallTotal: 0,
      overallPoints: 0,
      countdown: 4.0,
      lastLightStep: 0,
      goFlash: 0,
      sideTick: 0,
      elapsed: 0,
      lastTaskId: null,
      warnedFuel: false,
      warnedTire: false,
      warnedDmg: false,
      camX: player.x,
      camY: 36,
      camZ: player.z,
      camYaw: player.yaw,
    };

    document.getElementById("f1-win-box").classList.add("hidden");
    const nextBtn = document.getElementById("f1-next-race");
    if (nextBtn) nextBtn.textContent = "Következő verseny (Fejlesztésekkel)";
    renderSide();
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
    if (!g || g.ended) return;
    if (app.isModalOpen()) return;
    const k = e.key.toLowerCase();
    keys.add(k);
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();

    if (k === "b") {
      if (g.inPit) exitPit();
      else tryEnterPit();
    }
  }

  function onKeyUp(e) {
    keys.delete(e.key.toLowerCase());
  }

  function tryEnterPit() {
    if (!g || g.inPit || g.ended) return;
    const pt = g.track[g.player.segIdx];
    if (!pt.hasPit) {
      app.showToast("A külön Boxutca a cél-egyenes jobb oldalán található! Hajts oda vagy nyomd meg ott a [B]-t!", "bad", 2600);
      return;
    }
    enterPit();
  }

  function enterPit() {
    if (!g || g.inPit) return;
    g.inPit = true;
    g.player.inPitLane = true;
    g.pitServicesDoneThisStop = 0;
    g.player.speed = 0;
    const pitPt = g.track[2];
    g.player.x = pitPt.x + pitPt.rightX * 118;
    g.player.z = pitPt.z + pitPt.rightZ * 118;
    g.player.yaw = Math.atan2(pitPt.dirX, pitPt.dirZ);
    g.player.segIdx = 2;
    keys.clear();
    app.playSfx("good");
    app.showToast("Boxutca Garázs! Válassz kerékcserét, tankolást vagy javítást!", "good", 3200);
    renderSide();
    updateHud();
  }

  function exitPit() {
    if (!g || !g.inPit) return;
    g.inPit = false;
    g.player.inPitLane = false;
    const exitIdx = g.track.pitSpan || 20;
    const exitPt = g.track[exitIdx];
    g.player.x = exitPt.x + exitPt.rightX * 48;
    g.player.z = exitPt.z + exitPt.rightZ * 48;
    g.player.yaw = Math.atan2(exitPt.dirX, exitPt.dirZ);
    g.player.segIdx = exitIdx;
    g.player.speed = 165;
    keys.clear();
    renderSide();
    updateHud();
  }

  async function requireF1Task(title, onSuccess) {
    if (!g) return;
    g.paused = true;
    keys.clear();
    try {
      const task = await app.drawTask("mixed", g.lastTaskId || null);
      app.openTaskModal(
        task,
        title,
        async (sub) => {
          const res = await app.checkTask(task.id, sub);
          g.lastTaskId = task.id;
          keys.clear();
          app.closeTaskModal(true);
          g.paused = false;
          lastMs = performance.now();
          if (res.correct) {
            g.career.wrongStreak = 0;
            saveCareer(g.career);
            app.playSfx("good");
            onSuccess();
            renderSide();
            updateHud();
          } else {
            g.career.wrongStreak = (g.career.wrongStreak || 0) + 1;
            const ws = g.career.wrongStreak;
            const lossPct = ws === 1 ? 0.12 : ws === 2 ? 0.22 : 0.35;
            const loss = Math.min(g.career.credits, Math.round(g.career.credits * lossPct));
            g.career.credits = Math.max(0, g.career.credits - loss);
            saveCareer(g.career);
            app.playSfx("bad");
            app.showToast(`Hibás válasz (${ws}. hiba)! -${loss} Cr büntetés (${res.explanation})`, "bad", 4400);
            renderSide();
            updateHud();
          }
        },
        () => {
          keys.clear();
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

  function performPitAction(action, tireName) {
    if (!g || !g.inPit) return;
    if (action === "tires") {
      requireF1Task(`Boxkiállás: Kerékcsere (${tireName})`, () => {
        g.player.tireWear = 100;
        g.player.tireType = tireName;
        g.warnedTire = false;
        if (g.pitServicesDoneThisStop === 0) g.player.pitStops += 1;
        g.pitServicesDoneThisStop += 1;
        app.showToast(`Új ${tireName} gumik felszerelve!`, "good", 2600);
      });
    } else if (action === "fuel") {
      requireF1Task("Boxkiállás: Tankolás (100% Üzemanyag)", () => {
        g.player.fuel = 100;
        g.warnedFuel = false;
        if (g.pitServicesDoneThisStop === 0) g.player.pitStops += 1;
        g.pitServicesDoneThisStop += 1;
        app.showToast("Üzemanyag feltöltve 100%-ra!", "good", 2600);
      });
    } else if (action === "repair") {
      requireF1Task("Boxkiállás: Kasztni és Motor Javítás", () => {
        g.player.health = 100;
        g.warnedDmg = false;
        if (g.pitServicesDoneThisStop === 0) g.player.pitStops += 1;
        g.pitServicesDoneThisStop += 1;
        app.showToast("Autó 100%-ra javítva!", "good", 2600);
      });
    }
  }

  function buyBetweenRaceUpgrade(key) {
    if (!g || !g.ended) return;
    const upg = UPGRADES.find((u) => u.key === key);
    if (!upg) return;
    const curLv = g.career.levels[key] || 1;
    if (curLv >= upg.max) return;
    const cost = Math.round(upg.baseCost * Math.pow(1.45, curLv - 1));
    if (g.career.credits < cost) {
      app.showToast(`Nincs elég pénz! Szükséges: ${cost} Cr`, "bad", 2200);
      return;
    }
    requireF1Task(`Garázs Fejlesztés: ${upg.name} Lv.${curLv + 1} (${cost} Cr)`, () => {
      if (g.career.credits < cost) return;
      g.career.credits -= cost;
      g.career.levels[key] = curLv + 1;
      saveCareer(g.career);
      app.showToast(`${upg.name} fejlesztve Lv.${curLv + 1} szintre!`, "good", 2800);
    });
  }

  function advanceLapSectors(car, prevIdx, newIdx) {
    const N = g.track.length;
    const frac = newIdx / N;
    if (frac >= 0.22 && frac <= 0.36) car.sectors |= 1;
    if (frac >= 0.48 && frac <= 0.62) car.sectors |= 2;
    if (frac >= 0.72 && frac <= 0.86) car.sectors |= 4;

    if (prevIdx > N - 28 && newIdx < 28 && car.sectors === 7) {
      car.sectors = 0;
      if (car.lap >= g.totalLaps && car.pitStops === 0) {
        if (!car.isAi) {
          app.showToast("KÖTELEZŐ BOXKIÁLLÁS HÁTRAVAN! Hajts a külön boxutcába [B] a célba éréshez!", "bad", 3800);
        } else if (car.aiPitPhase === "none") {
          car.aiPitPhase = "entering";
        }
        return;
      }
      if (car.lap >= g.totalLaps) {
        car.finished = true;
        car.finishTime = g.elapsed;
        if (!car.isAi) finishRace();
      } else {
        car.lap += 1;
        if (!car.isAi) {
          app.playSfx("good");
          if (car.lap === g.totalLaps && car.pitStops === 0) {
            app.showToast("UTOLSÓ KÖR! Ne felejtsd el a kötelező boxkiállást [B]!", "bad", 3800);
          } else {
            app.showToast(`${car.lap}. / ${g.totalLaps} kör!`, "good", 1800);
          }
          updateHud();
        }
      }
    }
  }

  function finishRace() {
    if (!g || g.ended) return;
    g.ended = true;
    const standings = getStandings();
    const rank = standings.findIndex((c) => c === g.player) + 1;
    const ptsTable = [25, 18, 15, 12, 10, 8];
    const f1Pts = ptsTable[rank - 1] || 6;
    const crewBonus = 1 + ((g.career.levels.pitcrew || 1) - 1) * 0.14;
    const baseReward = Math.max(240, (7 - rank) * 185);
    const reward = Math.round(baseReward * crewBonus);

    const prevRound = g.career.roundIdx;
    if (!g.career.seasonPoints) g.career.seasonPoints = defaultSeasonPoints(g.career.points || 0);
    if (!Array.isArray(g.career.completedRounds)) g.career.completedRounds = [];

    standings.forEach((car, idx) => {
      const p = ptsTable[idx] || 6;
      g.career.seasonPoints[car.name] = (g.career.seasonPoints[car.name] || 0) + p;
    });
    if (!g.career.completedRounds.includes(prevRound)) {
      g.career.completedRounds.push(prevRound);
    }

    g.career.credits += reward;
    g.career.points = g.career.seasonPoints["Te (F1)"] || 0;
    g.career.races += 1;
    if (rank === 1) g.career.wins += 1;

    const allTracksDone = g.career.completedRounds.length >= CALENDAR.length;
    app.playSfx("win");
    document.getElementById("f1-win-box").classList.remove("hidden");

    if (allTracksDone) {
      const finalTable = computeSeasonTable(g.career.seasonPoints);
      const overallRank = finalTable.findIndex((r) => r.isMe) + 1;
      const overallPts = g.career.points;
      g.seasonComplete = true;
      g.finalStandings = finalTable;
      g.overallRank = overallRank;
      g.overallTotal = finalTable.length;
      g.overallPoints = overallPts;

      document.getElementById("f1-win-title").textContent =
        overallRank === 1
          ? `VILÁGBAJNOK LETTÉL! 1. HELYEZÉS ÖSSZESÍTÉSBEN! (${overallPts} pt)`
          : `BAJNOKSÁG VÉGE! ÖSSZESÍTÉSBEN ${overallRank}. HELYEZÉS! (${overallPts} pt)`;
      document.getElementById("f1-win-reason").textContent =
        `Mind a ${CALENDAR.length} pálya teljesítve · Díjazás: +${reward} Cr · Fejlessz az új szezon előtt!`;
      const nextBtn = document.getElementById("f1-next-race");
      if (nextBtn) nextBtn.textContent = "Új bajnokság indítása (1. pálya)";

      // Reset season progress so the next race starts Season 2 cleanly while keeping upgrades & credits
      g.career.roundIdx = 0;
      g.career.points = 0;
      g.career.completedRounds = [];
      g.career.seasonPoints = defaultSeasonPoints(0);
    } else {
      g.career.roundIdx = (prevRound + 1) % CALENDAR.length;
      document.getElementById("f1-win-title").textContent =
        rank === 1 ? `FUTAMGYŐZELEM! (+${f1Pts} vb pont)` : `${rank}. HELYEZÉS! (+${f1Pts} vb pont)`;
      document.getElementById("f1-win-reason").textContent =
        `Díjazás: +${reward} Cr · Teljesítve: ${g.career.completedRounds.length}/${CALENDAR.length} pálya · Következő: ${CALENDAR[g.career.roundIdx].name}`;
    }

    saveCareer(g.career);
    renderSide();
    updateHud();
  }

  function getStandings() {
    const N = g.track.length;
    return [...g.cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return (b.lap * N + b.segIdx) - (a.lap * N + a.segIdx);
    });
  }

  function update(dt) {
    if (!g || g.paused || g.ended || app.isModalOpen()) return;

    // 5-Red-Lights Pre-Race Countdown before EVERY race!
    if (g.countdown > 0) {
      g.countdown = Math.max(0, g.countdown - dt);
      const lit = Math.min(5, Math.floor((4.0 - g.countdown) / 0.78) + 1);
      if (lit > g.lastLightStep && g.countdown > 0) {
        g.lastLightStep = lit;
        app.playSfx("shoot");
      }
      if (g.countdown <= 0) {
        g.goFlash = 1.1;
        app.playSfx("good");
      }
      updateHud();
      return;
    }
    if (g.goFlash > 0) g.goFlash = Math.max(0, g.goFlash - dt);

    g.elapsed += dt;
    g.sideTick += dt;

    const lv = g.career.levels;
    const p = g.player;
    const N = g.track.length;

    if (!g.inPit && !p.finished) {
      const gas = keys.has("w") || keys.has("arrowup");
      const brk = keys.has("s") || keys.has("arrowdown");
      const left = keys.has("a") || keys.has("arrowleft");
      const right = keys.has("d") || keys.has("arrowright");
      const drsReq = keys.has(" ");

      const baseTop = 435 + (lv.engine - 1) * 34;
      const accelBase = 250 + (lv.engine - 1) * 28;
      const grip = (0.9 + (lv.aero - 1) * 0.08)
        * (p.tireWear > 28 ? 1.0 : 0.70)
        * (p.health > 35 ? 1.0 : 0.74)
        * (p.tireType === "Lágy" ? 1.08 : p.tireType === "Kemény" ? 0.96 : 1.0);

      p.braking = brk;
      p.drsActive = drsReq && p.drs > 5 && p.fuel > 0;
      if (p.drsActive) p.drs = Math.max(0, p.drs - 28 * dt);
      else p.drs = Math.min(100, p.drs + 13 * dt);

      const fuelFactor = p.fuel > 0 ? 1.0 : 0.34;
      const dmgFactor = 0.58 + 0.42 * (p.health / 100);
      const maxSpd = baseTop * fuelFactor * dmgFactor * (p.drsActive ? 1.18 + (lv.aero - 1) * 0.02 : 1.0);

      if (gas) p.speed += accelBase * fuelFactor * dt;
      else if (brk) p.speed -= (340 + (lv.tires - 1) * 26) * dt;
      else p.speed *= Math.pow(0.48, dt);

      p.speed = Math.max(-90, Math.min(maxSpd, p.speed));
      const steerRate = (1.95 * grip) * Math.min(1, Math.abs(p.speed) / 85);
      if (left) p.yaw -= steerRate * dt;
      if (right) p.yaw += steerRate * dt;

      p.x += Math.sin(p.yaw) * p.speed * dt;
      p.z += Math.cos(p.yaw) * p.speed * dt;

      const lapApproxSec = 55;
      const targetBurnPerRace = Math.max(124, g.totalLaps * 18);
      const baseFuelPerSec = (targetBurnPerRace / g.totalLaps) / lapApproxSec;
      const spRatio = Math.abs(p.speed) / 435;
      p.fuel = Math.max(0, p.fuel - (baseFuelPerSec / (1 + (lv.fuel - 1) * 0.14)) * spRatio * dt);

      const tireCompMult = p.tireType === "Lágy" ? 1.3 : p.tireType === "Kemény" ? 0.68 : 1.0;
      const baseTirePerSec = ((targetBurnPerRace * 0.94) / g.totalLaps) / lapApproxSec;
      p.tireWear = Math.max(0, p.tireWear - ((baseTirePerSec * tireCompMult) / (1 + (lv.tires - 1) * 0.14)) * spRatio * dt);

      const prevIdx = p.segIdx;
      p.segIdx = nearestSeg(g.track, p.x, p.z, prevIdx);
      const seg = g.track[p.segIdx];
      const dx = p.x - seg.x;
      const dz = p.z - seg.z;
      const lat = dx * seg.rightX + dz * seg.rightZ;

      if (seg.hasPit && lat > 86 && lat < 158) {
        p.inPitLane = true;
        if (p.segIdx >= 0 && p.segIdx <= Math.min(12, Math.floor((g.track.pitSpan || 20) * 0.6)) && p.speed > 10) {
          enterPit();
          return;
        }
      } else {
        p.inPitLane = false;
        if (Math.abs(lat) > 74) {
          const clamped = Math.sign(lat) * 72;
          const along = dx * seg.dirX + dz * seg.dirZ;
          p.x = seg.x + seg.dirX * along + seg.rightX * clamped;
          p.z = seg.z + seg.dirZ * along + seg.rightZ * clamped;
          if (Math.abs(p.speed) > 155) {
            p.health = Math.max(10, p.health - 4.2);
            p.speed *= 0.72;
          }
        }
      }

      // Proactive distinct telemetry warnings
      if (!g.warnedFuel && p.fuel < 30 && p.lap < g.totalLaps) {
        g.warnedFuel = true;
        app.playSfx("bad");
        app.showToast("FIGYELEM! Mindjárt elfogy az üzemanyag — a következő körben muszáj bemenni tankolni [B]!", "bad", 4400);
      }
      if (!g.warnedTire && p.tireWear < 32) {
        g.warnedTire = true;
        app.playSfx("bad");
        app.showToast("FIGYELEM! A gumi el fog fogyni — csökken a tapadás, kerékcsere szükséges a boxban [B]!", "bad", 4200);
      }
      if (!g.warnedDmg && p.health < 72) {
        g.warnedDmg = true;
        app.playSfx("bad");
        app.showToast("SÉRÜLT AZ AUTÓ! A végsebesség csökkent — javítás a boxutcában [B]!", "bad", 3800);
      }

      advanceLapSectors(p, prevIdx, p.segIdx);
    }

    const pitSpan = g.track.pitSpan || 20;
    for (let aiIdx = 0; aiIdx < g.cars.length; aiIdx++) {
      const c = g.cars[aiIdx];
      if (!c.isAi || c.finished) continue;

      if (c.aiPitPhase === "none" && !c.aiDidPit && c.lap >= c.aiPitLap && c.segIdx >= N - pitSpan - 8 && c.segIdx < N - pitSpan + 8) {
        c.aiPitPhase = "entering";
      }

      if (c.aiPitPhase === "servicing") {
        c.speed = 0;
        c.aiPitTimer -= dt;
        if (c.aiPitTimer <= 0) {
          c.pitStops += 1;
          c.aiDidPit = true;
          c.tireWear = 100;
          c.fuel = 100;
          c.aiPitPhase = "exiting";
        }
        continue;
      }

      const lookIdx = (c.segIdx + 6) % N;
      const tSeg = g.track[lookIdx];
      let targetLat = c.aiTargetLat;
      let aiTop = 440 * c.pace;
      if (c.aiPitPhase === "entering") {
        targetLat = 118;
        aiTop = 190;
        c.inPitLane = true;
      } else if (c.aiPitPhase === "exiting") {
        targetLat = c.segIdx < pitSpan - 4 ? 118 : 54;
        aiTop = 260;
      }

      const tx = tSeg.x + tSeg.rightX * targetLat;
      const tz = tSeg.z + tSeg.rightZ * targetLat;
      const wantYaw = Math.atan2(tx - c.x, tz - c.z);
      let diff = wantYaw - c.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      c.yaw += Math.max(-3.2 * dt, Math.min(3.2 * dt, diff * 5.2 * dt));

      c.speed += (aiTop - c.speed) * Math.min(1, dt * 2.1);
      c.x += Math.sin(c.yaw) * c.speed * dt;
      c.z += Math.cos(c.yaw) * c.speed * dt;

      const prevIdx = c.segIdx;
      c.segIdx = nearestSeg(g.track, c.x, c.z, prevIdx);

      if (c.aiPitPhase === "entering" && c.segIdx >= 2 && c.segIdx <= 12) {
        c.aiPitPhase = "servicing";
        c.aiPitTimer = 2.4 + (aiIdx % 3) * 0.45;
        c.speed = 0;
        const pSpot = g.track[c.segIdx];
        c.x = pSpot.x + pSpot.rightX * 118;
        c.z = pSpot.z + pSpot.rightZ * 118;
        c.yaw = Math.atan2(pSpot.dirX, pSpot.dirZ);
      } else if (c.aiPitPhase === "exiting" && c.segIdx >= pitSpan && c.segIdx < N - pitSpan - 8) {
        c.aiPitPhase = "done";
        c.inPitLane = false;
      }

      advanceLapSectors(c, prevIdx, c.segIdx);
    }

    if (g.sideTick >= 0.45 && !g.inPit && !g.ended) {
      g.sideTick = 0;
      renderSide();
    }

    const camTargetX = p.x - Math.sin(p.yaw) * 86;
    const camTargetZ = p.z - Math.cos(p.yaw) * 86;
    g.camX += (camTargetX - g.camX) * Math.min(1, dt * 11);
    g.camZ += (camTargetZ - g.camZ) * Math.min(1, dt * 11);
    let yd = p.yaw - g.camYaw;
    while (yd > Math.PI) yd -= Math.PI * 2;
    while (yd < -Math.PI) yd += Math.PI * 2;
    g.camYaw += yd * Math.min(1, dt * 9);

    updateHud();
  }

  function updateHud() {
    if (!g) return;
    const p = g.player;
    const rank = getStandings().findIndex((c) => c === p) + 1;
    document.getElementById("f1-lap").textContent = `${g.circuit.name} · Kör: ${p.lap}/${g.totalLaps}`;
    document.getElementById("f1-pos").textContent = `Helyezés: ${rank}. / ${g.cars.length}`;
    document.getElementById("f1-pit-status").textContent =
      p.pitStops > 0 ? `Box: KÉSZ (${p.pitStops})` : "Box: KÖTELEZŐ (0/1)";
    const shownPts = g.seasonComplete ? g.overallPoints : g.career.points;
    document.getElementById("f1-credits").textContent = `Garázs: ${g.career.credits} Cr · ${shownPts} pt`;
    document.getElementById("f1-telemetry").textContent =
      `Gumi: ${Math.round(p.tireWear)}% (${p.tireType}) | Tank: ${Math.round(p.fuel)}% | Állapot: ${Math.round(p.health)}%`;
  }

  function renderSide() {
    const el = document.getElementById("f1-side");
    if (!el || !g) return;
    const p = g.player;
    const c = g.career;

    let html = "";
    if (g.ended) {
      const nextCircuit = CALENDAR[c.roundIdx];
      html += `<div class="ty-sec" style="border-color:#4ade80; background:rgba(34,197,94,0.12);">`;
      html += `<h4 style="color:#86efac;">VERSENYEK KÖZÖTTI GARÁZS</h4>`;
      html += `<div style="font-size:12px; color:#e2e8f0; margin-bottom:6px;">Egyenleg: <b>${c.credits} Cr</b> · Következő pálya:<br><b style="color:#fde047;">${nextCircuit.name}</b></div>`;
      for (const u of UPGRADES) {
        const lv = c.levels[u.key] || 1;
        const maxed = lv >= u.max;
        const cost = Math.round(u.baseCost * Math.pow(1.45, lv - 1));
        html += `<div class="ty-item"><div><b>${u.name}</b> <span class="badge">Lv.${lv}/${u.max}</span><br><small>${u.desc}</small></div>`;
        if (maxed) html += `<span class="badge">MAX</span></div>`;
        else html += `<button type="button" class="btn sm ${c.credits >= cost ? "good" : ""}" data-upg="${u.key}">${cost} Cr</button></div>`;
      }
      html += `</div>`;
      const seasonTbl = g.seasonComplete && g.finalStandings
        ? g.finalStandings
        : computeSeasonTable(c.seasonPoints);
      const doneCnt = g.seasonComplete ? CALENDAR.length : (c.completedRounds ? c.completedRounds.length : 0);
      html += `<div class="ty-sec" style="margin-top:8px;"><h4>VB Összesítés (${doneCnt}/${CALENDAR.length} pálya)</h4>`;
      seasonTbl.forEach((row, idx) => {
        html += `<div style="display:flex; justify-content:space-between; font-size:12px; padding:3px 5px; border-radius:6px; ${row.isMe ? "background:rgba(56,189,248,0.22); font-weight:800; color:#7dd3fc;" : ""}"><span>${idx + 1}. ${row.name}</span><span>${row.pts} pt</span></div>`;
      });
      html += `</div>`;
    } else if (g.inPit) {
      html += `<div class="ty-sec" style="border-color:#fbbf24; background:rgba(251,191,36,0.14);">`;
      html += `<h4 style="color:#fde047;">BOXUTCA SZERVIZ</h4>`;
      html += `<p style="font-size:12px; color:#e2e8f0; margin:0 0 8px;">Válassz szervizt (feladatért cserébe):</p>`;
      html += `<button type="button" class="btn primary full sm" data-pit="tires" data-tire="Lágy" style="margin-bottom:5px;">Kerékcsere: Lágy (Max tapadás)</button>`;
      html += `<button type="button" class="btn primary full sm" data-pit="tires" data-tire="Közepes" style="margin-bottom:5px;">Kerékcsere: Közepes</button>`;
      html += `<button type="button" class="btn primary full sm" data-pit="tires" data-tire="Kemény" style="margin-bottom:5px;">Kerékcsere: Kemény (Tartós)</button>`;
      html += `<button type="button" class="btn warn full sm" data-pit="fuel" style="margin-bottom:5px;">Tankolás (100% Üzemanyag)</button>`;
      html += `<button type="button" class="btn warn full sm" data-pit="repair" style="margin-bottom:7px;">Javítás (100% Kasztni & Motor)</button>`;
      html += `<button type="button" class="btn good full sm" id="f1-pit-exit">Kihajtás a pályára [B]</button>`;
      html += `</div>`;
    } else {
      const canPit = g.track[p.segIdx].hasPit;
      let fCoachCls = "", fCoachTxt = "Előzz a kanyarokban, aktiváld a DRS-t [Space], és tervezz 1 kötelező Boxkiállást!";
      if (p.health < 45 || p.fuel < 26 || p.tireWear < 28) {
        fCoachCls = "warn";
        fCoachTxt = "FIGYELEM: Alacsony Gumi / Üzemanyag / Állapot! Hajts a cél-egyenesbe és nyomj [B]-t a Boxutcához!";
      } else if (p.pitStops === 0 && p.lap >= g.totalLaps) {
        fCoachCls = "warn";
        fCoachTxt = "Utolsó kör, és még nem voltál Boxban! Kötelező beállnod [B]-vel a cél-egyenesben!";
      } else if (canPit) {
        fCoachCls = "good";
        fCoachTxt = "Most a cél-egyenesben vagy — nyomj [B]-t vagy az alábbi gombot a Boxkiálláshoz!";
      }
      html += `<div class="live-coach ${fCoachCls}" style="margin-bottom:8px;"><strong>Súgó — Mit csinálj?</strong><span>${fCoachTxt}</span></div>`;
      html += `<div class="ty-sec"><h4>Boxutca & Versenynaptár (${c.roundIdx + 1}/10)</h4>`;
      html += `<button type="button" class="btn ${canPit ? "warn" : ""} full sm" id="f1-pit-enter">${canPit ? "Behajtás a Külön Boxutcába [B]" : "Boxutca a cél-egyenesben [B]"}</button>`;
      html += `<div style="font-size:11.5px; color:var(--mut); margin-top:6px;">DRS: ${Math.round(p.drs)}% (Space) · Fejleszteni a futam után a Garázsban tudsz!</div>`;
      html += `</div>`;

      const st = getStandings();
      html += `<div class="ty-sec"><h4>Élő Sorrend</h4>`;
      st.forEach((car, idx) => {
        const isMe = car === p;
        const pitTag = car.aiPitPhase === "servicing" || (isMe && g.inPit) ? "BOX" : `B:${car.pitStops}`;
        html += `<div style="display:flex; justify-content:space-between; font-size:12px; padding:3px 5px; border-radius:6px; ${isMe ? "background:rgba(56,189,248,0.22); font-weight:800; color:#7dd3fc;" : ""}"><span>${idx + 1}. ${car.name}</span><span>${car.lap}. kör · ${pitTag}</span></div>`;
      });
      html += `</div>`;
    }

    el.innerHTML = html;
    el.querySelectorAll("[data-pit]").forEach((btn) => {
      btn.onclick = () => performPitAction(btn.dataset.pit, btn.dataset.tire || "Közepes");
    });
    const exitBtn = document.getElementById("f1-pit-exit");
    if (exitBtn) exitBtn.onclick = exitPit;
    const enterBtn = document.getElementById("f1-pit-enter");
    if (enterBtn) enterBtn.onclick = tryEnterPit;
    el.querySelectorAll("[data-upg]").forEach((btn) => {
      btn.onclick = () => buyBetweenRaceUpgrade(btn.dataset.upg);
    });
  }

  // ---------- 3D RENDERER + SEPARATE WARNING ALERTS ----------
  function toCam(wx, wy, wz, b) {
    const dx = wx - g.camX, dy = wy - g.camY, dz = wz - g.camZ;
    return { cx: dx * b.rx + dz * b.rz, cy: dx * b.ux + dy * b.uy + dz * b.uz, cz: dx * b.fx + dy * b.fy + dz * b.fz };
  }

  function drawQuad3D(ctx, pts3, basis, fill, stroke = null, lw = 1) {
    const cpts = pts3.map((q) => toCam(q[0], q[1], q[2], basis));
    const poly = [];
    for (let i = 0; i < cpts.length; i++) {
      const a = cpts[i], b = cpts[(i + 1) % cpts.length];
      const ina = a.cz >= NEAR, inb = b.cz >= NEAR;
      if (ina && inb) poly.push(b);
      else if (ina && !inb) {
        const t = (NEAR - a.cz) / (b.cz - a.cz);
        poly.push({ cx: a.cx + (b.cx - a.cx) * t, cy: a.cy + (b.cy - a.cy) * t, cz: NEAR });
      } else if (!ina && inb) {
        const t = (NEAR - a.cz) / (b.cz - a.cz);
        poly.push({ cx: a.cx + (b.cx - a.cx) * t, cy: a.cy + (b.cy - a.cy) * t, cz: NEAR });
        poly.push(b);
      }
    }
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

  function drawBox3D(ctx, basis, cx, y0, cz, yaw, hw, hh, hl, topCol, sideXCol, sideZCol) {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const pt = (lx, ly, lz) => [cx + lx * c + lz * s, y0 + ly, cz - lx * s + lz * c];
    const verts = [
      pt(-hw, 0, -hl), pt(hw, 0, -hl), pt(hw, 0, hl), pt(-hw, 0, hl),
      pt(-hw, hh, -hl), pt(hw, hh, -hl), pt(hw, hh, hl), pt(-hw, hh, hl),
    ];
    const faces = [
      { idx: [4, 5, 6, 7], col: topCol },
      { idx: [0, 1, 5, 4], col: sideZCol },
      { idx: [2, 3, 7, 6], col: sideZCol },
      { idx: [1, 2, 6, 5], col: sideXCol },
      { idx: [3, 0, 4, 7], col: sideXCol },
    ];
    faces.map((fc) => {
      const pts = fc.idx.map((i) => verts[i]);
      let mz = 0;
      for (const q of pts) mz += (q[0] - g.camX) * basis.fx + (q[1] - g.camY) * basis.fy + (q[2] - g.camZ) * basis.fz;
      return { pts, col: fc.col, mz };
    }).sort((a, b) => b.mz - a.mz).forEach((f) => drawQuad3D(ctx, f.pts, basis, f.col, "rgba(255,255,255,0.14)", 1));
  }

  function drawF1Car3D(ctx, basis, car) {
    const fx = Math.sin(car.yaw), fz = Math.cos(car.yaw);
    const rx = Math.cos(car.yaw), rz = -Math.sin(car.yaw);
    const tireRing = TIRE_COLORS[car.tireType] || "#facc15";

    drawBox3D(ctx, basis, car.x, 0.2, car.z, car.yaw, 9.5, 0.4, 17, "rgba(0,0,0,0.45)", "rgba(0,0,0,0.45)", "rgba(0,0,0,0.45)");
    for (const [lx, lz] of [[-8.2, 9.5], [8.2, 9.5], [-8.6, -10], [8.6, -10]]) {
      const wx = car.x + rx * lx + fx * lz;
      const wz = car.z + rz * lx + fz * lz;
      drawBox3D(ctx, basis, wx, 0.5, wz, car.yaw, 2.3, 4.4, 3.2, "#111827", tireRing, "#1f2937");
    }
    drawBox3D(ctx, basis, car.x, 1.2, car.z, car.yaw, 6.2, 2.8, 12.5, car.bodyCol, "#0f172a", car.bodyCol);
    drawBox3D(ctx, basis, car.x + fx * 11, 1.3, car.z + fz * 11, car.yaw, 2.6, 2.2, 5.5, car.bodyCol, "#1e293b", car.bodyCol);
    drawBox3D(ctx, basis, car.x + fx * 16.5, 1.1, car.z + fz * 16.5, car.yaw, 10.6, 1.6, 2.6, car.wingCol, "#0f172a", car.wingCol);
    drawBox3D(ctx, basis, car.x - fx * 14.5, 5.2, car.z - fz * 14.5, car.yaw, 9.2, 2.8, 2.4, car.wingCol, car.bodyCol, car.wingCol);
    drawBox3D(ctx, basis, car.x - fx * 3, 4.0, car.z - fz * 3, car.yaw, 2.6, 3.4, 4.6, car.bodyCol, "#0f172a", car.bodyCol);
    drawBox3D(ctx, basis, car.x - fx * 0.5, 4.5, car.z - fz * 0.5, car.yaw, 2.1, 2.3, 2.1, "#fde047", "#ca8a04", "#facc15");
    const tailCol = car.braking ? "#ef4444" : (car.drsActive ? "#38bdf8" : "#991b1b");
    drawBox3D(ctx, basis, car.x - fx * 15.2, 2.2, car.z - fz * 15.2, car.yaw, 1.4, 1.4, 0.8, tailCol, tailCol, tailCol);
  }

  function render() {
    const cv = document.getElementById("f1-canvas");
    if (!cv || !g) return;
    const ctx = cv.getContext("2d");
    const c = g.circuit;
    const N = g.track.length;
    const now = performance.now() / 1000;
    const blink = Math.floor(now * 4) % 2 === 0;

    const pitch = 0.19;
    const sinY = Math.sin(g.camYaw), cosY = Math.cos(g.camYaw);
    const sinP = Math.sin(pitch), cosP = Math.cos(pitch);
    const basis = {
      rx: cosY, rz: -sinY,
      fx: sinY * cosP, fy: -sinP, fz: cosY * cosP,
      ux: sinY * sinP, uy: cosP,  uz: cosY * sinP,
    };
    const horizonY = VH * 0.54 - Math.tan(pitch) * FOV;

    const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(200, horizonY + 30));
    skyGrad.addColorStop(0, c.skyTop);
    skyGrad.addColorStop(1, c.skyBot);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, VW, VH);

    const hillShift = ((-g.camYaw / (Math.PI * 2)) * 1200) % 400;
    ctx.fillStyle = c.night ? "rgba(15, 23, 42, 0.72)" : "rgba(15, 40, 60, 0.35)";
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 10);
    for (let x = -400; x <= VW + 400; x += 90) {
      const h = 24 + Math.abs(Math.sin((x + hillShift) * 0.015)) * 42;
      ctx.lineTo(x + (hillShift % 90), horizonY - h);
    }
    ctx.lineTo(VW, horizonY + 10);
    ctx.closePath();
    ctx.fill();

    const gndGrad = ctx.createLinearGradient(0, Math.max(80, horizonY), 0, VH);
    gndGrad.addColorStop(0, c.gndTop);
    gndGrad.addColorStop(1, c.gndBot);
    ctx.fillStyle = gndGrad;
    ctx.fillRect(0, Math.max(80, horizonY), VW, VH);

    const baseIdx = g.player.segIdx;
    for (let k = 75; k >= -4; k--) {
      const i0 = (baseIdx + k + N) % N;
      const i1 = (i0 + 1) % N;
      const a = g.track[i0], b = g.track[i1];
      const hw = 74;

      const col = i0 === 0 ? "#f8fafc" : (i0 % 2 === 0 ? "#283242" : "#222b3a");
      drawQuad3D(ctx, [
        [a.x - a.rightX * hw, 0, a.z - a.rightZ * hw],
        [a.x + a.rightX * hw, 0, a.z + a.rightZ * hw],
        [b.x + b.rightX * hw, 0, b.z + b.rightZ * hw],
        [b.x - b.rightX * hw, 0, b.z - b.rightZ * hw],
      ], basis, col);

      if (i0 % 2 === 0 && i0 !== 0) {
        drawQuad3D(ctx, [
          [a.x - a.rightX * 1.6, 0.12, a.z - a.rightZ * 1.6],
          [a.x + a.rightX * 1.6, 0.12, a.z + a.rightZ * 1.6],
          [b.x + b.rightX * 1.6, 0.12, b.z + b.rightZ * 1.6],
          [b.x - b.rightX * 1.6, 0.12, b.z - b.rightZ * 1.6],
        ], basis, "rgba(255,255,255,0.22)");
      }

      const kCol = i0 % 2 === 0 ? c.kerbA : c.kerbB;
      drawQuad3D(ctx, [
        [a.x - a.rightX * (hw + 11), 0.25, a.z - a.rightZ * (hw + 11)],
        [a.x - a.rightX * hw, 0.25, a.z - a.rightZ * hw],
        [b.x - b.rightX * hw, 0.25, b.z - b.rightZ * hw],
        [b.x - b.rightX * (hw + 11), 0.25, b.z - b.rightZ * (hw + 11)],
      ], basis, kCol);
      drawQuad3D(ctx, [
        [a.x + a.rightX * hw, 0.25, a.z + a.rightZ * hw],
        [a.x + a.rightX * (hw + 11), 0.25, a.z + a.rightZ * (hw + 11)],
        [b.x + b.rightX * (hw + 11), 0.25, b.z + b.rightZ * (hw + 11)],
        [b.x + b.rightX * hw, 0.25, b.z + b.rightZ * hw],
      ], basis, a.isPitEntry || a.isPitExit ? "#38bdf8" : kCol);

      drawQuad3D(ctx, [
        [a.x - a.rightX * (hw + 16), 0, a.z - a.rightZ * (hw + 16)],
        [a.x - a.rightX * (hw + 16), 7, a.z - a.rightZ * (hw + 16)],
        [b.x - b.rightX * (hw + 16), 7, b.z - b.rightZ * (hw + 16)],
        [b.x - b.rightX * (hw + 16), 0, b.z - b.rightZ * (hw + 16)],
      ], basis, c.wall, "#475569", 1);

      if (!a.hasPit) {
        drawQuad3D(ctx, [
          [a.x + a.rightX * (hw + 16), 0, a.z + a.rightZ * (hw + 16)],
          [a.x + a.rightX * (hw + 16), 7, a.z + a.rightZ * (hw + 16)],
          [b.x + b.rightX * (hw + 16), 7, b.z + b.rightZ * (hw + 16)],
          [b.x + b.rightX * (hw + 16), 0, b.z + b.rightZ * (hw + 16)],
        ], basis, c.wall, "#475569", 1);
      } else {
        drawQuad3D(ctx, [
          [a.x + a.rightX * 86, 0.1, a.z + a.rightZ * 86],
          [a.x + a.rightX * 154, 0.1, a.z + a.rightZ * 154],
          [b.x + b.rightX * 154, 0.1, b.z + b.rightZ * 154],
          [b.x + b.rightX * 86, 0.1, b.z + b.rightZ * 86],
        ], basis, "#0f172a", "#38bdf8", 1);
        if (a.hasWall) {
          drawQuad3D(ctx, [
            [a.x + a.rightX * 85, 0, a.z + a.rightZ * 85],
            [a.x + a.rightX * 85, 8.5, a.z + a.rightZ * 85],
            [b.x + b.rightX * 85, 8.5, b.z + b.rightZ * 85],
            [b.x + b.rightX * 85, 0, b.z + b.rightZ * 85],
          ], basis, "#f8fafc", "#0284c7", 1.5);
        }
      }

      if (i0 === 0) {
        const yw = Math.atan2(a.dirX, a.dirZ);
        drawBox3D(ctx, basis, a.x - a.rightX * 84, 0, a.z - a.rightZ * 84, yw, 4, 40, 4, "#f8fafc", "#475569", "#94a3b8");
        drawBox3D(ctx, basis, a.x + a.rightX * 84, 0, a.z + a.rightZ * 84, yw, 4, 40, 4, "#f8fafc", "#475569", "#94a3b8");
        drawBox3D(ctx, basis, a.x, 34, a.z, yw, 90, 10, 4, "#dc2626", "#991b1b", "#0f172a");
      }
    }

    const drawables = [];
    for (const pr of g.props) {
      const dz = (pr.x - g.camX) * basis.fx + (8 - g.camY) * basis.fy + (pr.z - g.camZ) * basis.fz;
      if (dz > 12 && dz < 2600) {
        drawables.push({
          dz,
          fn: () => {
            if (pr.kind === "stand") {
              drawBox3D(ctx, basis, pr.x, 0, pr.z, pr.yaw, 18, 22, 26, "#334155", "#dc2626", "#1e293b");
            } else if (pr.kind === "garage") {
              drawBox3D(ctx, basis, pr.x, 0, pr.z, pr.yaw, 14, 24, 16, "#1e293b", "#334155", "#0284c7");
            } else {
              drawBox3D(ctx, basis, pr.x, 0, pr.z, 0, 3, 10, 3, "#78350f", "#451a03", "#78350f");
              drawBox3D(ctx, basis, pr.x, 10, pr.z, 0, 11, 22, 11, "#22c55e", pr.col, "#14532d");
            }
          },
        });
      }
    }
    for (const car of g.cars) {
      const dz = (car.x - g.camX) * basis.fx + (4 - g.camY) * basis.fy + (car.z - g.camZ) * basis.fz;
      if (dz > 5 && dz < 2200) {
        drawables.push({ dz, fn: () => drawF1Car3D(ctx, basis, car) });
      }
    }
    drawables.sort((a, b) => b.dz - a.dz).forEach((d) => d.fn());

    // Bottom-Left Speedometer & Telemetry Bars
    const p = g.player;
    const kmh = Math.round(Math.abs(p.speed) * 0.72);
    const gear = kmh < 5 ? "N" : String(Math.min(8, Math.max(1, Math.ceil(kmh / 42))));
    ctx.fillStyle = "rgba(8, 19, 28, 0.86)";
    ctx.beginPath(); ctx.roundRect(16, VH - 122, 265, 106, 14); ctx.fill();
    ctx.strokeStyle = p.drsActive ? "#38bdf8" : "#475569";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = "#fde047";
    ctx.font = "900 32px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`${kmh}`, 28, VH - 78);
    ctx.fillStyle = "#94a3b8"; ctx.font = "700 12px system-ui, sans-serif";
    ctx.fillText("km/h", 96, VH - 78);
    ctx.fillStyle = "#38bdf8"; ctx.font = "900 22px system-ui, sans-serif";
    ctx.fillText(`G${gear}`, 152, VH - 78);
    ctx.fillStyle = p.drsActive ? "#4ade80" : "#cbd5e1"; ctx.font = "800 12px system-ui, sans-serif";
    ctx.fillText(`DRS ${Math.round(p.drs)}%`, 206, VH - 78);

    // 3 Separate Visual Status Bars inside Telemetry Box: Tank, Gumi, Állapot
    const bars = [
      { lbl: "TANK", pct: p.fuel, col: p.fuel < 30 ? "#ef4444" : "#22c55e" },
      { lbl: "GUMI", pct: p.tireWear, col: p.tireWear < 32 ? "#ef4444" : "#facc15" },
      { lbl: "AUTÓ", pct: p.health, col: p.health < 72 ? "#f97316" : "#38bdf8" },
    ];
    bars.forEach((b, idx) => {
      const y = VH - 62 + idx * 18;
      ctx.fillStyle = "#cbd5e1"; ctx.font = "700 10.5px system-ui, sans-serif";
      ctx.fillText(b.lbl, 28, y + 9);
      ctx.fillStyle = "#1e293b"; ctx.fillRect(68, y, 160, 10);
      ctx.fillStyle = b.col; ctx.fillRect(68, y, Math.max(0, Math.min(160, (b.pct / 100) * 160)), 10);
      ctx.fillStyle = "#f8fafc"; ctx.font = "800 10.5px system-ui, sans-serif";
      ctx.fillText(`${Math.round(b.pct)}%`, 236, y + 9);
    });

    // DISTINCT TOP-LEFT WARNING STACK (Auto Damaged / Low Fuel Next Lap / Tire Wear Critical!)
    const alerts = [];
    if (p.health < 72) {
      alerts.push({
        bg: p.health < 45 ? "rgba(220,38,38,0.92)" : "rgba(234,88,12,0.90)",
        txt: p.health < 45
          ? `SÚLYOSAN SÉRÜLT AUTÓ (${Math.round(p.health)}%)! Javítás a boxban [B]`
          : `SÉRÜLT AZ AUTÓ (${Math.round(p.health)}%)! Csökkent végsebesség -> Box [B]`,
      });
    }
    if (p.fuel < 30) {
      alerts.push({
        bg: blink ? "rgba(220,38,38,0.95)" : "rgba(153,27,27,0.9)",
        txt: p.fuel <= 1
          ? "ÜRES A TANK! Menj be a boxutcába tankolni [B]!"
          : `MINDJÁRT ELFOGY AZ ÜZEMANYAG (${Math.round(p.fuel)}%)! Következő körben MUSZÁJ bemenni [B]!`,
      });
    }
    if (p.tireWear < 32) {
      alerts.push({
        bg: blink ? "rgba(202,138,4,0.94)" : "rgba(180,83,9,0.9)",
        txt: `A GUMI EL FOG FOGYNI (${Math.round(p.tireWear)}%)! Tapadásvesztés -> Kerékcsere [B]!`,
      });
    }
    alerts.forEach((al, idx) => {
      const ay = 16 + idx * 34;
      ctx.fillStyle = al.bg;
      ctx.beginPath(); ctx.roundRect(16, ay, 560, 28, 8); ctx.fill();
      ctx.strokeStyle = "#fde047"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.font = "900 13px system-ui, sans-serif"; ctx.textAlign = "left";
      ctx.fillText(al.txt, 28, ay + 19);
    });

    // Top-Right Fitted Real-Silhouette Minimap
    const mw = 186, mh = 134, mx = VW - mw - 18, my = 16;
    const bnd = g.track.bounds;
    const spanX = Math.max(100, bnd.maxX - bnd.minX);
    const spanZ = Math.max(100, bnd.maxZ - bnd.minZ);
    const sc = Math.min((mw - 24) / spanX, (mh - 24) / spanZ);
    const ox = mx + mw * 0.5 - ((bnd.minX + bnd.maxX) * 0.5) * sc;
    const oy = my + mh * 0.5 - ((bnd.minZ + bnd.maxZ) * 0.5) * sc;

    ctx.fillStyle = "rgba(8,19,28,0.84)";
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2; ctx.strokeRect(mx, my, mw, mh);
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const pt = g.track[i % N];
      const px = ox + pt.x * sc;
      const py = oy + pt.z * sc;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 4; ctx.stroke();
    for (const car of g.cars) {
      const cx = ox + car.x * sc;
      const cy = oy + car.z * sc;
      ctx.beginPath(); ctx.arc(cx, cy, car.isAi ? 3 : 4.8, 0, Math.PI * 2);
      ctx.fillStyle = car.isAi ? car.bodyCol : "#38bdf8"; ctx.fill();
    }

    // 5-Red-Lights Pre-Race Countdown Gantry Overlay
    if (g.countdown > 0 || g.goFlash > 0) {
      const lit = g.countdown > 0 ? Math.min(5, Math.floor((4.0 - g.countdown) / 0.78) + 1) : 0;
      ctx.fillStyle = "rgba(8, 19, 28, 0.90)";
      ctx.beginPath(); ctx.roundRect(VW * 0.5 - 190, 96, 380, 126, 18); ctx.fill();
      ctx.strokeStyle = g.countdown > 0 ? "#ef4444" : "#4ade80";
      ctx.lineWidth = 3.5; ctx.stroke();

      for (let i = 0; i < 5; i++) {
        const lx = VW * 0.5 - 120 + i * 60;
        const ly = 142;
        ctx.beginPath(); ctx.arc(lx, ly, 18, 0, Math.PI * 2);
        ctx.fillStyle = (g.countdown > 0 && i < lit) ? "#ef4444" : "#1e293b";
        ctx.fill();
        ctx.strokeStyle = "#475569"; ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.fillStyle = g.countdown > 0 ? "#f8fafc" : "#4ade80";
      ctx.font = "900 22px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        g.countdown > 0 ? `RAJT: ${Math.ceil(g.countdown)}...` : "FÉNYEK KIALUDTAK — RAJT!",
        VW * 0.5,
        200
      );
    }

    // Center Season Finale Overall Placement Overlay (after completing all 10 tracks)
    if (g.ended && g.seasonComplete && g.finalStandings) {
      const boxW = 580;
      const boxH = 370;
      const bx = VW * 0.5 - boxW * 0.5;
      const by = VH * 0.5 - boxH * 0.5;
      ctx.fillStyle = "rgba(2, 8, 20, 0.72)";
      ctx.fillRect(0, 0, VW, VH);

      ctx.fillStyle = "rgba(8, 20, 34, 0.96)";
      ctx.beginPath(); ctx.roundRect(bx, by, boxW, boxH, 18); ctx.fill();
      ctx.strokeStyle = g.overallRank === 1 ? "#facc15" : "#38bdf8";
      ctx.lineWidth = 3.5; ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = "#fde047";
      ctx.font = "800 13px system-ui, sans-serif";
      ctx.fillText(`MIND A ${CALENDAR.length} PÁLYA TELJESÍTVE — VÉGSŐ BAJNOKSÁGI EREDMÉNY`, VW * 0.5, by + 34);

      ctx.fillStyle = g.overallRank === 1 ? "#4ade80" : "#38bdf8";
      ctx.font = "900 32px system-ui, sans-serif";
      const mainMsg = g.overallRank === 1
        ? "1. HELYEZETT LETTÉL ÖSSZESÍTÉSBEN!"
        : `ÖSSZESÍTÉSBEN ${g.overallRank}. LETTÉL!`;
      ctx.fillText(mainMsg, VW * 0.5, by + 76);

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "700 16px system-ui, sans-serif";
      ctx.fillText(
        `Végső helyezés: ${g.overallRank}. / ${g.overallTotal} pilóta · Összpontszám: ${g.overallPoints} pont`,
        VW * 0.5,
        by + 106
      );

      g.finalStandings.forEach((row, idx) => {
        const ry = by + 132 + idx * 32;
        ctx.fillStyle = row.isMe ? "rgba(56, 189, 248, 0.28)" : "rgba(30, 41, 59, 0.65)";
        ctx.beginPath(); ctx.roundRect(bx + 36, ry, boxW - 72, 26, 7); ctx.fill();
        if (row.isMe) {
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.textAlign = "left";
        ctx.fillStyle = row.isMe ? "#7dd3fc" : "#f8fafc";
        ctx.font = row.isMe ? "900 14px system-ui, sans-serif" : "700 13px system-ui, sans-serif";
        ctx.fillText(`${idx + 1}. ${row.name}`, bx + 52, ry + 17);
        ctx.textAlign = "right";
        ctx.fillStyle = idx === 0 ? "#fde047" : "#cbd5e1";
        ctx.fillText(`${row.pts} pont`, bx + boxW - 52, ry + 17);
      });

      ctx.textAlign = "center";
      ctx.fillStyle = "#86efac";
      ctx.font = "800 13px system-ui, sans-serif";
      ctx.fillText("Fejlessz a jobb oldali garázsban, majd indítsd az új bajnokságot!", VW * 0.5, by + boxH - 18);
    }

    // Center Pit Prompt
    if (g.inPit) {
      ctx.fillStyle = "rgba(251,191,36,0.92)";
      ctx.beginPath(); ctx.roundRect(VW * 0.5 - 240, VH - 52, 480, 34, 10); ctx.fill();
      ctx.fillStyle = "#0f172a"; ctx.font = "900 15px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("BOXUTCA! Válassz a jobb oldali szerviz gombokból!", VW * 0.5, VH - 30);
    } else if (g.track[p.segIdx].hasPit && p.pitStops === 0) {
      ctx.fillStyle = "rgba(2,132,199,0.9)";
      ctx.beginPath(); ctx.roundRect(VW * 0.5 - 270, VH - 52, 540, 34, 10); ctx.fill();
      ctx.fillStyle = "#f8fafc"; ctx.font = "800 14px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("BOXUTCA BEJÁRAT! Hajts jobbra a külön sávba vagy nyomd meg: [B]", VW * 0.5, VH - 30);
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

  return { start, stop, CALENDAR, getSavedRound: () => loadCareer().roundIdx };
})();
