const fetch = require("node-fetch").default;
const { helperBattleTag } = require("../libs/helper");

const getDataRankings = async (seccion, server) => {
  const response = await fetch(
    `https://statistic-service.w3champions.com/api/ladder/${seccion}?gateWay=${server}&gameMode=1&season=${process.env.SEASON}`,
  );
  return await response.json();
};

const getMatches = async (server) => {
  const response = await fetch(
    `https://statistic-service.w3champions.com/api/matches/ongoing?offset=0&gateway=${server}&pageSize=50&gameMode=1`,
  );
  return await response.json();
};

const getMatch = async (player) => {
  const response = await fetch(
    `https://statistic-service.w3champions.com/api/matches/ongoing/${player}`,
  );
  return await response.json();
};

const getStats = async (player, server) => {
  const response = await fetch(
    `https://statistic-service.w3champions.com/api/players/${player}/game-mode-stats?gateWay=${server}&season=${process.env.SEASON}`,
  );

  const data = await response.json();
  return data;
};

// Battletags matching `query`, like the search box on w3champions.com.
// With `gameMode` the API lists the players ranked in that mode first and then
// everyone else (gameMode 0), so that order is kept. In AT modes an entry is a
// whole team, so only the members whose name matches the query are kept.
// The API rejects queries shorter than 3 characters.
async function searchBattleTags(query, server = 20, gameMode = 1) {
  const name = (query ?? "").trim().split("#")[0].trim();
  if (name.length < 3) return [];

  const response = await fetch(
    `https://statistic-service.w3champions.com/api/ladder/search?gateWay=${server}&searchFor=${encodeURIComponent(name)}&season=${process.env.SEASON}&gameMode=${gameMode}`,
  );
  if (!response.ok) return [];
  const data = await response.json();
  if (!Array.isArray(data)) return [];

  const ranked = data.filter((entry) => entry.gameMode !== 0);
  const unranked = data.filter((entry) => entry.gameMode === 0);

  const battleTags = [...ranked, ...unranked]
    .flatMap((entry) => entry.player?.playerIds ?? [])
    .map((id) => id.battleTag)
    .filter((bt) => bt && bt.toLowerCase().includes(name.toLowerCase()));

  return [...new Set(battleTags)];
}

async function findW3CPlayer(player, server = 20, gameMode = 1) {
  const battleTags = await searchBattleTags(player, server, gameMode);
  return battleTags.map((battleTag) => ({ battleTag }));
}

// The stats endpoints are case-sensitive ("oneorc#2880" finds nothing while
// "oneORC#2880" does), but the ladder search is not. Turns whatever the user
// typed ("oneorc#2880", "oneorc", " oneORC # 2880 ") into the exact battletag.
// Returns { battleTag } on success, or { battleTag: null, suggestions } when
// no single player matches.
async function resolveBattleTag(input, server = 20, gameMode = 1) {
  const typed = (input ?? "").trim().replace(/\s*#\s*/, "#");
  if (!typed) return { battleTag: null, suggestions: [] };

  const [name, tag] = typed.split("#");

  // The search needs 3+ characters; for shorter names trust a full battletag.
  if (name.length < 3) {
    return tag ? { battleTag: typed } : { battleTag: null, suggestions: [] };
  }

  const battleTags = await searchBattleTags(name, server, gameMode);

  const lower = (value) => value.toLowerCase();
  const matches = tag
    ? battleTags.filter((bt) => lower(bt) === lower(`${name}#${tag}`))
    : battleTags.filter((bt) => lower(bt.split("#")[0]) === lower(name));

  if (matches.length === 1) return { battleTag: matches[0] };
  return { battleTag: null, suggestions: (matches.length ? matches : battleTags).slice(0, 5) };
}

const getPlayerByName = async (player, season) => {
  let response = await fetch(
    `https://statistic-service.w3champions.com/api/players/${player.replace(
      "#",
      "%23",
    )}/game-mode-stats?gateWay=20&season=${season}`,
  );

  let data = await response.json();
  if (data.length === 0) return null;

  const races = data;

  return races;
};

async function participatedInSeason(player) {
  const response = await fetch(
    `https://statistic-service.w3champions.com/api/players/${player.replace("#", "%23")}`,
  );
  const data = await response.json();
  return data.participatedInSeasons;
}

const getStatsGamemode = async (player, server) => {
  let response = await fetch(
    `https://statistic-service.w3champions.com/api/players/${player.replace(
      "#",
      "%23",
    )}/game-mode-stats?gateWay=20&season=${process.env.SEASON}`,
  );

  let data = await response.json();
  if (data.length === 0) return null;

  const races = data;

  return races;
};

const getPlayerByJustName = async (player, server) => {
  const regEx = /^\w+#\d+$/i;

  if (regEx.test(player)) {
    let response = await fetch(
      `https://statistic-service.w3champions.com/api/ladder/search?gateWay=${server}&searchFor=${helperBattleTag(
        player.replace(/#/gi, "%23"),
      )}&season=${process.env.SEASON}`,
    );

    let data = await response.json();
    return data[0];
  }

  let response = await fetch(
    `https://statistic-service.w3champions.com/api/ladder/search?gateWay=${server}&searchFor=${encodeURIComponent(
      player,
    )}&season=${process.env.SEASON}`,
  );

  let data = await response.json();
  let playerFound = undefined;

  for (let i = 0; i < data.length; i++) {
    if (
      data[i].player.name.toLowerCase().substring(0, 2) ===
      player.toLowerCase().substring(0, 2)
    ) {
      playerFound = data[i];
      if (data[i].player.name.toLowerCase() === player.toLowerCase()) {
        console.log(data[i].player.name.toLowerCase());
        playerFound = data[i];
        break;
      }
    }
  }

  if (playerFound === undefined) {
    return data[0];
  }

  return playerFound;
};

const getLeagues = async () => {
  const response = await fetch(
    `https://statistic-service.w3champions.com/api/ladder/league-constellation?season=${process.env.SEASON}`,
  );
  return await response.json();
};

const getStatsHeros = async (hero1, hero2, hero3, hero4, hero5, hero6) => {
  const response = await fetch(
    `https://statistic-service.w3champions.com/api/w3c-stats/heroes-winrate?first=${hero1}&second=${hero2}&third=${hero3}&opFirst=${hero4}&opSecond=${hero5}&opThird=${hero6}`,
  );
  return await response.json();
};

const W3C_API = "https://statistic-service.w3champions.com/api";

// Season ids, newest first. Falls back to SEASON..1 if the endpoint fails.
async function getSeasons() {
  try {
    const response = await fetch(`${W3C_API}/ladder/seasons`);
    const data = await response.json();
    const ids = data.map((season) => season.id).filter(Number.isInteger);
    if (ids.length > 0) return ids.sort((a, b) => b - a);
  } catch (err) {
    console.log(err);
  }
  const current = Number(process.env.SEASON) || 1;
  return Array.from({ length: current }, (_, i) => current - i);
}

async function getScoreInSeason(playerOne, playerTwo, server, season) {
  const response = await fetch(
    `${W3C_API}/matches/search?playerId=${encodeURIComponent(playerOne)}&gateway=${server}&offset=0&opponentId=${encodeURIComponent(playerTwo)}&pageSize=50&gameMode=1&season=${season}`,
  );
  if (!response.ok) return { matches: [], count: 0 };
  return await response.json();
}

// Matches between two players in the most recent season where they met.
// The API needs a season, so seasons are checked newest first, a few at a
// time in parallel, stopping at the first batch with matches.
const SEASONS_PER_BATCH = 5;

const getScore = async (playerOne, playerTwo, server = 20) => {
  const seasons = await getSeasons();

  for (let i = 0; i < seasons.length; i += SEASONS_PER_BATCH) {
    const batch = seasons.slice(i, i + SEASONS_PER_BATCH);
    const results = await Promise.all(
      batch.map((season) =>
        getScoreInSeason(playerOne, playerTwo, server, season).catch((err) => {
          console.log(err);
          return { matches: [], count: 0 };
        }),
      ),
    );
    const found = results.find((data) => data.matches?.length > 0);
    if (found) return found;
  }

  return { matches: [], count: 0 };
};

module.exports = {
  getDataRankings,
  getMatches,
  getMatch,
  getStats,
  getLeagues,
  getStatsGamemode,
  getStatsHeros,
  getScore,
  getPlayerByJustName,
  findW3CPlayer,
  resolveBattleTag,
  participatedInSeason,
  getPlayerByName,
};
