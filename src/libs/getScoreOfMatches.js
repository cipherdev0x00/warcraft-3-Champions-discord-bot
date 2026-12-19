const getMostPlayedRace = (raceCounts, fallbackRace) => {
  let bestRace = fallbackRace;
  let maxCount = -1;
  for (const [race, count] of Object.entries(raceCounts)) {
    if (count > maxCount) {
      maxCount = count;
      bestRace = Number(race);
    }
  }
  return bestRace;
};

const getScoreOfMatches = (
  matches,
  battleTagPlayerOne,
  battleTagPlayerTwo,
  season = null,
) => {
  const lowerOne = (battleTagPlayerOne || "").toLowerCase();

  let scorePlayerOne = 0;
  let scorePlayerTwo = 0;
  let gamesIds = [];
  let recentResults = []; // true = playerOne won, false = playerTwo won
  const raceCountsOne = {};
  const raceCountsTwo = {};

  let latestRaceOne = 0;
  let latestRaceTwo = 0;
  let namePlayerOne = (battleTagPlayerOne || "").split("#")[0];
  let namePlayerTwo = (battleTagPlayerTwo || "").split("#")[0];
  let mmrPlayerOne = null;
  let mmrPlayerTwo = null;

  matches.forEach((match, idx) => {
    gamesIds.push(match.id);

    const team0 = match.teams?.[0];
    const team1 = match.teams?.[1];
    const p0 = team0?.players?.[0];
    const p1 = team1?.players?.[0];

    const isP0PlayerOne =
      (p0?.battleTag || "").toLowerCase() === lowerOne;

    const teamOne = isP0PlayerOne ? team0 : team1;
    const teamTwo = isP0PlayerOne ? team1 : team0;
    const playerOne = isP0PlayerOne ? p0 : p1;
    const playerTwo = isP0PlayerOne ? p1 : p0;

    const playerOneWon = Boolean(teamOne?.won || playerOne?.won);
    if (playerOneWon) {
      scorePlayerOne++;
    } else {
      scorePlayerTwo++;
    }

    if (idx < 5) {
      recentResults.push(playerOneWon);
    }

    if (playerOne?.race !== undefined && playerOne?.race !== null) {
      raceCountsOne[playerOne.race] = (raceCountsOne[playerOne.race] || 0) + 1;
    }
    if (playerTwo?.race !== undefined && playerTwo?.race !== null) {
      raceCountsTwo[playerTwo.race] = (raceCountsTwo[playerTwo.race] || 0) + 1;
    }

    if (idx === 0) {
      latestRaceOne = playerOne?.race ?? 0;
      latestRaceTwo = playerTwo?.race ?? 0;
      namePlayerOne = playerOne?.name || namePlayerOne;
      namePlayerTwo = playerTwo?.name || namePlayerTwo;
      mmrPlayerOne = playerOne?.currentMmr ?? playerOne?.oldMmr ?? null;
      mmrPlayerTwo = playerTwo?.currentMmr ?? playerTwo?.oldMmr ?? null;
    }
  });

  const totalMatches = scorePlayerOne + scorePlayerTwo;
  const winratePlayerOne =
    totalMatches > 0 ? (scorePlayerOne / totalMatches) * 100 : 0;
  const winratePlayerTwo =
    totalMatches > 0 ? (scorePlayerTwo / totalMatches) * 100 : 0;

  return {
    scorePlayerOne,
    scorePlayerTwo,
    totalMatches,
    winratePlayerOne,
    winratePlayerTwo,
    racePlayerOne: getMostPlayedRace(raceCountsOne, latestRaceOne),
    racePlayerTwo: getMostPlayedRace(raceCountsTwo, latestRaceTwo),
    namePlayerOne,
    namePlayerTwo,
    battleTagPlayerOne,
    battleTagPlayerTwo,
    mmrPlayerOne,
    mmrPlayerTwo,
    // Chronological order (oldest -> most recent)
    recentResults: recentResults.reverse(),
    season,
    gamesIds,
  };
};

module.exports = getScoreOfMatches;
