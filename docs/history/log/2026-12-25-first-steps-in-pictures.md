# The first steps, in pictures that know distances

25 December 2026 · Open the scene faster as detail grows

Since batch F one looks about 0.2 to 0.6 s after opening, in six pictures of the gate, but a step waited until the fair was built, some 10 s. What the page builds in that time is hundreds of small things. The largest is 3 % of it, so no trimming brings it down to 2 s.

## Worked

- **One walks in the pictures.** Beside each picture lies one that tells how far away everything in it is, and six more pictures are taken every 3 m along the way, for 18 m. For each dot of the screen the line of sight is followed through what the nearest two places saw (`src/outlook.worker.ts`). Where one of them only looked past the edge of a thing, the other one answers.
- Tried in a made-up avenue with 26 trees of single leaves, lamps, railings and jointed walls, halfway between two places: 4.9 to 7.1 % of the dots differ from the real drawing, most of them leaves that sit a dot beside where they were. With places 2 m apart trunks, lamps and walls stay whole. With one place alone, thin things leave a trail after 1 m.
- A place takes about 1 MB there. They come one after the other, and the way is as long as what has come.
- The worker walks by itself, so that a step stays even while the page is busy. The page hears where one is, and the scene takes over at that spot and speed.
- `tools/makeOutlook.mjs` lays five views on the way beside the scene itself (`.test/outlook/walk-*.jpg`).

- The real gate on the Mac mini: one walks at once after entering, and the scene takes over after some 10 s without a jump. Ahead 0.4 to 1.2 % of the dots differ, at 7.5 m towards the sun 13.5 %.
- That was the eye, which opens by what it sees: each picture had an opening of its own, and an edge showed where two met. Now all are taken with that of the entrance and without the sun's dazzle, and the worker opens the eye as one turns, by eight numbers a place. `probe.light` holds the eye, `probe.tells` tells it (`src/renderer/contact.ts`).
- The change-over took 0.45 s, in which both pictures show, and whoever walks saw a pale second outline. It takes 0.2 s, and the pictures follow the scene's eye without delay.
- 24 m instead of 18, and one gets slower over the last 2 m or so instead of running against the end. The far places are only fetched by those who walk.
- **What held the page up.** Its own profile, by stretches over 50 ms: all programs of the first view in one go (12.2 s in a container without the kept translations, now 0.55 at most, one program), then beds, pools, finishes and the look for pictures (0.3 to 0.5 s each, now below 0.1). They stop every 30 ms now (`compileInTurns`, `bedding`, `flushing`, `drawingAlike`, `looking`).
- On the Mac mini after that: at 7.5 m towards the sun 3.7 % of the dots differ instead of 13.5, no edge, no standstill, and the scene takes over after 9 to 10 s. The eye itself changes by only 7 %, so most of the edge came from the sun's dazzle.
- What neither place saw, right beside a tower or mast, was taken from the direction of the eye, where the tower itself stands: it showed a second time, solid. Now the last thing seen before the edge goes on there. With the lines followed in half as long steps, all five views come closer: 1.2 to 0.9 %, 4.3 to 3.6, 3.6 to 2.9, 0.34 to 0.28 and 1.6 to 0.9. A card that needs more than 24 ms a picture goes back to the longer steps.
- Those were judged in a container with the pictures of the Mac: it gives the Mac's own shares to a tenth of a percent, in two minutes.

## Did not work

- To hand the pictures to a small server beside the tool: the page may not reach it. One by one through the browser's own bridge works (`keep` in `tools/visit.mjs`), all in one answer does not.

- To call a thing up to 12 % of its distance thick: trunks and lamps got a smeared second edge. 1.8 % is enough.
- To take the colour right beside the edge of a thing: it has some of the thing's own colour, which drew thin dark lines on the wall behind. Such a dot now only counts if the other place knows no better.

## Open

- The longest stop on a first opening is 1.2 s, while shapes are joined, 0.8 of it inside the browser. Likely the card's own process, busy with new ways of drawing. Not found yet.
- Leaves are a little grainy between two places, and thin railings behind a tree can be missing.
- The sun's dazzle is not in the pictures. It comes with the scene, for whoever looks up at the sun.
- Still in one piece, in a container: the first drawing (2.9 s, most of it words that the finished site has stored), the quay 0.4, Pomone's hall 0.3, the city's fronts 0.25. A Mac takes about half.
- Whoever runs is at the end after some 7 s and waits there. Flying and a click on the ground wait for the scene as before.
