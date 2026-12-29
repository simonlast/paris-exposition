# Gardens by the bridge, and period furniture

Lambert's gardens, the Ganterie, Pomone and the Place Clichy court. Furniture is in `src/kit/furniture/`, and `sites.ts` lists every position with its photograph. Evidence: [furniture](../../research/reviews/life.md) and the atlas pages for [Pomone](../../research/atlas/pomone.md).

## Settled positions (x, z)

| What | Where |
|---|---|
| Ganterie | 14.9, 137.07, glass roof hipped at both ends, tiles 86.5 by 55.25 cm ([evidence](../../research/atlas/gant.md)) |
| Bed by the Ganterie's garden porch | `cornerBed` in `src/places/lambert/lambert.ts`, outline in `src/places/lambert/lambertSites.ts` |
| Guidepost | 30.3, 148.15, on the lawn, boards facing 236 degrees |
| Lamp post before plot 44 | 47.65, 140.07, where A47967S and A47096S cross |
| Pomone, centre | 41.28, 117.42 |
| Galerie des boutiques, plan 50 | 21 bays of 5.94 m, pier axes from z 109.63 to 234.37, face x 57.55, piers 1.0 m deep, shop fronts x 60.75, floor 0.634 rising to 0.80. All of it is in `src/places/galerie/layout.ts` |
| Raised walk before it | x 52 to 57.55, z 141.62 to 196.5, level with the Clichy platform |
| La Maîtrise, centre | 40.90, 226.00. Front faces west. Steps, porches and lobbies in `src/places/maitrise/maitriseSites.ts`, gardens round it in `src/places/maitrise/maitriseGarden.ts` |
| Steps south of it | top edge starts at 45.3, 236.3 and bows out to 238.6 at x 55.6 |
| Mast on La Maîtrise's terrace | Left out. It stood at 51.6, 205.8 in May and June (A45532S, the air photographs). A47099 of 24 September looks straight at that spot and shows open ground |
| Third great jar | 45.5, 215.32, at the corner of the pavilion, behind the end of the fence |
| White figure and the eight-sided lawn west of the steps | 36.2, 205.45. Outline `figureLawn` in `src/places/maitrise/maitriseGarden.ts`, read from the aerial |
| Clichy displays | 40.4, 160 and 40.1, 194.36, each 11.7 by 15.7 m. The southern one must stay out of the right edge of A45532S, which stops it going further south. A45499S and the spacing of the two roofs in the 1925 plan photograph would put it another 0.1 to 0.4 m south |
| Lambert gardens | mirrored about -1.05, 172.4 |
| Archer | 36.42, 170.3 |
| Small pale woman | 37.1, 172.4 |
| Seated figure | 47.6, 173.1 |

## Who does what here

The trees owner grows the plants, the statues owner makes the figures, and this page's furniture is chairs, stands, pots and signs. Fill pots through `src/plants/gardens.ts`.

## Traps

- Pomone's glass over the door is traced, not drawn: change `tools/pomone_glass.py` and run it, never `src/places/pomone/pomoneGlass.json`. Its layers lie 1 mm apart, and closer ones flicker.
- Pomone's gilded gate is raised from the plates by `tools/pomone_gate.py`. Other beaten or carved sheets in raking light can be read the same way.
- Pomone's rooms are cut out of solid blocks by `insidePomone()`. It must stop short of cut corners, in the TypeScript and in the shader, or a dark slit opens in the wall. The skin of the stair towers ends 3.12 m from the axis: what the stairs need must stand further out than that.
- Pomone's terraces and roof carry one close, almost level row of blunt-leaved plants with a few dull pink flowers. It stands back from the coping and nothing hangs over. A45587S in June and A47152S in September agree. `terraceRow` in `src/plants/flowerBeds.ts`.
- The band under Pomone's cornice is buff down to a zigzag, twelve waves to a wall with a low point at each corner (A47152S). The upper line swings half as far.
- Pomone's stair towers: nothing may end at the same height as another part. The roof sheet of each step hides the rest, or they flicker from above.
- `landscape.ts` plants avenue trees only where a visitor could walk. A new obstacle there deletes a tree and reshuffles the rest. `tests/life.test.mjs` checks it.
- A whole number written into shader text (58, not 58.0) breaks the shader, and the surface vanishes without a word. Wrap it in `float()`. `perf:check` reports it as WebGL error 1282.
- The Ganterie's plaster is the `coat` finish in `src/kit/finishes.ts`, named by its four colours. Vertex paint with zero alpha gets the same clean white (`src/places/gant/gantTile.ts`).
- `simplify()` in `src/renderer/tiers.ts` thins loose parts at random, which tears a cut face open far away. Such a template hands in its own distance shapes with `keepTiers`. They fit one size only: place it at any other scale and they are dropped without a word.

- The scrolls of the gallery's fascia live in `src/places/galerie/scrolls.ts` only. After a change run `node tools/galerieChart.mjs`, or the paint will not match the carving. From 14 to 34 m the carving takes on the tone and slopes of the drawing at its place, and simpler versions come at 30 and 75 m, so that nobody sees them come. `npm run test:renderer -- walkUp` must pass after a change.
- The gallery's lacquer is any shape named `glazed lacquer`: its vertex paint is the strength of a dark mirror, so keep it a neutral grey. A cool one turns navy under the sky.
- Solve a camera here with something on the ground as well as the building. A47095 was 45 cm too low until the kerb arc from the aerial (centre 20.3, 267.3, radius 21.7) went into the fit.
- Count the piers of the arcade twice before you fit a camera to them. They are all alike, and A47095 was once solved one bay off, which hid that La Maîtrise stood 2.89 m too far south.
- Lambert's flower tubs have six sides, a corner towards each end of the avenue, and two teeth to a side. In the west they stand 12.5 m from the garden's axis, two metres in from the kerb. They hold ivy-leaved geraniums, white to lilac pink (`ivyGeranium`, A47096S).
- Lambert's shafts are of two kinds. On the four tall ones the upper ropes cross and the lower rows hang from two opposite sides. On the low ones the ropes hang side by side, a second row half a step round. Buds have six broad leaves and six narrow ones (A45591S, A46194S, A47096S).
- Behind the woman with the sword: one dense russet peak, 5.8 m high and 3.8 m across, and by her a shrub pressed to one side, bare at the left and in leaf at the right (A45568S).
- Before Lambert's eastern flower stand, from the wall out: dark bushes, a row of red pelargoniums, a low pale hedge from plinth to plinth (A45593S). Pomone's troughs: a narrow-leaved evergreen with few red heads (A45588S).
- The western lawn south of the street is `westAnnex` in `src/places/lambert/lambertSites.ts`: a blunt nose towards the avenue, then on round the back of Goldscheider's shop and in along its southern wall to z 218.3. Ground in the vertical air photograph reads 0.75 m too far west here.
- The western garden is planted as in September (A46194S, A46336S): petunias in the tubs, a low dark red carpet, a broken blue band, a bank of geraniums, a leafy column on each side of the stand and dark shrubs behind its wings. See [the log](../history/log/2026-12-23-lambert-west-planting.md).
- The street lamp south of the western garden has one lantern (`gardenLamp` in `src/places/south/avenueLamps.ts`). A45591S shows none with three. Two more stand on the eastern kerb at z 186.8 (A47087S) and z 146.5 (A45593S), `quayLamps`. No lamp stands in the roadway of the quay.
- Lambert's lattice was a strong orange-red in June and had bleached to pale pink by September. We show June (`docs/critique/rules.md`).
- A45532S has the sun due east: the mast's shadow and the edge of the arcade's shade both run west. A thin shadow on the ground gives the hour better than the walls do.
- `src/south/number42.ts` and La Maîtrise's garden share one outline for the lawn, `figureLawn`. Do not draw a second kerb there.
- La Maîtrise's marble is the `marble` finish. Paint 0xf0ece2 gives white with grey veins, 0xcfc6b4 the brown net.

## Open

- The bed between La Maîtrise and the wine tower is orange and knee high, but low and pink with an open path through it in A45532S (18 June). A47206S, from another month, has it high.
- The back door side of number 42 is inferred.

The order to take these in is in [the record](../critique/views/gardens-by-the-bridge.md).

- Every display window of Place Clichy is two panes that meet in a flat point, 57 cm forward of the reveals (`showcase` in `src/places/clichy/clichy.ts`). The lawn nude in the mirror of A45499S gives the angle, 24 degrees. A pale figure above the lower cloth of the southern window, and a pole with a dark pennant beside it, are not explained yet. The windows on the west and towards the gallery repeat it, inferred. The panes carry the shops' true mirrors.
- What the west and north windows of Place Clichy held cannot be made out. They repeat the pleats of the long window. Inferred.
- Place Clichy's gallery is settled from A45571X, A45590 and A45568S, solved together. Two rows of pillars at x 47.8 and 50.55, and z 165.4, 169.95, 172.05 and 177.4; underside of the beam at 3.34 m and roof at 4.02, both above the court and so 2.6 and 3.3 m above the gallery's own floor. There is no third row: what looked like one is the eastern row. The lawn pavilion's red and gold posts stand 5.4 and 6.4 m from its middle. Don't fit any one of these cameras alone.
- Place Clichy is one smooth pale coat, with no joints or blotches (A45571X, A45499S): its two plaster colours are named `coat` in `src/kit/finishes.ts`. The arcade's planters are 44 cm high and 1.46 m wide, read from A47099.
- The camera of A45499S is fitted on the bridge's surveyed south-eastern pylon and the stone nude together. Keep the pylon in any new fit: without it the lens came out 6% too long and the pylon 17% too wide. With three more plates it put the northern pavilion at (40.4, 160). Its z is good to 0.3 m.
- Place Clichy's roof steps are its outline moved in by 1.45 and 2.75 m (`inset` in `src/places/clichy/clichy.ts`), measured on the cut corners in A45499S. Don't scale the outline: that makes the cut corners too long.
- The drawing in the open screen on Place Clichy's roofs, a fountain between saplings, is traced in `screenRods` in `src/places/clichy/clichy.ts` from A45571X laid flat on its four clipped corners.
- A47098, a fourth photograph, agrees with that gallery to a few centimetres once its camera stands on the raised walk. It gives the underside of the beam, the window heads of the southern pavilion, its door and the foot of its lettering, all within 15 cm of 3.4 m above the court. The seated figure stands at (49.14, 171.16), where the sight lines of A47098 and A45571X cross; its true pose, in profile and bent over raised knees, waits for the statues. Behind it stand two red fences, see below.
- The beds of Place Clichy's gallery (`beds` in `src/places/clichy/clichySites.ts`) stop for the way through. From the front: red pelargoniums, a grey-blue ribbon, then cannas and mixed flowers. A45571X.
- The woman with the sword stands at (36.29, 171.0). Her place, the northern pavilion and the cameras of A45568S, A45590, A45571X and A45499S were solved together; each alone had been fitted on things placed from itself. She now lines up in all of them.
- Lambert's far fence has eight rosettes along the court, from v -4.8 to 2.63, with a ball on the post at each end (A45590). The southern corner steps back at v 2.63, 3.1 m further north than we had it: the posts in A45499S, A47098 and A45590 cross there. From the step five rosettes run to (30.6, 7.55), where the sight lines of A45499S and A47098 cross. That rail runs level at y 1.55 to 1.6, so its foot does not follow the turf. How the fence goes on from there to the front no plate shows, only that A47098 does not see it: inferred, one straight run. The bushes stand inside the fence. No plate shows the far side of the western garden: it has two northern corners.
- The white nude's lawn has the same red fence, 1.7 m inside its northern edge (A47098): seven rosettes along z 194, one more to the corner post at x 29.2, and three going south. The size of the rosettes puts it at 41 m from the camera, and A45499S, which would see anything nearer, does not. Its western end at x 20.55 is inferred from the seven of the other fences.
- The terrace of Place Clichy's gallery falls from y 0.75 at x 52 to 0.58 at the head of its steps (`floorAt` in `src/places/clichy/clichySites.ts`). Six step noses in A45590 and the feet of the pillars in A45571X agree. The steps are 36 cm deep and 13 cm high; the kerb at the foot of the bank is at x 43.02.
- The mannequins in the Ganterie windows wear the carved head of the bridge's mannequins ([how](../../tools/storefront/heads/README.md)). Their clothes are still plain up close. No photograph shows the windows on the garden side. There the grey curtain of the street windows is drawn across, `drawnCurtain` in `src/places/gant/gantDisplay.ts`.
- The small stone post beside the woman with the sword is a fountain: a girl with raised arms under a scroll of flowers, on a disc over a round basin (A45568S, A45590). It is the casting `clichy-marble`. It is not a horned mask, although it looks like one at low resolution.
- Lambert's great lawns and their kerb come down 16.5 cm to the court on the far side (`dip`, from A45568S and A45590). The turf by the small fountain and the woman with the sword is at y 0.14. The western lawn is taken to match.
- The rosettes of the fence are eight white loops that cross, eight more behind, and a ringed boss, over swelling olive ground (`medallion()` in `src/places/lambert/lambertStand.ts`). A45571X shows them closest.
- The fruit and flowers on both sides of the arcade's piers are one casting, `arcade-fruit`. No plate shows the side toward the shops.
- The arcade's frieze is drawn by `tools/galerieChart.mjs`, one leaf at a time, for near and far alike. The great C is the brightest piece and is laid in small scales. The frontal plate and the text on it are in *La Construction moderne*, 6 September 1925, pages 577 and 578. Measure from them and link them only.
- La Maîtrise's upper storeys are settled from A47095, A45572S and the air photograph together (`upper()` in `src/places/maitrise/maitrise.ts`). The piers of the arcade still lie up to 13 pixels of 1,870 off in A45572S. The jars, the stair and the planting before the north wall were redone from it on 23 December.
- The bank north of the great stair has two states. A45499S (18 June) shows mown turf with a row of dark red leaves along the top, as built. A45572S (22 June) shows it planted: dark red leaves, a line of pale blue flowers, then loose green plants down to a row of tilted pots along the kerb. Keep the turf, or A45499S loses its corner.
- The court between Lambert's eastern lawn and the terraces lies 18 cm lower than the avenue (`clichyFloor` in `src/ground/clichyFloor.ts`). A45499S gives 16 to 22 cm and A45590 9 to 16 cm, each solved with the height of the court left free. Walls, stairs, banks, kerbs, the sword bearer and the eastern lawn's edge take their feet from it, and go down to y -0.4. The floors of the terraces have not moved, and both stairs have six risers.
- Pomone's walls carry the mould itself, averaged from its copies on A45588S and A45587S (`tools/pomone_garden.py`, called by `tools/pomoneGold.py`). Its courses run level round the house, so a wall only needs to know how far along the mould starts: measured on A47152S for the wings and the slanted faces of the stair towers (table in `pomone.ts`), inferred between them. Towards the court all marks are brown, in the shade of the garden some are pale. Only the drum still has fans and sheets drawn by hand. All walls end in one line 1.42 m up, except at the stair towers. In CNAM-II-4 everything ochre looks black, so take no tones from it.
- Chairs before Pomone: CNAM-II-4 gives two rows of open folding chairs with folded ones behind (`against` in `src/kit/furniture/sites.ts`). The ground there is at y 0, as the nine steps of A47152S confirm. Only the court south of it lies lower.
- The kerb before the bank north of the great stair is old stone, with one broken block mended in pale mortar (`oldKerb` in `src/places/maitrise/maitriseTrim.ts`). Its joints are placed from A45499S.
- The grass north of La Maîtrise ends in a slant, from the stair to the marble box by the column (`turfFront` in `src/places/maitrise/maitriseGarden.ts`). A45572S and A45532S agree to 0.3 m. It had been drawn square.
- The walk west of La Maîtrise is level. A47206S, solved on the building alone, has the foot of the stair, the chairs halfway and the near chairs at one height within 15 cm. So the fall that A47095 shows is on the south side only, and still has one source.
- The north tea room's curtain is half drawn on 18 June (A45532S) and open on 22 June (A45572S). We follow the first: it is the closer view.
- The ground south of La Maîtrise fell towards the road. A47095 solved on the building alone gives a level lens 0.86 m above the scene's ground, so the walk lay about 0.3 m lower at the drinking fountain and 0.5 m at the kerb. The scene is level there. Its camera splits the difference: walls and ground are each off by about 10 pixels of 2,560, and the chairs look a sixth too large. To cure it, lower the ground, not the camera.
- La Maîtrise's column figures (`src/places/maitrise/maitriseCrest.ts`) are simple draped stand-ins. Four modelled groups, 1.8 to 1.9 m tall, replace them and their drums, feet at y 6.356.
- La Maîtrise's flower beds: the outline is `roseBeds` in `src/places/maitrise/maitriseGarden.ts`, the planting `maitriseBank` in `src/plants/flowerBeds.ts`, from A47206S.
- La Maîtrise: build the hall, its stair and the tea room (*La Construction moderne*, 6 September 1925, plan p. 582, plates 195 and 196) and let people in.
- La Maîtrise's tall window stands at x -5.72 from the middle of the plot, flush with its piers, and the 17 steps end there. A47206S alone cannot show its depth; A47095 does.
- The arcade's shops: only bays 13 to 15 (A47099), 2 (A45587S) and 19 (A45572S) are read from plates. The rest repeat the glazed door and the portal with a dark room or a drawn curtain behind. No goods, unless a plate turns up.
- Pomone: the hall photograph shows the boudoir's divan and the smoking room's cabinet with its globe, and only those are built. No picture of the study is known, so it is behind a curtain.
- Not placed yet: the bicycle in A45506, notice boards in A45579S, the Polish kiosk in A47242S and A47243S, hedges behind the chairs in A45594S.
