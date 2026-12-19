const fetch = require("node-fetch").default;
const { loadImage } = require("canvas");
const herosImages = require("../images");

const W3C_PERSONAL_SETTINGS_URL =
  "https://statistic-service.w3champions.com/api/personal-settings";
const W3C_AVATAR_BASE =
  "https://storage.w3champions.com/prod/integration/icons";

const RACE_OF_PICTURE = {
  0: "RANDOM",
  1: "HUMAN",
  2: "ORC",
  4: "NIGHT_ELF",
  8: "UNDEAD",
  16: "TOTAL",
  32: "SPECIAL",
  64: "STARTER",
  128: "TOURNAMENT",
};

async function resolveCanvasImage(imgOrPath) {
  if (!imgOrPath) return null;
  if (typeof imgOrPath === "string") {
    return await loadImage(imgOrPath);
  }
  return imgOrPath;
}

function buildRemoteAvatarUrls(profilePicture) {
  if (!profilePicture) return [];
  const { race, pictureId, isClassic } = profilePicture;
  const raceName = RACE_OF_PICTURE[race];
  if (!raceName || pictureId === undefined || pictureId === null) return [];

  if (raceName === "SPECIAL") {
    return [`${W3C_AVATAR_BASE}/specialAvatars/SPECIAL_${pictureId}.jpg`];
  }

  if (raceName === "STARTER" || raceName === "TOURNAMENT") {
    return [`${W3C_AVATAR_BASE}/raceAvatars/${raceName}_${pictureId}.jpg`];
  }

  const modernUrl = `${W3C_AVATAR_BASE}/raceAvatars/${raceName}_${pictureId}.jpg`;
  if (isClassic) {
    const classicUrl = `${W3C_AVATAR_BASE}/raceAvatars/classic/${raceName}_${pictureId}.jpg`;
    return [classicUrl, modernUrl];
  }
  return [modernUrl];
}

async function fetchImageFromUrl(url) {
  const response = await fetch(url);
  if (!response.ok) return null;
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length === 0) return null;
  return await loadImage(buffer);
}

async function getProfilePictureSettings(battleTag) {
  if (!battleTag) return null;
  try {
    const response = await fetch(
      `${W3C_PERSONAL_SETTINGS_URL}/${encodeURIComponent(battleTag)}`,
    );
    if (!response.ok) return null;
    const personalSettings = await response.json();
    return personalSettings?.profilePicture ?? null;
  } catch (err) {
    console.log(`Failed to fetch profile picture for ${battleTag}:`, err.message);
    return null;
  }
}

async function getProfilePicture(battleTag) {
  const profilePicture = await getProfilePictureSettings(battleTag);
  const urls = buildRemoteAvatarUrls(profilePicture);
  return urls[0] || "";
}

async function loadProfilePictureImage(battleTag, fallbackRace) {
  const profilePicture = await getProfilePictureSettings(battleTag);

  if (profilePicture) {
    // 1. Always prefer the live W3Champions storage avatar so it matches the website
    const remoteUrls = buildRemoteAvatarUrls(profilePicture);
    for (const url of remoteUrls) {
      try {
        const remoteImg = await fetchImageFromUrl(url);
        if (remoteImg) return { image: remoteImg, isFallback: false };
      } catch (err) {
        console.log(`Failed to load remote avatar ${url}:`, err.message);
      }
    }

    // 2. Local cached avatar fallback if remote is unreachable
    const localKey = `avatar${profilePicture.isClassic ? "True" : "False"}${profilePicture.race}${profilePicture.pictureId}`;
    if (herosImages[localKey]) {
      try {
        const localImg = await resolveCanvasImage(herosImages[localKey]);
        if (localImg) return { image: localImg, isFallback: false };
      } catch (err) {
        console.log(`Failed to load local avatar ${localKey}:`, err.message);
      }
    }
  }

  // 3. Graceful fallback to the player's race emblem
  const fallbackKey =
    fallbackRace !== undefined && herosImages["race" + fallbackRace]
      ? "race" + fallbackRace
      : "race0";
  try {
    const fallbackImg = await resolveCanvasImage(herosImages[fallbackKey]);
    return { image: fallbackImg, isFallback: true };
  } catch {
    return { image: null, isFallback: true };
  }
}

module.exports = {
  getProfilePicture,
  loadProfilePictureImage,
  resolveCanvasImage,
};
