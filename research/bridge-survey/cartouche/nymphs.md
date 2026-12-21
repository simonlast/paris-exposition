# The two seated figures on the downstream key

The [April view from the quay](../../../public/photos/full/751.jpg) resolves two very different poses. The left arm points nearly horizontally, the other holds a staff aimed higher. One bent knee tucks beneath the other leg, while the opposing shin crosses in front of the iron. The [May view](../../../public/photos/full/A73764X.jpg) x296–514 y886–997 confirms dark horizontal extensions almost to both lamps. The existing galley lacks those projecting forms. The high whole-plate 751 edge F1 of 0.803 at 256 px in M75 does not register this omission well. The figures together are only about 12 px wide there.

## Evidence and uncertainty

Facing east, the north sitter is at left. The [modern poses](README.md) and [stereo measurements](relief.md) constrain the original sculpture. The [2012 oblique by artonthefly](https://commons.wikimedia.org/wiki/File:Sculptures_on_Pont_Alexandre-III_2,_Paris_2012.jpg) identifies the subject as Récipon's hammered copper. It shows the gap under the north knee, the mouth under the outer shin, the opening in the pitcher and the exposed wrist. [Chabe01's frontal photograph](https://commons.wikimedia.org/wiki/File:Nymphes_Seine_Pont_Alexandre_III_Paris_1.jpg) provides the span, heights and separation of each figure, the opposed coronets and the small bird above the extended south leg. [Rafesmar's southern oblique](https://commons.wikimedia.org/wiki/File:Nymphs_de_la_Seine.jpg) distinguishes the downcast head, staff base and outstretched wing. See [the credits and file hashes](sources.csv). A search for public scans of the downstream group did not turn up a verified, usable mesh. The geometry was sculpted separately using measured landmarks. No modern imagery is included in the casting.

Use X east, Y up, Z south. The north hanging toes sit about 0.5 m east of X −21, while the south ones extend about 0.67 m west. This is one reason a symmetric ornament would give a very different silhouette in 751. The uncertain northern urn in the earlier two-view fit was rejected. The neck position close to X −20.95 Y 1.27 Z 0.50 follows the rim in c10 and b2. The falling folds partly cover it. The forward lip, recessed throat, leaves, drapery, digits and faces are interpretations. The small number of pixels on the historical plates cannot resolve them. The distance to the iron and connection between the fitted returns are model checks only. The original concealed fixings are unknown.

## Reproduction

With the dependencies for the other three-dimensional studies, including NumPy, SciPy, scikit-image and three, use an empty folder. The last two steps use the generated files in the working directory.

```sh
repo="$PWD"
study="$repo/research/bridge-survey/cartouche"
work=$(mktemp -d)
cd "$work"
"$repo/.venv/bin/python" "$study/nymphs.py"
node "$study/nymphs.mjs"
node "$study/checkNymphs.mjs"
```

The two bodies and faces use separate implicit fields at 14 and 5.4 mm. The other forms use directed sections and swept ridges. After simplification, the mirror shares the eye's vertices and retains the profiles and palms, with fewer loose edges of the ornaments. The coordinates inside NYM1 are normalized over 5.25 m relative to (−21,0,2.2). Gilded vertices come first. The N16 study has 18,508 vertices with the first 1,351 gilt, 36,000 triangles in the eye and 7,796 in reflections. The file takes 429,364 bytes, 447,872 with sky visibility. The ungarnished file hashes to `e843b9d4b34ccdc47e057683ab691b9aa342b7b55a6c1fcb56f670ec424ec5f8` (SHA-256).

After quantization the check requires closed, consistently wound, positive-volume pieces, no non-adjacent self intersections within a piece, no reversed mean normals and two physically connected assemblies. Each intersects the existing key and the iron. Ridges can overlap their substrates. Each hand holding a staff and each lower support also intersects its own shaft in both meshes.

## Profile checks

Read each modern frame at width 1,600 with its aspect ratio preserved. The script samples the continuous silhouette at or closest to the observed arm midpoint on fixed vertical lines at half-pixel steps across the exposed outer arms. Exclude the inner forearms touching the returns, where the entire background shoulder projects as one silhouette. The palm in b2 at x1380 projects in a separate eight-pixel run above the wrist. A thin gap below that run reveals an overstated bulge on the heel of the hand, although the palm and forearm are physically connected. Counting the first run there instead yields width error 7.67 px over the six sections. Keeping the entire set of sections and distinguishing the arm from the palm gives the values below. These are construction checks, since the modern frames informed the sculpt.

| View | Lines | Mean absolute width error in N3 | N16 | Mean absolute centre error in N3 | N16 |
| --- | ---: | ---: | ---: | ---: | ---: |
| c10 | 9 | 13.56 | 2.50 | 10.31 | 4.06 |
| b2 | 6 | 14.92 | 3.17 | 9.71 | 10.75 |
| c17 | 2 | 24.25 | 10.25 | 3.13 | 10.63 |

Thinning and bending the arms improved width. Vertical placement worsened in the two obliques. In particular the north forearm remains high on b2. C17 has only two usable sections and exhibits substantial systematic error on earlier checks.

On 751 at native size, three visible knee edges at Y 2892, 2950, 2901 read X approximately 2846, 2860, 3148. The eye gives 2850, 2878, 3160. At X 2816 and 3119 the staff ends read Y about 2750, 2692, and project to 2768, 2707. The southern tip merges with background detail. These are broad pose checks, with up to 25 px tolerance for this camera and the blurred oblique. The common downward error needs investigation with adjacent iron before shifting either figure.

The most obvious earlier failures at close range were evenly rounded returns under the knees, simplified toes, and an abrupt thumb contour at the uphill staff. The condition, hue and polish of the copper in 1925 cannot be inferred from a single monochrome plate. Judge both shadow and reflected light in the full scene.


## Second sculpt pass

The south clasp in c17 shows the thumb opposed to four bent fingers on the near side of the shaft. The earlier palm faced away. The new hand wraps the staff from behind, and the inward wrist uses individual fingers touching the raised urn lip. The other inner hand overlaps a leaf in b2 but the c17 view places the hand well forward. It remains unsupported beyond the wrist. The gathered lap and flared, uneven openings under the knees follow b2 and the oblique view in c17. The hidden sides and fold returns are estimates. The compressed ankle, roll-like silhouette below the raised north thigh, small toes and rather regular streams remain less convincing at close range than in the photographs. Both staff bases and both palms retain direct contact with their staff in the simplified mesh.
