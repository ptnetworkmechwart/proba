// 1-PC 2-Player & vs-Bot Task-Gated Connect 4 (Negy a Sorban)
window.Connect4Game = (() => {
  const ROWS = 6;
  const COLS = 7;

  let g = null;
  let botTimer = null;
  let app = null;

  function start(opts, appHooks) {
    stop();
    app = appHooks;
    g = {
      vsBot: Boolean(opts.vsBot),
      p1Name: opts.p1Name || "1. Játékos (Piros)",
      p2Name: opts.vsBot ? "Robo-Tanár (Bot)" : (opts.p2Name || "2. Játékos (Arany)"),
      board: Array.from({ length: ROWS }, () => Array(COLS).fill("")),
      turn: "r", // "r" (Piros) or "y" (Arany)
      movesRemaining: 1,
      bonusActive: false,
      winner: null,
      winReason: "",
      winCells: [],
      lastDrop: null,
      stats: {
        r: { correct: 0, wrong: 0, streak: 0, wrongStreak: 0 },
        y: { correct: 0, wrong: 0, streak: 0, wrongStreak: 0 },
      },
      history: [],
      lastTaskId: null,
      turnTask: null,
      busy: false,
    };

    window.addEventListener("keydown", onKeyDown);
    document.getElementById("c4-resign").onclick = () => {
      if (g.winner) return;
      const nm = g.turn === "r" ? g.p1Name : g.p2Name;
      if (!confirm(`${nm} biztosan feladja?`)) return;
      g.winner = g.turn === "r" ? "y" : "r";
      g.winReason = `${nm} feladta a játszmát!`;
      app.playSfx("win");
      render();
    };
    render();
  }

  function stop() {
    clearTimeout(botTimer);
    botTimer = null;
    window.removeEventListener("keydown", onKeyDown);
    g = null;
  }

  function onKeyDown(e) {
    if (!g || g.winner || g.busy || app.isModalOpen()) return;
    const n = Number(e.key);
    if (n >= 1 && n <= COLS) onColClick(n - 1);
  }

  function lowestEmptyRow(c) {
    for (let r = ROWS - 1; r >= 0; r--) {
      if (g.board[r][c] === "") return r;
    }
    return -1;
  }

  function findWinLine(col) {
    const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (g.board[r][c] !== col) continue;
        for (const [dr, dc] of dirs) {
          const line = [[r, c]];
          for (let k = 1; k < 4; k++) {
            const nr = r + dr * k, nc = c + dc * k;
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && g.board[nr][nc] === col) {
              line.push([nr, nc]);
            } else break;
          }
          if (line.length === 4) return line;
        }
      }
    }
    return null;
  }

  function isBoardFull() {
    for (let c = 0; c < COLS; c++) {
      if (g.board[0][c] === "") return false;
    }
    return true;
  }

  async function onColClick(c) {
    if (!g || g.winner || g.busy) return;
    if (g.vsBot && g.turn === "y") return;
    const r = lowestEmptyRow(c);
    if (r < 0) {
      app.showToast("Ez az oszlop már megtelt!", "bad", 1500);
      return;
    }
    g.busy = true;
    if (!g.turnTask) g.turnTask = await app.drawTask("mixed", g.lastTaskId || null);
    const nm = g.turn === "r" ? g.p1Name : g.p2Name;
    app.openTaskModal(
      g.turnTask,
      `${nm} - ${c + 1}. oszlop`,
      async (sub) => {
        const res = await app.checkTask(g.turnTask.id, sub);
        g.lastTaskId = g.turnTask.id;
        g.turnTask = null;
        app.closeTaskModal(true);
        g.busy = false;
        applyOutcome(g.turn, c, res);
      },
      () => {
        g.busy = false;
        app.closeTaskModal(true);
      }
    );
  }

  function applyOutcome(col, c, res) {
    const nm = col === "r" ? g.p1Name : g.p2Name;
    const enemy = col === "r" ? "y" : "r";
    const enemyNm = enemy === "r" ? g.p1Name : g.p2Name;
    const st = g.stats[col];

    if (res.correct) {
      app.playSfx("good");
      st.correct += 1;
      st.streak += 1;
      st.wrongStreak = 0;
      const r = lowestEmptyRow(c);
      if (r >= 0) {
        g.board[r][c] = col;
        g.lastDrop = [r, c];
      }
      g.history.push({ ok: true, text: `${nm}: ${c + 1}. oszlop` });
      app.showToast("Helyes! Korong bedobva.", "good", 2200);

      const line = findWinLine(col);
      if (line) {
        g.winner = col;
        g.winCells = line;
        g.winReason = `${nm} összekötött 4 egyforma korongot!`;
        app.playSfx("win");
        render();
        return;
      }
      if (isBoardFull()) {
        g.winner = "draw";
        g.winReason = "Betelt a tábla - Döntetlen!";
        render();
        return;
      }
      g.movesRemaining -= 1;
      if (g.movesRemaining <= 0) {
        g.turn = enemy;
        g.movesRemaining = 1;
        g.bonusActive = false;
      }
    } else {
      app.playSfx("bad");
      st.wrong += 1;
      st.streak = 0;
      st.wrongStreak += 1;
      const bonusDrops = Math.min(3, st.wrongStreak);
      g.history.push({ ok: false, text: `${nm} elrontotta (${st.wrongStreak}. hiba) -> ${enemyNm} +${bonusDrops} bónusz dobást kap!` });
      app.showToast(`${st.wrongStreak}. hiba! ${enemyNm} +${bonusDrops} bónusz (${1 + bonusDrops} összesen) dobással jön! (${res.explanation})`, "bad", 4800);
      g.turn = enemy;
      g.movesRemaining = 1 + bonusDrops;
      g.bonusActive = true;
    }

    render();
    if (g.vsBot && !g.winner && g.turn === "y") {
      clearTimeout(botTimer);
      botTimer = setTimeout(botMove, 580);
    }
  }

  function botPickCol() {
    const valid = [];
    for (let c = 0; c < COLS; c++) {
      if (lowestEmptyRow(c) >= 0) valid.push(c);
    }
    if (!valid.length) return -1;
    // 1. Immediate win
    for (const c of valid) {
      const r = lowestEmptyRow(c);
      g.board[r][c] = "y";
      const win = findWinLine("y");
      g.board[r][c] = "";
      if (win) return c;
    }
    // 2. Immediate block
    for (const c of valid) {
      const r = lowestEmptyRow(c);
      g.board[r][c] = "r";
      const threat = findWinLine("r");
      g.board[r][c] = "";
      if (threat) return c;
    }
    // 3. Center preference
    valid.sort((a, b) => Math.abs(a - 3) - Math.abs(b - 3) + (Math.random() - 0.5) * 1.4);
    return valid[0];
  }

  function botMove() {
    if (!g || g.winner || g.turn !== "y") return;
    const c = botPickCol();
    if (c < 0) return;
    const ok = Math.random() < 0.8;
    applyOutcome("y", c, {
      correct: ok,
      explanation: ok ? "Robo-Tanár helyesen oldotta meg." : "Robo-Tanár elszámolta!",
    });
  }

  function render() {
    if (!g) return;
    const banner = document.getElementById("c4-turn-banner");
    if (g.winner) {
      banner.className = "turn-banner";
      banner.innerHTML = `<span>${g.winReason}</span>`;
    } else {
      const nm = g.turn === "r" ? g.p1Name : g.p2Name;
      const cls = g.bonusActive ? "bonus" : (g.turn === "r" ? "p2" : "p1");
      banner.className = `turn-banner ${cls}`;
      const bonusTxt = g.movesRemaining > 1 ? ` - ${g.movesRemaining} DOBÁS (+BÓNUSZ)` : "";
      banner.innerHTML = `<span>${nm} következik</span><span style="color:#fde047;">${bonusTxt}</span>`;
    }

    document.getElementById("c4-players").innerHTML = [
      { col: "r", nm: `[Piros] ${g.p1Name}`, st: g.stats.r, dot: "#ef4444" },
      { col: "y", nm: `[Arany] ${g.p2Name}`, st: g.stats.y, dot: "#fbbf24" },
    ].map((p) => {
      return `<div class="player-row"><div><b style="color:${p.dot};">${p.nm}</b></div>` +
        `<div><b style="color:var(--good);">Jó: ${p.st.correct}</b> <b style="color:var(--bad);">Hiba: ${p.st.wrong}</b></div></div>`;
    }).join("");

    const winBox = document.getElementById("c4-win-box");
    if (g.winner) {
      winBox.classList.remove("hidden");
      document.getElementById("c4-win-title").textContent = g.winner === "draw" ? "Döntetlen!" : `${g.winner === "r" ? g.p1Name : g.p2Name} győzött!`;
      document.getElementById("c4-win-reason").textContent = g.winReason;
    } else {
      winBox.classList.add("hidden");
    }

    const grid = document.getElementById("c4-grid");
    grid.innerHTML = "";
    for (let c = 0; c < COLS; c++) {
      const hdr = document.createElement("button");
      hdr.type = "button";
      hdr.className = "c4-col-btn";
      hdr.textContent = String(c + 1);
      hdr.disabled = Boolean(g.winner) || lowestEmptyRow(c) < 0;
      hdr.onclick = () => onColClick(c);
      grid.appendChild(hdr);
    }
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "c4-slot";
        cell.disabled = Boolean(g.winner);
        cell.onclick = () => onColClick(c);
        const v = g.board[r][c];
        const disc = document.createElement("div");
        disc.className = `c4-disc ${v || "empty"}`;
        if (g.winCells.some(([wr, wc]) => wr === r && wc === c)) disc.classList.add("win");
        if (g.lastDrop && g.lastDrop[0] === r && g.lastDrop[1] === c) disc.classList.add("last");
        cell.appendChild(disc);
        grid.appendChild(cell);
      }
    }

    const logEl = document.getElementById("c4-log");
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
