# A statue computed from its photographs

Used for the mother and child of the Lambert garden (Auguste Guénot). Simon approved it on 27 December 2026.

These are working scripts. They expect the solved cameras, the photographs, the model weights and the shapes, which are not in the repository: the photographs are link-only. The full state, the order of steps and what is left to do are in `STATE.md` beside the shapes, in the project's shared folder under `sculpture/mother-work/pixal`.

1. `edge.py` moves the outline to the true edge in the print. Do this first and with care: straight sides in the cut-out come back as flat facets on the bronze.
2. `views.py`, `soft.py`: the print re-aimed at the figure, its tones.
3. `guided.py`, `swap.py`, `cellsof.py`: the coarse shape in the pose that all photographs agree on.
4. `pixal.py`: the skin (Pixal3D, MIT), at 512 for body and face, at 1024 for hands and feet.
5. `legfix.py`, `herfeet.py`: the mother as one closed figure. Her far leg and far foot, which no photograph shows whole, are continued plainly.
6. `himfix.py` (with `leg.py`): the child as one closed figure. His head is fitted to its outline in 1937, his arms to the finer skin, and his feet stand as that photograph shows them: in profile, toes to the picture's right, the left heel lifted.
7. `final.py`, `touch.py`: the fine skins laid on the closed figures, then the joins evened and her left hip cut back to its outline of 1937.
8. `finish.sh`, about six minutes: where a model fails close up, the matching part of an open measured body ([Anny](https://github.com/naver/anny), Apache 2.0) is laid on points read from the 1937 print and blended into her own skin as a distance field. `*data.py` take the parts out of Anny.
   - `seat.py … thighs`: hips, seat and both thighs down to the knees. `torso.py`: waist and flank brought to both edges in the print, the fold over her hip, and each breast as a ball set into a flat chest (`chestflat.py`), as Guénot shapes them.
   - `face.py`: brow, lids, nose, mouth, and hair that rises from the brow. `hair.py`: a parting in the middle, from a line across the crown down to the brow, as the enlarged print shows it, and fine strands swept back over the ears to the knot, the way Guénot engraves them on his reclining bather. The course of the strands behind the ears and the coil on the knot are inferred. They are cut last, after `fair.py`: cut before it, they left lumps all over her shoulders.
   - `himarm.py`: a small child's head, tilted, turned and stretched until its edge lies on the edge in the print, his back and arms as plain rounds on their traced edges, a close cap of short hair with a few curls at its lower right edge, as the print shows, one open and one closed hand. `himleg.py`: his legs on their edges, his body as deep as a small child's.
   - `hand.py`, `wrist.py`, `lhand.py`: her hands, finger by finger on their pixels, the tips resting on his head, the other round his fist, each led into her arm.
   - `shins.py`, `pits.py`: the flat facets on her shins and the pinched spots at the cuts are evened out.
   - `frontfoot.py`: her front foot on its pixels, heel, ankle bone, ball and five toes, then foot and shin drawn sideways onto both traced edges.
   - `even.py`: steps and lines the joins left on her back are cut out and the skin around them carried across.
   - `fair.py`: the step that made it read as bronze. Every bump and dent shorter than 7 to 13 cm is taken out by bending the skin as little as it can while it stays where it was; breasts, true creases, face, hair, hands and feet keep their shape, and the fold at her waist and the edge of her ribs over the belly, a level line in the 1925 photograph, are cut in afterwards and die away where her side turns from the camera. Joined parts always leave lumps that no light forgives.
   - `ground.py`: both on the bronze's own plinth, with the low block under his left foot and the post under her heel.
9. `../pack.py --height 1.657 --faces 40000 --far 9000 --map 2048`, `../plate/patina.py … young-bronze`: files for the site.
10. `fitmask.py`, `eight.py`, `hq.py`: overlap with the outlines, eight sides, close views.

Feet come from Anny as well. Only the lower leg and foot are used, placed by the photograph's pixels.

What cost the most time: the child looked deformed until his feet were read again in an enlarged print. The model had turned them backwards. Look at each hand and foot through the photograph's own camera, beside the print, before working on its surface.

His head looked like a ball for a week. Enlarged, the print shows an edge that is broad under her fingers and falls to the lower right: he leans it to her thigh. Trace the edge point by point before calling a part round.

The body model makes the sculptor generic. Simon saw it at once in the breasts. Read both edges of every part off the enlarged print and force the shape onto them; where the sculptor simplifies, his simple form wins over the natural one. Judge in the light of the photograph as well: hands that lay right on the print looked wrong only because the lamp stood elsewhere.

Whole before parts. After weeks on hands and breasts it still did not look right, because of three things over the whole figure: lumpy skin, cloudy metal and hair that was too busy. The 1925 colour photograph shows it at the size a visitor sees: broad calm planes, light on top, dark below.
