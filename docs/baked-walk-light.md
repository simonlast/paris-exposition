# The walk's light, worked out beforehand

**The store told here ended on 24 December 2026. It never went live. `light-on-surfaces.md` tells what takes its place, and why.**

Simon, 23 December 2026: "really lean into" a sun that stays in one place, "pre-bake like amazing quality light, you know, like shadows and maybe even ... rays of light that you can see through a slight haze", and "all really efficient and high frame rate". 24 December: "get it fully baked and high quality while preserving perf on the new renderer". It is in the sun of 21 June, 9:30. Every visitor gets it. `?fine=` in the address leaves it out, and a name there reads another folder of `public/light/fine`. Only the list, `fair/fine.json`, is in the repo; the files lie at the home of the shapes. A page on localhost gets them through `tools/lightHome.mjs`, which keeps them in `.test/light-home`.

## How it is stored

- Space is cut in cubes of seven steps, 35 cm at a step of 5 cm. Each cube holds, for each of the six ways a face can look, at most one tile of 8 x 8 spots. No shape needs texture coordinates.
- Two faces can lie one behind the other in a cube: glass over a roof, a pier 10 cm before a wall. Each quarter of the cube's depth can then name a tile of its own. A block of 8 x 8 x 8 cubes takes 17 numbers of the index: one says where the blocks of these second faces lie, 16 name the tiles. `mended.py` writes them, and files from before are turned over to this form by it.
- Three layers lie over each other, with a spot each 5, 10 and 20 cm. A finer tile is kept only where it says something that the coarser one does not, and where a visitor can come near enough to see it (`seen.py`). A face asks the finest layer first and goes down until one answers.
- A spot holds the brightness of sky and bounces in steps of 2.4 %, and the share of the sun. Each second spot holds the colour of the light and its direction, so that relief lives in shade.
- Where the edge of a shadow crosses a tile, the sun is stored again at 12 mm, unless the tile's own spots say it already.
- The unit is ground of paint 1 under the open sky, so exposure and film can change without a new trace. The share of the sun is stored without its colour. Sky and bounces are apart in what the tracer writes and are added in `layers.py`.
- Squares of 33.6, 67.2 and 134.4 m load around the visitor, coarse ones first: `src/renderer/fine.ts`, unpacked in `fine.worker.ts`.
- The card has room for a million tiles (about 320 MB with colours, edges and index). `room.py` tells for every place whether all squares within reach fit, 30, 70 and 160 m for the three layers. Until 24 December there was half the room for a reach of 400 m: the farthest had to go, so the finest layer often ended after 5 to 15 m, and the refused squares were fetched again every 6 m of the way. Farther off the live light does.
- The air has squares of its own, 28 cm a cell: the share of the sun, kept only where something close by cuts it off. Open air holds nothing, so no veil lies over the view.
- Rays are drawn only where the air is brighter than the air around it (`shafts.ts`). Under trees with many small gaps the whole air is half lit, and drawing that was a milky veil.
- In very dim spots the stored colour is too coarse, and shows as squares. `fine.ts` fades it to a middle one there.
- The leaves of trees have a store of their own (below). Water, glass and small plants keep the live light, and grass takes that of its ground. So does a photograph, which has a sun of its own.

## How to trace it

A commit with `[trace walk light]` in its message starts "Trace the walk's light" on fifteen free Linux machines, eight at a time (`.github/workflows/fine.yml`), about three hours for the 130 squares in `plan.py`. `again.json` beside it names squares to trace anew after a change, and the run that the rest comes from. `outdated.py STORE` finds them: it holds every place against new light, because a new house also takes sky from places whose own shapes stayed as they were. The artifact `walk-light` holds the files. Don't start it while a release waits for machines. `check.py FOLDER` holds finished squares against light traced anew at what visitors look at, and lists the worst places. One square here, about ten minutes on four cores:

    node tools/bounce.mjs
    python3 tools/light/fine/square.py X Z RUN/part
    python3 tools/light/fine/join.py OUT RUN

To publish: put the number of the run in `tools/publish/walk-light.txt`, commit with `[mend walk light]`, put the number of that run in `walk-light-healed.txt` and commit with `[join walk light]`, put the number of that one in `walk-light-agreed.txt`, commit with `[join walk light]` for a second round, add its number below the first and commit with `[send walk light]`. All of it needs the scene of the trace, which GitHub keeps for a day. After a trace of a few squares both lists get one more line and keep the older ones. The list of agreed runs starts empty then, as the tiles count anew. Any change of shapes needs the squares it touches traced again: batch E's new Japanese house had black patches with light traced before it. The parts of those runs are joined anew and mended, and the files go to the bucket of the shapes, named by what is in them. The artifact `walk-light-list` of the sending run holds `fine.json`, the only file that goes in the repo. Take it from there: joined elsewhere, some pictures come out packed differently and get other names.

## What was measured

With the first store, one layer of 5 cm for one place, 76 by 70 m.

Against a traced truth at every pixel, seen from eye height, in stops. Half of all pixels are closer than the first number, nine in ten closer than the second.

| Arcade         | half       | nine in ten |
| -------------- | ---------- | ----------- |
| Arcade, today  | .38 to .48 | .82 to .92  |
| Arcade, stored | .04 to .05 | .11 to .16  |
| Grove, today   | .28 to .32 | 1.3 to 2.2  |
| Grove, stored  | .11 to .13 | .28 to .38  |

The arcade alone (20 x 54 m) takes 62 s to trace on four cores, 25 MB on the card and 0.65 MB to load as WebP. Arcade and grove (76 x 70 m) take 11 minutes, 134 MB and 3.8 MB.

**Time a frame**, drawn by the processor alone, rays included, median of three: arcade 7.1 s against 7.9 s today, grove 13.2 against 13.8, looking along the arcade 15.9 against 16.2. The live maps were still kept for leaves, so this is no more than a first step. Nothing has been timed on a graphics card.

## Tones

The store knows light, not taste. Film, exposure and colour come from `globalLook` in `src/light/daylight.ts`, one set of numbers for walk and photographs that the thread "Make the light look photographic" sets.

## Plan for the whole fair

1. **What the frame stops computing.** The sun's shadow on everything that never moves, its two maps on the card (64 and 134 MB), and the light volume on rough surfaces. Both maps can only go once leaves, too, have an answer.
2. **Leaves** keep their live light at first. Next: one stored value of sun and sky for each cluster of leaves, moved with the cluster by the wind. **Grass** reads the tile of the ground it stands on, as gravel does.
3. **Moving things**, such as people later, need a small live shadow map of their own. It takes away sun that the store says is there.
4. **Shiny surfaces** keep today's mirror picture. The store gives only the light that falls on them, and tells the sun's highlight where it is in shade. Water and glass stay as they are.
5. **After a change to the scene** only the squares whose triangles changed, and those in their shadow, are traced again.

The renderer thread's answers: Marquetry takes up to 32 pictures per finish, today's renderer 16, so new pictures go to Marquetry only. The index stays a picture of whole numbers read with `texelFetch`, since finishes reach no storage buffers. Pages lie in squares of 64 or 128. It comes after Marquetry is live.

## What else the fixed sun lets us compute ahead

Simon, 24 December 2026: "it makes sense to stack wins on things we can pre compute and then render at 60fps". 60 a second leaves 16.7 ms.

**Measured** on the Mac mini at the esplanade, version 20c4368b of the new renderer (`renderer-timings.md` in the shared folder `proof`): 31 ms a frame, of which the card takes 27. Finding out what shows takes 7.4 to 8.0, corners 5.9, the scene with its finishes 9.7, contact shadows 1.3 and our own code 6.2. So light worked out ahead can shorten the scene and the contact shadows, 11 ms together. The rest, 13 ms of shapes, needs the renderer's own work. **Stored light alone won't reach 60.**

Every saving below is an estimate until it is timed on a card. Ranked by gain in the picture and in time against the work.

|     | What                                                                                    | The frame no longer computes                                                                                            | Saves, estimate                                                        | In the picture                                   | Download, memory                                                               |
| --- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------ |
| 1   | Sun shadows and light of sky and bounces on all that stands still (built for one place) | a dozen or more reads of two shadow maps, the light volume and the ground's light, for each dot of stone, road and wood | 1 to 3 ms                                                              | true soft edges, natural flecks, clean shade     | 300 MB in all, 4 MB at the start, about 190 MB on the card, 50 once compressed |
| 2   | Direction of the light, beside its amount                                               | nothing; costs one read                                                                                                 | costs .1 to .3 ms                                                      | relief of stone and gravel stays alive in shade  | a quarter more than 1                                                          |
| 3   | Contact shadows of things that stand still                                              | the three passes, once grass and leaves have their own                                                                  | up to 1.3 ms, the whole of what they take                              | finer: 5 cm tiles hold corners and feet of walls | nothing more, but for tiles below 5 cm where needed                            |
| 4   | Leaves: sun and sky for each cluster, moved with it by the wind                         | shadow reads for leaves, the largest share of the esplanade's dots                                                      | 1 to 3 ms                                                              | dark inside, light tips, steady shade            | about 8 bytes a cluster; 10 to 40 MB for the fair                              |
| 5   | Both sun maps gone, a small live one for what moves                                     | 198 MB on the card, 23 MB to load, any redrawing                                                                        | little at rest, since they are drawn once; steadier frames on the move | none                                             | frees more than 1 needs                                                        |
| 6   | Rays of sun in the air (built for one place)                                            | nothing; it is new. One pass at half size                                                                               | costs .3 to .8 ms                                                      | shafts under trees and arches                    | .8 MB for 74 x 70 m; about 40 MB for the fair, less where the air is open      |
| 7   | Mirror pictures of polished stone and shop windows from fixed points                    | the shop window's own pass: .6 to 1.8 ms, and about a third of our own code on a walk                                   | 1 to 3 ms on foot in front of shops                                    | steadier, a little less exact close up           | 2 to 6 MB a window front, only where one walks                                 |
| 8   | Water: the far bank and sky in the river                                                | the river's mirror, 5.8 to 8 ms in the map view, nothing on foot at the esplanade                                       | up to 6 ms from the air                                                | ripples stay live                                | 20 to 50 MB                                                                    |

Order: 1 with 2, then 4, which together let 3 and 5 follow. 7 and 8 come after a test beside the live mirror, because a reflection in the wrong place is seen at once. 6 is a gain for the eye and is paid for by the others.

### Relief under stored light

A tile knows how much light falls on the flat face, not from where. In the sun the relief lives on, because the sun's angle to each grain is worked out live and only its shadow is stored. In shade every grain of a wall now gets the same light, and stone looks flat. Live light has the same fault. The tracer meets each ray's direction anyway, so it can add the mean direction of the light: three numbers for each fourth spot. A grain turned towards that direction is then lit more, one turned away less.

## Crowns

Our chestnuts carry 9 square metres of leaf over each square metre of ground. Traced with all of them, the ground of the grove got a sixtieth of full sun. On the plates (A46147S, A46201) shade under trees is 5 to 12 times darker than sun. The trace therefore meets four leaves in ten (`LEAVES` in `common.py`), which gives about 16 in the middle of the grove and less at its edge. With six in ten the shade fell to about two fifths and read as black again. No published figure for horse chestnuts was found, so this rests on the plates alone.

## Lessons

- The road is made of a few triangles, some a kilometre long. Pick triangles by their whole box, never by one corner, or the ground goes missing and nothing says so.
- The first truth of the grove was itself wrong, with crowns twice too dense, and made today's shade look 1.4 to 1.8 stops off. Check a truth against photographs before measuring anything by it.
- Almost half of all spots lie inside walls, under floors or in wood that another bough covers, and get no light at all. `unbury` drops them, which makes the store a third smaller.
- Black gashes on trunks were places without a tile. A face that only clips a cube at its corner holds none of the spots, so the cube got none and showed the light volume, which is about five times too dark on trunks. `lend` gives such a cube the nearest edge of the tile beside it. A trunk is also drawn a little simpler than it was traced, so a face within 5 cm of a border may be read from either cube.
- Grain shows most in deep shade, where the eye opens. The second filter (`settle`) stops at real edges of light and takes it off.
- A picture on the card may be 8,192 rows tall and no more. Beyond that the store is silently not read.
- Every sprinkle of sun between the leaves adds up to milk in the air. Only shafts a hand wide and more count.

- Where two faces lie one behind the other in a cube, as folds of a curtain or a pier beside a wall, the tile may hold the hidden one, and small black squares show. `heal.py` looks at every square from where visitors stand, traces anew what they see and lists the spots that differ, `mended.py` puts them in. About two minutes a square on four cores. A commit with `[mend walk light]` does it for the whole run named in `walk-light.txt`; its own number then goes in `walk-light-healed.txt`, which the sending job reads.
- Places to look from (`stands`) include the inside of thick walls and piers, where the ground goes on. A look from there finds black faces and writes them over good light. `heal.py` leaves such places out.
- The mend looks from the air as well as from the ground. Roofs of the galleries had holes seen from above, because only places on foot had been looked at.
- A new tile goes in only if it comes closer to the light traced anew than the old one does. Taken over blindly, it bettered some and spoiled others.
- What the scene of the trace leaves out has no shade: 336 statues, the city's houses and 2,400 trees near the fair's edge were missing from the first bake. `exportBounce.js` now takes them all, and leaves out only what lies too far away to matter.
- A small face without a tile showed the coarse light of the air between stored places, a checker of dark and pale. It now takes the light of whatever lies in the same cube.
- Walls within 4 m of the eye take the edge of the sun from the crisp live map, and from 8 m on from the store (`fineSun` in `shadow.ts`). Fluting of 2 cm is finer than a spot of 5 cm and came out as dashes. Ground, grass, trunks, and all light of sky and bounces stay stored. Before the live maps can go, narrow trims near visitors need a finer layer.
- Rooms with probes of their own keep that light (`inRoom` in `bounce.ts`): it knows their lamps and lifts them as an eye would, and they were judged by their photographs with it. The stored light made the Polish hall cold and grey.
- Look at shop fronts and rooms close up on the finished fair. All views from afar were right while these faults were there.

## Leaves, chosen and built 24 December

Each leaf already knows its own crown: four baked depths towards the sun (`beam`), its share of the sky, and a chance of its own that turns the depth into flecks. The live maps only tell it what stands outside that crown: `SUN_CLEAR` starts the lookup where the ray leaves it. That part changes slowly from leaf to leaf, so it needs no map of 198 MB:

- **What is stored:** a small block for each tree in the space of the tree itself, 12 by 10 by 12 cells, with how much of the sun gets past everything else (`tools/light/fine/crowns.py`). The rays start where they leave the tree's own crown, so its own leaves never count twice. About 3,500 trees at 1.4 KB make 5 MB for the whole fair, always there, where a grid of 28 cm through the air would have to be loaded in parts.
- **Who reads it:** the vertex, once for each leaf at the place where it hangs, so wind moves the leaf and not its light. Its dots then read no shadow map at all, where they read five spots of one today.
- **Flecks stay as they are**, from `beam` and the leaf's own chance.
- **Then** both sun maps can go, once small plants read the light of the ground as grass does, and things that move get a small map of their own.
- Drawn at the Cours, in the grove, in a garden and from the air, with and without: the same crowns, and in the wind as calm as with the live maps. `crownSun.ts` reads the blocks, `[trace crowns]` traces them in two hours from the scene of the last run.

## Lessons of the first whole fair

- A square's rim can hold a few tiles that belong to its neighbour. Two machines then wrote files of the same name, the last one copied won, and a street west of the Pont de l'Alma had no light. `join.py` now keeps the fuller one. Only `check.py` over ALL squares showed it, as "without light"; places looked at one by one did not.
- "Without light" in the squares north of the Cours is the closed inside of the Grand Palais, where nobody comes.
- Wait until all pictures have arrived before judging a drawing. Paving looked soft because its small version was still on it.
- The dimmest rooms (L'Esprit Nouveau) lie at the bottom of the scale and keep faint squares, about .3 stop. The next trace needs more paths there.

## Lessons of the third look close up

- Mending the places that somebody names never ends. All the patches had one cause: every tile was filled from what lies in its own cube, so two tiles on one face could disagree, whether side by side, a finer beside a coarser, or for two ways of facing on a round trunk. `agree.py` finds the borders the eye meets and solves the light of a whole square at once, so that both sides say the same and stay near light traced anew.
- `joints.py` counts hard edges on faces that run on, without tracing: `python3 tools/light/fine/joints.py places OUT STORE` looks at 40 places nobody chose. Run it before every handover. Of two stores the better one shows at once.
- All layers have borders in common, each 1.4 m. A trunk drawn a finger beside the traced one lay beyond such a border, no layer knew it, and it showed the live light: a black patch. `fineLit` now asks 6 cm deeper, then 6 cm further out, then 16 cm both ways, before it gives up. Only faces that find nothing pay for it.
- A sample of light that is far darker than its surroundings sees the bottom of a groove narrower than a spot. It counts for little, or the groove becomes a stain on both its sides.
- To tell a fault of the page from one of the store, let the page draw what it reads (layer, tile, slice, way of facing) as colours.
