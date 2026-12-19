const path = require("path");
const herosImage = require("../../images");
const { AttachmentBuilder } = require("discord.js");
const Canvas = require("canvas");
const { resolveCanvasImage } = require("../profile-picture");
const { resolveHero, ANY_HERO, NO_HERO } = require("../heroes");

const FONT_PATH = path.resolve(__dirname, "../../../MesloLGS NF Regular.ttf");
let fontRegistered = false;

function ensureFontRegistered() {
  if (!fontRegistered) {
    try {
      Canvas.registerFont(FONT_PATH, { family: "Meslo" });
      fontRegistered = true;
    } catch (err) {
      console.log("Failed to register font:", err.message);
    }
  }
}

const LOW_SAMPLE_THRESHOLD = 30;

function drawRoundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function drawCoverImage(ctx, img, x, y, w, h = w) {
  const imgW = img.width || w;
  const imgH = img.height || h;
  const scale = Math.max(w / imgW, h / imgH);
  const drawW = imgW * scale;
  const drawH = imgH * scale;
  const offsetX = x + (w - drawW) / 2;
  const offsetY = y + (h - drawH) / 2;
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

function drawFittedLabel(ctx, text, centerX, y, maxWidth, color = "#CBD5E1") {
  let size = 13;
  while (size > 9) {
    ctx.font = `${size}px Meslo`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 1;
  }
  ctx.save();
  ctx.font = `${size}px Meslo`;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, centerX, y);
  ctx.restore();
}

function shortHeroName(heroKey) {
  const hero = resolveHero(heroKey);
  if (!hero) return heroKey || "";
  if (hero === ANY_HERO) return "Any";
  if (hero === NO_HERO) return "None";
  return hero.name
    .replace("Pandaren Brewmaster", "Brewmaster")
    .replace("Keeper of the Grove", "Keeper")
    .replace("Priestess of the Moon", "PotM")
    .replace("Tauren Chieftain", "T. Chieftain")
    .replace("Goblin Alchemist", "Alchemist")
    .replace("Goblin Tinker", "Tinker")
    .replace("Naga Sea Witch", "Naga")
    .replace("Forsaken Paladin", "F. Paladin");
}

function drawHeroSlot(ctx, heroKey, img, x, y, size, index, accentColor) {
  const isAny = heroKey === ANY_HERO.key;
  const isNone = heroKey === NO_HERO.key;

  ctx.save();
  drawRoundedRect(ctx, x, y, size, size, 12);
  ctx.fillStyle = isNone
    ? "rgba(15, 23, 42, 0.45)"
    : "rgba(15, 23, 42, 0.8)";
  ctx.fill();

  if (!isAny && !isNone && img) {
    ctx.save();
    drawRoundedRect(ctx, x, y, size, size, 12);
    ctx.clip();
    drawCoverImage(ctx, img, x, y, size);
    ctx.restore();
  } else {
    ctx.font = "bold 34px Meslo";
    ctx.fillStyle = isNone ? "#475569" : "#94A3B8";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isNone ? "×" : "?", x + size / 2, y + size / 2 + 1);
  }

  // Border
  drawRoundedRect(ctx, x, y, size, size, 12);
  ctx.lineWidth = isNone ? 1.5 : 2.2;
  if (isNone) {
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
  } else if (isAny) {
    ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
  } else {
    ctx.strokeStyle = accentColor;
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Order badge (#1, #2, #3) on top-left corner for picked heroes
  if (!isAny && !isNone) {
    const badgeR = 11;
    const bx = x + 10;
    const by = y + 10;

    ctx.save();
    ctx.beginPath();
    ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = "#0B101B";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = accentColor;
    ctx.stroke();

    ctx.font = "bold 11px Meslo";
    ctx.fillStyle = "#F8FAFC";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(index + 1), bx, by + 0.5);
    ctx.restore();
  }

  // Hero name label underneath
  const label = shortHeroName(heroKey);
  drawFittedLabel(
    ctx,
    label,
    x + size / 2,
    y + size + 18,
    size + 10,
    isNone ? "#64748B" : isAny ? "#94A3B8" : "#E2E8F0",
  );
}

const canvasHeroesStats = async (firstHeros, secondHeroes, statsHeroes) => {
  ensureFontRegistered();

  const width = 960;
  const height = 540;
  const middle = width / 2;

  const canvas = Canvas.createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  const loadHeroImg = async (key) => {
    if (!key || key === ANY_HERO.key || key === NO_HERO.key) return null;
    try {
      return await resolveCanvasImage(herosImage[key]);
    } catch {
      return null;
    }
  };

  const [bgImg, leftImgs, rightImgs] = await Promise.all([
    resolveCanvasImage(
      herosImage["scoreBackground"] || herosImage["background"],
    ),
    Promise.all(firstHeros.slice(0, 3).map(loadHeroImg)),
    Promise.all(secondHeroes.slice(0, 3).map(loadHeroImg)),
  ]);

  // Background
  if (bgImg) {
    ctx.drawImage(bgImg, 0, 0, width, height);
  } else {
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(0, 0, width, height);
  }

  // Top Header Pill
  const headerText = "1V1  •  HERO LINEUP WINRATE";
  ctx.save();
  ctx.font = "bold 15px Meslo";
  const pillW = ctx.measureText(headerText).width + 44;
  const pillH = 32;
  const pillX = middle - pillW / 2;
  const pillY = 26;

  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 16);
  ctx.fillStyle = "rgba(10, 14, 24, 0.72)";
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = "rgba(212, 175, 55, 0.55)";
  ctx.stroke();

  ctx.fillStyle = "#E2C275";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(headerText, middle, pillY + pillH / 2 + 0.5);
  ctx.restore();

  // Lineup section titles
  const slotSize = 96;
  const slotGap = 16;
  const groupW = slotSize * 3 + slotGap * 2; // 320px
  const leftGroupX = 72;
  const rightGroupX = width - 72 - groupW;
  const leftCenter = leftGroupX + groupW / 2;
  const rightCenter = rightGroupX + groupW / 2;
  const slotsY = 122;

  ctx.save();
  ctx.font = "bold 14px Meslo";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#C4B5FD";
  ctx.fillText("YOUR LINEUP", leftCenter, 96);

  ctx.fillStyle = "#6EE7B7";
  ctx.fillText("OPPONENT LINEUP", rightCenter, 96);

  ctx.font = "bold 22px Meslo";
  ctx.fillStyle = "#D4AF37";
  ctx.fillText("VS", middle, slotsY + slotSize / 2);
  ctx.restore();

  // Draw Left & Right Hero Slots
  firstHeros.slice(0, 3).forEach((key, i) => {
    drawHeroSlot(
      ctx,
      key,
      leftImgs[i],
      leftGroupX + i * (slotSize + slotGap),
      slotsY,
      slotSize,
      i,
      "#A78BFA",
    );
  });

  secondHeroes.slice(0, 3).forEach((key, i) => {
    drawHeroSlot(
      ctx,
      key,
      rightImgs[i],
      rightGroupX + i * (slotSize + slotGap),
      slotsY,
      slotSize,
      i,
      "#34D399",
    );
  });

  // Stats computation
  const wins = Number(statsHeroes.wins) || 0;
  const losses = Number(statsHeroes.losses) || 0;
  const totalGames = wins + losses;
  const rawWinrate = Number.isFinite(statsHeroes.winrate)
    ? statsHeroes.winrate * 100
    : totalGames > 0
      ? (wins / totalGames) * 100
      : 50;
  const allyWr = Math.max(0, Math.min(100, rawWinrate));
  const enemyWr = Math.max(0, Math.min(100, 100 - allyWr));

  // Center Main Winrate & Record
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 3;
  ctx.font = "bold 66px Meslo";
  ctx.fillStyle =
    allyWr > 50 ? "#C4B5FD" : allyWr < 50 ? "#6EE7B7" : "#F8FAFC";
  ctx.fillText(`${allyWr.toFixed(1)}%`, middle, 316);

  ctx.shadowBlur = 0;
  ctx.font = "bold 22px Meslo";
  ctx.fillStyle = "#E2E8F0";
  ctx.fillText(
    `${wins.toLocaleString("en-US")} W  -  ${losses.toLocaleString("en-US")} L`,
    middle,
    368,
  );

  ctx.font = "15px Meslo";
  ctx.fillStyle = "#94A3B8";
  const matchLabel = `${totalGames.toLocaleString("en-US")} ${totalGames === 1 ? "MATCH" : "MATCHES"}`;

  if (totalGames > 0 && totalGames < LOW_SAMPLE_THRESHOLD) {
    const warnText = `${matchLabel}  •  LOW SAMPLE`;
    ctx.fillStyle = "#FBBF24";
    ctx.fillText(warnText, middle, 398);
  } else {
    ctx.fillText(matchLabel, middle, 398);
  }
  ctx.restore();

  // Bottom Proportional Winrate Bar
  const barW = 700;
  const barH = 18;
  const barX = middle - barW / 2;
  const barY = 468;

  ctx.save();
  ctx.textBaseline = "middle";

  ctx.font = "bold 18px Meslo";
  ctx.textAlign = "left";
  ctx.fillStyle = "#C4B5FD";
  ctx.fillText(`${allyWr.toFixed(1)}%`, barX, barY - 18);

  ctx.font = "13px Meslo";
  ctx.textAlign = "center";
  ctx.fillStyle = "#94A3B8";
  ctx.fillText("WINRATE", middle, barY - 18);

  ctx.font = "bold 18px Meslo";
  ctx.textAlign = "right";
  ctx.fillStyle = "#6EE7B7";
  ctx.fillText(`${enemyWr.toFixed(1)}%`, barX + barW, barY - 18);

  drawRoundedRect(ctx, barX, barY, barW, barH, 9);
  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.fill();

  ctx.save();
  drawRoundedRect(ctx, barX, barY, barW, barH, 9);
  ctx.clip();

  const splitW = Math.round((allyWr / 100) * barW);

  if (splitW > 0) {
    const gradLeft = ctx.createLinearGradient(barX, 0, barX + splitW, 0);
    gradLeft.addColorStop(0, "#7C3AED");
    gradLeft.addColorStop(1, "#A78BFA");
    ctx.fillStyle = gradLeft;
    ctx.fillRect(barX, barY, splitW, barH);
  }

  if (barW - splitW > 0) {
    const gradRight = ctx.createLinearGradient(
      barX + splitW,
      0,
      barX + barW,
      0,
    );
    gradRight.addColorStop(0, "#34D399");
    gradRight.addColorStop(1, "#059669");
    ctx.fillStyle = gradRight;
    ctx.fillRect(barX + splitW, barY, barW - splitW, barH);
  }

  if (splitW > 0 && splitW < barW) {
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(barX + splitW - 1.5, barY, 3, barH);
  }
  ctx.restore();

  drawRoundedRect(ctx, barX, barY, barW, barH, 9);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
  ctx.stroke();
  ctx.restore();

  return new AttachmentBuilder(canvas.toBuffer("image/png"), {
    name: "herostats.png",
  });
};

module.exports = canvasHeroesStats;
