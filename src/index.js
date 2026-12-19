const express = require("express");
const { findW3CPlayer } = require("./services");

const app = express();

app.get("/", (req, res) => {
  res.send("hello world");
});

app.listen(3000, () => {
  console.log("server on port 3000");
});

const { config } = require("dotenv");

config();

const {
  Client,
  Collection,
  GatewayIntentBits,
  Events,
  Partials,
  REST,
  Routes,
} = require("discord.js");
const eventsMessage = require("./events/message");
const fs = require("fs");
const path = require("path");
const { EUROPE_SERVER, ONE_V_ONE_GAMEMODE } = require("./libs/helper");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
  ],
});

client.commands = new Collection();

const commandsPath = path.join(__dirname, "commands-test");
const commandFiles = fs
  .readdirSync(commandsPath)
  .filter((file) => file.endsWith(".js"));

for (const file of commandFiles) {
  const filePath = path.join(commandsPath, file);
  const command = require(filePath);

  if ("data" in command && "execute" in command) {
    client.commands.set(command.data.name, command);
  } else {
    console.log(
      `The Command ${filePath} is missing a required "data" or "execute" property.`
    );
  }
}

async function deployCommands() {
  const commands = [];

  const commandFiles = fs
    .readdirSync(path.join(__dirname, "commands-test"))
    .filter((file) => file.endsWith(".js"));

  for (const file of commandFiles) {
    const command = require(`./commands-test/${file}`);
    if ("data" in command && "execute" in command) {
      commands.push(command.data.toJSON());
    } else {
      console.log(
        `WARNING: The command at ${file} is missing a required 'data' or 'execute' property.`
      );
    }
  }

  const rest = new REST().setToken(process.env.DISCORD_TOKEN);

  console.log(`Started refreshing application slash commands globally.`);
  const data = await rest.put(
    Routes.applicationCommands("751448461877968960"),
    { body: commands }
  );
}

client.on(Events.ClientReady, async () => {
  client.user.setActivity("!help");
  await deployCommands();
  console.log("bot is ready!!!!!!!!!");
});

client.on(Events.InteractionCreate, async (interaction) => {

  if (interaction.isAutocomplete() && interaction.commandName === "herostats") {
    const herostatsCommand = client.commands.get("herostats");
    if (herostatsCommand?.autocomplete) {
      await herostatsCommand.autocomplete(interaction);
    }
    return;
  }

  if (
    (interaction.commandName === "stats" ||
      interaction.commandName === "score") &&
    interaction.isAutocomplete()
  ) {
    const focusedValue = interaction.options.getFocused();
    const searchName = focusedValue.split("#")[0].trim();

    if (searchName.length < 3) {
      return await interaction.respond([]).catch(() => {});
    }

    try {
      // /stats asks for the game mode first, so search the ladder of that mode.
      const gameMode =
        interaction.commandName === "stats"
          ? interaction.options.getString("gamemode") || ONE_V_ONE_GAMEMODE
          : ONE_V_ONE_GAMEMODE;
      const players = await findW3CPlayer(focusedValue, EUROPE_SERVER, gameMode);
      const choices = players
        .map((player) => ({
          name: player.battleTag,
          value: player.battleTag,
        }))
        .slice(0, 25);

      await interaction.respond(choices);
    } catch (error) {
      if (error?.code !== 10062) {
        console.log(error);
      }
      if (!interaction.responded) {
        await interaction.respond([]).catch(() => {});
      }
    }
    return;
  }

  if (interaction.isStringSelectMenu()) {
    if (interaction.customId.startsWith("stats_mode|")) {
      const [, player, activeSeason] = interaction.customId.split("|");
      const gameModeSelected = interaction.values[0];
      const statsCommand = client.commands.get("stats");

      statsCommand.execute(interaction, player, gameModeSelected, activeSeason);
      return;
    }

    if (interaction.customId.startsWith("stats_season|")) {
      const [, player, gameModeSelected] = interaction.customId.split("|");
      const seasonSelected = interaction.values[0];
      const statsCommand = client.commands.get("stats");

      statsCommand.execute(interaction, player, gameModeSelected, seasonSelected);
      return;
    }

    if (interaction.customId.startsWith("score_season|")) {
      const [, player1, player2] = interaction.customId.split("|");
      const seasonSelected = interaction.values[0];
      const scoreCommand = client.commands.get("score");

      scoreCommand.execute(interaction, player1, player2, seasonSelected);
      return;
    }

    if (interaction.customId.startsWith("details")) {
      const matchSelected = interaction.values[0];
      const detailsCommand = client.commands.get("details");

      detailsCommand.execute(interaction, matchSelected);
      return;
    }
  }
});

eventsMessage(client);
client.login(process.env.DISCORD_TOKEN)
