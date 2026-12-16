import { createServer } from "node:http";
import { readFileSync as read } from "node:fs";
import { randomBytes } from "node:crypto";
import { buildSync } from "esbuild";
import { DatabaseSync } from "node:sqlite";
import { createEngine } from "./engine.js";
const bundle = buildSync({
  write: false,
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
const api = createEngine({
  get,
  put,
  cfg,
  names,
  randomHex: (size) => randomBytes(size).toString("hex"),
});
createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (
    req.url === "/api" &&
    req.headers.origin === "https://ptnetworkmechwart.github.io"
  ) {
    res.setHeader("Access-Control-Allow-Origin", req.headers.origin);
    res.setHeader("Vary", "Origin");
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Authorization, Content-Type",
    );
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Max-Age", "600");
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      return res.end();
    }
  }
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
    res.end(
      req.url === "/app.js"
        ? bundle
        : read("public" + (req.url === "/" ? "/index.html" : req.url)),
    );
  } catch (e) {
    if (typeof e !== "string") console.error(e);
    res.end(
      JSON.stringify({
        error: typeof e === "string" ? e : "Sikertelen művelet.",
      }),
    );
  }
}).listen(process.env.PORT || 3817, "127.0.0.1");
