// 1-PC 2-Player (Hotseat) & vs-Bot Winter Task-Gated Chess
window.LocalChess = (() => {
  const PIECE_VALUES = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 1000 };
  const PIECE_NAMES = { K: "Király", Q: "Vezér", R: "Bástya", B: "Futó", N: "Huszár", P: "Gyalog" };

  function pieceSvg(ch) {
    const isW = ch === ch.toUpperCase();
    const fill = isW ? "#f8fafc" : "#1e293b";
    const stroke = isW ? "#0f172a" : "#e2e8f0";
    const k = ch.toUpperCase();
    let body = "";
    if (k === "P") {
      body = `<circle cx="20" cy="12" r="5"/><path d="M14 27c1-6 3-9 6-9s5 3 6 9z"/><rect x="10" y="29" width="20" height="5" rx="2"/>`;
    } else if (k === "R") {
      body = `<path d="M11 8h4v4h3V8h4v4h3V8h4v7l-3 3v11H14V18l-3-3z"/><rect x="9" y="30" width="22" height="5" rx="2"/>`;
    } else if (k === "N") {
      body = `<path d="M13 30V21c0-5 2-9 5-12l-2-3 5 1c4 1 7 4 8 9l-5 2c1 4 1 8 2 12z"/><rect x="9" y="30" width="22" height="5" rx="2"/>`;
    } else if (k === "B") {
      body = `<circle cx="20" cy="7" r="2.5"/><path d="M20 10c-5 4-6 10-4 19h8c2-9 1-15-4-19zm-3 7l6-3"/><rect x="10" y="30" width="20" height="5" rx="2"/>`;
    } else if (k === "Q") {
      body = `<path d="M8 12l5 9 4-11 3 11 3-11 4 11 5-9-3 17H11z"/><rect x="9" y="30" width="22" height="5" rx="2"/>`;
    } else {
      body = `<path d="M18 5h4v4h4v3h-4v3h-4v-3h-4V9h4z"/><path d="M12 16h16l-2 13H14z"/><rect x="9" y="30" width="22" height="5" rx="2"/>`;
    }
    return `<svg viewBox="0 0 40 40" width="84%" height="84%" style="display:block; margin:auto;"><g fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round">${body}</g></svg>`;
  }

  let g = null;
  let clockTimer = null;
  let botTimer = null;
  let app = null;

  function pCol(ch) {
    if (!ch) return null;
    return ch === ch.toUpperCase() ? "w" : "b";
  }

  function makeBoard(variant) {
    if (variant === "8x8") {
      return [
        ["r", "n", "b", "q", "k", "b", "n", "r"],
        Array(8).fill("p"),
        Array(8).fill(""),
        Array(8).fill(""),
        Array(8).fill(""),
        Array(8).fill(""),
        Array(8).fill("P"),
        ["R", "N", "B", "Q", "K", "B", "N", "R"],
      ];
    }
    return [
      ["r", "n", "q", "k", "b", "r"],
      Array(6).fill("p"),
      Array(6).fill(""),
      Array(6).fill(""),
      Array(6).fill("P"),
      ["R", "N", "Q", "K", "B", "R"],
    ];
  }

  function inBounds(r, c) {
    return r >= 0 && r < g.size && c >= 0 && c < g.size;
  }

  function rawMoves(r, c, includeCastle = true) {
    const ch = g.board[r][c];
    if (!ch) return [];
    const col = pCol(ch);
    const enemy = col === "w" ? "b" : "w";
    const kind = ch.toUpperCase();
    const out = [];

    if (kind === "P") {
      const dr = col === "w" ? -1 : 1;
      const nr = r + dr;
      if (inBounds(nr, c) && g.board[nr][c] === "") {
        out.push([nr, c]);
        const home = col === "w" ? 6 : 1;
        if (g.variant === "8x8" && r === home && g.board[r + 2 * dr][c] === "") {
          out.push([r + 2 * dr, c]);
        }
      }
      for (const dc of [-1, 1]) {
        const nc = c + dc;
        if (inBounds(nr, nc)) {
          const t = g.board[nr][nc];
          if ((t && pCol(t) === enemy) || (g.ep && g.ep[0] === nr && g.ep[1] === nc)) {
            out.push([nr, nc]);
          }
        }
      }
    } else if (kind === "N") {
      for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
        const nr = r + dr, nc = c + dc;
        if (inBounds(nr, nc) && pCol(g.board[nr][nc]) !== col) out.push([nr, nc]);
      }
    } else if (kind === "B" || kind === "R" || kind === "Q") {
      const dirs = [];
      if (kind !== "R") dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      if (kind !== "B") dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
      for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        while (inBounds(nr, nc)) {
          const t = g.board[nr][nc];
          if (!t) out.push([nr, nc]);
          else {
            if (pCol(t) === enemy) out.push([nr, nc]);
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
    } else if (kind === "K") {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr, nc = c + dc;
          if (inBounds(nr, nc) && pCol(g.board[nr][nc]) !== col) out.push([nr, nc]);
        }
      }
      if (includeCastle && g.variant === "8x8" && !isInCheck(col)) {
        const row = col === "w" ? 7 : 0;
        if (r === row && c === 4) {
          if (g.castling[col + "K"] && !g.board[row][5] && !g.board[row][6] && g.board[row][7].toUpperCase() === "R") {
            if (!isAttacked(row, 5, enemy) && !isAttacked(row, 6, enemy)) out.push([row, 6]);
          }
          if (g.castling[col + "Q"] && !g.board[row][3] && !g.board[row][2] && !g.board[row][1] && g.board[row][0].toUpperCase() === "R") {
            if (!isAttacked(row, 3, enemy) && !isAttacked(row, 2, enemy)) out.push([row, 2]);
          }
        }
      }
    }
    return out;
  }

  function isAttacked(tr, tc, byCol) {
    for (let r = 0; r < g.size; r++) {
      for (let c = 0; c < g.size; c++) {
        const ch = g.board[r][c];
        if (ch && pCol(ch) === byCol) {
          if (ch.toUpperCase() === "P") {
            const dr = byCol === "w" ? -1 : 1;
            if (tr === r + dr && Math.abs(tc - c) === 1) return true;
          } else {
            if (rawMoves(r, c, false).some(([mr, mc]) => mr === tr && mc === tc)) return true;
          }
        }
      }
    }
    return false;
  }

  function isInCheck(col) {
    const tgt = col === "w" ? "K" : "k";
    for (let r = 0; r < g.size; r++) {
      for (let c = 0; c < g.size; c++) {
        if (g.board[r][c] === tgt) return isAttacked(r, c, col === "w" ? "b" : "w");
      }
    }
    return false;
  }

  function allLegalMoves(col) {
    const map = {};
    for (let r = 0; r < g.size; r++) {
      for (let c = 0; c < g.size; c++) {
        if (pCol(g.board[r][c]) === col) {
          const m = rawMoves(r, c);
          if (m.length) map[`${r},${c}`] = m;
        }
      }
    }
    return map;
  }

  function coordLabel(r, c) {
    return `${String.fromCharCode(97 + c)}${g.size - r}`;
  }

  function fmtClock(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r < 10 ? "0" : ""}${r}`;
  }

  function execMove(fr, fc, tr, tc) {
    const ch = g.board[fr][fc];
    const col = pCol(ch);
    let cap = g.board[tr][tc];
    if (ch.toUpperCase() === "P" && g.ep && g.ep[0] === tr && g.ep[1] === tc && !cap) {
      cap = g.board[fr][tc];
      g.board[fr][tc] = "";
    }
    g.ep = ch.toUpperCase() === "P" && Math.abs(tr - fr) === 2 ? [(fr + tr) >> 1, fc] : null;
    if (ch.toUpperCase() === "K" && Math.abs(tc - fc) === 2 && g.variant === "8x8") {
      if (tc === 6) { g.board[fr][5] = g.board[fr][7]; g.board[fr][7] = ""; }
      else if (tc === 2) { g.board[fr][3] = g.board[fr][0]; g.board[fr][0] = ""; }
    }
    if (g.variant === "8x8") {
      if (ch === "K") { g.castling.wK = false; g.castling.wQ = false; }
      if (ch === "k") { g.castling.bK = false; g.castling.bQ = false; }
    }
    let moved = ch;
    if (ch === "P" && tr === 0) moved = "Q";
    if (ch === "p" && tr === g.size - 1) moved = "q";
    g.board[tr][tc] = moved;
    g.board[fr][fc] = "";
    if (cap) g.captured[col].push(cap);
    g.lastMove = { from: [fr, fc], to: [tr, tc] };
    return cap;
  }

  function start(opts, appHooks) {
    stop();
    app = appHooks;
    const variant = opts.variant === "8x8" ? "8x8" : "6x6";
    const timeLimit = Number(opts.clock || 0);
    g = {
      variant,
      size: variant === "8x8" ? 8 : 6,
      topic: opts.topic || "mixed",
      vsBot: Boolean(opts.vsBot),
      p1Name: opts.p1Name || "1. Játékos (Világos)",
      p2Name: opts.vsBot ? "Robo-Tanár (Bot)" : (opts.p2Name || "2. Játékos (Sötét)"),
      flipBoard: false,
      board: makeBoard(variant),
      turn: "w",
      movesRemaining: 1,
      bonusActive: false,
      winner: null,
      winReason: "",
      selected: null,
      lastMove: null,
      captured: { w: [], b: [] },
      castling: { wK: true, wQ: true, bK: true, bQ: true },
      ep: null,
      stats: {
        w: { correct: 0, wrong: 0, streak: 0, wrongStreak: 0 },
        b: { correct: 0, wrong: 0, streak: 0, wrongStreak: 0 },
      },
      timeLimit,
      clocks: { w: timeLimit, b: timeLimit },
      lastTickMs: performance.now(),
      history: [],
      turnTask: null,
    };

    clearInterval(clockTimer);
    if (timeLimit > 0) {
      clockTimer = setInterval(() => {
        if (!g || g.winner) return;
        if (app.isModalOpen()) { g.lastTickMs = performance.now(); return; }
        const now = performance.now();
        const dt = (now - g.lastTickMs) / 1000;
        g.lastTickMs = now;
        g.clocks[g.turn] = Math.max(0, g.clocks[g.turn] - dt);
        const el = document.getElementById(`lc-clock-${g.turn}`);
        if (el) el.textContent = fmtClock(g.clocks[g.turn]);
        if (g.clocks[g.turn] <= 0) {
          g.winner = g.turn === "w" ? "b" : "w";
          g.winReason = `${g.winner === "w" ? g.p1Name : g.p2Name} győzött (lejárt az idő)!`;
          app.playSfx("win");
          render();
        }
      }, 250);
    }

    document.getElementById("lc-flip-chk").onchange = (e) => {
      g.flipBoard = e.target.checked;
      render();
    };
    document.getElementById("lc-resign").onclick = () => {
      if (g.winner) return;
      const nm = g.turn === "w" ? g.p1Name : g.p2Name;
      if (!confirm(`${nm} biztosan feladja?`)) return;
      g.winner = g.turn === "w" ? "b" : "w";
      g.winReason = `${nm} feladta a játszmát!`;
      app.playSfx("win");
      render();
    };
    document.getElementById("lc-draw").onclick = () => {
      if (g.winner) return;
      if (!confirm("Közös megegyezéssel döntetlen legyen?")) return;
      g.winner = "draw";
      g.winReason = "Közös megegyezéssel döntetlen!";
      render();
    };

    render();
  }

  function stop() {
    clearInterval(clockTimer);
    clockTimer = null;
    clearTimeout(botTimer);
    botTimer = null;
    g = null;
  }

  async function onSquareClick(r, c) {
    if (!g || g.winner) return;
    if (g.vsBot && g.turn === "b") return;
    const legal = allLegalMoves(g.turn);
    const ch = g.board[r][c];

    if (g.selected) {
      const [fr, fc] = g.selected;
      const targets = legal[`${fr},${fc}`] || [];
      if (targets.some(([tr, tc]) => tr === r && tc === c)) {
        const label = `${coordLabel(fr, fc)} -> ${coordLabel(r, c)}`;
        if (!g.turnTask) {
          g.turnTask = await app.drawTask(g.topic, g.lastTaskId || null);
        }
        app.openTaskModal(
          g.turnTask,
          `${g.turn === "w" ? "Világos" : "Sötét"} lépése: ${label}`,
          async (submission) => {
            const res = await app.checkTask(g.turnTask.id, submission);
            g.lastTaskId = g.turnTask.id;
            g.turnTask = null;
            app.closeTaskModal(true);
            g.selected = null;
            applyAnswerResult(g.turn, fr, fc, r, c, label, res);
          },
          () => {
            g.selected = null;
            app.closeTaskModal(true);
            render();
          }
        );
        return;
      }
    }

    if (ch && pCol(ch) === g.turn && legal[`${r},${c}`]) g.selected = [r, c];
    else g.selected = null;
    render();
  }

  function applyAnswerResult(col, fr, fc, tr, tc, label, res) {
    const nm = col === "w" ? g.p1Name : g.p2Name;
    const enemy = col === "w" ? "b" : "w";
    const enemyNm = enemy === "w" ? g.p1Name : g.p2Name;

    if (res.correct) {
      app.playSfx("good");
      const st = g.stats[col];
      st.correct += 1;
      st.streak += 1;
      st.wrongStreak = 0;
      const cap = execMove(fr, fc, tr, tc);
      const sTag = st.streak >= 3 ? ` (${st.streak}x sorozat!)` : "";
      const capName = cap ? PIECE_NAMES[cap.toUpperCase()] || cap : "";
      g.history.push({ ok: true, text: `${nm}: ${label}${capName ? ` (leütötte: ${capName})` : ""}${sTag}` });
      app.showToast(`Helyes! Lépés végrehajtva.${sTag}`, "good", 3200);

      if (cap && cap.toUpperCase() === "K") {
        g.winner = col;
        g.winReason = `${nm} leütötte az ellenfél királyát!`;
        app.playSfx("win");
        render();
        return;
      }
      g.movesRemaining -= 1;
      if (g.movesRemaining <= 0) {
        g.turn = enemy;
        g.movesRemaining = 1;
        g.bonusActive = false;
      }
      if (Object.keys(allLegalMoves(g.turn)).length === 0) {
        g.winner = g.turn === "w" ? "b" : "w";
        g.winReason = `${g.winner === "w" ? g.p1Name : g.p2Name} győzött (nincs több lépés)!`;
        app.playSfx("win");
      }
    } else {
      app.playSfx("bad");
      const st = g.stats[col];
      st.wrong += 1;
      st.streak = 0;
      st.wrongStreak = (st.wrongStreak || 0) + 1;
      const bonusMoves = Math.min(3, st.wrongStreak);
      g.history.push({ ok: false, text: `${nm} elrontotta (${st.wrongStreak}. hiba, ${label}) -> ${enemyNm} +${bonusMoves} bónusz lépést kap!` });
      app.showToast(`${st.wrongStreak}. hibás! ${enemyNm} +${bonusMoves} bónusz (${1 + bonusMoves} összesen) lépéssel jön! (${res.explanation})`, "bad", 5200);
      g.turn = enemy;
      g.movesRemaining = 1 + bonusMoves;
      g.bonusActive = true;
    }

    g.lastTickMs = performance.now();
    render();
    if (g.vsBot && !g.winner && g.turn === "b") {
      clearTimeout(botTimer);
      botTimer = setTimeout(botMove, 650);
    }
  }

  function botMove() {
    if (!g || g.winner || g.turn !== "b") return;
    const map = allLegalMoves("b");
    const cands = [];
    for (const [k, targets] of Object.entries(map)) {
      const [fr, fc] = k.split(",").map(Number);
      for (const [tr, tc] of targets) {
        let sc = Math.random() * 0.4;
        const tgt = g.board[tr][tc];
        if (tgt) sc += (PIECE_VALUES[tgt.toUpperCase()] || 1) * 10;
        const mid = (g.size - 1) / 2;
        sc -= (Math.abs(tr - mid) + Math.abs(tc - mid)) * 0.25;
        if (isAttacked(tr, tc, "w") && !tgt) sc -= (PIECE_VALUES[g.board[fr][fc].toUpperCase()] || 1) * 3;
        cands.push({ sc, fr, fc, tr, tc });
      }
    }
    if (!cands.length) return;
    cands.sort((a, b) => b.sc - a.sc);
    const mv = cands[0];
    const ok = Math.random() < 0.78;
    applyAnswerResult("b", mv.fr, mv.fc, mv.tr, mv.tc, `${coordLabel(mv.fr, mv.fc)} -> ${coordLabel(mv.tr, mv.tc)}`, {
      correct: ok,
      explanation: ok ? "Robo-Tanár helyesen oldotta meg." : "Robo-Tanár elszámolta!",
    });
  }

  function render() {
    if (!g) return;
    const banner = document.getElementById("lc-turn-banner");
    if (g.winner) {
      banner.className = "turn-banner";
      banner.innerHTML = `<span>${g.winReason}</span>`;
    } else {
      const nm = g.turn === "w" ? g.p1Name : g.p2Name;
      const cls = g.bonusActive ? "bonus" : (g.turn === "w" ? "p1" : "p2");
      banner.className = `turn-banner ${cls}`;
      const bonusTxt = g.movesRemaining > 1 ? ` · ${g.movesRemaining} LÉPÉS (+BÓNUSZ)!` : "";
      const chkTxt = isInCheck(g.turn) ? " · SAKK!" : "";
      banner.innerHTML = `<span>[${g.turn === "w" ? "Világos" : "Sötét"}] ${nm} következik${chkTxt}</span><span style="color:#fde047;">${bonusTxt}</span>`;
    }

    document.getElementById("lc-players").innerHTML = [
      { col: "w", nm: `[V] ${g.p1Name}`, st: g.stats.w, cap: g.captured.w },
      { col: "b", nm: `[S] ${g.p2Name}`, st: g.stats.b, cap: g.captured.b },
    ].map((p) => {
      const caps = p.cap.map((ch) => PIECE_NAMES[ch.toUpperCase()] || ch).join(", ");
      const stg = p.st.streak >= 2 ? ` · <span style="color:#fde047;">${p.st.streak}x</span>` : "";
      const clk = g.timeLimit > 0
        ? `<span class="clock-pill ${g.turn === p.col && !g.winner ? "active" : ""}" id="lc-clock-${p.col}">${fmtClock(g.clocks[p.col])}</span>`
        : "";
      return `<div class="player-row"><div><b>${p.nm}</b>${stg}<div style="font-size:12px; color:var(--mut);">Leütve: ${caps || "-"}</div></div>` +
        `<div style="display:flex; align-items:center; gap:8px;"><span><b style="color:var(--good);">Jó: ${p.st.correct}</b> <b style="color:var(--bad);">Hiba: ${p.st.wrong}</b></span>${clk}</div></div>`;
    }).join("");

    const winBox = document.getElementById("lc-win-box");
    if (g.winner) {
      winBox.classList.remove("hidden");
      document.getElementById("lc-win-title").textContent = g.winner === "draw" ? "Döntetlen!" : `${g.winner === "w" ? g.p1Name : g.p2Name} győzött!`;
      document.getElementById("lc-win-reason").textContent = g.winReason;
    } else {
      winBox.classList.add("hidden");
    }

    const grid = document.getElementById("lc-grid");
    const N = g.size;
    grid.style.gridTemplateColumns = `repeat(${N}, 1fr)`;
    grid.innerHTML = "";
    const legal = g.winner ? {} : allLegalMoves(g.turn);
    const selTargets = g.selected ? (legal[`${g.selected[0]},${g.selected[1]}`] || []) : [];
    const flip = g.flipBoard && g.turn === "b" && !g.vsBot;
    const rows = flip ? [...Array(N).keys()].reverse() : [...Array(N).keys()];
    const cols = flip ? [...Array(N).keys()].reverse() : [...Array(N).keys()];

    for (const r of rows) {
      for (const c of cols) {
        const sq = document.createElement("div");
        sq.className = `sq ${(r + c) % 2 === 0 ? "light" : "dark"}`;
        if (g.lastMove && ((g.lastMove.from[0] === r && g.lastMove.from[1] === c) || (g.lastMove.to[0] === r && g.lastMove.to[1] === c))) {
          sq.classList.add("last-move");
        }
        if (g.selected && g.selected[0] === r && g.selected[1] === c) sq.classList.add("selected");
        const ch = g.board[r][c];
        if ((ch === "K" && isInCheck("w")) || (ch === "k" && isInCheck("b"))) sq.classList.add("check-king");
        if (selTargets.some(([tr, tc]) => tr === r && tc === c)) sq.classList.add(ch ? "legal-cap" : "legal");
        if (ch) {
          const sp = document.createElement("span");
          sp.className = `piece ${ch === ch.toUpperCase() ? "w" : "b"}`;
          sp.innerHTML = pieceSvg(ch);
          sq.appendChild(sp);
        }
        const coord = document.createElement("span");
        coord.className = "sq-coord";
        coord.textContent = coordLabel(r, c);
        sq.appendChild(coord);
        sq.onclick = () => onSquareClick(r, c);
        grid.appendChild(sq);
      }
    }

    const logEl = document.getElementById("lc-log");
    logEl.innerHTML = "";
    [...g.history].reverse().slice(0, 14).forEach((it) => {
      const li = document.createElement("li");
      if (!it.ok) li.className = "fail";
      li.textContent = it.text;
      logEl.appendChild(li);
    });
  }

  return { start, stop };
})();
