# Petit Palais

## The avenue front, built stone by stone (22 December 2026)

Code: [`src/places/petit`](../src/places/petit/plan.ts). Two sources carry it.

- **Girault's own album**, [Recueil, volume 2](https://petitpalais.paris.fr/sites/default/files/document/2026-08/M1111_PPL00205_P_va.pdf), Petit Palais. Ground floor plan with a scale bar, a square-on view of the porch, the colonnade square on, both sides of a corner pavilion. Its terms are not checked, so it is a link and a measure, not a picture we show.
- **Guérinet's folio of 1900**, [L'architecture et la sculpture à l'Exposition de 1900](https://archive.org/details/larchitecturelas00pari), plates 6 to 35, public domain. Close views of the gate, the carvings, the balcony panels and the roofs.

Heights come from the square-on views, scaled by the [laser survey](https://geoservices.ign.fr/lidarhd) and the ridge at 21.3 m on the national map: gate sill 3.70, belt 4.20, capitals 13.95, cornice 17.10, coping 19.00. The laser reads about 0.8 m low against the photographs' own proportions; the coping is a compromise. The old model stood 1.7 m too low, with its dome 1.3 m off the axis of the door.

| Carving | From | Method |
|---|---|---|
| Venus and child, south end; woman with a lance, north end | Plates 17 and 18. The horn beside the Venus is signed MONCEL. The album's plate 61 has the avenue to the right of the lance, so she looks north | [Relief route](../tools/sculpture/README.md), depth stretched 1.7 times to suit the oblique plate 17. On the lance figure the staff is a rod along the line on the plate, and the wall in front of her face is set 6 cm back along the profile traced there, both by estimate. Dust specks on the plate are filled |
| Horns of plenty | Plate 17 | Same, cut to its outline. The far side repeats it in mirror image, though the album shows other fruit there |
| Crown, shield and ship of Paris in the gables | Plate 31 | The route gave no depth here. The shield is rounded inside an outline traced on the plate, with its carving on top. Both gables get the same one |
| Fruit between the porch columns | Plate 24 | Same, in three pieces |
| Foliage round the great arch | Plate 18, one full repeat | Bent round the arch. The leaves are too dense for the route, so most of the depth is read from how dark the hollows are |
| Scene over the door | The album's plates 28 and 29, joined, because each lacks a part | Same. Only its shape is used |

Inferred: which parts of the gate are gilt, the dark hall behind it, how soot lies on the stone, and everything repeated in the table. The scene over the door and the Venus rest until they pass the [all-round check](../docs/critique/statues/README.md): a critic ranked the door scene below the approved mother and child, because it tears when seen from the side. Tried and left out on 22 December 2026, because faces melted close up: the two women beside the shield (plate 31), the nine reliefs of children over the wing windows (the album's plate 33 gives them only 115 pixels each) and the nude in the hollow corner (plate 30). Missing too: the two winged groups beside the arch (Saint-Marceaux) and the two groups by the steps (Convers, The Four Seasons; Ferrary, The Seine and its tributaries). Their pedestals stand empty.

## The sides and the back (23 December 2026)

Code: [`src/places/petit/sides.ts`](../src/places/petit/sides.ts). From the same album, by page of the scan: the ground floor plan (17), details of a basement arch and a bay (42), a whole side (44), a round corner beside a side (45), the garden door (46, 47). A link and a measure only. Seen from the fair over the board fence, and from the air.

| Part | Measured | From |
|---|---|---|
| Sides | 55.2 m, eight bays of 6.9 m. Arch 1.58 m half wide, springing at 12.2 m. Columns 1.93 m from the middle of the window, shaft radius 0.33 m | National map for the length, page 45 square on for the rest |
| Round corners | Centre (122.4, -268 ± 34.4), radius 6.75 m. Three windows 53° apart | Plan, national map |
| Their domes | Slates from 20.4 to 27.7 m, leads to 28.4 m, tip near 32.8 m | Page 45. The bend of the cornice puts the camera 27 m away. Girault's drawing PPGC24 marks levels near 23.9, 28.8 and 31.6 m |
| Back | 55.3 m, windows at 10.05, 17 and 23.95 m either side of the door, middle 11.4 m wide and 1.35 m proud, with paired columns | Plan |
| Garden door | Carved frame, balcony on two consoles, two framed tablets | Page 46. Widths follow the plan |
| Chimney stacks | Three behind the back balustrade | A-144_0025 |

Inferred:

- The middle of the back above the balcony. No picture shows it square on. Page 45 catches its edge: the entablature steps out and a gable rises over it, as on the corner pavilions of the avenue. The same gable is used, without its carving.
- The back windows repeat the bay of the sides. The plan shows the same columns and niches there.
- The fourth chimney stack, by symmetry.
- The carved words in the frieze over each pier cannot be read. The tablets are left plain.
- The order of the shields on the parapet, RF and the ship in turn, is read on three of them and continued.
- Ribs and round lights on the far side of the domes.

## The plaza on 24 May 1925

[A-144_0025](../public/photos/full/A-144_0025.jpg) laid flat with [`tools/airCamera.py`](../tools/airCamera.py) gives a true plan of the avenue between the palaces, good to about half a metre once moved 1.2 m east and 0.3 m south to fit the steps of the Petit Palais. Read from it, in [`src/ground/plazaPlan.ts`](../src/ground/plazaPlan.ts): kerbs, a bay for taxis before each palace, two lawns, each with a white line inside its edge (photographs from the ground show a rose bed there, so the line is not drawn), the shrubbery under the southern wing, four firs before the northern one, and tall lamps whose lean gives 8.7 m. The plants' kinds are inferred from the album's view of 1900, which shows rhododendrons and firs.

## The end of the avenue on 24 May 1925

A-144_0024 and A-144_0029 (IGN, open licence Etalab) laid flat on the plan above. Residuals 0.23 m to that plan and 0.2 to 0.25 m between the two. Kerbs, islands and trees are in [`tools/parisCity.py`](../tools/parisCity.py), lawns and lamps in [`src/ground/plazaPlan.ts`](../src/ground/plazaPlan.ts).

| Thing | Read | Inferred |
|---|---|---|
| Kerbs of the avenue, large island (54 by 40 m), two refuges, corner pavements | Both photographs | |
| Champs-Élysées | North kerb, mouth of the avenue de Marigny, dark lane along the north kerb and pale lines of dust between the lanes | South kerb beyond the corners: it runs through the two refuges, which leaves the 25 m of the survey |
| Island | Pale inside, a paler border 2.4 m wide | Gravel inside, paving on the border |
| Lawns with a ring of white bedding, 4 m in radius | Both | Kind of flowers, clipped shrubs at the south end |
| Two white masts, 8.5 m; eight lamps, 4.5 to 5 m | Place and height from their lean in the two pictures | Their pattern, from the lamps further south |
| Trees | Outline of the closed crowns | Single trunks, 6 to 8 m apart |
| Street behind the Petit Palais | Its mouth and its end | The middle, under trees |

## The basement (23 December 2026)

Code: [`src/places/petit/basement.ts`](../src/places/petit/basement.ts). By page of the album's scan: the wings square on (34), arch and keystone (42), a side (44), the pedestals (33). Guérinet's plate 6 has the foot of the porch and one pedestal, plate 19 the keystone. Channels at 1.37, 1.77, 2.17, 2.58, 2.98, 3.38 and 3.78 m; lights 1.43 m wide from 1.58 to 3.36 m in a margin of 1.61 m; lintel at 3.49 m. The porch foot has a die to 1.9 m, a cyma and three rolls between 2.86 and 4.12 m. The leaves on the pedestals and the lions are modelled by eye after those pictures. Inferred: the far corners of the pedestals, and where the slabs of the plinth meet outside the two seen on page 34.

## Skyline from the Seine

[Rol 100132](../public/photos/full/751.jpg), columns 2510–3270 and rows 1850–2450, resolves the dome and lantern over the gallery. The broad ribs flank two round dark openings. Eight sectors on the crown, an open gallery around a darker core and a sharply narrowing finial agree with Charles Girault’s [lantern drawing PPGC36](https://www.parismuseescollections.paris.fr/fr/petit-palais/oeuvres/lanternon-du-dome). The [original scan](https://commons.wikimedia.org/wiki/File:Lanternon_du_d%C3%B4me,_PPGC36.jpg) shows the curved returns between the mouldings. The [rear elevation PPGC24](https://commons.wikimedia.org/wiki/File:Petit_Palais_des_Beaux-Arts._El%C3%A9vation_de_la_fa%C3%A7ade_post%C3%A9rieure,_PPGC24.jpg) marks levels near 23.9, 28.8 and 31.6 m and shows revisions in red. Its earlier figure above the roof differs from the termination in 1925. Both drawings are from Paris Musées, Petit Palais.

The [1900 technical review, p. 41](https://cnum.cnam.fr/pgi/redir.php?ident=8XAE585.1&onglet=c) identifies slate and zinc on the roof. [Jastrow’s 2006 close view](https://commons.wikimedia.org/wiki/File:Lantern_dome_Petit_Palais.jpg) and [Chabe01’s 2016 oblique](https://commons.wikimedia.org/wiki/File:D%C3%B4me_Petit_Palais_Paris_1.jpg) resolve the caryatid supports, urns, finial and radial ribs. These later views support shape only where consistent with Rol. The [museum’s 1904 catalogue, pp. 10–11](https://www.petitpalais.paris.fr/sites/default/files/1904_-_catalogue_sommaire_des_collections_municipales.pdf#page=8) describes four large openings lighting the rotunda. Those are distinct from the smaller high ring represented here. The larger openings, facade sculpture, side crowns and gallery ironwork remain unresolved. The main roof and supporting drum are provisional. The [crown](../src/places/petit/petitDome.ts) models the profiles of the supports at bridge distance, omitting individual anatomy and filigree. Colours are estimates.

## Four-cap registration

The lantern axis now comes from a separate [IGN LiDAR HD tile](https://open-lidar-data.s3.eu-central-1.amazonaws.com/data/FR/IGN/Lidar_2021/copc/LHD_FXX_0649_6864_PTS_O_LAMB93_IGN69.copc.laz) north of the bridge. The [survey method and attribution](bridge-survey/axes/README.md) apply here too. Use Lambert 93 bounds (649663, 6863080, 50) to (649747, 6863170, 90) at full resolution. This window contains 28,189 class 6 samples on two strips. In the [four-cap frame](bridge-survey/axes/survey.py), the 286 returns with y above 34 m give median x 55.484 and z −269.228. The highest recorded y is 39.87 m. Thin finials can be missed. For the flank between z −312 and −288, median height in the two-metre strip around x 56 is 20.93 m.

The survey puts the centre at x 55.48, z −269.2. The [model](../src/places/petit/petitDome.ts) now stands at x 55.9, z −268, on the axis of the door, where the national map and the flattened 1925 aerial put the building. The plate below allows both (8.0 px against 6.9). Measured median radii near 9.75 m at y 23.5–24 and 3.25 m at y 30.5–31 support a slightly smaller crown. The fitted profile takes 96% of the original radial dimensions and 93% of their heights. Its tip reaches 40.51 m. These factors balance the photographed silhouette against the present cloud. They are approximate, particularly for the narrow gallery and finial.

The [Petit Palais footprint](https://www.openstreetmap.org/way/107810913) and [vestibule](https://www.openstreetmap.org/way/338411915), © OpenStreetMap contributors, agree on the west wing and the rounded vestibule. Transformed from [the local extract](raw/ground.osm), the whole building spans x 39.89 to 129.79 and z −334.05 to −203.76, including projections. The rectangular model covers x 45–128 and z −333.95 to −204.45. Its earlier west wall at 51.5 would have left the drum projecting some six metres beyond its bearing. The narrowed pitched roof follows the avenue wing. The interior court and end roofs remain provisional.

[The test](../tests/petit.test.mjs) samples twenty horizontal rows between 2000 and 2366 in the full Rol plate. It checks the visible left outline because nearer shop piers hide the right. At the surveyed camera with roll, mean absolute horizontal error falls from 51.0 to 8.7 px against the original axis, or from 20.2 to 6.9 px after centring each dome separately. These stations were used during fitting and serve as regression controls. The nearer gallery still overlaps different parts of the dome.

## Garden court

Measured from Girault's album, plan page 17 at 9.6 pixels a metre, and the photographs of the court on pages 48 to 63. Link only, not published here. The middle of the ring is at x 72.8, z −268.

| Part | Measure |
|---|---|
| Columns of the ring, radius | 26.3 m |
| Wall behind them, radius | 31.7 m |
| Pairs of columns, degrees from the axis | 3.7, 11.1, 18.5, then 50 to 87 every 7.4 |
| Arched entrances | 33.9 degrees |
| Gravel, floor, top of pedestals | 3.5, 4.1, 5.0 m |
| Top of columns, frieze, cornice | 9.8, 11.2, 12.0 m |
| Upper wall, balustrade | 17.1, 19 m |

The heights are scaled from the pitch of the columns and good to about 0.2 m. A-144_0025 (24 May 1925) shows dark basins with pale kerbs and low scattered shrubs; it does not resolve the plants, nor whether the basins held water. Water, shrubs and the end walls of the ring are inferred.

## Cost

The same 8,080 roof triangles participate in ordinary, reflected and shadow passes. Their placement and instance scales changed. No additional dome materials were introduced.
