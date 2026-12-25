# The width of a bridge shop · longitudinal check

**Applied.** The east row, its central passage and the northeast side passage now follow this check. See [one bay system](symmetry.md). The M95 columns below record the earlier state.

**Keep the western spacing for now. The eastern errors change sign at midspan.** The first two bays south of the east central passage share 8.25 m where the evidence suggests about 10.45 m. Each pair north of it occupies 11.50 m where about 10.38 m is likely. Rescaling everything by Redfern's width would worsen the fit. The corner blocks on the banks flare beyond the ordinary row.

## Four long runs

Metres in the [survey frame](axes/README.md), X positive east, Z positive south. E/W identify the gallery, N/S the half. Read outwards from midspan. Count **six openings per long face**, two per space between tall piers. A half-pitch is a nominal allowance for one shop including masonry. The span between jambs, the transverse depth of a room and the number of concessions are different quantities. The 24 central plots have 48 long-side faces, plus 16 ends and 8 short returns, giving 72 faces. [Plan V key](../atlas/plan-v.md).

| Row | M95 four pier axes | M95 nominal six bays in pairs | Photo estimates of same four axes | Plan V heavy side marks, approximate |
|---|---|---|---|---|
| EN | −9.75, −21.25, −32.75, −44.25 | 5.75 × 6 | −11.69, −22.08, −32.46, −42.82 | −11.9, −22.5, −33.0, −43.6 |
| ES | 9.75, 18, 28.4, 38.8 | 4.125 × 2, 5.2 × 4 | 7.57, 18.05, 28.37, 38.74 | 7.5, 18.0, 28.7, 39.3 |
| WN | −7.34, −17.5, −27.65, −37.72 | 5.08, 5.075, 5.035 each twice | −6.97, −17.15, −27.49, −37.12 | −8.1, −18.6, −29.2, −39.9 |
| WS | 12.25, 22.61, 32.81, 43.01 | 5.18 × 2, 5.10 × 4 | 11.99, 22.41, 32.65, 43.06 | 11.4, 22.0, 32.6, 43.1 |

- **High confidence in the east pitch correction.** [April 750 north](rol750.md) and [south](herbst/README.md) use a common permanent-control lens with the building excluded. The table averages the inner and outer marks. Their differences reach .53 m. The paired midpoints are −2.06, −2.01, −2.04, −2.04, remaining −2.09 to −1.91 m when dropping either rail or cap constraints. The east centre at 0 is the main suspect. ES1–2 is about 21% short, EN1–6 about 11% long in pitch. Northern horizontal RMS using the eight April centres at the same heights falls from 48.6 to 6.8 px for Z −11.70, −22.08, −32.46, −42.84. The trial uses the April centres for the pier fit. The reduction measures agreement with those inputs. It provides no independent validation.
- **Strong evidence for WS.** [751 × A73764X](leon/README.md) intersect independently, yielding 10.24–10.42 m between shafts against 10.20–10.36. The western lamp band at +2.27 lies in a +2.06…2.47 sensitivity range. **Moderate evidence for WN.** [Single-view 751](north-gallery.md) gives 9.63–10.34 m. A 0.5 m face error moves individual stations by 1.5–1.9 m. The far plan marks are worth rechecking, especially the last two metres. Keep GIMEL in place pending that check.
- **Do not shrink fitted stock with the bay.** In [street.ts](../../src/places/bridge/street.ts) the ordinary clear span is 3.569 × width / 5.75. That gives 2.56 m at ES1 vs 3.57 at EN3. L’Acropole still stands at EN3. The [paired Maciet print](https://dr.madparis.fr/IMG/jpg/maciet-309-20-39-expo-1925-acropole.jpg) and A47195 constrain the folded glazing. Applying the ES1 pitch ratio 4.125/5.75 to the current 3.526 m [folded opening](../atlas/acropole.md) would compress the glazing to 2.53 m. The absolute dimension relies on the adopted lens. A 10.4 m pair minus 1.48 m shared shaft allowance provides 8.92 m, enough for two 3.53 m openings and fitted returns. Set the structural spacing and fitted display dimensions independently.

## Ends and crossings

Values are wall-plane stations from [galleryAt](../../src/world/model.ts), then approximate plan lines. End2 and End3 face one another. Nominal clearance excludes projections and barrier offsets.

| Row | M95 End1, End2, End3, End4 | Plan | Passage End2–3, model / plan |
|---|---|---|---|
| EN | −6.75, −47.25, −52.5, −61.5 | −8.04, −46.31, −54.77, −64.4 | 5.25 / 8.46 |
| ES | 6.75, 41.60, 50, 61.5 | 3.67, 42.02, 50.71, 60.08 | 8.40 / 8.69 |
| WN | −4.48, −40.72, −49.12, −61.5 | −4.13, −42.65, −50.05, −59.9 | 8.40 / 7.40 |
| WS | 9.02, 45.675, 54.075, 64.55 | 7.42, 45.87, 54.86, 64.93 | 8.40 / 8.99 |

**The secondary north opening in the east gallery also needs checking.** The 5.25 m clear passage is about 38% narrower than the plan estimate. Its midpoint is within 0.67 m. Test ~8.4 m, with the northern end block moving north, independently of the centre. Confidence moderate, as the two edges come from different sheets. At X14, Y4.4–7.4 the plan span lands at x5954–6318 y2206–2356 in 750 behind foreground works. No direct confirmation there. WN's opening has better independent evidence in 751, especially for its section. Prefer its current centre to an untested two-metre shift. Keep the WS opening near +49.875, as three two-view spans put it at 49.79–49.93. Keep ES near +45.8 pending its own end comparison. For separate broad landing fronts use the [terminal survey](redfern.md).

## Central width trial and counterevidence

The two plan wall gaps measure 11.71 and 11.55 m vs 13.50 in both galleries. Test 11.64 m with the existing 8.60 m height, 5.112 m spring and 1.31 m transverse light pitch. Scale only half-flat 2.82→2.431. Preserve the local photographic relationship to each end wall by translating the close eye the same distance along Z. These calculations hold focal length, angles and height fixed. They leave the scene unchanged. Lamp RMS uses the two-dimensional distance per lamp. All other image RMS values are per coordinate, at native resolution. Signed residuals are projections minus observations.

| [Soffit controls](soffit/soffit.md) | M95 | Trial |
|---|---|---|
| [DELZA](../../public/photos/full/A45530.jpg) 12 lamps RMS / high edge horizontal miss | 24.89 / −37.1 px | 14.14 / +13.8 |
| [Lina](../../public/photos/full/A47154.jpg) 7 lamps RMS / high edge horizontal miss | 60.42 / +45.8 px | 59.38 / +0.7 |
| [May flat](../../public/photos/full/A73764X.jpg) against 106 ±6 px | 129.1 | 111.3 |

**Test east separately first.** Axis −2.04 and half-width 5.82 put DELZA's wall at −7.86 and Tétard's at +3.78. With the [A45530 eye](delza-depth.md) 1.11 m north, horizontal RMS for the four marks on GIMEL and the neighbouring opening falls from 72.5 to 19.7 px and opposite cloth 24.2→20.1. The [eastern crest proxy](east-heights.md) nevertheless worsens from 36.6 to 50.1 px horizontally with the proposed pier axes and M95 heights. The first two river lights, translated with DELZA, end 1.13 m before the second shaft centre, clearing its .74 m half-width. Moving the full 2.04 m leaves only .20 m and worsens opposite cloth to 54.3 px. Verify actual contact, occlusion and glazing, roof, indicators, deck-relative heights and fixed views before adoption.

**The same width does not pass on the west.** At +2.27 centre, Lina and its eye shift −.93 m. The four existing jambs in Becker and Siégel then miss A47154 by −41, −48, −42 and −64 px vs −1, +2, +11 and +3 before. The [shop checks](../../tests/westShops.test.mjs) allow 12 px. Preserve the west alignment unless a joint solution also fits those jambs, the lettering, A73764X and 751. The plan line may indicate a different depth in the reveal.

## Reproduce

From the repository root run the [projection study](bay-audit.py) with NumPy, Pillow and SciPy, and the [assembly check](bay-audit.mjs) with the project’s Node dependencies. Both work offline without a browser. The plan scans are optional.

```sh
.venv/bin/python -B research/bridge-survey/bay-audit.py
node research/bridge-survey/bay-audit.mjs
```

To also measure the ink, supply original-size [Plan V](https://cnum.cnam.fr/GIFS/GDFOLXAE11/0022.P.5.4640.2723.gif) and [Plan VII](https://cnum.cnam.fr/GIFS/GDFOLXAE11/0028.P.7.4674.2845.gif) in one directory under their original filenames. Cnam, Paul Léon, *Rapport général*, section administrative IV, *Plans* (1931), [views 22 and 28](https://cnum.cnam.fr/pgi/redir.php?ident=GDFOLXAE11&onglet=c). The scans are linked here without assuming redistribution rights.

```sh
.venv/bin/python -B research/bridge-survey/bay-audit.py --plans /path/to/plates
```

The registration uses pylon centres following the [Redfern survey](redfern.md). Both sheets have south at the top. Use (1400,973) and (2028,973) on V, (996,374) and (1618,379) on VII. At native resolution the tops and lower shoulders of the VII shaft squares lie at y339 and 409–411 in the east, y342 and 416 in the west. See the [landing checks](landing-checks.md). Taking both centres at y374 instead would shift the northern passage lines from −54.77 to −54.87 m in the east and −50.05 to −50.34 m in the west. This leaves the priority unchanged.

The code reads each gallery strip in metres along Z at X ±11.25 m. Dark ink across at least 65% of the central 4 m identifies potential partitions. The weaker 25% criterion on VII also includes false positives. Use the centre of the double-sided heavy marks for pier axes along the long rows. The last thin partition sits almost a metre off the axis. The WN outer wall is a broken fine line near (1461,288) in Plan VII, read visually. The report is retrospective and ink spans several pixels at ~77 mm/px. Allow at least 0.3–0.7 m and more over distant or cross-sheet ties.

As a sensitivity check, identifying 25 Plan V guard squares with ordinary lamp stations gives pitches 3.621 east and 3.656 west per station vs 3.628 and 3.624 surveyed. An affine Z correction using the fitted lamp lines gives .327 − .01064 X + .99591 Z with .16 m RMS. The eastern centre then moves from −2.185 to −1.97 m. This check uses fitted station lines, including extrapolations. It cannot validate individual shops or surface alignments.

The Python script holds the M95 stations and the comparison geometry fixed. It compares the two April axis sets at common heights, then tests the June eye translations at both the M95 heights and the April estimates. The Node script reads the current model and west shop assemblies, so later changes may alter the output. Neither script measures occlusion, fabric thickness or collision clearance. Run the original photograph studies for the independent axis reconstructions.

```sh
.venv/bin/python research/bridge-survey/herbst/avenue.py
.venv/bin/python research/bridge-survey/north-gallery.py
.venv/bin/python research/bridge-survey/leon.py
```

No claim of absolute shop width should rely on the visitor count, equal central partitions, glyph dimensions guessed from a single near-frontal photo, or the mounting depth of a case. The pre-opening April crowns and the survey-constrained May gallery are the higher-quality structural controls. Modern rail spacings set scale independently of any shop merchandise.
