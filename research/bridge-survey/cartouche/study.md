# Checking the downstream galley

The [stereo study](relief.md) and [camera fit](README.md) supply the coordinates for a partial reconstruction of the western bridge key. The crown, galley, volutes and flower occupy the centre. The flanking figures, urns, upper reeds and concealed fixings remain unresolved. Do not mirror this relief onto the eastern key, whose arms differ.

## Reproduce from the project root

```sh
node tools/keyAccess.mjs --check
node --test tests/bridgeKey.test.mjs
node tools/keyViews.mjs --check
node tools/keyViews.mjs --plates
KEY_IMAGES=/path/to/local/originals node tools/keyViews.mjs --near
```

The first three commands use the repository data on CPU. Rebuild with `node tools/keyAccess.mjs` after geometry or bake changes. The fourth uses Chrome to capture the two historical cameras. The last also compares modern views against local **c10.jpg** and **b2.jpg**, verifying the [original file hashes](sources.csv). These are [Chabe01's frontal view](https://commons.wikimedia.org/wiki/File:Nymphes_Seine_Pont_Alexandre_III_Paris_1.jpg) and [artonthefly's northern oblique](https://commons.wikimedia.org/wiki/File:Sculptures_on_Pont_Alexandre-III_2,_Paris_2012.jpg). Modern originals and generated pairs stay local. Retain attribution and licence information if sharing crops.

Outputs go to `.test/key` or `KEY_OUT`. The PNG records the render. Each paired JPEG shows the reference at left and rendered view at right. On marked copies, cyan denotes a modern image observation, pale yellow the projection of a fitted point and red the projection of the corresponding mesh sample. JSON pixel positions start at the upper left of each crop. The 1925 circles are **predictions**. Neither plate contributed point observations to the fit.

The optional `--near` writes additional modern renders with the same projection and a 4 m near plane in the test server only. At c10's 213 m range, a 24-bit depth step spans about 22.6 mm with a 0.12 m near limit and 0.68 mm at 4 m. In the original V5 comparison the longer near limit eliminated broken edges at the bronze and gold junction and horizontal speckling beneath the flower. The diagonal cuts on both lower scrolls persisted.

## What the checks mean

The field, sail and rosette outlines use [frontal traces](contours.csv) on assumed depth planes. The [c10 and b2 pairs](measures.csv) constrain relief depth at selected points. The crown courses, fine horizontal lines, sail rigging and throat above the flower are visible in b2. Exact section widths, small ridge counts, patina and gilding response are estimates. Modern restorations may differ from 1925.

The mesh test requires closed edges, positive volume, no intersecting non-adjacent faces within each component, and a connected graph of touching parts. It also checks the seven separate blades and four sections where the mounting seats on existing iron. These cross sections cannot establish the design of the original fastenings.

For every landmark a ray starts at X −24 m and advances east at the fitted Y and Z until it intersects the first surface of the relief. Reprojecting that surface tests depth with the other axes fixed. It cannot establish independent lateral accuracy. A neighbouring member may intercept a ray. At the lower left sail corner the gunwale projects about 41 mm ahead of the estimated point.

| Source | Observations | V5 RMS in native pixels | Regression limit |
| --- | ---: | ---: | ---: |
| c10 | 23 | 9.65 | 10 |
| b2 | 23 | 5.51 | 6 |
| c17 | 16 | 78.59 | 79 |
| b3 | 1 | 32.55 | 33 |

The limits round up the V5 result and guard against regressions. They do not bound historical error. V5 improved b2 from 10.44 px after correcting the high stern, sail corner and south crest eye. C17 and b3 were excluded from the two-view triangulation of the [paired marks](pairs.csv), though their images were examined and some [earlier anchors](points.csv) use additional views. The c17 residual is large. The only b3 check is the flower.

## Main sail and blades

The first depth controls barely responded when rebuilding the main sail. The check held both height and station constant, sometimes finding the same depth even after the outline moved considerably. Run `node --test tests/keySail.test.mjs` to isolate the physical loft from the raised seam, rigging and backing, then project it through the fitted cameras. Front measurements use the nearest boundary to the ten traced marks on c10. Oblique measurements sample the left silhouette above the occluded foot at seven heights on b2. The two views can show different edges of the same roll.

| Trial | Front RMS, native px | Oblique RMS, native px |
| --- | ---: | ---: |
| V6 extended foot | 12.81 | 37.92 |
| V8 folded reverse | 1.28 | 14.59 |
| V9 revised section | 1.41 | 4.95 |

At the foot the bright lip turns over a darker underside. Extending the entire bright face down toward the hull obscured the triangular opening under the sail. Narrowing it alone left too much bare gold on the oblique. The folded reverse allows the bright edge to turn in front of the horizontal lines. The upper part projects forward again on V9. Limits of 3 and 8 px RMS and 5 and 12 px maximum catch the earlier misses. None of those thresholds imply comparable accuracy on a new camera.

The seven independent blades run from thicker sockets to flattened, flaring ends. See the [V8 review](../../reviews/M29-key.md) for the width control. The shaft sections and chasing remain estimates. The 12,484 triangles of the V9 centre use one indexed mesh with one byte of sky access per vertex. The bake traces 128 candidate directions to 0.68 m against the nearby pieces and bridge iron. Local variation of roughness, colour and normal responds to the light and camera. No modern colour is projected onto the geometry.

## Upper shell

The [crest comparison](crest.md) checks a compact group against the two period plates. The additional folded leaves, double lips and narrower shell of V12 take the mesh to 15,974 triangles and 8,315 vertices. The b2 control now uses a 1360 × 1900 crop at (1756,704) to include the full top. The measured front and oblique sail RMS and the four fitted camera results remain as above. Compare the original and model in that view before relying on the fit. The flutes remain too straight, the lower turns too broad and the fine horizontal ribbing indistinct.
