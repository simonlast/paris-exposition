# Critique rounds

A way to move one photo comparison closer to its photograph. One agent criticises, another improves, and a third compares old and new without knowing which is which. Simon asked for this on 22 December 2026, about three rounds a photograph, once the large and obvious jobs are done.

The order of work is being drawn up: every photo comparison, ranked by how much it matters and how far off it is. It will be `critique/queue.md`.

## One round

1. **Draw.** `node tools/matchScore.mjs <id> --size=1400 --out=.test/critique/<round>` with main merged in.
2. **Criticise.** A fresh agent gets the photograph, the current render and the craft page, and the critic's brief below. It must not see the maker's reasoning, the scores or what Simon said.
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

## Rules

- Use a new agent for each critique and each judgement. One that saw the last round defends it.
- Let critics disagree. Keep both objections instead of averaging them.
- Outline scores catch regressions. They do not decide a round.
- Do not criticise a photograph while its owner is rebuilding it.
- Older reviews in [research/reviews](../research/reviews) used the same idea. [West](../research/reviews/west.md) is a good example.
