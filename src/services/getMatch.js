const fetch = require("node-fetch").default;

const getMatch = async (id) => {
  if (!id) return null;
  try {
    const response = await fetch(
      `https://statistic-service.w3champions.com/api/matches/${encodeURIComponent(id)}`,
    );
    if (!response.ok) return null;
    return await response.json();
  } catch (err) {
    console.log(`Failed to fetch match ${id}:`, err.message);
    return null;
  }
};

module.exports = getMatch;
