# The walk's light, worked out beforehand

Simon, 23 December 2026: "really lean into" a sun that stays in one place, "pre-bake like amazing quality light, you know, like shadows and maybe even ... rays of light that you can see through a slight haze", and "all really efficient and high frame rate". A study for one place so far: the arcade of the French gallery and the grove beside it, 76 by 70 m. `?fine=arcade` turns it on once the files are in `public/light/fine`. They are not in the repo.

## How it is stored

- Space is cut in cubes of seven steps, 35 cm at a step of 5 cm. Each cube holds, for each of the six ways a face can look, at most one tile of 8 x 8 spots. No shape needs texture coordinates.
- One picture holds the index of the cubes and the tiles: the root of the light of the sky and of every bounce in red, green and blue, and the share of the sun in alpha.
- Where the edge of a shadow crosses a tile, the sun is stored again at 12 mm. In the arcade that is 7 tiles in 100, under trees 13.
- The air has a volume of its own, 25 cm a cell: the share of the sun, kept only where something close by cuts it off. Open air holds nothing, so no veil lies over the view.
- A wall reads the index once and the light once, and a third time at the edge of a shadow. It reads no map of shadows. Leaves keep the live light.

## How to trace it

    node tools/bounce.mjs
    python3 tools/light/fine/near.py X Z RADIUS keep.npy
    python3 tools/light/fine/tiles.py keep.npy .05 64 place.npz x0 y0 z0 x1 y1 z1
    python3 tools/light/fine/pack.py place.npz public/light/fine/NAME
    python3 tools/light/fine/air.py keep.npy public/light/fine/NAME x0 y0 z0 x1 y1 z1 .25

## What was measured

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

The store knows light, not taste. Film, exposure and colour come from `globalLook` in `src/daylight.ts`, one set of numbers for walk and photographs that the thread "Make the light look photographic" sets.

## Plan for the whole fair

These are sums from the 5,320 square metres above, not measurements of the whole.

|                        |                                                                                                     |
| ---------------------- | --------------------------------------------------------------------------------------------------- |
| Ground to cover        | 400,000 square metres without the river                                                             |
| Tracing                | about 13.5 hours on four cores, so 45 minutes on 18 free runners at once                            |
| Files                  | about 300 MB in all, cut in squares of 32 m, about .8 MB each                                       |
| Loaded at the entrance | the squares within 40 m, about 4 MB; the rest as one walks                                          |
| On the card            | about 100 MB at 5 cm within 40 m and 90 MB at 20 cm beyond, a quarter of that once compressed (BC7) |

1. **What the frame stops computing.** The sun's shadow on everything that never moves, its two maps on the card (64 and 134 MB), and the light volume on rough surfaces. Both maps can only go once leaves, too, have an answer.
2. **Leaves** keep their live light at first. Next: one stored value of sun and sky for each cluster of leaves, moved with the cluster by the wind. **Grass** reads the tile of the ground it stands on, as gravel does.
3. **Moving things**, such as people later, need a small live shadow map of their own. It takes away sun that the store says is there.
4. **Shiny surfaces** keep today's mirror picture. The store gives only the light that falls on them, and tells the sun's highlight where it is in shade. Water and glass stay as they are.
5. **Squares.** `tools/light/fine/squares.py` cuts the store in squares of 33.6 m that load by themselves, with pages of 128 x 128. Blocks of 8 cubes, then words of 32 cubes with a bit for each tile: the index takes 2 MB instead of 30. A face is looked up 12 mm behind itself. Of 6,000 spots looked up again 4 were missing, and 74 met another face less than 12 mm away.
6. **After a change to the scene** only the squares whose triangles changed, and those in their shadow, are traced again.

The renderer thread's answers: Marquetry takes up to 32 pictures per finish, today's renderer 16, so new pictures go to Marquetry only. The index stays a picture of whole numbers read with `texelFetch`, since finishes reach no storage buffers. Pages lie in squares of 64 or 128. It comes after Marquetry is live.

Order: a reader for the squares in Marquetry, then the esplanade with the new renderer, then the rest of the fair, then leaves, and last the removal of the live maps.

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
