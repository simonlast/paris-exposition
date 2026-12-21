# Southeast gilded group · La Renommée au combat

Pierre Granet's group rises from the upstream left-bank pylon. See the [photo key and attributions](README.md). Use the sword, second hand on the reins, outstretched and tucked hooves, and high west wing to distinguish this group. The two fans and body are independently constructed. The artist's anatomy, drapery and overlap remain visible at street height, where most of the plinth disappears.

## Frame and observations

The origin is the centre of the top plate at bridge coordinates (24.180, 18.990, 65.581) metres. The local coordinates below use +X east, +Y up and +Z south in the [bridge grid](../axes/). For e = E − 649639.580 and n = N − 6862845.079 metres in Lambert 93, bridge X = e cos θ − n sin θ, Y = H − 35.02 and Z = −e sin θ − n cos θ, with θ = 4.62°. Subtract the plate centre. [SE survey](se-high.csv) records 259 overhead returns at bridge Y > 19.00 m, 195 above 19.83 m. The high wing reaches 5.23 m above the plate in the survey. Thin edges such as the blade need photographic constraints.

[combatFit.py](combatFit.py) uses 15 features across seven [Commons originals](eastern-photos.csv) and two historical views. Pixel marks on the originals use the EXIF-corrected frame scaled to 800 px on its long side. se7 supplies the southwest profile, se0 is a longer-lens detail from essentially the same station. se1 looks under the opposite wing. se4, se8 and se9 show the raised limbs. se10 is particularly informative for the fork in the tail, exposed support and sky beside the sword. se2 ties the figure to the distant tower. Hand marks are sparse and ambiguous features are left out.

Camera parameters are azimuth from +Z towards +X, elevation above the observer, roll, pixels per metre at local (0, 2.1, 0), that point's image coordinates and focal length in pixels. The robust fit allows a 1% scale for departures from EXIF focal estimates, 2° roll and 2.2 m on approximate camera height. The survey constrains initial positions and priors, most strongly on the high feather and overhanging hoof. Archive cameras are frozen at the [Rol 750 study pose](../rol750.md) and A73764X viewer pose. The adjustment is a guide to the sculpt. Millimetres in the source describe construction precision, with substantially wider observational uncertainty.

| Feature | X | Y | Z |
| --- | ---: | ---: | ---: |
| West primary | −2.19 | 5.23 | −1.36 |
| East primary | 1.50 | 4.16 | −2.90 |
| Sword point | −1.65 | 5.32 | 0.22 |
| Raised fist | −2.04 | 4.02 | 1.14 |
| Rein hand | 0.06 | 4.04 | 0.48 |
| Muzzle | 0.73 | 4.76 | −0.48 |
| Long hoof | 0.19 | 2.09 | 2.09 |
| Bent hoof | 0.72 | 1.44 | 0.49 |

Modern fit RMS per observed coordinate is 1.60–2.62 px. At native size, Rol 750 and A73764X give 3.55 and 2.89 px respectively. Dropping both archive terms with `--modern` gives 5.26 and 3.25 px on those omitted marks. This is sensitivity to the adjustment. Both photographs informed feature choices, so neither serves as blind validation.

## Construction and checks

[combat.py](combat.py) uses the shared [form tools](../northwest/form.py) to blend anatomy and loft the two sets of feathers, separate limbs, split tail, draped figure, weapons and trophy supports. From the repository root, with the project's Python environment active, use a private output directory.

```sh
east="$PWD/research/bridge-survey/east"
out="$(mktemp -d)"
(
  cd "$out"
  python "$east/combat.py"
  node "$east/east.mjs" se 40000 7400
  python "$east/combatFit.py" --pack se.bin
  python "$east/combatFit.py" --modern
)
```

Optional `--photos PATH --out DIR` on the fit command draws cyan returns and red control points on local originals named se1.jpg, se2.jpg, se4.jpg, se7.jpg, se8.jpg, se9.jpg and se10.jpg. Neither these files nor the fit are runtime inputs. The sculpt is authored in metres, with packed extent ±5.5 m. Run the repository's pylon tests on the assembled asset for actual contact with the stone.

The first pass lacked the east fork of the tail and part of the ground trophy. The cluster around (1.16, 1.07, −1.78) and near (0.82, 1.23, −2.02) is visible against sky in se10. A second curl and the revised trophy bring the 259-point median and 90th percentile nearest-vertex errors from 0.114 and 0.325 m down to 0.088 and 0.193 m on the primary mesh. The reduced mesh gives 0.122 and 0.233 m. The largest remaining primary error is 0.46 m near (−1.41, 4.04, 1.13), which lies in open sky in the profile. No isolated metal part was added for that single return. A nearest-vertex check also measures tessellation and cannot certify a silhouette or rule out added mass.

The tested pack has 39,998 main triangles and 6,940 reduced triangles. The main contact graph reaches all 377 components from the seated base. Reduction leaves 27 isolated fragments, chiefly leaves, removed before packing. Both levels retain four foot corners and the centre at Y = 0. The four A73764X control pixels are within 3.4 px of main vertices and 5 px of reduced vertices. The April view from the opposite side shows two different lifted feet, checked near (1865, 1989) and (1896, 2009). Evaluate these alongside actual projected outlines as hidden vertices can coincide with a mark.

The reverse view still shows simplified hocks and a somewhat full tail. Small surface treatment, individual feather count, facial detail, hair and fabric folds, partly hidden support ornaments and the precise finish remain interpretations. High-contrast modern views document the extant shape. They do not establish the 1925 lustre or the condition of every accessory.
