# Southwest landing ironwork

[Rol 751](../../public/photos/full/751.jpg), 21 April 1925, shows two open bays to the left of the stone post and four to the right. Inspect x4340–6840 y4540–5350 at native size. Each rising band has two bends joined by a short almost horizontal section. Descending arms are much fainter. The four-bay handrail sits lower than predicted by extending the other run at one height. [The other station](../bridge-survey/foreground.md) helps locate the quay, but does not resolve the section of a strap.

## Measuring the silhouette

In the 8470 × 6167 negative take a 51-pixel horizontal profile through each post and a vertical one across each handrail. Use median grayscale over nine adjacent rows or columns. Find the peak within nine pixels of the approximate centre and take the continuous interval above half contrast against the median of the outer nine pixels at each end. Count both endpoint pixels. Skip the post against the pale stone.

| Section | Sampling coordinates in order | Measured centres | Widths |
| --- | --- | --- | --- |
| Post | y 5037, 4971, 4935, 4871, 4796, 4744, 4702 | x 4503.5, 4773.5, 5033, 5540.5, 5850, 6143, 6423.5 | 14, 14, 15, 16, 15, 15, 16 |
| Handrail | x 4589, 4980, 5700, 6050, 6324, 6603 | y 4933, 4858, 4758, 4694.5, 4644, 4593.5 | 19, 23, 19, 22, 21, 16 |

Run `node --test tests/landingRail.test.mjs` to cut projected triangles at those stations and check upper brace attachment. These are additional observations from the same plate used for fitting. Finite blur, grain and changing water make the section uncertain by several pixels. [Existing sightline checks](../../tests/abutmentSightlines.mjs) retain their separate native landmarks.

## Trials and limits

- The previous tubes and 50 mm posts gave 5.9 px RMS width error. The handrail centre error was 17.1 px RMS, mostly on the long run.
- R1 joined the jogs and flattened the cross section. R2 lowered only the four-bay run by 77 mm with the footings fixed. One flaw survived the photograph check. The upper open edges of the 19 mm radius braces protruded from the narrower posts.
- R3 keeps the corrected height. A 15 mm radius brace penetrates a 32 × 44 mm post. A 2 mm bevel catches light on the 25 × 32 mm rising strap, with smaller 7 × 16 mm returns. These are nominal modelling sections inferred from the projected proportions. R3 gives 1.0 px RMS post width error and 3.3 px RMS handrail centre error. All 40 upper brace rim samples lie behind the post face. The 480 lower post and 40 brace foot samples engage the coping by 7–21 mm. The mesh costs 2,954 triangles against 2,990 before, plus 3,432 buffer bytes in the existing batch.

On the 900 px landing comparison, median rising and descending contrast against water moved from 99 and 29 grayscale levels to 77 and 20. Rol gives 78 and 13. This is a visual diagnostic only. Sample the middle half of each upper arm, then compare the peak within three pixels of its axis to the mean flanks five to seven pixels away. Water, exposure and print response differ. Uprights still have less separation than in the plate, and the thin returns can break up slightly against glints. At walking distance the bevel defines the bends better than R2. The paint still looks uniformly clean. No fastener pattern, surface wear or temporary cables inferred from the grain.
