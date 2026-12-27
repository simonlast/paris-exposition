# Grand Palais roof controls

[A45530](../../public/photos/full/A45530.jpg) shows a sloping edge, narrow rising ribs and broader transverse bars at x590–700, y1045–1155 on the native scan. The old upright turquoise screen intersected these rays in front of a 77 m wide barrel. The extra spire behind it arose because the same hall routine ran a second time on the western footprint.

The stronger control for the end is [Auguste Léon, A73765X, 12 May 1925](https://collections.albert-kahn.hauts-de-seine.fr/document/exposition-des-arts-decoratifs-le-port-des-champs-elysees-avec-la-peniche-delices-de-paul-poiret-le-restaurant-turc-la-corne-d-or-devant-le-grand-palais-et-le-restaurant-la-tamise-vu-depuis-le-quai-d-orsay/617a7a42cf8b8968b337dafb), Musée départemental Albert-Kahn, CC0. In the full 2560 × 1899 scan, x85–660 y333–545, a low roof light crowns the swept end, with paired pale ribs and darker lattice. The octagonal lantern projects behind it. The photograph is in the [archive index](../../public/data/images.json) with Commons and museum links. The original JPEG has SHA-256 `e6757d8744488a5174922413cb75853a6b4fd4602fa9b9a3741de94553c0c8bd`. The repeated divisions are approximate. Two small finials in A45530 do not have a secure attribution.

## Modern controls

Use the [bridge coordinate frame](axes/README.md) with the adjacent [IGN LiDAR HD](https://www.data.gouv.fr/datasets/nuages-de-points-lidar-hd) [tile 0649_6864](https://open-lidar-data.s3.eu-central-1.amazonaws.com/data/FR/IGN/Lidar_2021/copc/LHD_FXX_0649_6864_PTS_O_LAMB93_IGN69.copc.laz) from [Open LiDAR Data](https://github.com/flai-ai/open-lidar-data), Licence Ouverte 2.0. The modern returns constrain the permanent building's axes, slopes and raised roof forms. They do not date its material or establish which modern repairs were present in 1925.

Run `python research/bridge-survey/grand-palais.py --cache /tmp/grand-palais.npy` with the packages listed under axes and SciPy. The crop includes 354,965 returns on strips 38–40 with none excluded by the virtual, synthetic, withheld, return-number or class 65 checks. The ten surface windows contain 16 to 35 points each from both strips 39 and 40. Their median Y in 1.70 m squares provides the controls for vertical rays in `node tools/geometry.mjs`. Allow one metre for roof curvature, rib relief and scattered returns around a steep incline. These are in-sample geometry checks.

- The main ridge runs close to X−92.5 m, Y39.1 m. The effective rise of the glazed part begins about 22 m either side of the ridge. The roof bends away from the straight section near Z−194 m in the south and Z−346.5 in the north. The back and side measurements exclude the lower perimeter and central crossing.
- A perpendicular raised roof crosses the main vault at about Z−270 m. Its western end drops to a lower ridge around X−178 m, Y31. The old second globe at that location has no counterpart in the modern data. The revised model retains the same ground plots, pedestrian paths and seeds.
- The existing masonry, simplified dome and single finial remain approximations. The glazed roof is opaque at this distance. Relief ribs, ring spacing, unseen slopes, lower skirting, junctions and surface reflectance are still studies. A full building reconstruction requires the side elevations and documented glazing pattern.

## Registration caveat

The independently selected A45530 gallery lens gives an upper envelope **65, 93, 97, 88, 85, 84 pixels too low** when projecting the modern point cloud in ±3 px neighbourhoods at x591, 610, 635, 660, 684 and 700. These are native scan residuals, not render pixels. The first two rays reach the apron and are less informative than the steep shoulder. Raising the permanent hall to remove the bias would fail the surveyed height test. The GIMEL jambs and balcony also show correlated offsets. Keep the roof and lettering on their supports while investigating the registration of the near DELZA wall against the rest of the bridge.

The [subsequent DELZA registration](delza-depth.md) reports both the original pose and the revised camera used from M37 onward.

## The whole building, December 2026

The same tile, cut to E 649455–649650 and N 6863000–6863260 with heights up to 130 m, holds 848,064 returns. They were put in the bridge frame with `bridge()` from `axes/survey.py`. Heights count from the deck of the bridge; the avenue in front lies at −0.9 to −1.9 m. North and south mirror each other about Z −270.3.

| What                             | X                   | Z                                                              | Height |
| -------------------------------- | ------------------- | -------------------------------------------------------------- | ------ |
| Wing, edge of cornice            | −42.8               |                                                                | 16.25  |
| Wing, parapet                    | −45.4 to −44.3      |                                                                | 18.8   |
| Urns, tops                       | −44.8               | −180.1, −184.1, −196.2, −200.1, −212.1, −216.1, −228.0, −232.0 | 22.7   |
| Corner blocks beside the horses  | −45 and −58.5       | −171.5 and −157.8                                              | 20.7   |
| Horses, middle and highest point | −52.4, −50.4        | −165.6, −165.9                                                 | 31.3   |
| River front, edge of cornice     | −92.5 ± d           | −(150.4 + d²/133)                                              | 16.2   |
| Portal, edge of cornice          | −39.8, stands −35.8 | ±17.4 and ±34.9 from the middle                                | 22.5   |
| Portal, parapet                  | −42                 |                                                                | 25.6   |
| Stands, upper ledge 7.3 m square | −40.3               | ±25.3                                                          | 29.3   |
| Stone groups, highest point      | −40                 | ±25.3                                                          | 38.5   |
| Arched gable                     | −53                 |                                                                | 39.2   |

Roof from the avenue inwards, as distance from X −92.5: gutter walk 46.5 to 41 (17.6 to 17.0), step to 18.5, slope from 39 (19.6) to 30 (22.8), gutter 26.8 (20.8), kerb 24.6 (22.9), foot of the glass 22 (23.4), ridge 39.1.

Dome about (−92.5, −270.2), radius and height: 24 at 35.8, 22 at 37.3, 20 at 38.5, 18.2 at 39.7, ring 17.9 at 41.9, 15 at 42.8, 12 at 44.1, 9 at 45, 7 at 45.6. Lantern: 5.6 at 46.8, 3.9 at 48.2, 3 at 50 to 53, 1 at 56, ball at 60, pole to 68.

## The avenue front, from the plates of 1900

[L'architecture et la sculpture à l'Exposition de 1900](https://archive.org/details/larchitecturelas00pari), Armand Guérinet, about 1900, public domain, shows the front when it was new in some thirty plates. The numbers below are those printed on the plates.

| Plate    | Shows                                              |
| -------- | -------------------------------------------------- |
| 48       | Plan of both palaces with their gardens            |
| 49       | The porch, square on                               |
| 50, 51   | The two stands                                     |
| 52, 53   | Both colonnades with garden, lamps and benches     |
| 54       | The hollow corner under the horses                 |
| 60 to 84 | Capitals, pedestals, doors, shields, statues, urns |

Plate 49 was measured against the height of the cornice from LiDAR: 39.5 pixels to the metre in the plane of the columns, on a copy 2000 pixels high. Distances are from the middle, heights from the street as drawn.

| What                   | Value                                                                   |
| ---------------------- | ----------------------------------------------------------------------- |
| Columns of the porch   | 4.35, 7.22 and 16.05 m from the middle, one more on the stand at 18.9 m |
| Radius, foot and top   | 0.86 m, 4.35 and 20.65 m                                                |
| Pedestal of a pair     | 5.8 m wide, carved band 3.2 to 4 m                                      |
| Doors                  | 11.63 m apart, opening 3.65 by 6.7 m                                    |
| Arched light over them | radius 2.76 m, springing at 11.75 m                                     |
| Colonnade              | foot of the columns 3.95 m, top 14.3 m                                  |

The depth of the porch, 5.4 m behind the columns, follows from the smaller scale of the door wall and is good to about a metre. The bronze doors, the ceiling and the inner corners are too dark on the plates, so their pattern is inferred. The two seated figures on the crown of the arch, the four nudes between the columns, the groups over the side doors and the seated figures of the colonnades are left out until they are carved from the plates. Their stands are built.

## The river end

Two photographs show it. The print of L'Intransigeant's tower (Canadian Centre for Architecture PH1985:0164, link only) has the curve from close by: fluted columns on tall pedestals, a balustrade between them, a frieze without ornament, posts and balusters on every bay of the parapet, small windows in frames hung with leaves, openings in the foot of the wall, and beside the corner a carved oval among leaves on a plain pier. A73794X has the same bays from the bridge, with tall arched windows under the small ones, and the oval in its frame.

| What                                                                     | Evidence                                                                                                                       |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Curve, cornice and parapet                                               | LiDAR, as above                                                                                                                |
| Columns 4.3 m apart, as tall as those of the avenue                      | Both photographs, spacing from the curve in five bays. The wall lies 0.6 m behind the beam, which is inferred from the shadows |
| Mouldings, shelf on brackets, glazing bars, paired barred cellar windows | Plate 89 of 1900, which shows the same order on Louvet's middle part                                                           |
| The oval                                                                 | The cartouche of the colonnade, plate 66. Its own leaves are richer in the print                                               |
| The three windows in the middle                                          | No photograph. They go on as beside them                                                                                       |
| The Champs-Élysées end                                                   | Mirrors this one, as the plan does                                                                                             |

Left out: the seated figure beside the steps of the hollow corner. Louvet's middle part, with its double stair (plate 89), is still plain.
