# Algeria's hall, the souks and the low quay below them

22 December 2026 · Interface thread · place 124, plan A142, A142 bis, A150 bis

## Worked
- The hall of Algeria is a room to walk into. The camera of A47660 was solved on its four piers and stands within 5 px of 2000. Cauvy's paintings, the rugs, the tiles and the facets of the lantern are laid flat from that plate by `tools/algerie_hall.py`.
- The court of Tunisia is built in depth: passage, parapet of tiles, open court and the lattice door behind it. It was a flat picture.
- Round tiles, column capitals, Morocco's brackets and mat, and a plaster that shows the trowel, after a critic's list.
- The bank is no longer flat. Plates IX and XI draw a strip and a low quay along 600 m, and the air photograph A-144_0048 gives their depth.
- The souks were thought to be in no photograph. They are at the lower edge of A-144_0048, 270 px long, with roofs, piers and stalls.

- The surveyed city lay as a sheet at street level over the west end of the low quay. `cutAway` in `src/backdrop/paris.ts` takes the bank out of it.
- `groundSheet` in `src/kit.ts` draws only the upper face of ground, so pieces that lap leave no pale line where the side of one shows.

- Two threads built the same quay from the same plan. They are now one: levels from the air photograph, the parapet from plate CNAM-II-42.
- Lamp, chairs and tree of A45444S were placed by sending the foot of each through the solved camera onto the ground. The big lamp then comes out at 5.0 m and the far one at 4.9 m, which confirms the camera.
- The creeper over Tunisia's door now hangs as in A45444S, in June. In September (A47100) it had lost most leaves and the name showed. The full one was chosen.
- Limewash has no long runs, only soft patches (`tone.y` of the lime finish in `src/cours/materials.ts`).
- The room light of Algeria's hall has gain 5, as the other rooms.
- After the bank moved to its surveyed place, the lines of the two plates met 1 to 2 m apart at x -520.6. The end of plate XI's lines is bent to plate IX, and the parapet came out almost straight.
- White one-pixel lines at eye level came from far kerbs and city streets seen edge-on. A sheet less than a pixel thick is drawn at the depth of its near edge and wins over the wall in front. `leaveOutSlivers` in `src/renderer/settle.ts` drops such pieces beyond a set distance.
- A stone kerb round the sunken steps of the souks closed a dark slot in the ground.
- A fresh critic saw close-ups of the four comparisons and left 2.5 to 3 of 4 on each. No picture passed as a photograph. The main finds: Tunisia's door without panels, Morocco's windows and Algeria's doors too pale, leaves printed in the tiles, a lantern that is not lit.
- The lantern of Algeria's hall was read again from A47660. Its folds repeat sixteen times: an upper fold, a point, a hollow and a low point. Seven rings of radius and height, its centre and its turn were fitted to 25 corners through the solved camera, most within 5 px of 2000. It is 14 cm shallower and hangs 30 cm lower than before.
- Twelve tiles of Algeria laid over each other show more than one does: thin pale lines that cross between tiles, a dark blue star and four rust leaves. `tools/maghreb.py` draws from that average.
- Leaves printed into the picture of Tunisia's verse came out by colour: they are warmer and lighter than its grey field. The two medallions are joined where their patterns match best.
- How much of a window's side shows gives its depth. Morocco's small windows are 8 cm deep and its three tall ones 24 cm. They had been 27 and 40.
- The two tree rows of the avenue go on for 40 m west of plan XI, because A45446S shows dark trees behind Indochina's north wing. The sixteen are inferred. The tree beside that camera is now tall and slim, so the wing shows as in the plate.

## Did not work
- Looking for the white lines by hiding one object at a time. The exposure adapts to what is left, and the window glass took the blame. Hold the exposure still when you compare.
- Scaling the focal length of the air camera from the cropped web picture. The crop is not the full plate, so distances came out 6 m wrong. Match the crop on features first.
- Reading the steps of the souks from the plan alone. Nested lines look the same going up and going down. The parapet in the air photograph stands above the court, so they go down.

## Open
- Along the low quay the plan has more: the village's restaurant, school, bar and transformer house, Cochu's glasshouse with its beds, a kiosk at XI 53, 20 and the moored boats.
- No photograph shows the insulated house. Its height, roof and windows are inferred.
