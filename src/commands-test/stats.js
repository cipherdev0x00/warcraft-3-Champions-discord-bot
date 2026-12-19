const {
  SlashCommandBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require("discord.js");
const { participatedInSeason, resolveBattleTag } = require("../services");
const { atGamemodesEmbed } = require("../libs/embed");
const canvasStats = require("../libs/canvas/canvasStats");
const { findStatsAndGamemode } = require("../libs/showStats");
const {
  GAMEMODES,
  ONE_V_ONE_GAMEMODE_NAME,
  ONE_V_ONE_GAMEMODE,
  TWO_V_TWO_GAMEMODE_NAME,
  TWO_V_TWO_GAMEMODE,
  FOUR_V_FOUR_GAMEMODE_NAME,
  FOUR_V_FOUR_GAMEMODE,
  ONE_V_ONE_ROC_GAMEMODE_NAME,
  ONE_V_ONE_ROC_GAMEMODE,
  ONE_V_ONE_LEGION_TD_NAME,
  ONE_V_ONE_LEGION_TD,
  FOUR_V_FOUR_LEGION_TD_NAME,
  FOUR_V_FOUR_LEGION_TD,
  MINIDOTA_GAMEMODE_NAME,
  MINIDOTA_GAMEMODE,
  MINIDOTA_AT_GAMEMODE,
  FOUR_V_FOUR_AT_GAMEMODE,
  FOUR_V_FOUR_AT_GAMEMODE_NAME,
  DIRECT_STRIKE_GAMEMODE_NAME,
  DIRECT_STRIKE_GAMEMODE,
  RANDOM_HERO_GAMEMODE_NAME,
  RANDOM_HERO_GAMEMODE,
  EUROPE_SERVER,
  playerNotFoundMessage,
} = require("../libs/helper");

const AT_MODES = new Set([
  FOUR_V_FOUR_AT_GAMEMODE,
  MINIDOTA_AT_GAMEMODE,
  "6", // 2v2 AT
  "1102", // Direct Strike AT
]);

function buildSeasonSelector(player, gameMode, activeSeason, seasons) {
  const customId = `stats_season|${player}|${gameMode}`;
  if (customId.length > 100) return null;

  const ids = [
    ...new Set(
      (seasons || [])
        .map((s) => (typeof s === "number" ? s : s?.id))
        .filter(Number.isInteger),
    ),
  ]
    .sort((a, b) => b - a)
    .slice(0, 25);

  if (ids.length <= 1) return null;

  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(customId)
      .setPlaceholder(`Season ${activeSeason}`)
      .addOptions(
        ids.map((id) => ({
          label: `Season ${id}`,
          value: String(id),
          default: Number(activeSeason) === id,
        })),
      ),
  );
}

function buildModeSelector(player, activeMode, activeSeason, otherModes) {
  const customId = `stats_mode|${player}|${activeSeason}`;
  if (customId.length > 100) return null;

  const options = (otherModes || [])
    .map((mode) => {
      const id = mode?.gameMode?.toString();
      if (!id) return null;
      return {
        label: GAMEMODES[id] || `Mode ${id}`,
        value: id,
      };
    })
    .filter(Boolean)
    .slice(0, 25);

  if (options.length === 0) return null;

  const activeLabel = GAMEMODES[activeMode] || `Mode ${activeMode}`;

  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(customId)
      .setPlaceholder(`Switch mode (current: ${activeLabel})`)
      .addOptions(options),
  );
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("stats")
    .setDescription("Shows player profile stats")
    .addStringOption((option) =>
      option
        .setName("gamemode")
        .setDescription("The game mode")
        .setRequired(true)
        .addChoices(
          { name: ONE_V_ONE_GAMEMODE_NAME, value: ONE_V_ONE_GAMEMODE },
          { name: TWO_V_TWO_GAMEMODE_NAME, value: TWO_V_TWO_GAMEMODE },
          { name: FOUR_V_FOUR_GAMEMODE_NAME, value: FOUR_V_FOUR_GAMEMODE },
          {
            name: FOUR_V_FOUR_AT_GAMEMODE_NAME,
            value: FOUR_V_FOUR_AT_GAMEMODE,
          },
          { name: ONE_V_ONE_ROC_GAMEMODE_NAME, value: ONE_V_ONE_ROC_GAMEMODE },
          { name: ONE_V_ONE_LEGION_TD_NAME, value: ONE_V_ONE_LEGION_TD },
          { name: FOUR_V_FOUR_LEGION_TD_NAME, value: FOUR_V_FOUR_LEGION_TD },
          { name: MINIDOTA_GAMEMODE_NAME, value: MINIDOTA_GAMEMODE },
          { name: DIRECT_STRIKE_GAMEMODE_NAME, value: DIRECT_STRIKE_GAMEMODE },
          { name: RANDOM_HERO_GAMEMODE_NAME, value: RANDOM_HERO_GAMEMODE },
        ),
    )
    .addStringOption((option) =>
      option
        .setName("battletag")
        .setDescription("The player's battletag or nickname")
        .setAutocomplete(true)
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("season")
        .setDescription("Optional: season number (defaults to current season)")
        .setRequired(false),
    ),

  async execute(interaction, battleTagParam, gameModeParam, seasonParam) {
    const isSelect = interaction.isStringSelectMenu();

    try {
      await interaction.deferReply();

      const gameMode = String(
        interaction?.options?.getString("gamemode") ||
          gameModeParam ||
          ONE_V_ONE_GAMEMODE,
      );

      let player = battleTagParam;
      let seasonInput = seasonParam;

      if (!isSelect) {
        const typed = interaction.options.getString("battletag");
        seasonInput = interaction.options.getString("season");

        const { battleTag: resolved, suggestions } = await resolveBattleTag(
          typed,
          EUROPE_SERVER,
          gameMode,
        );

        if (!resolved) {
          return interaction.editReply({
            content: playerNotFoundMessage(typed, suggestions),
          });
        }
        player = resolved;
      }

      let activeSeason = process.env.SEASON;
      if (seasonInput !== null && seasonInput !== undefined && seasonInput !== "") {
        const cleaned = String(seasonInput).trim();
        if (!/^\d+$/.test(cleaned)) {
          return interaction.editReply({
            content: `Invalid season \`${seasonInput}\`. Please enter a season number.`,
          });
        }
        activeSeason = cleaned;
      }

      const [{ stats, gameModeWithoutDuplicate: otherModes }, seasons] =
        await Promise.all([
          findStatsAndGamemode(player, gameMode, activeSeason),
          participatedInSeason(player),
        ]);

      const modeRow = buildModeSelector(player, gameMode, activeSeason, otherModes);
      const seasonRow = buildSeasonSelector(player, gameMode, activeSeason, seasons);
      const profileRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setLabel("View on W3Champions")
          .setStyle(ButtonStyle.Link)
          .setURL(`https://www.w3champions.com/player/${encodeURIComponent(player)}`),
      );

      if (stats.length === 0) {
        const modeLabel = GAMEMODES[gameMode] || `Mode ${gameMode}`;
        const components = [modeRow, seasonRow, profileRow].filter(Boolean);
        return interaction.editReply({
          content: `No stats found for \`${player}\` in **${modeLabel}** (Season ${activeSeason}).`,
          components,
        });
      }

      const components = [modeRow, seasonRow, profileRow].filter(Boolean);

      if (AT_MODES.has(gameMode)) {
        const embed = await atGamemodesEmbed(player, stats, activeSeason);
        return interaction.editReply({
          embeds: [embed],
          components,
        });
      }

      const image = await canvasStats(player, gameMode, stats, activeSeason);

      return interaction.editReply({
        files: [image],
        components,
      });
    } catch (err) {
      console.log("Error executing /stats:", err);
      const errorMsg =
        "Something went wrong while fetching player stats. Please try again.";
      if (interaction.deferred || interaction.replied) {
        return interaction.editReply({ content: errorMsg, embeds: [], components: [] });
      }
      return interaction.reply({ content: errorMsg, ephemeral: true });
    }
  },
};
