# Climb and grow

The scene improves in two ways, and both can go on without end.

- **Climb.** Move a located photograph and its view in the scene closer together, by critique rounds. One agent criticises, another improves, and a third compares old and new without knowing which is which.
- **Grow.** Locate a photograph that we hold but have not placed, and add it to the set.

Simon asked for both on 22 December 2026, with about three rounds a photograph, once the large and obvious jobs are done.

## What to take next

- To climb, take the photograph with the most left to gain: how much it matters to the whole, times how far off it is. Skip one whose owner is rebuilding it.
- To grow, take new places and new directions first, with terms that let us show the picture. Skip near-copies of views we have.
- Spend most of the time climbing. Grow when a place has no photograph to judge it by, or when the top of the first list is taken.

Both lists are being drawn up. They will sit beside this page, with a record of each view: its owner, a small picture from every release that changed it, the verdicts, Simon's comments and what comes next.

## One round

1. **Draw.** `node tools/matchScore.mjs <id> --size=1400 --out=.test/critique/<round>` with main merged in.
2. **Criticise.** A fresh agent gets the photograph, the current render and the critic's brief below, and nothing else. The craft pages, the maker's reasoning, the scores and Simon's comments would tell it what to find.
3. **Improve.** The owner fixes the largest difference that is theirs, with the best method on the craft page. Differences that belong to another owner go to that owner.
4. **Judge.** `node tools/blind.mjs <photo> <old> <new> <folder>` makes two pictures, A and B, in random order. Another fresh agent says which is closer to the photograph and why. The key stays out of its folder, in the file the tool names.
5. **Keep or drop.** The new version stays only if the judge picks it and nothing else got worse. A tie goes to the old version.
6. **Write.** Put the outcome in the log note, and any lesson about method on the craft page, wins and losses alike.

Stop after three rounds, or sooner when a round is lost or the critic finds nothing large. Then take the next photograph.

## The critic's brief

> The first picture is a photograph from 1925. The second is a computer reconstruction from the same place. Your job is to find what gives the reconstruction away.
>
> Look at both whole, then go through them in the same nine tiles, zoomed in. Compare: what is missing or extra; shape and proportion; outlines and sharpness; the texture and variation of each surface; glass and reflections; lettering; light and the softness of shadows; plants; colour.
>
> Do not count people, damage to the photographic plate, or grain. Do not guess at what the photograph does not show.
>
> Name the five differences that matter most, largest first. For each give: where it is in the picture, what the photograph shows, what the reconstruction shows, and what would have to change. Then say in one line what already holds up.
>
> Do not be kind, and do not soften anything. If something looks like a simple copy of a real work of art, say so.

## The judge's brief

> The first picture is a photograph from 1925. A and B are two attempts to reconstruct it. Which is closer to the photograph? Look at the whole and then zoom in. Answer A, B or no real difference, and give the two reasons that decided it. Say if either one is worse in some part.

## Locating a photograph

1. **Guess.** Read the caption, then look for something with a known place: a roof, a lamp, a tower, a kerb. Note the guess and how sure you are.
2. **Compare.** If an existing view stands within a few metres and looks the same way, leave the photograph out and say so.
3. **Fit.** Follow [finding positions](../docs/places/positions.md#adding-a-photo-comparison). Tie the fit to at least one point measured from another source.
4. **Read the misses.** Points that will not line up usually mean that the scene is wrong. Send what you measured to the place's owner.
5. **Add it.** Put the camera in the survey file for that place, run `npm run sources`, and draw its first picture for the record. It then joins the climb.

## Rules

- Use a new agent for each critique and each judgement. One that saw the last round defends it.
- Let critics disagree. Keep both objections instead of averaging them.
- Outline scores catch regressions. They do not decide a round.
- Do not criticise a photograph while its owner is rebuilding it.
- Older reviews in [research/reviews](../research/reviews) used the same idea. [West](../research/reviews/west.md) is a good example.
