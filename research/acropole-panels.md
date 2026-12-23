# L’Acropole · six painted lights

Gerda Wegener painted them, with Leune, by [CNAM, Rue et jardin, plate XXVI](https://cnum.cnam.fr/pgi/fpage.php?4XAE94.11/117/100/314/67/289#ill-27).

## How they are drawn now

22 December 2026. Only four lights are painted. The two over the doors hold an iron bird on clear glass, which A47195 alone had made look like paint.

1. [Maciet 309-20-39](https://dr.madparis.fr/IMG/jpg/maciet-309-20-39-expo-1925-acropole.jpg) is sharp but grey and a link only. Each light is laid over the [Autochrome A47195](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-une-boutique-d-art-moderne/617a7a42cf8b8968b337a6c3) (Auguste Léon, 12 October 1925, CC0) by a plane-to-plane fit.
2. `tools/storefront/acropole_trace.py` follows the ridge of every pen line in both and stores it with its width in `acropole_glass.json`. No pixel of the link-only plate is kept.
3. `tools/acropole.py` takes the colour from A47195 with the grain removed, and draws the lines over it. Append `--check` to compare bytes.

Glare hides most of the outer left light in A47195. Its paint areas follow the Maciet plate, and its tints are inferred from the other three.

The rest of this page is the study behind the first version, a mapping of A47195 alone. It has been replaced.

## Registration

The old UVs took a rectangle from a smaller JPEG, distorted the trapezoids and lost picture area beneath the wood. Substituting the full scan alone achieved little. The new bake uses measured opening corners and the projected full faces, including concealed margins. Each facet has its own projective transform. Where a model opening exceeds the recorded extent, blend the offset into the outer part of the source at the frame. Duplicate edge texels only behind the rebate and into a gutter. Smoothing along strokes, limiting local edge enhancement and reducing chroma noise keep fine linework visible. The bright left veil is partially suppressed and the right bird gets a small local contrast lift. These are interpretation choices. Some glare remains fixed in the source and the scene adds a separate, moving reflection. No other scene image, replacement drawing, frame, case, lamp or material adjustment is involved.

| Native test | Signed detail r | Best r | Luma SD | Detail SD |
|---|---:|---:|---:|---:|
| A47195 | 1 | 1 | 30.73 | 13.17 |
| Prior mapping | −.021 | .190 | 27.57 | 11.29 |
| Full scan alone | −.019 | .188 | 28.61 | 12.08 |
| P4, excessive rebate crop | .004 | .160 | 37.18 | 18.50 |
| P6, corrected packing | .098 | .539 | 37.23 | 18.08 |
| P8, straight clamping | .990 | .990 | 34.54 | 16.12 |
| P10, eased margins | .758 | .771 | 32.88 | 14.61 |

Each row averages the six interiors equally. Use signed Pearson correlation between luma bands at Gaussian σ 1.15 and 5 native pixels. Best r permits integer translation ±13 pixels on each axis. These are fitting checks on the very source of the artwork. P8 scored best inside the masks but smeared the outermost row and column across exposed strips below both birds and beside the fruit group. Reject. In P10 the best shift was zero on five panes and +2 x on the veiled left. The right bird remains higher contrast than photographed, detail SD 11.72 vs 8.56. Mean luma on the fourth pane is 180 vs 157 and on the sixth 106 vs 120. Close views still show soft edges and film grain.

## Repeat

- Run `node --test tests/acropole.test.mjs` to check projected vertices and atlas orientation. Reproject the corners if the lens or glazing changes.
- Run `python research/acropole-panels.py frame.png` on the native A47195 render or a 1100 × 370 crop at (225,735) from its upper left. Check the margins separately at 3× on (255,774,360,290) and (913,774,360,290). At 1260 × 810, eye 1.62 m, check x,z,yaw,pitch (5.68,−24.125,90,21), (7.1,−25.55,120,35), (7.6,−24.125,90,47) and (7.78,−23.221,90,49).
