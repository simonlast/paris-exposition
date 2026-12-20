# Independent review · A47154 rising shoulder

**Prefer D80.** On the inclined cast I rate the technical result 3.25/4 and its appearance 2.9/4, up from 2.6 and 2.3 on M31. The upward stroke beside the central spiral is now readable as connected curved leaves, including from below. The photograph still shows tighter, more varied grooves. The modeled lobes are inflated and the lower turn is soft. These judgments address the cast alone.

## Evidence

Use the [5 October scan](../../public/photos/full/A47154.jpg) and the 1844 × 1394 paired shoulder. In the right panel use x1708–1757 and y646–762. The near control is x1644–1693, y646–836. Subtract 912 columns for the photograph. Measure absolute horizontal first differences in Pillow L. For band energy subtract the σ 2 px Gaussian, Hann-window each row or column, and average its squared Fourier amplitudes over the opposing axis. Sum the 5.8–9 px band divided by the unpadded line length.

| Image | Near P95 | Slope P95 | Slope band X | Slope band Y | X/Y |
| --- | ---: | ---: | ---: | ---: | ---: |
| Photograph | 13 | 11 | 379 | 252 | 1.51 |
| M31 | 10 | 22 | 760 | 354 | 2.15 |
| More columns, I120 | 10 | 23 | 798 | 495 | 1.61 |
| Shorter diagonal, D80 | 10 | 11 | 127 | 81 | 1.57 |

Shifting the slope window by all combinations of −4, 0 and +4 columns and −9, 0 and +9 rows gives P95 ranges of 11–12 for the photograph, 21–23 on M31 and 10–11 on D80. The mean absolute change at JPEG block boundaries and elsewhere was 6.9 and 7.0 on M31, 3.5 and 3.8 on D80. Compression alone does not explain the ridge. Only about seven ridges fit this width. Padding to 256 samples cannot establish an exact period. With more columns the energy ratio also moves closer to the photo while the distracting comb remains. Removing ambient occlusion makes both sides dull. Neither ratio nor brightness is sufficient for acceptance.

The projected sample covers 5,850 pixels of the inclined panel. The median diagonal in the wall plane falls from 62.50 to 34.53 mm and RMS face-normal jump between horizontal neighbours falls from 21.65° to 13.26°. The latter is independent of the JPEG. On the first 0.96 m, depth RMS against the original digital relief falls from 4.57 to 2.80 mm. This shows better sampling of the existing surface. It cannot certify the actual depth of the 1925 plaster.

## Cross-checks

The oblique gallery view separates the scrolls cleanly where I120 leaves regular dark teeth. The traverse across the street keeps the fine light edge. The roots view is less serrated. The low vault and rim show no obvious lost feature. The existing sun camera faces a dark enclosure and is uninformative. In A47154 the adjacent cases and Lina detail remain identical in grayscale. In the full DELZA comparison the maximum grayscale difference from M31 is seven. At the closer window, the 671 changes over ten levels are confined to x1206–1228, y348–406 in a reflected area. No shift of the physical frame is apparent. Rol and Léon have small changes in the galleries, with 262 and 98 full-comparison pixels respectively over ten levels.

Keep the separate triangle order and matched reduced indices. The smaller buffer footprint also uses the new shared position/UV stream. The change in diagonal alone cannot explain that saving. Retain movement checks on both sides, with mirrored windows and the shadow fields regenerated. These still frames cannot rule out popping on the route.
