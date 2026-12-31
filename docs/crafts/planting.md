# Trees and planting

[All expert areas](README.md) · code in `tools/plants` and `src/plants/treeCrown.ts` · notes in `research/foliage/trees.md` · scans in [research/foliage/scans.md](../../research/foliage/scans.md) · flower photographs in [research/foliage/flowers.md](../../research/foliage/flowers.md)

## Best method

- **Trees.** `tools/plants/grow.mjs` grows limbs that compete for light, so the clear trunk, the layered boughs and the gaps are results and not drawings. Each tree has 24,000 solid leaves, folded and veined up close, and `treeHabit` bends every tree differently. Every leaf knows how much sky and sun reaches it, which makes the inside of a crown almost black. A crown is one shape in pieces that brings its own levels (`crownLevels` in `src/plants/crownNumbers.ts`): the leaf gets plainer in five steps to 85 m, and from 78 m on there are fewer and larger ones. Its wood does the same (`woods` in `src/plants/treeCrown.ts`). The view, mirrors and the sun choose from the same pieces, a branch at a time. Never let Marquetry's cutter simplify a crown or thin wood by itself: it can't merge leaves or tubes, so a chestnut kept all its 500,000 triangles up to 27 m. The shade of a crown comes from the traced light just outside it, as on the walls beside, so a grove is dark without any setting of its own. A tree that a plate shows up close is **traced**: read its trunk and limbs off the plate in metres into `tools/plants/tracedTrees.mjs` (from two plates where there are two), say which rooms of the picture its leaves fill and which stay free, and `traced()` in `grow.mjs` grows the leaves on those limbs. `tools/plants/plateTree.mjs` turns the dots of a located photograph into metres. What lies outside the picture grows on by itself and is recorded as inferred: begin it right at the edge of the picture, in three or four lobes that overlap, with `broken` so that its shelves don't run level (A46192S). Grow a young tree at 13.4 m and let `height` make it small, or its crown gets holes (A48012). A crown on a stem of its own takes the width of its bole from `boleOf` in `src/places/outer/oldTree.ts`, never a thinner one. Never stretch a crown to keep it out of a photograph or off a walk: `high` in `src/plants/foliage.ts` limbs it up, `street` saws off the boughs over a street above its foot, and `node tools/plants/fitBoughs.mjs` turns and sizes a tree to the leaves of a plate in seconds.
- **Narrow places.** Below a `width` of 0.58 a chestnut becomes one of two slim forms, which were grown narrow. Never press a wide form that far: it turns into a column with a mast.
- **Species.** Chestnut, loose elm, airy locust, cedar, clipped yew and young fir are grown forms. Pick one with a flag on a `Planting` (`elm`, `airy`, `cedar`, `clipped`, `fir`). Before growing a new form, draw its bare silhouette against the photograph: outline first, leaves second. A grown tree planted small makes a better large shrub than a shrub planted large, because its leaves shrink with it (`sapling`).
- **Beds and shrubs.** Work from the photograph plant by plant. Model each leaf and flower at its real size, mix species, vary the height, and leave dark gaps. Let growth hang over edges.
- **Conifers.** Give a cedar the spread of its photograph: `width` 0.72 is a broad old tree, 0.34 a young one whose boughs rise. Box in turned shapes is `shorn` with a profile, with tufts of 0.32 where it has thin necks ([log](../history/log/2026-12-23-cedars-at-the-gate.md)).
- **Evergreens in tubs.** A young thuja or cypress a visitor can walk up to is a species of `src/plants/bedding.ts` (`cypress`, `weepingThuja`, `falseCypress`), not a grown tree: its sprays stay fine at 2 m. The tree in the plate decides the head: pointed, or blunt with sprays that hang over (A46154).
- **Which chestnut.** Leave the choice to the angle in rows and under a canopy: those crowns lie in tiers. Give a tree with room around it, or one that stands against the sky, `round: true`: a closed dome of leafy heads, dark inside (A46137S, A45526). `wall: true` is the sheared row. Shape them with `node tools/plants/fitBoughs.mjs`.
- **Flowers.** `src/plants/flowers.ts` has one function per species, and `src/plants/flowerBeds.ts` lays whole beds: `kerbBorder`, `paleBed`, `boxEdge`, `heap` for a loose drift of any species, `mixedBorder` for a loose summer border, `roseLeaves` for a climber's masses on a pier, `petuniaPot`, `cinerariaBand`, `leafyMound` and `pottedCinerarias` for the pot plant of a Paris May, `leafyMound` for a dense low shrub, `terraceRow` for a wall top and `rosePier` for climbers. The roses and box shoots of the pergola garden and La Maîtrise are in `src/plants/borderFlowers.ts`, with `tiedRose` for a young rose on its own stick, `ivyGeranium` for tubs and window boxes with hanging geraniums, `aster` for big round heads and `boxShoot` for dark window boxes. For flowers seen from 1 to 2 m start from `sheet()` in `src/plants/calendula.ts` and `fan()` in `src/plants/potPlants.ts`: thin curved petals, buds and spent heads, and `lowLeaves` and `crumbs` below. `capucine` in the same file is a climbing nasturtium: plant sprigs in rings up a frame, tilted outwards (`climbers` in `src/places/south/greberGarden.ts`). After changing a species run `node tools/plants/coverage.mjs --write`, or its bed loses colour with distance. Wind triangles the way their normals point, or a leaf is lit from below: `tests/plantFaces.test.mjs` checks it. Never enlarge a plant past about 1.4 times: use more of them. Start each part with `w.part(…)` so that lighter copies keep it in place. Keep leaves paler and greyer than seems right and sink the heads among them. Draw a plant or a bed alone in seconds with `node tools/plants/studio.mjs <out folder> <shot.json>`.
- **Rows and groves.** Read the spacing and the holes from the air photograph of 24 May 1925. Closed canopy goes in `src/plants/canopy.ts` as rows and spans, then check the photographs taken from the ground for trunks that block a building.
- **Neighbours share their room.** Every form was grown alone. Set 4.5 m apart they hung 15 to 45 square metres of leaf over each of the ground, where a wood has about five, so no sky showed and the ground under them was traced black. `src/plants/neighbours.ts` gives each tree a small block of numbers that says how well it grows where: worse on the side of a neighbour and in its shade, with a gap here and a spray there. Leaves go with the twigs that held them, boughs stay (A46192S). The share that goes is measured on the tree's own leaves, so groves come out alike however close they stand. A tree alone, and the open side of a row, lose nothing. The face of a group that one sees from outside stays closed to a depth of 6 m (`faced`), and leaves go only from inside: with holes in its face a row is an even scatter instead of shelves with dark seams (A48012). The card, the page's worker, mirrors, shadows and the tracer (`tools/light/tracer/neighbours.py`) read the same blocks, so nothing changes with distance. What didn't work: letting clusters go one by one, which leaves a winter tree of bare twigs, and drawing twigs in to a hair, which flickers: a twig keeps half its width or is gone.
- **From other code.** Do not draw plants yourself. `src/plants/gardens.ts` has `lawn`, `hedge`, `looseHedge`, `cone`, `conifer`, `sapling`, `soil` for bare earth under shrubs, `globe`, `bush`, `flowerBed`, `sow`, `mound` for tubs, `ledge` for troughs and edges, `climber` for a wall facing +z, and `pier`. They follow `group()`. For a building with its own matrix use `within(matrix, fn)` from `kit.ts`.
- **Shelves.** A chestnut holds its leaves in level sheets, but each bough has its own. One sheet round the whole crown makes a cedar of it, which shows on a tree that stands alone (A48012).
- **Boughs.** The end of a bough decides how alive a tree looks: long shoots that sink and turn up, a tuft at each end, and bare twigs between. See `hang` in `tools/plants/grow.mjs`, and `sprays` for an elm: arching twigs with leaves in two ranks, in round heads with limbs between. To frame a view as a plate does, let `tools/plants/fitBoughs.mjs` turn and lower the trees round the camera (A48013, A45403). Give a wall or court that lies in the sun to it as `sunny`, and add what the plate shows open to `critique/clear.json`. Ease the joints of thin wood, or it looks like wire. Do not let a plant shade itself both in its own data and in the shadow map.
- **Within reach.** Near leaves need a real outline. A tree lists the leaves within 5 m of the eye and draws only those in full (`src/plants/armReach.ts`), and the crown leaves those out. A shrub has a `reach` in `src/plants/bedding.ts`, and `curved` in `src/plants/weave.ts` draws its leaves; `src/plants/nearLeaves.ts` smooths the ones within 1.7 m, and turns the sprigs of a conifer into single needles. For Marquetry a conifer is cut with its needles (`whole` in `shape`, `src/plants/bedding.ts`); only the old way stores four corners a sprig and grows the rest on arrival (`src/plants/sprigs.ts`). The built site hands out shapes without their corners, so `src/plants/nearShapes.ts` has a worker grow the plant within reach once more, 4 m ahead of need, and keeps the last six. Test this without the corners: a dev page has them all and hides the fault. Keep relief on a leaf under 1 mm, or veins turn into stripes. For a conifer, `grow('plume', …)` is loose and upswept and `grow('spruce', …)` droops. When a building or a tree moves, run `node tools/clearTrees.mjs`: it keeps trunks and crowns out of every room.
- **What makes foliage look real.** In order of effect: light that differs from leaf to leaf, traced past the neighbouring leaves (`passes` in `tools/plants/grow.mjs`, `hollow` in `src/plants/weave.ts`). Then leaves in layers that face the light, on shoots that arch, with the dark foot of each shoot bare. A leaf keeps its own share of the traced light too (`leafShare` in `src/renderer/bounce.ts`), or a crown is one even green. Then contrast: compare brightness at the 5th and 95th percentile with a photograph. Then leaf colours near what real leaves reflect, about 0.05 red, 0.15 green, 0.04 blue. Then outline, stalks that end on their twig, and all the fine twigs.
- **A chestnut leaf** is seven plump tongues that hang like a half closed umbrella, their sides bent down from the rib and no two leaves tipped alike. Flat webbed leaflets read as maple. Fewer and larger leaves read better at 2 to 15 m than many small ones with the same area.
- **Colour of trees.** In the photographs leaves have as much red as green and four fifths as much blue: olive, never grass green. Bark is neutral grey in the sun and nearly black in the shade, never brown.
- **Shade of leaves on leaves near by** comes from `dapple` in `src/plants/treeMaterial.ts`, used by trees and shrubs. Judge shrubs in the sun too: the Gant shrubs seen from (22.3, 162.5) stand in the shade of a wall.
- **No change of plant with distance.** A lighter mesh is the same plant with leaves left out. Give a species a `whole` distance in `src/plants/bedding.ts`, call `w.keep()` before every leaf, and never let `w.coarse` decide whether a random number is drawn. `tests/steady.test.mjs` checks it. For trees, every shape in `leafShape` must keep the centre, area and spread of the full leaf, and a finish follows the distance of the tree, never the step.
- **Leaves in shade.** The light on them is traced ([soft light](../soft-light.md)): mend their paint, not their light. Leaves lifted by 1.6 looked pale and speckled to two judges (A47889). The plates have a veil, .012 on A45638S: take it off before you compare a hedge with its lawn. Compare a hedge with the grass next to it, never with a wall in the sun. Shrubs before a pale wall are dark olive, as much red as green and blue at .6 to .8 of green (A47096S).
- **Leaves from afar.** Past 14 to 24 m one leaf stands for up to ten and grows to cover for them. Drawn as one it looks like cut paper, so `spray` in `src/plants/weave.ts` opens it into slim leaves on one stalk, for the same triangles. Never draw out a big-leaved species: a laurel at 1.5 times its size had leaves 44 cm long at 25 m. Take `screen` for tall shrubs.
- **Grass.** Close by, lawns on the plates are bright blades over dark gaps (A45638S), so the turf under the blades stands in their shade and lightens only where the blades end. Even turf reads as felt, and far too dark turf as a carpet with threads on it. Colour and brightness come from A47096S: pale and strawy in sun, never golf green. Judge it against pale paving in the same picture, since plates have casts: as much red as green, about 0.6 of the paving's light (A45591S). Turf under long grass needs its own deep shade. Set no height or colour by regular waves, which show as bands ([log](../history/log/2026-12-23-grass-you-can-stand-on.md)). For a verge that is cut now and then, lay `blades` at 40 cm with `mown` 1.65 over mown turf. `rough` over mown turf shows dark threads on a light ground (A45549S).
- **A thin climber on a wall.** Trace each stem with its leafiness and lay it on the wall by the camera (`src/places/outer/greceCreeper.ts`), then hang `vineTuft` along it. Start with half the leaves you think it needs. For a full wall use `woodbineWall`.
- **Bare canes with leaves at the top.** Read each cane off the plate as a line in an upright plane (`canes` in `src/places/outer/greceSouth.ts`), then `dress` it with `roseTwig` in tufts. A whole sprig such as `roseSprig` turns a cane into a column.
- **A garden by itself.** A shot for `studio.mjs` may name `garden` and `wood`, two functions of a place, and plain `walls` behind them. Set the camera of the plate and correct the outline there, in seconds instead of ten minutes.
- **Measure a bed.** Take the haze off the plate, then compare the mean and the red to green and blue to green ratios of leaves, heads and box one by one. `node tools/plants/studio.mjs` shows shape in seconds, but its light is not the fair's: judge colour with `tools/matchScore.mjs`.
- **Cost.** Do not thin what a visitor can see. Solid leaves need no cutout, so hidden ones cost little. Check the esplanade view first, because it is the slowest.

## Test pieces

The look to aim for: heaped tubs hanging unevenly over their rims (A47096S), ragged roof borders (A45587S), pale pelargoniums and creeper columns (A47102S), uneven hanging crowns (A45403, A45526), and mown lawn with longer grass at the kerbs.

These are judged by eye. The numbers used for other crafts could not tell a good garden from a poor one.

<!-- pieces -->

### Garden by the Pavillon du Gant

| Photograph                                                                    | 2 · best                                                                 | 1 · beaten                                                               |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| ![Garden by the Pavillon du Gant, photograph](pictures/gant-garden/photo.jpg) | ![Garden by the Pavillon du Gant, version 2](pictures/gant-garden/2.jpg) | ![Garden by the Pavillon du Gant, version 1](pictures/gant-garden/1.jpg) |

- **2, 2026-12-22.** Mixed species with each leaf and flower modelled at real size. Leaves and flowers at their real size, with gaps and uneven heights. The lawn and paving still differ.
- **1, 2026-12-22.** Clumps built from leaf cards. Even, rounded clumps with leaves far too large.

Photograph: Auguste Léon, Musée départemental Albert-Kahn, [A47096S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-du-gant-grenoble-sur-l-esplanade-des-invalides/617a7a42cf8b8968b337a517), CC0 1.0.

### Lambert garden towards the bridge

| Photograph                                                                          | 2 · best                                                                       | 1 · beaten                                                                     |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| ![Lambert garden towards the bridge, photograph](pictures/lambert-garden/photo.jpg) | ![Lambert garden towards the bridge, version 2](pictures/lambert-garden/2.jpg) | ![Lambert garden towards the bridge, version 1](pictures/lambert-garden/1.jpg) |

- **2, 2026-12-22.** Mixed species with each leaf and flower modelled at real size. The stand, its pelargoniums and the loose beds are in. The hollyhocks still differ from the plate.
- **1, 2026-12-22.** Clumps built from leaf cards. The stepped flower stand is missing, and the beds are tidy cushions.

Photograph: Roger Dumas, Musée départemental Albert-Kahn, [A45593S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-jardin-de-jacques-lambert-sur-la-terrasse-de-la-gare-et-pavillon-du-gant-vue-vers-le-pont-alexandre-iii/617a7a42cf8b8968b337a3bc), CC BY-SA 4.0.

### Chestnuts beside Poland

| Photograph                                                           | 2 · best                                                        | 1 · beaten                                                      |
| -------------------------------------------------------------------- | --------------------------------------------------------------- | --------------------------------------------------------------- |
| ![Chestnuts beside Poland, photograph](pictures/chestnuts/photo.jpg) | ![Chestnuts beside Poland, version 2](pictures/chestnuts/2.jpg) | ![Chestnuts beside Poland, version 1](pictures/chestnuts/1.jpg) |

- **2, 2026-12-22.** 14,000 solid leaves on limbs that compete for light. As dark and heavy as in the plate, with sky and limbs showing between real leaves. Only four shapes repeat, and leaves seen from right below have no veins.
- **1, 2026-12-22.** Photographed twig cards on grown trees. Too light and too yellow, like a soft wall of leaves.

Photograph: Auguste Léon, Musée départemental Albert-Kahn, [A45677](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-de-la-pologne-sur-le-cours-la-reine-facade-principale/617a7a42cf8b8968b337a4bd), CC0 1.0.

<!-- /pieces -->

## What Simon said

- 21 December 2026: “the foliage, bushes, trees etc are very important for the look. they are irregular and messier which is important for the look, ie sometimes it hangs over an edge in a nice irregular way”. “it should look lush and summer-y”.
- 22 December 2026: “the trees still look super fake. needs a fundamental improvement”.
- 22 December 2026, on version 1 of the garden by the Pavillon du Gant: “this one makes it especially clear how the current foliage is lacking. see the somewhat chaotic but beautiful arrangement of the different greenery”. On the Lambert garden: “it's missing the tiered garden thing on the right hand side”.
- 22 December 2026: “we need to be absolutely state of the art”.

- 22 December 2026, on version 2 of the Gant garden: “It's definitely better.” “The grass looks completely flat. It needs some texture. I think that will be pretty important.” On the Lambert garden: “that's looking way better”.
- 22 December 2026, on the trees live in release 8, before version 2 of the chestnuts: “the trees need to be a bit better”. By the wine towers, the foliage “doesn't look very realistic”. The tree shadows on the wall are “really nice”, but “too sharp”.

Simon has not seen version 2 of the chestnuts yet.

## Lush planting against a wall

Made for the Maison d'Alsace (A48013), after Simon wrote that "the real photo foliage looks way more lively and lush".

- `woodbineWall` in `src/plants/flowerBeds.ts` grows Virginia creeper in strands that taper upward and spread at the foot. Its leaves hang tip down in five leaflets close to the wall. That overlap, like slates, is what makes it read as real.
- The core of anything clipped wears `finish('leaves', …)`, so that leaves show in every gap. Never leave a plain dark core behind loose tiles.
- A lawn that the plate shows deeper than others gets a `tint` in `grassPlot`. Leave the shared lawn colour alone.
- `clippedBlock` is a hedge plant cut square. `heap('bigleaf', …)`, two or three domes run together, is a loose shrub. `heap('bankleaf', …)` is a bank of large hanging leaves. `shaggyRim` is uncut grass along a lawn's edge.
- Check the sun of the photograph first. The same planting looked dull at the wrong hour and alive at the right one.
- Drooping, broad leaves read as lush. Stiff, upright, narrow ones read as cuttings stuck in soil.

## Tried and dropped

| Tried                                                          | Why it was dropped                                                                                          |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Coloured polyhedra for flower beds                             | Read as toys                                                                                                |
| Leaf tiles on a dark block for low edging                      | The block shows at the foot and the corners                                                                 |
| Flower heads as one flat patch in the middle distance          | They look like coins. Make them smaller, with a ragged outline                                              |
| Lobed leaves drawn with few corners                            | They turn into stars in the middle distance                                                                 |
| Photographed twig cards on grown trees                         | Leaves two to three times too large, sparse round crowns, insides too light and yellow                      |
| Boughs of a detailed tree photographed from 16 sides and relit | Full and heavy from afar, but smears into moss within about 15 m. Its large cutouts also overlap many times |
| Fewer than about 10,000 leaves on a tree                       | Limbs and sky show through as they never do in the plates                                                   |
| Storing the leaves of each tree shape separately               | 39 MB. Sharing one modelled spray took 13 MB and looked the same                                            |

## Next

- Grass with texture and depth. It came up first in the Gant garden.
- Plants on and around the wine towers.
- Hollyhocks and lawns in the Lambert garden.
- 22 December 2026, on frame time: “We should avoid removing details that we added, though, for performance.” “Instead, we should find efficient ways to get to our goal of having extreme levels of detail everywhere, but it still runs efficiently somehow.” So save on what cannot be seen, never on leaves, hedges or shrubs that a visitor can see.
