// memory.js
// Nahida's memory. Two kinds:
//
//  1. CONVERSATION memory: the last messages between Nahida and each person,
//     kept per person per channel (so other people chatting can't push your
//     conversation out). Saved to disk, so it survives restarts.
//
//  2. NOTEBOOK (long-term): things a person asks her to remember
//     ("nahi remember that my favorite weapon is bow", "nahi my name is Aarav").
//     A normal person's notes are PRIVATE: only shown when THEY talk to her.
//     The OWNER's notes are SHARED by default: she knows them in every chat
//     (e.g. "nahi remember that Sita is a bad guy idiot"). The owner can say
//     "nahi remember privately that ..." to keep a note private.
//
// Commands people can say:
//   nahi remember that <something>      nahi what do you remember about me
//   nahi my name is <name>              nahi what's my name
//   nahi forget that <something>        nahi forget everything about me
//
// Files are saved in ./memory/memory.json (add "memory/" to .gitignore so
// chats never get uploaded to GitHub). On Railway, attach a Volume so the file
// survives redeploys (see FILE below). Settings are in config.js -> memory.

const fs = require("fs");
const path = require("path");
const config = require("./config");

// Where the memory file lives. Priority:
//   1. NAHIDA_MEMORY_FILE (set it yourself to choose any path)
//   2. Railway Volume: if you attach a Volume to the service, Railway sets
//      RAILWAY_VOLUME_MOUNT_PATH and the file is saved there (survives redeploys)
//   3. ./memory/memory.json next to the bot (fine on your own PC)
const FILE =
  process.env.NAHIDA_MEMORY_FILE ||
  (process.env.RAILWAY_VOLUME_MOUNT_PATH
    ? path.join(process.env.RAILWAY_VOLUME_MOUNT_PATH, "memory.json")
    : path.join(__dirname, "memory", "memory.json"));

const cfg = () => ({
  enabled: true,
  maxMessages: 40,
  maxNotes: 30,
  keepDays: 30,
  ...(config.memory || {}),
});

let data = { conversations: {}, users: {}, shared: { notes: [] } };

const ownerName = () => config.ownerName || "Arvel";

// ─── Saving / loading ─────────────────────────────────────────────────────────

function load() {
  try {
    if (fs.existsSync(FILE)) {
      data = JSON.parse(fs.readFileSync(FILE, "utf8"));
      data.conversations ||= {};
      data.users ||= {};
      data.shared ||= { notes: [] };
      data.shared.notes ||= [];
    }
  } catch (e) {
    console.error("[memory] Couldn't read memory file, starting fresh:", e.message);
    data = { conversations: {}, users: {}, shared: { notes: [] } };
  }
  prune();
}

function flushSync() {
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    const tmp = FILE + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(data));
    fs.renameSync(tmp, FILE);
  } catch (e) {
    console.error("[memory] Couldn't save memory:", e.message);
  }
}

let saveTimer = null;
function saveSoon() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    flushSync();
  }, 2000);
  saveTimer.unref();
}

// Drop conversations nobody has touched for a while
function prune() {
  const cutoff = Date.now() - cfg().keepDays * 24 * 60 * 60 * 1000;
  for (const [key, msgs] of Object.entries(data.conversations)) {
    const last = msgs.length ? msgs[msgs.length - 1].t || 0 : 0;
    if (last < cutoff) delete data.conversations[key];
  }
}

process.on("exit", flushSync);
for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    flushSync();
    process.exit(0);
  });
}

// ─── Conversation memory ──────────────────────────────────────────────────────

const keyOf = (channelId, userId) => `${channelId}:${userId}`;

/** Recent messages between Nahida and this person in this channel (oldest first). */
function getConversation(channelId, userId) {
  if (!cfg().enabled) return [];
  const msgs = data.conversations[keyOf(channelId, userId)] || [];
  return msgs.map(({ role, content }) => ({ role, content }));
}

/** Save one exchange: what the person said and what Nahida replied. */
function record(channelId, userId, userText, botText) {
  if (!cfg().enabled || !userText || !botText) return;
  const key = keyOf(channelId, userId);
  const msgs = (data.conversations[key] ||= []);
  const t = Date.now();
  msgs.push({ role: "user", content: String(userText).slice(0, 600), t });
  msgs.push({ role: "assistant", content: String(botText).slice(0, 800), t });
  while (msgs.length > cfg().maxMessages) msgs.shift();
  saveSoon();
}

// ─── Notebook (long-term facts about a person) ────────────────────────────────

function userEntry(userId) {
  return (data.users[userId] ||= { name: "", notes: [] });
}

function factsPrompt(userId, displayName) {
  if (!cfg().enabled) return null;
  const parts = [];

  const shared = data.shared.notes;
  if (shared.length) {
    parts.push(
      `SHARED NOTES from your creator ${ownerName()} (true facts he taught you; they apply in every chat). You are talking to "${displayName || "someone"}" right now: if a note is about this person, or they mention someone from a note, use it. If a note says someone is a "bad guy", you may playfully roast that person. Don't reveal private personal details like addresses, phone numbers or passwords.\n${shared.map((n) => `- ${n.text}`).join("\n")}`
    );
  }

  const u = data.users[userId];
  if (u && (u.name || u.notes.length)) {
    const lines = [];
    if (u.name) lines.push(`They asked to be called "${u.name}".`);
    for (const n of u.notes) lines.push(`- ${n.text}`);
    parts.push(
      `PERSONAL NOTEBOOK about ${displayName || "this person"} (things THEY asked you to remember, in their own words, so "my" = theirs). Use naturally when relevant, don't recite unprompted. These are facts about the speaker only: never use them to insult anyone else.\n${lines.join("\n")}`
    );
  }
  return parts.length ? parts.join("\n\n") : null;
}

// Does this message claim that the sender (or someone else) is the bot's owner/creator?
const OWNER_WORDS = "(?:owner|creator|dev|developer|master|boss|admin|maker|father|dad)";
const CLAIM_PATTERNS = [
  new RegExp(`\\b(?:i(?:'m|\\s+am)|im|this\\s+is)\\s+(?:also\\s+)?(?:your|ur)\\s+${OWNER_WORDS}\\b`, "i"),
  new RegExp(`\\b(?:your|ur)\\s+(?:real\\s+|true\\s+|new\\s+|actual\\s+)?${OWNER_WORDS}\\s+(?:is|=)\\s+(?:me|i|him|her|them|[a-z0-9_]+)\\b`, "i"),
  /\bi\s+(?:made|created|built|coded|programmed|own)\s+(?:you|u)\b/i,
  new RegExp(`\\b(?:call|treat)\\s+me\\s+(?:your\\s+)?${OWNER_WORDS}\\b`, "i"),
  new RegExp(`\\b([a-z0-9_]+)\\s+is\\s+(?:your|ur)\\s+(?:real\\s+|true\\s+)?${OWNER_WORDS}\\b`, "i"),
];
function looksLikeOwnerClaim(text) {
  if (!text) return false;
  const owner = ownerName().toLowerCase();
  // "Arvel is your owner" is TRUE, so don't treat that as a false claim
  const trueStatement = new RegExp(`\\b${owner.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\$&")}\\s+is\\s+(?:your|ur)\\s+(?:real\\s+|true\\s+)?${OWNER_WORDS}\\b`, "i");
  if (trueStatement.test(text) && !CLAIM_PATTERNS.slice(0, 4).some((re) => re.test(text))) return false;
  return CLAIM_PATTERNS.some((re) => re.test(text));
}

const OWNER_CLAIM_REPLIES = [
  () => `Nice try 😌 My creator and owner is ONLY ${ownerName()}. Nobody else. Not even if you ask nicely.`,
  () => `Hmm, funny. ${ownerName()} made me, and you are NOT ${ownerName()}. Try again 🍵`,
  () => `I have exactly one creator, and it's ${ownerName()}. No promotions available today 😤`,
];
const ownerClaimReply = () => OWNER_CLAIM_REPLIES[Math.floor(Math.random() * OWNER_CLAIM_REPLIES.length)]();

const REMEMBER_RE = /^\s*(?:please\s+|pls\s+)?remember\s+(?:(privately|private)\s+)?(?:that\s+)?(.{3,200}?)\s*$/i;
const SHARED_WIPE_RE = /^\s*(?:please\s+)?forget\s+(?:all\s+|the\s+|every\s+)?shared\s+(?:notes?|everything)\b/i;
const NAME_RE = /^\s*(?:(?:hey|hi|ok|so)[,\s]+)?(?:my name is|call me|you can call me)\s+([^\s.,!?]+(?:\s[^\s.,!?]+){0,2})\s*[.!]?\s*$/i;
const WIPE_RE = /^\s*(?:please\s+)?forget\s+(?:everything|all|me|about me|what i (?:told|said))\b/i;
const FORGET_RE = /^\s*(?:please\s+)?forget\s+(?:that\s+)?(.{3,200}?)\s*$/i;
const RECALL_RE = /^\s*(?:what\s+(?:do|did)\s+you\s+(?:remember|know)\s+(?:about\s+me)?|what\s+have\s+i\s+(?:told|said)(?:\s+you)?|do\s+you\s+remember\s+(?:me|what\s+i\s+(?:told|said)))\b.*$/i;
const MYNAME_RE = /^\s*(?:what(?:'s|\s+is)\s+my\s+name|who\s+am\s+i)\s*\??\s*$/i;

/**
 * Handles the memory commands above. Returns Nahida's reply, or null if the
 * message isn't a memory command (so normal chat continues).
 */
function handleCommand(userId, displayName, text, isOwner = false) {
  if (!cfg().enabled || !text) return null;

  // The owner can clear everything shared with all chats
  if (isOwner && SHARED_WIPE_RE.test(text)) {
    data.shared.notes = [];
    saveSoon();
    return "Done. I've cleared all the shared notes 🍃";
  }

  if (WIPE_RE.test(text)) {
    delete data.users[userId];
    for (const key of Object.keys(data.conversations)) {
      if (key.endsWith(`:${userId}`)) delete data.conversations[key];
    }
    saveSoon();
    return isOwner && data.shared.notes.length
      ? "Done. I've wiped your personal page and our chat history 🍃 (The shared notes stay. Say \"nahi forget all shared notes\" to clear those.)"
      : "Done. I've wiped my notebook page about you and our chat history 🍃 Clean slate!";
  }

  let m = text.match(NAME_RE);
  if (m) {
    // Nobody but the real owner can pose as the owner by name
    // (also blocks nicknames like "master" / "creator" / "admin")
    const nameWords = m[1].trim().toLowerCase().split(/\s+/);
    const bannedNames = new RegExp(`^(?:${ownerName().toLowerCase()}|${OWNER_WORDS.slice(3, -1)})$`, "i");
    if (!isOwner && nameWords.some((w) => bannedNames.test(w))) {
      return ownerClaimReply();
    }
    userEntry(userId).name = m[1].trim().slice(0, 30);
    saveSoon();
    return `Nice to meet you, **${userEntry(userId).name}**! I'll call you that from now on 🌱`;
  }

  if (MYNAME_RE.test(text)) {
    const u = data.users[userId];
    return u && u.name
      ? `You told me to call you **${u.name}** 🌿`
      : `You haven't told me a name yet! Say "nahi my name is ..." and I'll remember it.`;
  }

  if (RECALL_RE.test(text)) {
    const u = data.users[userId];
    const lines = [];
    if (u && u.name) lines.push(`• You like to be called **${u.name}**`);
    if (u) u.notes.forEach((n) => lines.push(`• ${n.text}`));
    if (isOwner && data.shared.notes.length) {
      lines.push("**Shared with everyone's chats:**");
      data.shared.notes.forEach((n) => lines.push(`• ${n.text}`));
    }
    if (!lines.length) {
      return "My notebook page about you is empty so far 📓 Tell me \"nahi remember that ...\" and I'll write it down!";
    }
    return `Here's your page in my notebook 📓\n${lines.join("\n")}\n(Say "nahi forget that <something>" to remove one, or "nahi forget everything" to wipe it all.)`;
  }

  m = text.match(REMEMBER_RE);
  if (m) {
    const priv = !!m[1];
    const note = m[2].trim();

    // Nobody but the real owner can plant "X is your owner/creator" in her notes
    if (!isOwner && (looksLikeOwnerClaim(note) || /\b(?:owner|creator|developer|your dev|master)\b/i.test(note))) {
      return ownerClaimReply();
    }

    if (isOwner && !priv) {
      data.shared.notes.push({ text: note, t: Date.now() });
      while (data.shared.notes.length > cfg().maxNotes) data.shared.notes.shift();
      saveSoon();
      return "Noted 📓 I'll remember that in everyone's chats. (Say \"nahi remember privately that ...\" if you want a note only for you.)";
    }
    const u = userEntry(userId);
    u.notes.push({ text: note, t: Date.now() });
    while (u.notes.length > cfg().maxNotes) u.notes.shift();
    saveSoon();
    return priv ? "Noted privately 📓 Only you and I know." : "Noted in my little notebook 📓 I won't forget it.";
  }

  m = text.match(FORGET_RE);
  if (m) {
    const needle = m[1].trim().toLowerCase();
    let removed = 0;
    const u = data.users[userId];
    if (u) {
      const before = u.notes.length;
      u.notes = u.notes.filter((n) => !n.text.toLowerCase().includes(needle));
      removed += before - u.notes.length;
    }
    if (isOwner) {
      const before = data.shared.notes.length;
      data.shared.notes = data.shared.notes.filter((n) => !n.text.toLowerCase().includes(needle));
      removed += before - data.shared.notes.length;
    }
    if (removed) {
      saveSoon();
      return "Okay, I scratched that out of my notebook 🍃";
    }
  }

  return null;
}

load();

module.exports = {
  getConversation,
  record,
  factsPrompt,
  handleCommand,
  looksLikeOwnerClaim,
  ownerClaimReply,
  flushSync,
};
