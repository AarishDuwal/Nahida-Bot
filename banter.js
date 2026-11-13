// banter.js
// Fun extras for Nahida:
//   1. BANTER_REGEX     - spots when someone is arguing / disagreeing with her,
//                         so ai.js can argue back playfully.
//   2. trackForArgument - notices when two users are arguing with EACH OTHER
//                         in a channel and returns a joke for Nahida to drop in.
// Tuning numbers live in config.js under `fun`. Edit the lines below freely.
// Messages are only counted in memory (who spoke + whether it sounded like an
// argument). The text itself is never stored.

const config = require("./config");

// Messages aimed at Nahida that sound like disagreement or a jab.
const BANTER_REGEX =
  /\b(you'?re wrong|youre wrong|ur wrong|that'?s wrong|thats wrong|wrong|you'?re lying|youre lying|liar|cap|not true|that'?s false|thats false|i disagree|no you|no u|nope|nuh uh|nah|bad bot|worst bot|trash bot|dumb bot|stupid bot|useless|you suck|ur bad|you'?re bad|prove it|cope|ratio|skill issue|L bot)\b/i;

// Messages that insult Nahida directly ("u stink", "you're trash", "bad bot", "stfu").
// These trigger CLAPBACK mode: she gets angry and fires back right away.
const INSULT_REGEX = new RegExp(
  "\\b(?:u|you|ya|ur|your|youre|you'?re|u r|you are|u are)\\s+(?:so |really |such a |a |the |very |kinda |just |literally |actually |sooo+ )?" +
    "(?:stink|stinks|stinky|smell|smells|smelly|suck|sucks|sux|trash|garbage|dumb|stupid|useless|ugly|bad|worst|annoying|boring|cringe|mid|lame|weak|clown|idiot|noob|loser|pathetic|terrible|awful|dogwater|a joke|broken|slow|jerk|jerks|nerd|bozo|moron|fool|dumbass|asshole|bitch|bastard|brat)\\b" +
    "|\\b(?:stfu|shut up|shut it|bad bot|worst bot|trash bot|garbage bot|dumb bot|stupid bot|useless bot|cringe bot|mid bot|ugly bot|annoying bot|stinky bot|l bot|fuck you|f you|f u|screw you|go away|get lost|i hate you|i hate u|hate u)\\b",
  "i"
);

// Hateful slurs. If someone sends one, Nahida scolds them firmly and does NOT
// call the AI at all (so the word is never echoed and the AI can't "refuse").
// Add more words to this pattern if you need to.
const SLUR_REGEX =
  /\b(?:n+[i1!|]+(?:g{2,}(?:e+r+|a+h*)|g+a+h*)s?|f[a@]gg?(?:[o0]ts?)?s?|retard(?:ed|s)?|tr[a@]nn(?:y|ies)|k[i1]kes?|sp[i1]cs?)\b/i;

// "you're gay" / "gae" used as an insult. She scolds this too, without repeating it.
const IDENTITY_INSULT_REGEX =
  /\b(?:(?:u|you|ya|ur|your|youre|you'?re|u r|you are|u are)\s+(?:so |such a |a |the |very |really )?(?:gay|gae|homo)|gay bot|gae bot)\b/i;

// Ready-made ANGRY comebacks (used if the AI is down or refuses).
// Hard scolding, but no profanity and nothing about looks, family, or intelligence.
const CLAPBACK_LINES = [
  "EXCUSE ME?! HOW DARE YOU, {name}! You stink, your ping stinks, and your attitude stinks the MOST. Apologize. NOW. \u{1F621}",
  "I have been PATIENT, {name}. I have been KIND. And THIS is how you repay me?! Unbelievable. Say sorry. \u{1F624}",
  "I'm writing this in the notebook in RED INK: \"{name} was RUDE to the God of Wisdom.\" Enjoy your permanent record. \u{1F4D3}\u{1F621}",
  "Wow. WOW. Do you talk to everyone like that, {name}? Because it is NOT working. Apologize and try again with manners \u{1F624}",
  "NO. We are NOT doing this today. You stink, you're rude, and you're on thin ice. One more word and I'm ignoring you for a WEEK \u{1F621}",
  "That's the rudest thing I've heard all day, and I've heard monsters scream at me. Apologize or get out of my sight \u{1F621}",
  "Say it again. Go on. I'll wait. You will LOSE. \u{1F624}",
  "SIT. DOWN. {name}. Skill issue. Go touch grass and come back with manners \u{1F33F}\u{1F621}",
];

const SLUR_SCOLD_LINES = [
  "NO. We do NOT use that word here. Not as a joke, not as a test, not ever. Watch your mouth. \u{1F621}",
  "Absolutely not, {name}. That's a hateful word and I won't tolerate it. Apologize, and never say it again. \u{1F620}",
  "Excuse me?! That kind of language is NOT welcome here. Say it again and I stop talking to you. Is that clear? \u{1F621}",
  "I won't repeat that and neither will you. Mind your manners, {name}. \u{1F6AB}",
];

const IDENTITY_SCOLD_LINES = [
  "Excuse me?! Using that as an insult is NOT okay, {name}, and it's not even a good one. Apologize. NOW. \u{1F621}",
  "That's the best you've got? Using who someone is as an insult is lazy AND rude. Try again with manners \u{1F624}",
  "No. We don't use that word as an insult here, {name}. Take it back. \u{1F620}",
];

const pickFrom = (arr, name) =>
  arr[Math.floor(Math.random() * arr.length)].replace(/\{name\}/g, name || "friend");
const clapbackLine = (name) => pickFrom(CLAPBACK_LINES, name);
const scoldLine = (kind, name) =>
  pickFrom(kind === "slur" ? SLUR_SCOLD_LINES : IDENTITY_SCOLD_LINES, name);

// Words that make a message between users sound like an argument.
const ARGUE_REGEX =
  /\b(wrong|liar|lying|cap|nope|nah|not true|false|bruh|bro what|stfu|shut up|dumb|stupid|idiot|trash|garbage|cope|clown|skill issue|no you|no u|disagree|whatever|sit down|nonsense|ridiculous|you always|you never|that'?s not|thats not|stop lying|ok and|so what)\b/i;

// Jokes Nahida can drop when she notices an argument.
// {a} and {b} are the two users' names, {n} is how many messages they've traded.
const INTERJECTIONS = [
  "{a} and {b}, should I get popcorn? \u{1F37F}",
  "Breaking news: {a} and {b} are fighting. Experts say neither will win. \u{1F4F0}",
  "I'd step in, but this is better than anything I'm watching \u{1F375}",
  "Scoreboard update: {a}: very confident. {b}: very confident. Truth: missing, last seen at message 1 \u{1F50D}",
  "Ding ding! Round {n}! \u{1F514} Please keep all hands (and caps lock) to yourselves.",
  "Place your bets, everyone. I'm putting my money on whoever stops typing first \u{1F4B0}",
  "{a}, {b}: you both sound extremely sure. Statistically, at least one of you is wrong. Possibly both \u{1F60C}",
  "This argument is brought to you by... honestly nobody remembers why it started \u{1F4FA}",
  "Should I call a referee? A judge? A snack vendor? \u{1F32D}\u{FE0F}",
  "*sits on a log, watching {a} and {b} argue, sipping tea* \u{1F343}",
  "Plot twist: you two agree on 90% of this and you're fighting over the last 10% \u{1F602}",
  "Peace talks are now open. Snacks will be provided. The snacks are made of words \u{1F54A}\u{FE0F}",
];

// Teases for when someone misspelled their question (used before a canned answer).
const TYPO_LINES = [
  "I'll pretend that was spelled correctly. You're welcome \u{1F60C}",
  "Did your keyboard sneeze? Anyway, I decoded it:",
  "Spelling is optional, apparently. Fine, I understood you anyway \u{1F644}",
  "Ah, the classic \"type fast, spell never\" strategy. Bold. Here you go:",
  "I speak every language and I still had to decode that one \u{1F50D}",
  "That was less a question and more a keyboard accident. Luckily, I'm a professional:",
];
const typoTeaseLine = () => TYPO_LINES[Math.floor(Math.random() * TYPO_LINES.length)];

const channels = new Map(); // channelId -> { msgs: [{id, name, at, hit}], lastAt }

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/**
 * Call for every normal (not addressed to Nahida) guild message.
 * Returns a joke string if it's a good moment to jump in, otherwise null.
 */
function trackForArgument(channelId, authorId, authorName, content) {
  const cfg = config.fun && config.fun.interject;
  if (!cfg || !cfg.enabled) return null;

  const now = Date.now();
  const ch = channels.get(channelId) || { msgs: [], lastAt: 0 };
  ch.msgs.push({ id: authorId, name: authorName, at: now, hit: ARGUE_REGEX.test(content || "") });
  ch.msgs = ch.msgs.filter((m) => now - m.at < cfg.windowMs).slice(-30);
  channels.set(channelId, ch);

  if (now - ch.lastAt < cfg.cooldownMs) return null;
  if (ch.msgs.length < cfg.minMessages) return null;

  // Need at least two people who've each said at least two things (a real back-and-forth)
  const counts = new Map();
  for (const m of ch.msgs) counts.set(m.id, (counts.get(m.id) || 0) + 1);
  const active = [...counts.entries()].filter(([, c]) => c >= 2).map(([id]) => id);
  if (active.length < 2) return null;

  // ...and enough of the messages must actually sound like arguing
  const hits = ch.msgs.filter((m) => m.hit).length;
  if (hits < cfg.minArgueHits) return null;

  if (Math.random() > cfg.chance) return null;

  ch.lastAt = now;
  const a = ch.msgs.slice().reverse().find((m) => m.id === active[0]);
  const b = ch.msgs.slice().reverse().find((m) => m.id === active[1]);
  return pick(INTERJECTIONS)
    .replace(/\{a\}/g, a.name)
    .replace(/\{b\}/g, b.name)
    .replace(/\{n\}/g, String(Math.max(1, Math.floor(ch.msgs.length / 2))));
}

// Forget quiet channels so the map doesn't grow forever.
setInterval(() => {
  const cutoff = Date.now() - 30 * 60 * 1000;
  for (const [id, ch] of channels) {
    const lastMsg = ch.msgs.length ? ch.msgs[ch.msgs.length - 1].at : 0;
    if (lastMsg < cutoff && ch.lastAt < cutoff) channels.delete(id);
  }
}, 10 * 60 * 1000).unref();

module.exports = {
  BANTER_REGEX,
  INSULT_REGEX,
  SLUR_REGEX,
  IDENTITY_INSULT_REGEX,
  trackForArgument,
  typoTeaseLine,
  clapbackLine,
  scoldLine,
};
