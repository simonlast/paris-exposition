# Small pictures that are first asked for behind the door

29 December 2026 · Stop loading jitter while moving

- **Counted** on the live site, by noting every picture the page unpacked on its way to the door: the file of small pictures had 513, and 269 of them nobody opened before the door. They were 3.1 of its 5.7 MB: the statues that stand beyond their reach from the entrance, whose pictures come through `lateStatues`, and those that finishes load in full anyway.
- **Now** there are two files (`tools/smallPictures.mjs`). The first has only what is asked for on the way to the door, tiny where that is enough there. The second has all of them in their usual size. It is fetched once the line is free behind the door, with what the first lacked in front, and at once by whoever begins elsewhere (`src/loading/smallPictures.ts`).
- **Which are asked for** is counted as the list of the first view is made (`small` in `steps.json`, `tools/makeFirst.mjs`), so the next build on the Mac knows it. While developing there is no light version of the statues, so all their pictures are asked for at once; `tools/farStatues.js` leaves out those of statues that a visitor gets behind the door, by the same rule as `loadSculpture`, and a test holds the two together. With a list that doesn't say, all are in the first file, as before.
- **By calculation**, with the Mac's list of 55.56 and what the live page unpacked: 2.5 instead of 5.0 MB before the door. Behind it 7.0 instead of 2.6 MB come, as the second file is complete.
- **Opened** in a container up to the moment the page joins its shapes: the second file is asked for right after everything is built. The list made by this rule has none of the pictures that the live page left unopened. The first picture itself was not drawn there, as the memory doesn't last.
- **For the mini:** a build has to make its list of the first view anew, or all stays in the first file.
- A name that the list lacks does no harm: that picture comes in full.
