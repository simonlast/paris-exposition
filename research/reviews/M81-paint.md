# Pomone · four strokes under the west stair cap

In the October 5 photographs by Auguste Léon, A47152S and A47153S, four distinct dark dashes climb to the right under the west cap. Below is an incomplete curled outline with a light opening. These two exposures establish likely position and polarity. They share almost the same viewpoint and do not establish colour, relief or illumination independently. See [the Pomone source record](../atlas/pomone.md).

Rays at the dash centres hit the west stair bevel, about 5.67–5.78 m above the hall datum and roughly 11–13 cm apart. The reconstruction had a thin horizontal line and little else here. The revised `west_diagonal` in `tools/pomoneGold.py` puts four tapered marks and an open scallop in the existing alpha mask. The wall shaders, geometry, lighting, mip policy and draw count stay unchanged. The PNG grew by 3,356 bytes. The pale throat remains open base material. The lower right termination and the exact thickness of the rim are estimates.

## Native check

Use the 1860 × 1000 `A47152S-walls.png` crop originating at (380,505). Work in A47152S pixels, sampling A47153S at (x−9,y+5) locally. Convert to 8-bit luminance, then subtract Gaussian σ7 from σ1 using floating-point samples. Pearson correlations on the rectangles below exclude the right and bottom bounds. Compare each simulation separately against the two exposures.

| Native rectangle | Between scans | Before | Revised |
|---|---:|---:|---:|
| Dashes (716,968)–(768,999) | .742 | .275 / .172 | .692 / .676 |
| Partial shell including dashes (718,965)–(797,1009) | .676 | .313 / .204 | .559 / .576 |
| Lower fan (725,1085)–(805,1145) | .801 | .567 / .573 | .567 / .573 |

The four 3 × 3 centres at (721,987), (733,984), (746,980), (759,977) average −10.02 and −15.48 in the photographs, +1.24 before and −12.61 after. The intervening gaps at (727,986), (739,982), (753,979) remain distinct at +2.35 versus +.27 and +2.47. The dark inner rim is somewhat strong at −7.90 versus −4.55 and −4.51. The light opening remains weak at +2.93 versus +9.69 and +15.86. These are local registration checks on the source used for tracing. They cannot validate the full ornament or justify a general increase in paint contrast.

Regenerate with `python tools/pomoneGold.py` and run `node --test tests/pomoneGlazing.test.mjs`. The first new dash probe fails on the prior mask. The revised test checks all four marks, their gaps, the open throat and three points on the curl by ray and texture lookup. The unchanged lower fan is an independent spatial control.

Recompute the table and centre checks with [pomone-dashes.py](../pomone-dashes.py). Supply one or more native wall crops as positional arguments. The command below captures the current one.

```sh
COMPARE_IDS=A47152S COMPARE_DIR=.test/west node tools/compare.mjs --raw
.venv/bin/python research/pomone-dashes.py .test/west/A47152S-walls.png
```
