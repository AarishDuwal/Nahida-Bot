module.exports = {
  botName: "Nahida",
  wakeWord: "nahi", // the word people say in chat to get the bot's attention
  statusText: "God of Wisdom",
  ownerName: process.env.OWNER_NAME || "Arvel",
  // The REAL owner's Discord user ID. Used to verify creator claims —
  // only messages actually sent by this Discord account are trusted as
  // coming from the owner; anyone else typing "I'm your creator" is not.
  ownerDiscordId: process.env.OWNER_DISCORD_ID || "",
  // If true, always try Toram Online lookups (Coryn Club + wiki) on every
  // AI fallback message, since this bot lives in a Toram-focused server —
  // no need to require the word "toram" to be typed every time.
  assumeToramContext: true,
  // How "close" a message needs to be to a known question to trigger (0-1, higher = stricter)
  matchThreshold: 0.6,
  // Cooldown (ms) so the bot doesn't spam-reply to rapid messages from same user
  userCooldownMs: 1500,

  // Playful teasing for people who spam the bot or repeat the same question
  // (see annoy.js). Set enabled to false to turn it off completely.
  rageBait: {
    enabled: true,
    windowMs: 60000,   // how far back to look (60s)
    maxMessages: 5,    // more than this many messages inside the window = teased
    maxRepeats: 3,     // same message this many times in a row = teased
    exemptOwner: true, // true = never tease the owner (set false only to test it on yourself)
    gifChance: 0.3,    // 30% chance of a follow-up reaction GIF
    reactChance: 0.4,  // 40% chance of an emoji reaction on their message (needs Add Reactions permission)
    typingDelay: true, // show "typing..." for a few seconds before teasing (from level 1)
    aiChance: 0.7,     // chance the tease is written by the AI so it matches what they said
    aiMaxLevel: 2,     // only use the AI for the first few levels (saves your free AI quota)
  },

  // Genshin Impact knowledge (see genshin.js)
  genshin: {
    enabled: true,
    wiki: true,         // also look things up on the Genshin Impact Wiki (needs internet access)
    wikiPages: 3,       // wiki pages read per question
    wikiChars: 2400,    // max characters used from each page
    timeoutMs: 6000,    // give up on a single wiki request after this long
    totalTimeoutMs: 9000, // give up on the whole lookup after this long
    cacheMinutes: 360,  // remember wiki pages for 6 hours
    stickyMinutes: 10,  // follow-up questions stay on the Genshin topic this long
  },

  // Memory (see memory.js)
  memory: {
    enabled: true,
    maxMessages: 40, // messages remembered per person per channel (20 back-and-forths)
    maxNotes: 30,    // things a person can ask Nahida to remember about them
    keepDays: 30,    // forget conversations that are untouched for this long
  },

  // Fun extras (see banter.js)
  fun: {
    banter: true,     // argue back playfully when someone disagrees with / jabs at Nahida
    clapback: true,   // get angry and insult back (silly, non-vulgar) when someone insults Nahida
    clapbackGifChance: 0.4, // chance of an angry GIF after a clapback (needs KLIPY_API_KEY)
    jokeChance: 0.3,  // chance that a normal AI reply also includes a quick joke or pun
    typoTeaseChance: 0.5, // chance Nahida teases an obvious spelling mistake in a message
    // Jump into arguments between OTHER users with a joke (popcorn, scoreboard...)
    interject: {
      enabled: true,
      windowMs: 90000,        // look at the last 90 seconds of a channel
      minMessages: 6,         // at least this many messages in that window
      minArgueHits: 2,        // at least this many of them must sound like arguing
      cooldownMs: 900000,     // max one interruption per channel every 15 minutes
      chance: 0.8,            // 80% chance when everything above is true
    },
  },
};