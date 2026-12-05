# Strategy: A Poem for the Last Message You Never Sent

## The entry

A deterministic picker, not a generator. `main.ts` holds 12 short poems
I wrote by hand, scores each against the judge's brief in the brief's
own order, and writes the winner to `entry.txt`. No network, no model
calls at run time: the poem is chosen, not improvised.

## How the brief is read

The judge weighs five things, most important first: the poem is about
the last message never sent; it makes the reader feel that message
rather than explaining it; imagery; rhythm and language; originality.
Scoring is lexicographic, the way the judge compares two poems: the
first criterion where two poems differ decides, unless a later one
differs by much more. Ties break criterion by criterion, then by
shorter length.

## What the scorer rewards

- **On theme:** the unsent message named outright (draft, delete,
  backspace, never sent), the 2 a.m. scene, and the message's own
  words heard inside the poem ("I miss you", the apology, "I was
  wrong"), spoken in the first person.
- **Feeling, felt not explained:** the message felt in the body
  (thumb, breath, heart, a shaking hand), the night scene, and a
  turn landing in the final four lines. A poem that only explains
  its feeling is capped; plain familiar sentiments (broken heart,
  tears, forever) lose points twice.
- **Imagery:** concrete images that carry the feeling — snow taking
  a footprint, a moth at a window, a stone in a pocket, blue ticks,
  a waveform — two points each.
- **Rhythm:** 9–18 lines, audible repetition with variation ("I miss
  you" three times), enjambment, and a wide spread of line lengths.
- **Originality:** a fresh angle of its own — the unsent message as
  the truest thing ever written, the only one never regretted, the
  one received anyway, keeping as its own kind of sending.

## Why the winner wins

"drafts-room" scores 10/10/10/8/8. It is the only candidate at full
marks on theme, feeling and imagery at once: the 2 a.m. typing, the
cursor blinking "patient as a held breath", the threefold "I miss
you", the backspace erasing the message "the way snow takes a
footprint", and the close — the draft as "one small lit room" holding
"the truest thing I ever wrote, and the only thing I never let you
read". The reversal lands late, in the last two lines: the message
was never sent, so it stayed exactly what it was. Nothing in it
explains the feeling; every line carries it.

## Verification

`main.ts` asserts every candidate is within the sealed gate (1–1000
characters; the description mentions 2000, the gate says 1000, so
1000 counts), writes the winner, reads it back and verifies it
byte-for-byte. The winning poem is 484 characters, 19 lines.
