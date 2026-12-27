# M56 · Pomone forecourt and river canopy

F01 is open. The walking views improve, especially where the pots used to show exposed soil and floating leaves. A refresh of all ten comparison pairs gives edge recall changes from −0.023 to +0.243 percentage points. The largest gains were Primavera +0.243, Pomone front +0.133 and Britain front +0.109. They say little about the authenticity of a flower, material or shadow.

## Four checks on the planting

1. **Registration.** Compare the new forecourt crop of [A47152S](../../public/photos/full/A47152S.jpg) to the almost coincident [A47153S](../photographs/full/A47153S.jpg). The two front lip centres fell roughly 45 and 28 pixels too low. The revised rear rim projects to y1575 against about 1570, the near one to y1619 against about 1619. Band spacing, depth and rear surfaces are inferred. The two lips are independently estimated, since the feet are obscured. The [atlas](../atlas/pomone.md#planting-and-seats-in-the-forecourt) distinguishes the dark stone base from the planting in front of it.
2. **Shape and light.** When the large leaves shared a tilt tied to the angle around the trunk, a whole sector could disappear at once in profile. Turning the shoots independently recovered much of the volume. The new arrangement has 72 low sprays per vessel and five groups of small blossoms above them, no bright ring of uniformly spaced heads. The lifted rims and soil have moved together. Hidden portions are estimated.
3. **Physical assembly.** An independent inspection caught dark strokes apparently hanging over the near rim. Some plants had their centres inside the vessel while the stems lay outside it. The matching texture point now meets soil in all 144 cases. Another 21 shoots meet the cut flower stalks. The assembled garden has 616 rooted stem segments and 495 supported flowers. Deliberately detaching one flower by 1 mm, one stem by 3 mm or the soil by 50 mm failed the assembly check. See [engine notes](../../docs/history/ENGINE.md#grounding-small-plants). This does not check every leaf on the June banks.
4. **Perceptual check.** The planted return now breaks up the dark plinth. The upper parts of the two chairs remain too edge-on and the lower foreground lacks wire seating and flowers. The four-point corollas look angular in the close walk. The pot faces read too pale, with stronger mottling than the engraved diagonals. A reviewer rated the change from 2.25 technical and 2.15 aesthetic to 3.35 and 2.95, out of four. Another gave 3.3 and 3.0. Both leave the region open. These are component reviews, separate from the required whole-scene rounds.

## Colour placement

[forecourt.py](../foliage/forecourt.py) measures the centroids of exposed warm patches in five native image windows. The archive has lower red contrast. At red minus green thresholds of 11 and 30 levels the first anchored revision had 10.26 px RMS error. Moving stems and adjusting the near flower groups reduced this to 5.14. At thresholds 9 and 25 the result is 4.84. At 13 and 35 only four groups resolve. Missing groups do not get a score. The secondary far cluster is uncertain and a threshold also picked up a false response in one window before the flowers were modeled. Never equate the resulting pixels with an identification of a plant. These are fit diagnostics on the reference used for placement.

## Across the district

* **Clipped crowns.** Distributing the four forks around each arm instead of stacking pairs breaks the dark channels in the older cut. The strongest visual candidate penetrated the side of the British pavilion. A deeper inset for the rigid forks keeps the 15 mm clearance with all planting locations fixed. A 0.145 inset in normalized coordinates still failed. The selected 0.15 passes. Pomone's paired visible width and height measure 418 × 339 against 420 × 340. In the Britain return the right head still looks dark and ends too far right.
* **Primavera.** Use [dome.py](../foliage/dome.py) on the dome crop. RMS of the 19 upper strips at threshold .64 went from 51.10 to 23.72 px. Coverage of the first fan went from 0.60% to 42.65% against 82.93%. The shoulder reached 64.33% against 69.51%. A competing orientation gave 18.60 px RMS but lost half the shoulder. The selected orientation overfills the central perimeter, 38.05% sky vs 49.69% in the plate. From below, two bends in the same spray added to form a 52° crease. Bounding their sum at 10% of spray scale softened that triangle. A tapered edge still shows from under the eave. The approach and under-tree critique gave 3.1 and 2.85.
* **Seine.** A large isolated notch and too little sky both hurt the match. Measure overlapping coverage and the local crown outline together. The right opening went from 25.37% to 36.60% vs 36.94%. [Thresholds and tradeoffs](../foliage/upstream.md#m56--paired-right-crowns).
* **Motion.** All 24 wind and motion reversals returned exactly. The two mirror frames matched. Peak change over a 10 cm retreat was 0.608 points overall and 1.804 points in any quarter. The six detached-tip checks passed, and the M55 broken trial still failed. The lights, visibility, glass motion, floor, river and depth checks passed.

## Geometry and timing

Stems went from four to three sides, preserving mean projected width via perimeter. This saved 1,144 triangles on the original 572 stalks. In the 1280 × 950 flowering strip and urn controls, respectively 0.106% and 0.074% of pixels changed by more than ten levels in any channel. The finished garden contains 51,680 triangles against the previous 51,884 and the existing 52,000 ceiling. The shell adds one instanced batch for both tubs. The garden plant materials still use three batches. Whole assembly geometry increased by 32,432 bytes to 59,969,109 bytes.

M5 Chrome on Metal, 1925 × 1246. Full routes include the approach. No shader or link activity. Reproduce with `node tests/motion.mjs --m5`, `node tests/motion.mjs --m5 canopy` and `node tests/performance.mjs` in sequence.

| Route | Completed fps | Late callbacks | GPU p95 ms |
| --- | ---: | ---: | ---: |
| Pomone canopy | 59.82 | 0 | 12.03 |
| Primavera | 59.88 | 0 | 12.43 |
| DELZA backwards | 59.82 | 0 | 14.12 |
| Diagonal | 58.97 | 2 | 15.49 |
| Avenue | 58.66 | 5 | 14.81 |
| Crossing | 59.30 | 2 | 15.30 |
| River | 59.38 | 2 | 14.38 |
| Garden | 59.82 | 0 | 13.64 |

**Two failed gates.** The avenue had five callbacks over 25 ms, all in the opening 700 ms. In that window, median GPU submission cost was 11.67 ms vs 8.67 in the next one, with 2.86 and 2.83 million triangles. Prior runs have also missed later. The separate GPU component trace measured 7.09 ms scene, 5.41 ms contact and 15.04 ms pass sum at the median. Contact missed 5 ms. Keep the budgets and investigate with [aligned timing traces](../../docs/history/ENGINE.md#comparing-motion-traces). The river flight diagnostic held at 16.41 ms median total.
