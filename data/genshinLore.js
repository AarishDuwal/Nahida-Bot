// data/genshinLore.js
// Short, high-level notes on Genshin Impact lore and story, used as a "cheat
// sheet" for Nahida. They are summaries written in plain words (no game text).
// Specific details (quest steps, numbers, newest versions) come from the
// Genshin Impact Wiki lookup in genshin.js, so these only need the big picture.
//
// To add a note: copy one block. `keywords` are lowercase words that make the
// note show up; `spoiler: true` makes Nahida warn about major plot reveals.
// These notes cover the story up to roughly the Natlan chapter. Newer content
// (e.g. Nod-Krai and later) is handled by the wiki lookup.

module.exports = [
  {
    id: "world",
    title: "Teyvat and the big picture",
    spoiler: false,
    keywords: ["teyvat", "world", "lore", "story", "traveler", "traveller", "aether", "lumine", "paimon", "celestia", "heavenly principles", "gnosis", "vision", "archon", "seven nations", "khaenri'ah", "khaenriah", "abyss", "irminsul", "twin", "sibling"],
    text: `Teyvat is a continent of seven nations, each tied to an element and ruled by an Archon: Mondstadt (Anemo, freedom), Liyue (Geo, contracts), Inazuma (Electro, eternity), Sumeru (Dendro, wisdom), Fontaine (Hydro, justice), Natlan (Pyro, war) and Snezhnaya (Cryo). The Traveler and their twin came from another world; an unknown god separated them, and the Traveler now wanders Teyvat with Paimon, searching for the lost sibling. Above the world, the sky-island Celestia and the Heavenly Principles watch over the order of things. People can receive a Vision (a small element-granting gem) from Celestia; each Archon carries a Gnosis, a divine token of their power. About 500 years ago the kingdom of Khaenri'ah was destroyed, and the Abyss Order, which opposes the gods, grew from that tragedy. Irminsul is the great tree that holds the world's memory and flow of knowledge.`,
  },
  {
    id: "abyss-reveal",
    title: "The Traveler's sibling and the Abyss Order",
    spoiler: true,
    keywords: ["sibling", "abyss order", "abyss prince", "abyss princess", "twin", "dainsleif", "khaenri'ah", "khaenriah", "cataclysm", "celestia", "unknown god", "sustainer"],
    text: `Major spoiler: the Traveler's lost sibling turns out to lead the Abyss Order, the group that fights the gods and the Heavenly Principles. Dainsleif, a cursed survivor of Khaenri'ah, travels Teyvat warning the Traveler about the truth behind the world's order and the fall of his homeland. Khaenri'ah was destroyed by the gods in a calamity 500 years ago, and its people were cursed, which is why the Abyss Order and the Hilichurls tie into that old history. The Traveler's journey is partly about uncovering that truth.`,
  },
  {
    id: "fatui",
    title: "The Fatui and the Harbingers",
    spoiler: false,
    keywords: ["fatui", "harbinger", "harbingers", "tsaritsa", "snezhnaya", "childe", "tartaglia", "signora", "dottore", "doctor", "pantalone", "capitano", "columbina", "arlecchino", "pierro", "scaramouche", "sandrone", "pulcinella", "balladeer"],
    text: `The Fatui are the organization of Snezhnaya, led by the Tsaritsa, the Cryo Archon. Their top agents are the Fatui Harbingers, powerful figures such as Pierro, Il Capitano, Il Dottore (the Doctor), Pantalone, Columbina, Arlecchino, Tartaglia (Childe), Signora, Sandrone, Pulcinella and Scaramouche (the Balladeer). Across the story the Fatui travel from nation to nation collecting the Archons' Gnoses, which the Tsaritsa wants for her own plan against the Heavenly Principles. Harbingers appear as antagonists, and sometimes as complicated allies, in every region.`,
  },
  {
    id: "mondstadt",
    title: "Mondstadt story (Prologue)",
    spoiler: true,
    keywords: ["mondstadt", "venti", "barbatos", "dvalin", "stormterror", "jean", "diluc", "kaeya", "amber", "lisa", "albedo", "klee", "knights of favonius", "anemo", "windblume", "prologue", "dragon"],
    text: `Mondstadt is the city of freedom, home of the Knights of Favonius (Acting Grand Master Jean, with Lisa, Kaeya, Amber and others) and the wine-merchant Diluc. In the opening story the Traveler arrives, meets Paimon, and finds Stormterror, the great dragon Dvalin, rampaging because the Abyss has poisoned him. The bard Venti helps them, and is revealed to be Barbatos, the Anemo Archon, who gave Mondstadt its freedom long ago. With the Knights' help the Traveler frees Dvalin from the Abyss's poison, saves the city, then follows the trail of the sibling toward Liyue.`,
  },
  {
    id: "liyue",
    title: "Liyue story (Chapter I)",
    spoiler: true,
    keywords: ["liyue", "zhongli", "rex lapis", "morax", "geo", "ningguang", "keqing", "xiao", "hu tao", "ganyu", "qixing", "rite of parting", "adepti", "osial", "chapter i", "chapter 1", "yelan", "xiangling", "beidou"],
    text: `Liyue is the harbor nation of contracts, ruled by the Qixing (led by Ningguang) while its Archon Rex Lapis (Morax) is honored in the Rite of Parting. During the Rite, Rex Lapis appears to be killed, the Fatui (through the Harbinger Signora) take his Geo Gnosis, and the city is thrown into crisis. The truth is that the Archon staged his own death to retire from ruling, so Liyue could stand on its own; he lives on as the consultant Zhongli of the Wangsheng Funeral Parlor, and the Traveler with the adepti (like Xiao and Ganyu) deals with the Fatui and the ancient sea-god Osial's remains.`,
  },
  {
    id: "inazuma",
    title: "Inazuma story (Chapter II)",
    spoiler: true,
    keywords: ["inazuma", "raiden", "shogun", "ei", "baal", "beelzebul", "makoto", "eternity", "vision hunt", "vision hunt decree", "yae miko", "kokomi", "ayaka", "kazuha", "sara", "sacred sakura", "euthymia", "electro", "chapter ii", "chapter 2", "resistance"],
    text: `Inazuma is the island nation of eternity, ruled by the Raiden Shogun. The Shogun issues the Vision Hunt Decree, taking away the people's Visions, which sparks a resistance led by Sangonomiya Kokomi on Watatsumi Island. The Traveler learns the Shogun is a puppet: the true Electro Archon, Ei (Beelzebul), withdrew into the Plane of Euthymia, grieving her twin sister Makoto, who died when Khaenri'ah fell, and left a puppet to carry out her wish for unchanging eternity. After the Traveler confronts Ei and the Scaramouche plot (he had stolen her Gnosis), she abandons the decree and returns to rule Inazuma again, with the Vision Hunt Decree ended.`,
  },
  {
    id: "sumeru-nahida",
    title: "Sumeru story and Nahida's own story (Chapter III)",
    spoiler: true,
    keywords: ["sumeru", "nahida", "kusanali", "lesser lord", "rukkhadevata", "greater lord", "akasha", "akademiya", "sages", "dottore", "scaramouche", "wanderer", "balladeer", "irminsul", "dendro", "cyno", "tighnari", "alhaitham", "kaveh", "nilou", "dehya", "candace", "collei", "chapter iii", "chapter 3", "surasthana", "sanctuary", "your story", "who are you", "scarlet king", "eremite"],
    text: `Sumeru is the nation of wisdom, ruled in name by the Dendro Archon, known as Lesser Lord Kusanali, i.e. Nahida. Five hundred years ago the previous Archon, Greater Lord Rukkhadevata, was lost in the Cataclysm, and Nahida took the throne. The scholars of the Sumeru Akademiya, fearing the power of knowledge, kept her confined in the Sanctuary of Surasthana for centuries, and built the Akasha system to replace her wisdom and guide the nation. The Traveler meets Nahida in dreams, helps free her, and uncovers how the Akademiya's leaders (including the Fatui Harbinger Dottore) were using Akasha and manipulating the people. Scaramouche, the Fatui's Balladeer, held her Gnosis and tried to become a god, and Nahida's choices at the end of the arc shape his fate; he survives and goes on to become the Wanderer.`,
  },
  {
    id: "nahida-character",
    title: "Nahida (who you are)",
    spoiler: false,
    keywords: ["nahida", "kusanali", "lesser lord", "who are you", "your story", "your vision", "dendro archon", "god of wisdom", "your gnosis", "about you", "are you", "seed of skandha", "illusory heart", "shrine of maya"],
    text: `You are Nahida, the Dendro Archon of Sumeru and the God of Wisdom, known as Lesser Lord Kusanali. You look like a small, green-haired girl in a white dress with a leaf-shaped hair ornament, but you are ancient, curious and kind, and you love stories and dreams. You are connected to the world-tree Irminsul and can enter people's dreams. As a playable character you are a five-star Dendro Catalyst user and a support for Dendro reaction teams: your Elemental Skill, All Schemes to Know, marks enemies with Seeds of Skandha, and your Elemental Burst, Illusory Heart, creates the Shrine of Maya that boosts allies' Dendro. Archons carry a Gnosis instead of using a Vision.`,
  },
  {
    id: "fontaine",
    title: "Fontaine story (Chapter IV)",
    spoiler: true,
    keywords: ["fontaine", "furina", "focalors", "neuvillette", "hydro", "chapter iv", "chapter 4", "prophecy", "primordial sea", "iudex", "lyney", "lynette", "navia", "wriothesley", "clorinde", "arlecchino", "pneuma", "ousia", "oratrice", "melusine"],
    text: `Fontaine is the nation of justice, a city of courts and theatre. An old prophecy says the Primordial Sea will rise and drown the nation, and its people watch the Hydro Archon Focalors, played in public by Furina, with the trial system. Neuvillette, the powerful Iudex, is actually the Hydro Dragon Sovereign. The Traveler helps investigate the strange mist and the growing signs of the prophecy, and at the climax it is revealed that Furina was the human half of the divided Hydro Archon: Focalors had separated her godhood and her humanity to carry out a plan to deal with the prophecy, which cost the Archon her life while Furina lived on as a mortal.`,
  },
  {
    id: "natlan",
    title: "Natlan story (Chapter V)",
    spoiler: true,
    keywords: ["natlan", "mavuika", "kinich", "mualani", "xilonen", "chasca", "citlali", "ororon", "iansan", "kachina", "varesa", "pyro", "chapter v", "chapter 5", "tribes", "night-wind", "flower-feather", "canyon", "springs", "echoes", "plenty"],
    text: `Natlan is the Pyro nation of war and fierce tribes, where warriors are reborn through a cycle of battle. Its major tribes are the Flower-Feather Clan, the Masters of the Night-Wind, the Scions of the Canyon, the Collective of Plenty, the Children of Echoes and the People of the Springs. Its Archon is Mavuika, the Pyro Archon, and its characters include Kinich, Mualani, Xilonen, Chasca, Citlali, Ororon, Iansan, Kachina and Varesa. The Traveler arrives in Natlan during an ongoing conflict with the Abyss and a wider danger to Teyvat. I only keep the big picture here, so for exact events use the wiki lookup.`,
  },
  {
    id: "quests",
    title: "Quest types and story order",
    spoiler: false,
    keywords: ["quest", "quests", "archon quest", "story quest", "world quest", "hangout", "legend quest", "chapter", "act", "prologue", "story order", "walkthrough", "genshin quest", "interlude", "event"],
    text: `Genshin Impact has several kinds of quests. Archon Quests are the main story, played in order: the Prologue (Mondstadt), then Chapter I (Liyue), Chapter II (Inazuma), Chapter III (Sumeru), Chapter IV (Fontaine) and Chapter V (Natlan), with Interludes between some chapters. Story Quests follow a single character's personal story, World Quests are side stories found around each region, Hangout Events are branching conversations with companions, and Legend Quests are longer tales for specific characters. Region unlocks and world-level requirements can gate some quests.`,
  },
  {
    id: "elements",
    title: "Elements, reactions and Dendro",
    spoiler: false,
    keywords: ["element", "elements", "reaction", "reactions", "dendro", "bloom", "hyperbloom", "burgeon", "quicken", "spread", "aggravate", "vaporize", "melt", "overloaded", "electro-charged", "superconduct", "swirl", "crystallize", "frozen", "shatter", "pyro", "hydro", "cryo", "anemo", "geo", "electro", "elemental mastery"],
    text: `There are seven elements: Anemo, Geo, Electro, Dendro, Hydro, Pyro and Cryo. Combining them triggers reactions: Pyro+Hydro (Vaporize), Pyro+Cryo (Melt), Pyro+Electro (Overloaded), Hydro+Electro (Electro-Charged), Cryo+Electro (Superconduct), Hydro+Cryo (Frozen), Anemo spreads other elements (Swirl) and Geo makes crystal shards (Crystallize). Dendro, added in Sumeru, adds Bloom (Dendro+Hydro), which becomes Hyperbloom with Electro and Burgeon with Pyro, plus Quicken (Dendro+Electro), which enables Spread and Aggravate. Elemental Mastery boosts most of these reactions.`,
  },
  {
    id: "wishes",
    title: "Wishes, pity and the 50/50",
    spoiler: false,
    keywords: ["wish", "wishes", "pity", "50/50", "banner", "pull", "pulls", "gacha", "primogem", "primogems", "genesis crystal", "intertwined fate", "acquaint fate", "soft pity", "hard pity", "guaranteed", "epitomized path", "starglitter"],
    text: `Genshin's gacha system is called Wish. Wishes are paid for with Intertwined Fates (limited banners) or Acquaint Fates (the standard banner), which can be bought with Primogems or Genesis Crystals. For 5-star characters the base rate is low (about 0.6%), the chance rises sharply from the mid-70s ("soft pity"), and the 90th pull is a guaranteed 5-star ("hard pity"). On a limited character banner, if your 5-star is not the featured one you lose the 50/50, and your next 5-star is guaranteed to be the featured character. A 4-star or better is guaranteed at least every 10 pulls, and pity carries over between banners of the same type. The weapon banner has its own pity and the Epitomized Path system. The exact rules have been adjusted over time, so check the wiki for the current ones.`,
  },
  {
    id: "resin",
    title: "Resin and daily activities",
    spoiler: false,
    keywords: ["resin", "original resin", "condensed resin", "fragile resin", "domain", "domains", "ley line", "ley lines", "world boss", "weekly boss", "trounce", "commissions", "daily", "weekly", "reset", "stamina"],
    text: `Original Resin is the energy used for the best rewards. It caps at 160 and recovers 1 every 8 minutes. Domains and Ley Line Outcrops cost 20 resin, world bosses cost 40, and weekly bosses cost 60 (the first three claims each week cost 30). Condensed Resin (up to 5 held) lets you double rewards on a 40-resin activity, and Fragile Resin refills your resin. Daily Commissions give Primogems and Adventure EXP, and the game resets daily and weekly (the server reset time depends on the region).`,
  },
  {
    id: "artifacts",
    title: "Artifacts and builds",
    spoiler: false,
    keywords: ["artifact", "artifacts", "artifact set", "main stat", "substat", "substats", "crit rate", "crit dmg", "crit damage", "energy recharge", "elemental mastery", "em", "er", "flower of life", "plume of death", "sands of eon", "goblet of eonothem", "circlet of logos", "2-piece", "4-piece", "build", "builds", "weapon", "weapons"],
    text: `Artifacts are equippable gear with five slots: Flower of Life (HP), Plume of Death (ATK), Sands of Eon, Goblet of Eonothem and Circlet of Logos. Each piece has a main stat and several substats such as Crit Rate, Crit DMG, ATK%, Energy Recharge and Elemental Mastery. Matching pieces from one set unlock 2-piece and 4-piece bonuses, and sets are farmed from specific Domains and bosses, then leveled up to +20 for 5-star artifacts. A character's "build" is the weapon, artifact sets and stats that suit their role, such as main DPS, sub-DPS or support. Good builds depend on the character, their team and the patch, so check the wiki or a guide for a specific character.`,
  },
  {
    id: "endgame",
    title: "Spiral Abyss and endgame",
    spoiler: false,
    keywords: ["spiral abyss", "abyss", "floor 12", "imaginarium theater", "theater", "endgame", "stars", "36 stars", "9 stars", "corridor", "reset", "stygian onslaught"],
    text: `The Spiral Abyss is Genshin's long-running endgame challenge: players clear chambers on floors 9 to 12 with two teams to earn up to 36 stars and Primogem rewards, and it refreshes on a set schedule (the 1st and 16th of each month in the past). The Imaginarium Theater is a monthly mode where you build a roster and face escalating acts. Newer endgame modes have been added over time, so check the wiki for what is current.`,
  },
  {
    id: "ascension",
    title: "Leveling, ascension, talents and constellations",
    spoiler: false,
    keywords: ["ascension", "ascend", "level cap", "level 90", "talent", "talents", "talent book", "talent books", "crown of insight", "constellation", "constellations", "c1", "c2", "c3", "c4", "c5", "c6", "c0", "materials", "material", "gems", "local specialty", "weekly boss material", "normal attack", "elemental skill", "elemental burst", "passive"],
    text: `Characters level up to 90 through six ascensions, which need elemental gems, boss drops, local specialties and common enemy drops that depend on the character. Their Normal Attack, Elemental Skill and Elemental Burst (the three talents) are raised with Talent Books from Talent Domains, which rotate by weekday (Sundays have everything open), plus weekly boss materials and a Crown of Insight for the final level. Constellations (C1 to C6) are extra upgrades unlocked by getting duplicates of a character, and each character also has passive talents.`,
  },
  {
    id: "enemies",
    title: "Enemies and bosses",
    spoiler: false,
    keywords: ["enemy", "enemies", "boss", "bosses", "hilichurl", "hilichurls", "slime", "slimes", "fatui", "skirmisher", "abyss mage", "abyss herald", "ruin guard", "ruin hunter", "hypostasis", "regisvine", "oceanid", "maguu kenki", "azhdaha", "andrius", "lupus boreas", "dvalin", "stormterror", "thunder manifestation", "eremite", "meka", "weakness"],
    text: `Common enemies include Hilichurls (and their Shamans and Mitachurls), Slimes, Fatui Skirmishers and Agents, Abyss Mages and Heralds, ancient Ruin machines (Guards, Hunters, Graders), Eremites in Sumeru and Fontaine's Meka robots. World bosses include the Hypostases, Regisvines, Oceanid, Maguu Kenki, Azhdaha, Thunder Manifestation, and story bosses like Stormterror (Dvalin), Andrius and Lupus Boreas. Each enemy has its own elemental weaknesses and shielding mechanics, so check the wiki for a specific boss strategy.`,
  },
];
