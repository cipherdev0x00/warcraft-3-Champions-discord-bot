const { loadImage } = require("canvas");
const Canvas = require("canvas");
const hero = {};

// Cambia entre "classic" y "reforged" para elegir el estilo de los íconos de héroes
const HERO_ICON_STYLE = process.env.HERO_ICON_STYLE || "classic"; // "classic" | "reforged"

const heroIcon = (classicFile, reforgedFile) =>
  HERO_ICON_STYLE === "classic"
    ? `${__dirname}/assets/heroes-classic/${classicFile}`
    : `${__dirname}/assets/${reforgedFile}`;

hero.forsakenpaladin = heroIcon("forsakenpaladin.png", "forsakenpaladin.png");
hero.am = heroIcon("archmage.png", "archmage.0e407b7b.png");
hero.mk = heroIcon("mountainking.png", "mountainking.2d45fe6d.png");
hero.paladin = heroIcon("paladin.png", "paladin.f595991a.png");
hero.pala = heroIcon("paladin.png", "paladin.f595991a.png");
hero.pn = heroIcon("paladin.png", "paladin.f595991a.png");
hero.pd = heroIcon("paladin.png", "paladin.f595991a.png");
hero.pa = heroIcon("paladin.png", "paladin.f595991a.png");
hero.blm = heroIcon("sorceror.png", "sorceror.99bfe631.png");
hero.bloodmage = heroIcon("sorceror.png", "sorceror.99bfe631.png");
hero.fs = heroIcon("farseer.png", "farseer.1cc45987.png");
hero.bm = heroIcon("blademaster.png", "blademaster.a319f81a.png");
hero.sh = heroIcon("shadowhunter.png", "shadowhunter.b5bfcf5c.png");
hero.tc = heroIcon("taurenchieftain.png", "taurenchieftain.185f69ab.png");
hero.dk = heroIcon("deathknight.png", "deathknight.ff560544.png");
hero.lich = heroIcon("lich.png", "lich.34068253.png");
hero.dl = heroIcon("dreadlord.png", "dreadlord.4799d761.png");
hero.cl = heroIcon("cryptlord.png", "cryptlord.f6709dfc.png");
hero.dh = heroIcon("demonhunter.png", "demonhunter.acc34a06.png");
hero.kotg = heroIcon("keeperofthegrove.png", "keeperofthegrove.14020b0a.png");
hero.warden = heroIcon("warden.png", "warden.782c3a74.png");
hero.potm = heroIcon("priestessofthemoon.png", "priestessofthemoon.d1eff884.png");
hero.fl = heroIcon("avatarofflame.png", "avatarofflame.a2cd4cf4.png");
hero.firelord = heroIcon("avatarofflame.png", "avatarofflame.a2cd4cf4.png");
hero.dr = heroIcon("bansheeranger.png", "bansheeranger.22d1fc9e.png");
hero.darkranger = heroIcon("bansheeranger.png", "bansheeranger.22d1fc9e.png");
hero.bem = heroIcon("beastmaster.png", "beastmaster.864eca76.png");
hero.pb = heroIcon("pandarenbrewmaster.png", "pandarenbrewmaster.a6e0fb1a.png");
hero.pl = heroIcon("pitlord.png", "pitlord.5440e70a.png");
hero.nsw = heroIcon("seawitch.png", "seawitch.a5226e9b.png");
hero.naga = heroIcon("seawitch.png", "seawitch.a5226e9b.png");
hero.tinker = heroIcon("tinker.png", "tinker.04662773.png");
hero.alchemist = heroIcon("alchemist.png", "alchemist.f624263a.png");
hero.alch = heroIcon("alchemist.png", "alchemist.f624263a.png");
hero.background = __dirname + "/assets/background.jpg";
hero.background20 = __dirname + "/assets/background2.jpg";
hero.scoreBackground = __dirname + "/assets/scoreBackground.jpg";


hero.undefined = __dirname + "/assets/none.e9b22af6.png";
hero.none = __dirname + "/assets/none.e9b22af6.png";
hero.race1 = __dirname + "/assets/HUMAN.86b68278.png";
hero.race2 = __dirname + "/assets/ORC.fe8d30a3.png";
hero.race8 = __dirname + "/assets/UNDEAD.eedab6ad.png";
hero.race4 = __dirname + "/assets/NIGHT_ELF.58a510d9.png";
hero.race0 = __dirname + "/assets/RANDOM.f67c1233.png";
hero.archmage = heroIcon("archmage.png", "archmage.0e407b7b.png");
hero.mountainking = heroIcon("mountainking.png", "mountainking.2d45fe6d.png");
hero.paladin = heroIcon("paladin.png", "paladin.f595991a.png");
hero.sorceror = heroIcon("sorceror.png", "sorceror.99bfe631.png");
hero.farseer = heroIcon("farseer.png", "farseer.1cc45987.png");
hero.blademaster = heroIcon("blademaster.png", "blademaster.a319f81a.png");
hero.shadowhunter = heroIcon("shadowhunter.png", "shadowhunter.b5bfcf5c.png");
hero.taurenchieftain = heroIcon("taurenchieftain.png", "taurenchieftain.185f69ab.png");
hero.deathknight = heroIcon("deathknight.png", "deathknight.ff560544.png");
hero.lich = heroIcon("lich.png", "lich.34068253.png");
hero.dreadlord = heroIcon("dreadlord.png", "dreadlord.4799d761.png");
hero.cryptlord = heroIcon("cryptlord.png", "cryptlord.f6709dfc.png");
hero.demonhunter = heroIcon("demonhunter.png", "demonhunter.acc34a06.png");
hero.keeperofthegrove = heroIcon("keeperofthegrove.png", "keeperofthegrove.14020b0a.png");
hero.warden = heroIcon("warden.png", "warden.782c3a74.png");
hero.priestessofthemoon = heroIcon("priestessofthemoon.png", "priestessofthemoon.d1eff884.png");
hero.avatarofflame = heroIcon("avatarofflame.png", "avatarofflame.a2cd4cf4.png");
hero.bansheeranger = heroIcon("bansheeranger.png", "bansheeranger.22d1fc9e.png");
hero.beastmaster = heroIcon("beastmaster.png", "beastmaster.864eca76.png");
hero.pandarenbrewmaster = heroIcon("pandarenbrewmaster.png", "pandarenbrewmaster.a6e0fb1a.png");
hero.panda = heroIcon("pandarenbrewmaster.png", "pandarenbrewmaster.a6e0fb1a.png");
hero.pitlord = heroIcon("pitlord.png", "pitlord.5440e70a.png");
hero.seawitch = heroIcon("seawitch.png", "seawitch.a5226e9b.png");
hero.tinker = heroIcon("tinker.png", "tinker.04662773.png");
hero.alchemist = heroIcon("alchemist.png", "alchemist.f624263a.png");
hero.BoulderVale = __dirname + "/assets/maps/Wc3BoulderValeNew.png";
hero.Scrimmage = __dirname + "/assets/maps/Wc3Scrimmage.png";
hero.Hammerfall = __dirname + "/assets/maps/Hammerfall.png";
hero.Springtime = __dirname + "/assets/maps/Wc3SpringTime.png"
hero['Springtimev1_2'] = __dirname + "/assets/maps/Wc3SpringTime.png"
hero.concealedhill = __dirname + "/assets/maps/Concealed_Hill_1.2.png";
hero.ConcealedHill = __dirname + "/assets/maps/Concealed_Hill_1.2.png";
hero.echoisles = __dirname + "/assets/maps/Echo_Isles.png";
hero.EchoIsles = __dirname + "/assets/maps/Echo_Isles.png";
hero['EchoIslesv2_2'] = __dirname + "/assets/maps/Wc3EchoIsles_v2_1.png"
hero.twistedmeadows = __dirname + "/assets/maps/Twisted_Meadows.png";
hero.turtlerock = __dirname + "/assets/maps/Turtle_Rock.png";
hero.TurtleRock = __dirname + "/assets/maps/Turtle_Rock.png";
hero.AutumnLeaves = __dirname + "/assets/maps/Wc3AutumnLeaves.png";
hero.autumnleaves = __dirname + "/assets/maps/Wc3AutumnLeaves.png";
hero.AutumnLeavesv2 = __dirname + "/assets/maps/Wc3AutumnLeaves.png";
hero['AutumnLeavesv2-0'] = __dirname + "/assets/maps/Wc3AutumnLeaves.png";
hero['AutumnLeavesv2_0'] = __dirname + "/assets/maps/Wc3AutumnLeaves.png";
hero.amazonia = __dirname + "/assets/maps/Amazonia.png";
hero.Amazonia = __dirname + "/assets/maps/Amazonia.png";
hero.tidehunters = __dirname + "/assets/maps/Wc3TortoiseHaven.png"
hero.Tidehunters = __dirname + "/assets/maps/Wc3TortoiseHaven.png"
hero['Tidehuntersv1_2'] = __dirname + "/assets/maps/Wc3TortoiseHaven.png"
hero.ShallowGrave = __dirname + "/assets/maps/Wc3ShallowGrave.png"
hero.ruinsofazshara = __dirname + "/assets/maps/RuinsOfAzshara.png"
hero.RuinsOfAzshara = __dirname + "/assets/maps/RuinsOfAzshara.png"
hero.lastrefuge = __dirname + "/assets/maps/Last_Refuge.png";
hero.LastRefuge = __dirname + "/assets/maps/Last_Refuge.png";
hero.TerenasStandv2 = __dirname + "/assets/maps/Terenas_Stand_LV.png"
hero.terenasstand = __dirname + "/assets/maps/Terenas_Stand_LV.png";
hero.TerenasStandLV = __dirname + "/assets/maps/Terenas_Stand_LV.png";
hero.northernisles = __dirname + "/assets/maps/Northern_Isles.png";
hero.NorthernIsles = __dirname + "/assets/maps/Northern_Isles.png";
hero.ruinsofazshara201016 = __dirname + "/assets/maps/RuinsOfAzshara.png";
hero['RustyCreekv1_1'] = __dirname + "/assets/maps/Wc3RustyCreek.png"
hero['SecretValleyv2_0a'] = __dirname + "/assets/maps/Wc3SecretValley2.png";
hero.Overall = __dirname + "/assets/all.d725e22d.png";
hero.all = __dirname + "/assets/all.d725e22d.png";
//hero.avatarTrue32 = __dirname + "/assets/special";
hero.avatarTrue10 = __dirname + "/assets/classic/HUMAN_0.jpg";
hero.avatarTrue11 = __dirname + "/assets/classic/HUMAN_1.jpg";
hero.avatarTrue110 = __dirname + "/assets/classic/HUMAN_10.jpg";
hero.avatarTrue12 = __dirname + "/assets/classic/HUMAN_2.jpg";
hero.avatarTrue13 = __dirname + "/assets/classic/HUMAN_3.jpg";
hero.avatarTrue14 = __dirname + "/assets/classic/HUMAN_4.jpg";
hero.avatarTrue15 = __dirname + "/assets/classic/HUMAN_5.jpg";
hero.avatarTrue16 = __dirname + "/assets/classic/HUMAN_6.jpg";
hero.avatarTrue17 = __dirname + "/assets/classic/HUMAN_7.jpg";
hero.avatarTrue18 = __dirname + "/assets/classic/HUMAN_8.jpg";
hero.avatarTrue19 = __dirname + "/assets/classic/HUMAN_9.jpg";
hero.avatarFalse10 = __dirname + "/assets/avatars/HUMAN_0.jpg";
hero.avatarFalse11 = __dirname + "/assets/avatars/HUMAN_1.jpg";
hero.avatarFalse110 = __dirname + "/assets/avatars/HUMAN_10.jpg";
hero.avatarFalse12 = __dirname + "/assets/avatars/HUMAN_2.jpg";
hero.avatarFalse13 = __dirname + "/assets/avatars/HUMAN_3.jpg";
hero.avatarFalse14 = __dirname + "/assets/avatars/HUMAN_4.jpg";
hero.avatarFalse15 = __dirname + "/assets/avatars/HUMAN_5.jpg";
hero.avatarFalse16 = __dirname + "/assets/avatars/HUMAN_6.jpg";
hero.avatarFalse17 = __dirname + "/assets/avatars/HUMAN_7.jpg";
hero.avatarFalse18 = __dirname + "/assets/avatars/HUMAN_8.jpg";
hero.avatarFalse19 = __dirname + "/assets/avatars/HUMAN_9.jpg";

hero.avatarFalse160 = __dirname + "/assets/avatars/TOTAL_0.jpg";
hero.avatarTrue160 = __dirname + "/assets/avatars/TOTAL_0.jpg";

hero.avatarTrue20 = __dirname + "/assets/classic/ORC_0.jpg";
hero.avatarTrue21 = __dirname + "/assets/classic/ORC_1.jpg";
hero.avatarTrue210 = __dirname + "/assets/classic/ORC_10.jpg";
hero.avatarTrue22 = __dirname + "/assets/classic/ORC_2.jpg";
hero.avatarTrue23 = __dirname + "/assets/classic/ORC_3.jpg";
hero.avatarTrue24 = __dirname + "/assets/classic/ORC_4.jpg";
hero.avatarTrue25 = __dirname + "/assets/classic/ORC_5.jpg";
hero.avatarTrue26 = __dirname + "/assets/classic/ORC_6.jpg";
hero.avatarTrue27 = __dirname + "/assets/classic/ORC_7.jpg";
hero.avatarTrue28 = __dirname + "/assets/classic/ORC_8.jpg";
hero.avatarTrue29 = __dirname + "/assets/classic/ORC_9.jpg";
hero.avatarFalse20 = __dirname + "/assets/avatars/ORC_0.jpg";
hero.avatarFalse21 = __dirname + "/assets/avatars/ORC_1.jpg";
hero.avatarFalse210 = __dirname + "/assets/avatars/ORC_10.jpg";
hero.avatarFalse22 = __dirname + "/assets/avatars/ORC_2.jpg";
hero.avatarFalse23 = __dirname + "/assets/avatars/ORC_3.jpg";
hero.avatarFalse24 = __dirname + "/assets/avatars/ORC_4.jpg";
hero.avatarFalse25 = __dirname + "/assets/avatars/ORC_5.jpg";
hero.avatarFalse26 = __dirname + "/assets/avatars/ORC_6.jpg";
hero.avatarFalse27 = __dirname + "/assets/avatars/ORC_7.jpg";
hero.avatarFalse28 = __dirname + "/assets/avatars/ORC_8.jpg";
hero.avatarFalse29 = __dirname + "/assets/avatars/ORC_9.jpg";

hero.avatarTrue40 = __dirname + "/assets/classic/NIGHT_ELF_0.jpg";
hero.avatarTrue41 = __dirname + "/assets/classic/NIGHT_ELF_1.jpg";
hero.avatarTrue410 = __dirname + "/assets/classic/NIGHT_ELF_10.jpg";
hero.avatarTrue42 = __dirname + "/assets/classic/NIGHT_ELF_2.jpg";
hero.avatarTrue43 = __dirname + "/assets/classic/NIGHT_ELF_3.jpg";
hero.avatarTrue44 = __dirname + "/assets/classic/NIGHT_ELF_4.jpg";
hero.avatarTrue45 = __dirname + "/assets/classic/NIGHT_ELF_5.jpg";
hero.avatarTrue46 = __dirname + "/assets/classic/NIGHT_ELF_6.jpg";
hero.avatarTrue47 = __dirname + "/assets/classic/NIGHT_ELF_7.jpg";
hero.avatarTrue48 = __dirname + "/assets/classic/NIGHT_ELF_8.jpg";
hero.avatarTrue49 = __dirname + "/assets/classic/NIGHT_ELF_9.jpg";
hero.avatarFalse40 = __dirname + "/assets/avatars/NIGHT_ELF_0.jpg";
hero.avatarFalse41 = __dirname + "/assets/avatars/NIGHT_ELF_1.jpg";
hero.avatarFalse410 = __dirname + "/assets/avatars/NIGHT_ELF_10.jpg";
hero.avatarFalse42 = __dirname + "/assets/avatars/NIGHT_ELF_2.jpg";
hero.avatarFalse43 = __dirname + "/assets/avatars/NIGHT_ELF_3.jpg";
hero.avatarFalse44 = __dirname + "/assets/avatars/NIGHT_ELF_4.jpg";
hero.avatarFalse45 = __dirname + "/assets/avatars/NIGHT_ELF_5.jpg";
hero.avatarFalse46 = __dirname + "/assets/avatars/NIGHT_ELF_6.jpg";
hero.avatarFalse47 = __dirname + "/assets/avatars/NIGHT_ELF_7.jpg";
hero.avatarFalse48 = __dirname + "/assets/avatars/NIGHT_ELF_8.jpg";
hero.avatarFalse49 = __dirname + "/assets/avatars/NIGHT_ELF_9.jpg";

hero.avatarTrue00 = __dirname + "/assets/classic/RANDOM_0.jpg";
hero.avatarTrue01 = __dirname + "/assets/classic/RANDOM_1.jpg";
hero.avatarTrue010 = __dirname + "/assets/classic/RANDOM_10.jpg";
hero.avatarTrue02 = __dirname + "/assets/classic/RANDOM_2.jpg";
hero.avatarTrue03 = __dirname + "/assets/classic/RANDOM_3.jpg";
hero.avatarTrue04 = __dirname + "/assets/classic/RANDOM_4.jpg";
hero.avatarTrue05 = __dirname + "/assets/classic/RANDOM_5.jpg";
hero.avatarTrue06 = __dirname + "/assets/classic/RANDOM_6.jpg";
hero.avatarTrue07 = __dirname + "/assets/classic/RANDOM_7.jpg";
hero.avatarTrue08 = __dirname + "/assets/classic/RANDOM_8.jpg";
hero.avatarTrue09 = __dirname + "/assets/classic/RANDOM_9.jpg";
hero.avatarFalse00 = __dirname + "/assets/avatars/RANDOM_0.jpg";
hero.avatarFalse01 = __dirname + "/assets/avatars/RANDOM_1.jpg";
hero.avatarFalse010 = __dirname + "/assets/avatars/RANDOM_10.jpg";
hero.avatarFalse02 = __dirname + "/assets/avatars/RANDOM_2.jpg";
hero.avatarFalse03 = __dirname + "/assets/avatars/RANDOM_3.jpg";
hero.avatarFalse04 = __dirname + "/assets/avatars/RANDOM_4.jpg";
hero.avatarFalse05 = __dirname + "/assets/avatars/RANDOM_5.jpg";
hero.avatarFalse06 = __dirname + "/assets/avatars/RANDOM_6.jpg";
hero.avatarFalse07 = __dirname + "/assets/avatars/RANDOM_7.jpg";
hero.avatarFalse08 = __dirname + "/assets/avatars/RANDOM_8.jpg";
hero.avatarFalse09 = __dirname + "/assets/avatars/RANDOM_9.jpg";

hero.avatarTrue80 = __dirname + "/assets/classic/UNDEAD_0.jpg";
hero.avatarTrue81 = __dirname + "/assets/classic/UNDEAD_1.jpg";
hero.avatarTrue810 = __dirname + "/assets/classic/UNDEAD_10.jpg";
hero.avatarTrue82 = __dirname + "/assets/classic/UNDEAD_2.jpg";
hero.avatarTrue83 = __dirname + "/assets/classic/UNDEAD_3.jpg";
hero.avatarTrue84 = __dirname + "/assets/classic/UNDEAD_4.jpg";
hero.avatarTrue85 = __dirname + "/assets/classic/UNDEAD_5.jpg";
hero.avatarTrue86 = __dirname + "/assets/classic/UNDEAD_6.jpg";
hero.avatarTrue87 = __dirname + "/assets/classic/UNDEAD_7.jpg";
hero.avatarTrue88 = __dirname + "/assets/classic/UNDEAD_8.jpg";
hero.avatarTrue89 = __dirname + "/assets/classic/UNDEAD_9.jpg";
hero.avatarFalse80 = __dirname + "/assets/avatars/UNDEAD_0.jpg";
hero.avatarFalse81 = __dirname + "/assets/avatars/UNDEAD_1.jpg";
hero.avatarFalse810 = __dirname + "/assets/avatars/UNDEAD_10.jpg";
hero.avatarFalse82 = __dirname + "/assets/avatars/UNDEAD_2.jpg";
hero.avatarFalse83 = __dirname + "/assets/avatars/UNDEAD_3.jpg";
hero.avatarFalse84 = __dirname + "/assets/avatars/UNDEAD_4.jpg";
hero.avatarFalse85 = __dirname + "/assets/avatars/UNDEAD_5.jpg";
hero.avatarFalse86 = __dirname + "/assets/avatars/UNDEAD_6.jpg";
hero.avatarFalse87 = __dirname + "/assets/avatars/UNDEAD_7.jpg";
hero.avatarFalse88 = __dirname + "/assets/avatars/UNDEAD_8.jpg";
hero.avatarFalse89 = __dirname + "/assets/avatars/UNDEAD_9.jpg";

hero.background1 = __dirname + "/assets/backgrounds/humanbackground.png"
hero.background2 = __dirname + "/assets/backgrounds/orcBackground.png"
hero.background4 = __dirname + "/assets/backgrounds/elfbackground.png"
hero.background8 = __dirname + "/assets/backgrounds/undeadbackground.png"
hero.background0 = __dirname + "/assets/backgrounds/randomRace.png"

hero.ADEPT = __dirname + "/assets/leagueIcons/adept.png";
hero.BRONZE = __dirname + "/assets/leagueIcons/bronze.png";
hero.DIAMOND = __dirname + "/assets/leagueIcons/diamond.png";
hero.GOLD = __dirname + "/assets/leagueIcons/gold.png";
hero.GRANDMASTER = __dirname + "/assets/leagueIcons/grandmaster.png";
hero.GRASS = __dirname + "/assets/leagueIcons/grass.png";
hero.MASTER = __dirname + "/assets/leagueIcons/master.png";
hero.PLATINUM = __dirname + "/assets/leagueIcons/platinum.png";
hero.SILVER = __dirname + "/assets/leagueIcons/silver.png";

const loadImagesCanvas = async () => {
  for (const property in hero) {
    setTimeout(async () => {
      try {
        hero[property] = await loadImage(hero[property]);
      } catch (error) {
                console.log(hero[property])
        console.log(error)
      }
    }, 1000)
  }
};

loadImagesCanvas().then(() => {
  console.log(hero);
}).catch((err) => {
  console.log(err)
});

module.exports = hero;

