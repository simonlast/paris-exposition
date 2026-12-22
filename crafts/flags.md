# Flags and banners

[All expert areas](README.md) · code in `src/flags` and `tools/flags` · kept by the thread that makes signs and lettering

## Best method

- **Cloth is simulated, not drawn.** `tools/flags/cloth.mjs` hangs a sheet of wool bunting from its rope, with real weight, stiffness and air, and lets it fall and stir for half a minute. Folds, the gathered top corner and the swinging fly all come out of that. `node tools/flags/bake.mjs` closes each run into a loop and boils it down to a mean shape and 14 shapes that are added to it, in `src/flags/cloth.bin`.
- **Pick a kind** from `tools/flags/kinds.mjs`: `streamer` (8.4 by 1.9 m), `calm` (a pointed pennant, 6 by 1.1), `limp` (a large flag in still air), `square` (an ordinary flag), `swallow`, `pennon`, `bunt` (a string of small ones) and `strip` (narrow, gathered on a short arm). Any kind can be drawn larger or smaller. Add a kind only when a photograph shows a cloth that hangs in another way.
- **Hang it** with `mast(pole, x, y, z, { kind, design, drop, size })` from `src/flags/mast.ts`, inside the frame of the building. It builds the pole with its taper, cap, ropes, cleat and toggles. For a pole that stands already use `raise(…)`. A building whose shape is made by a worker (Poland, Spain, the Soviet Union) must call these outside that shape, see `src/cours/index.ts`.
- **Designs** are in `src/flags/bunting.ts`: dyed wool, sewn in strips 46 cm wide, with felled seams, a folded hem and a canvas edge at the rope. Sun comes through one layer and is stopped by two. Keep dyes darker and greyer than they seem in the hand. Bright red and blue were the first thing that looked false.
- **One wind.** `windBearing` lies along the wind of the trees and the river and blows from the west, as in A45530 and A73765X. Photographs of other days show other winds. Large cloths swing slower than small ones, and no two flags start together. All of it is played at 0.7 of its speed, so that it reads as still summer air.
- **Little wind.** In nearly every photograph the cloth hangs down along its pole. A flag that stands out belongs on a high roof or to a small light cloth.
- **A comparison never moves.** At clock 0 each flag has a fixed pose, set by `begin`. Choose it so that the cloth lies as in the photograph.
- **Look at one alone** in three seconds: `node tools/flags/stage.mjs out.jpg square spain "0/20/6/0/40/40 5/60/6/0/40/200"`. Each view is seconds, turn, distance, height, field of view and sun. `FILM=folder FRAMES=120` writes a film.
- **Cost.** All flags share one program and one picture of the movement. The computer works out 14 numbers a flag and frame, 0.1 ms for all of them. The rest happens on the graphics card: 8 draws, 94,000 triangles from close by, 6,700 from 300 m. The movement is 2.8 MB to download and 12 ms to read.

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
| Turkey | Red with white, on a pole with a wound red band | A45418, one sight line | Crescent and star, exact place |
| La Corne d’Or | Yellow and navy strips on the quay | A45418, A45566S, A45687 | The red badge on the yellow one is too small to read and is left out |
| Poiret’s boat | Small red and white flag over two orange lanterns | A45420S, A47104S cross | Stripes |
| Goldscheider | Two plain pale flags | A47970 | — |
| Iron gates | Blue, white and dark cloth rolled along a slanting staff | A47963 | The dark part is taken for red |
| Britain | Four tall banners with the arms of the kingdoms | A45534, A45536, A45525 | See `src/britishBanners.ts`, an older method |

**Placed twice.** The flag of A45557S stood on a roof by the Martel trees until December 2026. Its line of sight also meets the 15 m mast by the wine tower, at the right height, so it is that one.

**Seen but not placed.** A small pale flag far behind the arcade in A47152S, outside the fair. Two poles by a white pavilion and one more tricolour in A45592S, whose camera is not solved. A dark flag on a mast at the right edge of A73765X.

## Test pieces

<!-- pieces -->

### French colours by the wine tower

| Photograph | 2 · best | 1 · beaten |
| --- | --- | --- |
| ![French colours by the wine tower, photograph](pictures/wine-tower-flag/photo.jpg) | ![French colours by the wine tower, version 2](pictures/wine-tower-flag/2.jpg) | ![French colours by the wine tower, version 1](pictures/wine-tower-flag/1.jpg) |

- **2, 2026-12-22.** Softer wool that gathers in long folds, small gusts, visible ropes and seams. It gathers and swings as in the photograph, and the red end returns to the pole. The colours are cleaner than on the plate, whose dyes have shifted.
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

## Tried and dropped

| Tried | Why it was dropped |
|---|---|
| A sine wave run through a flat sheet | It ripples like water. Cloth hangs, folds and swings |
| A stiff sheet in the simulation | Thick, puffy lobes that a blind judge called inflated |
| Every small pennant alike | Reads as a pattern at once. Size, spacing, dye and turn now vary along the string |
| A flat strip on an arm | Looked like a painted board. It is gathered at the arm and hangs in folds |
| A flag placed from one photograph | Two stood twice: the line of sight met another mast further away. Look for the mast behind first |

## Next

- The staff and flags of A45592S, once its camera is solved.
- The banners of Britain are still drawn by hand and do not share the simulated cloth.
- Turkey's pole is hidden by trees in A45418, where the photograph shows it clear.
