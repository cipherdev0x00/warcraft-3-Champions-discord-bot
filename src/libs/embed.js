const { EmbedBuilder } = require("discord.js");
const { getLeagues } = require("../services/");
const { displayWinrate, GAMEMODES } = require("./helper");
const { getProfilePicture } = require("./profile-picture");
const fetch = require("node-fetch").default;

const STATS_EMBED_COLOR = "#8B5CF6";

const RACE_NAMES = {
  0: "Random",
  1: "Human",
  2: "Orc",
  4: "Night Elf",
  8: "Undead",
};

const LEAGUE_NAMES = {
  0: "Grandmaster",
  1: "Master",
  2: "Adept",
  3: "Diamond",
  4: "Platinum",
  5: "Gold",
  6: "Silver",
  7: "Bronze",
  8: "Grass",
};

function formatStatBlock(entry) {
  const lines = [`**MMR:** \`${entry.mmr ?? 0}\``];

  const rankParts = [];
  if (entry.leagueOrder !== undefined && LEAGUE_NAMES[entry.leagueOrder]) {
    const div = entry.division ? ` ${entry.division}` : "";
    rankParts.push(`${LEAGUE_NAMES[entry.leagueOrder]}${div}`);
  }
  if (Number.isFinite(entry.rank) && entry.rank > 0) {
    rankParts.push(`#${entry.rank}`);
  }
  if (Number.isFinite(entry.quantile) && entry.quantile > 0) {
    rankParts.push(`Top ${(entry.quantile * 100).toFixed(1)}%`);
  }
  if (rankParts.length > 0) {
    lines.push(`**Rank:** \`${rankParts.join(" • ")}\``);
  }

  lines.push(
    `**Winrate:** \`${displayWinrate(entry.winrate || 0)}\``,
    `**W/L:** \`${entry.wins ?? 0}/${entry.losses ?? 0}\` (${entry.games ?? 0} games)`,
  );

  if (Number.isFinite(entry.rankingPoints) && entry.rankingPoints > 0) {
    lines.push(`**RP:** \`${Math.round(entry.rankingPoints)}\``);
  }

  return lines.join("\n");
}

async function createBaseStatsEmbed(name, modeLabel, season) {
  const embed = new EmbedBuilder()
    .setTitle(name)
    .setColor(STATS_EMBED_COLOR);

  const subtitleParts = [];
  if (modeLabel) subtitleParts.push(modeLabel);
  if (season) subtitleParts.push(`Season ${season}`);
  if (subtitleParts.length > 0) {
    embed.setDescription(`**${subtitleParts.join("  •  ")}**`);
  }

  const avatarUrl = await getProfilePicture(name);
  if (avatarUrl) {
    embed.setThumbnail(avatarUrl);
  }

  return embed;
}

const emojiUnd = "<:Undead:771391362595160084>";
const emojiOrc = "<:ORC:771391078833061948>";
const emojiNe = "<:NE:771390761052012645>";
const emojiHum = "<:Hum:771391612663496725>";
const emojiRdm = "<:RDM:771392710522437653>";
const emojiGrandMaster = "<:GM:762322281371664385>";
const emojiMaster = "<:master:762322420253065216>";
const emojiDiamond = "<:Diamond:762323081041149982>";
const emojiPlatinum = "<:platinum:762322351161212969>";
const emojiGold = "<:gold:762322312321826848>";
const emojiSilver = "<:silver:762322243434053653>";
const emojiBronze = "<:Bronze:762322183589855295>";
const emojiAdept = "<:Adept:1036063381750284290>";

const raceOfPicture = {
  race32: "SPECIAL",
  race1: "HUMAN",
  race2: "ORC",
  race4: "NIGHT_ELF",
  race8: "UNDEAD",
  race0: "RANDOM",
  race16: "TOTAL",
  race64: "STARTER",
};

async function OneVOneEmbed(name, races, season) {
  const embed = await createBaseStatsEmbed(name, "1 VS 1", season);

  const sorted = [...races]
    .filter((r) => RACE_NAMES[r.race] !== undefined)
    .sort((a, b) => (b.games ?? 0) - (a.games ?? 0))
    .slice(0, 25);

  for (const race of sorted) {
    embed.addFields({
      name: RACE_NAMES[race.race],
      value: formatStatBlock(race),
      inline: true,
    });
  }

  return embed;
}

async function RestGamemodesEmbed(name, gameModes, season) {
  const firstMode = gameModes[0]?.gameMode?.toString();
  const modeLabel = GAMEMODES[firstMode] || `Mode ${firstMode || ""}`.trim();
  const embed = await createBaseStatsEmbed(name, modeLabel, season);

  for (const gameMode of gameModes.slice(0, 25)) {
    const label =
      GAMEMODES[gameMode.gameMode?.toString()] || `Mode ${gameMode.gameMode}`;
    embed.addFields({
      name: label,
      value: formatStatBlock(gameMode),
      inline: true,
    });
  }

  return embed;
}

async function atGamemodesEmbed(name, atGameModes, season) {
  const firstMode = atGameModes[0]?.gameMode?.toString();
  const modeLabel = GAMEMODES[firstMode] || "Arranged Team";
  const embed = await createBaseStatsEmbed(name, modeLabel, season);

  const sorted = [...atGameModes]
    .sort((a, b) => (b.games ?? 0) - (a.games ?? 0))
    .slice(0, 25);

  for (const at of sorted) {
    const teamName = (at.playerIds || [])
      .map((player) => player.name)
      .filter(Boolean)
      .join(", ");
    embed.addFields({
      name: teamName || "Team",
      value: formatStatBlock(at),
      inline: true,
    });
  }

  return embed;
}

const playerByName = async (name, stats, message, indexLeague) => {
  try {
    let embed = new Discord.MessageEmbed();
    let avatar = " ";
    let race;
    let leagueName;
    let iconRace;

    let leagues = await getLeagues();
    const leaguesFiltered = leagues.filter(
      (league) => league.gameMode === 1
    )[0];
    for (let i = 0; i < leaguesFiltered.leagues.length; i++) {
      if (stats.league === leaguesFiltered.leagues[i].id) {
        leagueName = leaguesFiltered.leagues[i].name;
      }
    }

    if (leagueName === "Grand Master") {
      leagueName = emojiGrandMaster;
    } else if (leagueName === "Master") {
      leagueName = emojiMaster;
    } else if (leagueName === "Adept") {
      leagueName = emojiAdept;
    } else if (leagueName === "Diamond") {
      leagueName = emojiDiamond;
    } else if (leagueName === "Platinum") {
      leagueName = emojiPlatinum;
    } else if (leagueName === "Gold") {
      leagueName = emojiGold;
    } else if (leagueName === "Silver") {
      leagueName = emojiSilver;
    } else if (leagueName === "Bronze") {
      leagueName = emojiBronze;
    }

    if (stats.player.race === 1) {
      iconRace = emojiHum;
      avatar =
        "https://w3champions.wc3.tools/prod/integration/icons/raceAvatars/HUMAN_10.jpg";
    } else if (stats.player.race === 2) {
      iconRace = emojiOrc;
      avatar =
        "https://w3champions.wc3.tools/prod/integration/icons/raceAvatars/ORC_8.jpg";
    } else if (stats.player.race === 4) {
      iconRace = emojiNe;
      avatar =
        "https://w3champions.wc3.tools/prod/integration/icons/raceAvatars/NIGHT_ELF_10.jpg";
    } else if (stats.player.race === 8) {
      iconRace = emojiUnd;
      avatar =
        "https://w3champions.wc3.tools/prod/integration/icons/raceAvatars/UNDEAD_9.jpg";
    } else if (stats.player.race === 0) {
      iconRace = emojiRdm;
      avatar =
        "https://w3champions.wc3.tools/prod/integration/icons/raceAvatars/RANDOM_9.jpg";
    }

    let tag = stats.player.playerIds[0].battleTag;
    tag = tag.replace(/#/gi, "%23");

    const response = await fetch(
      `https://statistic-service.w3champions.com/api/personal-settings/${tag}`
    );

    const personalSettings = await response.json();

    let image;

    if (personalSettings.profilePicture.isClassic) {
      image = `https://w3champions.wc3.tools/prod/integration/icons/raceAvatars/classic/${
        raceOfPicture["race" + personalSettings.profilePicture.race]
      }_${personalSettings.profilePicture.pictureId}.jpg`;
    }
    if (
      raceOfPicture["race" + personalSettings.profilePicture.race] === "SPECIAL"
    ) {
      image = `https://w3champions.wc3.tools/prod/integration/icons/specialAvatars/SPECIAL_${personalSettings.profilePicture.pictureId}.jpg`;
    }
    if (
      personalSettings.profilePicture.isClassic === false &&
      raceOfPicture["race" + personalSettings.profilePicture.race] !== "SPECIAL"
    ) {
      image = `https://w3champions.wc3.tools/prod/integration/icons/raceAvatars/${
        raceOfPicture["race" + personalSettings.profilePicture.race]
      }_${personalSettings.profilePicture.pictureId}.jpg`;
    }

    let battleTag = stats.player.playerIds[0].battleTag;
    battleTag = battleTag.replace(/#/gi, "%23");

    if (avatar === " ") {
      let newEmbed = new Discord.MessageEmbed();

      newEmbed
        .setColor("#0099ff")
        .setTitle(stats.player.name)
        .setThumbnail("https://www.w3champions.com/img/all.d725e22d.png")
        .addField("Message", "You have to play 5 games, GL HF!")
        .addField(
          "View profile in w3champions",
          `[Click here](https://www.w3champions.com/player/${battleTag})`
        );

      return message.channel.send({ embeds: [newEmbed] });
    }

    embed.addField("Rank", stats.rankNumber, true);
    embed.addField("Mode", "1v1", true);
    embed.addField("League", leagueName, true);

    if (stats.player.race === 1) {
      race = "Human";
      embed.addFields(
        {
          name: race,
          value:
            stats.player.wins +
            " - " +
            stats.player.losses +
            "  (" +
            Math.round(stats.player.winrate * 100) +
            "%)",
          inline: true,
        },
        {
          name: "Mmr",
          value: stats.player.mmr,
          inline: true,
        },
        {
          name: "RP",
          value: Math.floor(stats.rankingPoints),
          inline: true,
        }
      );
    } else if (stats.race === 2) {
      race = "Orc";
      embed.addFields(
        {
          name: race,
          value:
            stats.player.wins +
            " - " +
            stats.player.losses +
            "  (" +
            Math.round(stats.player.winrate * 100) +
            "%)",
          inline: true,
        },
        {
          name: "Mmr",
          value: stats.player.mmr,
          inline: true,
        },
        {
          name: "RP",
          value: Math.floor(stats.rankingPoints),
          inline: true,
        }
      );
    } else if (stats.race === 4) {
      race = "Night";
      embed.addFields(
        {
          name: race,
          value:
            stats.player.wins +
            " - " +
            stats.player.losses +
            "  (" +
            Math.round(stats.player.winrate * 100) +
            "%)",
          inline: true,
        },
        {
          name: "Mmr",
          value: stats.player.mmr,
          inline: true,
        },
        {
          name: "RP",
          value: Math.floor(stats.rankingPoints),
          inline: true,
        }
      );
    } else if (stats.race === 8) {
      race = "Undead";
      embed.addFields(
        {
          name: race,
          value:
            stats.player.wins +
            " - " +
            stats.player.losses +
            "  (" +
            Math.round(stats.player.winrate * 100) +
            "%)",
          inline: true,
        },
        {
          name: "Mmr",
          value: stats.player.mmr,
          inline: true,
        },
        {
          name: "RP",
          value: Math.floor(stats.rankingPoints),
          inline: true,
        }
      );
    } else if (stats.race === 0) {
      race = "Random";
      embed.addFields(
        {
          name: race,
          value:
            stats.player.wins +
            " - " +
            stats.player.losses +
            "  (" +
            Math.round(stats.player.winrate * 100) +
            "%)",
          inline: true,
        },
        {
          name: "Mmr",
          value: stats.player.mmr,
          inline: true,
        },
        {
          name: "RP",
          value: Math.floor(stats.rankingPoints),
          inline: true,
        }
      );
    }

    embed
      .setColor("#0099ff")
      .setTitle(stats.player.name + " " + iconRace)
      .setThumbnail(image)
      .addField(
        "View profile in w3champions",
        `[Click here](https://www.w3champions.com/player/${battleTag})`
      );

    return message.channel.send({ embeds: [embed] });
  } catch (error) {
    console.log(error);
    return message.channel.send(
      "This player has not played 1v1 games this season."
    );
  }
};

const matchEmbed = (player, message) => {
  let embed = new Discord.MessageEmbed();

  embed
    .setColor("#0099ff")
    .setTitle("Game")
    .setThumbnail("https://www.w3champions.com/img/grandmaster.9613f56f.png")
    .addFields(
      {
        name: "Match",
        value:
          player.teams[0].players[0].battleTag +
          "  VS  " +
          player.teams[1].players[0].battleTag,
      },
      { name: "Map", value: player.map }
    );
  message.channel.send({ embeds: [embed] });
};

const rankingEmbed = (ranking, message, img) => {
  let embed = new Discord.MessageEmbed();
  let embed2 = new Discord.MessageEmbed();
  let embed3 = new Discord.MessageEmbed();
  let embed4 = new Discord.MessageEmbed();

  embed.setColor("#0099ff").setTitle("RANKING").setThumbnail(img);

  ranking.map((player, i) => {
    if (i < 25) {
      embed.addFields({
        name: player.player1Id,
        value: "Rank: " + player.rankNumber,
        inline: true,
      });
    } else {
      if (i < 50) {
        embed2.addFields({
          name: player.player1Id,
          value: "Rank: " + player.rankNumber,
          inline: true,
        });
      } else {
        if (i < 75) {
          embed3.addFields({
            name: player.player1Id,
            value: "Rank: " + player.rankNumber,
            inline: true,
          });
        } else {
          if (i < 100) {
            embed4.addFields({
              name: player.player1Id,
              value: "Rank: " + player.rankNumber,
              inline: true,
            });
          }
        }
      }
    }
  });

  if (embed.fields.length !== 0) {
    message.channel.send({ embeds: [embed] });
  }
  if (embed2.fields.length !== 0) {
    embed2.setColor("#0099ff");
    message.channel.send({ embeds: [embed2] });
  }
  if (embed3.fields.length !== 0) {
    embed3.setColor("#0099ff");
    message.channel.send({ embeds: [embed3] });
  }
  if (embed4.fields.length !== 0) {
    embed4.setColor("#0099ff");
    message.channel.send({ embeds: [embed4] });
  }
};

const matchesEmbed = (matchesList, message) => {
  let embed = new Discord.MessageEmbed()
    .setColor("#0099ff")
    .setTitle("MATCHES")
    .setThumbnail("https://www.w3champions.com/img/grandmaster.9613f56f.png");

  for (let i = 0; i < matchesList.matches.length; i++) {
    embed.addFields({
      name: "Match",
      value:
        matchesList.matches[i].teams[0].players[0].battleTag +
        " VS " +
        matchesList.matches[i].teams[1].players[0].battleTag,
    });
  }
  message.channel.send({ embeds: [embed] });
};

const helpEmbed = () => {
  let embed = new EmbedBuilder();
  embed.setColor("#0099ff").setTitle("Commands").addFields(
    {
      name: "!herolist",
      value:
        "Use this command first to discover how each hero should be written or abbreviated so the bot understands it.",
    },
    {
      name: "!profile [player]",
      value: "Print player profile.",
    },
    {
      name: "!mh [player]",
      value:
        "Print a list of the 24 most recent games in a player's match history including Match IDs.",
    },
    {
      name: "!score [player] vs [player]",
      value:
        "Print aggregated matches between two players. !detail [match ID] Print details about a match. Find match ID with !mh or on https://w3champions.com/",
    },
    {
      name: "!statshero [hero1] [hero2] [hero3] vs [hero1] [hero2] [hero3]",
      value: "Print winrates of specific hero matchups over all W3C games.",
    },
    {
      name: "!wr [map]",
      value: "Print winrates of all matchups on a specific map.",
    }
  );

  return embed;
};

module.exports = {
  OneVOneEmbed,
  rankingEmbed,
  matchesEmbed,
  helpEmbed,
  matchEmbed,
  playerByName,
  atGamemodesEmbed,
  RestGamemodesEmbed,
};
