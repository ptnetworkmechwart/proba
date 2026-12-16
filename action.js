import { world } from "./world.js";
const clamp = (x, v) => Math.max(-v, Math.min(v, x)),
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  white = 0xe6f8ff,
  red = 0xe64254,
  blue = 0x2186c3,
  gold = 0xffbb39;
export function action(u) {
  let { o, m, keys: k, ask, button, level, help, stat, toast, finish } = u,
    w = world(u, m === 2 ? 16 : 22),
    { box, tree, person, draw, view, scene, dispose } = w,
    t = 0;
  const move = (a, i, s, dt) => {
    let x = i ? +!!k.ArrowRight - !!k.ArrowLeft : +!!k.KeyD - !!k.KeyA,
      z = i ? +!!k.ArrowDown - !!k.ArrowUp : +!!k.KeyS - !!k.KeyW;
    if (x || z) {
      a.rotation.y = Math.atan2(x, z);
      a.position.x = clamp(a.position.x + x * s * dt, 15);
      a.position.z = clamp(a.position.z + z * s * dt, 9);
    }
  };
  if (m === 8) return race(u, w);
  if (m !== 2) {
    box(0, 0, 33, 21, 0.4, m === 7 ? 0x4ab79d : white, -0.4);
    for (let j = -18; j <= 18; j += 3) {
      tree(j, -12);
      if (m === 1) tree(j, 12);
    }
  }
  let a = person(-10, 0, red),
    p = a.position;
  if (m === 2) {
    let stage = 1,
      hp = 5,
      v = 0,
      land = 0,
      locked = true,
      boss = 3,
      plats = [],
      drones = [],
      loot,
      gate;
    box(60, 0, 160, 40, 0.5, 0xaf4252, -4);
    for (let j = -4; j < 20; j++) {
      tree(j * 3, -8);
      box(j * 3, 0, 2.7, 16, 0.22, 0xe3725d, -3.45);
    }
    function build() {
      for (let b of [...plats, ...drones, loot, gate]) if (b) scene.remove(b);
      plats = [];
      drones = [];
      for (let i = 0; i < 9; i++) {
        let b = box(i * 5, 0, 3.8, 4, 1, i % 2 ? 0x63cfcb : white, -1);
        plats.push(b);
        if (i === 3 || i === 6)
          drones.push(box(i * 5, 0, 0.32, 4, 0.2, red, 0.2));
        if (i === 5 || i === 7)
          drones.push(box(i * 5, 0, 1, 1, 0.85, 0x233d5b, 0.5, 1));
      }
      loot = box(20, 0, 1, 1, 1, gold);
      gate = box(40, 0, 1, 3, 3, stage === 7 ? red : blue);
      p.set(0, 0, 0);
      land = 0;
      v = 0;
      locked = true;
    }
    build();
    function hurt(f) {
      hp -= f;
      p.set(0, 0, 0);
      v = 0;
      land = 0;
      if (hp <= 0) finish("Elfogytak az életek", false);
    }
    button("Láda / kapu", () => {
      if (land === 4 && locked)
        ask(
          "Láda",
          () => {
            hp++;
            locked = false;
            loot.visible = false;
          },
          hurt,
        );
      else if (land === 8)
        ask(
          stage === 7 ? "Jégóriás" : "Szintkapu",
          () => {
            if (stage === 7) {
              if (!--boss) finish("Legyőzted a jégóriást!");
              else gate.scale.y = boss;
            } else {
              level(stage++);
              build();
            }
          },
          hurt,
        );
      else toast("Állj az arany ládához vagy a kapuhoz.");
    });
    return {
      dispose,
      tick(dt) {
        t += dt;
        for (let i of [1, 2, 5, 7]) {
          let b = plats[i],
            z = Math.sin(t * (0.65 + stage * 0.1) + i) * (1 + stage * 0.22);
          if (land === i) p.z += z - b.position.z;
          b.position.z = z;
        }
        drones.forEach((b) => {
          if (b.scale.x === 1) b.position.z = Math.sin(t * 2) * 2;
        });
        let old = p.y;
        if (k.Space && land >= 0) {
          v = 10;
          land = -1;
          k.Space = false;
        }
        p.x += (+!!k.KeyD - !!k.KeyA) * dt * 6.8;
        p.z += (+!!k.KeyS - !!k.KeyW) * dt * 6;
        v -= 20 * dt;
        p.y += v * dt;
        land = -1;
        if (old >= 0 && p.y <= 0)
          land = plats.findIndex(
            (b) =>
              Math.abs(p.x - b.position.x) < 2.06 &&
              Math.abs(p.z - b.position.z) < 2.1,
          );
        if (land >= 0) {
          p.y = 0;
          v = 0;
        }
        if (stage === 7) {
          gate.position.z = Math.sin(t * 2) * 1.7;
          gate.rotation.y = t;
        }
        if (
          p.y < -3 ||
          drones.some(
            (b) =>
              Math.abs(b.position.x - p.x) < 0.54 &&
              Math.abs(b.position.z - p.z) < b.scale.z / 2 + 0.24 &&
              p.y < b.position.y + b.scale.y / 2,
          )
        )
          hurt(1);
        draw(p.x + 4, 0, 36);
        stat(
          (stage === 7 ? "Jégóriás · " + boss : "Szint " + stage + "/6") +
            " · Élet " +
            hp,
        );
        help(
          "WASD mozgás · Szóköz ugrás · " +
            (land === 4
              ? "Nyisd ki az arany ládát."
              : land === 8
                ? "Használd a kaput."
                : "Haladj jobbra, ugord át a piros lézereket és a drónokat."),
        );
      },
    };
  }
  if (m === 3) {
    let s = {
        cash: 0,
        bag: 0,
        up: [1, 1, 1, 1, 0, 0],
        zone: 1,
        time: 0,
        end: false,
        snow: Array.from({ length: 8 }, () => Array(96).fill(1)),
      },
      z = 0,
      cold = 0,
      last = 0;
    let pile = s.snow[0].map((_, i) =>
        box(
          (i % 12) * 2.35 - 12,
          Math.floor(i / 12) * 2.25 - 8,
          1.9,
          1.7,
          0.55,
          0xb7daed,
          0,
          1,
        ),
      ),
      shovel = box(0, 0, 0.32, 0.8, 0.08, 0x617387, 0, 0, a);
    let flakes = Array.from({ length: 90 }, () =>
        box(
          Math.random() * 30 - 15,
          Math.random() * 18 - 9,
          0.075,
          0.075,
          0.075,
          0xffffff,
          Math.random() * 9,
          1,
        ),
      ),
      robots = [],
      huts = [];
    shovel.position.z = 0.83;
    box(-14, 0, 2, 5, 0.25, gold);
    const labels = [
        "Lapát",
        "Zsák",
        "Sebesség",
        "Fagyvédelem",
        "Bázis",
        "Robot",
        "Új zóna",
        "Hóstop",
      ],
      sel = u.select(labels),
      zone = u.select(Array.from({ length: 8 }, (_, i) => i + 1 + ". zóna"));
    zone.onchange = () => {
      z = Math.min(s.zone - 1, zone.selectedIndex);
      zone.selectedIndex = z;
    };
    function price(i) {
      return i === 7
        ? 1500000
        : i === 6
          ? 200 * 2 ** s.zone
          : Math.round((i === 5 ? 600 : 25) * 1.7 ** s.up[i]);
    }
    const loss = (f) => (s.cash = Math.max(0, s.cash - 25 * f));
    button("Vásárlás", () => {
      let i = sel.selectedIndex,
        cost = price(i);
      if (i === 7 && (s.zone < 8 || s.time < 3600 || s.end))
        return toast("Nyolc zóna és 60 perc játék szükséges.");
      if ((i === 6 && s.zone >= 8) || s.cash < cost)
        return toast("Nem elérhető.");
      ask(
        labels[i],
        () => {
          s.cash -= cost;
          if (i === 7) s.end = true;
          else if (i === 6) {
            s.zone++;
            level(s.zone);
          } else s.up[i]++;
        },
        loss,
      );
    });
    button("Eladás", () =>
      p.x < -12 && Math.abs(p.z) < 3 && s.bag
        ? ask(
            "Hó eladása",
            () => {
              s.cash += s.bag * (2 + s.up[4]);
              s.bag = 0;
            },
            loss,
          )
        : toast("Vidd a havat a sárga telepre."),
    );
    button("Mentés", async () => {
      await u.api("save", { state: s });
      toast("Elmentve");
    });
    button("Betöltés", async () => {
      s = (await u.api("load")) || s;
      z = zone.selectedIndex = 0;
    });
    return {
      dispose,
      tick(dt) {
        s.time += dt;
        let [tool, bag, speed, coat, base, bot] = s.up,
          cap = 20 * bag ** 2;
        for (let flake of flakes) {
          flake.visible = !s.end;
          flake.position.y -= dt * 2;
          if (flake.position.y < 0) flake.position.y = 10;
        }
        while (robots.length < Math.min(20, bot))
          robots.push(box(0, 0, 0.7, 0.7, 0.6, blue));
        robots.forEach((v, i) => {
          v.visible = i < bot;
          v.position.x = Math.sin(s.time + i) * 12;
          v.position.z = (i % 9) * 2 - 8;
        });
        while (huts.length < Math.min(9, base))
          huts.push(box(-15, huts.length + 1, 1, 1, 1.8, 0xb85749));
        huts.forEach((h, i) => (h.visible = i < base));
        move(a, 0, Math.min(15, 4 + speed), dt);
        shovel.scale.x = 0.22 + tool * 0.16;
        if ((cold += dt) > 30 * coat) {
          s.bag = Math.floor(s.bag * 0.75);
          cold = 0;
          toast("Hidegbetörés · A hó negyede elveszett.");
        }
        pile.forEach((b, i) => {
          if (
            s.snow[z][i] &&
            dist(p, b.position) < 0.6 + 0.15 * tool &&
            s.bag < cap
          ) {
            s.snow[z][i] = 0;
            s.bag = Math.min(cap, s.bag + tool * (z + 1));
          }
          b.visible = !!s.snow[z][i];
        });
        if (s.time - last > 1) {
          last = s.time;
          if (!s.end) {
            for (let j = 0; j < 12; j++)
              s.snow[z][Math.floor(Math.random() * 96)] = 1;
            s.cash += bot * s.zone * (base + 1) * 3;
          } else if (!s.snow.flat().some(Boolean))
            finish("Minden zóna tiszta!");
        }
        draw();
        stat(
          s.cash +
            " érme · Zsák " +
            s.bag +
            "/" +
            cap +
            " · " +
            u.clock(Math.floor(s.time)) +
            " · " +
            s.zone +
            " zóna",
        );
        help(
          "WASD · Sétálj a hóra. Eladás balra a sárga telepen. " +
            labels[sel.selectedIndex] +
            " · ár " +
            price(sel.selectedIndex) +
            " · Szintek " +
            s.up.join("/") +
            (s.end
              ? " · Maradt " + s.snow.flat().filter(Boolean).length
              : " · Hóstop 60 perctől."),
        );
      },
    };
  }
  let b = person(10, 0, blue),
    ps = [a, b],
    q = b.position;
  if (m === 6) {
    let st = 1,
      crates = [],
      pads = [],
      lift = box(12, 0, 5, 6, 0.25, 0x48cbd1),
      terminal = box(14, 0, 1, 2, 2, gold),
      open = false;
    function reset() {
      p.set(-12, 0, -3);
      q.set(-12, 0, 3);
      open = false;
      for (let i = 0; i < 2; i++) {
        let z = i ? 3 : -3;
        crates[i] ??= box(0, z, 1.6, 1.6, 1.6, 0xc3783e);
        pads[i] ??= box(0, z, 2.4, 2.4, 0.15, 0x4eb797);
        crates[i].position.x = -6;
        crates[i].position.z = z;
        pads[i].position.x = st;
        pads[i].position.z = z + (st > 2 ? (i ? -1 : 1) * (st - 2) * 0.5 : 0);
      }
    }
    reset();
    button("Alaphelyzet", reset);
    button("Terminál", () => {
      if (open && ps.every((v) => dist(v.position, lift.position) < 3.2))
        ask(
          "Első terminál",
          () =>
            ask(
              "Második terminál",
              () => {
                level(st);
                if (++st > 5) finish("Együtt célba értetek!");
                else reset();
              },
              reset,
              1,
            ),
          reset,
        );
      else toast("Mindketten álljatok a liftre.");
    });
    return {
      dispose,
      tick(dt) {
        ps.forEach((v, i) => {
          let old = v.position.clone();
          move(v, i, 5, dt);
          for (let c of crates)
            if (dist(c.position, v.position) < 1.32) {
              c.position.x += v.position.x - old.x;
              c.position.z += v.position.z - old.z;
            }
          v.position.y =
            dist(v.position, lift.position) < 3 ? lift.position.y : 0;
        });
        open = pads.every((r) =>
          crates.some((c) => dist(c.position, r.position) < 1.2),
        );
        lift.position.y = Math.max(
          0.12,
          Math.min(2, lift.position.y + (open ? 1 : -1) * dt * 2),
        );
        draw();
        stat("Pálya " + st + "/5");
        help(
          "Piros WASD · Kék nyilak · " +
            (open
              ? "Álljatok a liftre, majd használjátok a terminált."
              : "Toljatok egy-egy ládát a két zöld lapra."),
        );
      },
    };
  }
  let hp = m === 1 ? [10, 10] : [0, 0],
    cd = [0, 0],
    fx = [0, 0],
    power = [-1, -1],
    frozen = [0, 0],
    shots = [],
    gates = [],
    loads = [6, 6],
    chests = [],
    ball,
    vx = 0,
    vz = 0;
  let walls = [];
  if (m === 1) {
    a.rotation.y = Math.PI / 2;
    b.rotation.y = -Math.PI / 2;
    for (let j = 0; j < 4 + o.map; j++)
      gates.push(
        box(
          Math.sin(j * 4 + o.map) * 5,
          -8 + (j * 16) / (3 + o.map),
          2,
          2,
          2,
          0x41819e,
        ),
      );
    for (let i of [-1, 1]) chests.push(box(i * 8, 5, 1.3, 1.3, 1.3, gold));
  } else {
    for (let side of [-1, 1]) {
      walls.push(box(side * 15, 0, 0.28, 6, 2, 0x83dafa));
      box(side * 13, 0, 0.085, 10, 0.04, white);
      for (let dir of [-1, 1]) {
        box(side * 14.5, dir * 5, 3, 0.1, 0.04, white);
        box(0, dir * 9.5, 32, 0.08, 0.04, white);
      }
      box(side * 15, 0, 0.25, 6, 0.25, white, 2);
    }
    for (let i = 0; i < 60; i++)
      box(
        Math.sin(i * 0.10472) * 3,
        Math.cos(i * 0.10472) * 3,
        0.34,
        0.34,
        0.04,
        white,
      );
    ball = box(0, 0, 1, 1, 1, white, 0, 1);
    box(0, 0, 0.12, 20, 0.02, white);
    for (let i of [-1, 1])
      for (let j of [-1, 1]) box(i * 15, j * 3, 0.4, 0.4, 2, white);
  }
  let sel =
    m === 7
      ? u.select([
          "Turbó",
          "Szuperlövés",
          "Jégkapufal",
          "Mágnes",
          "Fagyasztás",
          "Óriás",
        ])
      : null;
  function skill(i) {
    let j = m === 7 ? sel.selectedIndex : i ? o.b : o.a;
    ask(
      "Képesség · " + (i + 1) + ". játékos",
      () => {
        power[i] = j;
        fx[i] = 8;
        if (j === (m === 7 ? 4 : 1)) frozen[1 - i] = 3;
        if (m === 1 && j === 5) hp[i] += 3;
      },
      (f) => (frozen[i] = f * 2),
      i,
    );
  }
  ps.forEach((v, i) => {
    if (i && !o.mode) return;
    button(i + 1 + ". " + (sel ? "Képesség" : "Ulti"), () => skill(i));
    if (!sel)
      button(i + 1 + ". Akció", () => {
        let obj = [...gates, ...chests].find(
          (g) => g.visible && dist(v.position, g.position) < 3,
        );
        ask(
          obj ? "Kapu / láda" : "Újratöltés",
          () => {
            if (obj) {
              obj.visible = false;
              if (chests.includes(obj)) hp[i] += 3;
            }
            loads[i] = 8;
          },
          (f) => (hp[i] -= f),
          i,
        );
      });
  });
  function fire(i) {
    if (cd[i] > 0 || !loads[i]) return;
    let v = ps[i],
      j = i ? o.b : o.a;
    cd[i] = power[i] === 0 ? 0.12 : 0.35 + j * 0.055;
    loads[i]--;
    for (let d of power[i] === 4 ? [-0.3, 0, 0.3] : [0]) {
      let s = box(v.position.x, v.position.z, 0.4, 0.4, 0.4, white, 1, 1);
      shots.push({
        s,
        i,
        ang: v.rotation.y + d,
        speed: 14 + j * 2,
        damage: j % 3 === 2 ? 2 : 1,
      });
    }
  }
  return {
    dispose,
    tick(dt) {
      t += dt;
      ps.forEach((v, i) => {
        cd[i] -= dt;
        if ((fx[i] -= dt) <= 0) power[i] = -1;
        if ((frozen[i] -= dt) > 0) return;
        let pos = v.position,
          old = pos.clone(),
          bot = i && !o.mode,
          s = power[i] === (sel ? 0 : 2) ? 10 : 5;
        if (bot) {
          let target = sel ? ball.position : p;
          v.rotation.y = Math.atan2(target.x - pos.x, target.z - pos.z);
          if (dist(pos, target) > (sel ? 0.5 : 6)) {
            pos.x += Math.sin(v.rotation.y) * dt * 4;
            pos.z += Math.cos(v.rotation.y) * dt * 4;
          }
          if (!sel) {
            if (!loads[i] && cd[i] < -2) loads[i] = 6;
            fire(i);
          }
        } else if (sel) move(v, i, s, dt);
        else {
          let dir = i ? +!!k.ArrowUp - !!k.ArrowDown : +!!k.KeyW - !!k.KeyS;
          v.rotation.y +=
            (i ? +!!k.ArrowLeft - !!k.ArrowRight : +!!k.KeyA - !!k.KeyD) *
            dt *
            2.6;
          pos.x = clamp(pos.x + dir * Math.sin(v.rotation.y) * dt * s, 15);
          pos.z = clamp(pos.z + dir * Math.cos(v.rotation.y) * dt * s, 9);
          if (i ? k.Enter : k.Space) fire(i);
        }
        if (gates.some((g) => g.visible && dist(pos, g.position) < 1.65))
          pos.copy(old);
        if (sel) {
          v.scale.setScalar(power[i] === 5 ? 1.8 : 1);
          let l = ball.position;
          if (power[i] === 3 && dist(pos, l) > 1.3) {
            l.x += (pos.x - l.x) * dt * 2;
            l.z += (pos.z - l.z) * dt * 2;
          }
          if (dist(pos, l) < 1.2 * v.scale.x && cd[i] <= 0) {
            cd[i] = 0.25;
            let angle = bot ? Math.atan2(-15 - l.x, -l.z) : v.rotation.y;
            let speed = power[i] === 1 ? 32 : 13;
            vx = Math.sin(angle) * speed;
            vz = Math.cos(angle) * speed;
          }
        }
      });
      if (sel) {
        walls.forEach((v, i) => (v.visible = power[i] === 2));
        let l = ball.position;
        l.x += vx * dt;
        l.z += vz * dt;
        vx *= 1 - dt * 0.72;
        vz *= 1 - dt * 0.72;
        if (Math.abs(l.z) > 9) {
          vz *= -1;
          l.z = clamp(l.z, 9);
        }
        if (Math.abs(l.x) > 15) {
          let i = l.x > 0 ? 0 : 1;
          if (Math.abs(l.z) < 3 && power[1 - i] !== 2) {
            hp[i]++;
            level(hp[0]);
            p.x = -9;
            q.x = 9;
            l.x = l.z = vx = vz = 0;
            if (hp[i] >= 3) finish(i + 1 + ". játékos nyert!", !i, !!i);
          } else {
            l.x = clamp(l.x, 15);
            vx *= -1;
          }
        }
        draw();
      } else {
        shots = shots.filter(({ s, i, ang, speed, damage }) => {
          let l = s.position;
          l.x += Math.sin(ang) * dt * speed;
          l.z += Math.cos(ang) * dt * speed;
          let hit = dist(l, ps[1 - i].position) < 0.9;
          if (hit && power[1 - i] !== 3) hp[1 - i] -= damage;
          if (
            hit ||
            Math.abs(l.x) > 17 ||
            Math.abs(l.z) > 11 ||
            gates.some((g) => g.visible && dist(l, g.position) < 1.1)
          ) {
            scene.remove(s);
            return false;
          }
          return true;
        });
        if (Math.min(...hp) <= 0)
          finish(
            (hp[0] > 0 ? "Piros" : "Kék") + " nyert!",
            hp[0] > 0,
            hp[1] > 0,
          );
        view(a, 0, o.mode ? 2 : 1, 4);
        if (o.mode) view(b, 1, 2, 4);
      }
      stat(
        "Piros " +
          hp[0] +
          "   /   Kék " +
          hp[1] +
          (sel ? "" : " · Hógolyó " + loads.join(" / ")) +
          " · Hatás " +
          fx.map((v) => Math.max(0, Math.ceil(v))).join("/"),
      );
      help(
        sel
          ? "WASD / nyilak · Fuss a labdának a lövés irányában. Három gólig tart. Válassz képességet."
          : "W/S vagy fel/le · A/D vagy bal/jobb fordulás · Szóköz / Enter dobás · Akció a kapunál, ládánál vagy újratöltéshez.",
      );
    },
  };
}
function race(u, w) {
  const { keys: k, ask, stat, help, button, o, finish, level, toast } = u,
    { box, person, view, tree, scene, dispose } = w;
  let track = 0,
    road = [],
    cars = [red, blue, gold, 0x793f96].map((c) => person(0, 0, c, true)),
    pts = [0, 0, 0, 0],
    up = [0, 0, 0],
    laps = [1, 2, 3, 5][o.laps],
    a = [],
    count,
    rank,
    between = false,
    repair,
    boost,
    pit = false,
    service;
  box(0, 0, 320, 320, 0.4, white, -0.4);
  function point(t, l = 0) {
    let f = t * Math.PI * 2,
      r =
        64 +
        10 * Math.sin(f * (3 + (track % 4)) + track) +
        6 * Math.cos(2 * f + track * 0.3) +
        l;
    return [Math.sin(f) * r, Math.cos(f) * r];
  }
  function build() {
    road.forEach((x) => scene.remove(x));
    road = [];
    count = 3;
    rank = [];
    pit = false;
    between = false;
    service = [false, false, false];
    boost = 0;
    repair = 0;
    for (let i = 0; i < 320; i++) {
      let t = i / 320,
        [x, z] = point(t),
        [X, Z] = point(t + 0.003125),
        angle = Math.atan2(X - x, Z - z);
      function tile(l, width, c, h) {
        let b = box(
          ...point(t, l),
          width,
          Math.hypot(X - x, Z - z) + 1.55,
          0.06,
          c,
          h,
        );
        b.rotation.y = angle;
        road.push(b);
      }
      tile(0, 11, i === 0 ? white : 0x394659, 0);
      if (i % 5 === 0) tile(0, 0.15, white, 0.07);
      for (let l of [-5, 5]) tile(l, 0.48, i % 4 < 2 ? red : white, 0.08);
      if (t > 0.55 && t < 0.85) tile(-pitOffset(t), 6, 0x748ca0, 0.1);
      if (i === 224) tile(-11, 6, gold, 0.19);
    }
    a = cars.map((_, i) => ({
      t: 0,
      l: i * 2.15 - 3.3,
      v: 0,
      done: false,
      pit: false,
      wait: 0,
      fuel: 100,
      wear: 0,
      damage: 0,
    }));
  }
  function pitOffset(t) {
    return Math.min(11, Math.max(0, Math.min(t - 0.55, 0.85 - t) * 130));
  }
  build();
  for (let i = 0; i < 80; i++) tree(...point(i / 80, 36));
  button("Box", () => {
    if (!between && !a[0].done) {
      pit = true;
      toast("Behajtás a következő boxutcába 55%-nál.");
    }
  });
  ["Kerék", "Tankolás", "Javítás"].forEach((t, i) =>
    button(t, () => {
      let p = a[0];
      if (!p.wait || service[i])
        return toast("A boxban végezhető el, kiállásonként egyszer.");
      ask(
        t,
        () => {
          service[i] = true;
          if (i === 0) p.wear = 0;
          if (i === 1) p.fuel = 100;
          if (i === 2) p.damage = 0;
          if (service.every(Boolean)) {
            p.wait = 0;
            p.done = true;
            pit = false;
          }
        },
        (f) => (repair += f * 2),
      );
    }),
  );
  let sel = u.select(["Motor", "Gumi", "Karosszéria"]);
  button("Garázs", () => {
    if (!between) return toast("A futamok között elérhető.");
    let j = sel.selectedIndex;
    ask(
      sel.value,
      () => {
        up[j]++;
        build();
      },
      (f) => (pts[0] -= f),
    );
  });
  button("Tovább", () => {
    if (between) build();
  });
  return {
    dispose,
    tick(dt) {
      let p = a[0];
      if (between) {
        stat(
          "Futam vége · " +
            (rank.indexOf(0) + 1) +
            ". hely · Pontok " +
            pts.join(" / "),
        );
        help("Válassz egy fejlesztést a garázsban, vagy indulj tovább.");
        return;
      }
      if (count > 0) count -= dt;
      else if (repair > 0) repair -= dt;
      else
        a.forEach((v, i) => {
          if (rank.includes(i)) return;
          let f = v.t % 1;
          if (v.wait) {
            if (i && (v.wait -= dt) <= 0) {
              v.wait = 0;
              v.done = true;
            }
            return;
          }
          if (i) v.v = 0.017 + i * 0.0016 + track * 0.0007;
          else {
            v.v = Math.max(
              0,
              Math.min(
                0.03 + up[0] * 0.00035,
                v.v +
                  dt *
                    (k.ArrowUp || k.KeyW
                      ? 0.018
                      : k.ArrowDown || k.KeyS
                        ? -0.035
                        : -0.004),
              ),
            );
            v.l +=
              dt *
              7 *
              (+!!(k.ArrowRight || k.KeyD) - !!(k.ArrowLeft || k.KeyA));
            if (Math.abs(v.l) > 4.4) {
              v.damage += (dt * 12) / (1 + up[2]);
              v.l = clamp(v.l, 4.4);
            }
            if (
              Math.abs(Math.sin(f * 2 * Math.PI * (3 + (track % 4)) + track)) >
                0.89 &&
              v.v > 0.027
            )
              v.damage += (dt * 2) / (up[2] + 1);
          }
          if (!v.done && f >= 0.55 && f < 0.59 && (i || pit || v.t >= laps - 1))
            v.pit = true;
          if (v.pit && f > 0.85) v.pit = false;
          let delta =
            v.v *
            dt *
            (v.pit ? 0.55 : 1) *
            (v.fuel <= 0 || v.wear > 95 || v.damage > 95 ? 0.4 : 1);
          v.t += delta;
          v.fuel -= delta * 27;
          v.wear += (delta * 23) / (1 + up[1]);
          if (v.pit && !v.done && f >= 0.7) {
            v.wait = i ? 5 : 1;
          }
          if (v.t >= laps && v.done) {
            rank.push(i);
            pts[i] += [10, 6, 4, 2][rank.length - 1];
          }
        });
      cars.forEach((c, i) => {
        let v = a[i],
          f = v.t % 1,
          l = v.pit ? -pitOffset(f) : v.l,
          [x, z] = point(f, l),
          [X, Z] = point(f + 0.002, l);
        c.position.set(x, 0.26, z);
        c.rotation.y = Math.atan2(X - x, Z - z);
      });
      view(cars[0]);
      stat(
        "Futam " +
          (track + 1) +
          "/10 · Kör " +
          Math.min(laps, 1 + Math.floor(p.t)) +
          "/" +
          laps +
          " · " +
          Math.floor((p.t % 1) * 100) +
          "% · Üzemanyag " +
          Math.max(0, Math.ceil(p.fuel)) +
          "% · Kopás " +
          Math.floor(p.wear) +
          "% · Sérülés " +
          Math.floor(p.damage) +
          "%",
      );
      help(
        count > 0
          ? "Rajt · " + Math.ceil(count)
          : repair > 0
            ? "Időbüntetés · " + Math.ceil(repair)
            : p.wait
              ? "Box · " +
                ["Kerék", "Tankolás", "Javítás"]
                  .filter((_, i) => !service[i])
                  .join(" · ")
              : rank.includes(0)
                ? "A többi autó befutójára várunk."
                : (p.wear > 75 || p.damage > 70 || p.fuel < 25
                    ? "Vigyázat, szerviz szükséges! "
                    : "") +
                  "Fel / le gáz és fék · Bal / jobb sávváltás · Lassíts a kanyarokban. " +
                  (p.done
                    ? "Kiállás teljesítve."
                    : "Kötelező box az utolsó körben automatikusan."),
      );
      if (rank.length === 4) {
        level(++track);
        between = true;
        if (track === 10) {
          let pos = 1 + pts.filter((v) => v > pts[0]).length;
          finish(
            "Összesített " + pos + ". hely · " + pts[0] + " pont",
            pos === 1,
          );
        }
      }
    },
  };
}
