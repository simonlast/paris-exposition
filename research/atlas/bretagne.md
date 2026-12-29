# Maison de Bretagne, Ti Breiz

Plot 128 of the scene, A. 124 of the report. Architect Lucien Vaugeois, reliefs by Nicot, Renaud and Quillivic, slates by Houdoux.

## Sources

- [A45689S](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_VIillage_fran%C3%A7ais%2C_Maison_de_Bretagne_%28Ty-Breiz%29_-_A45689S.jpg) and [A45690S](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_VIillage_fran%C3%A7ais%2C_Maison_de_Bretagne_%28Ty-Breiz%29_-_A45690S.jpg), Auguste Léon, 8 July 1925, CC0: the west front.
- [A47993](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-le-village-francais-la-maison-de-bretagne-ty-breiz-architecte-lucien-vaugeois/617a7a42cf8b8968b337adb6), Roger Dumas, September 1925, CC BY-SA 4.0: the house from the south-west.
- [A45611S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-le-village-francais-sous-la-direction-de-charles-genuys-maison-de-bretagne-ty-breiz/617a7a42cf8b8968b337a3c5), with A45610S and A45612S, Roger Dumas, 1 July 1925, CC BY-SA 4.0: the tea terrace and the road side.
- [A48000](../../public/photos/A48000.jpg), Roger Dumas, September 1925, CC BY-SA 4.0, and ministry notice [00159581](https://pop.culture.gouv.fr/notice/memoire/00159581), link only: the side to the village street.
- [Report, volume II, plate 60](https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.2/0205): the garden side.
- Report, plan IX, A. 124: walls and the porch. For measuring only.

## How it was measured

Forty-five points of the house, seen in up to three plates, gave the three cameras and the points together. Most agree within a few pixels of the 2000 pixel scans. The scale comes from chairs, door and steps and makes the house 15% larger than the plan. A45611S was then solved on the finished house alone, and the feet of its piers, kerbs and tree were read off the ground.

Since release 22 the plan sets the size: `outerSize` in `src/places/outer/plan.ts` scales the model and the cameras by 0.883, and six corners then agree with plan IX within 0.6 m. The table gives the units of the model.

On 23 December the house moved 0.85 m west and 0.95 m north. The bakery beside it, solved with the inn on plan IX, shares the brick piers and the east wall, and both then fit.

A48000 was solved on the board and the front pillar of the bakery and on the front of the house. It moved the gable, its window and the door by up to 0.9 units, and showed that the front ends beside the door, as plan IX draws it.

A45440, solved on the bakery and the inn, shows the same porch corner from close by. Seen from both plates, the corner of the low eaves lies 3.1 m above the walk, and the wall beyond it turns away by about 35 degrees, as on plate IX. With A45610S it puts that corner 2 m further east than plate IX draws it, and the bricks of the tea terrace some 20 cm above the walk on a tarred foot. The first camera of A45689S stood in the shrubs of the Horticulture hall. It was solved again 1.6 m in front of them.

| Part | Units |
|---|---|
| North side, length | 21.7 |
| West front to the chamfer | 11.86 |
| Main ridge | 13.45 |
| Eaves of the west front | 4.46 |
| Eaves of the low rooms | 3.24 |
| Pitch of the west slope, rise over run | 1.10 |
| Tops of the stone gables | 9.79 |
| Casements behind the wall, west front | 0.33 |
| Arched windows, middle and half width | -5.69, 1.32; -9.2, 1.29; -12.65, 1.28 |
| Porch steps, edge of the first and tread | 4.55, 0.35 |
| Front of the parapet, its stone and ends | 1.97; 4.87 to 5.82; 8.42 |
| Brick piers of the terrace, spacing and height | 1.68, 2.14 |

## Read and inferred

- BRETAGNE stands on the lintel of the door. Its first two and last three letters are visible in A47993.
- The card on the first pier reads SALON and THE.
- The carved stone at the steps shows a man in a round hat who bends forward. `tools/breton_relief.py` lays A45689S and A45690S over each other and works out its shape from the light. It is as soft as the plates.
- The sign of the inn, a jug in a triangle over AUBERGE and a bowl below, is traced from A48000. ENTREE stands on the wall across the landing.
- The plate under the loggia begins MA and B in A48000. The rest is cut off or too small, so it is left blank.
- The roof over the loggia reaches 0.68 m out, about twice as far as the other eaves of this side, and the posts stand half a metre back from the front (estimated in A48000 from the distance between the gutter's end and the wall).
- A low wire fence stood round the turf in September (A48000), but not in the plate of the report or in July. Since 23 December the scene follows September: diamond netting 0.3 m high, posts about 1.3 m apart, on the road (A47993) and on the village street. The strip on the street is 1.55 m wide, from the corner of the front to short of the steps (plate of the report, corrected on the corner of the house, and A48000). The far end of the netting on the road is inferred.
- Seen in A45440: rafters under the eaves of the low rooms, and on the low wall a large pot, a bush of white daisies and two small pots.
- Inferred: the wall where the house steps back beside the door, seen only in the plan; the glazed doors in the porch to the road; the blank east wall in its lower part; five trees of the garden side by eye.
- Not built: the rooms, which nobody photographed. They are dark behind their glass.
