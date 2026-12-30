# Shop windows and their reflections

One glass serves every shop window. It shows what really stands opposite: the balustrade, the lamps, the river, the shops across the way.

> if you look closely at the reflection, you can tell it's quite like pixelated […] And also, some of the shops are missing reflections
>
> Simon, 22 December 2026, on Fers émaillés in release 14

## Use it

- Put a flat pane with `put(plane, m.secondaryGlass, 0xffffff, …)`, facing outwards. It finds its own reflection. Anything else in the scene can hold panes too: an `InstancedMesh` of that material at the top level is enough.
- A pane seen from both sides needs one for each side.
- In the south pavilions, `hangPane` in `src/places/bridge/shops/shopPanes.ts` hangs one from the frame you are building in (Place Clichy, the diamond workshops, Rouard). Give the window a real depth behind it, about 70 cm: goods pressed flat against a dark board look painted.
- The Galerie des boutiques and the Ganterie mark their panes with `userData.shopGlass`. In the Cours kit, every upright `pane` rectangle of at least 0.4 m a side and 0.7 m² is taken over on both faces (`src/renderer/panes.ts`). Smaller lights and arched panes keep the glass of `src/places/cours/glazing.ts`, which mirrors the same trees, fronts and gravel as a house window. Skylights mirror the sky.
- An arched window can still have a true mirror: one upright rectangle in the wall's thickness, its upper corners hidden by the wall (the house of Alsace).
- A pane needs a plain `quad`. A `slab` keeps the house glass, because its triangles do not form a rectangle for `panes.ts`.
- Trees are mirrored as rough masses of 360 plates. Where they stand close before a great window, add the window to `greatWindows` in `src/plants/treeCrown.ts`, and they are mirrored leaf by leaf.
- Silvered glass, such as Cécil's letters, is the same pane with a `silver` attribute of 1 on its corners. It is a true mirror with the gentle contrast of the plate: sky a little paler than the frosted ground, houses half as bright, and edges about a centimetre wide. In full contrast the letters went from black to white with every step.
- `npm run test:mirrors` walks past a silvered and a clear pane and holds every step against the truth. It needs neither the fair nor a card, and takes 20 seconds.
- Leave out cube probes, `envMap` tricks and tinted glass. For bent glass add a `bentGlass` in `streetMaterials.ts`.
- `npm run test:geometry` counts the panes and fails when a clear pane on the bridge has no reflection.

- Windows of houses and pavilions are too many and too small for a true mirror. Use `backedPane` from `src/kit/kit.ts`, or name a painted shape `glazed window …` and leave its frame out of it. Both carry `src/renderer/houseGlass.ts`.
- Glass inside a dark room must not mirror the street or carry painted streaks. In Pomone's hall (`src/places/pomone/hallGlass.ts`) each dot of the show cases and the pool sends one ray to the few windows that light the hall. Streaks painted on them glowed ten times as bright as the room and stood still while one walked by.
- The long hall of Austria mirrors its glass roof almost as bright as the roof itself. That is right: photograph 259250 of the museum in Vienna shows it so.

## What must always hold

**A surface shows either a true reflection that moves rightly with the visitor, or a plain soft sheen. It never shows a sharp picture taken from somewhere else, and never swaps one for another in view.** `npm run test:mirrors` walks past panes, letters, a small bay and a pool, and holds every step against the truth.

| Surface                          | What it shows                                                                                                        | Where                                      |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Broad panes, silvered letters    | A true mirror from the visitor's own eye, followed by its distances                                                  | `src/renderer/glass.ts`                    |
| Windows whose plane fills little | The street seen from their own bay, followed by its distances. A sheen until it has come                             | `src/renderer/opposite.ts`                 |
| Windows smaller still            | A sheen, then plain daylight                                                                                         | `glass.ts`                                 |
| Bent windows of Delza and Weil   | The passage seen from the window's own middle                                                                        | `bentGlass` in `glass.ts`                  |
| Pomone's door glass              | Its surroundings from its own place, blurred                                                                         | `showcase` in `src/kit/streetMaterials.ts` |
| House windows                    | A worked out street of gravel, trees and pale fronts that stands in the world                                        | `src/renderer/houseGlass.ts`               |
| Pools                            | Two true mirrors laid into one sheet ([water](water.md)). Small and distant ones what was seen from their own middle | `src/renderer/around.ts`                   |
| River                            | A true mirror, broken by its waves                                                                                   | `src/renderer/river.ts`                    |
| Polished floors, lacquer, lustre | The room worked out from its walls and openings                                                                      | the finish of each place                   |

## How it works

Panes in one plane share a mirror, cut to the part of the picture they fill and drawn at one texel a pixel. Each mirror keeps how far away everything in it is, and the glass follows the mirrored ray through that. So while you walk, what a window shows moves as it should without being drawn anew, and it is redrawn only when too much is missing beside the edges (`lag` in `src/renderer/glass.ts`): a silvered window that looks large as soon as its turn comes, as it sends back all of the light (one of them every second frame, `pace.silver`: all at every step took 1.9 ms a frame before two signs), a clear one after a few. Clear panes in one plane that together fill less than 70,000 pixels of a picture 1000 high (`own`), or a silvered one less than 18 wide, have no mirror of their own. It is counted so because fewer dots are drawn while one moves: counted in those, whole rows changed at the moment one stopped. It looks into a picture of the street taken from its own bay, never more than 2 m beside it (`src/renderer/opposite.ts`), and shows a plain sheen until that has come, or while it is less than 20 pixels wide. **When something opposite shop windows changes, or windows move, push a commit with `[take windows]` in its message**: GitHub's machines take them again ([mirrors.yml](../.github/workflows/mirrors.yml)) and leaves `src/baked/streets.json` in the artifact "mirrors", to be committed. A front that isn't in that list has its street drawn as one comes by. While you stand still, one that holds all it needs is redrawn every twenty frames. About 6% of the light comes back when you stand in front of the glass and nearly all at a glancing angle. The book says 8%, but our shops get less light than real ones, and at 8% the sunlit street stood before the figures. At 4% the pillar in the plate of Batik was lost. Open sky comes back as a strong pale grey, because in the plate of MAX the upper panes are nearly white with the towers opposite dark against them, while the figures below stand clear.

Each pane hangs up to 0.2° out of true and has shallow hollows, as rolled and polished glass had, so a straight horizon bends a little as you pass. The film of dust is thickest in the corners, and the rim is green.

A house window works out its mirror per pixel, without drawing anything twice. One ray leaves the glass and meets the gravel, a soft line of trees and pale fronts 42 m off, or the real sky above. The line stands in the world, so it slides over the panes as you walk. What stands there is inferred, not what is really opposite.

## Traps

- Narrow panes that stand aslant, each in a plane of its own, must not take turns for a mirror. At L'Acropole each fold waited for up to a metre of walking. What was missing in its old mirror came from the picture of the street, so bent smudges came and went, and the edge of a house stood in the wrong place (Simon, 29 December 2026: "lacropole window reflections are also wrong and bad when you move"). They keep to the picture taken from their bay, near by too, which is steadier and takes less than half the drawings, but is softer. When the visitor stands still, a true mirror fades in over it (`atRest`): the same things in the same places, only sharper. The next step fades it out again.

- What a step uncovers isn't in the mirror's picture, and the glass fills it with what stands beside that edge. **Take it two or three dots away from the edge:** the last dots before it already hold some of the thing itself, because edges are smoothed. Taken from there, the dark houses opposite grew over the sky by a letter and a half of Cécil's sign before the next picture came, and posts showed twice (Simon, 29 December 2026: "really crazy and bad when you move laterally"). A picture that has just been drawn never shows it, so look at a pane half a metre after its picture.
- A mirror image that cannot come from where the pane stands says that the pane stands otherwise. In A45499S the cut corner of Place Clichy mirrors a nude that a flat pane would never show: the window is two panes that meet in a point.
- Reflections look strong where the shop behind is dark and weak where it is lit. Fix the light in the shop, not the glass.
- A reflection is evidence. The plate of Fers émaillés (CNAM-XI-17) shows a bridge lamp over the left pots and dark rounded masses, probably trees, reaching two thirds up the glass under a pale sky. Ours has the lamp at the far left and a low, distant river bank. So the shop may have stood nearer a bank than we have it.

- Trees are put out only where the eye looks. For the windows drawn in a frame, `plan` in `src/renderer/glass.ts` also asks for those that a pane mirrors from behind your back, in the detail of a tree 50 m off. They must be gone again before the main picture: in release 39 they stayed, and the French gallery took a third longer. Without it the panes showed bare roofs where the plates have foliage.
- A window may look into a picture that was taken from somewhere else only as far as that place saw the same. With one picture for 12 m of front, posts and neighbours across the way broke into stripes and squares, and stood in the wrong place for whoever walked by: in a made-up street 15 % of a small window was wrong, and 2 % is with a seat in each bay. `npm run test:mirrors -- --only=windows` walks past such a bay in eight seconds.

- The street picture is taken from a seat up to 12 m beside the window. What stands near came out of it in stripes and squares that ran about with every step, and finer following of the rays didn't mend it: the seat never saw what the window shows. Only a mirror from the visitor's own place does.

## Tried and dropped

- Cloth with sine folds. A blind looked like corrugated iron. Folds from `noise`, 6 to 25 cm wide, hang like cotton.
- A mirrored sky in its full blue, twice as bright. It dyed the figures at Lina Mouton lilac.
- Cube pictures of 256 texels a side for each shop. Every texel was six pixels wide.
- Tinted glass that reflects only an average sky. It looks like no glass at all, and 55 of the panes had it.
- Mirrored fronts with crisp window openings, in house windows. They read as brown blocks with slanting black bars. Leaves break them up now.
- Waves of half a degree in small panes. The mirrored trees turned into drips and wood grain. A twentieth of that is enough; the tilt from pane to pane does the rest.
- One mirror for all the small windows of a front, drawn from the visitor's own mirrored eye. The eye stands ten metres behind such a pane, so each step uncovers as much as the whole pane is wide, and before the next picture came up to 29 % of it was wrong. A picture taken from the window itself hardly depends on where the visitor stands, and costs nothing on the way.
