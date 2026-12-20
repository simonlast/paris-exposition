# Terminal scroll and shadow on the southwest landing

The little loop at the left foot of the passage in Rol 751, 21 April 1925, is consistent in part with a shadow from the bright terminal. The scan does not establish a rope or a second fitting. The May broadside and the later quay view do not give a second clear sightline.

## Geometry

The source is `public/photos/full/751.jpg` at 8470 × 6167. For each dark mark require an actual first hit on the west face at X −23.897 ± .003 m, then a clear line to the sun excluding only the railing. Record the physical caster separately. The upright and head marks at (6739,4770) and (6737,4662) fall beyond the finite wall, at Z 58.155 and 58.168 on the extended plane. The fence hides (6762,4608) in M31.

Find closest points A on the eye ray u through the bright feature and B on the sun ray v from the dark mark. The signed separation is (A−B) along normalized u × v, in millimetres.

| Bright → dark, native pixels | 14.90 UTC | 15.15 UTC | 15.40 UTC |
|---|---:|---:|---:|
| 6735,4625 → 6766,4660 | −30 | −9 | +11 |
| 6718,4645 → 6757,4687 | −41 | −15 | +10 |
| 6735,4625 → 6750,4703 | +99 | +133 | +163 |

The last row is a competing reading of the first tip. Keep the independently registered 15.15 sun. The two close pairs suggest about .49 m along, .52 m riverward and .15 m down from intersections with the original rail plane. These offsets covary with viewing direction. Their exact values and correspondence remain uncertain.

R1 turns the long run 5.26° at the coping joint and gives its four 1.37 m bays a 2.1% fall. All eight socket rims and five stay feet seat on solid surfaces, with 89 mm minimum metal clearance to the wall. The thin vertical mark near x6740 remains unresolved.

## Recheck

Set `p` to the absolute directory containing these scripts in the initialized R1 checkout. From each project root, using `tag=m31` or `tag=r1`, build that revision and capture its own mask.

```sh
node "$p/triangulate.mjs"
node "$p/mask.mjs" > "/tmp/$tag.json"
COMPARE_DIR="/tmp/$tag" node tools/compare.mjs --west
```

From R1 with NumPy and Pillow, also repeat with `--region loop`.

```sh
python "$p/measure.py" --rays /tmp/m31.json --common /tmp/r1.json /tmp/m31/751-stone.png
python "$p/measure.py" --rays /tmp/r1.json --common /tmp/m31.json /tmp/r1/751-stone.png
node --test tests/landingRail.test.mjs
node tools/geometry.mjs
```

The two-pixel grid retains 2,931 common exposed wall samples at x6720–6852 y4600–4760, masking mortar and silhouettes. Compare grayscale deficit relative to each row’s x6872–6949 median. Mean absolute error against Rol falls from .139 to .082, or .263 to .134 on 257 loop samples. Correlation of Rol deficit with ray-predicted fence shade blurred at σ 2.32 native pixels rises from −.112 to +.643. Sharper shadows alone raised error to .159 on M31 geometry. These are fitted local image checks, not independent validation of depth.
