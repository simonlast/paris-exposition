# Siegel on Pont Alexandre III, frontal check

René Herbst, *Devantures, vitrines, installations de magasins à l’exposition internationale des arts décoratifs, Paris, 1925*, Charles Moreau, plate **32**. Use [Camille Napolitano’s reproduction, fig. 7, printed p. 76, PDF p. 15](https://www.chartes.psl.eu/sites/default/files/public/media/document/2026-02/08-napolitano_cjm2020-23-02-2026.pdf#page=15), the **left** photograph. At right, fig. 8 shows the different René Herbst shop on plate 37. The article credits the reproductions to Camille Napolitano. The original photographer and exact date remain unknown.

Keep the photograph and comparisons local. The cover specifies CC BY-NC-ND and separate image reuse rights have not been established. Supply a local, upright, positive PNG or JPEG at **623 × 814** with the full embedded frame. The PDF uses DeviceN colour and a raw JPEG extraction can invert the tones. The image rectangle in points from the page’s upper left is (76.5354, 277.7950, 149.3988, 195.3263) as x, y, width, height. PDF SHA256 `fe6b3518e3211f53fc79f0588dce80c22a9ecb6f53c9efcfcbb36746a67883ec`.

## Reproduction

Run from the checkout with Python 3, repository dependencies and Chrome. The Python calculation uses only the standard library and the hand measurements in the file.

```sh
python3 research/bridge-survey/siegel/mirror.py
node research/bridge-survey/siegel/plate32.mjs /private/path/fig7.png --check
node --test tests/westShops.test.mjs
```

The probe opens a temporary localhost Vite server, exposes the scene in memory and renders at the fixed lens. It adds no app route or archive entry. It blocks external browser requests. Keep all results in ignored `.test/plate32/`. Inspect `frame.png` (render), `plain.png` (pair), `marked.png` (orange manual picks, cyan projections) and `residuals.json`. The check requires each projected corner to miss by less than 12 native pixels. Without `--check` the probe also reports failing trials. The Python script’s final nominal geometry projections describe the initial estimate. The browser measures the actual three pane instance transforms.

## Optical hypothesis

All coordinates refer to zero-based pixels from the upper left, x right and y down. Allow 1–2 px picking uncertainty. Fig. 8 is 665 × 814.

- The smaller dark SIEGE below the hanging capitals has the same reading direction as the front. The back of those letters reflected by a parallel rear pane would give this effect. Fitting the left S and both E stems gives reflected x = 0.79315 x + 80.529 (0.33 px RMS). Withheld S right, I and both G edges give 0.94 px RMS. The baseline y 240 → 295 implies a vanishing point for the mirror normal near (389, 506). No duplicate sign is warranted.
- For glass depth 1.45 m, lettering depth 0.178 m and ratio r, the virtual sign lies 2(1.45 − 0.178) m behind the letters. Camera distance to the mouth is 2(1.45 − 0.178)r/(1 − r) − 0.178 = 9.577 m. The camera approximates the horizontal offset with yaw. `mirror.py --lens` prints the fixed engine pose. The 572 × 590 px span implies 153.0 px/m horizontally and 172.5 vertically. A single focal length cannot satisfy both. Mouth corners still miss by 13–19 px per axis and the main lettering baseline sits roughly 14 px low.
- The other reflected fascia at y 433–442 reads in reverse. Fig. 8 T, R, left H and left N give x32 = 381.597 − 0.30717 x37 (0.16 px RMS). The other six strokes give 0.53 px RMS. This strongly supports the identification. The model’s assumed 17 m street predicts an opposing centre near z 21.50 m, close to a provisional pier at 21.25. A ±0.20 m glass-depth change gives z 21.32–21.74. A ±12 px normal shift gives 21.33–21.66. Vertical scale alone gives 21.30. Keep at least ±0.5 m uncertainty and verify the eastern line independently before moving it.

## Physical controls and limits

Inner pane corners held out from the camera fit are left TL (106,404) and BR (146,537), right TL (487,402) and BR (526,537), rear BL (187,663) and BR (455,663). They then guided cabinet revision, so their final errors measure registration, not independent validation. At unchanged optics the initial 19.78 px RMS and 31.02 maximum became **5.01 RMS and 6.83 maximum**. The rear sill hides about 3 cm of the glass.

Recess each angled side case 0.629 m, offset it 1.391 m in local coordinates and turn it 0.978 radians toward centre. Two 11 mm shelf edges sit 148 mm above and below the 1.885 m midline. As a check outside the six corners, take each minimum mean luminance row in y 438–455 and 485–501 over the central case width. Source half-open x intervals [114,141), [493,521) give rows 445/497 and 442/493. Render intervals [124,148), [496,522) give 448/493 and 447/493. These are tone-dependent visual checks. Keep the independent oblique A47154 sign and contact checks active.

The striped wrap, pale centre article and patterned right skirt are reduced display forms. Small cabinet contents and the rear label remain unresolved. The entrance barrier differs between photographs. The current transparent pane does not reproduce the two lettering reflections. Treat the mirror prediction as a test for future rendering.
