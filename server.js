import { createServer } from "node:http";
import { readFileSync as read } from "node:fs";
import { randomBytes } from "node:crypto";
import { buildSync } from "esbuild";
import { DatabaseSync } from "node:sqlite";
import { bank } from "./tasks.js";
const bundle = buildSync({
  write:false,
  entryPoints: ["main.js"],
  outfile: "public/app.js",
  minify: true,
  bundle: true,
}).outputFiles[0].contents;
const json = (n) =>
    JSON.parse(read((process.env.CONFIG_DIR || "private") + "/" + n + ".json")),
  cfg = json("config"),
  names = json("names");
const db = new DatabaseSync(process.env.DB || "private/data.db");
db.exec("CREATE TABLE IF NOT EXISTS data(k TEXT PRIMARY KEY,v TEXT)");
const get = (k, d) =>
    JSON.parse(
      db.prepare("SELECT v FROM data WHERE k=?").get(k)?.v ?? "null",
    ) ?? d,
  put = (k, v) =>
    db
      .prepare("INSERT OR REPLACE INTO data VALUES(?,?)")
      .run(k, JSON.stringify(v));
setInterval(() => {
  let now = Date.now();
  for (let [id, s] of sessions)
    if (now - s.time > 43200000) sessions.delete(id);
  for (let [code, r] of rooms)
    if (now - r.created > 43200000) rooms.delete(code);
  limits.clear();
}, 3600000).unref();
let off = get("off", {}),
  scores = get("scores", {}),
  sessions = new Map(),
  rooms = new Map(),
  limits = new Map();
const id = () => randomBytes(18).toString("hex"),
  info = () =>
    Object.fromEntries(
      Object.entries(bank).map(([g, b]) => [
        g,
        Object.entries(b).map(([t, q]) => [t, q.length, !!off[g + t]]),
      ]),
    );
function api(b, req) {
  let { op, g, n, m } = b,
    key = req.headers.authorization,
    s = sessions.get(key),
    time = Date.now();
  if (op === "auth" || op === "teacher") {
    let ip = req.headers["cf-connecting-ip"] || req.socket.remoteAddress,
      tag = ip + Math.floor(time / 60000);
    if ((limits.get(tag) || 0) > 15) throw "Túl sok kísérlet. Várj egy percet.";
    let teacher = op === "teacher";
    if (!b.pass || b.pass !== (teacher ? cfg.teacher : cfg.code)) {
      limits.set(tag, (limits.get(tag) || 0) + 1);
      throw "Hibás belépési adat.";
    }
    let token = id();
    sessions.set(token, { teacher, time });
    return { token, ...(teacher ? { topics: info() } : { names }) };
  }
  if (!s || time - s.time > 43200000)
    throw "Lejárt a belépés. Frissítsd az oldalt.";
  if (s.teacher) {
    if (op === "toggle" && Object.hasOwn(bank[g], b.t)) {
      if (
        !off[g + b.t] &&
        Object.keys(bank[g]).filter((t) => !off[g + t]).length <= 1
      )
        throw "Egy témakör maradjon aktív.";
      off[g + b.t] = !off[g + b.t];
      put("off", off);
    }
    if (op === "reset") {
      delete scores[g];
      put("scores", scores);
    }
    return info();
  }
  if (![9, 11, 12].includes(g)) throw "Válassz évfolyamot.";
  if (op === "scores") return scores[g] || {};
  if (
    !/^[\p{L} .’'-]{2,50}$/u.test(n) ||
    !n.trim() ||
    (g !== 12 && !names[g].split(", ").includes(n)) ||
    !(Number.isInteger(m) && m >= 0 && m < 16)
  )
    throw "Ellenőrizd a nevet.";
  let player = g + "/" + n + "/" + m,
    room = rooms.get(b.room);
  if (op === "save") {
    put("save/" + player, b.state);
    return true;
  }
  if (op === "load") return get("save/" + player, null);
  if (op === "create" || op === "join") {
    if (op === "create") {
      let code = randomBytes(3).toString("hex").toUpperCase();
      rooms.set(
        code,
        (room = {
          code,
          g,
          created: time,
          p: [],
          turn: 0,
          die: 0,
          started: false,
        }),
      );
    }
    if (
      !room ||
      room.g !== g ||
      room.started ||
      room.p.length >= 4 ||
      room.p.some((p) => p.n === n)
    )
      throw "A szoba nem elérhető vagy már beléptél.";
    room.p.push({ n, x: [-1, -1, -1, -1] });
    s.room = room.code;
    s.n = n;
    return room;
  }
  if (op === "room") {
    if (!room || s.room !== room.code || s.n !== n) throw "Nincs kapcsolat.";
    const p = room.p[room.turn],
      next = () => {
        room.turn = (room.turn + 1) % room.p.length;
        room.die = 0;
        room.ok = false;
      };
    if (b.act === "start" && room.p[0].n === n && !room.started) {
      while (room.p.length < Math.max(2, Math.min(4, b.count)))
        room.p.push({
          bot: true,
          n: "Gép " + room.p.length,
          x: [-1, -1, -1, -1],
        });
      room.started = true;
    }
    if (room.started && !room.win && (p.bot || p.n === n)) {
      if (
        !room.die &&
        (p.bot || b.act === "roll") &&
        time > (room.until || 0)
      ) {
        room.die = 1 + Math.floor(Math.random() * 6);
        room.roll = time;
        room.msg = p.n + " dobása · " + room.die;
        room.ok = false;
      }
      if (room.die && time - room.roll >= 2000) {
        if (!p.bot && b.act === "pass") {
          room.until = time + 1000;
          next();
        } else {
          if (b.act === "ok" && s.credit) {
            room.ok = true;
            s.credit = false;
          }
          if (p.bot || room.ok) {
            let valid = p.x
                .map((x, i) => (x + room.die <= 39 ? i : -1))
                .filter((i) => i >= 0),
              i = p.bot ? valid[0] : b.i;
            if (!valid.length) next();
            else if (valid.includes(i)) {
              let pos = (p.x[i] += room.die);
              if (pos < 36)
                room.p.forEach((v, j) => {
                  if (v !== p)
                    v.x = v.x.map((x) =>
                      x >= 0 &&
                      x < 36 &&
                      (x + 9 * j) % 36 === (pos + 9 * room.turn) % 36
                        ? -1
                        : x,
                    );
                });
              if (p.x.every((x) => x === 39)) room.win = p.n;
              room.until = time + 900;
              next();
            }
          }
        }
      }
    }
    return room;
  }
  if (op === "start") {
    s.credit = false;
    delete s.task;
    s[player] = { start: time, right: 0 };
    return true;
  }
  let run = (s[player] ??= { start: time, right: 0 });
  function record(win = false) {
    let list = (scores[g] ??= {}),
      row = (list[n] ??= {}),
      v = (row[m] ??= { right: 0, wins: 0, level: 0, best: 0 });
    v.right += +!!b.correct;
    v.level = Math.max(v.level, Math.min(1e6, Math.floor(+b.level) || 0));
    if (win && !run.done && run.right) {
      run.done = true;
      v.wins++;
      if (m !== 15)
        v.best = Math.min(
          v.best || Infinity,
          Math.ceil((time - run.start) / 1000),
        );
    }
    put("scores", scores);
  }
  b.correct = false;
  if (op === "result") {
    if (run.right) record(b.win === true);
    return true;
  }
  if (op === "task") {
    let groups = Object.entries(bank[g])
        .filter(([t]) => !off[g + t])
        .map(([, q]) => q),
      pick = (a) => a[Math.floor(Math.random() * a.length)],
      q;
    do q = pick(pick(groups));
    while (q === s.last);
    s.last = q;
    s.task = { q, player };
    s.credit = false;
    let { a, ...rest } = q;
    return {
      ...rest,
      h: m === 15 ? q.h : "",
      choices: [...q.choices].sort(() => Math.random() - 0.5),
    };
  }
  if (op === "answer" && s.task?.player === player) {
    let { q } = s.task;
    delete s.task;
    if (b.answer === q.a) {
      run.right++;
      s.credit = m === 9;
      b.correct = true;
      record();
    }
    return { ok: b.correct, a: m === 15 ? q.a : "" };
  }
  throw "Érvénytelen kérés.";
}
createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (
      req.url === "/api" &&
      req.method === "POST" &&
      req.headers["content-type"] === "application/json"
    ) {
      let chunks = [],
        size = 0;
      for await (let c of req) {
        if ((size += c.length) > 200000) throw "Túl nagy mentés.";
        chunks.push(c);
      }
      res.setHeader("Content-Type", "application/json");
      return res.end(
        JSON.stringify(api(JSON.parse(Buffer.concat(chunks)), req)),
      );
    }
    let type = new Map([
      ["/", "text/html"],
      ["/style.css", "text/css"],
      ["/app.js", "text/javascript"],
    ]).get(req.url);
    if (!type) {
      res.writeHead(404);
      return res.end();
    }
    res.setHeader("Content-Type", type + "; charset=utf-8");
    res.end(req.url==="/app.js"?bundle:read("public" + (req.url === "/" ? "/index.html" : req.url)));
  } catch (e) {
    if (typeof e !== "string") console.error(e);
    res.end(
      JSON.stringify({
        error: typeof e === "string" ? e : "Sikertelen művelet.",
      }),
    );
  }
}).listen(process.env.PORT || 3817, "127.0.0.1");
