import { buildSync } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const api = new URL(readFileSync("class-server.txt", "utf8").trim());
if (api.protocol !== "https:" || api.origin !== api.href.slice(0, -1))
  throw Error("Hibás kiszolgálócím");
const js = buildSync({
  entryPoints: ["main.js"],
  bundle: true,
  minify: true,
  write: false,
}).outputFiles[0].contents;
const hash = createHash("sha256").update(js).digest("hex").slice(0, 12);
writeFileSync("game.js", js);
writeFileSync(
  "index.html",
  readFileSync("public/index.html", "utf8")
    .replace(
      "<title>",
      '<meta name="class-api" content="' + api.origin + '/api">\n    <title>',
    )
    .replace('href="/style.css"', 'href="./public/style.css?v=' + hash + '"')
    .replace('src="/app.js"', 'src="./game.js?v=' + hash + '"'),
);
writeFileSync(".nojekyll", "");
