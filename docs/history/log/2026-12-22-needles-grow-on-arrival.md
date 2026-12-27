# Conifers store a frame, and the needles grow on arrival

## Worked

- A sprig of a conifer within a few steps has 25 corners. Only four are stored now, and `src/sprigs.ts` works out the rest when a visitor first comes that close. All plants together went from 475 to 331 MB of shapes: `plume` near from 67.8 to 11.0, `spruce` from 83.2 to 13.4, `cypress` from 19.5 to 3.0.
- Every corner lands within a thousandth of a millimetre of where it was, and no colour or normal moves by more than one step of 255. Compared corner by corner with the old shapes.
- Growing one plant takes 25 to 100 ms in a cloud container, once for each of its two or three forms.
- Release 21 against eb2e8846 on a hosted Mac (run 51108228676, 9 visits each): elms 0.98 (0.89 to 1.08), shrubs 0.98 (0.95 to 1.01), walled garden 0.99, south esplanade 1.01, Cours-la-Reine 0.99. The oval leaflets, bark and flecks cost nothing that shows.

## Did not work

- Telling a sprig from the backing leaves by its sway. The least sway rounded to nothing, so every sprig now has at least one step.

## Open

- Once grown, a conifer takes as much memory as before until the page is closed.
- The near shapes of `olive` and `bronze` are now the largest, 33.5 MB each. Their leaves could be stored as frames in the same way.
