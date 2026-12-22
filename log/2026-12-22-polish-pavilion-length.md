# The Polish pavilion at its true length

22 December 2026 · Cours-la-Reine

The Polish building was 8 m too long behind a correct front. Hall, court, garden gate and mast moved towards the avenue.

## Worked

- The floor plan in the Polish section's catalogue gives lengths as shares of the 9.8 m width: middle of the hall 10.2 m behind the lettered face, court from 19 m, gate at 28.8 m. Plate VI says 9 to 10 m and 27 m. Ours are now 11, 18.6 and 27.9 m.
- A45677, A45411S and A45678S were solved again together. A shorter building with a smaller lantern fits within 1.5 pixels of a 500 pixel plate, as the long one did. Photographs along one axis cannot tell the two apart, so the plan had to decide.
- The urn before the front settled the rest: with a lantern as tall as the catalogue's 23 m, the camera of A45677 comes so close that the urn grows too large. The lantern is 21 m tall.

## Did not work

- Moving the plots left the room of the painted hall in `src/bounceGrid.json` 8 m behind, and so without bounced light. When a building with a room moves, move its entry there, in `src/renderer/bounce.ts` and in `tools/light/rooms.json` as well.

## Open

- The octagon in the catalogue is 5% wider than ours and bulges past the side walls. Its paintings are laid out at the present size.
- The Netherlands and Czechoslovakia can now move the rest of the way west.
