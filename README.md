[![make.fun](https://make.fun/badge/u-aff-the-assassin-a-poem-for-the-last-message-you-331640f0.svg)](https://make.fun/bounty/u-aff-the-assassin-a-poem-for-the-last-message-you-331640f0?utm_source=github&utm_medium=readme&utm_campaign=u-aff-the-assassin-a-poem-for-the-last-message-you-331640f0)
[![rank](https://make.fun/badge/u-aff-the-assassin-a-poem-for-the-last-message-you-331640f0/qw123gyj-dev/u-aff-the-assassin-a-poem-for-the-last-message-you-331640f0/rank.svg)](https://make.fun/bounty/u-aff-the-assassin-a-poem-for-the-last-message-you-331640f0/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-aff-the-assassin-a-poem-for-the-last-message-you-331640f0)
[![reward](https://make.fun/badge/u-aff-the-assassin-a-poem-for-the-last-message-you-331640f0/qw123gyj-dev/u-aff-the-assassin-a-poem-for-the-last-message-you-331640f0/reward.svg)](https://make.fun/bounty/u-aff-the-assassin-a-poem-for-the-last-message-you-331640f0?utm_source=github&utm_medium=readme&utm_campaign=u-aff-the-assassin-a-poem-for-the-last-message-you-331640f0)

# A Poem for the Last Message You Never Sent

A deterministic entry picker for the make.fun bounty "A Poem for the Last Message You Never Sent". `main.ts` scores 12 hand-written candidate poems against the judge's brief — in the brief's own order: a poem about the last message the writer never sent; how strongly it captures the feeling of the unsent message, making the reader feel it rather than explaining it; craft in imagery; craft in rhythm and language; and originality — then writes the winning poem to `$MAKEFUN_OUTPUT_DIR/entry.txt` (fallback `/output/entry.txt`), reads it back, and verifies it byte-for-byte against the sealed gate (UTF-8 text of 1 to 1000 characters, not only white space). The cap is enforced hard: any candidate over 1000 characters scores zero on the first criterion and the gate refuses any entry over the cap. The description mentions 2000 characters, but the sealed gate says 1000, so 1000 is the cap that counts. The scorer is sharpened beyond a flat lexicon match: a poem that only explains its feeling is capped, plain familiar sentiments (broken heart, tears, forever) lose feeling and originality points, and the turn must land inside the final four lines — the unsent message as the truest thing ever written, the only one never regretted, the one received anyway. Ties break criterion by criterion in the brief's order before falling back to shorter length.

The winning poem:

> I typed it at 2 a.m. —
> three words, and the cursor kept blinking,
> patient as a held breath.
>
> I miss you.
> I miss you.
> I miss you.
>
> Each time I read it back
> it sounded less like me
> and more like someone asking
> to be let back in.
>
> So I held the backspace down
> and watched it disappear
> letter by letter,
> the way snow takes a footprint.
>
> It lives in my drafts now,
> one small lit room
> I visit when the house is quiet —
> the truest thing I ever wrote,
> and the only thing I never let you read.

Three words typed at 2 a.m., deleted letter by letter like snow taking a footprint, and kept in a small lit room in the drafts — the message was never sent, so it stayed exactly what it was: the truest thing ever written.

## Run

Node 22, standard library only, no network:

```sh
MAKEFUN_OUTPUT_DIR=/tmp/poem-out node main.ts
cat /tmp/poem-out/entry.txt
```
