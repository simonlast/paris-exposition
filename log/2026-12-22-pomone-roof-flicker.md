# Pomone's stair roofs hold still

22 December 2026 · Gardens by the bridge · claude/project-thread-9dlly9

Simon, on release 14: a bit of flickering on the top of the Pomone building.

## Worked
- Each step of the two stair towers ended in five or six boxes with their tops at one height: walls, coping, dark head and the turned corners. From above they fought for the same depth. One flat sheet now closes each step, 12 mm over them. The lower parts keep their fitted paintings.
- Found by drawing a short sideways step from fourteen places, at the ground, at 18 m and from the air, for the live version and this one. Both had solid red patches on the roofs, only visible from above the towers. They are gone in all three views drawn again with the fix.
- `tests/flickerSpots.mjs` has a new walk past the roofs. Restless pixels at 30, 22 and 18 m: 0.17, 0.48 and 1.43% on release 14, now 0.03, 0.07 and 0.03%.

## Did not work
- Lowering the walls under the sheet. Several fitted paintings stretch with their wall and moved.

## Open
- Leaves along the roof and the thin cuts in the front glass still show single restless dots in still frames. The steady picture of release 14 calms them while moving.
