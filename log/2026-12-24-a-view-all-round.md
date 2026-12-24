# Look about after two seconds, and the fair on one's own disk

24 December 2026 · Open the scene faster as detail grows

Simon, 24 December: "Fast loading times too. Initially and also progressive loading. Ideally progressive loading as you fly around is basically unnoticeable." The targets: 5 s for a first visit, 2 s for later ones, and nothing seen arriving on the way. The fair itself takes 10 to 12 s, most of them work of the page and the card, which no trimming brings down to 2.

## Worked

- **The view all round from the gate** (`src/outlook.ts`, `tools/makeOutlook.mjs`). Six pictures taken from the very same scene, as fine as the screen shows it. They hang before the scene, and one can enter and look about while the fair is built behind them. A worker draws them, so that a turn stays even while the page is busy. When the scene has all that is to be seen in that direction, they fade. Compared with three.js in six directions, seams, sky and ground among them: only edges differ, by their smoothing.
- **It gives way at once** when somebody wants to walk or fly, else once the view is sharp, 3 s at most. The Archive and a photograph can be opened before the scene is there, and the pictures hide meanwhile. Tried with a scene that comes 6 s late, in five ways: a held key, a click on the ground, the Archive, a photograph, nothing.
- **The scene prepares the way one looks.** Once the first view is sharp, what lies around the visitor used to hold the door for another 0.6 to 0.9 s. It is now asked for from the way they look by then, and not at all before the first step if they want to go: it comes as they walk, coarse at worst, as the rough steps of all shapes are there.
- **Two thirds of the shapes come to the disk of the visitor's machine right after the opening** (`ahead` in `src/marquetry/library.worker.ts`), 600 MB in place of 150 and six files at a time. The files hold the rough steps of the whole fair first: that far they have everything that is seen from some 130 m away. Who saves data gets 150 MB as before.
- **A flight fetches what lies along its path** and not only what stands at its end (`whereTo` in `src/marquetry/joined.ts`), and a walk looks a second ahead in place of two thirds.

- **The tests and clocks tell the two moments apart.** With the pictures there, "ready" comes long before the scene, so what waits for the scene now waits until `#outlook` is gone. `holds.mjs` and `opening.mjs` name both: when one looks about, and when one walks.

## Did not work

- To record the first view as the card gets it and play that back: about 90 MB of shapes and gigabytes of pictures would have to be there first, so it could not begin after 2 s either.
- Taking the pictures in software: after 20 minutes the first of the six was not there. It needs a Mac.

## Open

- `check:webgpu` found one dot of a shadow otherwise after a rest in one of two runs. Nothing here touches how shadows are drawn. Two runs of release 48 had no such dot, which is too few to tell chance from cause.
- A step, a scroll or a click on the ground waits until the scene is there. So walking still begins after 10 to 12 s.
- The pictures stand still: no leaf moves in them, nor the water. Whether anyone notices the change is to be looked at on a Mac.
- The times on a Mac, over the internet.
