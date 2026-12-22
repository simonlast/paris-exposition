# The street past the Porte de la Concorde

22 December 2026 · Ground

Simon, from a little way up: "The ground also changes pretty abruptly just off the edge of that. Looks pretty bad."

## Why

The gravel of the fair ended in a straight line at x 374, 36 m past the gate. Beyond it came the city's streets, drawn on today's road lines, and four of them stopped dead against that line.

## Worked

- The Place de la Concorde has hardly moved. IGN's air photographs of 1950 to 1965 come already fitted to the map, so ten points on them (statues, fountains, obelisk, bridge) were enough to lay A-144_0005 (24 May 1925) and D-117_0002 (9 October 1925) flat in site metres. The two agree to about 2 m near the gate and 4 m by the rue Royale.
- `SQUARE` and `ISLANDS` in `tools/parisCity.py` hold the kerbs traced from them. The kerb of the gate comes from plan VI, moved to where our ring stands.
- The city's street shader is also laid over the site's ground as far as that kerb, so one street runs through. The kerbs round the whole square are raised stones.
- A47212S shows smooth, pale, dry paving with a low kerb just in front of the piers. The dark brick pattern is gone from the square.
- Kerb distances near a road now come from the slope of a blurred lane, not from counting cells. Kerbs all over the city wander less.
- Fountains, the eight towns and their balustrades stand where the survey has them. The fountains were up to 25 m off, and trees stood on the refuges and in the river.
- Along both banks the footway frays into the gravel, down to single stones. Today's roads and lawns by the water are left out.

## Open

- The lamp columns, street lamps and terrace balustrades of the square are missing, and the statues are simple masses.
- The ring of piers may be too small and 7 m too far west (plan VI). If it moves, move the last points of `SQUARE` with it.
- The river wall by the gate runs up to 10 m too far south between x 380 and 460, against A-144_0005.

Checks: nothing shimmers in the climb over the square from 6 to 200 m, and 0.58 % or less in the walk along its street (`node tests/flicker.mjs concorde "concorde street"`). Estimated frame time against release 15 changes by −1.6 to +2.4 ms in four views, near the noise of a machine without a GPU.
