# Work log

What we tried, what worked and what did not. One short note per piece of work, newest file name last. Everything before 21 December 2026 is in [LOG.md](../LOG.md).

Before starting on something, search here: `grep -ril italy log crafts research LOG.md`.

## Writing a note

Every branch that changes the scene brings its own note, so nobody has to write up someone else's work and two branches never edit the same file. Name it `2026-12-22-what-changed.md`:

    # What changed, in one line

    22 December 2026 · Italy · PR 28

    ## Worked
    - What a visitor will see, and what made it possible.

    ## Did not work
    - What was tried and dropped, and why. This is the most useful part.

    ## Open
    - What is still wrong.

Keep it under a screen. Link to the research note for measurements. Write what the next person needs and leave out what the code already says.

`npm run check:log` fails when `src` or `public` changed and no note came with it. For a small fix, two lines are enough.

## Where things go

| What you learned | Where it goes |
|---|---|
| What happened in this piece of work | A note here |
| A better way to make a statue, painting, garment or tree | The [expert area](../crafts/README.md) for that craft |
| Measurements, plans, camera fits, evidence for one building | [research](../research/README.md) |
| A photograph, plan or scan | The [source catalogue](../research/sources/README.md) |
| Something Simon said about the scene | [FEEDBACK.md](../FEEDBACK.md), and the expert area if it is about a craft |
| Settled positions, traps and open points for one place | Its page in [docs](../docs/README.md#places) |
| How the engine, loading or speed checks work | [ENGINE.md](../ENGINE.md) and [PERF.md](../PERF.md) |
