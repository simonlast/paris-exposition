# Trees are asked for before the line runs empty

28 December 2026 · Open the scene faster as detail grows

- **Read** in the mini's first visits of 55.51: the real address opens after 15.1 and 15.2 s, the mini's own server with the same files after 12.0 and 12.2 s. At the real address the line brought 6 MB/s and less for one to two seconds between the third and the fifth, and 10 to 11 later.
- **Why**: the page asked for the trees, 8.2 MB, only when the last of the files that the scene is built from had arrived. The last few of those come slowly, one behind the other. So the trees set out after 5.0 and 5.7 s and not after 2.9, and the heads of all shapes wait behind them.
- **Now** the trees are asked for once half of those files are here (`startsWith.mjs`).
- **Not timed yet** at the real address. On a slow line the finishes may come later by what the trees take of it, but nothing more is loaded before the door.
