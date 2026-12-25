# The first steps, in pictures that know distances

25 December 2026 · Open the scene faster as detail grows

Since batch F one looks about 0.2 to 0.6 s after opening, in six pictures of the gate, but a step waited until the fair was built, some 10 s. What the page builds in that time is hundreds of small things. The largest is 3 % of it, so no trimming brings it down to 2 s.

## Worked

- **One walks in the pictures.** Beside each picture lies one that tells how far away everything in it is, and six more pictures are taken every 3 m along the way, for 18 m. For each dot of the screen the line of sight is followed through what the nearest two places saw (`src/outlook.worker.ts`). Where one of them only looked past the edge of a thing, the other one answers.
- Tried in a made-up avenue with 26 trees of single leaves, lamps, railings and jointed walls, halfway between two places: 4.9 to 7.1 % of the dots differ from the real drawing, most of them leaves that sit a dot beside where they were. With places 2 m apart trunks, lamps and walls stay whole. With one place alone, thin things leave a trail after 1 m.
- A place takes about 1 MB there. They come one after the other, and the way is as long as what has come.
- The worker walks by itself, so that a step stays even while the page is busy. The page hears where one is, and the scene takes over at that spot and speed.
- `tools/makeOutlook.mjs` lays five views on the way beside the scene itself (`.test/outlook/walk-*.jpg`).

## Did not work

- To call a thing up to 12 % of its distance thick: trunks and lamps got a smeared second edge. 1.8 % is enough.
- To take the colour right beside the edge of a thing: it has some of the thing's own colour, which drew thin dark lines on the wall behind. Such a dot now only counts if the other place knows no better.

## Open

- The real gate, on a Mac. It should be kinder than the trial: in the six pictures of batch F nothing but the road lies nearer than some 12 m, so the places there are 3 m apart. To be judged by `walk-*.jpg`.
- What following the lines costs the card while the page prepares its own drawing.
- Whoever runs is at the end of the 18 m after some 5 s and waits there. Flying and a click on the ground wait for the scene as before.
