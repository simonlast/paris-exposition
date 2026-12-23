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
| Grove, today   | 1.4 to 1.8 | 2.1 to 2.8  |
| Grove, stored  | .15 to .19 | .40 to .54  |

The arcade alone (20 x 54 m) takes 62 s to trace on four cores, 25 MB on the card and 0.65 MB to load as WebP. Arcade and grove (76 x 70 m) take 11 minutes, 134 MB and 3.8 MB.

**Time a frame**, drawn by the processor alone, rays included, median of three: arcade 7.1 s against 7.9 s today, grove 13.2 against 13.8, looking along the arcade 15.9 against 16.2. The live maps were still kept for leaves, so this is no more than a first step. Nothing has been timed on a graphics card.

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
5. **The index** takes 30 of 134 MB because most cubes are empty. Two levels, blocks of 8 cubes and then cubes, bring it under 5 MB. This has to come before streaming.
6. **After a change to the scene** only the squares whose triangles changed, and those in their shadow, are traced again.

The renderer thread's answers: Marquetry takes up to 32 pictures per finish, today's renderer 16, so new pictures go to Marquetry only. The index stays a picture of whole numbers read with `texelFetch`, since finishes reach no storage buffers. Pages lie in squares of 64 or 128. It comes after Marquetry is live.

Order: the index and the squares, then the esplanade with the new renderer, then the rest of the fair, then leaves, and last the removal of the live maps.

## Lessons

- The road is made of a few triangles, some a kilometre long. Pick triangles by their whole box, never by one corner, or the ground goes missing and nothing says so.
- Grain shows most in deep shade, where the eye opens. The second filter (`settle`) stops at real edges of light and takes it off.
- Every sprinkle of sun between the leaves adds up to milk in the air. Only shafts a hand wide and more count.
