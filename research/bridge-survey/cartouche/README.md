# Western cartouche · modern camera study

Four later photographs constrain the size, pose and projection of the central sculpture. The [City of Paris, p. 9](https://cdn.paris.fr/paris/2020/10/05/b61929c93301fc9455bb1d5046050a27.pdf#page=9) identifies the downstream pair with the Seine and the arms of Paris. Check the ship before combining photographs. The upstream Neva pair carries different arms. Left and right below are from the river looking east, with north on the left.

The camera fits can guide a first 3D study. They leave errors of several centimetres even on the best facial landmarks. The 1925 photographs constrain the placement and overall shapes. A face spanning 0.4 m projects to roughly 9 pixels in Léon and 40 in Rol before blur. Neither resolves eyelids or lip contours.

## Reproduce

Use Python with NumPy and SciPy. [fit.py](fit.py) uses only the tables here. It needs no photographs, renderer or network connection. The default command reproduces and checks the published tables. The optional commands export alternative fits to separate directories.

```sh
python fit.py
python fit.py --mode fixed --out /tmp/cartouche-fixed
python fit.py --mode survey --out /tmp/cartouche-survey
```

[iron.csv](iron.csv) records the fixed bridge controls. [features.csv](features.csv) records corresponding sculpture points. Blank pairs mean missing or occluded. Coordinates are pixels from the upper left at the measurement widths below, positive down, preserving aspect ratio. Multiply both coordinates by native width divided by measurement width. Apply the b3 orientation once.

| Image and photographer | Measurement width | Native dimensions | Focal prior | Evidence |
| --- | ---: | --- | --- | --- |
| [c10, Chabe01](https://commons.wikimedia.org/wiki/File:Nymphes_Seine_Pont_Alexandre_III_Paris_1.jpg) | 1380 | 5184 × 3456 | 300 mm | Front, both lamps, whole shield and reeds |
| [b2, artonthefly](https://commons.wikimedia.org/wiki/File:Sculptures_on_Pont_Alexandre-III_2,_Paris_2012.jpg) | 1400 | 4288 × 2848 | 105 mm equivalent | North oblique, left eye, right profile and ship |
| [c17, Rafesmar](https://commons.wikimedia.org/wiki/File:Nymphs_de_la_Seine.jpg) | 1400 | 4902 × 3268 | 81 mm | South oblique, downcast right face and raised staff |
| [b3, Cristian Bortes](https://commons.wikimedia.org/wiki/File:Sculptures_on_Pont_Alexandre-III,_Paris_2011%29.jpg) | 720 | 3168 × 4752 | 200 mm | Rotate raw JPEG 90° counterclockwise. Left face partially behind sceptre |

[sources.csv](sources.csv) lists credits, licences and original JPEG hashes. The two remaining photographs have no fitted camera. [Siren-Com's frontal view](https://commons.wikimedia.org/wiki/File:Pont_Alexandre_III_Motif_central_aval.jpg) gives a useful left profile with the reed tips against a passing truck. Check [Guilhem Vellut's close view](https://commons.wikimedia.org/wiki/File:Statue_@_Pont_Alexandre_III_@_Paris_%2827081492231%29.jpg) against b3 using the brow, curl and wreath before using it for the left figure. Its tight crop omits the arms of Paris.

## Fit and checks

The [four-cap coordinates](../axes/README.md) are metres, X east across the bridge, Y up, Z south along it. Lamp stations are k × 3.627 m. The iron controls use the measured row drift and estimated [fixture heights](../iron.md). The shoe is the surface where the lamp meets its plinth. Globe is the top globe centre, far the corresponding eastern globe, shell the gilded ornament below the shoe, low the projecting gold return below the cornice. The two ornament depths are estimates.

Survey mode fits each camera to its iron controls alone. In b2 only three points constrain six parameters, so its zero training error carries no validation weight. Fixed mode also solves four common 3D ties, the left sceptre bulb, right staff bead and flared base, and the tip of the ship's pennant mast. Joint mode allows each focal length to change with a 3% soft prior. The Canon focal priors assume a 22.3 mm sensor width. All models assume square pixels, centred principal point and no distortion. The soft L1 fit uses scales of 6 measurement pixels on the iron and 4 on the sculpture, both 2 in the frontal view. No faces, hands, feet, archival projections or holdout marks enter the optimisation.

| Joint pose | Focal ratio | Iron fit RMS, native px | Iron check RMS, native px |
| --- | ---: | ---: | ---: |
| c10 | 1.018 | 4.05 | 8.06 |
| b2 | 0.996 | 7.92 | 39.88 |
| c17 | 1.067 | 20.31 | 109.20 |
| b3 | 0.964 | 15.54 | 87.96 |

[poses.csv](poses.csv) gives effective pinhole poses compatible with the [archive projection](../optics.py), angles in degrees. [residuals.csv](residuals.csv) gives projected minus observed coordinates in native pixels. The errors include uncertainty in the control geometry. All c17 checks lie on relief. In b3 the three withheld globes miss by 12–19 pixels. The lower ornaments miss by much more, especially at k +3.5 where a leg masks the root. That poor check remains visible in the tables.

[points.csv](points.csv) triangulates each point across its available views with cameras fixed. It then omits one observation at a time and predicts its position from the others. The four fit rows already influenced the cameras and cannot validate them. Each remaining row gives the missed distances in native pixels and an approximate transverse scale in millimetres, multiplying pixel miss by range divided by focal length. These are consistency checks, not bounds on true 3D error.

| Held-out point | Range of omitted-view misses | Predicted Rol 751 | Predicted Léon A73764X |
| --- | ---: | ---: | ---: |
| Left nose | 47–69 mm | (2899, 2780) | (340, 912) |
| Left chin | 57–93 mm | (2911, 2792) | (342, 915) |
| Right nose | 22–27 mm | (3042, 2774) | (450, 913) |
| Right chin | 25–26 mm | (3044, 2786) | (448, 916) |

The facial estimates move another 10–14 mm between fixed and joint. Both hands, the sceptre tip and right foot miss by over 100 mm in at least one omitted view. Identify the same fingertip, toe and finial in additional obliques before using those positions. Compare projections in the original [Rol plate](../../../public/photos/full/751.jpg) and [Léon plate](../../../public/photos/full/A73764X.jpg). Archive pixels are predictions from frozen historical poses, separate from the observed modern check errors.

The [follow-up stereo and clearance study](relief.md) records the limits of the measured relief, including rejected points and the conflicting toe depths. The central sculptural group is still absent from the model.
