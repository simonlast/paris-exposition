# Shadows round a visitor that lie ready

28 December 2026 · thread "Keep nearby detail loaded while turning"

**Question.** After a jump into Moser's garden the view is whole only after 18 s and 220 MB. Which large step, beyond the order of pieces, gets that down so far that nobody sees anything arrive?

**What was counted.** Of all that such a jump asks for, 39 % is asked for by the sun, for the crisp map of shadows within 48 m. Of the 182 MB that the view itself needs on the line, 94 end up drawn: the rest are forms in between, against which the finer ones are written. A list for each place already tells what is hidden there, and files made by it are 20 to 28 MB.

**Trial 1.** The walk's sun stands still, so those shadows are the same for everybody. [nearShade.ts](../../../src/renderer/nearShade.ts) keeps each tile of that map, 6 m wide, as a picture of its depths to half a millimetre. `streetShadows` takes a tile from there if there is one, and draws it from its shapes if not. After a leap the crisp circle stays shut until it has all it shows, and then opens within a quarter of a second.

**Checked.** `node tests/marquetry/nearShade.mjs` draws a small scene twice, from its shapes and from files: 0.00 % of the dots differ, and nothing is drawn for the tiles from files.

**Trial 2.** Moser's garden gets a file of its own, with what a card found to show there. That tells what jumps would take if every spot had a list of its drawn pieces.

**Still open.** Both are only for measuring (`tools/proof/bold.mjs`) and change nothing for a visitor. Times on the Mac mini decide.
