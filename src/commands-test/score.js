const {
  SlashCommandBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
} = require("discord.js");
const { getScore, resolveBattleTag } = require("../services");
const getScoreOfMatches = require("../libs/getScoreOfMatches");
const canvasScore = require("../libs/canvas/canvasScore");
const {
  RACES,
  EUROPE_SERVER,
  playerNotFoundMessage,
} = require("../libs/helper");

const truncate = (str, max = 100) => {
  if (!str) return "";
  return str.length <= max ? str : `${str.slice(0, max - 1)}…`;
};

const formatMatchDate = (isoDate) => {
  if (!isoDate) return null;
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const formatDuration = (seconds) => {
  if (!Number.isFinite(seconds) || seconds <= 0) return null;
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}m${secs.toString().padStart(2, "0")}s`;
};

const buildMatchOption = (match) => {
  const t0 = match.teams?.[0];
  const t1 = match.teams?.[1];
  const p0 = t0?.players?.[0];
  const p1 = t1?.players?.[0];

  const p0Won = Boolean(t0?.won || p0?.won);
  const p1Won = Boolean(t1?.won || p1?.won);

  const name0 = `${p0Won ? "🏆 " : ""}${p0?.name || "Player 1"}`;
  const name1 = `${p1Won ? "🏆 " : ""}${p1?.name || "Player 2"}`;
  const mapName = match.mapName || "Unknown Map";

  const race0 = RACES[p0?.race] ?? "?";
  const race1 = RACES[p1?.race] ?? "?";
  const duration = formatDuration(match.durationInSeconds);
  const date = formatMatchDate(match.endTime || match.startTime);

  const descParts = [`${race0} vs ${race1}`];
  if (duration) descParts.push(duration);
  if (date) descParts.push(date);

  return {
    label: truncate(`${name0} vs ${name1} — ${mapName}`, 100),
    description: truncate(descParts.join(" • "), 100),
    value: String(match.id),
  };
};

const buildSeasonSelector = (player1, player2, activeSeason, commonSeasons) => {
  const customId = `score_season|${player1}|${player2}`;
  if (customId.length > 100) return null;

  const options = [
    {
      label: "All-Time (All Seasons)",
      description: "Combine all 1v1 matches across every season",
      value: "all",
      default: activeSeason === "all",
    },
    ...(commonSeasons || []).slice(0, 24).map((seasonId) => ({
      label: `Season ${seasonId}`,
      value: String(seasonId),
      default: activeSeason === seasonId,
    })),
  ];

  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(customId)
      .setPlaceholder(
        activeSeason === "all"
          ? "Season: All-Time"
          : activeSeason
            ? `Season ${activeSeason}`
            : "Select season",
      )
      .addOptions(options),
  );
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName("score")
    .setDescription("Display 1v1 head-to-head score between two players")
    .addStringOption((option) =>
      option
        .setName("first_battletag")
        .setDescription("First player's battletag")
        .setAutocomplete(true)
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("second_battletag")
        .setDescription("Second player's battletag")
        .setAutocomplete(true)
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("season")
        .setDescription("Optional: season number (e.g. 24) or 'all' for All-Time")
        .setRequired(false),
    ),

  async execute(interaction, player1Param, player2Param, seasonParam) {
    const isSelectUpdate = interaction.isStringSelectMenu();

    try {
      await interaction.deferReply();

      let player1 = player1Param;
      let player2 = player2Param;
      let seasonInput = seasonParam;

      if (!isSelectUpdate) {
        const typed1 = interaction.options.getString("first_battletag");
        const typed2 = interaction.options.getString("second_battletag");
        seasonInput = interaction.options.getString("season");

        const [resolved1, resolved2] = await Promise.all([
          resolveBattleTag(typed1),
          resolveBattleTag(typed2),
        ]);

        const notFound = [
          [typed1, resolved1],
          [typed2, resolved2],
        ]
          .filter(([, resolved]) => !resolved.battleTag)
          .map(([typed, resolved]) =>
            playerNotFoundMessage(typed, resolved.suggestions),
          );

        if (notFound.length > 0) {
          return interaction.editReply({ content: notFound.join("\n") });
        }

        player1 = resolved1.battleTag;
        player2 = resolved2.battleTag;
      }

      if (player1.toLowerCase() === player2.toLowerCase()) {
        return interaction.editReply({
          content: "Please choose two different players.",
        });
      }

      let seasonOption = null;
      if (seasonInput !== null && seasonInput !== undefined && seasonInput !== "") {
        const normalized = String(seasonInput).trim().toLowerCase();
        if (normalized === "all" || normalized === "all-time" || normalized === "alltime") {
          seasonOption = "all";
        } else if (/^\d+$/.test(normalized)) {
          seasonOption = Number(normalized);
        } else {
          return interaction.editReply({
            content: `Invalid season \`${seasonInput}\`. Use a season number (e.g. \`24\`) or \`all\`.`,
          });
        }
      }

      const result = await getScore(player1, player2, EUROPE_SERVER, seasonOption);
      const seasonRow = buildSeasonSelector(
        player1,
        player2,
        result.season ?? seasonOption,
        result.commonSeasons,
      );

      if (!result.matches || result.matches.length === 0) {
        const scope =
          seasonOption === "all"
            ? "in any season"
            : seasonOption
              ? `in Season ${seasonOption}`
              : "";
        return interaction.editReply({
          content: `No 1v1 matches found between \`${player1}\` and \`${player2}\`${scope ? ` ${scope}` : ""}.`,
          files: [],
          components: seasonRow ? [seasonRow] : [],
        });
      }

      const score = getScoreOfMatches(
        result.matches,
        player1,
        player2,
        result.season,
      );
      const image = await canvasScore(score);

      const seenIds = new Set();
      const matchOptions = [];
      for (const match of result.matches) {
        if (!match?.id || seenIds.has(match.id)) continue;
        seenIds.add(match.id);
        matchOptions.push(buildMatchOption(match));
        if (matchOptions.length >= 25) break;
      }

      const components = [];
      if (matchOptions.length > 0) {
        components.push(
          new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
              .setCustomId("details")
              .setPlaceholder("View details of a match...")
              .addOptions(matchOptions),
          ),
        );
      }
      if (seasonRow) {
        components.push(seasonRow);
      }

      return interaction.editReply({
        content: "",
        files: [image],
        components,
      });
    } catch (err) {
      console.log("Error executing /score:", err);
      const errorMsg = "Something went wrong while fetching the score. Please try again.";
      if (interaction.deferred || interaction.replied) {
        return interaction.editReply({ content: errorMsg, files: [], components: [] });
      }
      return interaction.reply({ content: errorMsg, ephemeral: true });
    }
  },
};
