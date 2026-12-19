const path = require("path");
const herosImages = require("../../images");
const Canvas = require("canvas");
const { AttachmentBuilder } = require("discord.js");
const {
  loadProfilePictureImage,
  resolveCanvasImage,
} = require("../profile-picture");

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

const WINNER_COLOR = "#4ADE80";
const LOSER_COLOR = "#F87171";
const LEFT_BAR_START = "#7C3AED";
const LEFT_BAR_END = "#A78BFA";
const RIGHT_BAR_START = "#34D399";
const RIGHT_BAR_END = "#059669";

const hasTeamWon = (team) =>
  Boolean(team?.won) || Boolean(team?.players?.some((p) => p?.won));

function findPlayerMeta(match, battleTag) {
  const lower = (battleTag || "").toLowerCase();
  const teams = match?.teams || [];
  const hasWinner = teams.some(hasTeamWon);

  for (const team of teams) {
    const player = (team.players || []).find(
      (p) => (p.battleTag || "").toLowerCase() === lower,
    );
    if (player) {
      return {
        name: player.name || (battleTag || "").split("#")[0],
        battleTag: player.battleTag || battleTag,
        race: player.race ?? 0,
        won: hasWinner ? hasTeamWon(team) : null,
        currentMmr: player.currentMmr ?? null,
        oldMmr: player.oldMmr ?? null,
        mmrGain:
          player.mmrGain ??
          (Number.isFinite(player.currentMmr) && Number.isFinite(player.oldMmr)
            ? player.currentMmr - player.oldMmr
            : null),
      };
    }
  }

  return {
    name: (battleTag || "Player").split("#")[0],
    battleTag,
    race: 0,
    won: null,
    currentMmr: null,
    oldMmr: null,
    mmrGain: null,
  };
}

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

function drawFittedText(
  ctx,
  text,
  centerX,
  y,
  maxWidth,
  maxSize,
  minSize = 16,
  color = "#F8FAFC",
) {
  let size = maxSize;
  while (size > minSize) {
    ctx.font = `bold ${size}px Meslo`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  ctx.font = `bold ${size}px Meslo`;
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, centerX, y);
  ctx.restore();
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return null;
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}m ${secs.toString().padStart(2, "0")}s`;
}

function formatDate(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

function formatNumber(val) {
  if (!Number.isFinite(val)) return "0";
  return Math.round(val).toLocaleString("en-US");
}

function findMapAsset(mapName) {
  if (!mapName) return null;
  const compact = mapName.replace(/\s+/g, "");
  if (herosImages[compact]) return herosImages[compact];

  const normalize = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const target = normalize(mapName);
  const targetBase = normalize(mapName.replace(/\s*v\d+[\w.-]*/i, ""));

  for (const key of Object.keys(herosImages)) {
    const normKey = normalize(key);
    if (normKey === target || (targetBase && normKey === targetBase)) {
      return herosImages[key];
    }
  }
  return null;
}

async function resolveHeroImage(icon) {
  if (!icon) return null;
  const candidate =
    herosImages[icon] || herosImages[String(icon).toLowerCase()];
  if (!candidate) return null;
  try {
    return await resolveCanvasImage(candidate);
  } catch {
    return null;
  }
}

function drawPlayerAvatar(ctx, avatarImg, raceImg, cx, cy, radius, ringColor) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = "#0F172A";
  ctx.fill();
  ctx.clip();
  if (avatarImg) {
    drawCoverImage(ctx, avatarImg, cx - radius, cy - radius, radius * 2);
  }
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = ringColor;
  ctx.stroke();
  ctx.restore();

  if (raceImg) {
    const badgeR = 17;
    const bx = cx + radius * 0.68;
    const by = cy + radius * 0.68;

    ctx.save();
    ctx.beginPath();
    ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
    ctx.fillStyle = "#0B101B";
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(bx, by, badgeR - 2, 0, Math.PI * 2);
    ctx.clip();
    const s = (badgeR - 2) * 2;
    drawCoverImage(ctx, raceImg, bx - s / 2, by - s / 2, s);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#D4AF37";
    ctx.stroke();
    ctx.restore();
  }
}

function drawResultPill(ctx, won, centerX, y) {
  if (won === null || won === undefined) return;
  const label = won ? "WIN" : "LOSS";
  const pillW = 62;
  const pillH = 22;

  ctx.save();
  drawRoundedRect(ctx, centerX - pillW / 2, y - pillH / 2, pillW, pillH, 11);
  ctx.fillStyle = won ? "rgba(34, 197, 94, 0.2)" : "rgba(239, 68, 68, 0.2)";
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = won ? WINNER_COLOR : LOSER_COLOR;
  ctx.stroke();

  ctx.font = "bold 12px Meslo";
  ctx.fillStyle = won ? WINNER_COLOR : LOSER_COLOR;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, centerX, y + 0.5);
  ctx.restore();
}

function drawMmrLine(ctx, meta, centerX, y) {
  if (meta.currentMmr === null && meta.oldMmr === null) return;
  const mmr = meta.currentMmr ?? meta.oldMmr;
  const baseText = `${mmr} MMR`;

  ctx.save();
  ctx.font = "15px Meslo";
  ctx.textBaseline = "middle";

  if (Number.isFinite(meta.mmrGain) && meta.mmrGain !== 0) {
    const sign = meta.mmrGain > 0 ? "+" : "";
    const gainText = ` (${sign}${meta.mmrGain})`;
    const wBase = ctx.measureText(baseText).width;
    const wGain = ctx.measureText(gainText).width;
    const startX = centerX - (wBase + wGain) / 2;

    ctx.textAlign = "left";
    ctx.fillStyle = "#CBD5E1";
    ctx.fillText(baseText, startX, y);

    ctx.fillStyle = meta.mmrGain > 0 ? WINNER_COLOR : LOSER_COLOR;
    ctx.fillText(gainText, startX + wBase, y);
  } else {
    ctx.textAlign = "center";
    ctx.fillStyle = "#CBD5E1";
    ctx.fillText(baseText, centerX, y);
  }
  ctx.restore();
}

function drawHeroRow(ctx, heroes, heroImgs, centerX, y) {
  const validHeroes = (heroes || []).slice(0, 3);
  if (validHeroes.length === 0) {
    ctx.save();
    ctx.font = "14px Meslo";
    ctx.fillStyle = "#64748B";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("No Heroes", centerX, y + 32);
    ctx.restore();
    return;
  }

  const size = 64;
  const gap = 14;
  const totalW = validHeroes.length * size + (validHeroes.length - 1) * gap;
  let x = centerX - totalW / 2;

  validHeroes.forEach((hero, i) => {
    const img = heroImgs[i];

    ctx.save();
    drawRoundedRect(ctx, x, y, size, size, 10);
    ctx.fillStyle = "#0F172A";
    ctx.fill();
    ctx.clip();
    if (img) {
      drawCoverImage(ctx, img, x, y, size);
    }
    ctx.restore();

    ctx.save();
    drawRoundedRect(ctx, x, y, size, size, 10);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(212, 175, 55, 0.7)";
    ctx.stroke();
    ctx.restore();

    // Level badge in bottom-right corner
    const levelText =
      hero?.level !== undefined && hero?.level !== null
        ? String(hero.level)
        : "";
    if (levelText) {
      const badgeR = 12;
      const bx = x + size - 6;
      const by = y + size - 6;

      ctx.save();
      ctx.beginPath();
      ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
      ctx.fillStyle = "#0B101B";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#D4AF37";
      ctx.stroke();

      ctx.font = "bold 12px Meslo";
      ctx.fillStyle = "#F8FAFC";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(levelText, bx, by + 0.5);
      ctx.restore();
    }

    x += size + gap;
  });
}

function drawStatRow(ctx, { label, leftVal, rightVal, lowerIsBetter }, y, width) {
  const barW = 660;
  const barH = 10;
  const barX = width / 2 - barW / 2;
  const labelY = y;
  const barY = y + 16;

  const leftNum = Number(leftVal) || 0;
  const rightNum = Number(rightVal) || 0;

  let leftWins = leftNum > rightNum;
  let rightWins = rightNum > leftNum;
  if (lowerIsBetter) {
    leftWins = leftNum < rightNum;
    rightWins = rightNum < leftNum;
  }

  ctx.save();
  ctx.textBaseline = "middle";

  // Left value
  ctx.font = leftWins ? "bold 18px Meslo" : "18px Meslo";
  ctx.fillStyle = leftWins ? "#C4B5FD" : "#CBD5E1";
  ctx.textAlign = "left";
  ctx.fillText(formatNumber(leftNum), barX, labelY);

  // Center label
  ctx.font = "14px Meslo";
  ctx.fillStyle = "#94A3B8";
  ctx.textAlign = "center";
  ctx.fillText(label.toUpperCase(), width / 2, labelY);

  // Right value
  ctx.font = rightWins ? "bold 18px Meslo" : "18px Meslo";
  ctx.fillStyle = rightWins ? "#6EE7B7" : "#CBD5E1";
  ctx.textAlign = "right";
  ctx.fillText(formatNumber(rightNum), barX + barW, labelY);

  // Bar background
  drawRoundedRect(ctx, barX, barY, barW, barH, 5);
  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.fill();

  // Proportional bar fills
  const total = leftNum + rightNum;
  const leftRatio = total > 0 ? leftNum / total : 0.5;
  const splitW = Math.round(leftRatio * barW);

  ctx.save();
  drawRoundedRect(ctx, barX, barY, barW, barH, 5);
  ctx.clip();

  if (splitW > 0) {
    const gL = ctx.createLinearGradient(barX, 0, barX + splitW, 0);
    gL.addColorStop(0, LEFT_BAR_START);
    gL.addColorStop(1, LEFT_BAR_END);
    ctx.fillStyle = gL;
    ctx.fillRect(barX, barY, splitW, barH);
  }
  if (barW - splitW > 0) {
    const gR = ctx.createLinearGradient(barX + splitW, 0, barX + barW, 0);
    gR.addColorStop(0, RIGHT_BAR_START);
    gR.addColorStop(1, RIGHT_BAR_END);
    ctx.fillStyle = gR;
    ctx.fillRect(barX + splitW, barY, barW - splitW, barH);
  }
  if (splitW > 0 && splitW < barW) {
    ctx.fillStyle = "#0B101B";
    ctx.fillRect(barX + splitW - 1, barY, 2, barH);
  }
  ctx.restore();

  drawRoundedRect(ctx, barX, barY, barW, barH, 5);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.stroke();
  ctx.restore();
}

const canvasMatch = async (stats) => {
  ensureFontRegistered();

  const p0Score = stats.playerScores[0];
  const p1Score = stats.playerScores[1];
  const meta0 = findPlayerMeta(stats.match, p0Score.battleTag);
  const meta1 = findPlayerMeta(stats.match, p1Score.battleTag);

  const statRows = [
    {
      label: "Units Killed",
      leftVal: p0Score.unitScore?.unitsKilled ?? 0,
      rightVal: p1Score.unitScore?.unitsKilled ?? 0,
    },
    {
      label: "Units Produced",
      leftVal: p0Score.unitScore?.unitsProduced ?? 0,
      rightVal: p1Score.unitScore?.unitsProduced ?? 0,
    },
    {
      label: "Gold Mined",
      leftVal: p0Score.resourceScore?.goldCollected ?? 0,
      rightVal: p1Score.resourceScore?.goldCollected ?? 0,
    },
    {
      label: "Lumber Harvested",
      leftVal: p0Score.resourceScore?.lumberCollected ?? 0,
      rightVal: p1Score.resourceScore?.lumberCollected ?? 0,
    },
    {
      label: "Upkeep Lost",
      leftVal: p0Score.resourceScore?.goldUpkeepLost ?? 0,
      rightVal: p1Score.resourceScore?.goldUpkeepLost ?? 0,
      lowerIsBetter: true,
    },
    {
      label: "Largest Army",
      leftVal: p0Score.unitScore?.largestArmy ?? 0,
      rightVal: p1Score.unitScore?.largestArmy ?? 0,
    },
  ];

  if (
    p0Score.heroScore?.heroesKilled !== undefined ||
    p1Score.heroScore?.heroesKilled !== undefined
  ) {
    statRows.push({
      label: "Heroes Killed",
      leftVal: p0Score.heroScore?.heroesKilled ?? 0,
      rightVal: p1Score.heroScore?.heroesKilled ?? 0,
    });
  }

  const width = 960;
  const statsStartY = 365;
  const rowStep = 50;
  const height = statsStartY + statRows.length * rowStep + 26;
  const middle = width / 2;

  const canvas = Canvas.createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  const mapAsset = findMapAsset(stats.match?.mapName);

  const [bgImg, avatar0, avatar1, race0Img, race1Img, mapImg, heroes0Imgs, heroes1Imgs] =
    await Promise.all([
      resolveCanvasImage(
        herosImages["scoreBackground"] || herosImages["background"],
      ),
      loadProfilePictureImage(meta0.battleTag, meta0.race),
      loadProfilePictureImage(meta1.battleTag, meta1.race),
      resolveCanvasImage(herosImages["race" + meta0.race]),
      resolveCanvasImage(herosImages["race" + meta1.race]),
      mapAsset
        ? resolveCanvasImage(mapAsset).catch(() => null)
        : Promise.resolve(null),
      Promise.all((p0Score.heroes || []).slice(0, 3).map((h) => resolveHeroImage(h?.icon))),
      Promise.all((p1Score.heroes || []).slice(0, 3).map((h) => resolveHeroImage(h?.icon))),
    ]);

  // Background
  if (bgImg) {
    drawCoverImage(ctx, bgImg, 0, 0, width, height);
  } else {
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(0, 0, width, height);
  }

  // Top Header Pill (Season • Duration • Date)
  const headerParts = [];
  if (stats.match?.season) headerParts.push(`SEASON ${stats.match.season}`);
  const duration = formatDuration(stats.match?.durationInSeconds);
  if (duration) headerParts.push(duration);
  const dateStr = formatDate(stats.match?.endTime || stats.match?.startTime);
  if (dateStr) headerParts.push(dateStr);
  const headerText =
    headerParts.length > 0 ? headerParts.join("  •  ") : "1V1 MATCH DETAILS";

  ctx.save();
  ctx.font = "bold 14px Meslo";
  const pillW = ctx.measureText(headerText).width + 40;
  const pillH = 30;
  const pillX = middle - pillW / 2;
  const pillY = 22;

  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 15);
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

  // Player Columns (Left & Right)
  const leftX = 205;
  const rightX = width - 205;
  const avatarY = 128;
  const avatarR = 54;

  drawPlayerAvatar(
    ctx,
    avatar0?.image,
    avatar0?.isFallback ? null : race0Img,
    leftX,
    avatarY,
    avatarR,
    meta0.won === true ? WINNER_COLOR : meta0.won === false ? LOSER_COLOR : "#D4AF37",
  );
  drawPlayerAvatar(
    ctx,
    avatar1?.image,
    avatar1?.isFallback ? null : race1Img,
    rightX,
    avatarY,
    avatarR,
    meta1.won === true ? WINNER_COLOR : meta1.won === false ? LOSER_COLOR : "#D4AF37",
  );

  // Names
  drawFittedText(
    ctx,
    meta0.name,
    leftX,
    208,
    260,
    26,
    16,
    meta0.won === true ? WINNER_COLOR : meta0.won === false ? LOSER_COLOR : "#F8FAFC",
  );
  drawFittedText(
    ctx,
    meta1.name,
    rightX,
    208,
    260,
    26,
    16,
    meta1.won === true ? WINNER_COLOR : meta1.won === false ? LOSER_COLOR : "#F8FAFC",
  );

  // MMR + Gain
  drawMmrLine(ctx, meta0, leftX, 236);
  drawMmrLine(ctx, meta1, rightX, 236);

  // Heroes Row
  drawHeroRow(ctx, p0Score.heroes, heroes0Imgs, leftX, 260);
  drawHeroRow(ctx, p1Score.heroes, heroes1Imgs, rightX, 260);

  // Center Area: Minimap if supported, otherwise clean map-name card
  const mapName = stats.match?.mapName || "Unknown Map";

  if (mapImg) {
    const mapSize = 132;
    const mapX = middle - mapSize / 2;
    const mapY = 98;

    ctx.save();
    drawRoundedRect(ctx, mapX, mapY, mapSize, mapSize, 14);
    ctx.fillStyle = "#0B101B";
    ctx.fill();
    ctx.clip();
    drawCoverImage(ctx, mapImg, mapX, mapY, mapSize);
    ctx.restore();

    ctx.save();
    drawRoundedRect(ctx, mapX, mapY, mapSize, mapSize, 14);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(212, 175, 55, 0.65)";
    ctx.stroke();
    ctx.restore();

    drawFittedText(ctx, mapName, middle, mapY + mapSize + 22, 230, 15, 12, "#E2E8F0");
  } else {
    // Clean centered VS + Map Name without minimap
    ctx.save();
    ctx.font = "bold 24px Meslo";
    ctx.fillStyle = "#D4AF37";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("VS", middle, 138);
    ctx.restore();

    ctx.save();
    const boxW = 210;
    const boxH = 52;
    drawRoundedRect(ctx, middle - boxW / 2, 170, boxW, boxH, 12);
    ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.stroke();

    ctx.font = "11px Meslo";
    ctx.fillStyle = "#94A3B8";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("MAP", middle, 184);
    ctx.restore();

    drawFittedText(ctx, mapName, middle, 204, 190, 14, 11, "#E2E8F0");
  }

  // WIN / LOSS pills near center-bottom of header
  drawResultPill(ctx, meta0.won, leftX - 92, 128);
  drawResultPill(ctx, meta1.won, rightX + 92, 128);

  // Subtle divider line before stats
  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(120, 342);
  ctx.lineTo(width - 120, 342);
  ctx.stroke();
  ctx.restore();

  // Comparative Stats Rows
  statRows.forEach((row, idx) => {
    drawStatRow(ctx, row, statsStartY + idx * rowStep, width);
  });

  return new AttachmentBuilder(canvas.toBuffer("image/png"), {
    name: "match.png",
  });
};

module.exports = canvasMatch;
