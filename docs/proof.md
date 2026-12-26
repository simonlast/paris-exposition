# Proving that one version is better

Marquetry is the name of the new renderer core, switched on with `?core=new`. Its scores are kept in the [benchmark](bench.md).

Simon, 22 December 2026, about the new renderer: "You should be able to prove it's superior with basically no perceptual" trade-offs. This is how. It compares any two versions of the scene and knows nothing about how they draw.

    node tools/proof.mjs speed --old=36675529 --new=911b34e1
    node tools/proof.mjs looks --old=main --new='main?core=new'
    node tools/proof.mjs scale --old=main --new='main?core=new'

A version is a commit, then switches in the address (`?core=new`), then switches of the renderer's test observer (`+apart`). Run it on a real graphics card with the workflow "Performance on a Mac GPU": set `proof`, `old` and `new`, and put anything else in `extra`, for example `--only=garden,gallery --minutes=40`. In a container it draws in software, which only shows that the tool works.

## Speed

Each version is built as it would be published. It is opened alone in a new browser, shown ten still views and six flights, and closed. The visits go old, new, new, old, so a machine that slows down harms both alike. Every frame is timed until the card has finished it.

- **99% range** is where the true ratio lies, judged from pairs of neighbouring visits. "New is lower" needs the whole range below 1. "Not shown" means just that, not that they are equal.
- **Same version twice** is how much two neighbouring visits of one version differ. A difference near it means little.
- The number of visits follows from `--minutes`. It is never stopped when the result looks good.
- "Own code" is the time until our script has handed the frame over. "Slowest frames" is the mean of the slowest twentieth of a flight.

The hosted Mac is a virtual M1. Its ratios say something about Simon's M5, its milliseconds do not.

- To time a material, name a close view in `--only`, such as `sevres-marble` or `polish-floor`. They are listed as `close` in [views.mjs](../tools/proof/views.mjs); add yours.

## Load

`node tools/proof.mjs load` opens each version again and again in new browsers and does nothing else. It reports a first visit, a second visit in the same browser, the download, and each stage of the opening. Files come from the same machine, so the network is not counted.

## Looks

The slow reference is the mean of 64 pictures of a view, each moved by a part of a pixel, with shapes four times finer than needed and nothing blended from earlier frames. The old way of drawing makes it. Two commits that hold different things each get a reference of their own, so compare how far each is from its own.

- **Difference** is [FLIP](https://research.nvidia.com/publication/2020-07_flip-difference-evaluator-alternating-images), for a 13-inch screen at half a metre. Ours gives the same numbers as NVIDIA's program to within 0.001. Look at the worst patch first. A mean hides one broken window.
- **Flicker** is change from frame to frame that the reference does not make. Read it from the movements named "slowly", less than a pixel a frame. At full speed a wrong shape that moves across the screen counts too.
- `zoom-<view>.png` holds the place where the versions differ most, five times enlarged: old, new, reference. The sheets in `blind/` have the reference in the middle and a version on each side. Tell the judge that, or cut the middle out: a judge who took the middle for a version spoiled two judgings.

The reference is not perfect. It keeps the texture sharpness of an ordinary frame, and grass on lawns only follows its own distance rule. The report lists any rule that no longer found its line in the source ([patch.mjs](../tools/proof/patch.mjs)).

## Scale

Cuts every triangle into 4, 9 or 25 before the renderer sees it and moves each new corner by up to 2 mm, so the pieces are really different shapes. `--near=x,z,metres` does it only around one place. The step where a version no longer opens is a result, too.

## What a renderer has to offer

- `world(canvas, , , opening)` in `src/app/world.ts` that returns `draw(view, milliseconds)`.
- The line `drawAlike(scene)` after everything is in the scene. Finer shapes go in just before it.
- If the picture goes on improving after it opens, a promise from `draw.settled()`. Looks and speed are measured after it, and the wait is reported.
- A drawn picture that can be read from the canvas in the same task as `draw`.

## Where a frame goes

`node tools/proof.mjs cost --old=2afa05e1 --new='2afa05e1?core=new' --bench --only=map,river --gpu` takes one kind of work away at a time and times what is left: hardly any pixels, no draws. The differences are the parts of the frame and add up to the whole of it. Data is sent twice instead of not at all, because leaving it out would spoil the scene. On top of that it leaves out one pass at a time, and swaps the large pictures for a dot, which shows whether they fit in the card's memory.

Draws and their triangles stay one part. Cutting every draw down to one triangle was tried and took longer than drawing all of them, because the driver prepares a list of corners anew when its length changes.

All of it is measured in turn on one page, in a new order every round, so this is far steadier than two visits. Where a version can draw both ways (`renderProbe.plain`), `--together` lets both take turns on that page every few seconds, and says how much longer the new one takes. A movement in `--only`, such as `rise`, lists its longest frame and what our own code did in it. It works on the calls to WebGL and needs nothing from the renderer. `node tools/bench.mjs --add=<folder>` puts the bars on the benchmark page.

`--at='fabert:-127,438,1.62,-166;constantine:108,236,1.62,15'` takes places of your own instead: name, then x, z, height and yaw as in the site's address, and pitch if needed.

## A walk through the fair

`node tools/proof.mjs roam --new=<commit> --gpu` walks past every open place, 12 km at 8 m a second in some 25 minutes, and looks to all sides. It writes down every frame and names the slowest squares of 24 m, each with an address to open there. `--from` and `--to` take a part of the way, in metres. A frame comes when the screen asks for one, so nothing is faster than the screen. Run it before each batch of a release: no square may become slower.

`node tools/proof.mjs arriving --new=<commit> --gpu` says how much a visitor sees arriving. It flies over the fair at 40 m a second and walks at 8, always the same way, keeps a picture each half second, then goes back to each of them, waits until everything is there and counts the dots that differ. The same count between two whole pictures is the floor: less than that means nothing. The worst four are kept side by side. Then it leaps to eight places and counts the seconds until the picture stays. Files come from the same machine, so the network has no part in it. Targets: nothing above the floor, and half a second. `--part=flight,walk,leaps` takes some of it.

## The stretch

`node tools/proof/stretch.mjs --url=https://simonlast.org/paris-exposition/ --name=<release>` measures the bars Simon
approved on 26 December 2026 as a visitor meets them: the published site, 1512 x 982 at two dots a point, one line of
100 Mbit/s for the page and its workers together, no switch in the address. It reads the film of what the page shows and nothing of its
insides, so it works with every release. `--only=photos,walk` and `--some=3` make it shorter.

- `visit`: seconds until the poster can be clicked with a new profile (`ready`), and until the scene stands and one can walk (`walks`), with the MB
  that came until then by kind and every file in `visit.json`. macOS keeps the programs a computer has made
  before, so a new computer takes longer (docs/history/log/2025-12-25-what-a-first-visit-waits-for.md tells how much: 15 instead of 9 s).
- `photos` opens the 20 photographs of `tools/proof/stretch.json` one after the other, drawn by lot, and then all again. `places` leaps to
  the same cameras in the walk. `complete` is when no more than 2 % of the picture lacks something that shows in a small copy, for good;
  `sharp` when no more than 1 % of the small squares at full size still differ from the picture after 15 s. `dots` is the share of the
  screen's dots that are drawn. `moving` was left out, as it never rests. Whether a picture is torn or black only eyes can tell: look at the
  pictures it keeps.
- What came over the line in those seconds stands beside each jump in MB: all, then shapes, pictures, light and the rest, and each file in `came.json`.
- `early` opens each of the first two photographs with a new profile, the moment one can enter.
- `turns`: Simon's bar of 26 December, 06:59 UTC. Stand still for 15 s at the entrance, the bridge and Moser's garden, drag the view half a
  turn away in 1 s, stay 0, 2 or 10 s, drag it back. Every frame after that is held against the picture from before the turn: `off` and `soft` are the shares
  of the first frame that differ, `asBefore` the seconds until it looks as before. All must be nothing. With `--asks` also how much went to the card (`toCard`).
- `walk`: keys and wheel at the entrance, the bridge and Moser's garden. Walk, rise, fly, come down. The times of frames are taken without the film, and
  the step from moving to rest from a second round with it.
- `shadows`: the brightness of the same patch of ground from 2, 6, 20 and 40 m.

A build on this computer (`--url=http://localhost:4173/`) gets the same line. It asks for fewer files at once than the published site can, so compare
builds with builds. A film of six million dots takes time of its own. Seconds are therefore a little too long, the same for every release.
