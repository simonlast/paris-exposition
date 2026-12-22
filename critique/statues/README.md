# Statues from every side

A statue goes into the scene only when it holds from all round. [The brief](../round.md) · [the craft](../../crafts/statues.md) · the list of all statues: [research/statues.md](../../research/statues.md)

> decorators court sstatues look very off from a frontal perspective. make sure when you build stsatues you're checking perspectives and not just optimizing for the perspective of the comparison.
>
> Simon, 22 December 2026

## For every new or changed statue

1. Draw its sheet, 20 views, about six seconds: `node tools/sculpture/round.mjs CAST --keep`. The large sheet lands in `.test/statues`, a small one here.
2. Look at view 1 and view 17 alone first. The photograph's side always looks best, so distrust it.
3. Put the large sheet in an empty folder with the sheet of `lambert-mother`, the piece Simon approved, and two or three others. Name them only by number. Give a fresh critic that folder and [the brief](../round.md).
4. **It passes when it has no joint fault and the critic ranks it level with the mother and child or better.** Critics never call any piece flawless, so a bare pass or fail would say nothing.
5. Write the result in `rounds.json`: `verdict`, `bad`, `worst`, `date`. `npm run check:statues` fails when a statue has no sheet, when its shape is newer than its sheet, or when it has not passed.

If it fails, rebuild it or leave its place empty. Add it to `resting` in `src/sculptureSites.ts`, and the sheet can still be drawn. The statues that stood here before 22 December 2026 may wait their turn (`before` in the list), but only in their present shape. Never add `before` to a new one. One exception, for animals and ornament only: a failing piece that was already there may give way to one that still fails, when a fresh critic who sees both without knowing which is new finds the new one less bad. Write it as `"instead": {"shape": "old shape", "bad": 4}` beside its own `bad`. Human figures must be right, not less wrong: give those `"human": true`.

## Known limits

- A relief or a roof ornament is judged on its own sheet first, then in its place: open edges that the frame, the wall or the roof covers don't count. Say so in `worst`, as for the animals of French Africa and Indochina's roof.
- The plain flat figures of the Maison de Tous (`tous-three`, `tous-pair`) are flat and blank in A47987S too. They are measured against that photograph, not against a figure in the round.
- Critics are mild about faults in the front view when the back is good: two of three ranked the woman with the garland above the mother and child although her shoulder was missing. The brief asks for single views first since then.
- Pieces built in code from limbs and balls (`src/cours`, `src/south/galleryWall.ts`, `lambertStand.ts`) and flat pictures of reliefs have no cast, so this check doesn't see them. They are in [the list of all statues](../../research/statues.md).

## First look, 22 December 2026, worst first

Release 28's shapes. Six critics.

| Statue | How bad | Worst view |
|---|---|---|
| [africa-mask](africa-mask.webp) | 4 | 6: eyes are slots, the face looks melted |
| [asie-dragon](asie-dragon.webp) | 4 | 15: crumpled foil, no dragon to read |
| [asie-porch-middle](asie-porch-middle.webp) | 4 | 6: lumps and holes, no animals to read |
| [asie-porch-north](asie-porch-north.webp) | 4 | 6: only noise |
| [asie-porch-south](asie-porch-south.webp) | 4 | 6: no body or limb to read |
| [belgian-hooded](belgian-hooded.webp) | 4 | 1: a shard of cloth sticks out behind the shoulder, holes in the hood |
| [belgian-leaning](belgian-leaning.webp) | 4 | 4: the left arm breaks into loose shells |
| [belgian-old-woman](belgian-old-woman.webp) | 4 | 7: sleeve and side in holed rags, no arm |
| [belgian-seated](belgian-seated.webp) | 4 | 12: broken threads under the elbow, hand without fingers |
| [colonial-gable](colonial-gable.webp) | 4 | 15: two vague shapes in a pitted sponge |
| [colonial-lion](colonial-lion.webp) | 4 | 6: a melted lump without head or paws |
| [colonial-lion-right](colonial-lion-right.webp) | 4 | 6: a melted lump without head or paws |
| [janniot-goujon](janniot-goujon.webp) | 4 | 7: the middle figure has no back, a hole through the head with the raised arm |
| [africa-elephant](africa-elephant.webp) | 3 | 6: trunk, leg and ground melt together |
| [africa-lion](africa-lion.webp) | 3 | 6: hindquarters run into a blank slab |
| [africa-serpent-north](africa-serpent-north.webp) | 3 | 15: leaves and head melt into one mass |
| [africa-serpent-south](africa-serpent-south.webp) | 3 | 6: no head or limbs to follow |
| [africa-whale](africa-whale.webp) | 3 | 6: a smooth blank without an eye |
| [asie-beast](asie-beast.webp) | 3 | 6: legs vanish into the ground mass |
| [asie-beast-south](asie-beast-south.webp) | 3 | 6: legs melt into the ground, a straight mirror of the other |
| [belgian-greeting](belgian-greeting.webp) | 3 | 10: back and seat swell into a sack |
| [belgian-labourer](belgian-labourer.webp) | 3 | 4: the ground is a hollow torn sheet |
| [belgian-mantle](belgian-mantle.webp) | 3 | 6: a blank sheet of cloak joins him to the ground |
| [clichy-marble](clichy-marble.webp) | 3 | 4: figure almost flat against the pier, hair like gills, no hands under the garland |
| [honour-dance](honour-dance.webp) | 3 | 15: heads, arms and skirts are separate pieces |
| [honour-seven](honour-seven.webp) | 3 | 15: broken head, blank faces |
| [italy-niche-left](italy-niche-left.webp) | 3 | 1: no draped leg under the cloth, foot in the air beside the base |
| [lawn-nude](lawn-nude.webp) | 3 | 7: leaves are a hollow crust off the pier, arms end without hands |
| [dejean-accueil](dejean-accueil.webp) | 2.5 | 14: staring uneven eyes, thin boneless arms, hem open from below |
| [kuna-rytm](kuna-rytm.webp) | 2.5 | 9: back of the head is a bare lump, near arm melts into the ribs |
| [africa-hippo](africa-hippo.webp) | 2 | 9: the upper jaw is a knob on a stalk |
| [belgian-craftsman](belgian-craftsman.webp) | 2 | 1: foot hangs past a broken ledge |
| [belgian-mother](belgian-mother.webp) | 2 | 5: back is a flat pitted slab, hole in the base |
| [belgian-walkers](belgian-walkers.webp) | 2 | 3: skirts full of ragged slits |
| [court-elephant](court-elephant.webp) | 2 | 3: blotches run over the whole animal like smeared paint |
| [court-elephant-tusks](court-elephant-tusks.webp) | 2 | 2: the ear is a small paddle apart from the head |
| [court-garland](court-garland.webp) | 2 | 1: the shoulder of the raised arm is missing, head off to one side |
| [eglise-east](eglise-east.webp) | 2 | 14: the left face is a flat wedge |
| [eglise-west](eglise-west.webp) | 2 | 16: eyes stretch into a band across the face |
| [honour-trades](honour-trades.webp) | 2 | 15: raised arm without a hand, blank face |
| [lambert-mother](lambert-mother.webp) | 2 · passes | 8: the child's raised arm hangs like a bag, heels are round knobs |
| [nympheas-girl](nympheas-girl.webp) | 2 | 9: the stretched leg ends cut off, without a foot |
| [clichy-sword](clichy-sword.webp) | 1.5 · passes | 3: ankles pinched, feet barely settle on the dome |
| [italy-niche-right](italy-niche-right.webp) | 1 · passes | 10: the bent leg ends in a point of cloth |
