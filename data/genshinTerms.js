// data/genshinTerms.js
// Words that tell Nahida a message is about Genshin Impact, so she looks things up.
// The wiki search itself can find anything; this list only decides WHEN to look.
// Add new characters, weapons, bosses etc. to the right list when new versions come out.

// Clearly Genshin: safe to trigger on their own.
const strong = [
  "genshin", "genshin impact", "teyvat", "hoyoverse", "hoyolab", "mihoyo",
  "paimon", "archon", "archons", "gnosis", "gnoses", "fatui",
  "harbinger", "harbingers", "abyss order", "abyss mage", "abyss herald", "khaenri'?ah",
  "celestia", "irminsul", "heavenly principles", "hilichurl", "hilichurls", "mitachurl",
  "samachurl", "ruin guard", "ruin hunter", "ruin grader", "mondstadt", "liyue",
  "inazuma", "sumeru", "fontaine", "natlan", "snezhnaya", "nod-?krai",
  "dragonspine", "enkanomiya", "the chasm", "golden apple archipelago", "sea of bygone eras", "narzissenkreuz",
  "watatsumi", "seirai", "yashiori", "dendro", "anemo", "hydro",
  "pyro", "cryo", "primogem", "primogems", "genesis crystal", "intertwined fate",
  "acquaint fate", "spiral abyss", "imaginarium theater", "stygian onslaught", "serenitea pot", "realm currency",
  "wish pity", "standard wish", "wanderlust invocation", "elemental burst", "elemental skill", "elemental mastery",
  "geoculus", "anemoculus", "electroculus", "dendroculus", "hydroculus", "pyroculus",
  "statue of the seven", "adventure rank", "hangout event", "archon quest", "story quest", "world quest",
  "legend quest", "your story", "your gnosis", "playable characters", "hyperbloom", "burgeon",
  "nahida", "kusanali", "rukkhadevata", "akasha", "akademiya", "scaramouche",
  "dottore", "zhongli", "rex lapis", "morax", "barbatos", "raiden shogun",
  "beelzebul", "furina", "focalors", "neuvillette", "arlecchino", "lyney",
  "lynette", "wriothesley", "clorinde", "chevreuse", "chiori", "sigewinne",
  "freminet", "mavuika", "kinich", "mualani", "xilonen", "citlali",
  "chasca", "ororon", "iansan", "varesa", "diluc", "kaeya",
  "fischl", "keqing", "hu tao", "ganyu", "qiqi", "xiangling",
  "xingqiu", "chongyun", "ningguang", "beidou", "yanfei", "xinyan",
  "yelan", "yun jin", "shenhe", "xianyun", "yaoyao", "baizhu",
  "kazuha", "kaedehara", "kamisato", "yoimiya", "gorou", "yae miko",
  "kuki shinobu", "heizou", "tighnari", "alhaitham", "cyno", "nilou",
  "kaveh", "dehya", "faruzan", "collei", "sethos", "tartaglia",
  "dainsleif", "tsaritsa", "pantalone", "sandrone", "skirk", "skyward blade",
  "skyward harp", "skyward atlas", "skyward pride", "skyward spine", "wolf'?s gravestone", "aquila favonia",
  "primordial jade", "staff of homa", "mistsplitter", "engulfing lightning", "amos'? bow", "calamity queller",
  "thundering pulse", "polar star", "elegy for the end", "vortex vanquisher", "lost prayer to the sacred winds", "memory of dust",
  "kagura'?s verity", "haran geppaku futsu", "redhorn stonethresher", "key of khaj-nisut", "tulaytullah'?s remembrance", "light of foliar incision",
  "uraku misugiri", "splendor of tranquil waters", "crimson moon'?s semblance", "favonius", "emblem of severed fate", "crimson witch of flames",
  "viridescent venerer", "noblesse oblige", "gladiator'?s finale", "wanderer'?s troupe", "shimenawa'?s reminiscence", "gilded dreams",
  "deepwood memories", "flower of paradise lost", "marechaussee hunter", "golden troupe", "obsidian codex", "echoes of an offering",
  "vourukasha'?s glow", "nymph'?s dream", "husk of opulent dreams", "heart of depth", "blizzard strayer", "thundering fury",
  "thundersoother", "lavawalker", "bloodstained chivalry", "retracing bolide", "tenacity of the millelith", "pale flame",
  "maiden beloved", "archaic petra", "vermillion hereafter", "ocean-hued clam", "desert pavilion chronicle", "fragment of harmonic whimsy",
  "unfinished reverie", "nighttime whispers", "scroll of the hero of cinder city", "silken moon'?s serenade", "stormterror", "dvalin",
  "andrius", "lupus boreas", "azhdaha", "signora boss", "raiden boss", "magatsu mitake narukami",
  "thunder manifestation", "oceanid", "hydro hypostasis", "pyro regisvine", "cryo regisvine", "electro hypostasis",
  "geo hypostasis", "anemo hypostasis", "perpetual mechanical array", "maguu kenki", "gluttonous yumkasaurus", "jadeplume terrorshroom",
  "setekh wenut", "algorithm of semi-intransient matrix", "all-devouring narwhal", "aeonblight drake", "icewind suite", "coral defenders",
  "ruin serpent", "emperor of fire and iron",
];

// Common English words or names. Only count these as Genshin when the message
// ALSO has another Genshin hint (see HINTS) or the chat is already about Genshin.
const ambiguous = [
  "jean", "mona", "diona", "mika", "aloy", "eula",
  "amber", "barbara", "bennett", "noelle", "charlotte", "emilie",
  "lisa", "sucrose", "rosaria", "traveler", "traveller", "geo",
  "electro", "ei", "kirara", "sigewinne", "shinobu", "yoimiya",
  "resin", "original resin", "condensed resin", "fragile resin", "teapot", "pity",
  "50/50", "banner", "character banner", "weapon banner", "constellation", "constellations",
  "c6", "c0", "ascension materials", "talent materials", "talent level", "talent books",
  "artifact set", "artifact sets", "artifacts", "domain", "domains", "ley line",
  "ley lines", "world boss", "weekly boss", "trounce", "energy recharge", "crit rate",
  "crit dmg", "oculi", "world level", "commissions", "bounties", "swirl",
  "crystallize", "overloaded", "electro-charged", "superconduct", "quicken", "aggravate",
  "bloom reaction", "wanderer", "venti", "baal", "navia", "kachina",
  "klee", "albedo", "xiao", "gaming", "ayaka", "sayu",
  "kokomi", "itto", "thoma", "candace", "layla", "dori",
  "childe", "signora", "capitano", "columbina", "pulcinella", "pierro",
  "lumine", "aether", "mizuki", "razor", "verdict", "the catch",
  "sacrificial", "apep", "narwhal", "tubby",
];

// Words that hint "this is about a game character/build" when combined with an ambiguous name.
const hints = [
  "build", "builds", "weapon", "weapons", "artifact", "artifacts", "talent", "talents", "constellation", "burst", "skill",
  "banner", "wish", "pull", "pulls", "dps", "support", "rotation", "team comp", "character", "characters", "vision",
  "lore", "quest", "story", "ascension", "level up", "5-star", "4-star", "five-star", "four-star", "main dps", "sub dps",
];

module.exports = { strong, ambiguous, hints };
