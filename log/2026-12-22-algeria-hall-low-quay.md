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

## Did not work
- Scaling the focal length of the air camera from the cropped web picture. The crop is not the full plate, so distances came out 6 m wrong. Match the crop on features first.
- Reading the steps of the souks from the plan alone. Nested lines look the same going up and going down. The parapet in the air photograph stands above the court, so they go down.

## Open
- Along the low quay the plan has more: the village's restaurant, school, bar and transformer house, Cochu's glasshouse with its beds, a kiosk at XI 53, 20 and the moored boats.
- No photograph shows the insulated house. Its height, roof and windows are inferred.
