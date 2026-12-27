# The Petit Palais was inside out

22 December 2026 · River and city

Simon, on release 8: from the entrance, looking left, there is a huge hole in the building across from the Grand Palais.

## Worked

- The outline ran the wrong way round, so every wall and roof faced inwards and only its back stood towards the street. The code guessed the direction from how one corner moved when the outline shrank, and that corner barely moves. It now uses the signed area.
- `tests/solid.test.mjs` looks at every city monument from all round and from above, and fails when more than 0.4% of what it meets is the back of a face. The old Petit Palais scored 61%. It takes about five seconds.
- The same test found the platforms of the Eiffel Tower open from below. They are closed now.

## Did not work

- The palace had been checked only from the air, where the flat lead roof hid the fault. Look at a new building from the ground as well.

## Open

- The test covers the monuments in `src/backdrop`, not the pavilions or the houses of the city.
