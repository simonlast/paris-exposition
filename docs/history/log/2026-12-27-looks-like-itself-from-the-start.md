# What still showed itself loading: a torn roof, a star for a palm, a tree without twigs

27 December 2026 · Open the scene faster as detail grows

The Mac mini filmed a fixed walk and a fixed flight on release 55.30, once with an empty store and once with all loaded, and laid the pictures side by side. Five things still showed.

## Found

- The file of outlines comes right behind the door. It has what a shape needs so that it is not a few large triangles: steps that mend a fifth of its width or more.
- That is not enough for things made of many small parts. The shingles of the Alsatian house are off by 17 cm at their coarsest, little for a house, but enough for holes between them. A palm by the Japanese house is a star of large leaves, ivy on a roof is a few huge leaves.
- The tree right of the main gate has a set of wood for each distance. At the entrance it is 20 m away. Two steps on, the next set is due, which is a shape of its own that nobody had asked for, so all its twigs were missing.
- Everything finer everywhere would be far too much: all steps that mend 1 m or more are 345 MB unpacked, those from 10 cm on 1.3 GB.

## Changed

- `tools/places/looks.json.gz` names 636 shapes and down to which error in metres their steps come along in the file of outlines: garden plants to 8 % of their size and at least 3 cm, roofs of tiles and shingles to 10 cm, leaves on pavilions to 20 cm. The wood of the tree at the gate for 12 to 20 m and the low gates of the entrance come first of all in the file, in the part that is there before the door opens.
- The page keeps those plants, roofs and leaves wherever one goes (`src/renderer/looks.ts`), so they are not lost again. It goes by the name of the finish in a file of its own, so that no shape has to be cut anew.

2,590 steps, 30 MB unpacked. The file grows from 14.4 to 17.6 MB, the part before the door from 5 to 6 MB. A list that no longer fits a shape is passed over; the page then fetches these steps by itself once all outlines are there.

## Checked

The file was made here from the live shapes: all 2,590 steps are in it, the gate's first. The live page opens with it, in software and without a picture. How it looks has to come from the Mac mini, on the same walk and flight.

## Open

- The list was made from the live page, by where each shape stands and what it is made of (the scripts are with the project's files, not here). New roofs and plants get their steps from the page, a little later.
- Trees elsewhere change their wood in the same way as one walks up to them. While walking the steps are asked for ahead; right behind the door there is no ahead.

## Afterwards: only the gate stays

The Mac mini filmed the same walk and flight. Of the five finds only the low gate was better: round drops and fine bars from the start. The half-timbered house's roof was as torn as before, the palm and the ivy the same, and the tree at the gate still lost its branches as soon as one walked. A first visit took up to 0.6 s longer in two of three tries. So the list now holds only the five shapes at the gate, and nothing is kept everywhere. `src/renderer/looks.ts` is taken out until it is known why what comes along doesn't show; it is in f14405423.

## Why it didn't show, and what comes now

- In the live page all these steps were there when the door opened. They were the wrong ones. This time each shape was drawn by itself at every step before a rule was made of it.
- A bamboo at its coarsest is a star of eight large triangles, and off by 18 to 27 cm only. 8 % of its size is 20 cm, so nothing of it came, or one step that still looks like shards. With 6 % it has stems and leaves. Ivy is off by 7 cm at most, less than the rule asked for, so of ivy nothing came at all. Now a shape gets at least what lies within a tenth of its largest error (`share` in `Everywhere`).
- The roof has holes at every step but its finest. No early step helps it, so the 14 MB of tiles are gone from the list. It needs boards of the colour of the tiles beneath them.
- The tree at the gate has its distance measured to the edge of its crown, not to the trunk. So on the first steps the wood for 7 to 12 m is due, not that for 12 to 20 m. Its steps from 30 cm of error on have all branches.
- Plants within arm's reach (`fine`) are left out. Nobody jumps that close.
- Only the gate comes before the door, as in 55.33. Plants lie last in the file and are fetched once the door is open (`withoutLooks` in `library.worker.ts`), so a first visit doesn't wait for them.

2,900 steps of 810 shapes, 29 MB unpacked. The file is 17.2 MB, 2.8 MB more than in 55.32: 0.8 MB of it before the door, 2.1 MB behind it.
