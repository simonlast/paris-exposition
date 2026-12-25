# Statues from every side

A statue goes into the scene only when it holds from all round. [The brief](../round.md) · [the craft](../../crafts/statues.md) · the list of all statues: [research/statues.md](../../../research/statues.md)

> decorators court sstatues look very off from a frontal perspective. make sure when you build stsatues you're checking perspectives and not just optimizing for the perspective of the comparison.
>
> Simon, 22 December 2026

> The head is like way too small. I think you need to dig deeper on like how you're preserving like proportions and scale and like perspective across these statues.
>
> Simon, 22 December 2026, on a figure that critics had passed

> the form of the body does not look attractive. … you made it all wrong and incorrectly proportioned and blurred.
>
> Simon, 23 December 2026, on two figures that critics had ranked above the mother and child

## Human figures: part by part, and as beautiful as the original

Since 23 December 2026 a human figure passes only when a fresh critic says yes to every part beside the photograph. Ranking our figures against each other only showed which was less bad.

1. Draw each part at the same crop, size and light as the photograph, side by side: face and neck, chest, waist and hips, knees, ankles and feet, hands, then the whole. Use the largest scan of the photograph there is.
2. Look at every pair yourself first, enlarged. Send nothing on that you would not show as finished.
3. Give a fresh critic the pairs and [the part by part brief](../parts.md). **One clear no fails.**
4. Write the answers as `parts` in `rounds.json`: `"parts": {"face-neck": "yes", "chest": "yes", "waist-hips": "yes", "knees": "hidden", "ankles-feet": "yes", "hands": "yes", "whole": "yes"}`. `hidden` is for what this piece does not have or cloth covers.

The all-round sheet and the measured proportions below are still needed. `instead` no longer counts for a human figure. The human figures that were live or handed over by then have `before` with their present shape and wait for this check, so nothing disappears from the site.

## For every new or changed statue

0. **Measure it against its plate first.** `python tools/sculpture/plate/ratios.py out.jpg plate.jpg x0,x1,crown,sole shape.bin CROWN SOLE yaw,rise` puts both at one height, crown to sole, on a ruler. Read head length, head width, shoulders, hands and any level you can see, in percent. Give at least `head` and `headWidth` as `ratios` in `rounds.json`, plate first: `"ratios": {"plate": "A45678S", "head": [16.0, 15.8], "headWidth": [14.0, 13.9]}`. More than 6 percent apart fails the check. The ruler draws without perspective, so solve the camera first when the plate looks steeply up. An animal has `"animal": true` instead, and a mask or pattern without a body `"ornament": true`.
1. Draw its sheet, 20 views, about six seconds: `node tools/sculpture/round.mjs CAST --keep`. The large sheet lands in `.test/statues`, a small one here.
2. Look at view 1 and view 17 alone first. The photograph's side always looks best, so distrust it.
3. Put the large sheet in an empty folder with the sheet of `lambert-mother`, the piece Simon approved, and two or three others. Name them only by number. Give a fresh critic that folder and [the brief](../round.md).
4. **An animal or ornament passes when it has no joint fault and the critic ranks it level with the mother and child or better.** Critics who see only the shape don't notice wrong proportions. Critics never call any piece flawless, so a bare pass or fail would say nothing.
5. Write the result in `rounds.json`: `verdict`, `bad`, `worst`, `date`. `node tools/statueCheck.mjs --check` fails when a statue has no sheet, when its shape is newer than its sheet, or when it has not passed.

If it fails, rebuild it or leave its place empty. Add it to `resting` in `src/kit/sculptureSites.ts`, and the sheet can still be drawn. The statues that stood here before 22 December 2026 may wait their turn (`before` in the list), but only in their present shape. Never add `before` to a new one. One exception, since Simon said on 22 December 2026 to "feel free to ship anything that's a step up": a failing piece that was already there (no free-standing human figure) may give way to one that still fails, when a fresh critic who sees both without knowing which is new finds the new one less bad. Write it as `"instead": {"shape": "old shape", "bad": 4}` beside its own `bad`. A human figure gets `"human": true`. An empty place is not a worse statue, so nothing failing goes into one.

**A figure carved on a wall ships when it is clearly better than what is live** (Simon, 23 December 2026: "if something's clearly better than what's already there, you should just ship it"). Clearly better means that a blind judge prefers it and someone has looked at it close up. Write `"relief": true` and `instead` in its row, keep its real verdict and `worst`, and mend what is listed next. A free-standing human figure still has to pass. Bernard's six panels came first and have an exception of their own, `excepted`, for their present shapes.  Tiny people in a relief far above the eye, with no limb to measure in the plate, count as ornament.

## Measured, 22 December 2026

Percent of the height from crown to sole, plate then ours. Error about 1.

| Statue                  | Head length            | Head width | Other                                               |
| ----------------------- | ---------------------- | ---------- | --------------------------------------------------- |
| dejean-accueil, A47212S | 13.7, 15.0             | 11.0, 11.5 | shoulders 26, 23.5; upper arm 4.9, 4.0              |
| lawn-nude, A45499S      | 14.0, 14.0             | hidden     | breast 21, 26 down; lower leg 9, 13                 |
| clichy-sword, A45568S   | 6.5, 8.4 (tipped back) | hidden     | chest 16.3, 17.4; waist 12.8, 12.6; hips 16.5, 17.2 |
| kuna-rytm, A45678S      | 16.0, 13.7 (bent down) | 14.0, 11.9 | raised hand 10.3, 12.3                              |

Picture and shaping models pull every body toward an average one. Two more figures were held back for it before they went in.

## Known limits

- The bronze fountains of the Place de la Concorde stand 100 m beyond the last ground a visitor can reach, and were judged with that in mind.
- A relief or a roof ornament is judged on its own sheet first, then in its place: open edges that the frame, the wall or the roof covers don't count. Say so in `worst`, as for the animals of French Africa and Indochina's roof.
- The plain flat figures of the Maison de Tous (`tous-three`, `tous-pair`) are flat and blank in A47987S and A47995 too, so they get no faces. They are measured against that photograph, not against a figure in the round.
- Critics are mild about faults in the front view when the back is good: two of three ranked the woman with the garland above the mother and child although her shoulder was missing. The brief asks for single views first since then.
- Pieces built in code from limbs and balls (`src/places/cours`, `src/places/south/galleryWall.ts`, `lambertStand.ts`) and flat pictures of reliefs have no cast, so this check doesn't see them. They are in [the list of all statues](../../../research/statues.md).

## First look, 22 December 2026, worst first

Release 28's shapes. Six critics.

| Statue                                            | How bad    | Worst view                                                                          |
| ------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------- |
| [africa-mask](africa-mask.webp)                   | 4          | 6: eyes are slots, the face looks melted                                            |
| [asie-dragon](asie-dragon.webp)                   | 4          | 15: crumpled foil, no dragon to read                                                |
| [asie-porch-middle](asie-porch-middle.webp)       | 4          | 6: lumps and holes, no animals to read                                              |
| [asie-porch-north](asie-porch-north.webp)         | 4          | 6: only noise                                                                       |
| [asie-porch-south](asie-porch-south.webp)         | 4          | 6: no body or limb to read                                                          |
| [belgian-hooded](belgian-hooded.webp)             | 4          | 1: a shard of cloth sticks out behind the shoulder, holes in the hood               |
| [belgian-leaning](belgian-leaning.webp)           | 4          | 4: the left arm breaks into loose shells                                            |
| [belgian-old-woman](belgian-old-woman.webp)       | 4          | 7: sleeve and side in holed rags, no arm                                            |
| [belgian-seated](belgian-seated.webp)             | 4          | 12: broken threads under the elbow, hand without fingers                            |
| [colonial-gable](colonial-gable.webp)             | 4          | 15: two vague shapes in a pitted sponge                                             |
| [colonial-lion](colonial-lion.webp)               | 4          | 6: a melted lump without head or paws                                               |
| [colonial-lion-right](colonial-lion-right.webp)   | 4          | 6: a melted lump without head or paws                                               |
| [janniot-goujon](janniot-goujon.webp)             | 4          | 7: the middle figure has no back, a hole through the head with the raised arm       |
| [africa-elephant](africa-elephant.webp)           | 3          | 6: trunk, leg and ground melt together                                              |
| africa-lion                                      | 3          | 6: hindquarters run into a blank slab                                               |
| [africa-serpent-north](africa-serpent-north.webp) | 3          | 15: leaves and head melt into one mass                                              |
| [africa-serpent-south](africa-serpent-south.webp) | 3          | 6: no head or limbs to follow                                                       |
| [africa-whale](africa-whale.webp)                 | 3          | 6: a smooth blank without an eye                                                    |
| [asie-beast](asie-beast.webp)                     | 3          | 6: legs vanish into the ground mass                                                 |
| [asie-beast-south](asie-beast-south.webp)         | 3          | 6: legs melt into the ground, a straight mirror of the other                        |
| [belgian-greeting](belgian-greeting.webp)         | 3          | 10: back and seat swell into a sack                                                 |
| [belgian-labourer](belgian-labourer.webp)         | 3          | 4: the ground is a hollow torn sheet                                                |
| [belgian-mantle](belgian-mantle.webp)             | 3          | 6: a blank sheet of cloak joins him to the ground                                   |
| [clichy-marble](clichy-marble.webp)               | 3          | 4: figure almost flat against the pier, hair like gills, no hands under the garland |
| [honour-dance](honour-dance.webp)                 | 3          | 15: heads, arms and skirts are separate pieces                                      |
| [honour-seven](honour-seven.webp)                 | 3          | 15: broken head, blank faces                                                        |
| [italy-niche-left](italy-niche-left.webp)         | 3          | 1: no draped leg under the cloth, foot in the air beside the base                   |
| [lawn-nude](lawn-nude.webp)                       | 3          | 7: leaves are a hollow crust off the pier, arms end without hands                   |
| [dejean-accueil](dejean-accueil.webp)             | 2.5        | 14: staring uneven eyes, thin boneless arms, hem open from below                    |
| [kuna-rytm](kuna-rytm.webp)                       | 2.5        | 9: back of the head is a bare lump, near arm melts into the ribs                    |
| [africa-hippo](africa-hippo.webp)                 | 2          | 9: the upper jaw is a knob on a stalk                                               |
| [belgian-craftsman](belgian-craftsman.webp)       | 2          | 1: foot hangs past a broken ledge                                                   |
| [belgian-mother](belgian-mother.webp)             | 2          | 5: back is a flat pitted slab, hole in the base                                     |
| [belgian-walkers](belgian-walkers.webp)           | 2          | 3: skirts full of ragged slits                                                      |
| [court-elephant](court-elephant.webp)             | 2          | 3: blotches run over the whole animal like smeared paint                            |
| [court-elephant-tusks](court-elephant-tusks.webp) | 2          | 2: the ear is a small paddle apart from the head                                    |
| [court-garland](court-garland.webp)               | 3.5        | 4: right proportions now, raised arm runs into neck and stone, fist is a knob       |
| [eglise-east](eglise-east.webp)                   | 2          | 14: the left face is a flat wedge                                                   |
| [eglise-west](eglise-west.webp)                   | 2          | 16: eyes stretch into a band across the face                                        |
| [honour-trades](honour-trades.webp)               | 2          | 15: raised arm without a hand, blank face                                           |
| [lambert-mother](lambert-mother.webp)             | 2 · passes | 8: the child's raised arm hangs like a bag, heels are round knobs                   |
| [nympheas-girl](nympheas-girl.webp)               | 2          | 9: the stretched leg ends cut off, without a foot                                   |
| [clichy-sword](clichy-sword.webp)                 | 2          | head a quarter too big, measured later; 3: ankles pinched                           |
| [italy-niche-right](italy-niche-right.webp)       | 1 · passes | 10: the bent leg ends in a point of cloth                                           |
