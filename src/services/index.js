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

const SEARCH_CACHE_TTL_MS = 60_000;
const SEARCH_CACHE_MAX_SIZE = 200;
const searchCache = new Map();
const inFlightSearches = new Map();

function getCachedSearch(cacheKey) {
  const entry = searchCache.get(cacheKey);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    searchCache.delete(cacheKey);
    return null;
  }
  return entry.data;
}

function setCachedSearch(cacheKey, data) {
  if (searchCache.size >= SEARCH_CACHE_MAX_SIZE) {
    const oldestKey = searchCache.keys().next().value;
    searchCache.delete(oldestKey);
  }
  searchCache.set(cacheKey, {
    data,
    expiresAt: Date.now() + SEARCH_CACHE_TTL_MS,
  });
}

// Battletags matching `query`, like the search box on w3champions.com.
// With `gameMode` the API lists the players ranked in that mode first and then
// everyone else (gameMode 0), so that order is kept. In AT modes an entry is a
// whole team, so only the members whose name matches the query are kept.
// The API rejects queries shorter than 3 characters.
async function searchBattleTags(query, server = 20, gameMode = 1, timeoutMs = 5000) {
  const cleaned = (query ?? "").trim().replace(/\s*#\s*/, "#");
  const [rawName, rawTag] = cleaned.split("#");
  const name = (rawName ?? "").trim();
  const tag = (rawTag ?? "").trim();
  if (name.length < 3) return [];

  const lowerName = name.toLowerCase();
  const season = process.env.SEASON;
  const cacheKey = `${server}|${gameMode}|${season}|${lowerName}`;

  let battleTags = getCachedSearch(cacheKey);

  if (!battleTags) {
    let request = inFlightSearches.get(cacheKey);
    if (!request) {
      request = (async () => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
          const response = await fetch(
            `https://statistic-service.w3champions.com/api/ladder/search?gateWay=${server}&searchFor=${encodeURIComponent(name)}&season=${season}&gameMode=${gameMode}`,
            { signal: controller.signal },
          );
          if (!response.ok) return [];
          const data = await response.json();
          if (!Array.isArray(data)) return [];

          const ranked = data.filter((entry) => entry.gameMode !== 0);
          const unranked = data.filter((entry) => entry.gameMode === 0);

          const tags = [...ranked, ...unranked]
            .flatMap((entry) => entry.player?.playerIds ?? [])
            .map((id) => id.battleTag)
            .filter((bt) => bt && bt.toLowerCase().includes(lowerName));

          const unique = [...new Set(tags)];
          setCachedSearch(cacheKey, unique);
          return unique;
        } catch (err) {
          if (err.name !== "AbortError") {
            console.log(`searchBattleTags failed for "${name}":`, err.message);
          }
          return [];
        } finally {
          clearTimeout(timer);
          inFlightSearches.delete(cacheKey);
        }
      })();
      inFlightSearches.set(cacheKey, request);
    }
    battleTags = await request;
  }

  if (tag) {
    const lowerTag = tag.toLowerCase();
    return battleTags.filter((bt) => {
      const [btName, btNum] = bt.toLowerCase().split("#");
      return btName.includes(lowerName) && btNum && btNum.startsWith(lowerTag);
    });
  }

  return battleTags;
}

async function findW3CPlayer(player, server = 20, gameMode = 1) {
  // Autocomplete must respond within Discord's 3-second window.
  const battleTags = await searchBattleTags(player, server, gameMode, 2200);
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
  try {
    const response = await fetch(
      `https://statistic-service.w3champions.com/api/players/${encodeURIComponent(player)}`,
    );
    if (!response.ok) return [];
    const data = await response.json();
    return Array.isArray(data?.participatedInSeasons)
      ? data.participatedInSeasons
      : [];
  } catch (err) {
    console.log(err);
    return [];
  }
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
  try {
    const response = await fetch(
      `https://statistic-service.w3champions.com/api/w3c-stats/heroes-winrate?first=${encodeURIComponent(hero1)}&second=${encodeURIComponent(hero2)}&third=${encodeURIComponent(hero3)}&opFirst=${encodeURIComponent(hero4)}&opSecond=${encodeURIComponent(hero5)}&opThird=${encodeURIComponent(hero6)}`,
    );
    if (!response.ok) return null;
    return await response.json();
  } catch (err) {
    console.log("Failed to fetch hero stats:", err.message);
    return null;
  }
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

const SCORE_PAGE_SIZE = 50;
const SCORE_MAX_PAGES = 10;

async function getScorePage(playerOne, playerTwo, server, season, offset = 0) {
  const response = await fetch(
    `${W3C_API}/matches/search?playerId=${encodeURIComponent(playerOne)}&gateway=${server}&offset=${offset}&opponentId=${encodeURIComponent(playerTwo)}&pageSize=${SCORE_PAGE_SIZE}&gameMode=1&season=${season}`,
  );
  if (!response.ok) return { matches: [], count: 0 };
  return await response.json();
}

async function getScoreInSeason(playerOne, playerTwo, server, season) {
  const firstPage = await getScorePage(playerOne, playerTwo, server, season, 0);
  const firstMatches = Array.isArray(firstPage?.matches) ? firstPage.matches : [];
  const totalCount = Number(firstPage?.count) || firstMatches.length;

  if (totalCount <= firstMatches.length || firstMatches.length < SCORE_PAGE_SIZE) {
    return { matches: firstMatches, count: totalCount, season };
  }

  const totalPages = Math.min(
    Math.ceil(totalCount / SCORE_PAGE_SIZE),
    SCORE_MAX_PAGES,
  );
  const offsets = [];
  for (let page = 1; page < totalPages; page++) {
    offsets.push(page * SCORE_PAGE_SIZE);
  }

  const remainingPages = await Promise.all(
    offsets.map((offset) =>
      getScorePage(playerOne, playerTwo, server, season, offset).catch((err) => {
        console.log(err);
        return { matches: [], count: 0 };
      }),
    ),
  );

  const allMatches = [
    ...firstMatches,
    ...remainingPages.flatMap((page) =>
      Array.isArray(page?.matches) ? page.matches : [],
    ),
  ];

  return { matches: allMatches, count: totalCount, season };
}

// Seasons where both players participated, newest first.
// Falls back to all seasons if player metadata isn't available.
async function getCommonSeasons(playerOne, playerTwo) {
  const [seasonsOne, seasonsTwo] = await Promise.all([
    participatedInSeason(playerOne),
    participatedInSeason(playerTwo),
  ]);

  const idsOne = seasonsOne
    .map((s) => (typeof s === "number" ? s : s?.id))
    .filter(Number.isInteger);
  const idsTwo = new Set(
    seasonsTwo
      .map((s) => (typeof s === "number" ? s : s?.id))
      .filter(Number.isInteger),
  );

  const common = [...new Set(idsOne)]
    .filter((id) => idsTwo.has(id))
    .sort((a, b) => b - a);

  if (common.length > 0) return common;
  return await getSeasons();
}

// Matches between two players:
// - seasonOption === "all": aggregates every common season.
// - seasonOption === <number>: fetches that specific season.
// - seasonOption === null: checks common seasons newest first in batches,
//   stopping at the most recent season where they met.
const SEASONS_PER_BATCH = 5;

const getScore = async (
  playerOne,
  playerTwo,
  server = 20,
  seasonOption = null,
) => {
  const commonSeasons = await getCommonSeasons(playerOne, playerTwo);

  if (seasonOption === "all") {
    const allMatches = [];
    for (let i = 0; i < commonSeasons.length; i += SEASONS_PER_BATCH) {
      const batch = commonSeasons.slice(i, i + SEASONS_PER_BATCH);
      const results = await Promise.all(
        batch.map((season) =>
          getScoreInSeason(playerOne, playerTwo, server, season).catch((err) => {
            console.log(err);
            return { matches: [], count: 0, season };
          }),
        ),
      );
      for (const res of results) {
        if (res.matches?.length > 0) {
          allMatches.push(...res.matches);
        }
      }
    }

    allMatches.sort((a, b) => {
      const timeA = Date.parse(a.endTime || a.startTime || 0) || 0;
      const timeB = Date.parse(b.endTime || b.startTime || 0) || 0;
      return timeB - timeA;
    });

    return {
      matches: allMatches,
      count: allMatches.length,
      season: "all",
      commonSeasons,
    };
  }

  if (seasonOption !== null && seasonOption !== undefined && seasonOption !== "") {
    const parsedSeason = Number(seasonOption);
    if (Number.isInteger(parsedSeason)) {
      const res = await getScoreInSeason(
        playerOne,
        playerTwo,
        server,
        parsedSeason,
      ).catch((err) => {
        console.log(err);
        return { matches: [], count: 0, season: parsedSeason };
      });
      return { ...res, commonSeasons };
    }
  }

  for (let i = 0; i < commonSeasons.length; i += SEASONS_PER_BATCH) {
    const batch = commonSeasons.slice(i, i + SEASONS_PER_BATCH);
    const results = await Promise.all(
      batch.map((season) =>
        getScoreInSeason(playerOne, playerTwo, server, season).catch((err) => {
          console.log(err);
          return { matches: [], count: 0, season };
        }),
      ),
    );
    const found = results.find((data) => data.matches?.length > 0);
    if (found) return { ...found, commonSeasons };
  }

  return { matches: [], count: 0, season: null, commonSeasons };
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
