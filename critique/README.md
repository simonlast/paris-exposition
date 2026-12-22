# Climb and grow

The scene improves in two ways, and both can go on without end.

- **Climb.** Move a located photograph and its view in the scene closer together, by critique rounds. One agent criticises, another improves, and a third compares old and new without knowing which is which.
- **Grow.** Locate a photograph that we hold but have not placed, and add it to the set.

Simon asked for both on 22 December 2026, with about three rounds a photograph, once the large and obvious jobs are done.

## What to take next

- To climb, take the photograph with the most left to gain: how much it matters to the whole, times how far off it is. Skip one whose owner is rebuilding it.
- To grow, take new places and new directions first, with terms that let us show the picture. Skip near-copies of views we have.
- Spend most of the time climbing. Grow when a place has no photograph to judge it by, or when the top of the first list is taken.

| Page | What it holds |
|---|---|
| [What counts](rules.md) | What to ignore, which version we chose where photographs disagree, and how to grade |
| [Climb](climb.md) | All located photographs, the most left to gain first |
| [Grow](grow.md) | Photographs to locate, the most useful first |
| [Layout](layout.md) | The site from straight above beside the air photograph, with every offset in metres |
| [Walk](walk.md) | What breaks the illusion away from the photographs, with a link to each spot |
| `views/`, one page an owner | The record of each view: a small picture from every release that changed it, the verdicts, Simon's comments and what is next |
| `views.json`, `grow.json` | The lists behind those pages. Edit these, then run `npm run record` |

## One round

1. **Draw.** `node tools/matchScore.mjs <id> --size=1400 --out=.test/critique/<round>` with main merged in.
2. **Criticise.** Two or three fresh agents, who do not see each other's answers, each get the photograph, the current render, the critic's brief below and [what counts](rules.md), whole. Nothing else: the craft pages, the maker's reasoning, the scores and Simon's comments would tell them what to find. Keep what at least two of them name, and any single find that you can plainly see in the picture yourself.
3. **Improve.** The goal is a picture that is accurate and also makes you stop and look. The owner fixes the largest difference that is theirs, with the best method on the craft page. Differences that belong to another owner go to that owner.
4. **Judge.** `node tools/blind.mjs <photo> <old> <new> <folder>` makes two pictures, A and B, in random order. Another fresh agent, also with [what counts](rules.md), says which is closer to the photograph, which is the more beautiful picture, and why. The key stays out of its folder, in the file the tool names.
5. **Keep or drop.** The new version stays only if the judge picks it for accuracy or for beauty, and does not pick the old one for the other. Nothing else may get worse. A tie on both goes to the old version.
6. **Write.** Add the verdict to the view in `views.json` with its release, who judged (`round 1`), the grade of each part (`parts`), the rating of the whole (`off`), the finds and whether the new version was `kept`. Put the outcome in the log note, and any lesson about method on the craft page, wins and losses alike.

Stop after three rounds, or sooner when a round is lost or the critic finds nothing large. Then take the next photograph.

## The critic's brief

> The first picture is a photograph from 1925. The second is a computer reconstruction from the same place. Your job is to find what gives the reconstruction away.
>
> Read the page on what counts first, and stay inside it. Before you compare, look at the reconstruction alone and grade its beauty. Say what makes you want to look, or what stops you. Do not guess at what the photograph does not show.
>
> Look at both whole, then go through them in the same nine tiles, zoomed in. Compare what is missing, extra or blocking the view, shape and proportion, outlines, surfaces, plants and light. Then answer these five one by one, because they are easy to miss:
>
> 1. Joins: does any part float, cut into another, or meet it oddly?
> 2. Glass: is it there, does it reflect, and can you see depth behind it?
> 3. Gratings, railings and patterns: is it the same pattern, with the same number of parts?
> 4. Lettering and art: the same letters and the same picture, or a simple copy?
> 5. Materials: what would you say each large surface is made of, in each picture?
>
> Name the five differences that matter most, largest first. Then name the two changes that would do most to make it beautiful, using only what the photograph or the period supports. For each give: where it is in the picture, what the photograph shows, what the reconstruction shows, and what would have to change. Then say in one line what already holds up. Grade each part and the whole from 0 to 4 with the table on that page.
>
> Do not be kind, and do not soften anything. If something looks like a simple copy of a real work of art, say so.

## The judge's brief

> Read the page on what counts first, and stay inside it. The first picture is a photograph from 1925. A and B are two attempts to show the same place on its most beautiful day. Look at the whole and then zoom in. Answer two questions separately, each with A, B or no real difference, and the two reasons that decided it.
>
> 1. Which is more accurate to what the photograph shows?
> 2. Which would make someone stop and look? Judge light, colour, depth and richness of detail. The old plate's faded colour, grain and flat light are not the target.
>
> Say if either one is worse in some part, and if either shows something that the photograph does not support.

## At each release

Whoever publishes a release adds it to the record. It takes about ten minutes in a container, in two halves side by side.

```
node tools/matchScore.mjs --size=1400 --out=.test/record --shard=0/2 &
node tools/matchScore.mjs --size=1400 --out=.test/record --shard=1/2 & wait
npm run record -- release-9 --from=.test/record
```

Then draw the site from above and update [the layout check](layout.md), and [walk the site](#walking-the-site). Only views that the release changed get a new picture. If the pages conflict in a merge, take either side and run `npm run record`. `views.json` also takes Simon's comments on a view, under the release he saw.

## Walking the site

Simon, 22 December 2026: "We should make sure that we're not just optimizing for the photos, but also we're walking around and make sure it's all coherent. That could be like an extra QA step."

Run it on the live version straight after a release, so that it never holds one up. It takes about ten minutes to draw, in a checkout of the release.

```
node tools/walk.mjs jobs .test/walk release-10
node tools/locate.mjs .test/walk        # to go faster, split the files over three folders and run three
```

It draws 60 fixed stations at eye level, each along the path and at the nearest thing beside it, 10 random ones, and 3 climbs. `walk.json` holds the stations. Leave them alone, so that a fault can be seen to go away. `links.txt` in the folder has the address of every view on the live site.

1. Give the pictures to three or four fresh critics, a stretch each, with the brief below. They get no list of known faults.
2. Look at every find yourself. Drop what is not there, and join the ones with one cause.
3. Update [walk.md](walk.md): mark what was cured, add what is new, with its link, owner and rank. Send each owner their largest.
4. Run `node tools/entrances.mjs`. Every public room that is built must be reachable on foot from outside. Then look from the threshold, both ways. Bring [rooms and doors](../docs/places/interiors.md) up to date.
5. When a kind of fault keeps coming back and a script could see it, write a test for it.

> You are walking through a computer reconstruction of the 1925 Paris exposition. It should look like a real place on its most beautiful summer day, with nobody about. There is no photograph to compare with. Your job is to find whatever breaks the illusion.
>
> Look for things that float or sink into the ground, cut into each other, repeat, stand empty or unfinished, end abruptly, block a path, have the wrong size, show a hole or a hard edge in the ground, or look as if they came from a different scene than the thing beside them. Look at the joins: wall to ground, roof to wall, tree to soil. Look at the far end of each view, and at what fills the middle.
>
> For each find give the picture, where it is in it, what is wrong, and a rank: 1 stops you at once, 2 you notice when you look, 3 small. List one fault once, with every picture that shows it. Then name the three views that already look like a real place, and the three that look worst. Do not count missing people. Do not guess at history.

## Locating a photograph

1. **Guess.** Read the caption, then look for something with a known place: a roof, a lamp, a tower, a kerb. Note the guess and how sure you are.
2. **Compare.** If an existing view stands within a few metres and looks the same way, leave the photograph out and say so.
3. **Fit.** Follow [finding positions](../docs/places/positions.md#adding-a-photo-comparison). Tie the fit to at least one point measured from another source. `node tools/locate.mjs <folder>` draws trial cameras and gives the place in the scene behind every pixel, so matched points can be solved for the camera.
4. **Read the misses.** Points that will not line up usually mean that the scene is wrong. Send what you measured to the place's owner.
5. **Add it.** Put the camera in the survey file for that place, run `npm run sources`, and draw its first picture for the record. It then joins the climb.

## Does the critic see what Simon sees?

Tried on 22 December 2026 on three views of release 8 that Simon had commented on. The critics knew nothing of his comments.

| View | What Simon said | What the critic said unprompted |
|---|---|---|
| A47096S, Gant | Flat grass, paving without slabs, wrong roof on the left | All three. Also: things that block the right side, and light that is too flat |
| A45489, wine tower | Too much grey concrete, a curved window cut oddly into the wall, wrong grating, unrealistic foliage | Foliage, and grey, dead shade. Only hinted at the window, and missed the grating. Also: no gravel, a missing bench and a misplaced pergola |
| A45415, sculpture court | Painting lacks detail and looks dirty | Yes. Also: the wing beside the painting is the wrong building, and the big trees are missing |

So it finds most of what he sees and several large things nobody had listed. It is weak on openwork and on parts that cut into each other, and the brief now asks about both. One rating is only good to about a point: two critics gave A47096S 3 and 1.5. Trust the finds more than the number.

## Rules

- Use a new agent for each critique and each judgement. One that saw the last round defends it.
- Do not average critics who disagree. Look at the picture and decide.
- Outline scores catch regressions. They do not decide a round.
- Do not criticise a photograph while its owner is rebuilding it.
- Older reviews in [research/reviews](../research/reviews) used the same idea. [West](../research/reviews/west.md) is a good example.
