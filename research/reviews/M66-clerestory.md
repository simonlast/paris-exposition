# M66 · Daylight in the upper windows of Pomone

[Source catalogue](../atlas/pomone.md) · [Roof survey](M65-pomone.md) · [Reconstruction](../../src/pomone.ts) · [Measurement script](../pomone-clerestory.py)

The original front has a lighter band of three panes flanked by two dark corner windows. M65 reversed this order. The new study keeps all eight openings, their glazing colours and the sixteen pairs of marks across each long head. It changes how much daylight the glass shows when the window surround blocks the reflection.

## Reading the photographs

[Auguste Léon's October front](../../public/photos/full/A47152S.jpg) and [second exposure](../../research/photographs/full/A47153S.jpg) show the contrast most clearly. [Roger Dumas's June view](../../public/photos/full/A45587S.jpg) and [its companion](../../research/photographs/full/A45588S.jpg) give another broad window, partly hidden by planting. The two pairs give two camera positions. [Léon's September view](../../public/photos/full/A47096S.jpg), x1065–1628 y449–595, confirms the contrast on another approach. A standard crosses the left light and the lower part of this angle has no reliable camera fit.

On the October view a ray through (1265,493) reflects upward and clears the underside of the head by 239 mm. At (1265,463) it strikes the surround, missing the opening by 58 mm. At (922,525) and (1667,479) on the chamfers the misses are 138 and 37 mm. The test also checks the corresponding change between (415,416) and (415,423) in the garden. The earlier pick at (415,404) falls on the model's trim. A few pixels of registration error matter here.

The [published section, fig. 27](https://www.chartes.psl.eu/sites/default/files/public/media/document/2026-02/08-napolitano_cjm2020-23-02-2026.pdf#page=13) suggests a ceiling above the windows. A straight sightline into the middle of the upper band rises to a ceiling at 12.20 m in about 2.8 m horizontally. It cannot show direct sky through the opposite window. Light scattered from the ceiling is plausible. Neither its brightness nor the interior finish is recoverable from these plates.

## Comparison

The table uses median encoded luma within each image. The field samples the central glass below the top markings. The wall sample is on the wall above. The step is field minus glass just inside the head. The returns use two separate short openings. These measures describe image contrast, not physical radiance. Both registered views informed the adjustment.

| View               | Field / wall | Left and right returns / field |  Step |
| ------------------ | -----------: | -----------------------------: | ----: |
| October exposures  |      .83–.85 |            .65–.70 and .74–.77 | 12–15 |
| October M65        |          .66 |                  1.10 and 1.16 |     6 |
| October R3         |          .78 |                    .73 and .83 |    37 |
| October R8         |          .77 |                    .73 and .86 |    19 |
| October R14        |          .82 |                    .65 and .78 |    16 |
| September exposure |          .70 |                    .60 and .80 |    11 |
| June exposures     |      .88–.95 |                partly obscured |    10 |
| June M65           |          .66 |                              — |     2 |
| June R3            |          .74 |                              — |    36 |
| June R14           |          .77 |                              — |    26 |

1. Reflected rays tested against the actual recess recovered the dark edges. The header and jamb project different distances. R3 softened the returned edge and let the high windows see farther down the sky than the low salon windows. It still produced a heavy stripe. Increasing a uniform fill in R5–7 washed out the short returns.
2. R8 estimated how much of the opening a patch on the ceiling could see. Combining this with the reflected sky improved the stripe but made the diffuse return depend on reflected highlights. R13 separated the terms with a fixed daylight estimate.
3. R14 uses the scene's incident diffuse light at the window. For a ceiling patch at depth D, horizontal offset X and aperture width W, a midpoint estimate of the diffuse view factor is proportional to W × D divided by the squared sum of D², X², 1.36² and W²/12. The last term approximates the lateral extent of the opening. The numerator also includes the aperture height and the vertical separation of the two centres, divided by π. The 0.5 diffuse gain, 0.7 open-sky gain and angular spread are estimates shared by all eight openings. Higher gains in R15–16 lost or reversed the October shading step. The existing opaque backing remains in place.

**Remaining error.** The June left, centre and right fields read 116, 151 and 176 in R14 against 163, 174 and 185 in the paler photograph and 89, 97 and 105 in its darker companion. The rendered gradient is too steep. The right October return also brightens too abruptly below the head. The model omits nearby reflected buildings, room partitions, secondary bounces and any drapery. The plan and exposure remain uncertain.

## Reproduce

Use Node 24, Python with Pillow, NumPy and SciPy, and the installed browser for fresh crops. To compare M65, generate the same crops in a separate checkout at `846c697` and pass both output directories to the script. Without arguments the script samples only the five original scans.

```sh
node --test tests/pomoneGlazing.test.mjs
COMPARE_IDS=A47152S,A45587S COMPARE_DIR=.test/clerestory node tools/compare.mjs --raw
python3 research/pomone-clerestory.py .test/clerestory
```

The geometric controls trace 48 rays 4 mm either side of the three trim edges on all eight windows, then check the first glass and reflected hits on the two fitted views. In isolated captures against M65 the entrance transom and stair crops were byte-identical. Six walking views and a 32-bearing ring at 34 m were inspected. Five ring poses were unwalkable, and some were occluded. The same front view repeated exactly. This is a limited visual check. The shader adds one four-float attribute per glass instance, two varying vectors and fragment arithmetic, with no additional draw or texture. No timing benefit is claimed.

### Registration sensitivity

The June lintel at x293, 415 and 542 is at y415.5, 394.1 and 371.9 in A45587S. The other June photograph, aligned to it, gives 415.3, 394.1 and 372.0. The fitted view gives 425.4, 399.6 and 372.7. The x293 sample also sits close to the reconstructed jamb. Use each view's own centre and measure 27–30 pixels below its own window head as a second control. The June views read 163/176/185 and 91/100/108. The model reads 148/160/176. The remaining 28-level span is larger than 22 or 17, but substantially smaller than the fixed-pixel estimate of 60. At 11–14 pixels below the head the model still spans 39 levels against 21 and 11. Check geometry before increasing diffuse return again.
