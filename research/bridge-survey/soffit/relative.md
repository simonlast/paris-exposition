# Five painted ceiling panels

Use Node 24 and Python with Pillow and NumPy at the repository root. Keep the two original 2560 × 1900 [DELZA](../../../public/photos/full/A45530.jpg) and [Lina Mouton](../../../public/photos/full/A47154.jpg) scans and generate matching detail pairs from the same source revision.

```sh
npm run compare -- --details
python3 research/bridge-survey/soffit/register.py .test/comparisons
```

`board.mjs` assembles the shopfronts with empty textures on the CPU. It projects the four actual corners of each downward-facing painted board and bead centres through the same Three.js cameras used by the gallery tests. The small relief uses the face UVs. The four projected marks locate the panel edges, excluding the central ridge. The five sets of native aperture corners in `check.py` and the surrounding bead picks in `tests/galleryRoof.mjs` also informed the design. Treat these as residuals of that fit. The high corner uncertainty for Lina is roughly 8–12 px versus 3–6 px at DELZA. An oblique bevel can displace the visible opening relative to a mesh corner by several pixels.

The residual sign is projected minus photographed, right and down positive. "Shape" subtracts only the mean displacement of that particular board, once for all corners. It diagnoses whether a correction should address the entire assembly or the shape of the board. The test never shifts the render. It uses the original plate and right side of the untouched `-painted-ceiling.jpg` pair. Do not reuse a comparison generated with a different lens or geometry.

### M39 · registered details

| Board | dx, dy (native px) | Corner RMS | Shape RMS | Adjacent bead RMS | Aligned r |
|---|---:|---:|---:|---:|---:|
| DELZA right | −26.6, +29.4 | 39.9 | 4.8 | 30.6 | .814 |
| DELZA left | −29.9, +36.7 | 47.8 | 6.9 | 35.0 | .808 |
| DELZA foot | −26.2, +16.5 | 31.9 | 7.8 | 23.8 | .713 |
| Lina upper | +85.9, −22.1 | 91.3 | 21.9 | 84.0 | .559 |
| Lina foot | +48.4, −13.7 | 51.9 | 12.6 | 44.9 | .348 |

The upper DELZA pair is about 28 pixels too far left and 33 pixels too low. The 3D openings and their adjacent raised bulbs share most of the displacement. The corresponding offsets at Lina are in the opposite direction and increase towards the upper landing. Correcting the texture origin would leave the bulbs and rails behind. Revisit the [slope, shoulder and lens constraints](soffit.md) together. Check A73764X before accepting any change to the crown.

Aligned r uses the same in-plane rectification and 4 pixel smoothing as [the orientation test](README.md), separately for the original scan aperture and the projected face in the model. The right and left DELZA repeats corroborate the arrangement of painted masses. The oblique lower Lina unit is a weak check. The test rejects ambiguous matches, increases beyond the current RMS values plus the estimated 6 or 12 pixel picking tolerances, correlation ≤ .22 or insufficient separation from reversed orientations. To catch mismatched render files, the projected bulb centres must exceed their immediate surround by at least 25 display levels. It checks the median within 2 displayed pixels against the local surround beyond 7 in a 19 px square. No feature is realigned to a local image maximum.

### Relative contrast

Measure median display luma Y within the upper left curl, pale turn and adjacent infill against Y of the two shoulder rails. Sample a neighbouring plain red panel independently. The upper Lina crop cuts off the nearest plain panel laterally, so use the one below. The 6/7 and 13/14 limits place each region at its corresponding height in the artwork. The small depth difference between the panel and rail introduces some parallax. These are broad windows, keeping clear of the bulb channel and ends.

| Board | Rail | Plain | Painted interior | Curl | Turn |
|---|---:|---:|---:|---:|---:|
| DELZA right | 82→61 | 63→51 | 80→59 | 93→57 | 95→96 |
| DELZA left | 75→59 | 63→51 | 73→57 | 83→59 | 98→94 |
| DELZA foot | 93→60 | 69→56 | 93→59 | 102→59 | 104→94 |
| Lina upper | 67→82 | 63→76 | 72→80 | 76→80 | 79→132 |
| Lina foot | 65→84 | 62→76 | 70→81 | 72→80 | 76→132 |

Values go from photograph to model. At DELZA the paired panel medians sit two levels below the corresponding rails in both views. However, the warm upper curl should be lighter than its surrounds. The pale turn is too dominant in both shops. First test a lighter, more filled curl and a smaller contrast between turn and infill. Address the opposing shifts in rail tone separately. A single exposure correction cannot resolve both.

Use (Y − rail) / (Y + rail) to separate local contrast from a common multiplicative change in displayed levels. The current absolute error ceilings for interior, curl, turn and infill are .10, .15, .20, .15. These are broad regression limits. They allow the known bias and do not imply calibrated reflectance, relative carving depth or a specific historical paint. On the registered pair, displacing the projected DELZA boards 24 px farther left failed the corner check, moving the bead predictions 16 px failed the centre check, and multiplying just the model turn measurement by 1.5 failed the contrast check. Multiplying every model luma measurement by 1.5 left the ratios unchanged.
