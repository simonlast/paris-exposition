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
