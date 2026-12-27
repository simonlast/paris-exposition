# Flags and banners

[All expert areas](README.md) · code in `src/kit/flags` and `tools/flags` · kept by the thread that makes signs and lettering

## Best method

- **Record soft cloth, keep every moment.** `tools/flags/cloth.mjs` hangs a sheet of wool bunting from its rope: 170 g to the square metre, 25 N/m of shear and 1.5e-4 N·m of bending, folds that touch, slide and never pass through each other, and air that pushes on each face. `node tools/flags/bake.mjs` closes 28.8 seconds of it into a loop and packs all 288 moments, to within 3 mm, in `src/kit/flags/cloth.bin`. The scene plays them back on the graphics card, on a smooth curve through four moments.
- **Close the loop with the cloth itself.** Every kind runs for more than two minutes. `bake.mjs` tries the stretches of 28.8 seconds that begin at rest, leads the cloth over the last twelve seconds back to how it hung at the start, with its folds still kept apart, and keeps the cleanest. `tools/flags/tangle.mjs` counts the threads that pass through a face. A tidy flag has fewer than ten. `CLOSE=1` closes a loop again without running the cloth.
- **Quite still, then a light breeze.** Simon wants flags that are totally still at times and move a bit every so often. A recording holds two light breezes with no air at all between them (`summer` in `tools/flags/kinds.mjs`), so the cloth is at rest at its start and halfway. `src/kit/flags/breeze.ts` keeps each flag waiting at a rest, without any movement, until the next breeze reaches it. One crosses the fair about every 42 seconds, at 3 m a second, so neighbours catch it a moment apart. All of it follows from the clock.
- **Still must mean still.** A net that never comes to rest without wind has an error in its solver, and swings too much in wind as well. Check it in still air before anything else. Smaller nets need softer cloth and finer steps.
- **Soft means soft.** Cloth in a simulation is almost always far too stiff. Ours was 3,000 times too hard to bend, and looked like oilcloth until that was found. Check a new cloth in a stronger breeze against film of a real flag.
- **Pick a kind** from `tools/flags/kinds.mjs`: `streamer` (8.4 by 1.9 m), `calm` (a pointed pennant, 6 by 1.1), `limp` (a large flag in still air), `square` (an ordinary flag), `swallow`, `pennon`, `bunt` (a string of small ones), `strip` (narrow, gathered on a short arm) and `gonfalon` (a tapered banner on a bar, tied in at the foot). The two pleats at the foot of a `gonfalon` come from `pleats` in its cut. Any kind can be drawn larger or smaller. Add a kind only when a photograph shows a cloth that hangs in another way.
- **Hang it** with `mast(pole, x, y, z, { kind, design, drop, size })` from `src/kit/flags/mast.ts`, inside the frame of the building. It builds the pole with its taper, cap, ropes, cleat and toggles. For a pole that stands already use `raise(…)`. A building whose shape is made by a worker (Poland, Spain, the Soviet Union) must call these outside that shape, see `src/places/cours/index.ts`.
- **Designs** are in `src/kit/flags/bunting.ts`: dyed wool, sewn in strips 46 cm wide, with felled seams, a folded hem and a canvas edge at the rope. Fine creases run through them, too small for the recording, which stay with the cloth as it moves. Sun comes through one layer and is stopped by two. Keep dyes darker and greyer than they seem in the hand. Bright red and blue were the first thing that looked false.
- **One wind.** `windBearing` lies along the wind of the trees and the river and blows from the west, as in A45530 and A73765X. Photographs of other days show other winds. Large cloths swing slower than small ones, and no two flags start together.
- **Little wind.** In nearly every photograph the cloth hangs down along its pole. A flag that stands out belongs on a high roof or to a small light cloth.
- **A comparison never moves.** At clock 0 each flag has a fixed pose, set by `begin`. Choose it so that the cloth lies as in the photograph.
- **Try a change** with `RUN=1 node tools/flags/bake.mjs square`, two to five minutes for each kind and a quarter of an hour for `streamer`, and pack all of them with `node tools/flags/bake.mjs`. After a new recording every `begin` must be chosen again.
- **Look at one alone** in three seconds: `node tools/flags/stage.mjs out.jpg square spain "0/20/6/0/40/40 5/60/6/0/40/200"`. Each view is seconds, turn, distance, height, field of view and sun. `FILM=folder FRAMES=120` writes a film.
- **Cost.** All flags share one program and one picture of the movement. The computer sets one number for each flag and frame. The rest happens on the graphics card. The recording is 1.7 MB to download. A worker unpacks it, so that opening the scene does not wait. Unpacked it holds 64 MB on the card.

## Size first

Solve the pole from two photographs, or from one line of sight and the plan, then read the cloth against it. The length of the bands down the pole gives the length of the sheet. The hoist can be read only when the flag stands open, or from the shape of the gathered head. A sheet taller than it seems is the usual mistake: in still air an ordinary flag of 3.9 by 2.6 m hangs as a strip half a metre wide.

## Every flag

A design is shown only where a photograph shows it, or where a country is documented and its flag of 1925 is known. Everything else is one plain cloth, or no flag.

| Place | What hangs there | Evidence | Inferred |
|---|---|---|---|
| Sèvres garden, by the wine tower | French colours, 8.4 m long, pole 15 m | A46215S, A45557S; bands 2.5, 3 and 2.9 m | Hoist 1.9 m |
| Sèvres garden, west | French colours, 4.8 m long, pole 10.5 m | A45501S, A45520S, A45583S | Hoist 1.1 m |
| Belgium | Two large flags, almost black | A47136S, A48040S | National colours, size of the sheet |
| Main gate | Two banded masts, strings of small rust and olive flags | A47920 | Number of flags |
| Poland | Pointed pennant 10 m long, in the brown of its mast | A45411S, A45412S | One colour |
| Spain | Red, yellow and red | A45542S | Size |
| Denmark | Two swallow tails, 2.7 by 1.35 m | CNAM-II-74 | — |
| Soviet Union | Red with gold at the head, on the staff of the tower | A45530, A73765X, both sight lines meet the staff | Drawing of the emblem |
| Turkey | Red with white, on the wound mast of the pavilion | A45418 | Crescent and star |
| Austria | Red, white and red, at the head of the striped mast by the river | D-117_0024, from the air | A bright middle stripe between darker cloth, 2.5 to 3 m long. The reds are inferred |
| Japanese house | The red sun on white, 7.2 by 4.8 m, on a mast 18.7 m high in bands of black and white | D-117_0024 shows it whole, CNAM-II-82 its foot between two rough posts, A45712S the cloth over the roof. The three lines of sight meet within half a metre | Length of the sheet. Raised after 24 May: the plan from the air has no mast |
| Greek house | A white cross on blue, 2.1 by 1.4 m, on the staff of the leaning pier | D-117_0024 shows a pale cloth there, a metre below the head of the staff. The film renders blue as pale and shows no pattern, so the design is inferred: the flag of the republic on land, [without the crown since March 1924](https://en.wikipedia.org/wiki/Flag_of_Greece) |
| La Corne d’Or | Yellow and navy strips on the quay | A45418, A45566S, A45687 | The red badge on the yellow one is too small to read and is left out |
| Poiret’s boat | Small red and white flag over two orange lanterns | A45420S, A47104S cross | Stripes |
| Goldscheider | Two plain pale flags | A47970 | — |
| Iron gates | Blue, white and dark cloth rolled along a slanting staff | A47963 | The dark part is taken for red |
| Britain | Four tall banners with the arms of the kingdoms | A45534, A45536, A45525 | `gonfalon`, badges from engravings of 1909. The fourth is known only by its shadow |

**Air photographs show flags.** At full size D-117_0024 has the sun of Japan and the bright middle stripe of Austria, which nobody had seen in the small copy.

**Placed twice.** The flag of A45557S stood on a roof by the Martel trees until December 2026. Its line of sight also meets the 15 m mast by the wine tower, at the right height, so it is that one.

**Seen but not placed.** A small pale flag far behind the arcade in A47152S, outside the fair. Two poles by a white pavilion and one more tricolour in A45592S, whose camera is not solved. A dark flag on a mast at the right edge of A73765X.

## Test pieces

<!-- pieces -->

### French colours by the wine tower

| Photograph | 4 · best | 3 · beaten | 2 · beaten | 1 · beaten |
| --- | --- | --- | --- | --- |
| ![French colours by the wine tower, photograph](pictures/wine-tower-flag/photo.jpg) | ![French colours by the wine tower, version 4](pictures/wine-tower-flag/4.jpg) | ![French colours by the wine tower, version 3](pictures/wine-tower-flag/3.jpg) | ![French colours by the wine tower, version 2](pictures/wine-tower-flag/2.jpg) | ![French colours by the wine tower, version 1](pictures/wine-tower-flag/1.jpg) |

- **4, 2026-12-23.** At rest until a light breeze comes, an error in the solver removed. The folds are softer and the cloth hangs without moving between breezes. The red is still less open than in the photograph.
- **3, 2026-12-22.** Cloth a thousand times softer, every moment recorded, folds that keep apart, almost still air. Long upright folds, widest where white meets red, and a foot that comes back to the pole, as in the photograph. In the film a fold still nicks another for half a second.
- **2, 2026-12-22.** Softer wool that gathers in long folds, small gusts, visible ropes and seams. It gathers, but into thick lobes, and the foot curls away from the pole.
- **1, 2026-12-22.** Simulated wool, stiff, steady light wind. The cloth opens like a board. Its lobes are thick and puffy, and too little of it falls along the pole.

Photograph: Auguste Léon, Musée départemental Albert-Kahn, [A46215S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-grandes-urnes-devant-le-pavillon-de-la-manufacture-de-sevres-et-tour-de-champagne/617a7a42cf8b8968b337d295), CC0 1.0.

### Soviet flag over the bridge shops

| Photograph | 2 · best | 1 · beaten |
| --- | --- | --- |
| ![Soviet flag over the bridge shops, photograph](pictures/soviet-flag/photo.jpg) | ![Soviet flag over the bridge shops, version 2](pictures/soviet-flag/2.jpg) | ![Soviet flag over the bridge shops, version 1](pictures/soviet-flag/1.jpg) |

- **2, 2026-12-22.** Simulated flag on the staff of Melnikov's tower, found by its sight line. It appears between the shops at the place and height of the photograph.
- **1, 2026-12-22.** No flag. The red flag of the photograph was missing.

Photograph: Auguste Léon, Musée départemental Albert-Kahn, [A45530](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-boutiques-sur-le-pont/617a7a42cf8b8968b3379ef9), CC0 1.0.

<!-- /pieces -->

## What Simon said

- 22 December 2026: “flags need work everywhere, we should have an expert entry for flags, which need to subtly move and be more realistic”.
- 22 December 2026, on the first film: “The flag is a bit better, but it still feels quite stiff, to be honest. It doesn't look real.”
- 22 December 2026: “maybe we just need to spend a lot more effort on the recording”, and “the waving should be subtle … like the leaves and the foliage and the flags can like very subtly move, but it should be like sort of a relatively still summer day”.
- 23 December 2026: “i think the flags should sometimes be totally still, and then move every so often a bit”.

## Tried and dropped

| Tried | Why it was dropped |
|---|---|
| A sine wave run through a flat sheet | It ripples like water. Cloth hangs, folds and swings |
| A stiff sheet in the simulation | Thick, puffy lobes that a blind judge called inflated |
| A mean shape and 14 shapes added to it | Small and enough for a swing, but it smooths away every fold that travels. This was half of what looked stiff |
| One wind for the whole cloth | It moves as one piece. Eddies must be smaller than the flag |
| Folds that cling to each other | A blind judge saw the same folds survive every swing, like a frozen rope. Wool slides on wool |
| A slack rope beside the pole | It showed through the cloth as a brown line. The free fall is now hauled tight, inside the reach of the flag |
| Mixing the end of a loop into its beginning | Two differently folded cloths were blended, so hundreds of threads passed through each other for two seconds, on every flag |
| A net as fine along as across | Folds run down the cloth. Points spent across it give more of them for the same size |
| Breaths of 1.5 m/s on the long flags | They lifted 40 degrees from the pole. Too strong for a still day |
| Folds that touch at half their width | Layers cut through each other in the loose end, and a critic found it at once. Folds now keep 0.8 of a cell apart, and the packing pushes any left over apart again |
| Every small pennant alike | Reads as a pattern at once. Size, spacing, dye and turn now vary along the string |
| A flat strip on an arm | Looked like a painted board. It is gathered at the arm and hangs in folds |
| A flag placed from one photograph | Two stood twice: the line of sight met another mast further away. Look for the mast behind first |
| Going through the threads forwards and backwards by turns | Meant to even out errors. It drove the small flags round their pole for ever |

## Next

- Two rests in every recording means two still poses for each kind. More would make a string of small flags more varied.
- Threads still pass through each other in the hidden first fold of `calm` (about 80) and in `swallow` (about 24).
- The staff and flags of A45592S, once its camera is solved.
