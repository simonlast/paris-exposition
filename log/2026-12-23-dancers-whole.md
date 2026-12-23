# Joseph Bernard's dancers, whole and carved

23 December 2026 · French and foreign galleries

> Joseph Bernard's dancers are partially cut off and not rendered. please fix and make sure when you are iterating on comparisons, you also check different perspectives to make sure we're holistically considering the machine and not leaving obvious gaps
>
> Simon, 23 December 2026

## What was wrong
- The panels were flat pictures lifted off A46160. Where a post and the eave hide the frieze in that photograph, they were blank stone: the end of the middle panel and more than half of the right one. From the photograph's own spot nobody could tell. From anywhere else in the court it was plain to see.
- The southern front had empty panels.

## Found
- The plaster of our middle panel, made for this court: Musée d'Art moderne de Paris AMS 20, 207 by 451 cm, "destinée au patio de Ch. Plumet", 1,000 pixels wide and in the public domain ([record](https://www.navigart.fr/mamparis/artwork/joseph-bernard-la-danse-180000000003036)).
- The State's plaster of the whole dance, ordered in 1924 for the fair, now in the museum of Nantes ([record](https://collection.cnap.fr/artwork/joseph-bernard-la-danse-140000000049737)). It says the frieze was shown "en deux éléments dans le Patio Jean Bernard". The straight photograph has 55 pixels to the metre.
- Museum pages that load by script have a plain list behind them: `https://api.navigart.fr/<museum>/artworks/<id>` names the pictures and their rights. 14 is the State's collection, 18 the Musée d'Art moderne.
- Every figure that A46160 shows lies on its own cast to about 5 cm, with one scale and one shift for each group. So the hidden figures have known places too: at the right end the woman with the cloak, three women, three children and the seated man with his group.

## Worked
- The middle panel is carved from its own photograph: `relief.py`, 1.25 times as deep as it read. The photograph's light and shade lies over it as `bernard-middle-tone.webp`.
- Marigold in float32 took 36 seconds on this processor, in bfloat16 more than 8 minutes. `relief.py` now picks by processor.
- The right panel and the dancers of the left one: each group cut out of the straight Nantes photograph, enlarged four times (Swin2SR, 7 seconds a strip), read by Marigold at its raw tones and 704 pixels, then laid on the place A46160 gives it. `tools/bernard/nantes.py`, `outer.py`.
- The seated group at the left end: Marigold never saw it as carving. So it was traced form by form (38 outlines, `tools/bernard/forms.py`), lit, multiplied with the photograph and read again beside a piece of the dancers. The photograph's own fine lines go back on top.

## Did not work
- Evening out the photograph, blurring it or putting it on white before Marigold: all of it then reads as a flat print.
- FLUX.2-klein here: far too slow on this processor, no step ever finished.
- The grain of the photographed ground copied onto the bare ends at its own height: from a few steps away it looked like rubble. It is now under a millimetre.
- Drawing the scene while packing three panels: the browser ran out of memory.

## Inferred
- The southern front carries the same three panels in the same order. The State's record has the dance in two parts, and only the northern one was photographed.
- The rock and the second child of the left panel, only 30 plate pixels high in A46160, are plain traced forms.
- The bare stone at the right end of the middle and right panels, and the depth of the carving (about 11 cm).

## Judged
Three rounds by fresh critics. The middle panel ranks above the mother and child that Simon approved. The outer two still have faults on their sheets (smooth heads in the seated group, slab skirts behind the middle dancer), but shown beside the old pictures without a word on which was which, they were preferred: 2.5 against 3.5 and 2 against 4. They go in as a step up. Each round mended what the last one named: straight cut edges (every group is now cut along its own outline), ripples of plate grain on the ground (only real slopes stay), a doll-like second child (traced again from the photograph, evened).

The groups are laid on by one scale across and one up, so the plate's proportions carry over: heights within 2 percent, widths within 6 for the left dancers and 2 to 4 for the rest.

## Looked at from
A46160's place, both ends of the court, straight on from near and far, the porch, turned left and right past the photograph's edges, and the southern front.
