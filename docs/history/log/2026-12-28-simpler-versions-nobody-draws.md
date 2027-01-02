# Simpler versions that nobody draws

28 December 2026 · Open the scene faster as detail grows

- **Read** on the live page of 55.44: 1,868 of the 8,429 cut shapes stand nowhere in the opened scene. All of them are simpler versions of plants, panes and carvings that came with a fine first version. In pieces the first one thins itself out with the distance, so its versions were looked up, fetched and never drawn: 2.1 of the 6 MB of simplest pieces, 1.6 of 34 MB of heads, and 66 MB of finer steps that lay on the server.
- **Now** `join` (`joined.ts`) lets the versions stand for the first one as soon as that comes in pieces. The next time shapes are cut they are not cut, and their numbers don't travel (`libraryPage.js`). A shape that stays whole keeps all its versions, and one that is drawn by itself elsewhere, as in mirrors, is still cut there.
- **Checked** with the same change in the text of the live page: it looks for the other 6,561 shapes and no more, and each stands in the same places at the same size as before.
