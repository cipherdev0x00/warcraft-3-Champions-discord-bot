const path = require("path");
const herosImages = require("../../images");
const { AttachmentBuilder } = require("discord.js");
const Canvas = require("canvas");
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

function drawCoverImage(ctx, img, x, y, size) {
  const imgW = img.width || size;
  const imgH = img.height || size;
  const scale = Math.max(size / imgW, size / imgH);
  const drawW = imgW * scale;
  const drawH = imgH * scale;
  const offsetX = x + (size - drawW) / 2;
  const offsetY = y + (size - drawH) / 2;
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

function drawFittedText(ctx, text, centerX, y, maxWidth, maxSize, minSize = 20) {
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
  ctx.fillStyle = "#F8FAFC";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, centerX, y);
  ctx.restore();
}

function drawPlayerAvatar(ctx, avatarImg, raceImg, cx, cy, radius, glowColor) {
  // Subtle colored aura behind portrait
  ctx.save();
  const glow = ctx.createRadialGradient(cx, cy, radius * 0.65, cx, cy, radius + 24);
  glow.addColorStop(0, glowColor);
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Dark portrait backing + circular clipped avatar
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

  // Metallic gold/iron outer ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#D4AF37";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
  ctx.stroke();
  ctx.restore();

  // Race badge in bottom-right corner of the portrait
  if (raceImg) {
    const badgeRadius = 23;
    const bx = cx + radius * 0.68;
    const by = cy + radius * 0.68;

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(bx, by, badgeRadius, 0, Math.PI * 2);
    ctx.fillStyle = "#0B101B";
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(bx, by, badgeRadius - 2, 0, Math.PI * 2);
    ctx.clip();
    const iconSize = (badgeRadius - 3) * 2;
    drawCoverImage(ctx, raceImg, bx - iconSize / 2, by - iconSize / 2, iconSize);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(bx, by, badgeRadius, 0, Math.PI * 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#D4AF37";
    ctx.stroke();
    ctx.restore();
  }
}

function drawRecentForm(ctx, results, centerX, y) {
  if (!results || results.length === 0) return;

  const badgeRadius = 11;
  const gap = 8;
  const totalWidth =
    results.length * (badgeRadius * 2) + (results.length - 1) * gap;
  let startX = centerX - totalWidth / 2 + badgeRadius;

  results.forEach((won) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(startX, y, badgeRadius, 0, Math.PI * 2);
    ctx.fillStyle = won ? "rgba(34, 197, 94, 0.9)" : "rgba(239, 68, 68, 0.88)";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = won ? "#86EFAC" : "#FCA5A5";
    ctx.stroke();

    ctx.font = "bold 12px Meslo";
    ctx.fillStyle = "#0B101B";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(won ? "W" : "L", startX, y + 0.5);
    ctx.restore();

    startX += badgeRadius * 2 + gap;
  });
}

const canvasScore = async (score) => {
  ensureFontRegistered();

  const width = 960;
  const height = 540;
  const middle = width / 2;

  const canvas = Canvas.createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  const [bgImg, avatarOne, avatarTwo, raceOneImg, raceTwoImg] =
    await Promise.all([
      resolveCanvasImage(
        herosImages["scoreBackground"] || herosImages["background"],
      ),
      loadProfilePictureImage(score.battleTagPlayerOne, score.racePlayerOne),
      loadProfilePictureImage(score.battleTagPlayerTwo, score.racePlayerTwo),
      resolveCanvasImage(herosImages["race" + score.racePlayerOne]),
      resolveCanvasImage(herosImages["race" + score.racePlayerTwo]),
    ]);

  // Background
  if (bgImg) {
    ctx.drawImage(bgImg, 0, 0, width, height);
  } else {
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(0, 0, width, height);
  }

  // Subtle dark center vignette to make typography pop
  const vignette = ctx.createRadialGradient(
    middle,
    height * 0.48,
    80,
    middle,
    height * 0.48,
    width * 0.65,
  );
  vignette.addColorStop(0, "rgba(6, 10, 18, 0.35)");
  vignette.addColorStop(1, "rgba(6, 10, 18, 0.15)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  // Top Season Header Pill
  const seasonLabel =
    score.season === "all"
      ? "ALL-TIME  •  1V1 HEAD-TO-HEAD"
      : score.season
        ? `SEASON ${score.season}  •  1V1 HEAD-TO-HEAD`
        : "1V1 HEAD-TO-HEAD";

  ctx.save();
  ctx.font = "bold 16px Meslo";
  const pillTextWidth = ctx.measureText(seasonLabel).width;
  const pillW = pillTextWidth + 44;
  const pillH = 34;
  const pillX = middle - pillW / 2;
  const pillY = 30;

  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 17);
  ctx.fillStyle = "rgba(10, 14, 24, 0.78)";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(212, 175, 55, 0.65)";
  ctx.stroke();

  ctx.fillStyle = "#E2C275";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(seasonLabel, middle, pillY + pillH / 2 + 0.5);
  ctx.restore();

  // Avatars + Race Badges
  const leftX = 210;
  const rightX = width - 210;
  const avatarY = 188;
  const avatarRadius = 76;

  drawPlayerAvatar(
    ctx,
    avatarOne?.image,
    avatarOne?.isFallback ? null : raceOneImg,
    leftX,
    avatarY,
    avatarRadius,
    "rgba(139, 92, 246, 0.42)",
  );
  drawPlayerAvatar(
    ctx,
    avatarTwo?.image,
    avatarTwo?.isFallback ? null : raceTwoImg,
    rightX,
    avatarY,
    avatarRadius,
    "rgba(16, 185, 129, 0.42)",
  );

  // Player Names
  drawFittedText(ctx, score.namePlayerOne, leftX, 308, 300, 34, 18);
  drawFittedText(ctx, score.namePlayerTwo, rightX, 308, 300, 34, 18);

  // MMR Subtitles
  ctx.save();
  ctx.font = "18px Meslo";
  ctx.fillStyle = "#CBD5E1";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (score.mmrPlayerOne !== null && score.mmrPlayerOne !== undefined) {
    ctx.fillText(`${score.mmrPlayerOne} MMR`, leftX, 344);
  }
  if (score.mmrPlayerTwo !== null && score.mmrPlayerTwo !== undefined) {
    ctx.fillText(`${score.mmrPlayerTwo} MMR`, rightX, 344);
  }
  ctx.restore();

  // Recent 5 Matches Form under each player
  if (score.recentResults && score.recentResults.length > 0) {
    drawRecentForm(ctx, score.recentResults, leftX, 384);
    drawRecentForm(
      ctx,
      score.recentResults.map((won) => !won),
      rightX,
      384,
    );

    ctx.save();
    ctx.font = "13px Meslo";
    ctx.fillStyle = "#94A3B8";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const lastLabel =
      score.recentResults.length === 1
        ? "LAST MATCH"
        : `LAST ${score.recentResults.length}`;
    ctx.fillText(lastLabel, middle, 384);
    ctx.restore();
  }

  // Center Score Display
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.font = "bold 20px Meslo";
  ctx.fillStyle = "#D4AF37";
  ctx.fillText("VS", middle, 138);

  const p1Lead = score.scorePlayerOne > score.scorePlayerTwo;
  const p2Lead = score.scorePlayerTwo > score.scorePlayerOne;

  const s1 = String(score.scorePlayerOne);
  const sep = " - ";
  const s2 = String(score.scorePlayerTwo);

  ctx.font = "bold 72px Meslo";
  const w1 = ctx.measureText(s1).width;
  const wSep = ctx.measureText(sep).width;
  const w2 = ctx.measureText(s2).width;
  const totalScoreW = w1 + wSep + w2;
  const scoreStartX = middle - totalScoreW / 2;
  const scoreY = 208;

  ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 3;
  ctx.textAlign = "left";

  ctx.fillStyle = p1Lead ? "#C4B5FD" : "#F8FAFC";
  ctx.fillText(s1, scoreStartX, scoreY);

  ctx.fillStyle = "#94A3B8";
  ctx.fillText(sep, scoreStartX + w1, scoreY);

  ctx.fillStyle = p2Lead ? "#6EE7B7" : "#F8FAFC";
  ctx.fillText(s2, scoreStartX + w1 + wSep, scoreY);

  ctx.shadowBlur = 0;
  ctx.textAlign = "center";
  ctx.font = "16px Meslo";
  ctx.fillStyle = "#94A3B8";
  const totalMatches =
    score.totalMatches ?? score.scorePlayerOne + score.scorePlayerTwo;
  ctx.fillText(
    `${totalMatches} ${totalMatches === 1 ? "MATCH" : "MATCHES"}`,
    middle,
    264,
  );
  ctx.restore();

  // Bottom Winrate Proportion Bar
  const barW = 700;
  const barH = 18;
  const barX = middle - barW / 2;
  const barY = 468;

  const wr1 =
    score.winratePlayerOne ??
    (totalMatches > 0 ? (score.scorePlayerOne / totalMatches) * 100 : 50);
  const wr2 =
    score.winratePlayerTwo ??
    (totalMatches > 0 ? (score.scorePlayerTwo / totalMatches) * 100 : 50);

  ctx.save();
  ctx.font = "bold 18px Meslo";
  ctx.textBaseline = "middle";

  ctx.textAlign = "left";
  ctx.fillStyle = "#C4B5FD";
  ctx.fillText(`${wr1.toFixed(1)}%`, barX, barY - 18);

  ctx.textAlign = "center";
  ctx.font = "13px Meslo";
  ctx.fillStyle = "#94A3B8";
  ctx.fillText("WINRATE", middle, barY - 18);

  ctx.font = "bold 18px Meslo";
  ctx.textAlign = "right";
  ctx.fillStyle = "#6EE7B7";
  ctx.fillText(`${wr2.toFixed(1)}%`, barX + barW, barY - 18);

  // Bar track
  drawRoundedRect(ctx, barX, barY, barW, barH, 9);
  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.fill();

  // Clipped proportional fills
  ctx.save();
  drawRoundedRect(ctx, barX, barY, barW, barH, 9);
  ctx.clip();

  const splitW = Math.round((wr1 / 100) * barW);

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

  // Crisp divider line when both players have wins
  if (splitW > 0 && splitW < barW) {
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(barX + splitW - 1.5, barY, 3, barH);
  }
  ctx.restore();

  // Subtle bar border
  drawRoundedRect(ctx, barX, barY, barW, barH, 9);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
  ctx.stroke();
  ctx.restore();

  return new AttachmentBuilder(canvas.toBuffer("image/png"), {
    name: "score.png",
  });
};

module.exports = canvasScore;
