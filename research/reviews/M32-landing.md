# Southwest landing terminal · independent R1 review

**Keep R1 as a reconstruction hypothesis.** I found no visible opening under the coping, floating foot, pierced wall or new loss of masonry detail. I score registration 3.4/4, physical assembly 3.5/4, lighting 3.1/4 and visual realism 2.9/4. Four means indistinguishable at the available photographic resolution. These grades apply to the terminal, not the entire district.

## Visual evidence

- Agence Rol 751, native x 6650–6860 y 4520–4820, distinguishes a pale coil in front of a dark loop and narrow shadow on the pier. The stock view has a fuzzy patch. Shortening the coping alone exposes more wall. Adding shadow resolution alone sharpens a second coil in the wrong place. In both splayed versions it folds behind the real upright. R1 has less exposed coping edge and a more natural meeting with the paving than padSplay. Its rear ledge still looks like a square dark block. The negative shows a broader, pale rounded return just left of the post. The photograph does not resolve the radius or prove which course forms it.
- On side and railEast, the curl now ends near the wall with clear space between them. The clipped strip of brown at the end of the coping in padSplay is gone. The final stay and socket visibly sit in stone. Strap shows sharp rail shadows and a continuous first coping joint. Pier and 751-passage keep the existing profile, shaded opening and upper edge. The rail finish still looks very even at close range. The dark coping joints are much stronger than the thin line in Rol. The April construction material is not evidence for retaining it in summer.
- In the 751 camera the R1 outer curl centreline projects to (6755,4609) against (6755,4615) and terminal upper joint to (6690,4575) against a softer (6692,4583). These are guide points. The measured width controls still exclude this last upright. Seven other upright checks and six rail heights retain their prior tolerances. The angle and grade depend on one negative and the assumed solar time. The May view is obstructed. Do not treat a second ray from the shadow as an independent camera.

## Measurements and cautions

The first ten wall-foot marks in rail/r1foot.mjs improve from 42.76 to 13.54 px RMS and the final six from 4.32 to 3.92. The foot still reads 20 native px too high at x 6785. In the separate half-scale judge, the 14 base marks improve from 7.3 to 5.2 px RMS and relative contrast from .82 to .93. PadSplay is slightly closer on that one measure at 4.9 and .95. The course, fan and reveal grades are stable.

On the 2,923 common wall samples in rail/common.py, mean absolute difference in normalized display deficit is .139 stock, .158 padSeat, .086 padSplay, .082 R1. On the 257 loop-only samples R1 is .134, slightly worse than padSplay's .126, well ahead of stock's .263. On the old M31 window R1 has zero high-coverage shadow samples. Its nearly zero correlation there is uninformative. The loop and wider wall tests should remain separate.

The R1 contact diagnostics report 89 mm minimum longitudinal clearance to the nominal wall plane. All 480 post and 40 brace rim samples enter the coping by 7.0–21.74 mm. I additionally cast 144 downward rays against landing stone, bridge bearings, paving and passage around the two actual joints. Stations .795 and 6.585 m, offsets ±50, ±22, ±4, ±2 and 0 mm, transverse −310, −270, 0, 220, 270, 310, 400 and 550 mm. Use the straight frame at .795 and the yawed frame at 6.585. Every ray hit. At the end, the top drops from −107 mm to paving near −133 mm and to the exposed bearing at −160 mm on the river side. These rays test vertical coverage, not watertightness at arbitrary grazing angles.

## Next checks

1. In abutmentSightlines, the long curls keep their upright datum throughout each coil. The generic railPoint probe applies grade to the outer tip instead, missing the intended guide by 7 mm vertically. Correct the datum using the upright at .97 or 6.45. Keep the original photo marks and tolerance.
2. Replace the obsolete unrotated 6.055 m seam probes in r1foot with the actual joints. Keep the wall-foot image picks. Have contacts assert per-station counts and positive depth if run standalone. The assembled checks already bound total rim counts and depth.
3. Before changing any more depth, inspect the rear ledge from another view. Check that the local shadow field covers the short run and adjoining receivers under each supported sun direction, since the fence no longer casts in the city map. No temporal or GPU claims from this static review.
