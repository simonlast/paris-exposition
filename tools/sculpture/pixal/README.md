# A statue computed from its photographs

Used for the mother and child of the Lambert garden (Auguste Guénot). Not on the live site before Simon has seen it.

These are working scripts. They expect the solved cameras, the photographs, the model weights and the shapes, which are not in the repository: the photographs are link-only. The full state, the order of steps and what is left to do are in `STATE.md` beside the shapes, in the project's shared folder under `sculpture/mother-work/pixal`.

1. `edge.py` moves the outline to the true edge in the print. Do this first and with care: straight sides in the cut-out come back as flat facets on the bronze.
2. `views.py`, `soft.py`: the print re-aimed at the figure, its tones.
3. `guided.py`, `swap.py`, `cellsof.py`: the coarse shape in the pose that all photographs agree on.
4. `pixal.py`: the skin (Pixal3D, MIT), at 512 for body and face, at 1024 for hands and feet.
5. `legfix.py`, `herfeet.py`: the mother as one closed figure. Her far leg and far foot, which no photograph shows whole, are continued plainly.
6. `himfix.py` (with `leg.py`): the child as one closed figure. His head is fitted to its outline in 1937, his arms to the finer skin, and his feet stand as that photograph shows them: in profile, toes to the picture's right, the left heel lifted.
7. `final.py`, `touch.py`: the fine skins laid on the closed figures, then the joins evened and her left hip cut back to its outline of 1937.
8. `finish.sh`, about six minutes: where a model fails close up, the matching part of an open measured body ([Anny](https://github.com/naver/anny), Apache 2.0) is laid on points read from the 1937 print and blended into her own skin as a distance field. `*data.py` take the parts out of Anny.
   - `seat.py … thighs`: hips, seat and both thighs down to the knees. `torso.py`: breasts, and the pinch at her waist filled to a soft curve.
   - `face.py`: brow, lids, nose, mouth, and hair that rises from the brow. `hair.py`: relief read from the print. Every strand lies in a plane through a line behind the knot, so what the front shows leads round both sides.
   - `himarm.py`: a small child's head, tilted, turned and stretched until its edge lies on the edge in the print, his back and arms as plain rounds on their traced edges, soft locks, one open and one closed hand. `himleg.py`: his legs on their edges, his body as deep as a small child's.
   - `hand.py`, `wrist.py`, `lhand.py`: her hands, finger by finger on their pixels, the tips resting on his head, the other round his fist, each led into her arm.
   - `shins.py`, `pits.py`: the flat facets on her shins and the pinched spots at the cuts are evened out.
   - `ground.py`: both on the bronze's own plinth, with the low block under his left foot and the post under her heel.
9. `../pack.py --height 1.657 --faces 40000 --far 9000 --map 2048`, `../plate/patina.py … young-bronze`: files for the site.
10. `fitmask.py`, `eight.py`, `hq.py`: overlap with the outlines, eight sides, close views.

Feet come from Anny as well. Only the lower leg and foot are used, placed by the photograph's pixels.

What cost the most time: the child looked deformed until his feet were read again in an enlarged print. The model had turned them backwards. Look at each hand and foot through the photograph's own camera, beside the print, before working on its surface.

His head looked like a ball for a week. Enlarged, the print shows an edge that is broad under her fingers and falls to the lower right: he leans it to her thigh. Trace the edge point by point before calling a part round.
