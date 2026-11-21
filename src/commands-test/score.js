const { SlashCommandBuilder } = require("discord.js");
const { execute } = require("./help");
const { getScore, resolveBattleTag } = require("../services");
const getScoreOfMatches = require("../libs/getScoreOfMatches");
const canvasScore = require("../libs/canvas/canvasScore");
const { ActionRowBuilder } = require("discord.js");
const { StringSelectMenuBuilder } = require("discord.js");
const { RACES, EUROPE_SERVER, playerNotFoundMessage } = require("../libs/helper");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("score")
    .setDescription("display score between two players")
    .addStringOption((option) =>
      option
        .setName("first_battletag")
        .setDescription("the player's battletag")
        .setAutocomplete(true)
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("second_battletag")
        .setDescription("the player's battletag")
        .setAutocomplete(true)
        .setRequired(true)
    ),
  async execute(interaction) {
    const typed1 = interaction?.options?.getString("first_battletag");
    const typed2 = interaction?.options?.getString("second_battletag");
    const [resolved1, resolved2] = await Promise.all([
      resolveBattleTag(typed1),
      resolveBattleTag(typed2),
    ]);

    const notFound = [
      [typed1, resolved1],
      [typed2, resolved2],
    ]
      .filter(([, resolved]) => !resolved.battleTag)
      .map(([typed, resolved]) => playerNotFoundMessage(typed, resolved.suggestions));
    if (notFound.length > 0) {
      return interaction.reply({ content: notFound.join("\n"), ephemeral: true });
    }

    const player1 = resolved1.battleTag;
    const player2 = resolved2.battleTag;

    // Searching past seasons can take longer than Discord's 3 second window.
    await interaction.deferReply();

    const matches = await getScore(player1, player2, EUROPE_SERVER);

    if (matches.matches.length === 0) {
      return interaction.editReply({
        content: `No 1v1 matches found between ${player1} and ${player2}.`,
      });
    }
    
    const score = getScoreOfMatches(
      matches.matches,
      player1,
      player2
    );
    const image = await canvasScore(score);

    const matchSelector = new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId(`details`)
        .setPlaceholder("details about the matches")
        .addOptions(matches.matches.map((match) => ({
          label: `${match.teams[0].players[0].name} (${RACES[match.teams[0].players[0].race]}) vs ${match.teams[1].players[0].name} (${RACES[match.teams[1].players[0].race]}) ${match.mapName}`,
          value: match.id
        })).slice(0,25))
    );

    return interaction.editReply({
      files: [image],
      components: [matchSelector]
    });
  },
};
