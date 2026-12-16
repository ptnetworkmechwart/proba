// Festive Winter & Christmas 2D Canvas graphics helpers
window.WinterGfx = (() => {
  function drawWinterFloor(ctx, W, H, bgColor = "#102822") {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, W, H);
    const step = 48;
    ctx.strokeStyle = "rgba(255,255,255,0.045)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y <= H; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    for (let x = 24; x < W; x += step) {
      for (let y = 24; y < H; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawSnowBlock(ctx, x, y, w, h, bodyColor = "#334155", darkColor = "#1e293b", snowTop = true) {
    const lip = Math.min(7, Math.max(4, h * 0.2));
    ctx.fillStyle = darkColor;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = bodyColor;
    ctx.fillRect(x, y, w, Math.max(4, h - lip));

    if (snowTop && h >= 18) {
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(x, y, w, Math.min(8, h * 0.26));
    }
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }

  function drawChristmasTree(ctx, x, y, w, h) {
    ctx.save();
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = "#14532d";
    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.fill();
    ctx.stroke();

    // Decorative ornaments inside pine cover
    const cx = x + w / 2, cy = y + h / 2;
    const spots = [
      [cx - w * 0.22, cy - h * 0.2, "#ef4444"],
      [cx + w * 0.2, cy - h * 0.16, "#fbbf24"],
      [cx - w * 0.15, cy + h * 0.2, "#38bdf8"],
      [cx + w * 0.22, cy + h * 0.18, "#f472b6"],
    ];
    spots.forEach(([ox, oy, col]) => {
      ctx.beginPath();
      ctx.arc(ox, oy, 5, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    });
    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(w, h) * 0.14, 0, Math.PI * 2);
    ctx.fillStyle = "#fde047";
    ctx.fill();
    ctx.restore();
  }

  function drawGiftCrate(ctx, x, y, size, boxColor = "#dc2626", ribbonColor = "#fbbf24") {
    const half = size / 2;
    ctx.fillStyle = boxColor;
    ctx.fillRect(x - half, y - half, size, size);
    ctx.strokeStyle = "#fef3c7";
    ctx.lineWidth = 2;
    ctx.strokeRect(x - half, y - half, size, size);

    // Cross ribbon
    ctx.fillStyle = ribbonColor;
    ctx.fillRect(x - 4, y - half, 8, size);
    ctx.fillRect(x - half, y - 4, size, 8);
  }

  function drawTopDownWinterAvatar(ctx, x, y, opts) {
    const {
      aim = 0,
      coatColor = "#0284c7",
      pantsColor = "#1e3a8a",
      headColor = "#fde68a",
      accentColor = "#38bdf8",
      hatColor = "#dc2626",
      moving = false,
      walkPhase = 0,
      shield = 0,
      invuln = false,
      boosted = false,
      chilled = false,
      cloaked = false,
      ultiReady = false,
      name = "",
      hp = 100,
      maxHp = 100,
      ammo = 0,
      maxAmmo = 0,
      powerCubes = 0,
      stunned = false,
      isSelf = false,
    } = opts;

    ctx.save();
    ctx.translate(x, y);
    if (invuln || cloaked) ctx.globalAlpha = cloaked ? 0.35 : 0.65;

    if (ultiReady) {
      ctx.beginPath();
      ctx.arc(0, 0, 31, 0, Math.PI * 2);
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
    if (boosted) {
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.strokeStyle = "#4ade80";
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (chilled) {
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.strokeStyle = "#67e8f9";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(0, 14, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(aim);

    const swing = moving ? Math.sin(walkPhase * 12) * 5 : 0;

    // Boots
    ctx.fillStyle = pantsColor;
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.5;
    ctx.fillRect(-10 + swing, -15, 11, 8);
    ctx.strokeRect(-10 + swing, -15, 11, 8);
    ctx.fillRect(-10 - swing, 7, 11, 8);
    ctx.strokeRect(-10 - swing, 7, 11, 8);

    // Winter Coat Torso
    ctx.fillStyle = coatColor;
    ctx.fillRect(-9, -15, 18, 30);
    ctx.strokeRect(-9, -15, 18, 30);

    // Left arm
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(-5 - swing * 0.6, -22, 10, 8);
    ctx.strokeRect(-5 - swing * 0.6, -22, 10, 8);

    // Right arm + Festive Blaster
    ctx.fillRect(0, 14, 12, 8);
    ctx.strokeRect(0, 14, 12, 8);
    ctx.fillStyle = "#334155";
    ctx.fillRect(8, 10, 19, 8);
    ctx.strokeRect(8, 10, 19, 8);
    ctx.fillStyle = accentColor;
    ctx.fillRect(18, 12, 7, 4);

    // Aim pointer
    ctx.fillStyle = isSelf ? "rgba(251, 191, 36, 0.9)" : "rgba(255, 255, 255, 0.45)";
    ctx.beginPath();
    ctx.moveTo(32, 0);
    ctx.lineTo(24, -5);
    ctx.lineTo(24, 5);
    ctx.closePath();
    ctx.fill();

    // Head + Santa Hat
    ctx.fillStyle = headColor;
    ctx.fillRect(-10, -10, 20, 20);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.strokeRect(-10, -10, 20, 20);

    // Hat trim + cap
    ctx.fillStyle = hatColor;
    ctx.fillRect(-11, -10, 13, 20);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-1, -11, 4, 22);
    ctx.beginPath();
    ctx.arc(-12, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(4, -5, 3, 3);
    ctx.fillRect(4, 2, 3, 3);

    ctx.restore();

    if (shield > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
      ctx.fill();
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    ctx.globalAlpha = 1;

    ctx.font = "800 12px 'Trebuchet MS', system-ui";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    const cubeTag = powerCubes > 0 ? ` [+${powerCubes}]` : "";
    ctx.fillText(`${name}${cubeTag}`, 0, -43);

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(-27, -35, 54, 8);
    ctx.fillStyle = isSelf ? "#22c55e" : "#ef4444";
    ctx.fillRect(-25, -33, 50 * Math.max(0, hp / maxHp), 4);
    if (shield > 0) {
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(-25, -37, 50 * Math.min(1, shield / 400), 3);
    }

    if (isSelf && maxAmmo > 0) {
      for (let i = 0; i < maxAmmo; i++) {
        ctx.fillStyle = ammo >= i + 1 ? "#fbbf24" : "rgba(251, 191, 36, 0.25)";
        ctx.fillRect(-24 + i * 17, 26, 14, 5);
      }
    }

    if (stunned) {
      ctx.fillStyle = "#f87171";
      ctx.font = "800 12px system-ui";
      ctx.fillText("RÖVIDZÁRLAT", 0, 44);
    }

    ctx.restore();
  }

  function drawSideWinterAvatar(ctx, x, y, w, h, opts) {
    const {
      facing = 1,
      walkPhase = 0,
      moving = false,
      inAir = false,
      shield = false,
      invuln = false,
      weaponLevel = 1,
    } = opts;

    ctx.save();
    ctx.translate(x + w / 2, y + h);
    if (invuln && Math.floor(Date.now() / 80) % 2 === 0) ctx.globalAlpha = 0.45;
    ctx.scale(facing, 1);

    const swing = inAir ? 0.45 : (moving ? Math.sin(walkPhase * 13) * 0.5 : 0);

    // Legs
    ctx.save();
    ctx.translate(0, -18);
    for (const dir of [1, -1]) {
      ctx.save();
      ctx.rotate(swing * dir);
      ctx.fillStyle = dir === 1 ? "#1e293b" : "#334155";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.fillRect(dir === 1 ? -6 : -4, 0, 10, 18);
      ctx.strokeRect(dir === 1 ? -6 : -4, 0, 10, 18);
      ctx.restore();
    }
    ctx.restore();

    // Red Santa Coat
    ctx.fillStyle = "#dc2626";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.fillRect(-10, -38, 20, 20);
    ctx.strokeRect(-10, -38, 20, 20);
    // White fur trim
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(-10, -23, 20, 4);

    // Head
    ctx.fillStyle = "#fde68a";
    ctx.fillRect(-9, -56, 18, 17);
    ctx.strokeRect(-9, -56, 18, 17);
    // Santa Hat on head
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.moveTo(-10, -56);
    ctx.lineTo(10, -56);
    ctx.lineTo(-4, -71);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-10, -58, 20, 5);
    ctx.beginPath();
    ctx.arc(-5, -71, 4, 0, Math.PI * 2);
    ctx.fill();

    // Face
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(2, -51, 2.5, 3);
    ctx.fillRect(6, -51, 2.5, 3);
    ctx.fillRect(2, -44, 5, 2);

    // Arm + Snow Blaster
    ctx.save();
    ctx.translate(2, -35);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(-3, 0, 14, 8);
    ctx.strokeRect(-3, 0, 14, 8);
    ctx.fillStyle = weaponLevel > 1 ? "#fbbf24" : "#334155";
    ctx.fillRect(8, -2, 16, 8);
    ctx.strokeRect(8, -2, 16, 8);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(20, 0, 5, 4);
    ctx.restore();

    if (shield) {
      ctx.beginPath();
      ctx.arc(0, -28, 32, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(56, 189, 248, 0.2)";
      ctx.fill();
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    ctx.restore();
  }

  return {
    drawWinterFloor,
    drawSnowBlock,
    drawChristmasTree,
    drawGiftCrate,
    drawTopDownWinterAvatar,
    drawSideWinterAvatar,
  };
})();
