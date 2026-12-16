import { surface } from "./boards.js";
import { world } from "./world.js";
const gold = "#ffc568",
  ice = "#a5efe0",
  blue = "#265475",
  red = "#f77972",
  rnd = (n) => Math.floor(Math.random() * n);
export function industry(u) {
  let { m, button, level, stat, help, ask, finish, toast, select, api } = u;
  if (m === 11 || m === 12) return city(u);
  let s = surface(u),
    { rect, ball, txt, c, clear, click, dispose } = s,
    t = 0;
  if (m === 14) return front(u, s);
  if (m === 10) {
    let feed = 0,
      eggs = 0,
      stock = 0,
      money = 15,
      count = 0,
      items = [],
      names = [
        "Szalag",
        "Mosó",
        "Bélyegző",
        "Aranyozó",
        "Dobozoló",
        "Segítő",
        "Szállító",
      ],
      lv = 0,
      sel = select(names),
      last = 0,
      goal = u.o.mode === 1 ? 20 : 60;
    const loss = (f) => {
      money = Math.max(0, money - 3 * f);
      feed = Math.max(0, feed - f);
    };
    function collect() {
      if (!eggs) return;
      items.push({ x: 90, v: 1, step: 0 });
      eggs--;
    }
    function sell() {
      money += stock;
      count += packages;
      level(count);
      stock = packages = 0;
      if (u.o.mode !== 2 && count >= goal) finish("Kiszállítás teljesítve!");
    }
    let packages = 0;
    button("Etetés", () => ask("Takarmány", () => (feed += 8), loss));
    button(
      "Tojásszedés",
      () =>
        eggs &&
        ask(
          "Gyűjtés",
          () => {
            while (eggs) collect();
          },
          loss,
        ),
    );
    button("Piac", () => stock && ask("Szállítás", sell, loss));
    button("Építés", () => {
      let cost = 10 + lv * 6;
      if (sel.selectedIndex !== lv || money < cost)
        return toast(
          "Következő gép · " + (names[lv] || "Mind elkészült") + " · " + cost,
        );
      ask(
        names[lv],
        () => {
          money -= cost;
          lv++;
          sel.selectedIndex = Math.min(6, lv);
        },
        loss,
      );
    });
    return {
      dispose,
      tick(dt) {
        t += dt;
        clear();
        if (t - last > 1.3) {
          last = t;
          if (lv >= 6) feed++;
          if (feed > 0) {
            feed--;
            eggs++;
          }
          if (lv && eggs) collect();
          if (lv >= 7 && stock) sell();
        }
        stat(
          "Érme " +
            money +
            " · Táp " +
            feed +
            " · Tojás " +
            eggs +
            " · Raktár " +
            packages +
            " · Piac " +
            count +
            (u.o.mode === 2 ? "" : "/" + goal) +
            " · " +
            u.clock(Math.floor(t)),
        );
        help(
          (lv < 7
            ? "Következő · " + names[lv] + " (" + (10 + lv * 6) + " érme). "
            : "Teljes automatizálás. ") +
            (!feed && lv < 6
              ? "Etesd meg a tyúkot."
              : eggs && !lv
                ? "Gyűjtsd be a tojásokat."
                : "Add el a raktár tartalmát a piacon."),
        );
        rect(44, 280, 872, 65, "#35566b", 25);
        for (let i = 0; i < 24; i++) ball(65 + i * 35, 320, 12, "#719bb2");
        names.forEach((v, i) => {
          let x = 96 + i * 128;
          rect(x - 57, 135, 114, 103, i < lv ? blue : "#1b3348");
          txt(v, x, 164, 16, i < lv ? ice : "#98afc4");
          txt(i < lv ? "Aktív" : 10 + i * 6, x, 205, 18, gold);
        });
        ball(87, 87, 32, "#fff5cd");
        ball(105, 60, 17, "white");
        ball(110, 55, 3, "black");
        rect(118, 58, 14, 7, gold);
        txt("Feldolgozás   →", 470, 400, 21);
        txt("Piaci érték · " + stock + " érme", 470, 441, 18, ice);
        items = items.filter((a) => {
          a.x += dt * (lv ? 119 : 80);
          if (a.x > 210 + a.step * 128 && a.step < 4) {
            a.step++;
            if (lv > a.step) a.v += a.step;
          }
          c.fillStyle = a.v >= 7 ? gold : "white";
          c.beginPath();
          c.ellipse(a.x, 268, 16, 22, 0, 0, 7);
          c.fill();
          txt(a.v, a.x, 268, 14, blue);
          if (a.x > 879) {
            stock += a.v;
            packages++;
            return false;
          }
          return true;
        });
      },
    };
  }
  let state = { grid: Array(144).fill(-1), cash: 1000, ships: 0, trucks: [] },
    names = [
      "Út",
      "Híd",
      "Bánya",
      "Kohó",
      "Gépgyár",
      "Export",
      "Napelem",
      "Szélkerék",
      "Erőmű",
      "Lámpa",
      "Gyorsút",
      "Bontás",
    ],
    cost = [4, 16, 40, 55, 70, 50, 45, 75, 120, 8, 15, 0],
    sel = select(names),
    speed = 1,
    selected = null,
    last = 0;
  ["||", "1x", "2x", "4x"].forEach((v, i) =>
    button(v, () => (speed = [0, 1, 2, 4][i])),
  );
  button("Mentés", async () => {
    await api("save", { state });
    toast("Mentve");
  });
  button("Betöltés", async () => {
    state = (await api("load")) || state;
    selected = null;
  });
  const X = (i) => 30 + (i % 16) * 60,
    Y = (i) => 30 + Math.floor(i / 16) * 60,
    near = (i) =>
      [
        i - 16,
        i + 16,
        ...(i % 16 ? [i - 1] : []),
        ...(i % 16 < 15 ? [i + 1] : []),
      ].filter((v) => v >= 0 && v < 144),
    road = (v) => [0, 1, 9, 10].includes(v);
  function route(i, target) {
    let queue = [[i]],
      seen = new Set([i]);
    while (queue.length) {
      let p = queue.shift();
      for (let j of near(p.at(-1))) {
        if (seen.has(j)) continue;
        seen.add(j);
        if (state.grid[j] === target) return [...p, j];
        if (road(state.grid[j])) queue.push([...p, j]);
      }
    }
  }
  click((x, y) => {
    let truck = state.trucks.find((v) => Math.hypot(x - v.x, y - v.y) < 20);
    if (truck) {
      selected = truck;
      return;
    }
    let i = Math.floor(x / 60) + 16 * Math.floor(y / 60),
      k = sel.selectedIndex;
    if (
      k !== 11 &&
      ((i % 16 === 7) !== (k === 1) ||
        state.cash < cost[k] ||
        (state.grid[i] >= 0 && !(road(state.grid[i]) && [9, 10].includes(k))))
    )
      return toast("Ellenőrizd a terepet és a költséget.");
    ask(
      names[k],
      () => {
        state.cash -= cost[k];
        state.grid[i] = k === 11 ? -1 : k;
        state.trucks = [];
      },
      (f) => (state.cash = Math.max(0, state.cash - 5 * f)),
    );
  });
  return {
    dispose,
    tick(dt) {
      dt *= speed;
      t += dt;
      clear();
      let power = state.grid.reduce(
        (a, v) => a + ([0, 0, -2, -4, -5, -1, 6, 12, 25][v] || 0),
        0,
      );
      if (t - last > 4 && power >= 0) {
        last = t;
        state.grid.forEach((v, i) => {
          if (v !== 2) return;
          let p = [i];
          for (let j = 3; j <= 5; j++) {
            let r = route(p.at(-1), j);
            if (!r) return;
            p.push(...r.slice(1));
          }
          state.trucks.push({ p, i: 0, x: X(i), y: Y(i) });
        });
      }
      state.grid.forEach((v, i) => {
        let x = X(i),
          y = Y(i);
        rect(x - 30, y - 30, 59, 59, i % 16 === 7 ? "#438fc2" : "#82ab99", 2);
        if (v < 0) return;
        if (road(v)) {
          rect(x - 30, y - 30, 60, 60, v === 1 ? "#805740" : "#485563", 0);
          let vert = near(i).some(
            (j) => Math.abs(i - j) === 16 && state.grid[j] >= 0,
          );
          for (let d = -24; d < 30; d += 19)
            rect(
              x + (vert ? -1 : d),
              y + (vert ? d : -1),
              vert ? 2 : 11,
              vert ? 11 : 2,
              gold,
            );
          if (v === 9) ball(x + 18, y - 18, 8, t % 4 < 2 ? red : ice);
          if (v === 10) txt(">>", x, y);
        } else {
          rect(x - 27, y - 23, 54, 46, v >= 6 ? "#267360" : blue);
          txt(names[v], x, y, 12);
        }
      });
      state.trucks = state.trucks.filter((v) => {
        if (v === selected) {
          c.beginPath();
          for (let j of v.p) c.lineTo(X(j), Y(j));
          c.strokeStyle = gold;
          c.lineWidth = 5;
          c.stroke();
        }
        let j = v.p[Math.floor(v.i)];
        if (state.grid[j] !== 9 || t % 4 >= 2)
          v.i += dt * (state.grid[j] === 10 ? 2.8 : 1.2);
        if (v.i >= v.p.length - 1) {
          state.cash += 120;
          level(++state.ships);
          if (state.ships === 30) finish("Harminc sikeres export!");
          return false;
        }
        let l = Math.floor(v.i),
          a = v.p[l],
          b = v.p[l + 1];
        v.x = X(a) + (X(b) - X(a)) * (v.i - l);
        v.y = Y(a) + (Y(b) - Y(a)) * (v.i - l);
        rect(v.x - 14, v.y - 8, 28, 16, gold, 3);
        rect(v.x + 5, v.y - 8, 9, 16, red, 2);
        return true;
      });
      stat(
        state.cash +
          " érme · " +
          power +
          " MW · " +
          state.ships +
          "/30 · " +
          speed +
          "x",
      );
      help(
        "Ár " +
          cost[sel.selectedIndex] +
          " · " +
          (power < 0
            ? "Építs áramforrást."
            : "Bánya → kohó → gépgyár → export. Kösd össze utakkal. Híd csak a folyóra. Kattints a kamionra az útvonalhoz."),
      );
    },
  };
}
function city(u) {
  const { m, ask, toast, level, finish, button, select, help, stat } = u,
    urban = m === 12,
    w = world(u, 23),
    { box, tree, draw, click, dispose, scene } = w;
  let grid = Array(77).fill(null),
    cash = 110,
    phase = 1,
    goods = 0,
    tech = [0, 0],
    time = 0,
    last = 0,
    temp = -15,
    life = 100,
    exp = 0,
    workers = 12,
    selected,
    angle = 0;
  const names = (
      urban
        ? "Fűtőtorony|Fatelep|Lakóház|Műhely|Citadella"
        : "Ércfúró|Szénfúró|Szalag|Kohó|Elosztó|Alagúthíd|Erőmű|Összeszerelő"
    ).split("|"),
    palette = [
      0xe68c47, 0x44647a, 0x3e94ad, 0xdd5650, 0xe9b547, 0x746e9f, 0x4ca773,
      0x945f47,
    ],
    sel = select([...names, "Kijelölés"]),
    X = (i) => ((i % 11) - 5) * 2.65,
    Z = (i) => (Math.floor(i / 11) - 3) * 2.65;
  for (let i = 0; i < 77; i++)
    box(
      X(i),
      Z(i),
      2.6,
      2.6,
      0.24,
      i === 38 && urban ? 0xffd484 : 0xc9e6ef,
      -0.24,
    );
  for (let i = -6; i <= 6; i++) tree(i * 2.7, -10);
  function put(i, k) {
    let x = X(i),
      z = Z(i),
      model = box(x, z, 2, 2, k === 2 && !urban ? 0.32 : 1.5, palette[k]),
      top = box(
        x,
        z,
        1.4,
        1.4,
        0.74,
        urban ? 0xffffff : 0x334f65,
        k === 2 && !urban ? 0.32 : 1.5,
        urban ? 2 : 3,
      );
    grid[i] = { i, k, model, top, l: 1, staff: 0, stock: [0, 0, 0], cycle: 0 };
    selected = grid[i];
  }
  if (urban) put(38, 0);
  const loss = (f) => {
    if (urban) life -= f * 4;
    else cash = Math.max(0, cash - f * 4);
  };
  click((x, z) => {
    let r = Math.round(z / 2.65) + 3,
      c = Math.round(x / 2.65) + 5,
      i = c + 11 * r,
      k = sel.selectedIndex;
    if (c < 0 || c > 10 || r < 0 || r > 6) return;
    if (grid[i]) {
      selected = grid[i];
      return;
    }
    if (k === names.length) return;
    let cost = urban && k === 4 ? 180 : 15;
    if (cash < cost || (urban && k === 4 && tech[0] + tech[1] < 4))
      return toast("Kevés készlet vagy hiányzó kutatás.");
    ask(
      names[k],
      () => {
        put(i, k);
        cash -= cost;
      },
      loss,
    );
  });
  button(urban ? "Kézi gyűjtés" : "Kézi bányászat", () =>
    ask("Kézi munka", () => (cash += 35), loss),
  );
  button("Fejlesztés", () => {
    let b = selected;
    if (!b || cash < 20) return toast("Válassz épületet. Ár 20.");
    ask(
      "Fejlesztés",
      () => {
        cash -= 20;
        b.l++;
        b.top.position.y += 0.4;
        b.model.scale.y += 0.8;
      },
      loss,
    );
  });
  if (urban) {
    button("Munkás +", () => {
      if (selected && workers)
        ask(
          "Beosztás",
          () => {
            selected.staff++;
            workers--;
          },
          loss,
        );
    });
    button("Munkás −", () => {
      if (selected?.staff)
        ask(
          "Áthelyezés",
          () => {
            selected.staff--;
            workers++;
          },
          loss,
        );
    });
    ["Szigetelés", "Termelés"].forEach((v, i) =>
      button(v, () => {
        if (cash >= 25)
          ask(
            v,
            () => {
              tech[i]++;
              cash -= 25;
            },
            loss,
          );
        else toast("25 készlet szükséges.");
      }),
    );
    button("Expedíció", () => {
      if (!exp && workers >= 2)
        ask(
          "Expedíció",
          () => {
            exp = 25;
            workers -= 2;
          },
          loss,
        );
    });
  } else
    button("Leadás", () => {
      if (goods < phase * 4) return toast("Még nincs elég késztermék.");
      ask(
        "Projektleadás",
        () => {
          goods -= phase * 4;
          cash += 70;
          level(phase);
          if (++phase > 7) finish("A gyárváros elkészült!");
        },
        loss,
      );
    });
  function near(b) {
    return grid.filter(
      (v) =>
        v &&
        Math.abs((v.i % 11) - (b.i % 11)) +
          Math.abs(Math.floor(v.i / 11) - Math.floor(b.i / 11)) ===
          1,
    );
  }
  function send(b, type, q) {
    let seen = new Set([b]),
      queue = [b],
      targets = [];
    while (queue.length) {
      let v = queue.shift(),
        adj = near(v);
      if (v.k === 5) adj.push(...grid.filter((h) => h && h.k === 5));
      for (let a of adj) {
        if (seen.has(a)) continue;
        seen.add(a);
        if ([2, 4, 5].includes(a.k)) queue.push(a);
        else if (type === 0 ? a.k === 3 : a.k === 7) targets.push(a);
      }
    }
    if (targets.length) {
      let target = targets[b.cycle++ % targets.length];
      target.stock[type] += q;
    }
  }
  return {
    dispose,
    tick(dt) {
      time += dt;
      let all = grid.filter(Boolean),
        power = all.reduce(
          (a, b) =>
            a + (b.k === 6 ? 10 * b.l : [2, 4, 5].includes(b.k) ? 0 : -1),
          0,
        );
      if (time - last >= 1) {
        last = time;
        temp = time % 80 > 60 ? -55 : -15;
        if (urban) {
          if (exp && !--exp) {
            cash += 80;
            workers += 2;
            toast("Az expedíció visszatért.");
          }
          let heat = all.filter((b) => b.k === 0);
          for (let b of all) {
            let warm = heat.some(
              (h) =>
                Math.hypot(X(h.i) - X(b.i), Z(h.i) - Z(b.i)) <
                4 + h.l * 2 + tech[0],
            );
            if (!warm && temp === -55) life -= 1;
            if (b.k === 1 || b.k === 3)
              cash += b.staff * (b.l + tech[1]) * (warm ? 2 : 1);
            if (b.k === 2 && warm) life = Math.min(100, life + b.staff);
            if (b.k === 4 && b.staff && warm) finish("Áll a Citadella!");
          }
          if (temp === -55) life -= Math.max(0, 2 - tech[0]);
          if (life <= 0) finish("A város megfagyott", false);
          level(tech[0] + tech[1]);
        } else if (power >= 0)
          for (let b of all) {
            if (b.k < 2) send(b, b.k, b.l);
            if (b.k === 3 && b.stock[0]) {
              let q = Math.min(b.stock[0], b.l);
              b.stock[0] -= q;
              send(b, 2, q);
            }
            if (b.k === 7) {
              let q = Math.min(b.l, b.stock[1], b.stock[2]);
              goods += q;
              b.stock[1] -= q;
              b.stock[2] -= q;
            }
          }
      }
      for (let b of all) {
        b.top.rotation.y += dt * (urban ? 0 : 1);
        b.top.scale.x = b === selected ? 1.95 : 1.4;
      }
      draw(0, 0, 24, 5);
      stat(
        cash +
          " készlet · " +
          (urban
            ? temp +
              " °C · Élet " +
              life +
              " · Szabad " +
              workers +
              " · Kutatás " +
              tech.join("/") +
              " · Út " +
              exp
            : power +
              " MW · Fázis " +
              phase +
              "/7 · Termék " +
              goods +
              "/" +
              phase * 4),
      );
      help(
        (selected
          ? names[selected.k] +
            " " +
            selected.l +
            ". szint " +
            (urban ? selected.staff + " fő" : selected.stock.join("/")) +
            " · "
          : "") +
          (urban
            ? "Építés 15. Ossz munkást a fatelepre. Két kutatási ágon összesen 4 fejlesztés, majd fűtött Citadella (180) munkással."
            : "Építés 15. Erőmű, ércfúró → kohó → összeszerelő ← szénfúró. Szomszédos gépek vagy szalagok, hidak kapcsolódnak."),
      );
    },
  };
}
function front(u, s) {
  const { rect, txt, click, clear, dispose, ball } = s,
    { button, ask, finish, level, help, stat, select, toast } = u;
  let W = 64,
    H = 36,
    N = W * H,
    land = [],
    owner = Array(N).fill(-1),
    build = {},
    army = [120, 80, 80, 80],
    cash = 110,
    colors = [ice, red, gold, "#ad9ff0"],
    t = 0,
    last = 0,
    allies = [0, 0, 0, 0],
    start = false,
    target = -1,
    wave = 0,
    voyages = [],
    names = [
      "Terjeszkedés",
      "Város",
      "Kikötő",
      "Erőd",
      "Légvédelem",
      "Siló",
      "Flotta",
      "Szövetség",
      "Partraszállás",
      "Atom",
      "Hidrogén",
      "Többfejes",
    ],
    sel = select(names);
  let ratio = document.createElement("input");
  ratio.type = "range";
  ratio.min = 5;
  ratio.max = 95;
  ratio.value = 45;
  ratio.style.width = "110px";
  sel.after(ratio);
  let X = (i) => i % W,
    Y = (i) => Math.floor(i / W),
    near = (i) =>
      [
        i - W,
        i + W,
        ...(X(i) ? [i - 1] : []),
        ...(X(i) < 63 ? [i + 1] : []),
      ].filter((j) => j >= 0 && j < N),
    dist = (i, j) => Math.hypot(X(i) - X(j), Y(i) - Y(j));
  for (let i = 0; i < N; i++) {
    let x = X(i),
      y = Y(i),
      r =
        Math.sin(x * 0.31 + y * 0.14) +
        Math.cos(y * 0.44) +
        Math.sin(x * 0.54 - y * 0.28);
    land[i] =
      Math.abs(x - 32 - 3 * Math.sin(y * 0.34)) < 2 || r < -1.8
        ? 0
        : r < 0.7
          ? 1
          : r < 1.6
            ? 2
            : 3;
  }
  const owns = (k) =>
      Object.keys(build).some((i) => build[i] === k && owner[i] === 0),
    loss = (f) => (army[0] = Math.max(1, army[0] - f * 14));
  function claim(i, p) {
    owner[i] = p;
    for (let j of near(i))
      if (land[j] && near(j).every((h) => owner[h] === p)) owner[j] = p;
  }
  click((x, y) => {
    let i = Math.floor(x / 15) + Math.floor(y / 15) * W,
      k = sel.selectedIndex,
      p = owner[i];
    if (!land[i]) return toast("Válassz szárazföldet.");
    if (!start) {
      ask(
        "Kezdőhely",
        () => {
          claim(i, 0);
          for (let j = 1; j <= 3; j++) {
            let v;
            do v = rnd(N);
            while (!land[v] || owner[v] >= 0 || dist(v, i) < 12);
            claim(v, j);
          }
          start = true;
        },
        loss,
      );
      return;
    }
    if (k === 0) {
      ask(
        "Határterjeszkedés",
        () => {
          target = i;
          wave = Math.floor((army[0] * ratio.value) / 100);
          army[0] -= wave;
          if (p > 0 && allies[p] > 0) {
            allies[p] = 0;
            wave = Math.floor(wave / 2);
            toast("Árulás · felezett erő");
          }
        },
        loss,
      );
      return;
    }
    if (k <= 6) {
      if (
        p !== 0 ||
        cash < 25 ||
        (k === 2 && !near(i).some((j) => !land[j])) ||
        (k === 6 && !owns(2))
      )
        return toast(
          "Saját terület és 25 érme kell. Kikötő csak parton, flotta csak kikötővel.",
        );
      ask(
        names[k],
        () => {
          cash -= 25;
          build[i] = k;
        },
        loss,
      );
      return;
    }
    if (k === 7) {
      if (p > 0) ask("Szövetség", () => (allies[p] = 45), loss);
      return;
    }
    if (k === 8) {
      if (owns(2) && owns(6) && near(i).some((j) => !land[j]))
        ask("Partraszállás", () => claim(i, 0), loss);
      else toast("Kikötő, flotta és partmenti cél szükséges.");
      return;
    }
    if (!owns(5) || cash < 50) return toast("Siló és 50 érme szükséges.");
    ask(
      names[k],
      () => {
        cash -= 50;
        for (let j = 0; j < N; j++)
          if (owner[j] > 0 && dist(i, j) < [2, 3, 4][k - 9] && build[j] !== 4)
            owner[j] = -1;
      },
      loss,
    );
  });
  return {
    dispose,
    tick(dt) {
      t += dt;
      clear();
      let counts = army.map((_, j) => owner.filter((p) => p === j).length);
      if (start && t - last > 0.45) {
        last = t;
        level(counts[0]);
        if (!counts[0]) finish("Elveszett a birodalom", false);
        else if (counts[0] > land.filter(Boolean).length * 0.55)
          finish("Tiéd a többség!");
        for (let p = 0; p < 4; p++) {
          allies[p] = Math.max(0, allies[p] - 0.45);
          army[p] += 2 + Math.sqrt(counts[p]) * 0.28;
          let f = new Set();
          for (let i = 0; i < N; i++)
            if (owner[i] === p) {
              if (build[i] === 1) army[p] += 3;
              if (!p && build[i] === 2 && rnd(9) === 0)
                voyages.push({ x: X(i), y: Y(i), d: X(i) > 32 ? -1 : 1 });
              for (let j of near(i))
                if (
                  land[j] &&
                  owner[j] !== p &&
                  !(owner[j] === 0 && allies[p]) &&
                  !(p === 0 && allies[owner[j]])
                )
                  f.add(j);
            }
          let arr = [...f];
          if (p === 0) {
            cash += 1;
            if (!wave) continue;
            arr.sort((a, b) => dist(a, target) - dist(b, target));
          } else arr.sort(() => Math.random() - 0.5);
          for (let j of arr.slice(0, p ? 1 : 6)) {
            let cost =
              land[j] + (owner[j] >= 0 ? 5 : 0) + (build[j] === 3 ? 18 : 0);
            if ((p ? army[p] : wave) < cost) {
              if (!p) wave = 0;
              break;
            }
            if (p) army[p] -= cost;
            else wave -= cost;
            claim(j, p);
            if (!p && j === target) {
              army[0] += wave;
              wave = 0;
              break;
            }
          }
        }
      }
      for (let i = 0; i < N; i++) {
        let x = X(i) * 15,
          y = Y(i) * 15;
        rect(
          x,
          y,
          15,
          15,
          owner[i] < 0
            ? ["#1b496a", "#628d79", "#789785", "#a4b9bd"][land[i]]
            : colors[owner[i]],
          0,
        );
        if (land[i] > 1)
          rect(x + 4, y + 4, 7, land[i] === 2 ? 2 : 7, "#162a3940", 1);
        if (build[i])
          txt(
            ["", "V", "K", "E", "L", "S", "F"][build[i]],
            x + 7,
            y + 8,
            12,
            "#102637",
          );
      }
      voyages = voyages.filter((v) => {
        v.x += dt * 4 * v.d;
        ball(v.x * 15, v.y * 15, 5, gold);
        if (v.x < 0 || v.x > 64) {
          cash += 15;
          return false;
        }
        return true;
      });
      stat(
        "Terület " +
          counts[0] +
          " · Erő " +
          Math.floor(army[0]) +
          " · Érme " +
          cash +
          " · " +
          ratio.value +
          "% · Hullám " +
          wave,
      );
      help(
        start
          ? "Válassz műveletet, majd célmezőt. A csúszka az elküldött erő aránya. Építés 25 érme. Szövetség " +
              Math.ceil(Math.max(...allies)) +
              " mp. Cél a szárazföld 55%-a."
          : "Kattints egy zöld szárazföldre a kezdéshez. A sötétkék az óceán.",
      );
    },
  };
}
