// SVG Circuit renderer matching aramerosseg_feladat.html, feszultseg_feladat.html, and eredoellenallas.html
window.renderCircuitSVG = function renderCircuitSVG(circuit) {
  const LW = 108;
  const RW = 84;
  const RH = circuit.mode === "resistance" ? 36 : 44;
  const PAD = 18;
  const GAP = 14;
  let uid = 0;

  function parse(s) {
    let i = 0;
    let n = 0;
    function p() {
      if (s[i] === "R") {
        i++;
        n++;
        return { t: "R", num: n, id: uid++ };
      }
      const t = s[i];
      i += 2;
      const c = [];
      for (;;) {
        c.push(p());
        if (s[i] === ",") {
          i++;
          continue;
        }
        break;
      }
      i++;
      return { t, c, id: uid++ };
    }
    return p();
  }

  function measure(n) {
    if (n.t === "R") {
      n.w = LW;
      n.h = RH;
      n.cy = RH / 2;
      return;
    }
    n.c.forEach(measure);
    if (n.t === "S") {
      n.w = n.c.reduce((a, c) => a + c.w, 0);
      const up = Math.max(...n.c.map((c) => c.cy));
      const dn = Math.max(...n.c.map((c) => c.h - c.cy));
      n.cy = up;
      n.h = up + dn;
    } else {
      n.w = Math.max(...n.c.map((c) => c.w)) + 2 * PAD;
      let y = 0;
      n.c.forEach((c) => {
        c.oy = y;
        y += c.h + GAP;
      });
      n.h = y - GAP;
      const a = n.c[0];
      const b = n.c[n.c.length - 1];
      n.top = a.oy + a.cy;
      n.bot = b.oy + b.cy;
      n.cy = (n.top + n.bot) / 2;
    }
  }

  const L = (o, a, b, c, d) => o.push(`<path class="w" d="M${a} ${b}L${c} ${d}"/>`);

  function draw(n, x, y, o) {
    if (n.t === "R") {
      const cy = y + n.cy;
      const bx = x + (LW - RW) / 2;
      L(o, x, cy, x + LW, cy);
      if (circuit.mode === "resistance") {
        const val = circuit.R[n.num - 1];
        o.push(
          `<rect class="box" x="${bx}" y="${y}" width="${RW}" height="${RH}" rx="6"/>` +
            `<text x="${bx + RW / 2}" y="${cy + 1}">R${n.num} = ${val} Ω</text>`
        );
      } else {
        const g = circuit.g || {};
        const k = String(n.num) in g;
        const sym = circuit.mode === "current" ? "I" : "U";
        const unit = circuit.mode === "current" ? "A" : "V";
        o.push(
          `<rect class="box${k ? "" : " q"}" x="${bx}" y="${y}" width="${RW}" height="${RH}" rx="6"/>` +
            `<text x="${bx + RW / 2}" y="${y + 14}">R${n.num}</text>` +
            `<text class="${k ? "" : "q"}" x="${bx + RW / 2}" y="${y + 31}">${sym}${n.num} = ${k ? g[n.num] + " " + unit : "?"}</text>`
        );
      }
      return;
    }
    if (n.t === "S") {
      let cx = x;
      n.c.forEach((c) => {
        draw(c, cx, y + n.cy - c.cy, o);
        cx += c.w;
      });
      return;
    }
    L(o, x, y + n.top, x, y + n.bot);
    L(o, x + n.w, y + n.top, x + n.w, y + n.bot);
    n.c.forEach((c) => {
      const ox = x + (n.w - c.w) / 2;
      const cy = y + c.oy + c.cy;
      draw(c, ox, y + c.oy, o);
      L(o, x, cy, ox, cy);
      L(o, ox + c.w, cy, x + n.w, cy);
    });
    o.push(
      `<circle class="dot" cx="${x}" cy="${y + n.cy}" r="3.5"/>` +
        `<circle class="dot" cx="${x + n.w}" cy="${y + n.cy}" r="3.5"/>`
    );
  }

  const root = parse(circuit.s);
  measure(root);
  const x0 = 130;
  const Ly = 20 + root.cy;
  const bot = Math.max(Ly + (root.h - root.cy) + 28, Ly + 82);
  const rx = x0 + root.w + 40;
  const mid = (Ly + bot) / 2;
  const W = rx + 16;
  const o = [];
  L(o, 70, Ly, x0, Ly);
  L(o, x0 + root.w, Ly, rx, Ly);
  L(o, rx, Ly, rx, bot);
  L(o, rx, bot, 70, bot);
  L(o, 70, bot, 70, mid + 6);
  L(o, 70, mid - 6, 70, Ly);

  const srcLbl = circuit.mode === "current" ? `I = ${circuit.U} A` : `U = ${circuit.U} V`;
  o.push(
    `<path class="w" d="M56 ${mid - 6}H84M62 ${mid + 6}H78" style="stroke-width:3.5"/>` +
      `<text class="lbl" x="4" y="${mid}">${srcLbl}</text>`
  );
  draw(root, x0, Ly - root.cy, o);
  return `<svg viewBox="0 0 ${W} ${bot + 14}" role="img" aria-label="Áramkör">${o.join("")}</svg>`;
};
