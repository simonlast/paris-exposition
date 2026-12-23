# Canvas awnings and Studio Manuel's front

23 December 2026 · Pont Alexandre III (A47154)

The critique found the white awning burnt out in the sun, and a dark square over one shop that read as an unfinished sign.

## Worked
- `tools/storefront/awnings.mjs` hangs two canvases with the cloth solver, one slack and one tight with a valance. Seams draw up a little and the cloth winds unevenly, so each breadth sags in its own way.
- The cause of the burning was the paint, not the exposure: an albedo of almost 1. Unbleached canvas at about 0.6 keeps its folds, seams and stains in full sun.
- The canvas shader draws breadths of 61 cm, flat seams with two rows of stitches, rain marks down the slope, and the weave close up. Seams let less sun through.
- The A47154 plate, enlarged and cleaned of its grain, shows no dark square on the front of number 32. It shows a panel in a pale frame over a plain pale band. That is built now.

## Did not work
- Cutting the tight canvas to its true length: under its weight it sagged four times as deep as in the photograph. It is cut 2 % short, until the sag agrees with `tests/awning.test.mjs`.

## Open
- The panel of number 32 has traces of light lettering. Nobody can read them, so it stays plain.
- How wide the breadths are, where the seams run and how far the canvas is stained is inferred.
