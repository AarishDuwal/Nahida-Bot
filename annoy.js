// annoy.js
// Playfully teases people who spam Nahida or ask the same thing over and over.
// All the tuning numbers live in config.js under `rageBait`.
// Edit the lines below to change what Nahida says. Use {name} for the user's
// name and {count} for how many messages they sent in the time window.

const config = require("./config");

// Lines for SPAM (too many messages in a short time). Each inner array is one
// "level" - the longer they keep going, the more smug Nahida gets.
const SPAM_LINES = [
  // level 0: just crossed the line
  [
    "{count} messages in a minute? Bold. I admire the commitment and fear the enthusiasm \u{1F60C}",
    "Oh, you're still here. Great. Wonderful. Love that for me.",
    "Take a breath, {name}. In... out... no, not into the keyboard.",
    "Sorry, who is typing so fast? I'm getting dizzy reading all this \u{1F300}",
    "Noted. All {count} of them. Filed under \"unnecessary\" \u{1F5C2}\u{FE0F}",
  ],
  // level 1
  [
    "I read every single message. I just didn't feel like answering any of them \u{1F607}",
    "Sorry, I'm currently experiencing high demand. The demand is just you.",
    "Have you tried asking nicely? No? Just spamming? Bold strategy.",
    "Plot twist: spamming doesn't make me reply faster. It makes me reply *worse*.",
    "I'd say \"one at a time please\", but I get the feeling that wouldn't work either.",
  ],
  // level 2
  [
    "Great question. Anyway, did you know octopuses have three hearts? \u{1F419}",
    "Loading your answer... 12%... 12%... 12%... still 12% \u{23F3}",
    "Your message has been received, reviewed, and respectfully declined \u{2705}",
    "Beep boop, this number does not accept calls from spammers. Please hang up and try again \u{1F4DE}",
    "I'm pretending I didn't see that. You can't prove anything \u{1F440}",
  ],
  // level 3 and above
  [
    "Ah, you're back. I was having such a peaceful time too \u{1F375}",
    "Skill issue. Specifically: patience. Respawn in 60 seconds.",
    "Fun fact: every extra message adds a second to my cooldown. (Not true. But you believed it for a moment \u{1F60C})",
    "I've decided your messages are now background noise. Very soothing, thank you \u{1F3B6}",
    "Ok.",
    "Mhm. Sure. Cool. Totally. \u{2728}",
  ],
];

// Lines for REPEATING the same message again and again.
const REPEAT_LINES = [
  [
    "You already asked me that, {name}. Same words, same order. Not impressed, only mildly concerned.",
    "Ah, a rerun! My favorite. Still not answering it though \u{1F4FA}",
    "Same question again? My answer hasn't gotten any different \u{1F33F}",
  ],
  [
    "Do you think I forgot? I have an ancient memory, {name}. I remember this being the third time.",
    "I'm starting a collection of your repeated messages. I'm up to {count}. I'll frame them \u{1F5BC}\u{FE0F}",
    "Copy. Paste. Send. Repeat. Truly the pinnacle of creativity.",
  ],
  [
    "At this point you're not asking, you're performing. 10/10 for dedication, 0/10 for variety \u{1F3AD}",
    "I'll answer it when the sun rises in the west. Check back around then \u{1F305}",
    "Say it one more time. Maybe the universe will blink first \u{1F60C}",
    "Asking again won't give you a different answer. This isn't a gacha pull \u{1F3B0}",
  ],
];

// Emoji Nahida may react to the message with (needs the Add Reactions permission).
const REACTIONS = ["\u{1F971}", "\u{1F644}", "\u{1F440}", "\u{23F3}", "\u{1F60C}", "\u{1FAE0}"];

// When they react to being teased with "why?" / "what did i do?", answer the
// actual question instead of throwing a random line at them.
const WHY_REGEX =
  /^\s*(but |bro |bruh |wait |ok but |ok |nahi )*(why|why tho|why not|y|how come|what did i do|what do you mean|what do u mean|wdym|what|wat|huh|how)\b[^a-z]*$/i;

const SPAM_WHY_LINES = [
  "Because you've sent {count} messages in a minute, {name}. That's why. \u{1F60C}",
  "Because you're annoying me. {count} messages. I counted. \u{1F4D3}",
  "You know why. Scroll up. Actually, don't, that would be more messages.",
  "Because someone has to teach you that spamming doesn't make me answer faster \u{1F375}",
  "Why? {count} messages in a minute, that's why. I'm a god, not a call center \u{1F4DE}",
];

const REPEAT_WHY_LINES = [
  "Because you've sent the exact same message {rep} times in a row. I'm not a parrot, and neither should you be \u{1F99C}",
  "Because I already answered that, {name}. Repeating it won't change anything \u{1F60C}",
  "Because that's {rep} times now. Even gods have limits.",
];

// Search terms for an optional reaction GIF after the tease.
const GIF_QUERIES = [
  "anime annoyed reaction",
  "eye roll reaction",
  "unimpressed anime",
  "sassy side eye reaction",
];

const state = new Map(); // userId -> { times: number[], lastText, repeats, lastAt }

function norm(str) {
  return str.toLowerCase().replace(/[^a-z0-9\s]/g, "").replace(/\s+/g, " ").trim();
}

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/**
 * Call once per message that Nahida is about to answer.
 * Returns null if the user is behaving normally. Otherwise returns
 *   { ignore: true }                       -> stay silent this time
 *   { line, gifQuery }                     -> send `line` (and maybe a GIF)
 */
function checkAnnoyance(userId, text, isOwner, displayName) {
  const cfg = config.rageBait;
  if (!cfg || !cfg.enabled) return null;
  if (isOwner && cfg.exemptOwner) return null;

  const now = Date.now();
  const s = state.get(userId) || { times: [], lastText: "", repeats: 0, lastAt: 0 };

  s.times = s.times.filter((t) => now - t < cfg.windowMs);
  s.times.push(now);

  const n = norm(text);
  if (n && n === s.lastText && now - s.lastAt < cfg.windowMs) s.repeats += 1;
  else s.repeats = 1;
  s.lastText = n;
  s.lastAt = now;
  state.set(userId, s);

  let pool = null;
  let level = 0;
  if (s.repeats >= cfg.maxRepeats) {
    level = s.repeats - cfg.maxRepeats;
    pool = REPEAT_LINES[Math.min(level, REPEAT_LINES.length - 1)];
  } else if (s.times.length > cfg.maxMessages) {
    level = s.times.length - cfg.maxMessages - 1;
    pool = SPAM_LINES[Math.min(level, SPAM_LINES.length - 1)];
  }
  let kind = s.repeats >= cfg.maxRepeats ? "repeat" : "spam";

  // Just got teased and now asking "why?" / "what did I do?" — even if they're
  // not over the limit any more, answer the question in context.
  if (!pool && WHY_REGEX.test(text || "") && now - (s.lastTeaseAt || 0) < 45000) {
    pool = (s.lastKind === "repeat" ? REPEAT_LINES : SPAM_LINES)[0];
    kind = s.lastKind || "spam";
    level = 0;
  }
  if (!pool) return null;

  // Deep into the spam, sometimes just ignore them (funnier + less bot spam).
  if (level >= 3 && Math.random() < 0.5) return { ignore: true };

  // How many times in a row they repeated it (remembered if this is a "why?" follow-up)
  const repCount = s.repeats >= cfg.maxRepeats ? s.repeats : s.lastRepeats || s.repeats;

  const fill = (t) =>
    t
      .replace(/\{name\}/g, displayName || "friend")
      .replace(/\{count\}/g, String(s.times.length))
      .replace(/\{rep\}/g, String(repCount));

  // If they're asking "why?", answer that directly (instant, no AI needed).
  const contextual = WHY_REGEX.test(text || "");
  const line = fill(
    contextual ? pick(kind === "repeat" ? REPEAT_WHY_LINES : SPAM_WHY_LINES) : pick(pool)
  );

  s.lastTeaseAt = now;
  s.lastKind = kind;
  if (kind === "repeat") s.lastRepeats = repCount;

  // Description of what's going on, for the AI to tease them about accurately.
  const situation =
    kind === "repeat"
      ? `This user (${displayName || "someone"}) has now sent you the exact same message ${repCount} times in a row.`
      : `This user (${displayName || "someone"}) has sent you ${s.times.length} messages in the last minute (they're flooding / spamming you).`;

  return {
    line,
    contextual,
    level,
    kind,
    situation,
    gifQuery: Math.random() < cfg.gifChance ? pick(GIF_QUERIES) : null,
    // From level 1 on, sometimes drop an eye-roll style emoji on their message
    react: level >= 1 && Math.random() < cfg.reactChance ? pick(REACTIONS) : null,
    // From level 1 on, show "typing..." for a few seconds first, so they think
    // a real answer is coming, then hit them with the tease.
    delayMs: cfg.typingDelay && level >= 1 ? 2000 + Math.floor(Math.random() * 3000) : 0,
  };
}

// Forget users who've been quiet for a while so the map doesn't grow forever.
setInterval(() => {
  const cutoff = Date.now() - config.rageBait.windowMs * 5;
  for (const [id, s] of state) if (s.lastAt < cutoff) state.delete(id);
}, 10 * 60 * 1000).unref();

module.exports = { checkAnnoyance };
