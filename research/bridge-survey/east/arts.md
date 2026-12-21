# La Renommée des arts, north-east seat

[Emmanuel Frémiet's group](https://pop.culture.gouv.fr/notice/memoire/AP22R000739) has a raised west wing, a lower east wing and a figure on the west holding a trumpet bell down. The horse faces roughly north, its head turned east. The group is distinguishable in [Rol 751](../../../public/photos/full/751.jpg) by the two very different wing slopes and the head of the standing figure below the raised wing. The mounting and the lower part of the figure are hidden behind the exhibition gallery. The [roof study](../central-roof.md) checks that obstruction separately.

## Measurements

Coordinates are full-scale metres in the [bridge frame](../axes/), relative to (24.211, 18.990, −70.762), centre of the gilded seat. Positive X runs east across the bridge, Y up, Z south. Preserve the skew of the plate. The [survey extract](ne-high.csv) covers 243 returns above bridge Y 19 m within a 6.8 m horizontal radius. The upper 217 exceed 54.85 m IGN69 and originate from strips 39, 40 and 41, respectively 70, 70 and 77 returns. The highest measured point stands 4.70 m above the seat. Sampling misses thin feather tips.

Seven views in the [manifest](eastern-photos.csv) provide sightlines. ne5 resolves the trumpet against the sky, the flanking figure and the oblique bars on the rocky base. ne8 shows the fold and return of the tail, paired hind legs and overlap of the shoulder and inner feathers. ne10 separates the forelegs, outlines the opening inside the tail and shows the figure's short decorated wing. ne0, ne2, ne3 and ne4 provide oblique and longer-range checks. All seven informed the construction.

[Camera matrices and marks](arts-views.json) use EXIF-transposed native pixel coordinates. A 3×4 matrix multiplies local (x, y, z, 1), then divide the first two outputs by the third. The marked points originated on proportional previews up to 800 × 940, with the grip checked on the full-size profile. Decimal pixel values record rescaling. The modern resection uses corners on the cap and square seat, loose outline ties and a penalty for projecting the IGN returns outside the gold silhouette. Focal estimates use EXIF and image size with a 4.5% soft allowance. Roll and eye-height priors allow about 1.5° and 1.1 m. Foreshortened feathers and round hooves lack exact corner correspondences.

Run from the project root after installing dependencies.

```sh
node tools/reconstruct.mjs research/bridge-survey/east/arts-views.json
node research/bridge-survey/east/check-high.mjs
```

The first command intersects modern rays for 14 landmarks. Selected results follow. These are constraints on the model, with centimetre to decimetre uncertainty.

| Landmark | X | Y | Z |
| --- | ---: | ---: | ---: |
| High west wing | −2.53 | 4.87 | −0.34 |
| Low east wing | 3.07 | 2.72 | 1.01 |
| Trumpet bell | −2.37 | 1.61 | −0.29 |
| Extended forehoof | −0.45 | 2.68 | −2.51 |
| Folded forehoof | 1.13 | 2.23 | −1.30 |
| West hind foot | −0.66 | 0.47 | 0.61 |
| East hind foot | 0.69 | 0.43 | 0.80 |

Median modern reprojection errors per photograph span 9–49 native pixels. ne8 is weakest at the western high tip and rear foot. On 751 the four marks stay out of triangulation. Projected high and low tips land near (3996,1693) and (4288,1797), against approximate observed (4018,1720) and (4289,1816). Median radial error across tips and the two heads is 33 pixels. Preserve this discrepancy. The roof masks part of the figure, and moving the group to trace that edge breaks the survey tie.

## Physical model

[arts.py](arts.py) uses the signed-distance and swept-section tooling in [form.py](../northwest/form.py). The 18 mm equine and rock samples and 14 mm figure samples support distinct limbs, a fluted tail with a clear return, folded and overlapping feathers, a rolled trumpet bell and relief in the gown. The feather count, fine facial features, lyre-like bars, shapes in the support and reverse folds remain interpretations. Modern gilding cannot establish the 1925 finish. No photo data is applied to the surface.

The offline sequence in a private working directory is `python3 -B "$east/arts.py"` then `node "$east/east.mjs" ne 40700 7600`, with `east` the absolute path to this directory. This produces a 478,600-byte record before exposure bytes. Both index lists use the same 21,116 packed positions and normals, signed position range ±5.25 m. The triangle connection check runs after quantization. All 384 main surface components connect to the seat. Two tiny detached fragments in the coarse reflection are omitted.

The second command above measures the shortest distance from each of the 217 high returns to the delivered surfaces. The main model has 40,696 triangles, median 44 mm and 90th percentile 158 mm. The reflection has 7,394 triangles, 53 and 176 mm. Returns were also used in the fit. These one-way residuals leave unobserved surfaces unconstrained. In close flight views the grouped mane, facets of the folded robe and the small motifs below the haunch are less resolved than their photographic counterparts.
