# Shop windows and their reflections

One glass serves every shop window. It shows what really stands opposite: the balustrade, the lamps, the river, the shops across the way.

> if you look closely at the reflection, you can tell it's quite like pixelated […] And also, some of the shops are missing reflections
>
> Simon, 22 December 2026, on Fers émaillés in release 14

## Use it

- Put a flat pane with `put(plane, m.secondaryGlass, 0xffffff, …)`, facing outwards. It finds its own reflection. Anything else in the scene can hold panes too: an `InstancedMesh` of that material at the top level is enough.
- A pane seen from both sides needs one for each side.
- In the south pavilions, `hangPane` in `src/places/bridge/shops/shopPanes.ts` hangs one from the frame you are building in (Place Clichy, the diamond workshops, Rouard). Give the window a real depth behind it, about 70 cm: goods pressed flat against a dark board look painted.
- The Galerie des boutiques and the Ganterie mark their panes with `userData.shopGlass`. In the Cours kit, every upright `pane` rectangle of at least 0.4 m a side and 0.7 m² is taken over on both faces (`src/renderer/panes.ts`). Smaller lights and arched panes keep the glass of `src/places/cours/glazing.ts`, which mirrors as a house window does. Skylights mirror the sky.
- An arched window can still have a true mirror: one upright rectangle in the wall's thickness, its upper corners hidden by the wall (the house of Alsace).
- A pane needs a plain `quad`. A `slab` keeps the house glass, because its triangles do not form a rectangle for `panes.ts`.
- Trees, beds and grass in glass are those that you see yourself, never a stand-in. The chooser gives each mirror as many leaves as their size in it asks for, like everything else.
- Silvered glass, such as Cécil's letters, is the same pane with a `silver` attribute of 1 on its corners. It has the gentle contrast of the plate: sky a little paler than the frosted ground, houses half as bright, and edges about a centimetre wide. In full contrast the letters went from black to white with every step.
- Bent glass is the same pane, marked `userData.shopGlass` with the material `shopPane`: Delza and Weil. It lies in no plane, so it shows the soft light of the passage.
- `npm run test:mirrors` holds a pool, a window and a door in a made-up street against what really stands there. It needs neither the fair nor a card, and takes four seconds.
- Leave out cube probes, `envMap` tricks and tinted glass.
- `npm run test:geometry` counts the panes and fails when a clear pane on the bridge has no reflection.

- Windows of houses and pavilions are too many and too small for a true mirror. Use `backedPane` from `src/kit/kit.ts`, or name a painted shape `glazed window …` and leave its frame out of it. Both carry `src/renderer/houseGlass.ts`.

## One system for all reflections

The river, still water, shop windows and silvered letters are planes that send light back. [reflections.ts](../src/renderer/reflections.ts) treats them alike and has two answers to what one of them shows:

1. **A true mirror**, for those planes that send the eye most of this picture's light: the fair drawn once more from the eye's own image behind the plane, for this very picture. Panes that lie within 10 cm of one plane, and basins within 5 cm of one height, share one. With 60 cm, as at first, glass under a shelf took the mirror of the pane above it and was torn off at the shelf, and a pane by the river changed mirrors with each step. What only the wall between two windows could show is not drawn. A mirror has only the dots that its surface can show: waves blur what the river gives back, so its mirror has three dots to that blur (`blurs`) and not more.
2. **The soft light of the place** from that side, the same that lights walls there, for all others. It is right in brightness and colour, and has no shapes that could be wrong.

A mirror is a pass through the whole fair, and that costs far more than its dots. So each picture has a fixed number of them: two, and one to four along the [dial](rendering.md#one-dial). All lie in one sheet. How much light a plane sends is the share of the view that it fills times what it sends at that angle. From one answer to the other a plane fades by that number alone, never by time.

A mirror is drawn by the same steps as the view: what shows is found out first, and only that gets its finish. Its error is the view's, from the dial, up to 8/3 times as large where it sends little light (`rougher`).

**What must always hold:** nothing of an earlier picture, no picture of somewhere else, nothing made ahead, and no question what kind of thing it is or whether one moves.

| Surface                                                   | What it tells of itself                                   | Where                        |
| --------------------------------------------------------- | --------------------------------------------------------- | ---------------------------- |
| Shop windows, silvered letters, the bent glass of 2 shops | How uneven it is. Clear glass sends 6 %, silver 84 %      | `src/renderer/glass.ts`      |
| Pools, canals, basins                                     | How far its rim stands above it. Sends 2 % straight down  | `src/renderer/water.ts`      |
| River                                                     | Its waves, and what bank and deck hide from it            | `src/renderer/river.ts`      |
| House windows, arched and small lights                    | How they hang. Always the soft light: too many, too small | `src/renderer/houseGlass.ts` |
| Pressed and cut glass, such as Pomone's screen            | `userData.relief`: where its sheet lies, how far it turns | `src/renderer/glass.ts`      |

About 6% of the light comes back when you stand in front of the glass and nearly all at a glancing angle. The book says 8%, but our shops get less light than real ones, and at 8% the sunlit street stood before the figures. At 4% the pillar in the plate of Batik was lost. Open sky comes back as a strong pale grey, because in the plate of MAX the upper panes are nearly white with the towers opposite dark against them, while the figures below stand clear.

Each pane hangs up to 0.2° out of true and has shallow hollows, as rolled and polished glass had, so a straight horizon bends a little as you pass. The film of dust is thickest in the corners, and the rim is green.

A finish of its own that is glass asks `mirrorOn`, if its plane is one of those that may get a mirror, or `storedLight`, if it isn't. Nothing in the fair carries a picture of its surroundings any more. Until 2 January 2027 house windows showed a made-up row of trees and fronts, in dark halls under a roof as well, and Pomone and Delza each had one made ahead.

## Traps

- A sheet that is to have softer copies has to be made with them. Made in a picture where nobody asked for any, it had no room for them, and every mirror was empty.
- Glass writes its depth like all that mirrors, and is drawn after everything else that is seen through (`renderOrder` 1, silver -2). Something see-through that must stand before a pane needs a later turn.
- A pane without the `silver` attribute reads 0, 0, 0 and 1, not four noughts. Ask the first number. The last one is how blurred the glass is: clear panes read the softest copy of their mirror, which looked like the soft light and was hard to tell from it.
- One look at a mirror is enough. Four looks close together made windows softer than they are and cost more.
- Before 2 January 2027 windows had five ways: mirrors kept and followed for some steps, a picture of the street for each bay, made ahead, a sheen, a cube for bent ones. Each was cheaper for some windows, and where one took over from another something jumped, bent or stood in the wrong place (Simon, 29 December 2026 and 1 January 2027).

- A mirror image that cannot come from where the pane stands says that the pane stands otherwise. In A45499S the cut corner of Place Clichy mirrors a nude that a flat pane would never show: the window is two panes that meet in a point.
- Reflections look strong where the shop behind is dark and weak where it is lit. Fix the light in the shop, not the glass.
- A reflection is evidence. The plate of Fers émaillés (CNAM-XI-17) shows a bridge lamp over the left pots and dark rounded masses, probably trees, reaching two thirds up the glass under a pale sky. Ours has the lamp at the far left and a low, distant river bank. So the shop may have stood nearer a bank than we have it.
