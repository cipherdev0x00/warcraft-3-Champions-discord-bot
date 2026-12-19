const {
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require("discord.js");
const getMatch = require("../services/getMatch");
const canvasMatch = require("../libs/canvas/canvasMatch");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("details")
    .setDescription("Display detailed stats for a 1v1 match")
    .addStringOption((option) =>
      option
        .setName("match_id")
        .setDescription("The W3Champions match ID")
        .setRequired(true),
    ),

  async execute(interaction, matchIdParams) {
    try {
      await interaction.deferReply();

      const matchId = (
        interaction?.options?.getString("match_id") ||
        matchIdParams ||
        ""
      ).trim();

      if (!matchId) {
        return interaction.editReply({
          content: "Please provide a valid match ID.",
        });
      }

      const matchFound = await getMatch(matchId);

      if (!matchFound || !matchFound.match) {
        return interaction.editReply({
          content: `Match \`${matchId}\` not found.`,
        });
      }

      if (!Array.isArray(matchFound.playerScores) || matchFound.playerScores.length < 2) {
        return interaction.editReply({
          content: `Detailed scoreboard stats are not available for match \`${matchId}\`.`,
        });
      }

      const image = await canvasMatch(matchFound);

      const linksRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setLabel("View on W3Champions")
          .setStyle(ButtonStyle.Link)
          .setURL(`https://w3champions.com/match/${encodeURIComponent(matchId)}`),
      );

      return interaction.editReply({
        files: [image],
        components: [linksRow],
      });
    } catch (err) {
      console.log("Error executing /details:", err);
      const errorMsg =
        "Something went wrong while fetching match details. Please try again.";
      if (interaction.deferred || interaction.replied) {
        return interaction.editReply({ content: errorMsg, files: [], components: [] });
      }
      return interaction.reply({ content: errorMsg, ephemeral: true });
    }
  },
};
