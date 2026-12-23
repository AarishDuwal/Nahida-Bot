// genshin.js
// Gives Nahida real Genshin Impact knowledge, well beyond her own story:
// characters, weapons, artifacts, enemies, quests, lore, game systems.
//
//   1. Local notes (data/genshinLore.js): the big picture, story and game systems.
//   2. Live Genshin Impact Wiki lookups: for ANY specific topic. She searches,
//      reads the right pages, and picks the section that matches the question
//      (lore, talents, builds, quest walkthrough, farming, boss strategy...).
// Both are handed to the AI as "reference info" so it answers from them instead
// of guessing. If the wiki can't be reached, the local notes are still used.
// Follow-up questions ("what about her weapons?") stay on topic for a few minutes.
// Settings: config.js -> genshin. Word lists: data/genshinTerms.js.

const lore = require("./data/genshinLore");
const terms = require("./data/genshinTerms");
const config = require("./config");

const WIKI_API = "https://genshin-impact.fandom.com/api.php";
const USER_AGENT = "NahidaDiscordBot/1.0 (friend-server fan bot)";

const cfg = () => ({
  enabled: true,
  wiki: true,            // look things up on the Genshin Impact Wiki
  wikiPages: 3,          // wiki pages read per question
  wikiChars: 2400,       // max characters used from each page
  timeoutMs: 6000,       // give up on a single wiki request after this long
  totalTimeoutMs: 9000,  // give up on the whole lookup after this long
  cacheMinutes: 360,     // remember wiki pages for 6 hours
  stickyMinutes: 10,     // follow-up questions stay on the Genshin topic this long
  ...(config.genshin || {}),
});

// ─── Is this message about Genshin? ───────────────────────────────────────────

const wordRe = (list) => new RegExp("(?<![\\w])(?:" + list.join("|") + ")(?![\\w])", "i");
const STRONG_RE = wordRe(terms.strong);
const AMBIG_RE = new RegExp("(?<![\\w])(?:" + terms.ambiguous.join("|") + ")(?![\\w])", "ig");
const HINT_RE = wordRe(terms.hints);
// Ambiguous words that are mostly character names (people names, coffee sizes...)
const NAME_WORDS = new Set([
  "jean", "mona", "diona", "mika", "aloy", "eula", "amber", "barbara", "bennett", "noelle", "charlotte", "emilie", "lisa",
  "sucrose", "rosaria", "kirara", "sigewinne", "shinobu", "yoimiya", "xiao", "ayaka", "kokomi", "thoma", "mizuki", "itto",
  "klee", "albedo", "sayu", "venti", "navia", "layla", "dori", "candace", "kachina", "skirk", "razor", "ei", "baal", "childe",
  "signora", "capitano", "columbina", "pulcinella", "pierro", "lumine", "aether", "traveler", "traveller", "gaming",
]);
const FOLLOWUP_RE = /\b(her|his|their|she|he|they|that|those|these|this|it|its|more|continue|go on|next|then|also|and|what about|how about|why|how)\b/i;

/**
 * Decide whether a message is about Genshin.
 *  - A clearly-Genshin word (character, region, item, system) is enough.
 *  - An everyday-word name/term (Jean, resin, domain...) only counts together
 *    with a hint like "build" or "talent", or another such word.
 *  - If we were just talking about Genshin (`sticky`), short follow-ups count too.
 */
function isGenshinRelated(message, sticky = false) {
  if (!message) return false;
  if (/\btoram\b/i.test(message) && !/\bgenshin\b/i.test(message)) return false;
  if (STRONG_RE.test(message)) return true;

  const ambiguous = new Set((message.match(AMBIG_RE) || []).map((x) => x.toLowerCase()));
  // two everyday game-terms together ("resin domain") count; two plain names ("Mona Lisa") don't
  const termHits = [...ambiguous].filter((w) => !NAME_WORDS.has(w));
  if (ambiguous.size >= 2 && termHits.length) return true;
  if (ambiguous.size === 1 && HINT_RE.test(message)) return true;

  if (sticky) {
    if (ambiguous.size || HINT_RE.test(message)) return true;
    if (message.length <= 100 && FOLLOWUP_RE.test(message)) return true;
  }
  return false;
}

// Remember per person+channel that the chat is currently about Genshin.
const stickyState = new Map(); // key -> { at, topic }
const getSticky = (key) => {
  if (!key) return null;
  const s = stickyState.get(key);
  return s && Date.now() - s.at < cfg().stickyMinutes * 60 * 1000 ? s : null;
};

// ─── Local lore notes ─────────────────────────────────────────────────────────

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9' /-]/g, " ").replace(/\s+/g, " ").trim();

/** Pick the lore notes that best match the question (most keyword hits first). */
function pickLore(query, max = 3) {
  const q = ` ${norm(query)} `;
  return lore
    .map((note) => {
      let score = 0;
      for (const kw of note.keywords) {
        if (q.includes(` ${kw} `) || q.includes(` ${kw}s `)) score += kw.includes(" ") ? 3 : 2;
      }
      // a note whose title starts with a word from the question is probably THE note for it
      const first = norm(note.title).split(" ")[0];
      if (score > 0 && q.includes(` ${first} `)) score += 4;
      return { note, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((x) => x.note);
}

// ─── What kind of question is it? (decides which part of a wiki page to read) ─

const SKIP_HEADINGS = /quotes?|voice|dialogue|gallery|navigation|references|see also|external links|other languages|change history|etymology|in other media|videos?|idle|namecard/i;

const INTENTS = [
  { name: "quest", re: /\b(quest|quests|walkthrough|how to (?:complete|finish|start|unlock|solve)|steps?|objectives?|chapter|act|puzzle|solution|hangout)\b/i,
    headings: /walkthrough|step|objective|quest|reward|summary|overview|plot|story|puzzle|solution|dialogue options/i, searchWord: "quest" },
  { name: "enemy", re: /\b(boss|enemy|enemies|how to (?:beat|defeat|kill)|weak ?ness|resistances?)\b/i,
    headings: /strateg|tactic|abilit|attack|weak|resist|drops?|location|combat|phase|overview|tips/i, searchWord: "" },
  { name: "farm", re: /\b(ascension|materials?|farm|farming|where to (?:find|get)|locations?|drops?|obtain|craft|recipe|ingredients?|cook|cooking)\b/i,
    headings: /ascension|material|talent level|obtain|location|farm|source|drop|craft|recipe|ingredient|how to/i, searchWord: "" },
  { name: "build", re: /\b(builds?|weapons?|artifacts?|teams?|comps?|rotation|dps|support|best|recommended|gear|playstyle|guide)\b/i,
    headings: /build|recommend|gameplay|team|weapon|artifact|notes|tips|rotation|strateg|playstyle|usage/i, searchWord: "" },
  { name: "talents", re: /\b(talents?|skills?|burst|abilit(?:y|ies)|constellations?|c[0-6]|passives?|kit|attacks?)\b/i,
    headings: /talent|abilit|constellation|passive|attack|skill|burst/i, searchWord: "" },
  { name: "lore", re: /\b(lore|story|backstory|background|history|origin|personality|profile|biography|who is|who was|who are|tell me about|explain)\b/i,
    headings: /lore|story|backstory|background|history|personality|profile|biography|character details|vision|trivia|overview|appearance/i, searchWord: "lore" },
];
const DEFAULT_INTENT = { name: "overview", headings: /overview|gameplay|abilit|lore|story|description|background|quest/i, searchWord: "" };

function detectIntent(message) {
  return INTENTS.find((i) => i.re.test(message)) || DEFAULT_INTENT;
}

// ─── Wiki lookup ──────────────────────────────────────────────────────────────

async function getJson(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(cfg().timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// Strip chatty words so the wiki search sees just the topic.
function toSearchText(message) {
  return norm(message)
    .replace(/\b(nahi|nahida|hey|hi|please|pls|can you|could you|tell me|explain|about|what is|what's|whats|who is|who's|whos|what|who|how|why|the|a|an|is|are|of|in|to|me|you|your|do|does|did|genshin impact|genshin|story|lore)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Whole wiki pages, cached by title. Text is "plain text with == Headings ==".
const pageCache = new Map(); // title -> { at, text }

async function getPageText(title) {
  const hit = pageCache.get(title);
  if (hit && Date.now() - hit.at < cfg().cacheMinutes * 60 * 1000) return hit.text;
  const url = `${WIKI_API}?action=query&prop=extracts&explaintext=1&exsectionformat=wiki&redirects=1&titles=${encodeURIComponent(title)}&format=json`;
  const page = Object.values((await getJson(url))?.query?.pages || {})[0];
  const text = (page?.extract || "").slice(0, 150000);
  if (!text) return "";
  if (pageCache.size > 40) pageCache.delete(pageCache.keys().next().value);
  pageCache.set(title, { at: Date.now(), text });
  return text;
}

/** Split page text into { heading, body } sections (the part before the first heading is "Intro"). */
function splitSections(text) {
  const sections = [];
  const re = /^(={2,4})\s*(.+?)\s*\1\s*$/gm;
  let last = 0;
  let heading = "Intro";
  let m;
  while ((m = re.exec(text))) {
    sections.push({ heading, body: text.slice(last, m.index).trim() });
    heading = m[2].trim();
    last = re.lastIndex;
  }
  sections.push({ heading, body: text.slice(last).trim() });
  return sections;
}

/** Keep the intro plus the sections that fit the question, up to `maxChars`. */
function pickSections(text, intent, maxChars) {
  const sections = splitSections(text);
  const out = [];
  let used = 0;
  const add = (label, body, cap) => {
    const cleaned = body.replace(/\n{3,}/g, "\n\n").trim();
    if (!cleaned || used >= maxChars) return;
    const piece = (label ? `[${label}] ` : "") + (cleaned.length > cap ? cleaned.slice(0, cap).trimEnd() + "..." : cleaned);
    out.push(piece.slice(0, maxChars - used));
    used += piece.length;
  };

  add("", sections[0].body, 600); // intro
  const rest = sections.slice(1).filter((s) => !SKIP_HEADINGS.test(s.heading) && s.body.length > 40);
  let matched = rest.filter((s) => intent.headings.test(s.heading));
  if (!matched.length) matched = rest.slice(0, 2);
  for (const s of matched) add(s.heading, s.body, 900);
  return out.join("\n\n");
}

/** Search the wiki and return up to `wikiPages` pages as { title, extract }. */
async function searchGenshinWiki(message, topic = "") {
  const c = cfg();
  let text = toSearchText(message);
  if (topic && text.split(" ").length < 4 && !text.includes(topic)) text = `${topic} ${text}`.trim();
  if (!c.wiki || text.length < 2) return [];
  const intent = detectIntent(message);

  const work = async () => {
    const queries = [text];
    if (intent.searchWord && !text.includes(intent.searchWord)) queries.push(`${text} ${intent.searchWord}`);

    const results = await Promise.all(
      queries.map(async (q) => {
        try {
          const url = `${WIKI_API}?action=query&list=search&srsearch=${encodeURIComponent(q)}&srnamespace=0&srlimit=3&format=json`;
          return (await getJson(url))?.query?.search || [];
        } catch {
          return [];
        }
      })
    );
    const titles = [...new Set(results.flat().map((r) => r.title))].slice(0, c.wikiPages);

    const pages = await Promise.all(
      titles.map(async (title) => {
        try {
          const full = await getPageText(title);
          const extract = full && pickSections(full, intent, c.wikiChars);
          return extract ? { title, extract } : null;
        } catch {
          return null;
        }
      })
    );
    return pages.filter(Boolean);
  };

  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("wiki lookup timed out")), c.totalTimeoutMs);
  });
  try {
    return await Promise.race([work(), timeout]);
  } catch (err) {
    console.error("Genshin wiki lookup failed:", err.message);
    return [];
  } finally {
    clearTimeout(timer);
  }
}

// ─── Put it together for the AI ───────────────────────────────────────────────

/**
 * Build the reference text to give the AI for a Genshin question.
 * `key` identifies the conversation (channel + person) so follow-ups keep context.
 * Returns null if the message isn't about Genshin (or the feature is off).
 */
async function getGenshinContext(message, { key } = {}) {
  if (!cfg().enabled) return null;
  const sticky = getSticky(key);
  const direct = isGenshinRelated(message, false);
  if (!direct && !(sticky && isGenshinRelated(message, true))) return null;

  // Direct questions set the topic; follow-ups reuse it.
  const topic = direct ? toSearchText(message) : sticky?.topic || "";
  if (key) stickyState.set(key, { at: Date.now(), topic: direct && topic ? topic : sticky?.topic || topic });
  if (stickyState.size > 500) stickyState.delete(stickyState.keys().next().value);

  const notes = pickLore(direct ? message : `${message} ${topic}`, 3);
  const pages = await searchGenshinWiki(message, direct ? "" : topic);

  const parts = [];
  for (const n of notes) {
    parts.push(`[Lore note: ${n.title}${n.spoiler ? " (contains major spoilers)" : ""}]\n${n.text}`);
  }
  for (const p of pages) {
    parts.push(`[Genshin Impact Wiki page: "${p.title}"]\n"""${p.extract}"""`);
  }

  return (
    `GENSHIN IMPACT QUESTION. You are Nahida herself and you know Genshin Impact well: its story, lore, quests, characters, weapons, artifacts, enemies and game systems. Only state specifics that the reference below supports.\n` +
    (parts.length
      ? `Reference info (lore notes and the Genshin Impact Wiki), treat it as your source of truth:\n\n${parts.join("\n\n")}\n\n`
      : `No reference info was found for this question.\n\n`) +
    `Rules for this answer:\n` +
    `- Use your own words; never copy dialogue or text word-for-word from the game or wiki.\n` +
    `- Do NOT invent quest names, quest steps, dialogue, stats, numbers, drop rates or events. If the reference doesn't cover something, say you're not completely sure and suggest checking the Genshin Impact Wiki. The game gets updated often (stats, banners, builds and rules change by patch), so newer information may be missing.\n` +
    `- SPOILERS: if your answer reveals big plot twists, deaths, or endings, put a short spoiler warning first and wrap the spoiler parts in Discord spoiler tags like ||this||, unless the person says they have finished that story.\n` +
    `- Stay in character as Nahida (warm, curious, gentle). For Genshin questions you may write a bit more than usual, but keep the whole reply under about 1,500 characters.`
  );
}

module.exports = {
  isGenshinRelated,
  getGenshinContext,
  pickLore,
  searchGenshinWiki,
  toSearchText,
  detectIntent,
  pickSections,
  splitSections,
};
