# Jacques Lambert’s garden, looking towards the Pont Alexandre III

Roger Dumas photographed the garden on 22 June 1925 in [A45593S](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Jardin_de_Jacques_Lambert_%2C_sur_la_terrasse_de_la_gare_et_pavillon_du_Gant%2C_vue_vers_le_pont_Alexandre_III_-_A45593S.jpg) ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)). The [24 September view A47096S](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Pavillon_du_Gant_%28Grenoble%29%2C_sur_l%27esplanade_des_Invalides_-_A47096S.jpg) by Auguste Léon ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)) looks obliquely towards the same garden from the west. Both autochromes belong to the Musée départemental Albert-Kahn.

## What sets the layout

The camera fits use the Gant shell, bridge and Pomone. Holding those poses fixed, intersect the line of sight from the eye through a ground feature with its estimated height. For a ray of direction D and origin C, take C + D × (height − Cy) / Dy. The September curb at (90,421), (181,456), (353,532) on the 750-pixel-wide image gives east coordinates near 10.5 m at height .11 m. The two scalloped tubs sit at (12.22,151.53) and (12.45,155.03) in east and south metres. A pale lip follows the descending teeth. Two broad lawn outlines and the cross path replace the old generic planting blocks. The green lane between the yellow and paler flower groups is part of the lawn.

The solitary foliate finial against Pomone lines up with the most distant finial in June. This correspondence is an inference. At 950 pixels wide the model projects its tip to (575,331) in June and (456,139) in September, against observed (575,330) and (452,139). The June pairings project to (637,251), (664,217), (760,94) and (795,49), against (639,253), (662,217), (756,94) and (792,49). Using those tips alone leaves a height and depth ambiguity. The extra September constraint is that the base of the first pair clears the field of view, even at its leftmost corner. It projects beyond x957. The resulting heights of 7.54 and 7.10 m are estimates. The scaled arrangement preserves the apparent group spacing without requiring changes of location by season.

Seven openwork rosettes, a row of small pots and two long scallops on the shafts are readable in September. The June photograph supports the low mass of planting beneath the paired shafts. Hidden sides, pot count around the corner, back of the screen, far lawn boundaries, species, colours and shelf construction are inferred. The finials may have served as lights. The photographs do not establish their operation. The bright, thin foliage and larger mass of shrubs around the screen are still only approximate.

## The right-hand side of A45593S

The stepped flower stand, its scalloped panel, the last shaft, the trellis with shell rosettes and two bronzes were added on 22 December 2026. Rays through the fitted June camera set them out, and `src/lambertSites.ts` holds the results.

- The shelf runs 2.0 m up along x = 19.9 to 20.1. The panel stands between the last two shafts, with its crest near 3.9 m.
- The last shaft stands at (20.47, 165.35). Its tip is out of frame, so it takes the height of its neighbours.
- The shafts are octagonal, with blue lines on the arrises and cream ropes. The paired ones are about .5 m across at the foot and the solitary one .75 m. The four paired tips are now read to the pale flame, which lifts them by .12 m.
- The near plinth is fitted from its corner on the turf. The far one is good to about .3 m. Neither the far bronze nor its plinth appears in September, so it stands in front of the trellis in the A47096S comparison.
- The bronzes are rough stand-ins.
- The number of pots, the lowest step, the back of the stand and the trellis east of the first shafts are inferred. The recess round the solitary shaft follows A47096S.
- The June row of ten chairs along the west kerb is placed from the visible backs. It also falls at the left edge of the September view.

![June photograph beside the model, then September and close views. The planting is not yet regrown](../reviews/life/lambert.jpg)

Run `node --test tests/lambert.test.mjs` to check first hits on soil and lawn, projected lamp positions, seven open bays, both photographic stations and walk routes. These controls check the model against its fitted evidence. They do not establish independent centimetre accuracy. The planting is modelled leaf by leaf in `src/bedding.ts`, with a lighter version beyond about 14 m.

Read plant by plant, A47096S gives pale pink zonal pelargoniums heaped about 55 cm over each tub and trailing over parts of the rim, airy shrubs of 2.5 to 4 m behind the rosettes with a reddish one near the middle, a dark thicket just topping the screen, small flowering shrubs at the front shaft and a loose conifer in a box on each side of the Gant door. A45593S gives tall pale hollyhocks past their best at the south-west, a ragged orange and yellow ribbon that resembles nasturtiums, small-leaved shrubs about 90 cm high around the plinths, and red flowers over dark leaves below the stand. Species are inferred from habit. The west end of the front lawn, which the September plate carries further towards the Gant corner with shrubs on it, is still missing. The deeper hidden lawn plinth removes the horizontal shadow stripes seen on the first walk. The retired beds’ random draws are consumed to leave distant trees in place.
