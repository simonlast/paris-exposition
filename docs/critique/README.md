# Climb and grow

The scene improves in two ways, and both can go on without end.

- **Climb.** Move a located photograph and its view in the scene closer together, by critique rounds. One agent criticises, another improves, and a third compares old and new without knowing which is which.
- **Grow.** Locate a photograph that we hold but have not placed, and add it to the set.

Simon asked for both on 22 December 2026, with about three rounds a photograph, once the large and obvious jobs are done.

## One light everywhere

Simon, 26 December 2026: "remove the comparison image thing [...] instead of having localized light at time, just keep it global. So the image that we show is just like the same as the walk around, except obviously like a different like focal length or crop [...] And then we use that for comparison. Taking into account that the light and the shadows might be slightly different, and that's fine."

So a comparison is the walk itself, seen through the photograph's camera, in the sun of 9:30 on 21 June. No photograph gets an hour, weather or light of its own any more. A critic or judge never marks down another hour, another sky or a shadow that falls another way. Shapes, surfaces, detail, the colour of materials and whether it all looks real count as before.

## What to take next

- To climb, take the photograph with the most left to gain: how much it matters to the whole, times how far off it is. Skip one whose owner is rebuilding it.
- To grow, take new places and new directions first, with terms that let us show the picture. Skip near-copies of views we have.
- Spend most of the time climbing. Grow when a place has no photograph to judge it by, or when the top of the first list is taken.

| Page                                                                                       | What it holds                                                                                                                                   |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| [What counts](rules.md)                                                                    | What to ignore, which version we chose where photographs disagree, and how to grade                                                             |
| [Climb](climb.md)                                                                          | All located photographs, the most left to gain first                                                                                            |
| [Grow](grow.md)                                                                            | Photographs to locate, the most useful first                                                                                                    |
| [Layout](layout.md)                                                                        | The site from straight above beside the air photograph, with every offset in metres                                                             |
| [Walk](walk.md)                                                                            | What breaks the illusion away from the photographs, with a link to each spot                                                                    |
| [Critic](critic.md), [judge](judge.md)                                                     | The two briefs. Every thread uses them unchanged                                                                                                |
| [Five things that make a picture look real](five.md), [the same in the walk](five-walk.md) | Light, exposure, surfaces, shape and foliage, air and imperfection, each scored on its own on ten test views at every release that changes them |
| [Statues from every side](statues/README.md)                                               | The all-round check that every statue has to pass, and what fails now                                                                           |
| `details.json`                                                                             | The close-ups of each photograph, and what to walk up to                                                                                        |
| `views/`, one page an owner                                                                | The record of each view: a small picture from every release that changed it, the verdicts, Simon's comments and what is next                    |
| `views.json`, `grow.json`                                                                  | The lists behind those pages. Edit these, then run `npm run bake -- record`                                                                     |

## One round

1. **Draw.** List the details that matter for this photograph in `details.json`: lettering, art, statues, glass, railings, plants, joins and ground, and the main objects to walk up to. Then, with main merged in, `node tools/closeups.mjs .test/rounds/<release> <id>`. It cuts each detail from the largest scan we hold, draws the scene at the same crop in full resolution, and looks at the main objects from walking distance. `python3 tools/tones.py .test/rounds/<release>/<id>` then tells in a second how many stops our pale, middle and dark tones lie from the photograph: mend a whole stop before asking a judge. Then look at the same things [from every side](../looking.md#from-every-side): add `--around`. A gap found there counts like one found in the photograph.
2. **Criticise.** One fresh agent gets [the critic's brief](critic.md), [what counts](rules.md) and that folder. Check every find yourself against the close-ups, and drop what you cannot see.
   Then look at the same things [from every side](../looking.md#from-every-side): add `--around`. A gap found there counts like one found in the photograph.
3. **Improve.** The goal is a picture that is accurate and also makes you stop and look. The owner fixes the largest difference that is theirs, with the best method on the craft page. Differences that belong to another owner go to that owner.
4. **Judge.** Draw the new version, then `node tools/blind.mjs <old folder> <new folder> <folder>` lays out every close-up as photograph, A and B, in random order. Another fresh agent gets [the judge's brief](judge.md), [what counts](rules.md) and that folder. The key stays out of it, in the file the tool names.
5. **Keep or drop.** The new version stays only if the judge picks it for accuracy or for beauty, and does not pick the old one for the other. Nothing else may get worse. A tie on both goes to the old version.
6. **Write.** Bring the photograph's [note](../../notes/README.md) up to date: what still differs, what won and must not be lost. The critic and the judge never see it. Add the verdict to the view in `views.json` with its release, who judged (`round 1`), the grade of each part (`parts`), the rating of the whole (`off`), the finds, the close-ups that pass and fail (`close`) and whether the new version was `kept`. Put any lesson about method on the craft page, wins and losses alike.

Take the next photograph after three rounds, or sooner when a round is lost or the critic finds nothing large.

## When a photograph is done

All of these, after at least three rounds:

- The whole is 1 or less off, and so is beauty.
- A fresh critic finds nothing large.
- Nothing is cut off, open, blank or missing from any side or just outside the frame.
- No close-up or walking view looks plainly fake. One is enough to keep the photograph open.

## Fresh eyes

Simon, 22 December 2026: critics and judges "should be more pure subagents that are more adversarial", and "the critiquer actually zooms into the fine details and make sure things look extremely realistic and accurate". So every thread's final critic uses these two briefs, unchanged.

- Start each one new, never as a copy of yourself, and one at a time. Copy the pictures, the brief and `rules.md` into an empty folder outside the repository, and point it there.
- Give it nothing else: not the maker's reasoning, the scores, earlier finds, Simon's comments, or what you hope to hear.
- Critics and judges are the only subagents. Do the drawing, checking and writing yourself.

## At each release

Whoever publishes a release adds it to the record, best on a Mac, with `--gpu`.

```
node tools/matchScore.mjs --size=1400 --out=.test/record --gpu
npm run bake -- record release-9 --from=.test/record
```

With `--gpu` the tools draw as the site does, with Marquetry; `--old` draws in the way before it. In a container they draw in the way before, in two to nine minutes. `--new` draws there as the site does, but takes a quarter of an hour and more, and most of 16 GB. Whoever compares two releases draws both in the same way.

**Lettering missing from cloud pictures of releases 28 and 29.** The software renderer in our containers takes no texture longer than 8,192 pixels, and the shared lettering drawing had grown to 8,276. Pictures drawn there lack carved and painted lettering outside the bridge shops. Do not record that as a fault. Release 30 makes the drawing wider and shorter. Keep every shared texture at or below 8,192 pixels a side.

Then draw the site from above and update [the layout check](layout.md), and [walk the site](#walking-the-site). Only views that the release changed get a new picture. Last, the record names every changed view whose note nobody has read again, by owner. Tell them. If the pages conflict in a merge, take either side and run `npm run bake -- record`. `views.json` also takes Simon's comments on a view, under the release he saw.

## Walking the site

Simon, 22 December 2026: "We should make sure that we're not just optimizing for the photos, but also we're walking around and make sure it's all coherent. That could be like an extra QA step."

Run it on the live version straight after a release, so that it never holds one up. One container needs over an hour for it, so twelve hosted machines draw it in about 15 minutes. Not while the next release is being checked, which needs the same machines.

```
gh api -X POST repos/simonlast/paris-exposition/actions/workflows/walk.yml/dispatches -f ref=main -f 'inputs[release]=32'
```

The pictures are the run's artifacts, `route-0` to `route-11`. To draw a few views here: `node tools/walk.mjs jobs .test/walk release-32 0/12`, then `node tools/locate.mjs .test/walk --once`.

When a new building stands on a station, the walk moves it to the nearest open ground and says so. `node tools/walk.mjs mend` keeps the move in `walk.json` and adds stations on newly opened ground.

It draws the fixed stations at eye level, each along the path and at the nearest thing beside it, 10 random ones, and 3 climbs. `walk.json` holds the stations. Leave them alone, so that a fault can be seen to go away. `links.txt` in the folder has the address of every view on the live site.

1. Give the pictures to three or four fresh critics, a stretch each, with the brief below. They get no list of known faults.
2. Look at every find yourself. `node tools/whatIs.mjs links.txt walk-54-b:920,160` names what stands at a pixel, and where. Drop what is not there, and join the ones with one cause.
3. Look at the climbs, and at the site from above at 60, 120 and 300 m, for one question: does anything repeat? There must be no visible repeats from the air: no rows of equal spots, evenly spaced marks, square weave or stain that comes round again. Compare the ground with the air photographs of 24 May 1925.
4. Update [walk.md](walk.md): mark what was cured, add what is new, with its link, owner and rank. Send each owner their largest.
5. Run `node tools/entrances.mjs`. Every public room that is built must be reachable on foot from outside. Then look from the threshold, both ways. Bring [rooms and doors](../places/interiors.md) up to date.
6. Look for flicker, which no still picture shows. Run the workflow "Performance on a Mac GPU" with `measure` set to `restless` on the release. Three Macs share 727 stops: past every pavilion, along the route, through every room, just above every roof, and round from the air. Each scene point is followed from frame to frame at walking speed, in a picture as large as a visitor's. Rank by the worst small patch, never by the whole picture: a few flickering squares on a roof vanish in an average. Look at the `-strip` picture before you believe a score, because a pattern painted behind glass also scores. One run cannot take them all: start one with `only` set to `roof,air` and one with `place,route,turn,inside,photo`. To try a fix, name its stops in `only`, such as `roof-48,place-52`. Then list the causes in [restless.md](restless.md). `node tools/sharedPlanes.mjs x,y,z` names the faces that share a plane at a spot.
7. Run `node tools/roomWalls.mjs` after rooms or their light changed. It names every outer wall that takes the light of the room behind it and so turns black or brown.
8. When a kind of fault keeps coming back and a script could see it, write a test for it.

> You are walking through a computer reconstruction of the 1925 Paris exposition. It should look like a real place on its most beautiful summer day, with nobody about. There is no photograph to compare with. Your job is to find whatever breaks the illusion.
>
> Look for things that float or sink into the ground, cut into each other, repeat, stand empty or unfinished, end abruptly, block a path, have the wrong size, show a hole or a hard edge in the ground, or look as if they came from a different scene than the thing beside them. Look at the joins: wall to ground, roof to wall, tree to soil. Look at the far end of each view, and at what fills the middle.
>
> For each find give the picture, where it is in it, what is wrong, and a rank: 1 stops you at once, 2 you notice when you look, 3 small. List one fault once, with every picture that shows it. Then name the three views that already look like a real place, and the three that look worst. Do not count missing people. Do not guess at history.

## Locating a photograph

1. **Guess.** Read the caption, then look for something with a known place: a roof, a lamp, a tower, a kerb. Note the guess and how sure you are.
2. **Compare.** If an existing view stands within a few metres and looks the same way, leave the photograph out and say so.
3. **Fit.** Follow [finding positions](../places/positions.md#adding-a-photo-comparison). Tie the fit to at least one point measured from another source. `node tools/locate.mjs <folder>` draws trial cameras and gives the place in the scene behind every pixel, so matched points can be solved for the camera.
4. **Read the misses.** Points that will not line up usually mean that the scene is wrong. Send what you measured to the place's owner.
5. **Add it.** Put the camera in the survey file for that place, run `npm run bake -- sources`, and draw its first picture for the record. It then joins the climb.

## Does the critic see what Simon sees?

Tried on 22 December 2026 on three views of release 8 that Simon had commented on. The critics knew nothing of his comments.

| View                    | What Simon said                                                                                     | What the critic said unprompted                                                                                                            |
| ----------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| A47096S, Gant           | Flat grass, paving without slabs, wrong roof on the left                                            | All three. Also: things that block the right side, and light that is too flat                                                              |
| A45489, wine tower      | Too much grey concrete, a curved window cut oddly into the wall, wrong grating, unrealistic foliage | Foliage, and grey, dead shade. Only hinted at the window, and missed the grating. Also: no gravel, a missing bench and a misplaced pergola |
| A45415, sculpture court | Painting lacks detail and looks dirty                                                               | Yes. Also: the wing beside the painting is the wrong building, and the big trees are missing                                               |

So it finds most of what he sees and several large things nobody had listed. It is weak on openwork and on parts that cut into each other, and the brief now asks about both, in every close-up. One rating is only good to about a point: two critics gave A47096S 3 and 1.5. Trust the finds more than the number.

## Rules

- Use a new agent for each critique and each judgement. One that saw the last round defends it.
- A critic can be wrong. Look at the picture and decide.
- Outline scores catch regressions. They do not decide a round.
- Do not criticise a photograph while its owner is rebuilding it.
- Older reviews in [research/reviews](../../research/reviews) used the same idea. [West](../../research/reviews/west.md) is a good example.
