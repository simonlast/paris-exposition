# Extra western terminal support

The station at 14½ pitches is the last regular upright. After it, a narrower bay leads to a separate upright carrying another small scroll capital and a plain, ungilded shoe. In the broadside [Chabe01 view](https://commons.wikimedia.org/wiki/File:Pont_Alexandre_III_Paris_8.jpg), average the native luminance over rows 2370…2569. In 110 px windows centred on columns 4275 and 4509, the contiguous bright runs above half the local range span 4249…4300 and 4482…4535. The widths agree within 2 px. Their spacing, 234 px, is only 65.5% of the 357 px normal pitch. In the same frame the shoe band sits near row 2685, the dark step near 2715 and the adjacent lower ornament near 2733. At X ≈ −20.7 m those rows give Y ≈ −5.31, −5.61, −5.79 m.

Léon A73764X confirms the exceptional interval in 1925. Inspect native rows 1028…1052, before the boat masks the bases. The bright shaft near x1640 is followed by another near x1696. The spacing on Rol 751 at the opposite end can be read from the paired highlights x2068 and 2098 at y3235. The southwest post itself is hidden behind the projecting quay in Rol. Both shafts on the north are displaced by about 20 px together in that projection. The spacing is the useful constraint there.

Measure the indexed surfaces with `node research/bridge-survey/return/endPosts.mjs` from the project root. The script isolates the shaft intervals before external occlusion. It does not score final visibility, surface finish or ornamental fidelity.

| Source, native row | Photo pitch | Projected pitch | Photo width | Projected width |
| --- | ---: | ---: | ---: | ---: |
| w29, 2470 | 234 | 234.07 | 54 | 53.95 |
| A73764X, 1040 | ~56.5 | 56.04 | ~12 | 12.52 |
| 751 NW, 3235 | ~−30 | −28.06 | ~32 | 34.51 |

Use the same plumb shaft section at |b| = 54.97 m, 2.3785 m after the last normal upright. No extra yaw is required. This is an estimate from the two western projections. It does not locate a buried structural hinge. The stone below the post is separate from the inclined iron bearing. Its southwest section comes from the existing survey interpolation. Its top rises from −5.87 m at b54.50 to −5.61 m at b54.92. Keep the outer bearing edge at |u| = 20.35 m in the bridge frame. This gives the widest shoe lip near |u| = 20.33 m about 2 cm of lateral margin.

The other three pads repeat this section by symmetry. Their rear enters each distinct abutment rather than ending in air. The narrowest overlap is about 86 mm on the southwest side. The leading edge at |b| = 53.79 overlaps the inclined support's extent in plan by 38 mm. The buried surfaces and the east pair are inferred. Run `node --test tests/terminalSeat.test.mjs` to check all four stone sections, overlap, sole and head contact. A marker beneath the remaining gold return is visible in the modern photograph. Its date and precise form are unresolved.
## Terminal relief controls

The western terminal has two distinct drops. Léon A73764X looks across the near, straight one. Rol 751 looks almost squarely at the short turn on the **opposite** bank. W29 sees both on the southwest. The dark wall and heavy foreshortening hide the top of the returning drop in W29. Keep its lower edge as a weak check. These views constrain the silhouette and not the individual leaf pattern.

Measure native pixels before scaling, with X right and Y down. Take the median of the greyscale columns centred on X, smooth vertically with a Gaussian truncated at three standard deviations, then read the steepest positive and negative gradients on the two sides of the split. Reject columns obscured by metal or the wall. The cut ranges below include the first row and exclude the last.

| Source | Columns per median | Vertical σ | Rows | Split | Columns in check |
| --- | ---: | ---: | --- | ---: | --- |
| A73764X | 3 | 1 | 995–1023 | 1008 | 1657, 1663, 1669, 1675, 1681 |
| 751 | 5 | 2 | 3060–3140 | 3100 | 1990, 1995, 2000, 2005, 2010, 2015, 2025, 2030 |
| W29 | 9 | 2 | 2240–2350 | 2298 | 4360, 4380, 4390, 4400, 4420, 4440, 4450, then lower edge only at 4560, 4580 and 4600 |

In `tests/abutmentIron.test.mjs`, intersect the projected edges of the indexed casting with these columns below the scalloped band. Use the existing registered lenses, including drift, skew and roll. Keep the first-hit hole and body tests at 1665 and 2020 separately since the drawn outline can be masked. The depth of the upper curve in projection is its largest Y minus the mean Y at the two outer columns.

| Source | Photo curve depth | Eye depth | Reflection depth | Eye RMS | Reflection RMS |
| --- | ---: | ---: | ---: | ---: | ---: |
| A73764X | 4.5 | 3.19 | 3.37 | 2.13 | 1.64 |
| 751 | 5.5 | 9.62 | 7.71 | 8.82 | 7.36 |
| W29 | 19 | 12.87 | 12.70 | 9.88 | 9.08 |

All entries are native pixels. The compact proxy can miss a carved leaf yet score better on the smoothed envelope. RMS gates of 3, 11 and 13 px and minimum curve depths of 2, 4 and 7 px constrain regressions. Do not mistake these for survey accuracy. In W29 the upper silhouette lies around 10–15 px high near centre and the lower edge is much closer. Rol's upper edge also lies high, but a shared 20 px horizontal residual of the adjacent shafts limits interpretation. Avoid translating the entire object from these discrepancies.

In `tests/bridgeIron.test.mjs` a second check aims from the extreme upper corners of the eye volume where the web is culled. At b = ±53.86, ±54.97 and ±55.78, combine the maximum permitted transverse reach with the maximum height above the local datum. The 24 sightlines to these deliberately conservative targets encounter the actual solid rail base at relative heights 0.049–0.368 m. Raising the same-bank 54.97 m targets by 0.67 m clears the legs at all four corners. These are direct samples alongside the analytic bound on all web vertices, not a substitute for it.
