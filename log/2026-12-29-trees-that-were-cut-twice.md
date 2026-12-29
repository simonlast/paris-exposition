# Trees that were cut twice, 29 December

The large detail release opened its door 5 to 6 s later than the live one for a first visit (19.6 to 20.3 s against 14.0 to 14.7 on the Mac mini, 100 Mbit/s). The page itself cut 68 shapes of trees behind the shut door, those for mirrors and shadows.

- Leaves are rounded for visitors since fee84c239 ("Tell leaves in steps that nobody can see"), but only in a finished build. The page that hands all shapes over to be cut ran from the plain file, with leaves up to 7 mm elsewhere, so none of these shapes was found.
- `treeFile` in `tools/packedFiles.mjs` now gives those pages the leaves that visitors get. On the mini all 68 are found that way.
- `makeFirst.mjs` counts what the page has to cut itself and fails if there is anything. Before, only a slow door told.
