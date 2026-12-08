// index.js
// Nahida — a personal Discord bot that responds to natural messages.
// No slash commands, no prefix required. Just talk to it / mention it / DM it.

require("dotenv").config();
const { Client, GatewayIntentBits, Partials, ActivityType } = require("discord.js");
const config = require("./config");
const qaPairs = require("./responses");
const { generateReply } = require("./ai");
const memory = require("./memory");
const { searchGif } = require("./gifs");
const { checkAnnoyance } = require("./annoy");
const {
  BANTER_REGEX,
  INSULT_REGEX,
  SLUR_REGEX,
  IDENTITY_INSULT_REGEX,
  trackForArgument,
  typoTeaseLine,
  clapbackLine,
  scoldLine,
} = require("./banter");

// Search terms to pull a joke/funny reaction GIF from Klipy when Nahida
// decides to reply with a GIF instead of text
const JOKE_GIF_QUERIES = [
  "funny joke reaction",
  "dad joke",
  "laughing meme",
  "corny joke rimshot",
  "anime laughing",
];

// Loose match for joke requests — covers fixed phrases ("tell me a joke")
// AND topic-specific asks with an explicit format ("mom joke in gif",
// "dad joke as text") that don't use any of those fixed phrasings.
const JOKE_REQUEST_REGEX =
  /\b(tell me (?:a |an )?(?:\w+\s)?jokes?|got any (?:\w+\s)?jokes?|give me (?:a |an )?(?:\w+\s)?jokes?|say something funny|make me laugh|know any (?:\w+\s)?jokes?|(?:\w+\s)?jokes?\s+(?:in|as|via)\s*(?:a\s*)?(?:gif|text|words))\b/i;

// Direct "send me a gif" style requests — guaranteed GIF reply, not random.
// Captures an optional topic, e.g. "send a cat gif" -> topic "cat",
// "give me a gif of dancing" -> topic "dancing".
const GIF_REQUEST_REGEX =
  /\b(?:send|give|show)(?: me)? (?:a |an )?gif(?: of)?\s*([a-z0-9 ]*)|gif please\b/i;

// General "vibe" GIFs Nahida can toss in during normal conversation,
// not just when someone explicitly asks for a joke — keeps replies feeling
// more alive. Kept intentionally generic/wholesome reactions.
const VIBE_GIF_QUERIES = [
  "anime happy reaction",
  "anime nodding agree",
  "sassy side eye reaction",
  "excited celebration reaction",
  "anime thumbs up",
  "confused anime reaction",
  "smug anime reaction",
];

// Chance that a NORMAL ai reply (not an explicit joke request) also gets
// a follow-up GIF. Keep this low so it stays a fun surprise, not spam.
const VIBE_GIF_CHANCE = 0.12; // 12%

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent, // required to read message text without a prefix
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Channel],
});

// Simple per-user cooldown to avoid spammy double replies
const lastReplyAt = new Map();

// --- Fuzzy matching helpers -------------------------------------------------

function normalize(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "") // strip punctuation
    .replace(/\s+/g, " ")
    .trim();
}

// Levenshtein distance for typo tolerance
function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[a.length][b.length];
}

// Similarity score 0..1 based on normalized edit distance
function similarity(a, b) {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - levenshtein(a, b) / maxLen;
}

// Words too generic to identify a topic on their own. A trigger match that
// only lines up on these is meaningless — "tell me about the" vs
// "tell me about dae" are 88% identical as raw characters, which is how
// a Toram question once got answered with an unrelated guild in-joke.
const STOPWORDS = new Set([
  "a","an","the","is","are","was","were","do","does","did","can","could",
  "will","would","should","u","you","me","my","i","it","its","this","that",
  "what","whats","who","whos","why","how","when","where","tell","say","about",
  "of","in","on","for","to","and","or","so","pls","please","hey","yo","hi",
]);

// Returns the meaningful (non-stopword) words of a phrase.
function contentWords(str) {
  return normalize(str)
    .split(" ")
    .filter((w) => w && !STOPWORDS.has(w));
}

// Checks whether the message contains something close enough to any trigger
// phrase. Matching is WORD-based, not character-based: the distinctive words
// of the trigger (names, nouns — not filler like "tell me about") must
// actually be present in the message. This stops unrelated questions from
// matching just because they share generic sentence scaffolding.
function matchesTrigger(message, trigger) {
  const normMsg = normalize(message);
  const normTrig = normalize(trigger);

  // Exact containment is always a match
  if (normMsg.includes(normTrig)) return true;

  const trigKeywords = contentWords(trigger);
  const msgWords = new Set(normalize(message).split(" "));

  // A trigger made entirely of stopwords can't be matched safely
  if (trigKeywords.length === 0) return false;

  // Every distinctive word in the trigger must appear in the message,
  // allowing small typos (e.g. "riplik" vs "riplek").
  const allKeywordsPresent = trigKeywords.every((kw) => {
    if (msgWords.has(kw)) return true;
    // typo tolerance, but only for words long enough that a close match
    // is meaningful (short words like "dae"/"the" are too easy to confuse)
    if (kw.length < 5) return false;
    for (const w of msgWords) {
      if (w.length >= 5 && similarity(w, kw) >= 0.8) return true;
    }
    return false;
  });

  return allKeywordsPresent;
}

// Returns how specifically a trigger matches — higher is a better match.
// Used to break ties so a precise entry ("is dae really gay") wins over a
// broad one ("who is dae") instead of whichever happens to be listed first.
function triggerScore(message, trigger) {
  if (!matchesTrigger(message, trigger)) return -1;
  const normMsg = normalize(message);
  const normTrig = normalize(trigger);
  let score = contentWords(trigger).length * 10; // more keywords = more specific
  if (normMsg.includes(normTrig)) score += 50; // exact phrase containment

  // Question words are stopwords (so they don't drive matching), but they do
  // signal intent: "why is X gay" and "is X gay" want different answers.
  // Reward a trigger that opens with the same question word as the message.
  const QUESTION_WORDS = ["why", "how", "who", "what", "whats", "when", "where", "is", "are", "does", "do"];
  const msgFirstQ = normMsg.split(" ").find((w) => QUESTION_WORDS.includes(w));
  const trigFirstQ = normTrig.split(" ").find((w) => QUESTION_WORDS.includes(w));
  if (msgFirstQ && trigFirstQ && msgFirstQ === trigFirstQ) score += 15;

  return score;
}

function findQAMatch(content) {
  let best = null;
  let bestScore = -1;
  let bestTrigger = null;

  for (const qa of qaPairs) {
    for (const trigger of qa.triggers) {
      const score = triggerScore(content, trigger);
      if (score > bestScore) {
        bestScore = score;
        best = qa;
        bestTrigger = trigger;
      }
    }
  }

  if (bestScore < 0) return null;

  // Did this match only work thanks to typo-tolerance? (a distinctive word of the
  // trigger isn't spelled exactly as written, and the phrase isn't there verbatim)
  const msgWords = new Set(normalize(content).split(" "));
  const typo =
    !normalize(content).includes(normalize(bestTrigger)) &&
    contentWords(bestTrigger).some((kw) => !msgWords.has(kw));

  return { ...best, _typo: typo };
}

// --- General built-in smalltalk / utility answers ---------------------------

function tryBuiltInAnswer(content) {
  const msg = normalize(content);

  if (/\b(what ?s|what is) the time\b|\bwhat time is it\b|\btime rn\b|\bcurrent time\b/.test(msg)) {
    const now = new Date();
    return `Right now it's ${now.toLocaleTimeString()} (server time).`;
  }

  if (/\b(what ?s|what is) the date\b|\btodays date\b|\bwhat day is it\b/.test(msg)) {
    const now = new Date();
    return `Today is ${now.toLocaleDateString(undefined, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })}.`;
  }

  if (/\bhow are you\b|\bhow r u\b|\bhows it going\b/.test(msg)) {
    return "I'm doing great, thanks for asking! How about you?";
  }

  if (/\bwho are you\b|\bwhat are you\b/.test(msg)) {
    return `I'm ${config.botName}, your friendly neighborhood bot 🤖`;
  }

  // Only treat as a plain greeting if the ENTIRE message is just a greeting —
  // otherwise "nahi what's a good weekend plan" would incorrectly match here
  // just because it starts with the wake word.
  const wakeWordPattern = config.wakeWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const greetingRegex = new RegExp(
    `^(hi|hello|hey|yo)?\\s*${wakeWordPattern}[,! ]*$|^(hi|hello|hey|yo)$`
  );
  if (greetingRegex.test(msg)) {
    return "✨ Hey there, friend! What's on your mind?";
  }

  return null;
}

// --- Message handling --------------------------------------------------------

client.on("messageCreate", async (message) => {
  try {
    if (message.author.bot) return;

    const content = message.content?.trim();
    if (!content) return;

    // Only respond in DMs, when mentioned, or when the bot's name is said —
    // this avoids the bot replying to every single message in a busy server.
    const isDM = message.channel.type === 1; // DM channel
    const isMentioned = message.mentions.has(client.user);

    // Only count the wake word if it shows up near the START of the
    // message — this is meant to catch "nahi what's up", not a random
    // occurrence of the word buried in a long, unrelated announcement
    // or a game term that happens to contain it.
    const firstFewWords = content.split(/\s+/).slice(0, 5).join(" ");
    const wakeWordRegex = new RegExp(`\\b${config.wakeWord}\\b`, "i");
    const saysWakeWord = wakeWordRegex.test(firstFewWords);

    if (!isDM && !isMentioned && !saysWakeWord) {
      // Not talking to Nahida. But if two people are arguing with each other,
      // she may drop in with a joke (see banter.js, config.fun.interject).
      const joke = trackForArgument(
        message.channel.id,
        message.author.id,
        message.member?.displayName || message.author.username,
        content
      );
      if (joke) await message.channel.send(joke);
      return;
    }

    // Owner-only: list every server the bot is currently in. Checked before
    // the DM/mention/wakeword content matters — works via DM or in a server.
    const isVerifiedOwnerMsg =
      !!config.ownerDiscordId && message.author.id === config.ownerDiscordId;
    if (
      isVerifiedOwnerMsg &&
      /\b(server|servers|guild|guilds)\s*(list)?\b/i.test(content) &&
      /\b(list|which|what|show|see)\b/i.test(content)
    ) {
      const guilds = [...client.guilds.cache.values()];
      const lines = guilds
        .sort((a, b) => b.memberCount - a.memberCount)
        .map((g, i) => `${i + 1}. **${g.name}** — ${g.memberCount} members`);
      const header = `I'm in **${guilds.length}** server${guilds.length === 1 ? "" : "s"}:\n`;
      const body = lines.join("\n");
      // Discord caps messages at 2000 chars — split if the list is long
      const full = header + body;
      if (full.length <= 2000) {
        await message.reply(full);
      } else {
        await message.reply(header);
        let chunk = "";
        for (const line of lines) {
          if ((chunk + line + "\n").length > 1900) {
            await message.channel.send(chunk);
            chunk = "";
          }
          chunk += line + "\n";
        }
        if (chunk) await message.channel.send(chunk);
      }
      return;
    }

    // Cooldown check
    const now = Date.now();
    const last = lastReplyAt.get(message.author.id) || 0;
    if (now - last < config.userCooldownMs) return;
    lastReplyAt.set(message.author.id, now);

    // Strip the bot's own mention (e.g. "@Nahida ") since that's just how
    // it got summoned, not meaningful content. But if OTHER users are
    // mentioned (e.g. "why are you ignoring @Gae-er"), replace that with
    // their actual username instead of deleting it — otherwise the AI has
    // no idea who's being talked about and gives an ambiguous reply.
    const cleaned = content
      .replace(/<@!?(\d+)>/g, (match, id) => {
        if (id === client.user.id) return "";
        const mentionedUser = message.mentions.users.get(id);
        return mentionedUser ? `@${mentionedUser.username}` : "";
      })
      .trim();

    // Remember every exchange (what they said + what Nahida replied) so she can
    // refer back to it later. This wraps message.reply, so it covers ALL kinds of
    // replies: Q&A, AI, teases, comebacks... (see memory.js). Set message._noMemory
    // = true before replying to keep a particular exchange out of memory.
    const displayNameForMemory = message.member?.displayName || message.author.username;
    const rawReply = message.reply.bind(message);
    message.reply = async (payload) => {
      const sent = await rawReply(payload);
      const text = typeof payload === "string" ? payload : payload?.content;
      if (!message._memorySaved && !message._noMemory && text && !/^https?:\/\//i.test(text)) {
        message._memorySaved = true;
        memory.record(message.channel.id, message.author.id, cleaned, text);
      }
      return sent;
    };

    // Memory commands: "remember that...", "my name is...", "forget...", "what do you remember"
    const wakeEscaped = config.wakeWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const withoutWakeWord = cleaned.replace(
      new RegExp(`^\\s*(?:(?:hi|hello|hey|yo|ok|so)[,\\s]+)?${wakeEscaped}\\b[,!:\\s]*`, "i"),
      ""
    );
    const memoryReply = memory.handleCommand(
      message.author.id,
      displayNameForMemory,
      withoutWakeWord,
      isVerifiedOwnerMsg
    );
    if (memoryReply) {
      message._noMemory = true; // the command itself isn't chat history
      await message.reply(memoryReply);
      return;
    }

    // Someone claiming to be the owner/creator (or saying someone else is)?
    // The owner is verified by Discord account ID only, so shut it down.
    if (!isVerifiedOwnerMsg && memory.looksLikeOwnerClaim(withoutWakeWord)) {
      message._noMemory = true;
      await message.reply(memory.ownerClaimReply());
      return;
    }

    // 0. Annoyance check: if someone is spamming or repeating the same
    // message, tease them instead of answering (see annoy.js, config.rageBait)
    const annoyed = checkAnnoyance(
      message.author.id,
      cleaned,
      isVerifiedOwnerMsg,
      message.member?.displayName || message.author.username
    );
    if (annoyed) {
      if (annoyed.ignore) return;

      // Early on, let the AI write the tease so it actually fits what they said
      // (e.g. they ask "why?" -> "because you're spamming"). Falls back to the
      // ready-made line if the AI is unavailable.
      let teaseText = annoyed.line;
      const useAi =
        !annoyed.contextual &&
        annoyed.level <= (config.rageBait.aiMaxLevel ?? 2) &&
        Math.random() < (config.rageBait.aiChance ?? 0);
      if (useAi) {
        try {
          await message.channel.sendTyping().catch(() => {});
          teaseText = await generateReply(
            message.channel.id,
            cleaned,
            message.author.id,
            "tease",
            { situation: annoyed.situation, userName: displayNameForMemory }
          );
        } catch (e) {
          console.error("Tease AI failed, using ready-made line:", e.message);
        }
      } else if (annoyed.delayMs) {
        await message.channel.sendTyping().catch(() => {});
        await new Promise((r) => setTimeout(r, annoyed.delayMs));
      }
      if (annoyed.react) await message.react(annoyed.react).catch(() => {}); // ignored if no permission
      await message.reply(teaseText);
      if (annoyed.gifQuery) {
        const gifUrl = await searchGif(annoyed.gifQuery);
        if (gifUrl) await message.channel.send(gifUrl);
      }
      return;
    }

    // 1. Check custom Q&A pairs first
    const qaMatch = findQAMatch(cleaned);
    if (qaMatch) {
      if (qaMatch.id === "who-owner") {
        await message.reply(`My owner is **${config.ownerName}**. All credit (and blame) goes to them 😄`);
        return;
      }
      // If they misspelled the question, tease them first (sometimes)
      const typoPrefix =
        qaMatch._typo && Math.random() < (config.fun?.typoTeaseChance ?? 0)
          ? typoTeaseLine() + "\n"
          : "";
      await message.reply(typoPrefix + qaMatch.answer);
      return;
    }

    // 2. Check built-in smalltalk/utility answers
    const builtIn = tryBuiltInAnswer(cleaned);
    if (builtIn) {
      await message.reply(builtIn);
      return;
    }

    // 3. Direct GIF requests ("send a gif", "give me a gif of cats") —
    // guaranteed GIF, not a coin flip, since the person explicitly asked
    const gifRequestMatch = cleaned.match(GIF_REQUEST_REGEX);
    if (gifRequestMatch) {
      const topic = gifRequestMatch[1]?.trim();
      const query = topic
        ? topic
        : VIBE_GIF_QUERIES[Math.floor(Math.random() * VIBE_GIF_QUERIES.length)];
      const gifUrl = await searchGif(query);
      if (gifUrl) {
        await message.reply(gifUrl); // Discord auto-embeds the GIF link
        return;
      }
      await message.reply(
        "Couldn't find a gif for that right now 😅 (or my gif key isn't set up yet)."
      );
      return;
    }

    // 4. Special case: joke requests. If the person explicitly asked for a
    // format ("in gif", "as text", etc.) honor that; otherwise 50/50.
    if (JOKE_REQUEST_REGEX.test(cleaned)) {
      const explicitlyWantsGif = /\b(in|as|via|with)\s*(a\s*)?gif\b/i.test(cleaned);
      const explicitlyWantsText =
        /\b(in|as)\s*(a\s*)?(text|words|writing)\b/i.test(cleaned);

      const wantsGif = explicitlyWantsText
        ? false
        : explicitlyWantsGif
        ? true
        : Math.random() < 0.5; // no preference stated — 50/50

      if (wantsGif) {
        // Try to pull out a specific topic, e.g. "mom joke" from
        // "mom joke in gif", "dark humor joke gif", etc. Filler words
        // (a/any/some/me/one) are ignored so we don't search for those.
        const topicMatch = cleaned.match(
          /\b(?!a\b|an\b|any\b|some\b|me\b|one\b)([a-z]+(?:\s[a-z]+)?)\s+jokes?\b/i
        );
        const topic = topicMatch?.[1]?.trim();

        const query = topic
          ? `${topic} joke gif` // e.g. "mom joke gif", searches Klipy for that specific topic
          : JOKE_GIF_QUERIES[Math.floor(Math.random() * JOKE_GIF_QUERIES.length)];

        const gifUrl = await searchGif(query);
        if (gifUrl) {
          await message.reply(gifUrl); // Discord auto-embeds the GIF link
          return;
        }
        // No gif found (or KLIPY_API_KEY not set). If they explicitly asked
        // for a gif, say so honestly instead of silently giving text anyway.
        if (explicitlyWantsGif) {
          await message.reply(
            topic
              ? `Couldn't find a "${topic}" gif right now 😅 — here's a joke in text instead:`
              : "Couldn't find a joke gif right now 😅 (or my gif key isn't set up) — here's one in text instead:"
          );
          // fall through to AI text reply below
        }
      }
    }

    // 5. Fallback: ask the AI for a real, context-aware reply
    if (isDM || isMentioned || saysWakeWord) {
      // Insulted directly? (ignore it if the message also tags someone else,
      // since then the insult is probably meant for them)
      const mentionsOthers = [...(message.mentions?.users?.values?.() ?? [])].some(
        (u) => u.id !== client.user?.id
      );
      const displayName = message.member?.displayName || message.author.username;
      const scoldOn = !!config.fun?.clapback;
      const isSlur = scoldOn && SLUR_REGEX.test(cleaned);
      // The owner is never scolded or roasted (see OWNER SHIELD in ai.js)
      const isIdentityInsult =
        scoldOn && !isSlur && !isVerifiedOwnerMsg && !mentionsOthers && IDENTITY_INSULT_REGEX.test(cleaned);
      const insulted =
        scoldOn &&
        !isSlur &&
        !isIdentityInsult &&
        !isVerifiedOwnerMsg &&
        !mentionsOthers &&
        INSULT_REGEX.test(cleaned);

      // Hateful slur, or an identity used as an insult: scold with a ready-made
      // line and skip the AI entirely (so the word is never echoed, the AI can't
      // answer "I can't help with that", and nothing is saved to chat history).
      if (isSlur || isIdentityInsult) {
        message._noMemory = true; // don't store hateful messages
        await message.reply(
          isSlur && isVerifiedOwnerMsg
            ? `I won't repeat that word, ${config.ownerName}, not even as a test 🌿`
            : scoldLine(isSlur ? "slur" : "identity", displayName)
        );
        return;
      }

      try {
        await message.channel.sendTyping();
        // Insulted -> get angry and clap back. Challenged -> argue back playfully.
        // Otherwise sometimes add a quick joke.
        const style = insulted
          ? "clapback"
          : config.fun?.banter && !isVerifiedOwnerMsg && BANTER_REGEX.test(cleaned)
          ? "banter"
          : Math.random() < (config.fun?.jokeChance ?? 0)
          ? "joke"
          : undefined;
        let aiReply = await generateReply(message.channel.id, cleaned, message.author.id, style, {
          typoTease: !insulted && Math.random() < (config.fun?.typoTeaseChance ?? 0),
          noHistory: insulted, // keep earlier chat out of the scolding
          userName: displayName,
        });
        // If the AI refused or gave a weak non-answer to an insult, use a ready-made angry line
        if (insulted && /\b(i'?m sorry,? but|i can'?t help|i cannot help|can'?t assist|can'?t comply|as an ai)\b/i.test(aiReply)) {
          aiReply = clapbackLine(displayName);
        }
        await message.reply(aiReply);

        // Angry reaction GIF after a clapback
        if (insulted && Math.random() < (config.fun?.clapbackGifChance ?? 0)) {
          const angryQueries = ["anime angry pout", "angry stomp reaction", "mad anime reaction"];
          const gifUrl = await searchGif(angryQueries[Math.floor(Math.random() * angryQueries.length)]);
          if (gifUrl) await message.channel.send(gifUrl);
        }

        // Small random chance to follow up with a vibe GIF, just to keep
        // normal conversation feeling lively (separate from the explicit
        // joke-request GIF logic above)
        if (Math.random() < VIBE_GIF_CHANCE) {
          const query =
            VIBE_GIF_QUERIES[Math.floor(Math.random() * VIBE_GIF_QUERIES.length)];
          const gifUrl = await searchGif(query);
          if (gifUrl) {
            await message.channel.send(gifUrl);
          }
        }
      } catch (aiErr) {
        console.error("AI reply failed:", aiErr);
        await message.reply(
          insulted
            ? clapbackLine(displayName) // still clap back even if the AI is down
            : "I glitched out trying to think of an answer 😅 try asking again in a sec."
        );
      }
    }
  } catch (err) {
    console.error("Error handling message:", err);
  }
});

client.once("ready", () => {
  console.log(`${config.botName} is online as ${client.user.tag}`);

  console.log(`${config.botName} is in ${client.guilds.cache.size} server(s):`);
  client.guilds.cache.forEach((guild) => {
    console.log(`- ${guild.name} (ID: ${guild.id}, ${guild.memberCount} members)`);
  });

  client.user.setPresence({
    status: "online",
    activities: [
      {
        name: config.statusText,
        type: ActivityType.Custom,
        state: config.statusText,
      },
    ],
  });
});

client.login(process.env.DISCORD_TOKEN);
