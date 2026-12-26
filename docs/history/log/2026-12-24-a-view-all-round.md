# Look about after two seconds, and the fair on one's own disk

24 December 2026 · Open the scene faster as detail grows

Simon, 24 December: "Fast loading times too. Initially and also progressive loading. Ideally progressive loading as you fly around is basically unnoticeable." The targets: 5 s for a first visit, 2 s for later ones, and nothing seen arriving on the way. The fair itself takes 10 to 12 s, most of them work of the page and the card, which no trimming brings down to 2.

## Worked

- **The view all round from the gate** (`src/outlook.ts`, `tools/makeOutlook.mjs`). Six pictures taken from the very same scene, as fine as the screen shows it. They hang before the scene, and one can enter and look about while the fair is built behind them. A worker draws them, so that a turn stays even while the page is busy. When the scene has all that is to be seen in that direction, they fade. Compared with three.js in six directions, seams, sky and ground among them: only edges differ, by their smoothing.
- **It gives way at once** when somebody wants to walk or fly, else once all that is missing in view has been asked for, 0.8 s at most. The Archive and a photograph can be opened before the scene is there, and the pictures hide meanwhile. Tried with a scene that comes 6 s late, in five ways: a held key, a click on the ground, the Archive, a photograph, nothing.
- **The scene prepares the way one looks.** Once the first view is sharp, what lies around the visitor used to hold the door for another 0.6 to 0.9 s. It is now asked for from the way they look by then, and not at all before the first step if they want to go: it comes as they walk, coarse at worst, as the rough steps of all shapes are there.
- **Two thirds of the shapes come to the disk of the visitor's machine right after the opening** (`ahead` in `src/marquetry/library.worker.ts`), 600 MB in place of 150 and six files at a time. The files hold the rough steps of the whole fair first: that far they have everything that is seen from some 130 m away. Who saves data gets 150 MB as before.
- **A flight fetches what lies along its path** and not only what stands at its end (`whereTo` in `src/marquetry/joined.ts`), and a walk looks a second ahead in place of two thirds.

- **The first view's shapes are read while the page still builds.** Their file came early, but unpacking and packing them for the card only began when the finished scene asked, one step after the other in one worker. Now the worker does it as soon as the file comes and only hands them over (`readEarly` in `src/marquetry/library.worker.ts`). Alone in a container, with the list of the Mac and a page that builds for 5 s: all 7,759 steps (156 MB) in 0.1 s instead of 4.4, the same bytes.
- **The clouds go on from where the pictures have them.** The scene's clock starts at the change-over.
- **The tests and clocks tell the two moments apart.** With the pictures there, "ready" comes long before the scene, so what waits for the scene now waits until `#outlook` is gone. `holds.mjs` and `opening.mjs` name both: when one looks about, and when one walks.

## Did not work

- To record the first view as the card gets it and play that back: about 90 MB of shapes and gigabytes of pictures would have to be there first, so it could not begin after 2 s either.
- Taking the pictures in software: after 20 minutes the first of the six was not there. It needs a Mac.

- To wait until no shape in view is coarser than wanted (`resting`), 3 s at most. On the Mac mini it ran to the limit each time: 4.9 % of the shapes stayed coarser than wanted, though all of them had been asked for. Why they don't come is open. With the pictures one looked about after 0.3 to 0.7 s, but walked after 15 instead of 10. So `calm` only asks whether anything has yet to be asked for.

## Open

- `check:webgpu` found one dot of a shadow otherwise after a rest in one of two runs. Nothing here touches how shadows are drawn. Two runs of release 48 had no such dot, which is too few to tell chance from cause.
- A step, a scroll or a click on the ground waits until the scene is there. So walking still begins after 10 to 12 s.
- The pictures stand still: no leaf moves in them, nor the water. Whether anyone notices the change is to be looked at on a Mac.
- On the Mac mini, from its own disk: one looks about after 0.2 to 0.6 s and walks after 9.8 to 10.5 s, as with release 48, or after 15.2 s where the Mac has never seen the shaders. Nothing moves at the change-over, the clouds neither. Times over the internet are still to come.
