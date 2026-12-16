import { createEngine } from "./engine.js";
const endpoint =
  document.querySelector('meta[name="class-api"]')?.content || "/api";
let guest = false,
  local;
function guestMode() {
  const cfg = { code: crypto.randomUUID() };
  const run = createEngine({
    guest: true,
    cfg,
    names: {},
    randomHex: () => crypto.randomUUID().replaceAll("-", ""),
    get: (k, d) =>
      JSON.parse(localStorage.getItem("holiget/" + k) ?? "null") ?? d,
    put: (k, v) => localStorage.setItem("holiget/" + k, JSON.stringify(v)),
  });
  const req = { headers: {}, socket: { remoteAddress: "local" } };
  req.headers.authorization = run({ op: "auth", pass: cfg.code }, req).token;
  local = (b) => structuredClone(run(b, req));
  guest = true;
  names = {};
  d.close();
  choose();
}
import { sky, snow, seq, art } from "./art.js";
import { boards } from "./boards.js";
import { action } from "./action.js";
import { industry } from "./industry.js";
const $ = (s) => document.querySelector(s),
  main = $("main"),
  head = $("header"),
  d = $("dialog"),
  btn = (t, id, c = "") => `<button id="${id}" class="${c}">${t}</button>`,
  logo = '<div class="logo">' + snow + "Hóliget</div>",
  titles =
    "Sakk-Párbaj|Hócsata Aréna|Téli Akadálypálya|Hótakarító Szimulátor|Hóvár Védelem|Négy a Sorban|Téli Páros Kaland|Téli Foci Aréna|F1 3D Nagydíj|Ki Nevet a Végén|A Tojásgyár|3D Automatizált Gyárváros|3D Téli Város és Citadella|Logisztika és Úthálózat Mester|Téli Front · Birodalom és Hódítás|Gyakorló".split(
      "|",
    );
let g,
  n,
  m,
  token,
  teacher,
  names,
  timer,
  stop = () => {},
  keys = {},
  busy = false;
$("#sky").innerHTML = sky;
const toast = (t) => {
  clearTimeout(timer);
  $("#toast").textContent = t;
  timer = setTimeout(() => ($("#toast").textContent = ""), 2900);
};
async function api(op, data = {}, admin = false) {
  if (guest && !admin && op !== "teacher" && op !== "auth") {
    try {
      return local({ op, g, n, m, ...data });
    } catch (e) {
      throw Error(String(e));
    }
  }
  let r = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: admin ? teacher : token,
    },
    body: JSON.stringify({ op, g, n, m, ...data }),
  }).catch(() => null);
  if (!r?.ok)
    throw Error(
      "Az osztályszerver nem elérhető. A játék vendégként indítható.",
    );
  let v = await r.json();
  if (v?.error) throw Error(v.error);
  return v;
}
window.onunhandledrejection = (e) => {
  if (d.open) {
    let el =
      d.querySelector("output") ||
      d.appendChild(document.createElement("output"));
    el.textContent = e.reason.message;
  } else toast(e.reason.message);
};
const bind = (id, f) => ($("#" + id).onclick = f);
function page(html) {
  stop();
  stop = () => {};
  busy = false;
  d.close();
  document.body.className = "";
  head.innerHTML =
    logo +
    "<nav>" +
    (g ? btn(g + ". osztály", "grade") + btn("Ranglista", "rank") : "") +
    (n ? btn(n + " · Névváltás", "name") : "") +
    (guest ? btn("Vendég · Kilépés", "admin") : btn("Tanári oldal", "admin")) +
    "</nav>";
  main.innerHTML = html;
  scrollTo(0, 0);
  if (g) {
    bind("grade", grades);
    bind("rank", () => ranking());
  }
  if (n) bind("name", choose);
  bind("admin", () => (guest ? location.reload() : login(true)));
}
function login(ad = false) {
  d.innerHTML =
    "<form><h2>" +
    (ad ? "Tanári oldal" : "Belépés az osztályba") +
    "</h2><label>" +
    (ad ? "Tanári jelszó" : "Osztálykód") +
    '<input type="password" required autofocus></label>' +
    btn("Belépés", "enter", "primary") +
    " " +
    btn("Mégse", "cancel") +
    "</form>" +
    (ad
      ? ""
      : '<hr style="opacity:.2"><button id="guest">Játék vendégként</button><p>Osztálykód nélkül is játszhatsz. A mentések és az eredmények ebben a böngészőben maradnak. Online szobához lépj be az osztályoddal.</p>');
  if (!ad) bind("guest", guestMode);
  d.showModal();
  bind("cancel", (e) => {
    e.preventDefault();
    d.close();
  });
  d.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    let r = await api(ad ? "teacher" : "auth", {
      pass: d.querySelector("input").value,
    });
    d.close();
    if (ad) {
      teacher = r.token;
      admin(r.topics);
    } else {
      token = r.token;
      names = r.names;
      choose();
    }
  };
}
function grades() {
  g = n = null;
  page(
    '<div class="center"><div class="hero"><div class="tag">Hóliget &nbsp; / &nbsp; 16 téli játék</div><h1>Válassz évfolyamot!</h1><p>Kalandok, fejtörők és párbajok várnak a hóban.</p><div class="grades">' +
      [9, 11, 12]
        .map((x, i) => btn(art([4, 8, 12][i]) + x + ". osztály", "g" + x))
        .join("") +
      "</div></div></div>",
  );
  for (let x of [9, 11, 12])
    bind("g" + x, () => {
      g = x;
      if (names) choose();
      else login();
    });
}
function choose() {
  n = null;
  page(
    '<section class="panel"><div class="tag">' +
      g +
      '. osztály</div><h2>Ki játszik?</h2><form><input id="search" maxlength="50" placeholder="' +
      (guest || g === 12
        ? guest
          ? "Játékosnév"
          : "Teljes neved"
        : "Keresés a névsorban") +
      '"> ' +
      (guest || g === 12 ? btn("Tovább", "next", "primary") : "") +
      '</form><div class="roster"></div></section>',
  );
  let input = $("#search"),
    norm = (s) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  function filter() {
    if (guest || g === 12) return;
    $(".roster").innerHTML = "";
    for (let name of names[g].split(", "))
      if (norm(name).includes(norm(input.value))) {
        let el = document.createElement("button");
        el.textContent = name;
        el.onclick = () => {
          n = name;
          menu();
        };
        $(".roster").append(el);
      }
  }
  $("form").onsubmit = (e) => {
    e.preventDefault();
    if (!guest && g !== 12) return $(".roster button")?.click();
    let a = input.value.trim().replace(/ +/g, " ");
    if (!/^[\p{L} .’'-]{2,50}$/u.test(a))
      return toast("Írd be a teljes neved.");
    n = a;
    menu();
  };
  input.oninput = filter;
  filter();
  input.focus();
}
function admin(data) {
  page(
    '<section class="panel"><div class="row spread"><h2>Feladatok kezelése</h2>' +
      btn("Vissza", "back") +
      "</div><p>A kiemelt témakörök aktívak. A módosítás azonnal érvényes.</p>" +
      Object.entries(data)
        .map(
          ([k, arr]) =>
            '<h3 style="margin-top:22px">' +
            k +
            '. osztály</h3><div class="row">' +
            arr
              .map(([t, l, o], i) =>
                btn(
                  (o ? "Ki · " : "Be · ") + t + " (" + l + ")",
                  "t" + k + "x" + i,
                  o ? "" : "on",
                ),
              )
              .join("") +
            btn("Ranglista törlése", "r" + k) +
            "</div>",
        )
        .join("") +
      "</section>",
  );
  bind("back", () => {
    teacher = null;
    n ? menu() : grades();
  });
  for (let [k, arr] of Object.entries(data)) {
    arr.forEach(([t], i) =>
      bind("t" + k + "x" + i, async () =>
        admin(await api("toggle", { g: +k, t }, true)),
      ),
    );
    bind("r" + k, async () => {
      if (confirm(k + ". osztály összes eredményét törlöd?")) {
        admin(await api("reset", { g: +k }, true));
        toast("Eredmények törölve.");
      }
    });
  }
}
const clock = (s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
async function ranking(j = -1) {
  let data = await api("scores"),
    list = (names[g]?.split(", ") || Object.keys(data))
      .map((name) => {
        let a = data[name] || {},
          r = j < 0 ? Object.values(a) : [a[j] || {}],
          sum = (k) => r.reduce((s, v) => s + (v[k] || 0), 0);
        return {
          name,
          r: sum("right"),
          w: sum("wins"),
          l: sum("level"),
          b: sum("best"),
        };
      })
      .sort((a, b) => b.w - a.w || b.l - a.l || b.r - a.r || a.b - b.b);
  page(
    '<section class="panel" style="overflow:auto"><div class="row spread"><h2>Ranglista</h2><select id="sort"><option value="-1">Osztályösszesítő</option>' +
      titles
        .map((t, i) => '<option value="' + i + '">' + t + "</option>")
        .join("") +
      "</select>" +
      btn("Vissza", "back") +
      "</div><table><tr><th>Tanuló</th><th>Helyes</th><th>Győzelem</th><th>" +
      (j < 0 ? "Szintek összege" : "Rekord") +
      "</th><th>" +
      (j < 0 ? "Legjobb idők összege" : "Legjobb idő") +
      "</th></tr>" +
      list
        .map(
          (v, i) =>
            `<tr><td>${i + 1}. ${v.name}</td><td>${v.r}</td><td>${v.w}</td><td>${v.l}</td><td>${v.b ? clock(v.b) : "–"}</td></tr>`,
        )
        .join("") +
      "</table></section>",
  );
  $("#sort").value = j;
  $("#sort").onchange = (e) => ranking(+e.target.value);
  bind("back", n ? menu : choose);
}
const multi = [0, 1, 5, 7],
  heroes =
    "Hóőr · sorozat|Fagyvirág · fagy|Üstökös · gyorsítás|Medve · pajzs|Szél · szórás|Sarki fény · gyógyítás";
function setup(i) {
  m = i;
  let opts = {};
  if (multi.includes(i)) opts.mode = ["Ellenfél", "Gép", "Másik játékos"];
  if (i === 0)
    Object.assign(opts, {
      size: ["Tábla", "8 × 8", "6 × 6"],
      time: ["Sakkóra", "10 perc", "5 perc", "15 perc"],
    });
  if (i === 1)
    Object.assign(opts, {
      map: ["Pálya", "Fenyves", "Jégkert", "Falu", "Tópart", "Kanyon"],
      a: ["Első karakter", ...heroes.split("|")],
      b: ["Második karakter", ...heroes.split("|")],
    });
  if (i === 8) opts.laps = ["Körszám", "1", "2", "3", "5"];
  if (i === 9) opts.count = ["Játékosok botokkal", "2", "3", "4"];
  if (i === 10) opts.mode = ["Játékmód", "Normál", "Speedrun", "Végtelen"];
  if (!Object.keys(opts).length) opts.sound = ["Hangjelzés", "Be", "Ki"];
  d.innerHTML =
    "<h2>" +
    titles[i] +
    "</h2>" +
    Object.entries(opts)
      .map(
        ([k, [t, ...v]]) =>
          "<label>" +
          t +
          '<select id="' +
          k +
          '">' +
          v.map((s) => "<option>" + s + "</option>").join("") +
          "</select></label>",
      )
      .join("") +
    (i === 9 && !guest
      ? '<label>Szobakód csatlakozáshoz<input id="code" maxlength="6" placeholder="Üresen hagyva új szoba"></label>'
      : "") +
    btn("Játék indítása", "go", "primary") +
    " " +
    btn("Vissza", "cancel");
  d.showModal();
  if (multi.includes(i) || i === 6) {
    let label = document.createElement("label");
    label.innerHTML =
      "Második játékos" +
      (guest || g === 12
        ? '<input id="second" maxlength="50" placeholder="Teljes név">'
        : '<select id="second">' +
          names[g]
            .split(", ")
            .filter((v) => v !== n)
            .map((v) => "<option>" + v + "</option>")
            .join("") +
          "</select>");
    d.insertBefore(label, $("#go"));
    label.hidden = i !== 6;
    if (i !== 6)
      $("#mode").onchange = () => (label.hidden = !$("#mode").selectedIndex);
  }
  bind("cancel", () => d.close());
  bind("go", async () => {
    let o = {};
    for (let k in opts) o[k] = $("#" + k).selectedIndex;
    if ((multi.includes(i) && o.mode) || i === 6) {
      o.partner = $("#second").value.trim();
      if (o.partner === n || o.partner.length < 2)
        throw Error("Adj meg egy másik nevet.");
    }
    if (i === 9) {
      let code = guest ? "" : $("#code").value.trim().toUpperCase();
      o.room = await api(code ? "join" : "create", { room: code });
    }
    await start(o);
  });
}
function menu() {
  page(
    '<div style="margin-top:32px" class="tag">' +
      g +
      ". osztály &nbsp; / &nbsp; Játéktár</div><h2>Mivel játszanál, " +
      n.split(" ").at(-1) +
      '?</h2><div class="grid">' +
      titles
        .map((t, i) =>
          btn(
            art(i) +
              "<i>" +
              String(i + 1).padStart(2, "0") +
              "</i><b>" +
              t +
              "</b><small>" +
              (multi.includes(i)
                ? "1–2 játékos"
                : i === 6
                  ? "2 játékos · közösen"
                  : i === 9
                    ? "2–4 játékos · online"
                    : "1 játékos") +
              "</small>",
            "j" + i,
            "game",
          ),
        )
        .join("") +
      "</div>",
  );
  titles.forEach((_, i) => bind("j" + i, () => setup(i)));
}
function circuit([t, a, b]) {
  let box = (x, y, s) =>
    `<rect x="${x - 39}" y="${y - 15}" width="78" height="30" fill="#163b56"/><text x="${x}" y="${y + 6}" stroke="none" fill="white">${s}</text>`;
  return `<svg class="diagram" viewBox="0 0 360 140" stroke="#90eedb" stroke-width="2" fill="none" text-anchor="middle">${t === "P" ? '<path d="M25 25H335V111H25ZM25 68H335"/>' + box(180, 25, a) + box(180, 68, b) : '<path d="M25 30H335V110H25Z"/>' + box(b && t === "S" ? 114 : 180, 30, a) + (t === "S" ? box(246, 30, b) : "")}<path fill="#0c263f" d="M172 89V131H185V89Z" stroke="none"/><path d="M172 90V130M185 99V121"/><text x="260" y="98" stroke="none" fill="white">${t.length > 1 ? t + " " + (b || "") : ""}</text></svg>`;
}
let audio;
async function start(o) {
  if (o.partner) await api("start", { n: o.partner });
  await api("start");
  d.close();
  document.body.className = "play";
  head.innerHTML = logo + "<b>" + titles[m] + "</b>" + btn("Menü", "exit");
  bind("exit", menu);
  main.innerHTML =
    '<div class="bar"><strong id="stats"></strong><div id="tools" class="row"></div></div><div id="stage"></div><div class="bar" id="help"></div>';
  let stage = $("#stage"),
    alive = true,
    prev = performance.now(),
    frame,
    fail = [0, 0],
    level = 0,
    right = 0,
    ended = false,
    elapsed = 0;
  keys = {};
  window.onkeydown = (e) => {
    if (!busy && !ended) {
      keys[e.code] = true;
      if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
    }
  };
  window.onkeyup = (e) => (keys[e.code] = false);
  window.onblur = () => Object.keys(keys).forEach((k) => (keys[k] = false));
  stop = () => {
    alive = false;
    cancelAnimationFrame(frame);
    window.onkeydown = window.onkeyup = null;
    game?.dispose?.();
  };
  const ui = {
    stage,
    m,
    n,
    o,
    keys,
    api,
    toast,
    clock,
    active: () => alive && !busy && !ended,
    stat: (t) => ($("#stats").textContent = t),
    help: (t) => ($("#help").innerHTML = "<b>Segítség</b> " + t),
    level: (v) => {
      if (v > level) {
        level = v;
        api("result", { level });
      }
    },
    button: (t, f) => {
      let b = document.createElement("button");
      b.textContent = t;
      b.onclick = () => {
        if (ui.active()) f();
      };
      $("#tools").append(b);
      return b;
    },
    select: (a) => {
      let s = document.createElement("select");
      s.innerHTML = a.map((t) => "<option>" + t + "</option>").join("");
      $("#tools").append(s);
      return s;
    },
    finish: (t, win = true, other = false) => {
      if (ended || !alive) return;
      ended = true;
      api("result", { win, level });
      if (o.partner)
        api("result", { win: m === 6 ? win : other, level, n: o.partner });
      d.innerHTML =
        '<div class="tag">' +
        titles[m] +
        "</div><h2>" +
        t +
        "</h2><p>" +
        right +
        " helyes megoldás · " +
        clock(Math.floor(elapsed)) +
        "</p>" +
        btn(m === 3 && win ? "Újrakezdés" : "Új játék", "again", "primary") +
        " " +
        btn("Menü", "home");
      d.showModal();
      bind("again", () => {
        let restart = m === 3 && win;
        menu();
        if (restart) start(o);
        else setup(m);
      });
      bind("home", menu);
    },
    ask: async (label, yes, no = () => {}, p = 0) => {
      if (!ui.active()) return;
      busy = true;
      window.onblur();
      try {
        let student = p && o.partner ? o.partner : n;
        let q = await api("task", { n: student });
        if (o.partner) label = student + " · " + label;
        if (!alive) return;
        d.innerHTML =
          '<div class="tag">' +
          label +
          "</div><h3>" +
          q.q +
          "</h3>" +
          (q.diagram ? circuit(q.diagram) : "") +
          '<div class="choices">' +
          q.choices
            .map((a, i) => btn("<span>" + (i + 1) + "</span>" + a, "a" + i))
            .join("") +
          "</div>" +
          (q.h
            ? "<details><summary>Súgó</summary><p>" + q.h + "</p></details>"
            : "");
        d.showModal();
        q.choices.forEach((answer, i) =>
          bind("a" + i, async () => {
            d.querySelectorAll("button").forEach((b) => (b.disabled = true));
            try {
              let r = await api("answer", { answer, level, n: student });
              if (!alive) return;
              d.close();
              busy = false;
              if (o.sound !== 1) {
                try {
                  audio ??= new AudioContext();
                  let a = audio.createOscillator(),
                    v = audio.createGain();
                  v.gain.value = 0.04;
                  a.frequency.value = r.ok ? 740 : 165;
                  a.connect(v).connect(audio.destination);
                  a.start();
                  a.stop(audio.currentTime + 0.14);
                } catch {}
              }
              if (r.ok) {
                right++;
                fail[p] = 0;
                toast("Helyes válasz!");
                yes();
              } else {
                let f = ++fail[p];
                toast(
                  m === 15
                    ? "Helyes válasz · " + r.a
                    : "Hibás válasz · " + f + ". hiba",
                );
                no(f, r.a);
              }
            } catch (e) {
              busy = false;
              d.close();
              throw e;
            }
          }),
        );
      } catch (e) {
        busy = false;
        throw e;
      }
    },
  };
  d.oncancel = (e) => {
    if (document.body.className === "play") e.preventDefault();
  };
  let game = (
    [0, 4, 5, 9, 15].includes(m)
      ? boards
      : [1, 2, 3, 6, 7, 8].includes(m)
        ? action
        : industry
  )(ui);
  function loop(time) {
    if (!alive || ended) return;
    let dt = Math.min(0.09, (time - prev) / 1000);
    prev = time;
    if (!busy) {
      elapsed += dt;
      game.tick(dt);
    }
    frame = requestAnimationFrame(loop);
  }
  loop(prev);
}
grades();
