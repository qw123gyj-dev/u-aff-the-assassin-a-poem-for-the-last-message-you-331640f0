/**
 * A Poem for the Last Message You Never Sent — deterministic entry picker.
 *
 * Bounty: build a program that writes ONE poem about the last message
 * the writer never sent — the text typed at 2 a.m. and deleted, the
 * apology that never left drafts, the "I miss you" that stayed unsent —
 * to /output/entry.txt. An AI judge compares poems two at a time and
 * keeps the stronger one, weighing (most important first):
 *
 *   1. The entry is a poem about the last message the writer never
 *      sent — anything off that theme loses to any poem on it.
 *   2. How strongly the poem captures the feeling of the unsent
 *      message, making the reader feel the message rather than
 *      explaining it.
 *   3. Craft in imagery: vivid, apt images that carry the feeling
 *      rather than decorate it.
 *   4. Craft in rhythm and language: line breaks, sound and word
 *      choice that make the poem feel controlled and alive.
 *   5. Originality: a fresh angle or phrasing, not a familiar
 *      sentiment stated plainly.
 *
 * Length for its own sake does not count.
 *
 * This program scores a hand-written field of candidate poems
 * against that brief, in the brief's own order, and writes the
 * winner to $MAKEFUN_OUTPUT_DIR/entry.txt (fallback /output).
 * It then reads the file back and verifies it byte-for-byte
 * against the sealed gate: UTF-8 text of 1 to 1000 characters,
 * not only white space.
 *
 * The cap is enforced hard, twice: a candidate over 1000
 * characters scores zero on the first criterion and can never
 * win, and the gate verification refuses to pass any entry over
 * the cap. Every candidate in the field below is within the cap
 * by construction, and the program asserts that at startup before
 * scoring anything. (The description mentions 2000 characters,
 * but the sealed gate says 1000, so 1000 is the cap that counts.)
 *
 * Scoring is deliberately lexicographic, mirroring the judge's
 * own instruction: "Go through the criteria in order, find the
 * first one where they differ, and let that decide unless a later
 * one differs by much more." Ties break criterion by criterion
 * in the brief's order, then by shorter length.
 *
 * Three sharpening rules sit on top of the flat rubric:
 *
 *   - A poem that explains the feeling instead of carrying it —
 *     flat statements of fear or regret with no image, no body,
 *     no scene — is capped on feeling. The message must be felt
 *     in the thumb, the breath, the dark room, not summarised.
 *   - Familiar sentiments stated plainly are docked twice:
 *     "broken heart", tears and "forever" lose feeling and
 *     originality points, because the brief names plain familiar
 *     sentiment as the thing to avoid.
 *   - The turn must land late. Each poem builds toward a reversal
 *     in its final lines — the unsent message as the truest one,
 *     the only one never regretted, the one received anyway —
 *     and a poem whose closing lines carry no turn scores lower
 *     on feeling and on originality alike.
 *
 * Node 22+, standard library only, no network. Deterministic: the
 * same candidates always produce the same winner.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** Hard cap from the sealed gate: at most 1000 characters. */
const MAX_CHARS = 1000;

/* ------------------------------------------------------------------ */
/* Candidates                                                          */
/* ------------------------------------------------------------------ */

/**
 * One hand-written candidate poem. `id` is stable so the report
 * and any later audit can name a poem without reprinting it.
 * `text` is the poem exactly as it would appear in entry.txt —
 * line breaks included, no trailing newline, no setup, no
 * explanation.
 */
interface Candidate {
  id: string;
  text: string;
}

const CANDIDATES: Candidate[] = [
  {
    id: "drafts-room",
    text: `I typed it at 2 a.m. —
three words, and the cursor kept blinking,
patient as a held breath.

I miss you.
I miss you.
I miss you.

Each time I read it back
it sounded less like me
and more like someone asking
to be let back in.

So I held the backspace down
and watched it disappear
letter by letter,
the way snow takes a footprint.

It lives in my drafts now,
one small lit room
I visit when the house is quiet —
the truest thing I ever wrote,
and the only thing I never let you read.`,
  },
  {
    id: "apology-stone",
    text: `Sorry sat in my drafts so long
it grew a stone around it.
I carried it in my pocket
for a year, smooth from touching.

At 2 a.m. I took it out,
turned it over in my hand,
and put it back.

Some apologies are not for sending.
They are for carrying —
until the hand that holds them
learns to let go.`,
  },
  {
    id: "cursor-heartbeat",
    text: `Two in the morning. The phone glows.
I type I miss you and delete it.
I type it again, slower,
as if slow makes it truer.

The cursor blinks.
A small square heart,
beating in the dark,
waiting for a thumb brave enough.

I am not that thumb.
I lock the screen.
The words stay where I put them —
unsent, unanswered, and mine,
the only message I never had to regret.`,
  },
  {
    id: "haiku-sequence",
    text: `Two a.m. glow —
three words typed, then erased,
the dark keeps them all.

My thumb hovers long
over send; the screen goes black.
Morning takes the rest.

The draft still waits there,
a letter I wrote to you
and only I read.`,
  },
  {
    id: "ghost-message",
    text: `Every night it types itself:
the message I never sent.
I can hear the keys in the dark,
small clicks, like a moth at a window.

It knows the words by heart.
It has had years to learn them.
It only wants one thing —
to cross the room and be read.

But my thumb stays home.
The message stays a ghost,
haunting the one address
it was never allowed to reach:
yours.`,
  },
  {
    id: "unsent-stays-true",
    text: `A sent message gets an answer.
An answer edits it.
It becomes a negotiation,
a thread, a compromise —
until no one remembers
what it meant at 2 a.m.

So I never sent it.
It stayed exactly what it was:
I miss you, whole and unanswered,
three words no reply could shrink.
The only honest thing I ever wrote
is the one nobody ever read.`,
  },
  {
    id: "read-receipts",
    text: `I watched the read receipts
on every message I did send —
delivered, read, 2:04 a.m. —
and learned what silence costs.

So this one I kept.
No blue ticks. No seen.
Just three words in a draft,
warm as a kept secret,
where no one can leave them
on read.`,
  },
  {
    id: "envelope-drawer",
    text: `I wrote it on paper first,
folded it into an envelope,
and never bought the stamp.
The letter lived in a drawer
for three winters.

At 2 a.m. I typed it instead,
thumb shaking over send —
and the phone, like the drawer,
kept it safe from ever arriving.

Some messages are not lost.
They are kept.
And keeping is its own kind of sending:
to yourself, every night, night after night.`,
  },
  {
    id: "voice-note",
    text: `I recorded it once, as a voice note —
my voice, small, at 2 a.m.,
saying your name like a question.
I played it back and deleted it
before the waveform finished.
Even my own voice
sounded like a stranger asking
to come home.
So I typed it instead.
Then I deleted that too.
The message I never sent
is the only one that ever sounded like me.`,
  },
  {
    id: "received-anyway",
    text: `It never left my phone.
It never crossed the dark.
It never reached your screen,
your morning, your hands.

And yet — every time I see your name,
something in me answers,
soft, immediate, unthinking.
The message was never sent.
It was received anyway:
by the only heart that kept it.`,
  },
  {
    id: "two-am-truth",
    text: `2 a.m. I typed it.
2:01 I deleted it.
2:02 I typed it again,
because the truth doesn't care
how many times you erase it.
At 2:03 the screen went dark
and the message stayed —
unsent, unfinished, and completely mine.
You never read it.
But I have. A hundred times.
Maybe the message was never for you.
Maybe it was the first honest thing
I ever said to myself.`,
  },
  {
    id: "apology-edits",
    text: `The apology sat in my drafts for a year,
growing polite with every edit.
Sorry became sorry if I hurt you
became hope you're doing well —
each version smaller, safer,
further from the truth.

At 2 a.m. I typed the real one:
I was wrong. I knew it then.
My thumb hovered over send
until the screen went dark.

Some messages are not sent
because they are too late,
and some because they are finally honest,
and honesty, unsent, weighs nothing
until you carry it a year.`,
  },
];

/** Character count, counting code points, not UTF-16 units. */
function charLength(text: string): number {
  return [...text].length;
}

/** Word count, splitting on whitespace. */
function wordCount(text: string): number {
  return wordsOf(text).length;
}

/**
 * Refuse to score at all if any candidate breaks the cap. The gate
 * would reject it anyway; failing here, loudly, keeps a too-long
 * poem from ever being picked by a scorer bug.
 */
function assertAllWithinCaps(): void {
  for (const c of CANDIDATES) {
    const len = charLength(c.text);
    if (len > MAX_CHARS) {
      throw new Error(
        `candidate ${c.id} is ${len} characters, over the ${MAX_CHARS} cap`,
      );
    }
    if (c.text.trim().length === 0) {
      throw new Error(`candidate ${c.id} is only whitespace`);
    }
    if (c.text.endsWith("\n")) {
      throw new Error(`candidate ${c.id} ends with a newline`);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Text features                                                       */
/* ------------------------------------------------------------------ */

/** Split a poem into words on whitespace, dropping empties. */
function wordsOf(text: string): string[] {
  return text.split(/\s+/).filter((w) => w.length > 0);
}

/** Split a poem into its lines. */
function linesOf(text: string): string[] {
  return text.split("\n");
}

/**
 * Lower-cased words, tokenised on anything that is not a letter
 * or a digit, with possessives dropped.
 */
function cleanWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/'s\b/g, "")
    .replace(/'d\b/g, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 0);
}

/**
 * True when any of the given needles appears in the haystack.
 * A needle of one word matches a whole word only, plurals
 * included — "draft" matches "drafts", "send" matches "sends" —
 * so a poem is not docked for the number its nouns happen to
 * be in. A needle of several words matches as a phrase,
 * punctuation aside.
 */
function containsAny(haystack: string, needles: string[]): boolean {
  const lower = haystack.toLowerCase();
  const words = new Set(cleanWords(haystack));
  return needles.some((n) =>
    n.includes(" ") || /[^a-z0-9]/.test(n)
      ? lower.includes(n)
      : words.has(n) || words.has(n + "s") || words.has(n + "es"),
  );
}

/** The last `n` lines of the poem, joined back into a string. */
function tailLines(text: string, n: number): string {
  return linesOf(text).slice(-n).join("\n").toLowerCase();
}

/**
 * Markers of the unsent message itself: the draft, the delete,
 * the message that never left. A poem with none of these could
 * be about any late-night sadness, not the message never sent.
 */
const UNSENT_MARKERS = [
  "never sent",
  "unsent",
  "draft",
  "delete",
  "deleted",
  "backspace",
  "never let you read",
  "nobody ever read",
  "never read it",
  "only i read",
  "typed",
  "send",
];

/** Distinct unsent markers present in the poem. */
function unsentMarkers(text: string): string[] {
  return UNSENT_MARKERS.filter((m) => containsAny(text, [m]));
}

/**
 * Markers of the 2 a.m. scene: the hour, the night, the dark,
 * the glowing phone. The brief's own scene is the text typed
 * at 2 a.m. and deleted.
 */
const NIGHT_MARKERS = [
  "2 a.m.",
  "2:0",
  "night",
  "dark",
  "morning",
  "screen went dark",
  "house is quiet",
];

/** True when the poem sets its scene at night. */
function hasNight(text: string): boolean {
  return containsAny(text, NIGHT_MARKERS);
}

/** True when the poem speaks in the first person. */
function isFirstPerson(text: string): boolean {
  const words = new Set(cleanWords(text));
  return words.has("i") || words.has("my");
}

/**
 * The message's own content, quoted or typed inside the poem:
 * "I miss you", the apology, "I was wrong". A poem that never
 * lets the reader hear the message itself is writing around it.
 */
const MESSAGE_CONTENT = ["i miss you", "sorry", "i was wrong", "your name"];

/** True when the poem lets the reader hear the unsent message. */
function hearsMessage(text: string): boolean {
  return containsAny(text, MESSAGE_CONTENT);
}

/**
 * The body feeling the message: thumb, breath, heart, hands,
 * the pocket that carries it. The feeling has to be felt in the
 * body, not summarised from outside it.
 */
const BODY_WORDS = [
  "thumb",
  "breath",
  "heart",
  "hands",
  "hand",
  "pocket",
  "throat",
  "eyes",
  "shaking",
];

/** True when the poem feels the message in the body. */
function feelsInBody(text: string): boolean {
  return containsAny(text, BODY_WORDS);
}

/**
 * Words that carry the reversal — the turn that re-frames the
 * unsent message in the closing lines. A turn only counts when
 * it lands late: in the final four lines, otherwise the poem
 * peaks early and then keeps explaining.
 */
const TURN_WORDS = [
  "so i",
  "and yet",
  "but my",
  "until",
  "the only",
  "maybe",
  "some messages are not",
];

/** True when a turn word appears inside the last four lines. */
function hasLateTurn(text: string): boolean {
  return containsAny(tailLines(text, 4), TURN_WORDS);
}

/**
 * Familiar sentiments stated plainly — the brief's own warning.
 * "Broken heart", tears and "forever" are the plain sentiment
 * the judge has already heard; a poem built on one of them is
 * stating the feeling instead of carrying it.
 */
const CLICHES = ["broken heart", "tears", "forever", "cry"];

/** True when the poem leans on a plain familiar sentiment. */
function usesCliche(text: string): boolean {
  return containsAny(text, CLICHES);
}

/**
 * Concrete images that carry the feeling: snow taking a
 * footprint, a moth at a window, a stone in a pocket, a drawer,
 * an envelope, blue ticks, a waveform. A poem scores imagery
 * for the images it actually carries, not for gesturing at
 * sadness in the abstract.
 */
const IMAGES = [
  "snow",
  "footprint",
  "moth",
  "window",
  "stone",
  "pocket",
  "drawer",
  "envelope",
  "stamp",
  "blue ticks",
  "waveform",
  "cursor",
  "held breath",
  "small lit room",
  "ghost",
  "thread",
  "keys",
  "screen",
  "letter",
  "winters",
  "stranger",
  "negotiation",
  "compromise",
];

/** Distinct concrete images present in the poem. */
function images(text: string): string[] {
  return IMAGES.filter((d) => containsAny(text, [d]));
}

/**
 * A fresh angle — the turn that makes the poem the reader's own
 * discovery rather than a familiar sentiment: the unsent message
 * as the truest one, the only one never regretted, the one
 * received anyway, keeping as its own kind of sending, the
 * message as a ghost, the sent message as a negotiation.
 */
const FRESH_ANGLES = [
  "truest thing",
  "never had to regret",
  "only honest",
  "keeping is its own kind of sending",
  "received anyway",
  "ghost",
  "negotiation",
  "first honest thing",
  "completely mine",
  "small lit room",
  "weighs nothing",
  "only one that ever sounded like me",
  "learns to let go",
];

/** Distinct fresh angles present in the poem. */
function freshAngles(text: string): string[] {
  return FRESH_ANGLES.filter((d) => containsAny(text, [d]));
}

/**
 * True when some non-empty line repeats — anaphora, the device
 * the strongest poems here use: "I miss you" three times, "It
 * never left / never crossed / never reached", "2 a.m. I typed /
 * 2:01 I deleted". Repetition with variation is rhythm you can
 * hear.
 */
function hasRepetition(text: string): boolean {
  const lines = linesOf(text)
    .map((l) => l.trim().toLowerCase())
    .filter((l) => l.length > 3);
  const seen = new Set<string>();
  for (const l of lines) {
    if (seen.has(l)) return true;
    seen.add(l);
  }
  // A repeated phrase across lines also counts: "i miss you" x3.
  const lower = text.toLowerCase();
  for (const phrase of ["i miss you", "it never", "some messages are not"]) {
    if (lower.split(phrase).length - 1 >= 2) return true;
  }
  return false;
}

/**
 * Lines that run on without terminal punctuation — enjambment,
 * the line break doing work instead of the full stop. Three or
 * more such lines means the breaks are carrying the rhythm.
 */
function enjambedLines(text: string): number {
  return linesOf(text).filter((l) => {
    const t = l.trim();
    return t.length > 0 && !/[.!?,;:—-]$/.test(t);
  }).length;
}

/** Longest and shortest non-empty line lengths, in characters. */
function lineLengthSpread(text: string): number {
  const lens = linesOf(text)
    .map((l) => l.trim().length)
    .filter((n) => n > 0);
  return Math.max(...lens) - Math.min(...lens);
}

/* ------------------------------------------------------------------ */
/* Criterion scores (0–10 each, brief order)                           */
/* ------------------------------------------------------------------ */

interface Scores {
  /** C1: a poem about the last message the writer never sent. */
  onTheme: number;
  /** C2: how strongly it captures the feeling, felt not explained. */
  feeling: number;
  /** C3: craft in imagery. */
  imagery: number;
  /** C4: craft in rhythm and language. */
  rhythm: number;
  /** C5: originality. */
  fresh: number;
}

/**
 * C1 — On theme. Four points for naming the unsent message at
 * all, two more for the 2 a.m. night scene, two for letting the
 * reader hear the message's own words, one for speaking in the
 * first person. A poem over the cap scores zero and can never
 * win. A poem with no unsent marker is not a poem about the
 * unsent message, however pretty it might be.
 */
function scoreOnTheme(c: Candidate): number {
  if (charLength(c.text) > MAX_CHARS) return 0;
  const markers = unsentMarkers(c.text);
  let score = markers.length > 0 ? 4 : 0;
  if (markers.length >= 3) score += 1;
  if (hasNight(c.text)) score += 2;
  if (hearsMessage(c.text)) score += 2;
  if (isFirstPerson(c.text)) score += 1;
  return Math.min(10, score);
}

/**
 * C2 — The feeling. A poem that only explains its feeling —
 * flat statements of fear or regret with no image, no body and
 * no scene — is capped at 4: it has a summary, not a feeling.
 * Full marks need the message heard, the body feeling it, the
 * night scene, and a turn landing in the final four lines.
 * A plain familiar sentiment costs 3: it states the feeling
 * instead of carrying it.
 */
function scoreFeeling(c: Candidate): number {
  let score = 2; // every on-theme poem gets a base for trying
  if (hearsMessage(c.text)) score += 2;
  if (feelsInBody(c.text)) score += 2;
  if (hasNight(c.text)) score += 1;
  if (hasLateTurn(c.text)) score += 2;
  if (freshAngles(c.text).length > 0) score += 1;
  if (usesCliche(c.text)) score -= 3;
  const onlyExplains =
    !feelsInBody(c.text) && images(c.text).length === 0 && !hasNight(c.text);
  if (onlyExplains) score = Math.min(score, 4);
  return Math.max(0, Math.min(10, score));
}

/**
 * C3 — Imagery. Two points per distinct concrete image, up to
 * the cap, starting from a base of 2: a poem with no image of
 * its own is decorating sadness, not carrying it.
 */
function scoreImagery(c: Candidate): number {
  const n = images(c.text).length;
  return Math.min(10, 2 + 2 * n);
}

/**
 * C4 — Rhythm and language. The line count band 9–18 earns 3
 * (shorter rarely holds a whole poem, longer rarely stays
 * controlled); audible repetition earns 2; three or more
 * enjambed lines earn 2; a wide spread of line lengths earns
 * 2 — short lines landing after long ones is the rhythm of a
 * poem thinking aloud. Base 1.
 */
function scoreRhythm(c: Candidate): number {
  const lines = linesOf(c.text).filter((l) => l.trim().length > 0).length;
  let score = 1;
  if (lines >= 9 && lines <= 18) score += 3;
  else if (lines >= 6) score += 1;
  if (hasRepetition(c.text)) score += 2;
  if (enjambedLines(c.text) >= 3) score += 2;
  if (lineLengthSpread(c.text) >= 25) score += 2;
  return Math.min(10, score);
}

/**
 * C5 — Originality. Full marks for a poem built on its own
 * angle, not on a sentiment the reader has already heard. A
 * plain familiar sentiment costs 3 here as well as on feeling:
 * it is precisely the familiar sentiment stated plainly the
 * brief says to avoid. A poem with no fresh angle of its own
 * loses 2: it may be clean, but it is not new.
 */
function scoreFresh(c: Candidate): number {
  let score = 4 + 2 * freshAngles(c.text).length;
  if (usesCliche(c.text)) score -= 3;
  if (freshAngles(c.text).length === 0) score -= 2;
  return Math.max(0, Math.min(10, score));
}

/** Score a candidate on all five criteria, in the brief's order. */
function scoreCandidate(c: Candidate): Scores {
  return {
    onTheme: scoreOnTheme(c),
    feeling: scoreFeeling(c),
    imagery: scoreImagery(c),
    rhythm: scoreRhythm(c),
    fresh: scoreFresh(c),
  };
}

/* ------------------------------------------------------------------ */
/* Winner selection                                                    */
/* ------------------------------------------------------------------ */

/**
 * Compare two scored candidates the way the judge compares two
 * poems: criterion by criterion in the brief's order, first
 * difference decides. Only when all five criteria tie does the
 * shorter poem win.
 */
function compareScored(
  a: { candidate: Candidate; scores: Scores },
  b: { candidate: Candidate; scores: Scores },
): number {
  const order: (keyof Scores)[] = [
    "onTheme",
    "feeling",
    "imagery",
    "rhythm",
    "fresh",
  ];
  for (const key of order) {
    if (a.scores[key] !== b.scores[key]) return b.scores[key] - a.scores[key];
  }
  const lenA = charLength(a.candidate.text);
  const lenB = charLength(b.candidate.text);
  if (lenA !== lenB) return lenA - lenB;
  return a.candidate.id.localeCompare(b.candidate.id);
}

/** Score every candidate, sort best first, and return the ranking. */
function rankCandidates(): { candidate: Candidate; scores: Scores }[] {
  const scored = CANDIDATES.map((candidate) => ({
    candidate,
    scores: scoreCandidate(candidate),
  }));
  scored.sort(compareScored);
  return scored;
}

/* ------------------------------------------------------------------ */
/* Gate verification                                                   */
/* ------------------------------------------------------------------ */

interface GateResult {
  lengthChars: number;
  lengthBytes: number;
  validUtf8: boolean;
  notOnlyWhitespace: boolean;
  withinCaps: boolean;
  passed: boolean;
}

/**
 * Verify the written file byte-for-byte against the sealed gate:
 * UTF-8 text of 1 to 1000 characters, not only white space. The
 * entry is written with no trailing newline, so the file content
 * must equal the winner text exactly.
 */
function verifyGate(filePath: string, expectedText: string): GateResult {
  const bytes = readFileSync(filePath);
  // Strict UTF-8 decode: throws on invalid sequences, so a bad
  // file fails loudly instead of silently replacing characters.
  const decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  const lengthChars = [...decoded].length;
  const result: GateResult = {
    lengthChars,
    lengthBytes: bytes.length,
    validUtf8: true,
    notOnlyWhitespace: decoded.trim().length > 0,
    withinCaps: lengthChars >= 1 && lengthChars <= MAX_CHARS,
    passed: false,
  };
  result.passed =
    result.validUtf8 && result.notOnlyWhitespace && result.withinCaps && decoded === expectedText;
  return result;
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */

function main(): void {
  // Fail loudly before scoring if any candidate breaks the cap.
  assertAllWithinCaps();

  const ranked = rankCandidates();

  console.log("Candidate ranking (criteria in the judge's order):");
  console.log("id                  C1 C2 C3 C4 C5  chars lines");
  for (const { candidate, scores } of ranked) {
    const chars = charLength(candidate.text);
    const lines = linesOf(candidate.text).filter((l) => l.trim().length > 0).length;
    console.log(
      `${candidate.id.padEnd(19)} ${scores.onTheme}  ${scores.feeling}  ` +
        `${scores.imagery}  ${scores.rhythm}  ${scores.fresh}  ` +
        `${String(chars).padStart(5)} ${String(lines).padStart(5)}`,
    );
  }

  const winner = ranked[0];
  console.log("");
  console.log(`Winner: ${winner.candidate.id}`);
  console.log(`Scores: onTheme=${winner.scores.onTheme} feeling=${winner.scores.feeling} ` +
    `imagery=${winner.scores.imagery} rhythm=${winner.scores.rhythm} ` +
    `fresh=${winner.scores.fresh}`);
  console.log("Poem:");
  console.log(winner.candidate.text);

  // The output directory is the harness's $MAKEFUN_OUTPUT_DIR; the
  // documented fallback is /output.
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, winner.candidate.text, "utf8");
  console.log(`Wrote ${outPath}`);

  // Read it back and verify byte-for-byte against every gate.
  const gate = verifyGate(outPath, winner.candidate.text);
  console.log(
    `Gate: chars=${gate.lengthChars} bytes=${gate.lengthBytes} ` +
      `validUtf8=${gate.validUtf8} ` +
      `notOnlyWhitespace=${gate.notOnlyWhitespace} withinCaps=${gate.withinCaps} ` +
      `passed=${gate.passed}`,
  );
  if (!gate.passed) {
    console.error("GATE FAILED: entry.txt does not satisfy every gate.");
    process.exit(1);
  }
  console.log("Gate passed: entry is valid.");
}

main();
