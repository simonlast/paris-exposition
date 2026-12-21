# Western cartouche · lower shield

The [modern views](README.md) c10 and b2 show a dark, high bronze lip curling forward under the seven separate gilt blades. At the prow a fine loop stands clear of the hull and a second strand crosses above it. The gilding, arc of the hull and oar tips are much clearer in these views than in Rol 751 or A73764X. Neither archival view resolves individual loops or waves. Their exact appearance in 1925 remains uncertain.

## Two-view controls

The table uses native pixels relative to c10 (2200, 1060) and b2 (2050, 1500). Fit one 3D point per row by minimizing the four equally weighted pixel residuals with [poses.csv](poses.csv) fixed. World X is east, Y up and Z south. Casting coordinates below are Z, Y and westward depth beyond X = −20 m. The millimetre digits are for reproducibility. Photographic precision is several centimetres, with additional uncertainty at occluding edges.

| Mark | c10 | b2 | Fitted Z, Y, depth in m |
| --- | --- | --- | --- |
| Loop root | 135,215 | 347,208 | 1.580, 1.377, .912 |
| Low turn | 166,291 | 399,321 | 1.677, 1.140, .938 |
| Gunwale end | 192,246 | 417,252 | 1.752, 1.288, .924 |
| Central drop | 378,400 | 582,509 | 2.291, .802, .749 |
| Stern cleft | 535,287 | 793,350 | 2.785, 1.144, .903 |
| Outer fold | 490,377 | 747,485 | 2.648, .856, .876 |

An asymmetric loft carries four short rolled crests. Three folds are clear in b2, the fourth and the depths inside the recesses are estimates. The oars have narrower roots and the two side scrolls have broader inner rolls. No texture, extra material or camera-dependent surface is involved. Planar caps on the six-sided reeds, fewer root sections and a coarser reverse on the sails recover the triangle cost. The indexed casting changes from 15,994 to 16,000 triangles and from 8,315 to 8,320 vertices.

## Physical checks

Run `node --test tests/bridgeKey.test.mjs tests/key*.test.mjs`, `node tools/keyViews.mjs --check` and `node tools/keyAccess.mjs --check`. After changing the casting, regenerate both the gilded figures' visibility and the casting's own visibility.

* First-hit rays through 23 positions under the blades reach bronze more than .80 m out in 23 cases, previously 13. Three further rays that missed the casting under the stern now reach raised bronze. The plain apron 7 cm behind the edge remains visible. These are regression thresholds selected from the fit, not independent photogrammetry.
* Gilt more than .90 m out crosses the c10 column at 274–278 and 293–297 px, b2 at 279–287 and 312–318 px. Previously neither column crossed raised wire at this depth. The low turns end 6 px below and 3 px above their respective observed marks.
* Clearances at the seven surveyed oar tips and six intervening valleys remain at least 93 and 107 mm. The 23 existing relief landmarks retain 9.60 and 5.80 px RMS reprojection error in c10 and b2. The more oblique c17 has 78.92 px RMS on 16 points and is useful as a shape check only.

At close range the rolled lobes still look more regular than the photograph, and the oars lack the small raised diagonal ridges near their roots. A small pale gap remains between the aft hull and the rising bronze lip. Differences in exposure and cleaning history limit comparisons of surface colour and gloss.
