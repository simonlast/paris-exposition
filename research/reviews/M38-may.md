# A73765X · independent review

[Auguste Léon, 12 May 1925, Musée départemental Albert-Kahn, CC0](https://collections.albert-kahn.hauts-de-seine.fr/document/exposition-des-arts-decoratifs-le-port-des-champs-elysees-avec-la-peniche-delices-de-paul-poiret-le-restaurant-turc-la-corne-d-or-devant-le-grand-palais-et-le-restaurant-la-tamise-vu-depuis-le-quai-d-orsay/617a7a42cf8b8968b337dafb). Positions below are native pixels in the 2560 × 1899 scan. I compared the full frame, north landing, Délices and Palais in each trial.

| Trial | Technical /4 | Aesthetic /4 | Judgment |
| --- | ---: | ---: | --- |
| studies | 1.25 | 1.5 | Useful distant-quay control. Three enormous parasols intrude on the opposite bank and one hides the Palais. Foreground depth fails. |
| may2 | 2 | 1.75 | Water gap restored, five caps and distant vault plausible. First cap too far left. Blank wall and uncovered terrace dominate. |
| may3 | 2.25 | 2 | Best compromise for this study. Keep the north landing as a local comparison. Broadside, gangway and facing restaurants still fail. |

## What the camera establishes

The study at (−134.42, −2.36, 80.78) fits eleven north controls and nine roof tangents. The board projects around (1967,905) against (1964,906). The stair, lamp and two portals read convincingly together, though the masonry is very bright and the grille dark. The curved vault is markedly better, but the roof tangents are fit inputs. The triangular dark spire and large window blocks below it do not reproduce the photographed layered silhouette.

The selected assignment leaves the first of six model parasols off frame. The two fitted apices miss by (−4,−14) and (+5,+28) px. The remaining three miss by (+55,+1), (+82,+8) and (−89,+41), roughly 77 px RMS in x and 24 in y. Width of the second cap also participates in fitting. Across the five the simulated rise is 19 px against 73 px. The cap shapes have credible scallops. The conspicuously regular chairs and bare deck survive the better camera fit.

**The gangway is the decisive independent failure.** The near bottom edge of the netting runs approximately from (1910,1250) at the boat to (2380,1490) at the quay. In quayBoat.ts the red boat's gangway centreline ends in local (x,height,z) are (14.28,2.57,2.34) and (14.28,2.27,3.136). Apply the same berth transform and projection as may-depth.py. They land at (2797,1300) and (2896,1353), both outside the frame. Comparing an edge to a centreline cannot account for that distance. The line of round ports, decorative panels and broadside beneath the terrace are also largely hidden by the high foreground coping. The camera sees a stripe and a row of braces in their place.

The camera is roughly 3.7 m above the modeled southern apron at along −136.2 and inland 11.3, and outside the current walk area. No measured platform supports a direct first-person launch at that height. Keep may3 as an offline depth study.

## Next controls

1. Solve for the deck, coping, ports and gangway jointly, reserving several of those marks for verification. Compare the same-day A73764X broadside, then A45420S and A47104S for persistent structure. Test whether the visible fifth crown is truly on this terrace. Keep movable canopy spacing and uncertain diameter separate from the berth survey.
2. On the opposite waterfront, mask and register the on-piles silhouette and open supports of La Corne d’Or below the vault and the adjoining La Tamise terrace and stair. The continuous tan retaining wall currently fills the openings. Fix these masses with plan or second-view support before refining the palace surface or camera.
# A73765X · independent review of May 3

**Keep as a partial calibration.** Whole image technical 2.0/4, aesthetic 2.1/4. The most useful improvement is restoring near-to-far scale without sacrificing the north landing. In the first trial the nearest umbrella covers the roof and only three crowns appear. May 2 gets five, but the enlarged first canopy clips the Délices crop and the cabin almost disappears. May 3 restores the first dome and hem, nominal deck width and much of the water gap. The quay-facing surface, gangway and opposite restaurants still contradict the photograph. A fixed-view study is warranted. A registered walk is premature.

## Fit versus checks

All points in the full 2560 × 1899 Léon plate, upper left origin. Dates refer to study iterations. The photograph is 12 May 1925. Residuals are model minus photograph in native pixels.

- **North landing, 3.2 technical / 2.9 aesthetic.** Eleven fitted controls give RMS 2.91 horizontal, 6.23 vertical. The independently sighted board at (1964,906) gives 0.11 m separation from its 751 ray. The model shaft at panel height projects near (1967,905). Keep the indistinct bollard flare (2017,952) as a lower-confidence check and preserve board–post–opening order. The stair rhythm, second dark gate panel and coping step at the water show more error than the masonry axes. The bright cutout foliage, exposed window blocks and near-white terminal are particularly conspicuous. Do not infer carvings from the small May silhouette.
- **Palais, 2.4 / 2.1.** Nine fitted support tangents give 10.19 px normal RMS, peak 14. This checks the survey envelope once, not the rendered ribs or lantern. The roof light sits credibly, but the rear lantern near (280,254) is a low plain spike. Record the foreground Corne d’Or finials near (380,280) and (727,313), four pointed window apices near (436,712), (517,715), (593,718), (671,721), and the open trestle deck from (242,815) to (800,826). The heavy solid frontage in their place is the main skyline defect. These are separate foreground occluders. Do not stretch the glazed nave to fill them.
- **Délices, 1.8 / 2.3.** Offset 1 assigns observed crowns 1–5 to model 2–6. It wins against offset 0, robust cost 10.67 versus 14.63. Positions 1 and 4 and widths 1 and 2 influence the fit. Withheld crown positions 2, 3, 5 miss by (+55,+1), (+82,+8), (−89,+41) px. Point RMS falls from 151 to 80 px between assignments. Cap 3 width ~229 observed, ~227 predicted. The rightmost width is clipped and the two through five vertical residuals drift downward. The 1.58 m diameter is assumed. The fitted ratio cannot establish that all umbrellas remained fixed. The present 95/45 px unit ceilings detect regressions only.

## Decisive foreground holdouts

Use the frozen lens from `tools/studies.mjs` and the actual Délices berth and rotation in `quayBoat.ts`. Check first-visible hits as well as projected coordinates. The narrow Délices crop ends at x 1380, excluding most of this evidence. Add a native comparison at (1300,900), size 1210 × 780.

- Round port centres approximately (1359,1544), (1599,1513), (1819,1491), (2029,1464), (2208,1438). First and last partly obscured. Intersect their rays with boat-local z 2.49 m. The implied (x,y) pairs are (1.27,2.00), (2.91,2.02), (4.54,2.01), (6.25,2.02), (7.83,2.06) metres. The three built ports project near (2551,1474), (2686,1457), (2813,1440). There is no one-to-one agreement. The local projected pitch and level within the photograph are much more reliable than absolute depth.
- Near gangway edge touches the vessel around (1908,1250), the shore around (2380,1510), each ±15 px. The endpoints at current x 13.71 project to (2750,1305) and (2848,1358), entirely off frame. At the existing deck edge z 2.34 the first ray demands y 3.40 m, versus deck 2.57. Raising it alone would leave only 1.58 m to the umbrellas’ apices. The mooring fittings, missing inclined mesh, wave bands, stepped windows and flower panels should be constrained together before adding ornament. Hold A73764X checks fixed and test berth, deck freeboard, arch coverage, port count and coping together.
- The inferred eye sits at shore-local (−136.22,11.28), approximately 3.70 m above the modelled graded apron. At (−134.422,80.780) the current walk is blocked and flight minimum +1.7 m exceeds eye −2.36 m. The fit also relaxes the bank and height priors from the quay-only calculation. No independent camera height measurement supports this elevation. Keep the historical plate available as evidence without enabling a walk from this pose.
