import { Chess } from "chess.js";
export function surface(u, w = 960, h = 540) {
  let a = document.createElement("canvas"),
    c = a.getContext("2d");
  u.stage.append(a);
  a.width = w * 2;
  a.height = h * 2;
  c.scale(2, 2);
  let resize = () => {
    let s = Math.min(u.stage.clientWidth / w, u.stage.clientHeight / h);
    a.style.width = s * w + "px";
    a.style.height = s * h + "px";
  };
  resize();
  let obs = new ResizeObserver(resize);
  obs.observe(u.stage);
  const rect = (x, y, w, h, color, r = 8) => {
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      c.fill();
    },
    ball = (x, y, r, color) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    },
    txt = (t, x, y, size = 20, color = "white") => {
      c.fillStyle = color;
      c.font = "bold " + size + "px system-ui";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(t, x, y);
    },
    click = (f) =>
      (a.onpointerdown = (e) => {
        let b = a.getBoundingClientRect();
        if (u.active())
          f(
            ((e.clientX - b.left) * w) / b.width,
            ((e.clientY - b.top) * h) / b.height,
          );
      });
  return {
    c,
    rect,
    ball,
    txt,
    click,
    clear: () => c.clearRect(0, 0, w, h),
    dispose: () => obs.disconnect(),
  };
}
export function boards(u) {
  const { m, o, ask, stat, help, button, finish, level, toast } = u,
    { c, rect, ball, txt, click, clear, dispose } = surface(u),
    colors = ["#ffcf68", "#60e6d1", "#fb939d", "#b6abff"],
    pick = (a) => a[Math.floor(Math.random() * a.length)];
  if (m === 15) {
    let r = 0,
      total = 0,
      msg = "Készen állsz?",
      start = () =>
        ask(
          "Gyakorlás",
          () => {
            r++;
            total++;
            msg = "Helyes megoldás!";
          },
          (_, a) => {
            total++;
            msg = "A helyes válasz · " + a;
          },
        );
    button("Következő feladat", start);
    click(start);
    help(
      "Kattints a kártyára. A Súgó bármikor kinyitható. Nincs időkorlát vagy büntetés.",
    );
    return {
      dispose,
      tick() {
        clear();
        stat(r + " helyes / " + total + " feladat");
        rect(90, 110, 780, 310, "#153e60", 30);
        txt(msg, 480, 230, 25);
        txt("Új feladat kérése   →", 480, 315, 24, colors[1]);
      },
    };
  }
  if (m === 9) {
    let room = o.room,
      last = 0,
      waiting = false,
      bad = 0,
      old = {},
      now = 0,
      flash = 0;
    let start = button("Indítás botokkal", () => sync("start"));
    start.hidden = room.p[0].n !== u.n;
    async function sync(act, i) {
      if (waiting && !act) return;
      waiting = true;
      try {
        let r = await u.api("room", {
          act,
          i,
          room: room.code,
          count: o.count + 2,
        });
        if (!u.active()) return;
        if (r.roll !== room.roll) {
          flash = now;
          toast(r.msg);
        }
        room = r;
        start.hidden = r.started || r.p[0].n !== u.n;
        if (r.win) return finish(r.win + " nyert!", r.win === u.n);
        if (
          r.started &&
          r.p[r.turn].n === u.n &&
          r.die &&
          !r.ok &&
          now - flash >= 2.65 &&
          !bad
        )
          ask(
            "Dobás · " + r.die,
            () => sync("ok"),
            (f) => {
              bad = f * 2;
              sync("pass");
            },
          );
      } finally {
        waiting = false;
      }
    }
    const loc = (j, x, i) => {
      let a = (((x + 9 * j) % 36) / 36) * Math.PI * 2;
      return x < 0
        ? [644 + i * 56, 115 + j * 90]
        : x >= 36
          ? [
              290 + Math.cos(j * 1.57) * (150 - 30 * (x - 36)),
              270 + Math.sin(j * 1.57) * (150 - 30 * (x - 36)),
            ]
          : [290 + 225 * Math.cos(a), 270 + 225 * Math.sin(a)];
    };
    let targets = [];
    click((x, y) => {
      let t = targets.find(([a, b]) => Math.hypot(a - x, b - y) < 21);
      if (t && room.ok && room.p[room.turn].n === u.n) sync("move", t[2]);
    });
    button("Dobás", () => {
      if (!bad) sync("roll");
    });
    return {
      dispose,
      tick(dt) {
        now += dt;
        bad = Math.max(0, bad - dt);
        if (now - last > 0.32) {
          last = now;
          sync();
        }
        clear();
        stat(
          "Szobakód · " +
            room.code +
            "   |   " +
            (room.started
              ? room.p[room.turn].n + " következik"
              : "Várakozás a társakra"),
        );
        help(
          !room.started
            ? "Oszd meg a kódot. A házigazda elindíthatja a játékot, a szabad helyekre botok érkeznek."
            : bad
              ? "Várakozás · " + Math.ceil(bad) + " mp"
              : room.ok
                ? "Kattints egy saját bábra. Pontosan a 40. mezőn kell célba érni."
                : "Dobj, majd válaszolj. Négy bábut kell körbevezetni. A közös mezőn kiütöd az ellenfelet.",
        );
        for (let i = 0; i < 36; i++)
          ball(...loc(0, i), 18, i % 9 ? "#416685" : colors[i / 9]);
        targets = [];
        room.p.forEach((p, j) => {
          txt(p.n, 749, 75 + j * 90, 17, colors[j]);
          for (let i = 36; i < 40; i++) ball(...loc(j, i), 13, "#36516b");
          p.x.forEach((x, i) => {
            let [a, b] = loc(j, x, i),
              k = j * 4 + i;
            if (x >= 0) {
              a += (i % 2) * 10 - 5;
              b += Math.floor(i / 2) * 10 - 5;
            }
            let v = (old[k] ??= [a, b]);
            if (Math.abs(a - v[0]) + Math.abs(b - v[1]) > 0.1) {
              v[0] += (a - v[0]) * dt * 9;
              v[1] += (b - v[1]) * dt * 9;
            }
            ball(...v, 12, "#102337");
            ball(...v, 10, colors[j]);
            if (j === room.turn && x + room.die <= 39) targets.push([a, b, i]);
          });
          if (p.n === u.n) level(p.x.reduce((s, x) => s + x + 1, 0));
        });
        if (room.die)
          txt(
            now - flash < 0.55 ? 1 + Math.floor(Math.random() * 6) : room.die,
            290,
            270,
            72,
          );
      },
    };
  }
  if (m === 4) {
    let wave = 0,
      life = 20,
      money = 260,
      enemies = [],
      towers = [],
      left = 0,
      spawn = 0,
      shots = [],
      types = [
        "Hógolyó",
        "Jég · lassít",
        "Ágyú · terület",
        "Őrszem · távoli",
        "Vihar · gyors",
      ],
      sel = u.select(types);
    const path = (t) =>
      t < 690 ? [t, 120] : t < 990 ? [690, t - 570] : [1680 - t, 420];
    button("Hullám indítása", () => {
      if (!left && !enemies.length)
        ask(
          "Új hullám",
          () => {
            left = 6 + wave * 2;
            wave++;
          },
          (f) => (life -= f),
        );
    });
    help(
      "Kattints az út mellé építéshez (60), toronyra fejlesztéshez (40). Indíts hullámot. Hibánál életerőt veszítesz.",
    );
    click((x, y) => {
      let t = towers.find((t) => Math.hypot(t.x - x, t.y - y) < 34),
        cost = t ? 40 : 60,
        k = sel.selectedIndex;
      if (
        !t &&
        ((x < 724 && (Math.abs(y - 120) < 35 || Math.abs(y - 420) < 35)) ||
          (Math.abs(x - 690) < 35 && y > 100 && y < 440))
      )
        return;
      if (money < cost) return toast("Kevés arany.");
      ask(
        t ? "Fejlesztés" : "Építés",
        () => {
          money -= cost;
          if (t) t.l++;
          else towers.push({ x, y, k, l: 1, cd: 0 });
        },
        (f) => (life -= f),
      );
    });
    return {
      dispose,
      tick(dt) {
        clear();
        stat("Hullám " + wave + "/20 · Élet " + life + " · Arany " + money);
        rect(0, 96, 710, 48, "#678eac");
        rect(666, 100, 48, 343, "#678eac");
        rect(0, 396, 710, 48, "#678eac");
        if (left && (spawn -= dt) <= 0) {
          left--;
          spawn = 0.77;
          enemies.push({ t: 0, h: 18 + wave * wave * 2, slow: 0 });
        }
        for (let e of enemies) {
          e.t += dt * (56 + wave * 3) * (e.slow > 0 ? 0.48 : 1);
          e.slow -= dt;
          let [x, y] = path(e.t);
          ball(x, y, 17, "#b13f59");
          txt(Math.ceil(e.h), x, y, 13);
          if (e.t >= 1680) {
            life--;
            e.h = 0;
          }
        }
        for (let t of towers) {
          let { x, y, k, l } = t;
          ball(x, y, 26, [...colors, "#9bceff"][k]);
          txt(k + 1 + "·" + l, x, y, 15, "#152c44");
          let e = enemies.find(
            (e) =>
              e.h > 0 &&
              Math.hypot(path(e.t)[0] - x, path(e.t)[1] - y) <
                (k === 3 ? 310 : 148),
          );
          if ((t.cd -= dt) <= 0 && e) {
            t.cd = [0.45, 0.6, 1, 0.8, 0.15][k];
            if (k === 1) e.slow = 2;
            for (let a of enemies)
              if (a === e || (k === 2 && Math.abs(a.t - e.t) < 95))
                a.h -= [11, 8, 16, 19, 3][k] * l;
            shots.push({ x, y, p: path(e.t), d: 0.1 });
          }
        }
        shots = shots.filter((s) => {
          c.beginPath();
          c.moveTo(s.x, s.y);
          c.lineTo(...s.p);
          c.strokeStyle = "white";
          c.stroke();
          return (s.d -= dt) > 0;
        });
        enemies = enemies.filter((e) => {
          if (e.h <= 0) {
            money += 5;
            return false;
          }
          return true;
        });
        if (life <= 0) finish("Elesett a vár", false);
        else if (!left && !enemies.length) {
          level(wave);
          if (wave === 20) finish("A vár megmenekült!");
        }
      },
    };
  }
  let chess = m === 0,
    N = chess ? (o.size ? 6 : 8) : 7,
    H = chess ? N : 6,
    s = 510 / H,
    X = (960 - N * s) / 2,
    Y = 15,
    turn = 0,
    bonus = [0, 0],
    selected,
    delay = 0.5,
    time = [0, 0].map(() => [600, 300, 900][o.time]),
    ply = 0;
  let engine = chess
      ? new Chess(
          N === 6
            ? "rnqknr2/pppppp2/8/8/PPPPPP2/RNQKNR2/8/8 w - - 0 1"
            : undefined,
        )
      : null,
    grid = Array(42).fill(-1);
  const square = (x, y) => "abcdefgh"[x] + (N - y + (N === 6 ? 2 : 0)),
    moves = () =>
      engine
        .moves({ verbose: true })
        .filter(
          (v) =>
            v.to[0] < "abcdefghi"[N] &&
            +v.to[1] > (N === 6 ? 2 : 0) &&
            (!v.promotion || v.promotion === "q"),
        );
  function color() {
    if (!chess || engine.turn() === (turn ? "b" : "w")) return;
    let a = engine.fen().split(" ");
    a[1] = turn ? "b" : "w";
    a[3] = "-";
    engine.load(a.join(" "));
  }
  function won(x, y, p) {
    return [
      [1, 0],
      [0, 1],
      [1, 1],
      [1, -1],
    ].some(([a, b]) => {
      let k = 1;
      for (let d of [1, -1])
        for (let i = 1; i < 4; i++) {
          let j = x + d * i * a;
          if (j < 0 || j >= 7 || grid[(y + d * i * b) * 7 + j] !== p) break;
          k++;
        }
      return k >= 4;
    });
  }
  function valid() {
    if (chess) return moves();
    return Array.from({ length: 7 }, (_, x) => {
      let y = 5;
      while (y >= 0 && grid[y * 7 + x] >= 0) y--;
      return { x, y };
    }).filter((v) => v.y >= 0);
  }
  const who = (p) => (chess ? ["Világos", "Sötét"][p] : ["Arany", "Türkiz"][p]),
    end = (p) => finish(who(p) + " nyert!", p === 0, p === 1);
  function play(v) {
    selected = null;
    ply++;
    level(ply);
    if (chess) {
      engine.move(v);
      if (N === 6 && v.piece === "p" && v.to.endsWith("3"))
        engine.put({ type: "q", color: "b" }, v.to);
      if (engine.isCheckmate()) return end(turn);
      if (engine.isDraw()) return finish("Döntetlen", false);
    } else {
      grid[v.y * 7 + v.x] = turn;
      if (won(v.x, v.y, turn)) return end(turn);
    }
    if (bonus[turn] && !(chess && engine.inCheck())) bonus[turn]--;
    else turn = 1 - turn;
    color();
    delay = 0.6;
    if (!valid().length)
      chess && engine.inCheck() ? end(1 - turn) : finish("Döntetlen", false);
  }
  click((a, b) => {
    if (turn && !o.mode) return;
    let x = Math.floor((a - X) / s),
      y = Math.floor((b - Y) / s);
    if (x < 0 || x >= N || y < 0 || y >= H) return;
    let q = square(x, y),
      v = valid().find((v) =>
        chess ? v.from === selected && v.to === q : v.x === x,
      );
    if (!v) {
      selected = q;
      return;
    }
    ask(
      who(turn) + " lépése",
      () => play(v),
      (f) => {
        selected = null;
        if (chess && engine.inCheck()) {
          time[turn] -= 15 * f;
          return toast("Sakkban vagy · −" + 15 * f + " mp");
        }
        turn = 1 - turn;
        bonus[turn] += f;
        color();
        delay = 0.6;
      },
      turn,
    );
  });
  help(
    chess
      ? "Válassz bábut, majd egy jelölt mezőt. Sakk esetén kötelező védekezni. Hibánál az ellenfél bónuszlépést kap."
      : "Kattints egy oszlopra. Négy azonos színű korong kell vízszintesen, függőlegesen vagy átlósan.",
  );
  return {
    dispose,
    tick(dt) {
      clear();
      if (chess && (time[turn] -= dt) <= 0) return end(1 - turn);
      let vs = valid();
      if (turn && !o.mode && (delay -= dt) < 0 && vs.length) {
        let v = chess
          ? pick(vs.filter((v) => v.captured)) || pick(vs)
          : vs.find((v) => won(v.x, v.y, 1)) ||
            vs.find((v) => won(v.x, v.y, 0)) ||
            pick(vs);
        play(v);
        return;
      }
      stat(
        who(turn) +
          " következik · Bónusz +" +
          bonus[turn] +
          (chess
            ? " · " + time.map((t) => u.clock(Math.ceil(t))).join(" / ")
            : ""),
      );
      for (let y = 0; y < H; y++)
        for (let x = 0; x < N; x++) {
          let a = X + x * s,
            b = Y + y * s,
            q = square(x, y);
          rect(
            a,
            b,
            s - 1,
            s - 1,
            chess
              ? selected === q
                ? "#efc45a"
                : (x + y) % 2
                  ? "#659ab0"
                  : "#d9f3f3"
              : "#275877",
            4,
          );
          if (chess) {
            let v = engine.get(q);
            if (v) {
              c.font = s * 0.78 + "px Apple Symbols, serif";
              c.textAlign = "center";
              c.textBaseline = "middle";
              let t = String.fromCharCode(9818 + "kqrbnp".indexOf(v.type));
              c.lineWidth = 2;
              c.strokeStyle = "#18364d";
              c.strokeText(t, a + s / 2, b + s * 0.54);
              c.fillStyle = v.color === "w" ? "white" : "#0a1f33";
              c.fillText(t, a + s / 2, b + s * 0.54);
            }
            if (vs.some((v) => v.from === selected && v.to === q))
              ball(a + s / 2, b + s / 2, 9, "#06b993");
          } else
            ball(
              a + s / 2,
              b + s / 2,
              s * 0.4,
              colors[grid[y * 7 + x]] || "#0d243d",
            );
        }
    },
  };
}
