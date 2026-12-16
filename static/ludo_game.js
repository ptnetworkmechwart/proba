// 4-Player Online Ki nevet a vegen (Ludo) with Dice Roll Effect, 2s Result Hold & Auto-Clearing Live Notice
window.LudoGame = (() => {
  const TRACK_RC = [
    // Red start (0..12)
    [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
    [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
    [0, 7], [0, 8],
    // Green start (13..25)
    [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
    [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
    [7, 14], [8, 14],
    // Yellow start (26..38)
    [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
    [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
    [14, 7], [14, 6],
    // Blue start (39..51)
    [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
    [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
    [7, 0], [6, 0],
  ];

  const START_IDX = { red: 0, green: 13, yellow: 26, blue: 39 };
  const SAFE_CELLS = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
  const COLOR_HEX = { red: "#ef4444", green: "#22c55e", yellow: "#eab308", blue: "#38bdf8" };
  const COLOR_DARK = { red: "#991b1b", green: "#14532d", yellow: "#854d0e", blue: "#0369a1" };
  const BASE_RC = {
    red: [[1.8, 1.8], [1.8, 3.8], [3.8, 1.8], [3.8, 3.8]],
    green: [[1.8, 10.8], [1.8, 12.8], [3.8, 10.8], [3.8, 12.8]],
    yellow: [[10.8, 10.8], [10.8, 12.8], [12.8, 10.8], [12.8, 12.8]],
    blue: [[10.8, 1.8], [10.8, 3.8], [12.8, 1.8], [12.8, 3.8]],
  };
  const HOME_RC = {
    red: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
    green: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
    yellow: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
    blue: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
  };
  const GOAL_RC = { red: [7, 6.2], green: [6.2, 7], yellow: [7, 7.8], blue: [7.8, 7] };

  const DICE_PIPS = {
    1: [[0.5, 0.5]],
    2: [[0.28, 0.28], [0.72, 0.72]],
    3: [[0.28, 0.28], [0.5, 0.5], [0.72, 0.72]],
    4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
    5: [[0.28, 0.28], [0.72, 0.28], [0.5, 0.5], [0.28, 0.72], [0.72, 0.72]],
    6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]],
  };

  let app = null;
  let session = null;
  let hitTargets = [];
  let localEngine = null;

  const COLOR_ORDER = ["red", "green", "yellow", "blue"];
  const COLOR_NAMES = { red: "Piros", green: "Zöld", yellow: "Sárga", blue: "Kék" };

  function makeLocalEngine(hostName) {
    const st = {
      seats: [{ color: "red", color_name: "Piros", name: hostName || "Játékos", token: "LOCAL_HOST", is_bot: false, captures: 0 }],
      pawns: { red: [-1, -1, -1, -1], green: [-1, -1, -1, -1], yellow: [-1, -1, -1, -1], blue: [-1, -1, -1, -1] },
      wrongStreak: { red: 0, green: 0, yellow: 0, blue: 0 },
      started: false,
      winner: null,
      win_reason: "",
      turnIdx: 0,
      phase: "roll",
      dice: null,
      rollSeq: 0,
      lastRolledDice: null,
      lastRolledBy: "",
      pendingTask: null,
      log: [],
      lastTaskId: null,
    };
    const legalPawns = (col, d) => {
      const out = [];
      st.pawns[col].forEach((p, idx) => {
        if (p === -1) { if (d === 6) out.push(idx); }
        else if (p + d <= 56) out.push(idx);
      });
      return out;
    };
    const advanceTurn = () => {
      st.phase = "roll";
      st.dice = null;
      st.pendingTask = null;
      if (st.seats.length > 0) st.turnIdx = (st.turnIdx + 1) % st.seats.length;
    };
    const snap = () => {
      const cur = st.seats[st.turnIdx] || st.seats[0];
      const seatsOut = st.seats.map((s) => ({
        color: s.color,
        color_name: s.color_name,
        name: s.name,
        is_bot: s.is_bot,
        captures: s.captures,
        finished: st.pawns[s.color].filter((p) => p === 56).length,
      }));
      return {
        started: st.started,
        winner: st.winner,
        win_reason: st.win_reason,
        turn_color: cur ? cur.color : "red",
        turn_name: cur ? cur.name : "",
        turn_is_bot: Boolean(cur && cur.is_bot),
        is_your_turn: Boolean(cur && !cur.is_bot),
        is_host: true,
        viewer_color: "red",
        phase: st.phase,
        dice: st.dice,
        roll_seq: st.rollSeq,
        last_rolled_dice: st.lastRolledDice,
        last_rolled_by: st.lastRolledBy,
        pending_task: st.pendingTask,
        legal_pawns: cur && !cur.is_bot && st.phase === "move" && st.dice ? legalPawns(cur.color, st.dice) : [],
        pawns: clonePawns(st.pawns),
        seats: seatsOut,
        log: st.log.slice(-6),
      };
    };
    const doMove = (col, pawnIdx) => {
      const oldP = st.pawns[col][pawnIdx];
      const newP = oldP === -1 ? 0 : oldP + st.dice;
      st.pawns[col][pawnIdx] = newP;
      let cap = false;
      if (newP >= 0 && newP <= 50) {
        const gidx = (START_IDX[col] + newP) % 52;
        if (!SAFE_CELLS.has(gidx)) {
          for (const other of st.seats) {
            if (other.color === col) continue;
            st.pawns[other.color].forEach((op, oi) => {
              if (op >= 0 && op <= 50 && ((START_IDX[other.color] + op) % 52) === gidx) {
                st.pawns[other.color][oi] = -1;
                cap = true;
                st.seats[st.turnIdx].captures += 1;
              }
            });
          }
        }
      }
      const seat = st.seats[st.turnIdx];
      if (st.pawns[col].every((p) => p === 56)) {
        st.winner = col;
        st.win_reason = `${seat.name} (${seat.color_name}) mind a 4 bábuval célba ért!`;
        st.log.push({ text: st.win_reason, kind: "good" });
        return;
      }
      if (st.dice === 6 || cap) {
        st.phase = "roll";
        st.dice = null;
        st.log.push({ text: `${seat.name} (${seat.dice === 6 ? "6-os" : "kiütés"}!) újra dobhat!`, kind: "good" });
      } else {
        st.log.push({ text: `${seat.name} lépett (${st.dice}).`, kind: "info" });
        advanceTurn();
      }
    };
    return {
      snap,
      async handle(url, body) {
        const parts = url.split("?")[0].split("/").filter(Boolean);
        const act = parts[3];
        if (act === "state") return { ok: true, state: snap() };
        if (act === "add_bot") {
          if (st.seats.length >= 4) throw new Error("A szoba megtelt.");
          const col = COLOR_ORDER[st.seats.length];
          const bn = st.seats.filter((s) => s.is_bot).length + 1;
          st.seats.push({ color: col, color_name: COLOR_NAMES[col], name: `Bot ${bn}`, token: `BOT_${bn}`, is_bot: true, captures: 0 });
          return { ok: true, state: snap() };
        }
        if (act === "start") {
          if (st.seats.length < 2) throw new Error("Adj hozzá legalább 1 Botot!");
          st.started = true; st.phase = "roll"; st.turnIdx = 0;
          return { ok: true, state: snap() };
        }
        if (act === "rematch") {
          for (const c of COLOR_ORDER) { st.pawns[c] = [-1, -1, -1, -1]; st.wrongStreak[c] = 0; }
          st.seats.forEach((s) => { s.captures = 0; });
          st.winner = null; st.win_reason = ""; st.started = true; st.turnIdx = 0; st.phase = "roll"; st.dice = null;
          return { ok: true, state: snap() };
        }
        if (act === "roll") {
          const seat = st.seats[st.turnIdx];
          const d = 1 + Math.floor(Math.random() * 6);
          st.dice = d; st.rollSeq += 1; st.lastRolledDice = d; st.lastRolledBy = seat.name;
          st.pendingTask = await app.drawTask("mixed", st.lastTaskId);
          st.lastTaskId = st.pendingTask.id;
          st.phase = "task";
          st.log.push({ text: `${seat.name} dobott: ${d} — feladat megoldása szükséges.`, kind: "info" });
          return { ok: true, state: snap() };
        }
        if (act === "submit_task") {
          const seat = st.seats[st.turnIdx];
          const tid = st.pendingTask.id;
          const res = await app.checkTask(tid, body.submission);
          st.pendingTask = null;
          if (!res.correct) {
            st.wrongStreak[seat.color] += 1;
            const msg = `${seat.name} elrontotta (${st.wrongStreak[seat.color]}. hiba), nem léphet.`;
            st.log.push({ text: msg, kind: "bad" });
            advanceTurn();
            return { ok: true, correct: false, explanation: res.explanation, message: msg, state: snap() };
          }
          st.wrongStreak[seat.color] = 0;
          const leg = legalPawns(seat.color, st.dice);
          if (!leg.length) {
            const msg = `${seat.name} megoldotta, de a(z) ${st.dice}-ossal nincs léphető bábu.`;
            st.log.push({ text: msg, kind: "info" });
            advanceTurn();
            return { ok: true, correct: true, auto_passed: true, explanation: res.explanation, message: msg, state: snap() };
          }
          st.phase = "move";
          return { ok: true, correct: true, explanation: res.explanation, legal_pawns: leg, state: snap() };
        }
        if (act === "move") {
          const seat = st.seats[st.turnIdx];
          doMove(seat.color, body.pawn);
          return { ok: true, state: snap() };
        }
        if (act === "bot_step") {
          const seat = st.seats[st.turnIdx];
          if (!seat || !seat.is_bot || st.winner) return { ok: true, state: snap() };
          if (st.phase === "roll") {
            const d = 1 + Math.floor(Math.random() * 6);
            st.dice = d; st.rollSeq += 1; st.lastRolledDice = d; st.lastRolledBy = seat.name;
            const leg = legalPawns(seat.color, d);
            if (!leg.length) {
              st.log.push({ text: `${seat.name} dobott: ${d} (nincs lépés).`, kind: "info" });
              advanceTurn();
            } else {
              st.phase = "move";
              st.log.push({ text: `${seat.name} dobott: ${d}`, kind: "info" });
            }
          } else if (st.phase === "move") {
            const leg = legalPawns(seat.color, st.dice);
            if (leg.length) doMove(seat.color, leg[Math.floor(Math.random() * leg.length)]);
            else advanceTurn();
          }
          return { ok: true, state: snap() };
        }
        return { ok: true, state: snap() };
      },
    };
  }

  async function api(url, body = null) {
    if (localEngine) return await localEngine.handle(url, body);
    const opts = body
      ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
      : { method: "GET" };
    const resp = await fetch(url, opts);
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || data.ok === false) {
      throw new Error(data.error || data.message || `HTTP ${resp.status}`);
    }
    return data;
  }

  function pawnRC(color, idx, prog) {
    if (prog === -1) return BASE_RC[color][idx];
    if (prog >= 0 && prog <= 50) return TRACK_RC[(START_IDX[color] + prog) % 52];
    if (prog >= 51 && prog <= 55) return HOME_RC[color][prog - 51];
    return GOAL_RC[color];
  }

  function clonePawns(src) {
    const out = {};
    for (const [k, v] of Object.entries(src || {})) out[k] = [...v];
    return out;
  }

  function showLiveFeed(text, kind = "info") {
    const el = document.getElementById("ludo-live-feed");
    if (!el || !session || !text) return;
    el.textContent = text;
    el.style.borderColor = kind === "good" ? "#4ade80" : kind === "bad" ? "#f87171" : "#fbbf24";
    el.style.color = kind === "good" ? "#bbf7d0" : kind === "bad" ? "#fecaca" : "#fef08a";
    el.classList.remove("hidden");
    if (session.feedTimer) clearTimeout(session.feedTimer);
    session.feedTimer = setTimeout(() => {
      const box = document.getElementById("ludo-live-feed");
      if (box) box.classList.add("hidden");
    }, 3600);
  }

  function start(opts, appHooks) {
    stop();
    app = appHooks;
    if (opts && opts.isLocal) {
      localEngine = makeLocalEngine(opts.hostName);
      opts = { code: "HELYI", token: "LOCAL_HOST", state: localEngine.snap() };
    }
    session = {
      code: opts.code,
      token: opts.token,
      state: opts.state,
      displayPawns: clonePawns(opts.state.pawns),
      hopQueue: [],
      activeHop: null,
      diceAnim: null, // { rollSeq, targetVal, roller, startMs, rollMs: 800, holdMs: 2000, done }
      lastRollSeq: opts.state.roll_seq || 0,
      completedRollSeq: opts.state.roll_seq || 0,
      rollingPending: false,
      lastLogText: "",
      feedTimer: null,
      es: null,
      pollTimer: null,
      botTimer: null,
      rafId: null,
      taskShownKey: null,
    };

    const feed = document.getElementById("ludo-live-feed");
    if (feed) feed.classList.add("hidden");

    const cv = document.getElementById("ludo-canvas");
    if (cv) cv.onclick = onCanvasClick;

    document.getElementById("ludo-copy-btn").onclick = () => {
      if (!session) return;
      if (navigator.clipboard) navigator.clipboard.writeText(session.code).catch(() => {});
      app.showToast(`Szobakód másolva: ${session.code}`, "good", 2000);
    };
    document.getElementById("ludo-add-bot-btn").onclick = addBot;
    document.getElementById("ludo-start-btn").onclick = startGame;
    document.getElementById("ludo-roll-btn").onclick = rollDice;
    document.getElementById("ludo-rematch-btn").onclick = rematchGame;

    connectLive();
    applyState(opts.state);
    animLoop(performance.now());
  }

  function startLocal(hostName, appHooks) {
    start({ isLocal: true, hostName }, appHooks);
  }

  function stop() {
    if (!session) return;
    if (session.es) session.es.close();
    if (session.pollTimer) clearInterval(session.pollTimer);
    if (session.botTimer) clearTimeout(session.botTimer);
    if (session.feedTimer) clearTimeout(session.feedTimer);
    if (session.rafId) cancelAnimationFrame(session.rafId);
    const cv = document.getElementById("ludo-canvas");
    if (cv) cv.onclick = null;
    session = null;
    localEngine = null;
  }

  function connectLive() {
    if (!session || localEngine) return;
    const url = `/api/ludo/${session.code}/events?token=${encodeURIComponent(session.token)}`;
    try {
      const es = new EventSource(url);
      es.onmessage = (ev) => {
        if (!session) return;
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === "state" && msg.state) applyState(msg.state);
        } catch {}
      };
      session.es = es;
    } catch {}

    session.pollTimer = setInterval(async () => {
      if (!session) return;
      try {
        const res = await api(`/api/ludo/${session.code}/state?token=${encodeURIComponent(session.token)}`);
        if (res.state) applyState(res.state);
      } catch {}
    }, 2200);
  }

  async function addBot() {
    if (!session) return;
    try {
      const res = await api(`/api/ludo/${session.code}/add_bot`, { token: session.token });
      if (res.state) applyState(res.state);
    } catch (e) { app.showToast(e.message, "bad"); }
  }

  async function startGame() {
    if (!session) return;
    try {
      const res = await api(`/api/ludo/${session.code}/start`, { token: session.token });
      if (res.state) applyState(res.state);
    } catch (e) { app.showToast(e.message, "bad"); }
  }

  async function rematchGame() {
    if (!session) return;
    try {
      const res = await api(`/api/ludo/${session.code}/rematch`, { token: session.token });
      if (res.state) applyState(res.state);
    } catch (e) { app.showToast(e.message, "bad"); }
  }

  async function rollDice() {
    if (!session || session.rollingPending || isBusyAnimating()) return;
    session.rollingPending = true;
    updateUIControls();
    try {
      const res = await api(`/api/ludo/${session.code}/roll`, { token: session.token });
      if (res.state) applyState(res.state);
    } catch (e) {
      app.showToast(e.message, "bad");
    } finally {
      if (session) {
        session.rollingPending = false;
        updateUIControls();
      }
    }
  }

  async function movePawn(pawnIdx) {
    if (!session || isBusyAnimating()) return;
    try {
      const res = await api(`/api/ludo/${session.code}/move`, { token: session.token, pawn: pawnIdx });
      if (res.state) applyState(res.state);
    } catch (e) { app.showToast(e.message, "bad"); }
  }

  function isBusyAnimating() {
    if (!session) return false;
    const st = session.state;
    const waitingForRollAnim = Boolean(st && st.roll_seq && st.phase === "task" && session.completedRollSeq !== st.roll_seq);
    return Boolean(session.activeHop || session.hopQueue.length > 0 || (session.diceAnim && !session.diceAnim.done) || waitingForRollAnim);
  }

  function onCanvasClick(ev) {
    if (!session || !session.state || session.state.phase !== "move" || !session.state.is_your_turn) return;
    if (isBusyAnimating()) return;
    const cv = document.getElementById("ludo-canvas");
    const rect = cv.getBoundingClientRect();
    const sx = (ev.clientX - rect.left) * (cv.width / rect.width);
    const sy = (ev.clientY - rect.top) * (cv.height / rect.height);
    for (const h of hitTargets) {
      if (Math.hypot(sx - h.x, sy - h.y) <= h.r + 8) {
        movePawn(h.pawnIdx);
        return;
      }
    }
  }

  function enqueuePawnDiffs(targetPawns) {
    if (!session) return;
    const cur = session.displayPawns;
    const queuedMap = {};
    for (const h of session.hopQueue) queuedMap[`${h.col}_${h.idx}`] = h.toProg;
    if (session.activeHop) queuedMap[`${session.activeHop.col}_${session.activeHop.idx}`] = session.activeHop.toProg;

    const returns = [];
    for (const [col, targetArr] of Object.entries(targetPawns || {})) {
      if (!cur[col]) cur[col] = [...targetArr];
      for (let idx = 0; idx < targetArr.length; idx++) {
        const expectedNow = (`${col}_${idx}` in queuedMap) ? queuedMap[`${col}_${idx}`] : cur[col][idx];
        const tgt = targetArr[idx];
        if (expectedNow === tgt) continue;

        if (tgt > expectedNow) {
          let step = expectedNow;
          if (step === -1) {
            session.hopQueue.push({ col, idx, fromProg: -1, toProg: 0, isReturn: false });
            step = 0;
          }
          while (step < tgt) {
            session.hopQueue.push({ col, idx, fromProg: step, toProg: step + 1, isReturn: false });
            step += 1;
          }
        } else {
          returns.push({ col, idx, fromProg: expectedNow, toProg: tgt, isReturn: true });
        }
      }
    }
    for (const r of returns) session.hopQueue.push(r);
  }

  function maybeOpenTaskAndScheduleBot() {
    if (!session || !session.state) return;
    const st = session.state;
    if (isBusyAnimating()) return;

    if (st.is_your_turn && st.phase === "task" && st.pending_task && session.completedRollSeq === st.roll_seq) {
      const key = `${st.turn_color}_${st.pending_task.id}_${st.roll_seq}`;
      if (session.taskShownKey !== key && !app.isModalOpen()) {
        session.taskShownKey = key;
        app.openTaskModal(
          st.pending_task,
          `DOBTÁL: ${st.dice} — Oldd meg a lépéshez!`,
          async (sub) => {
            try {
              const res = await api(`/api/ludo/${session.code}/submit_task`, { token: session.token, submission: sub });
              app.closeTaskModal(true);
              if (res.correct) {
                app.playSfx("good");
                if (res.auto_passed) app.showToast(res.message, "good", 2800);
                else app.showToast(`Helyes! Válaszd ki, melyik bábuval lépsz (${st.dice} lépés)!`, "good", 2600);
              } else {
                app.playSfx("bad");
                app.showToast(`${res.message} (${res.explanation})`, "bad", 4500);
              }
              if (res.state) applyState(res.state);
            } catch (e) {
              app.closeTaskModal(true);
              app.showToast(e.message, "bad");
            }
          },
          () => {
            app.showToast("Dobás után oldd meg a feladatot a lépéshez!", "bad", 2000);
          }
        );
      }
    }

    if (session.botTimer) { clearTimeout(session.botTimer); session.botTimer = null; }
    if (st.started && !st.winner && st.turn_is_bot && st.is_host && !app.isModalOpen()) {
      const delay = st.phase === "roll" ? 1050 : 650;
      session.botTimer = setTimeout(async () => {
        if (!session || isBusyAnimating()) return;
        try {
          const res = await api(`/api/ludo/${session.code}/bot_step`, { token: session.token });
          if (res.state) applyState(res.state);
        } catch {}
      }, delay);
    }
  }

  function applyState(st) {
    if (!session || !st) return;
    session.state = st;

    // Unbreakable rule: ANY new roll_seq (or un-animated roll_seq in task phase) MUST play 800ms roll + 2000ms hold FIRST!
    const seq = st.roll_seq || 0;
    if (seq < session.lastRollSeq) {
      session.lastRollSeq = 0;
      session.completedRollSeq = 0;
    }
    const needsAnim =
      (seq > session.lastRollSeq && st.last_rolled_dice) ||
      (st.phase === "task" && seq > 0 && session.completedRollSeq !== seq && (!session.diceAnim || session.diceAnim.rollSeq !== seq));

    if (needsAnim && st.last_rolled_dice) {
      session.lastRollSeq = seq;
      session.diceAnim = {
        rollSeq: seq,
        targetVal: st.last_rolled_dice,
        roller: st.last_rolled_by || "",
        startMs: performance.now(),
        rollMs: 800,
        holdMs: 2000,
        done: false,
      };
      app.playSfx("shoot");
      showLiveFeed(`${st.last_rolled_by || "Játékos"} dobott: ${st.last_rolled_dice}`, "info");
    }

    // Show ONLY the single latest ephemeral event (no stacking log!) and auto-clear it
    const logs = st.log || [];
    if (logs.length > 0) {
      const latest = logs[logs.length - 1];
      if (latest.text && latest.text !== session.lastLogText) {
        session.lastLogText = latest.text;
        showLiveFeed(latest.text, latest.kind || "info");
      }
    }

    enqueuePawnDiffs(st.pawns);

    document.getElementById("ludo-room-code").textContent = `Szobakód: ${session.code}`;
    document.getElementById("ludo-seats-badge").textContent = `Játékosok: ${st.seats.length} / 4`;

    const lobbyBox = document.getElementById("ludo-lobby-box");
    lobbyBox.classList.toggle("hidden", st.started);
    document.getElementById("ludo-add-bot-btn").classList.toggle("hidden", !st.is_host || st.seats.length >= 4);
    document.getElementById("ludo-start-btn").classList.toggle("hidden", !st.is_host);

    updateUIControls();
    maybeOpenTaskAndScheduleBot();
  }

  function updateUIControls() {
    if (!session || !session.state) return;
    const st = session.state;
    const busy = isBusyAnimating();
    const anim = session.diceAnim;
    const now = performance.now();

    const banner = document.getElementById("ludo-turn-banner");
    if (!st.started) {
      banner.className = "turn-banner";
      banner.textContent = `Várakozás játékosokra (${st.seats.length}/4) — Szobakód: ${session.code}`;
    } else if (st.winner) {
      banner.className = "turn-banner bonus";
      banner.textContent = st.win_reason;
    } else {
      let phaseTxt = "";
      if (anim && !anim.done) {
        const el = now - anim.startMs;
        phaseTxt = el < anim.rollMs ? "Kocka pörög..." : `Dobás eredménye: ${anim.targetVal} (várj 2 mp)...`;
      } else if (busy) {
        phaseTxt = "Bábu lépked...";
      } else if (st.phase === "roll") {
        phaseTxt = "Dobás várható";
      } else if (st.phase === "task") {
        phaseTxt = `Dobás: ${st.dice} — Feladat megoldása...`;
      } else {
        phaseTxt = `Dobás: ${st.dice} — Válassz bábut!`;
      }
      banner.className = `turn-banner ${st.is_your_turn ? "p1" : "p2"}`;
      banner.textContent = `${st.turn_name}${st.is_your_turn ? " (TE JÖSSZ)" : ""} · ${phaseTxt}`;
    }

    const rollBtn = document.getElementById("ludo-roll-btn");
    rollBtn.disabled = session.rollingPending || busy || !(st.started && !st.winner && st.is_your_turn && st.phase === "roll");

    const bigNumEl = document.getElementById("ludo-dice-big");
    if (bigNumEl) {
      if (anim && !anim.done && (now - anim.startMs) < anim.rollMs) {
        bigNumEl.textContent = "?";
      } else if (st.last_rolled_dice) {
        bigNumEl.textContent = String(st.last_rolled_dice);
      } else {
        bigNumEl.textContent = "-";
      }
    }

    const mvBox = document.getElementById("ludo-move-btns");
    mvBox.innerHTML = "";
    if (!busy && st.started && !st.winner && st.is_your_turn && st.phase === "move" && st.legal_pawns.length) {
      for (const idx of st.legal_pawns) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "btn good sm";
        const prog = st.pawns[st.viewer_color][idx];
        b.textContent = prog === -1 ? `${idx + 1}. bábu (Kilépés)` : `${idx + 1}. bábu (+${st.dice})`;
        b.onclick = () => movePawn(idx);
        mvBox.appendChild(b);
      }
    }

    const pBox = document.getElementById("ludo-players");
    pBox.innerHTML = st.seats.map((s) => {
      const act = st.started && !st.winner && st.turn_color === s.color;
      return `<div class="player-row ${act ? "active" : ""}">
        <div><strong style="color:${COLOR_HEX[s.color]};">${s.color_name}: ${s.name}</strong>
        <div style="font-size:12px; color:var(--mut);">Célban: ${s.finished}/4 · Kiütések: ${s.captures}</div></div>
        <span class="badge">${s.is_bot ? "Bot" : (s.color === st.viewer_color ? "Te" : "Online")}</span>
      </div>`;
    }).join("");

    const winBox = document.getElementById("ludo-win-box");
    winBox.classList.toggle("hidden", !st.winner);
    if (st.winner) {
      document.getElementById("ludo-win-title").textContent = "JÁTÉK VÉGE!";
      document.getElementById("ludo-win-reason").textContent = st.win_reason;
      document.getElementById("ludo-rematch-btn").classList.toggle("hidden", !st.is_host);
    }
  }

  function animLoop(now) {
    if (!session) return;

    let stateChanged = false;

    if (session.diceAnim && !session.diceAnim.done) {
      const el = now - session.diceAnim.startMs;
      if (el >= session.diceAnim.rollMs && !session.diceAnim.landedSfx) {
        session.diceAnim.landedSfx = true;
        app.playSfx("good");
        stateChanged = true;
      }
      if (el >= session.diceAnim.rollMs + session.diceAnim.holdMs) {
        session.diceAnim.done = true;
        session.completedRollSeq = session.diceAnim.rollSeq;
        stateChanged = true;
      }
    }

    if (!session.activeHop && session.hopQueue.length > 0 && !(session.diceAnim && !session.diceAnim.done)) {
      const nxt = session.hopQueue.shift();
      session.activeHop = { ...nxt, startMs: now, durMs: nxt.isReturn ? 320 : 240 };
      app.playSfx(nxt.isReturn ? "bad" : "shoot");
      stateChanged = true;
    }

    if (session.activeHop) {
      const t = (now - session.activeHop.startMs) / session.activeHop.durMs;
      if (t >= 1) {
        const h = session.activeHop;
        if (!session.displayPawns[h.col]) session.displayPawns[h.col] = [-1, -1, -1, -1];
        session.displayPawns[h.col][h.idx] = h.toProg;
        session.activeHop = null;
        stateChanged = true;
      }
    }

    if (stateChanged) {
      updateUIControls();
      maybeOpenTaskAndScheduleBot();
    }

    drawDiceWidget(now);
    drawBoard(now);
    session.rafId = requestAnimationFrame(animLoop);
  }

  function drawDieFace(ctx, cx, cy, size, val, rot = 0, scale = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.scale(scale, scale);

    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-size / 2, -size / 2, size, size, size * 0.2);
    ctx.fill();
    ctx.stroke();

    const pips = DICE_PIPS[val] || DICE_PIPS[1];
    ctx.fillStyle = val === 6 ? "#dc2626" : "#0f172a";
    for (const [px, py] of pips) {
      ctx.beginPath();
      ctx.arc((px - 0.5) * size, (py - 0.5) * size, size * 0.095, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDiceWidget(now) {
    const cv = document.getElementById("ludo-dice-canvas");
    if (!cv || !session || !session.state) return;
    const ctx = cv.getContext("2d");
    const W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);

    const anim = session.diceAnim;
    let val = session.state.last_rolled_dice || 1;
    let rot = 0;
    let scale = 1;

    if (anim && !anim.done) {
      const el = now - anim.startMs;
      if (el < anim.rollMs) {
        const p = el / anim.rollMs;
        val = (Math.floor(p * 14) % 6) + 1;
        rot = Math.sin(p * Math.PI * 6) * 0.38;
        scale = 1 + Math.sin(p * Math.PI) * 0.22;
      } else {
        val = anim.targetVal;
      }
    }

    drawDieFace(ctx, W / 2, H / 2, 46, val, rot, scale);
  }

  function drawStar(ctx, cx, cy, r, fill) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : r * 0.42;
      const x = cx + Math.cos(ang) * rad;
      const y = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function drawBoard(now) {
    const cv = document.getElementById("ludo-canvas");
    if (!cv || !session || !session.state) return;
    const ctx = cv.getContext("2d");
    const S = cv.width;
    const cell = S / 15;
    const st = session.state;
    const busy = isBusyAnimating();

    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, S, S);

    const yards = [
      { r: 0, c: 0, col: COLOR_HEX.red },
      { r: 0, c: 9, col: COLOR_HEX.green },
      { r: 9, c: 9, col: COLOR_HEX.yellow },
      { r: 9, c: 0, col: COLOR_HEX.blue },
    ];
    for (const y of yards) {
      ctx.fillStyle = y.col;
      ctx.fillRect(y.c * cell, y.r * cell, 6 * cell, 6 * cell);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect((y.c + 0.85) * cell, (y.r + 0.85) * cell, 4.3 * cell, 4.3 * cell);
    }

    for (let i = 0; i < TRACK_RC.length; i++) {
      const [r, c] = TRACK_RC[i];
      let bg = "#ffffff";
      if (i === 0) bg = COLOR_HEX.red;
      else if (i === 13) bg = COLOR_HEX.green;
      else if (i === 26) bg = COLOR_HEX.yellow;
      else if (i === 39) bg = COLOR_HEX.blue;
      else if (SAFE_CELLS.has(i)) bg = "#e2e8f0";
      ctx.fillStyle = bg;
      ctx.fillRect(c * cell, r * cell, cell, cell);
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(c * cell, r * cell, cell, cell);
      if (SAFE_CELLS.has(i)) {
        drawStar(ctx, (c + 0.5) * cell, (r + 0.5) * cell, cell * 0.28, i % 13 === 0 ? "rgba(255,255,255,0.65)" : "#64748b");
      }
    }

    for (const [col, cells] of Object.entries(HOME_RC)) {
      for (const [r, c] of cells) {
        ctx.fillStyle = COLOR_HEX[col];
        ctx.fillRect(c * cell, r * cell, cell, cell);
        ctx.strokeStyle = "rgba(15,23,42,0.35)";
        ctx.strokeRect(c * cell, r * cell, cell, cell);
      }
    }

    const cx0 = 6 * cell, cy0 = 6 * cell, cw = 3 * cell, midX = 7.5 * cell, midY = 7.5 * cell;
    const tris = [
      { pts: [[cx0, cy0], [cx0, cy0 + cw], [midX, midY]], col: COLOR_HEX.red },
      { pts: [[cx0, cy0], [cx0 + cw, cy0], [midX, midY]], col: COLOR_HEX.green },
      { pts: [[cx0 + cw, cy0], [cx0 + cw, cy0 + cw], [midX, midY]], col: COLOR_HEX.yellow },
      { pts: [[cx0, cy0 + cw], [cx0 + cw, cy0 + cw], [midX, midY]], col: COLOR_HEX.blue },
    ];
    for (const tr of tris) {
      ctx.beginPath();
      ctx.moveTo(tr.pts[0][0], tr.pts[0][1]);
      ctx.lineTo(tr.pts[1][0], tr.pts[1][1]);
      ctx.lineTo(tr.pts[2][0], tr.pts[2][1]);
      ctx.closePath();
      ctx.fillStyle = tr.col;
      ctx.fill();
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    for (const [col, spots] of Object.entries(BASE_RC)) {
      for (const [r, c] of spots) {
        ctx.beginPath();
        ctx.arc((c + 0.5) * cell, (r + 0.5) * cell, cell * 0.48, 0, Math.PI * 2);
        ctx.fillStyle = COLOR_HEX[col];
        ctx.globalAlpha = 0.25;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = COLOR_HEX[col];
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    const cellGroups = {};
    const hop = session.activeHop;
    for (const seat of st.seats) {
      const col = seat.color;
      const arr = session.displayPawns[col] || [-1, -1, -1, -1];
      arr.forEach((prog, idx) => {
        if (hop && hop.col === col && hop.idx === idx) return;
        const [r, c] = pawnRC(col, idx, prog);
        const key = `${r.toFixed(1)},${c.toFixed(1)}`;
        if (!cellGroups[key]) cellGroups[key] = [];
        cellGroups[key].push({ col, idx, prog, r, c });
      });
    }

    hitTargets = [];
    for (const group of Object.values(cellGroups)) {
      const n = group.length;
      group.forEach((p, gi) => {
        const ang = n > 1 ? (gi / n) * Math.PI * 2 : 0;
        const off = n > 1 ? cell * 0.19 : 0;
        const px = (p.c + 0.5) * cell + Math.cos(ang) * off;
        const py = (p.r + 0.5) * cell + Math.sin(ang) * off;
        const isLegal = !busy && st.is_your_turn && st.phase === "move" && p.col === st.viewer_color && st.legal_pawns.includes(p.idx);
        const rad = n > 1 ? cell * 0.27 : cell * 0.34;

        if (isLegal) {
          const pulse = 5 + Math.sin(now * 0.008) * 2.5;
          ctx.beginPath();
          ctx.arc(px, py, rad + pulse, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(15, 23, 42, 0.25)";
          ctx.fill();
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 3.5;
          ctx.stroke();
          hitTargets.push({ x: px, y: py, r: rad + 8, pawnIdx: p.idx });
        }

        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fillStyle = COLOR_HEX[p.col];
        ctx.fill();
        ctx.strokeStyle = COLOR_DARK[p.col];
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = `900 ${Math.max(11, Math.round(rad * 0.9))}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(p.idx + 1), px, py + 1);
      });
    }

    if (hop) {
      const t = Math.min(1, Math.max(0, (now - hop.startMs) / hop.durMs));
      const [r0, c0] = pawnRC(hop.col, hop.idx, hop.fromProg);
      const [r1, c1] = pawnRC(hop.col, hop.idx, hop.toProg);
      const r = r0 + (r1 - r0) * t;
      const c = c0 + (c1 - c0) * t;
      const arc = Math.sin(t * Math.PI) * (hop.isReturn ? 24 : 15);
      const px = (c + 0.5) * cell;
      const py = (r + 0.5) * cell - arc;
      const rad = cell * 0.36;

      ctx.beginPath();
      ctx.ellipse((c + 0.5) * cell, (r + 0.5) * cell + 6, rad * 0.8, rad * 0.35, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fillStyle = COLOR_HEX[hop.col];
      ctx.fill();
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = `900 ${Math.max(12, Math.round(rad * 0.95))}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(hop.idx + 1), px, py + 1);
    }

    // Center Rolling Die -> 2s Clear Number Hold Overlay
    if (session.diceAnim && !session.diceAnim.done) {
      const anim = session.diceAnim;
      const el = now - anim.startMs;
      const rolling = el < anim.rollMs;
      const showVal = rolling ? ((Math.floor((el / anim.rollMs) * 14)) % 6) + 1 : anim.targetVal;
      const rot = rolling ? Math.sin((el / anim.rollMs) * Math.PI * 6) * 0.35 : 0;

      ctx.fillStyle = "rgba(8, 19, 28, 0.88)";
      ctx.beginPath();
      ctx.roundRect(S * 0.5 - 155, S * 0.5 - 88, 310, 176, 22);
      ctx.fill();
      ctx.strokeStyle = rolling ? "#38bdf8" : "#4ade80";
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "800 16px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        rolling ? `${anim.roller || "Játékos"} dob...` : `${anim.roller || "Játékos"} dobott:`,
        S * 0.5,
        S * 0.5 - 54
      );

      drawDieFace(ctx, S * 0.5 - 48, S * 0.5 + 14, 72, showVal, rot, 1);

      ctx.fillStyle = "#fde047";
      ctx.font = "900 72px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(showVal), S * 0.5 + 56, S * 0.5 + 22);

      // Visual 2-second countdown bar while showing the rolled number
      if (!rolling) {
        const leftFrac = Math.max(0, 1 - (el - anim.rollMs) / anim.holdMs);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(S * 0.5 - 120, S * 0.5 + 68, 240, 8);
        ctx.fillStyle = "#4ade80";
        ctx.fillRect(S * 0.5 - 120, S * 0.5 + 68, 240 * leftFrac, 8);
      }
    }
  }

  return { start, startLocal, stop };
})();
