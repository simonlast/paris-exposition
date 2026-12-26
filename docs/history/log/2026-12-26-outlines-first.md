# Outlines come first

26 December 2026 · Draw extreme detail everywhere efficiently

The house that is one large triangle after a jump to (-420, -65.4) was mended in 55.4.1 ([a house keeps its outline](2026-12-26-a-house-keeps-its-outline.md)) and came back in 55.6, before that went live. The Mac mini found it with a jump 5 s after the door. Three reasons, all from reading the code:

- **The outlines of the whole fair came behind everything else.** They were asked for only while fewer than 48 steps of any kind were on their way. Since other things moved behind the door that was hardly ever so.
- **A jump could not raise them.** Whatever had been asked for already was passed over, also if it waited at the very end.
- **What comes first is there last on a shared line.** Hundreds of parts are fetched side by side and each gets the same share.

Now:

- Once the door is open the outlines have 128 places of their own on the line, before what only gets finer. Fine plants and statues, full pictures of far things shade out of view, gaps and the rough steps for the disk wait until all are there, 8 s at most.
- Where somebody jumps, an outline that is off by 32 dots or more comes before all else, and nothing else is asked for until it is there (`foremost` in `src/marquetry/store.ts`).

The test 'Where somebody goes on a slow line, nothing comes before the outlines there' keeps it so. Not seen on the Mac mini yet.

## At the very moment of the door

On the Mac mini a jump 5 s after the door shows the house whole at once, three times of three. One at the very moment of the door still showed the triangle for a second, as asking first is not enough: 96 parts were on the line already, more waited in the order they had come, and the file of the place shared it.

- While outlines are missing where somebody goes, what is on the line stops and begins anew afterwards, and the file of the place waits (`hurry` in `src/marquetry/library.worker.ts`, `rush` in `files.ts`). What they need themselves goes on, with the simpler steps they are written against. Without those a few waited until the end of the rush.
- Measured in a container on a line of 100 Mbit/s with 500 other steps under way: 30 urgent steps of Moser's garden are all there after 0.28 to 0.38 s instead of 0.51 to 0.88, four runs each. The Mac mini has not tried it.

## All outlines in one file

Asking first was still not enough at the very moment of the door: on the Mac mini, with 55.8, the house was a triangle for half a second to a second. The outlines of the whole fair lie in 62 MB of blocks, as a block holds much else.

- `tools/outlineFile.mjs` writes them in one file at the build, in the form of a place's file (`src/marquetry/drawn.ts`): the pieces of 2,120 shapes that are off by 0.1 m or more without, each written alone, the worst first. 13.4 MB, made in 46 s, and only again when shapes change.
- The page fetches it once the first view is there, before the door opens (`outlined` in `src/app/world.ts`). It is number 0 and comes beside the file of any place. Whoever jumps meanwhile still asks for what is missing there by itself. If the file fails, they come one by one as before.
- Measured in a container on a line of 100 Mbit/s: half of the shapes after 0.6 s instead of 1.9, all after 1.15 s instead of 4.5. They take 26 MB on the card.
- The Mac mini has not tried it.

## The file is asked for once the page is built

With 55.9 the Mac mini still saw the triangle for half a second when it jumped as the door opened. Followed on the live site in a container, with a pretend card: the file was asked for only 0.65 s before the door, as the first view had to be there first. When the door opened 1,558 to 1,798 of 3,150 outlines were still missing. The jump then had them come one by one, and the last large one was there 1.1 to 1.25 s after the door.

Now the file is asked for as soon as the page is built, 8 s before the door there, behind all else on the line (`outlining` in `src/app/world.ts`). It lands from the first picture on, wherever the first view leaves room. The same live page with those lines changed: all 3,150 are there 0.76 s before the door, and the door opens after as long as before (24.2 s, 23.9 and 24.4 without). A slow line and the Mac mini have not been tried.

## Only the large ones before the first view

The Mac mini, with the file asked for once the page is built: the triangle is gone, the house is whole 0.3 s after a jump at the door. Two things got worse. A first visit at 100 Mbit/s took 23.3 s instead of 21.8, as the line gives a share to whatever is on it, whatever its rank. And a wooden fence beside the house was whole after 3 s instead of 2.

- The file has the worst first. Its first 3 MB of 14 hold all that would be off by 4 m and more. Only those come once the page is built; the rest waits until the first view is there (`allOutlines` in `src/marquetry/reading.ts`).
- What only gets finer begins once the outlines are there, and that is now early enough to meet a jump at the door. It waits until whoever jumped has arrived, 10 s at most (`awaited` in `src/app/world.ts`). That this is why the fence came late is a guess.
- The live page with these lines changed but the second, in a container: all outlines of 4 m and more are there 1.5 s before the door. The rest came by the door in one run of two, and 2.4 s after it in the other. The Mac mini has not tried it.

## A small house fills the picture too

With only what is off by 4 m and more before the first view the fence on the Mac mini came after 1.5 s (2 to 3 before) and the first visit took 22.6 s (23.3), but the triangle was back for half a second. Followed on the live page: the jump asked at once for a shape of 1.4 m radius that is off by 1 m without, 1,097 dots from where one lands. It lay 7 MB into the file.

- What one can walk up to counts by itself now: the lists of what the view needs at 289 places (`tools/places`) tell which shapes those are. The file has first all that is off by 4 m, and by 1 m if it is in one of those lists: 584 shapes in 5 MB. The rest follows as before (`plain` in `tools/outlineFile.mjs`).
- The page takes the first 5 MB before the first view instead of 3. On a line of 100 Mbit/s that is 0.17 s more.
- The live page with a file in this order, in a container: at the jump nothing large is asked for any more but the fence, 0.1 m thick. The Mac mini has not tried it.
