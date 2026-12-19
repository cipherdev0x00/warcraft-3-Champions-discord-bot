const path = require("path");
const Canvas = require("canvas");
const { AttachmentBuilder } = require("discord.js");
const herosImages = require("../../images");
const { GAMEMODES, ONE_V_ONE_GAMEMODE } = require("../helper");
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

const RACE_NAMES = {
  0: "Random",
  1: "Human",
  2: "Orc",
  4: "Night Elf",
  8: "Undead",
};

const LEAGUE_INFO = {
  0: { key: "GRANDMASTER", name: "Grandmaster" },
  1: { key: "MASTER", name: "Master" },
  2: { key: "ADEPT", name: "Adept" },
  3: { key: "DIAMOND", name: "Diamond" },
  4: { key: "PLATINUM", name: "Platinum" },
  5: { key: "GOLD", name: "Gold" },
  6: { key: "SILVER", name: "Silver" },
  7: { key: "BRONZE", name: "Bronze" },
  8: { key: "GRASS", name: "Grass" },
};

function getLeagueInfo(entry) {
  if (!entry || entry.rank === 0 || entry.leagueOrder === undefined || entry.leagueOrder === null) {
    return null;
  }
  const info = LEAGUE_INFO[entry.leagueOrder];
  if (!info) return null;
  const div = entry.division && entry.leagueOrder > 0 ? ` ${entry.division}` : "";
  return {
    key: info.key,
    label: `${info.name}${div}`,
    upperLabel: `${info.name.toUpperCase()}${div}`,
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
  ctx.drawImage(img, x + (w - drawW) / 2, y + (h - drawH) / 2, drawW, drawH);
}

function drawFittedName(ctx, text, x, y, maxWidth) {
  let size = 34;
  while (size > 18) {
    ctx.font = `bold ${size}px Meslo`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  ctx.save();
  ctx.font = `bold ${size}px Meslo`;
  ctx.fillStyle = "#F8FAFC";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawStatCard(ctx, entry, { x, y, w, h, isMain, title, raceImg, leagueImg }) {
  const league = getLeagueInfo(entry);
  const wins = Number(entry.wins) || 0;
  const losses = Number(entry.losses) || 0;
  const games = Number(entry.games) || wins + losses;
  const wr = Number.isFinite(entry.winrate)
    ? entry.winrate * 100
    : games > 0
      ? (wins / games) * 100
      : 0;
  const clampedWr = Math.max(0, Math.min(100, wr));

  // Card background
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = isMain
    ? "rgba(24, 24, 42, 0.84)"
    : "rgba(15, 20, 32, 0.72)";
  ctx.fill();
  ctx.lineWidth = isMain ? 2 : 1.2;
  ctx.strokeStyle = isMain
    ? "rgba(167, 139, 250, 0.75)"
    : "rgba(255, 255, 255, 0.12)";
  ctx.stroke();
  ctx.restore();

  // Header inside card: Race icon (if 1v1) + Title + League Subtitle + League Emblem
  const titleX = raceImg ? x + 70 : x + 22;
  if (raceImg) {
    ctx.drawImage(raceImg, x + 18, y + 18, 42, 42);
  }

  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = "bold 20px Meslo";
  ctx.fillStyle = "#F8FAFC";
  ctx.fillText(title, titleX, y + 32);

  const subText = league
    ? `${league.label}${entry.rank > 0 ? `  #${entry.rank}` : ""}`
    : "Unranked";
  ctx.font = "13px Meslo";
  ctx.fillStyle = "#94A3B8";
  ctx.fillText(subText, titleX, y + 54);
  ctx.restore();

  if (leagueImg) {
    ctx.drawImage(leagueImg, x + w - 54, y + 18, 38, 38);
  }

  // Big MMR
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 42px Meslo";
  ctx.fillStyle = isMain ? "#C4B5FD" : "#F8FAFC";
  ctx.fillText(String(entry.mmr ?? 0), x + w / 2, y + 118);

  const topStr =
    Number.isFinite(entry.quantile) && entry.quantile > 0
      ? `  •  Top ${(entry.quantile * 100).toFixed(1)}%`
      : "";
  ctx.font = "13px Meslo";
  ctx.fillStyle = "#94A3B8";
  ctx.fillText(`MMR${topStr}`, x + w / 2, y + 148);

  // Subtle divider
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 20, y + 172);
  ctx.lineTo(x + w - 20, y + 172);
  ctx.stroke();

  // Winrate & W/L
  ctx.font = "bold 18px Meslo";
  ctx.fillStyle = clampedWr >= 50 ? "#6EE7B7" : "#F87171";
  ctx.fillText(`${clampedWr.toFixed(1)}% WR`, x + w / 2, y + 202);

  ctx.font = "15px Meslo";
  ctx.fillStyle = "#CBD5E1";
  ctx.fillText(`${wins}W - ${losses}L  (${games} games)`, x + w / 2, y + 230);

  // Winrate progress bar
  const bX = x + 22;
  const bY = y + 260;
  const bW = w - 44;
  const bH = 12;

  drawRoundedRect(ctx, bX, bY, bW, bH, 6);
  ctx.fillStyle = "rgba(239, 68, 68, 0.35)";
  ctx.fill();

  ctx.save();
  drawRoundedRect(ctx, bX, bY, bW, bH, 6);
  ctx.clip();
  const fillW = Math.round((clampedWr / 100) * bW);
  if (fillW > 0) {
    const grad = ctx.createLinearGradient(bX, 0, bX + bW, 0);
    grad.addColorStop(0, "#7C3AED");
    grad.addColorStop(1, "#34D399");
    ctx.fillStyle = grad;
    ctx.fillRect(bX, bY, fillW, bH);
  }
  ctx.restore();

  // RP footer
  if (Number.isFinite(entry.rankingPoints) && entry.rankingPoints > 0) {
    ctx.font = "12px Meslo";
    ctx.fillStyle = "#94A3B8";
    ctx.fillText(`${Math.round(entry.rankingPoints)} RP`, x + w / 2, y + 290);
  }
  ctx.restore();
}

const canvasStats = async (battleTag, gameMode, stats, season) => {
  ensureFontRegistered();

  const isOneVOne = String(gameMode) === ONE_V_ONE_GAMEMODE;
  const modeLabel = GAMEMODES[String(gameMode)] || `Mode ${gameMode}`;

  const entries = (isOneVOne
    ? stats.filter((s) => RACE_NAMES[s.race] !== undefined)
    : stats
  )
    .slice()
    .sort((a, b) => (b.games ?? 0) - (a.games ?? 0))
    .slice(0, 5);

  const mainEntry = entries[0] || stats[0];
  const mainLeague = getLeagueInfo(mainEntry);
  const totalGames = entries.reduce((sum, e) => sum + (Number(e.games) || 0), 0);
  const shortName = (battleTag || "Player").split("#")[0];

  const rowsCount = entries.length > 3 ? 2 : 1;
  const width = 960;
  const cardH = 308;
  const rowGap = 22;
  const cardsStartY = 212;
  const height =
    cardsStartY + rowsCount * cardH + (rowsCount - 1) * rowGap + 38;

  const canvas = Canvas.createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  const loadLeagueImg = async (entry) => {
    const info = getLeagueInfo(entry);
    if (!info || !herosImages[info.key]) return null;
    try {
      return await resolveCanvasImage(herosImages[info.key]);
    } catch {
      return null;
    }
  };

  const loadRaceImg = async (entry) => {
    if (!isOneVOne || entry?.race === undefined) return null;
    try {
      return await resolveCanvasImage(herosImages["race" + entry.race]);
    } catch {
      return null;
    }
  };

  const [bgImg, avatarRes, mainLeagueImg, raceImgs, leagueImgs] =
    await Promise.all([
      resolveCanvasImage(
        herosImages["scoreBackground"] || herosImages["background"],
      ),
      loadProfilePictureImage(battleTag, mainEntry?.race ?? 0),
      loadLeagueImg(mainEntry),
      Promise.all(entries.map(loadRaceImg)),
      Promise.all(entries.map(loadLeagueImg)),
    ]);

  // Background
  if (bgImg) {
    drawCoverImage(ctx, bgImg, 0, 0, width, height);
  } else {
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(0, 0, width, height);
  }

  // Top Header Pill
  const headerText = season
    ? `SEASON ${season}  •  ${modeLabel} PROFILE`
    : `${modeLabel} PROFILE`;
  ctx.save();
  ctx.font = "bold 14px Meslo";
  const pillW = ctx.measureText(headerText).width + 40;
  drawRoundedRect(ctx, width / 2 - pillW / 2, 24, pillW, 30, 15);
  ctx.fillStyle = "rgba(10, 14, 24, 0.72)";
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = "rgba(212, 175, 55, 0.55)";
  ctx.stroke();

  ctx.fillStyle = "#E2C275";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(headerText, width / 2, 39.5);
  ctx.restore();

  // Player Header Row
  const avX = 112;
  const avY = 128;
  const avR = 52;

  ctx.save();
  ctx.beginPath();
  ctx.arc(avX, avY, avR, 0, Math.PI * 2);
  ctx.fillStyle = "#0F172A";
  ctx.fill();
  ctx.clip();
  if (avatarRes?.image) {
    drawCoverImage(ctx, avatarRes.image, avX - avR, avY - avR, avR * 2);
  }
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(avX, avY, avR, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#A78BFA";
  ctx.stroke();
  ctx.restore();

  drawFittedName(ctx, shortName, 186, 112, 360);

  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = "15px Meslo";
  ctx.fillStyle = "#94A3B8";
  ctx.fillText(
    `${battleTag}  •  ${totalGames} ${totalGames === 1 ? "Game" : "Games"}`,
    188,
    148,
  );
  ctx.restore();

  // Top-right Main League Badge
  if (mainLeague) {
    const badgeX = width - 112;
    if (mainLeagueImg) {
      ctx.drawImage(mainLeagueImg, badgeX - 40, avY - 44, 80, 80);
    }

    ctx.save();
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    const textRightX = mainLeagueImg ? badgeX - 54 : width - 64;

    ctx.font = "bold 19px Meslo";
    ctx.fillStyle = "#E2C275";
    const rankSuffix = mainEntry?.rank > 0 ? ` #${mainEntry.rank}` : "";
    ctx.fillText(`${mainLeague.upperLabel}${rankSuffix}`, textRightX, 114);

    const metaParts = [];
    if (Number.isFinite(mainEntry?.quantile) && mainEntry.quantile > 0) {
      metaParts.push(`Top ${(mainEntry.quantile * 100).toFixed(1)}%`);
    }
    if (Number.isFinite(mainEntry?.rankingPoints) && mainEntry.rankingPoints > 0) {
      metaParts.push(`${Math.round(mainEntry.rankingPoints)} RP`);
    }
    if (metaParts.length > 0) {
      ctx.font = "14px Meslo";
      ctx.fillStyle = "#6EE7B7";
      ctx.fillText(metaParts.join("  •  "), textRightX, 144);
    }
    ctx.restore();
  }

  // Cards Grid (adapts to 1, 2, 3, or 4–5 cards)
  const renderRow = (rowEntries, rowStartIdx, rowY) => {
    const count = rowEntries.length;
    const gap = 24;
    const cardW = count === 1 ? 520 : count === 2 ? 390 : 268;
    const totalW = count * cardW + (count - 1) * gap;
    const startX = (width - totalW) / 2;

    rowEntries.forEach((entry, colIdx) => {
      const globalIdx = rowStartIdx + colIdx;
      const title = isOneVOne
        ? RACE_NAMES[entry.race] || "Unknown"
        : modeLabel;

      drawStatCard(ctx, entry, {
        x: startX + colIdx * (cardW + gap),
        y: rowY,
        w: cardW,
        h: cardH,
        isMain: globalIdx === 0,
        title,
        raceImg: raceImgs[globalIdx],
        leagueImg: leagueImgs[globalIdx],
      });
    });
  };

  if (entries.length <= 3) {
    renderRow(entries, 0, cardsStartY);
  } else {
    renderRow(entries.slice(0, 3), 0, cardsStartY);
    renderRow(entries.slice(3), 3, cardsStartY + cardH + rowGap);
  }

  return new AttachmentBuilder(canvas.toBuffer("image/png"), {
    name: "stats.png",
  });
};

module.exports = canvasStats;
