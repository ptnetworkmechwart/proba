import test from "node:test";
import assert from "node:assert/strict";
import { bank } from "./tasks.js";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
test("Feladatbank", () => {
  assert.deepEqual(
    Object.values(bank[9]).map((q) => q.length),
    [30, 30, 30, 56, 56],
  );
  for (let g of Object.values(bank))
    for (let list of Object.values(g)) {
      assert.equal(new Set(list.map((q) => q.q + q.diagram)).size, list.length);
      for (let q of list) {
        assert.ok(q.choices.includes(q.a));
        assert.ok(q.choices.length >= 2);
        assert.ok(q.h);
      }
    }
});
test("Jogosultság, hibás válasz, feladatcsere, ranglista és közös szoba", async (ctx) => {
  let dir = mkdtempSync(join(tmpdir(), "holiget-")),
    port = 40000 + Math.floor(Math.random() * 20000);
  writeFileSync(
    join(dir, "config.json"),
    JSON.stringify({ teacher: "teacher-test", code: "class-test" }),
  );
  writeFileSync(join(dir, "names.json"), "{}");
  let proc = spawn(process.execPath, ["server.js"], {
    env: { ...process.env, PORT: port, DB: ":memory:", CONFIG_DIR: dir },
    stdio: "inherit",
  });
  ctx.after(() => {
    proc.kill();
    rmSync(dir, { recursive: true });
  });
  let url = "http://127.0.0.1:" + port;
  for (let i = 0; i < 80; i++) {
    try {
      await fetch(url);
      break;
    } catch {
      await wait(100);
    }
  }
  function client(n) {
    let token = "";
    return async (op, b = {}) => {
      let r = await fetch(url + "/api", {
          method: "POST",
          headers: { authorization: token, "content-type": "application/json" },
          body: JSON.stringify({ op, g: 12, m: 9, n, ...b }),
        }),
        v = await r.json();
      if (v?.token) token = v.token;
      return v;
    };
  }
  let a = client("Minta Anna"),
    b = client("Minta Béla"),
    t = client("Teszt");
  assert.ok((await a("scores")).error);
  for (let c of [a, b]) await c("auth", { pass: "class-test" });
  assert.ok((await a("toggle", { t: "IPv6" })).error);
  let teacher = await t("teacher", { pass: "teacher-test" });
  for (let [topic] of teacher.topics[12])
    if (topic !== "STP") await t("toggle", { t: topic });
  await a("start");
  let q = await a("task");
  assert.equal(q.a, undefined);
  assert.equal((await a("answer", { answer: "x" })).ok, false);
  let r = await a("task");
  assert.notEqual(q.q, r.q);
  let answer = bank[12].STP.find((x) => x.q === r.q).a;
  assert.equal((await a("answer", { answer })).ok, true);
  assert.ok((await a("answer", { answer })).error);
  await a("result", { win: true, level: 5 });
  await a("result", { win: true });
  let score = (await b("scores"))["Minta Anna"][9];
  assert.equal(score.right, 1);
  assert.equal(score.wins, 1);
  assert.equal(score.level, 5);
  let room = (await a("create")).code;
  assert.equal((await b("join", { room })).p.length, 2);
  await a("room", { act: "start", count: 2, room });
  let die = (await a("room", { room, act: "roll" })).die;
  assert.equal((await b("room", { room })).die, die);
  await wait(2050);
  await a("room", { room, act: "ok" });
  await a("room", { room, act: "move", i: 0 });
  assert.equal((await b("room", { room })).p[0].x[0], die - 1);
  await t("reset");
  assert.deepEqual(await a("scores"), {});
});
