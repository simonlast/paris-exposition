# Mirrors find out what shows before they colour it

2 January 2027. The view first finds out which triangles show and only then lays their finish on. A mirror laid the finish on everything in turn, whatever came to stand before it later.

Counted, times that a dot of a mirror was coloured (1 is enough):

| Place                                         | Times         | Dots coloured, and those that show                   |
| --------------------------------------------- | ------------- | ---------------------------------------------------- |
| Before La Maîtrise, two mirrors               | 13.3 and 11.1 | 2.5 and 0.21 million. The whole view has 1.2 million |
| The bridge's shops, two mirrors               | 2.2 and 5.3   | 2.7 and 0.62 million                                 |
| The pool of the Cour des Métiers, two mirrors | 5.3 and 4.4   | 0.21 and 0.045 million                               |

- **One way:** a mirror now takes the same steps as the eye (`seenBy` in `src/marquetry/joined.ts`). Its triangles are gone through twice for it, so it only pays where dots are the larger part. The count is the most it can save, the time has to come from a real card.
- A mirror fills a part of its sheet. The picture of what shows has about the size of that part, not of the sheet.
- A mirror that begins with what another one knows also takes over which groups are drawn bare. Otherwise it would write each of them down twice.
- **The error of a mirror follows the dial.** It was a number of dots of its own before, the same at every setting. At a dial of 1 nothing changes.
- Found on the way: a copied draw lost the program that finds out what shows, and its one for small triangles. Houses' roofs and trees were missing in every mirror but the first. `mirrors one after another` in `tests/marquetry/hard.js` draws twenty and compares them, each also in a part of a sheet.
- A mirror still doesn't leave out what stood behind something in the last picture (`hide` in the chooser). That needs a lens that is even on both sides, and a mirror's is cut askew. It is worth a look if triangles turn out to be what is left.
- Special cases: two out (mirrors drawn in another way than the view, a mirror's own error). None in.
