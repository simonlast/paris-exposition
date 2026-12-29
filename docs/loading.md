# Loading and speed

How the wait is made short, and the findings that change how you build. For frame times see [performance](performance.md).

## How it works

Every build ships the heavy pavilions ready-made: [shapes.mjs](../tools/shapes.mjs) runs the jobs of [jobs.ts](../src/loading/workshop/jobs.ts) and stores the results without loss, and the workers in [workshop](../src/loading/workshop/index.ts) unpack them. Then it puts the whole fair together once and keeps the remaining reliefs, and whatever passes through `made()` in [made.ts](../src/loading/workshop/made.ts). The files follow from the source, so nothing has to be baked or committed. The first build after a change to a shape takes about a minute longer. Last, [light.mjs](../tools/light.mjs) splits every large shape that its builder left unchanged into a light version, which the site opens with, and the full one, in files by place. [later.ts](../src/loading/workshop/later.ts) brings those by view, and joined drawing keeps room on the card for each, so that a full shape takes over without anything being joined again. `npm run check:ready` proves that the files change nothing. While developing, and when a file does not arrive, the workers build as described next.

Heavy pavilions are built by the workers in [workshop](../src/loading/workshop/index.ts). A job in [jobs.ts](../src/loading/workshop/jobs.ts) runs the ordinary builder and sends the finished shapes back, where the same builder finds them ready. A missing or failed job costs time, never detail. Work moved to a job must need no renderer. It must also leave the seeded sequence alone, because every later draw from it would shift.

Meanwhile `promenade()` in [district.ts](../src/places/district.ts) builds the bridge, its shops and the quays on the main thread, because they need neither a worker nor the seeded sequence. `pavilions()` builds what needs no trees in seeded order, while those are on their way, and `planted()` the rest. Keep new shops and quay work in the first group, and anything that calls `rnd()` in the others.

Measure with `node tools/loadTime.mjs`. Containers have few cores and no graphics card, so judge by the "Performance on a Mac GPU" workflow.

The page itself names the scripts, helpers and shaders that every visit needs, so that they come side by side ([startsWith.mjs](../tools/startsWith.mjs)). A new worker or a new file that the opening always asks for goes into its list. Otherwise a first visitor waits for it alone.

The door waits only for those of the card's programs that show at the gate ([door.mjs](../tools/door.mjs)). A build on a Mac finds the others by itself: it asks the card for every draw at the gate how many dots passed ([shown.mjs](../tools/shown.mjs)) and keeps the list in `tools/shade/first.json` under `behind`. They are made once one can walk, and what needs one is left out until then. What a picture lacks is made first. A photograph shows once its own view lacks none, and asks for its shapes meanwhile. A changed shader drops out of that list by itself, and the door waits for it again until the next count. `MARQUETRY=1 node tools/makeFirst.mjs --ways` only counts, after a build, and `node tools/keepShade.mjs` keeps what it found.

Nor does it wait for each of those: where programs are alike, one stands in for up to 30 of them ([stands.ts](../src/marquetry/stands.ts)) until the card has made them behind the open door. Every build on a Mac lays their finished texts together by itself ([makeStands.mjs](../tools/makeStands.mjs)), so whoever writes a finish needs to know nothing of it. A program that changed since has nobody to stand in for it, and the door waits for it. `node tests/marquetry/stands.mjs` draws small scenes both ways and compares them, and `renderProbe.stands = 'never'` or `'always'` switches it on a page.

## Adding pictures and shapes

New detail should not make anyone wait at the main gate. For pictures this happens by itself:

1. Load every picture through `Pictures` (`src/renderer/pictures.ts`), or a painting through `picture` in `src/kit/paintings.ts`. Each build makes a small version of it. The site opens with those and fetches a full picture when a visitor can see more of it, those in view first. There is no list to keep. Those that nobody asks for on the way to the door stand in a second file, which follows once it is open ([smallPictures.ts](../src/loading/smallPictures.ts); the build counts them, `small` in `tools/shade/first.json`). Where the entrance shows even less than the small version, a tinier one comes first (`halved` in `tools/shade/first.json`, counted with every build on the Mac). Nor does the door wait for a full picture that hangs only on what nobody sees from there (`covered` in the same list, counted by [coveredPage.js](../tools/coveredPage.js) with every build on a Mac, or by `node tools/makeFirst.mjs --covered` anywhere).
2. Hang it in a usual slot of a standard finish: `map`, `normalMap`, `roughnessMap`, `metalnessMap`, `bumpMap`, `aoMap` or `emissiveMap`. A picture that a finish brings as a uniform of its own, or reads with coordinates that it works out itself, comes in full before the first picture, because nobody can tell where it shows, unless all it hangs on is more than 100 m from the gate.
3. Pass `whole` to `loadAsync` when code reads the dots of the picture. Do not work with `map.image.width`: it may be that of the small version.
4. What joins the scene after opening must be shown to `kept.look()` once it has its shape.
5. Give two pictures different file names in `src`. Two of one name always come in full.

Large shapes that the build makes ahead also do this by themselves. The build looks at the whole fair once it stands, and gives every shape of more than 2,000 triangles a light version (`tools/light.mjs`): the same corners, fewer of them, up to 5 cm off, or 11 cm for what is further than 150 m from the main gate. The site opens with those. What the opening view would show too coarsely comes in full before the first picture, and the rest follows by view. Three things to know:

1. A builder that only places a shape needs nothing. One that changes the numbers of a ready-made shape, or draws it in changing places, simply gets it in full.
2. If you make one geometry from another after unpacking, say so with `followsFrom` in `src/renderer/later.ts`, so that the full shape goes the same way.
3. If you decide something by the number of triangles, ask `cornersOf` there. The list itself may be that of the light version.

With `?gpu&core=new` nearly all shapes are drawn from pieces that were cut at build time. In a build with `MARQUETRY=1` such a shape comes without its numbers: it knows its size, its bounds, how many corners it has and where its pieces lie, and its lists are empty (`src/marquetry/apart.ts`). The build finds out by itself which shapes can do this. It opens the fair once, watches who reads the numbers of each finished shape, and keeps those that anybody read, wrote or drew in another way (`tools/libraryPage.js`). So a builder needs nothing here either, but these make a shape come in full:

1. Reading its numbers, to place something on it or to work out its box anew. If you make a geometry from another's lists, hand on `boundingBox` and `boundingSphere` too. If the answer hangs on the shape alone, let the build find it and send it along, as `walls` does for the large faces that hide things (`src/loading/workshop/pack.ts`). One reader of all shapes once cost every visitor 56 MB. A step that only rewrites lists in other numbers must do it inside `probe.aside`, say so with `turned`, and pass over lists that came without numbers: see `packScene` in `src/renderer/packScene.ts`.
2. `clone()`, or writing into its lists. Giving it one more list, such as a colour, is fine.

If a shape without numbers doesn't find its pieces, opening stops with "The numbers of a shape are needed that stayed behind". Then the fair was put together in another way than while it was built. To compare with all numbers, set `full` in `window.renderProbe` before opening.

For everything that comes later there is one queue, `lateShapes` in `src/renderer/late.ts`. It knows nothing about statues or plants, which both use it. Give it, for each shape, where it stands (`balls`, one or more), from how far away its lighter form is drawn anyway (`reach`), how to fetch it (`ready`) and how to put it in place (`show`). It fetches what a visitor would miss most first, by distance, size and view, and changes a shape only where nobody sees it. The lighter form must be in the scene from the start. A new statue needs nothing for this.

## Where the wait comes from

On GitHub's virtual Mac, which is slower than a real one, at 100 Mbit/s (release 17, `node tools/opening.mjs --gpu`): the word Enter appears after 93 s on a first visit and 46 to 51 s on later ones.

| Seconds                                           | First visit | Later  |
| ------------------------------------------------- | ----------- | ------ |
| Files                                             | 12          | 6      |
| Shapes from the workers                           | 6           | 6 to 9 |
| Building the rest                                 | 4           | 4      |
| Joining                                           | 7           | 6      |
| Shaders                                           | 33          | 2      |
| First picture, which sends everything to the card | 30          | 21     |

The ready-made shapes and sending in parts came after this measurement. The goal is about 2 s in all.

## What to do when building

- Every new shader variant costs load time, about 46 ms each on that machine. Prefer attributes and uniforms to new variants.
- A new render target that draws the city should use `src/renderer/viewTarget.ts`, so that it shares the main view's setup.
- Put slow shapes inside the function given to `relief()`, so that the build makes them ahead and visitors only unpack them. Do not fetch files in there. Load them first.
- Put any other slow builder through `made()` in `src/loading/workshop/made.ts`, with a key that names all it depends on. `npm run check:ready` compares every part of the fair with and without the files. A megabyte costs a visitor 80 ms, so leave out what is large and quickly made.
- Do not read an attribute with `getX` or `fromBufferAttribute` in a loop over a whole shape. Use `boxOf` and `plainNumbers` in `src/geometry/numbers.ts`, about ten times faster with the same result.
- Load pictures through `Pictures` in `src/renderer/pictures.ts`, and other public files through `file()` in `src/loading/files.ts`. A plain `fetch` goes through `arrive()` in `src/loading/arrive.ts`, and other work that needs the line through `again()`: they ask again when it drops. In a worker, throw a failure outside the promise, or the page never hears of it.
- A picture that arrives late must ask for another frame, or a still view stays blank.
- Draw shadows through `castShadows` in `src/renderer/cast.ts`, never by rendering the scene for a camera that sees nothing: that sends every picture to the card.
- What only shows from close by can come after opening, if a lighter version stands in until then and the change happens out of sight. See the queue above. Statues (`lateStatues` in `src/kit/sculpture.ts`) and plants (`lateBeds` in `src/plants/bedding.ts`) are examples.
- Changing static geometry, or how it is stored, needs `npm run bake -- shelter`.

- A thing in great numbers should be a `Crowd` of small clusters (`src/renderer/crowd.ts`), and a batch should stay compact, so that walls can hide it. See [what walls hide](rendering.md#what-walls-hide).
- What the opening view can do without for a moment must not be drawn in the first frame. A mirror draws the fair again and sends all that it shows, so small, distant window mirrors wait until the rest has arrived.
- Share finishes. Fixed parts with one finish are drawn in one call, however many there are. See [joined drawing](rendering.md#joined-drawing) for the few things a mesh must tell the renderer.

## The view all round

From the main gate a visitor looks about in six pictures of the fair (`tools/outlook/*.webp`, `src/loading/outlook.ts`) while the fair itself is built behind them. They come from the very scene, so **every release that changes what the gate shows, its light or its lens needs them anew**, on a Mac: `MARQUETRY=1 npm run build && node tools/makeOutlook.mjs`, and commit `tools/outlook`. Whoever stays there sees the scene only once it is as fine as the eye can tell. Whoever wants to go further than the pictures reach gets it after four seconds, or as soon as nothing in it is plainly rough (`hurries` in `world.ts`). Old ones do no harm but for a change that shows as they fade. Without them the site opens as before, once the scene is there. A visit with a place in its address never uses them.

The same tool takes six pictures every 3 m along the way, each with the distances of all that is in it, so that one can walk the first 24 m while the fair is built. All are taken with one opening of the eye and without the sun's dazzle, or an edge shows where two meet; `way.json` holds the places and how much wider the eye is there as one turns. Look at `.test/outlook/walk-*.jpg` before you keep them: left what a walker sees, right the scene itself.

After opening, `ahead` in `src/marquetry/library.worker.ts` brings shapes to the visitor's disk whenever the line is free: what lies beside whatever was asked for last (`src/marquetry/nearby.ts`), and 600 MB of the coarse files of the whole fair. It goes in parts so small that whoever wants something waits a tenth of a second for them at most.

That worker only fetches and says what comes first. One to four others unpack and decode (`src/marquetry/steps.ts`), each with shapes, or parts of large ones, of its own. What the view from the gate needs comes in one file (`tools/makeFirst.mjs`), in the form of a place's (`src/marquetry/drawn.ts`): first a complete picture that is a little rougher, then the full one. Full pictures begin once the first is there. For any other view that is known beforehand the readers fetch and read the steps while the page still builds, so that the finished scene is handed them at once (`readEarly`). What a wait asks for must be able to happen: some shapes stay coarser than wanted for good, so wait for `calm`, not for `resting`, where a person waits too. Away from the gate the page keeps such a list itself, of the view a visitor stood in last (`src/marquetry/lately.ts`).

Two things hold the page still without showing up as its own work. A program for the card that is only made when it is needed is translated in the card's process while the page waits for room there: list it in `programs()` of its file, so that `src/marquetry/programs.ts` asks for it when the card is opened. And many short jobs in a row never reach the 30 ms after which `inTurns` lets others have a turn, so put them in one generator, or ask `resting` in between.

A page opened anywhere else has such a list too, if a photograph was taken about there or a stop is near (`src/marquetry/places.ts`, within 6 m and 25 degrees). `node tools/makePlaces.mjs` goes round all of them on a Mac after a build and writes `tools/places`, by the marks of the shapes. Make it anew when many shapes have changed: the build says how many are lost. Don't take new lists as they are, they made files twice as large and jumps slower: `node tools/mendPlaces.mjs <new list>` adds to the old ones only the shapes that they lack. Whoever comes back to where they stood last has a list of their own (`lately.ts`), which goes first.

Some places have the shapes themselves in one file too (`src/marquetry/drawn.ts`; `tools/drawnFile.mjs` makes it, `tools/places/whole.json` names the places). It has only the pieces that are drawn there: first those of a picture four times rougher, 6.4 MB at most, then those of the full one. Pieces of one shape that lie together there are written `together` (`src/marquetry/once.ts`): what several vertices share is sent once, which takes 29 % off without changing a number. The gate's file has one more in between, twice rougher at most, on which the door opens (`shown` in `tools/makeFirst.mjs`): the last touch, some 7 to 10 MB, comes while the pictures of the way in fade. Shapes that show nowhere from the entrance and throw no shadow on what does are not in it (`tools/coveredPage.js`). The page asks for it at the click (`expect` in `world.ts`, `goTo` in `reading.ts`), and nothing that nobody asked for is on the line meanwhile. The coarser pieces that were left out come once nobody waits for anything (`mend` in `store.ts`). All 289 are some 8 GB. `node tools/sendPlaces.mjs` makes them once, after a build, and `tools/places/sent.json` then has builds leave out those that stand at the shapes' home already.

## An entrance made ready

On trial, and off unless `renderProbe.entrance` names the address of its files. `node tools/entrance/make.mjs <address of a build> <its checkout> <folder>` makes them on a Mac: it writes down one picture at the door with all that the card holds for it, names what is a file of the site already, draws it from many spots within ten metres to see what is needed, and packs only that. A worker of its own (`src/app/readyMade.worker.ts`) draws it in front of the page (`src/loading/entrance`), while that builds the fair.

Its files are too many for a first visit. So whoever is inside and stands still gets them then, one after the other, and the browser keeps them for the next visit ([shelf.ts](../src/loading/entrance/shelf.ts)). Three steps give a release its entrance, after its shader pack, as nothing in `src`, `public` or `tools/shade` may change any more:

1. `node tools/entrance/make.mjs <address> <checkout> <folder>`, and look at the pictures it saves.
2. `node tools/entrance/lay.mjs <folder> <checkout>` names the files by what is in them and writes `tools/entrance/made.json`. Commit that.
3. `bash tools/entrance/send.sh` in the checkout pushes them on a branch of their own, from which a job sends them to the shapes' home. It must be done before the release goes live.

A build whose fair is another than the one `made.json` was made of leaves the entrance out, so that nobody sees one thing change into another. `renderProbe.entranceList` tries a list at another address, with all that a second visit does.

- **Every number that hangs on the eye must have a name that `lens.mjs` knows.** A new uniform that tells of the eye, the size of the picture or the picture before needs a line there, and in `seenBy` in `eye.ts`. `node tests/entrance/again.mjs` draws a small scene with the fair's own last steps both ways and compares them, at rest, moving and in a window of another size. It needs no Mac and takes five minutes.
- What `steady.ts` and `rougherFor` in `joined.ts` do while one moves is done in `eye.ts` too. Change them together.
- `make.mjs` ends with how many dots differ from the fair, moving and at rest.

## Limits

- 28 ms a frame as estimated by `perf:check`, for 30 frames per second.
- 600 MB of geometry. That is a guard and not a limit of the device, so do not thin visible detail to fit under it.
- Loading no more than four times as long as M95.
- Before the first picture a visit downloads small versions of all pictures (3 MB) and light versions of all large shapes (81 MB with the small shapes, which come whole wherever they stand), plus in full what the opening view shows: 115 MB in all from the main gate.

## Judging it

- Every release is timed by itself on one kind of hosted Mac: see [opening times](opening-times.md).
- Containers share four cores and hide gains from background work. Judge loading with the "Performance on a Mac GPU" workflow. A push to main cancels a run in progress there, but not one started on a branch. When starting it by hand, `measure` can be set to only the shaders, the passes of a frame or the steps of the first view.
- The browser pane in the Claude desktop app is capped near 30 frames per second, so it cannot show headroom.
- The host lets a browser keep any file for four hours. Everything in `public/` except the photographs therefore gets an address that changes with its contents (`vite.config.mjs`). Ask for it through `file()` in `src/loading/files.ts` or through `Pictures`, never by its plain name.
- Before publishing, run `node tests/stale.mjs <last release>` on the build. It opens the site as someone who still holds the last release's files.
- To share a new release, link it as `?v=<commit>`. Older cached copies may last a few hours.
