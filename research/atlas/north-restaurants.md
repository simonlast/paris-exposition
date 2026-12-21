# The northern river restaurants

Two low quayside plots in the plan repeat the numbers of larger national buildings farther inland. Only the waterfront footprints support the restaurants in this study. The separate dancing barge is visible in two later photographs. Its full May position, dimensions and date of occupancy remain unresolved.

## Period controls

- [Auguste Léon A73765X, 12 May 1925](https://collections.albert-kahn.hauts-de-seine.fr/document/exposition-des-arts-decoratifs-le-port-des-champs-elysees-avec-la-peniche-delices-de-paul-poiret-le-restaurant-turc-la-corne-d-or-devant-le-grand-palais-et-le-restaurant-la-tamise-vu-depuis-le-quai-d-orsay/617a7a42cf8b8968b337dafb). Use the [native 2560 × 1899 scan](../../public/photos/full/A73765X.jpg) and [river study](../bridge-survey/may-depth.md). The camera comes from the survey of the bank, Grand Palais and parasols. It is a local fit. The restaurant controls were held out.
- [A45418, 10 June](https://collections.albert-kahn.hauts-de-seine.fr/document/exposition-des-arts-decoratifs-restaurant-la-tamise-peniche-dancing-et-restaurant-turc-la-corne-d-or/617a7a42cf8b8968b3379f29) shows the paired stair flights over a large curved opening and a small awning between the minarets. [A45687, 8 July](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-grande-bretagne-le-restaurant-britannique-par-gaston-et-robertson-le-restaurant-turc-par-fildier-et-raymond/617a7a42cf8b8968b337a4c7) shows the named barge and a different arrangement on deck. Both show a striped canopy covering most of the four Turkish arches, which were exposed in May. Preserve the May view for these two façades.
- All three photographs are by Auguste Léon, courtesy of Musée départemental Albert-Kahn, Département des Hauts-de-Seine, CC0.

## La Corne d’Or

Measure in the plot 78 frame centred at X −108.57, Z −54.99, rotated −5.71°, with local X along the quay towards the bridge and Z out to the water. The existing low stone shelf reaches Z16.6 at about Y−5.88. A73765X x180–870 y218–1018 shows a platform on crossed supports. A front rank of seven posts at local Z15.55 fits x345, 388, 470, 547, 629, 704 and 740. The lower half bays, intermediate row, knee braces and front tie around y895 distinguish the open trestle from the solid retaining wall behind. The second support rank and the extent of the finished railing are estimates.

At local Z13.4 the four pointed window crowns x436, 517, 593 and 671, y712, 715, 718 and 721 imply a pitch close to 3.04 m and height 3.8 m. The tall finials near (380,280) and (727,313) give Y19.8 at this depth. The two frames and successive small stage roofs are visible in the June and July obliques. The glazing has a shallow reveal with dark backing. The mirrored east return, rear mass and colour are provisional. The flag, distant dome and temporary fittings still need separate evidence of dimensions and depth.

## La Tamise

The waterfront plot 76 is centred at X −62.51, Z −59.22 on the same bearing. At x1100–1735 y690–965 in May, the pale hipped canopy has a shallow upper break, darker stripes and light corner fields. At x1513 y855 the crown of the opening lies below the handrail. The May and June views show two runs on each side separated by short flat landings. A total rise near 5.95 m with 17 treads per flight gives a 175 mm riser. The 287.5 mm going and count are estimates. The lowest western run clears the high stone bank, with the top landing connected back to the glazed room. The outside stair is modelled for views from the water and remains outside the pedestrian route.

The crest and edge positions constrain height more accurately than they constrain depth. The stair backing and darkness, the veil pattern along the canopy, glazing divisions and the placement of the four balcony boxes remain approximate. The two western lower openings are left unresolved where the provisional upper quay would conceal them. The low sill connecting the stone walk to the apron is visible beneath the flights, but its plan under the stair is uncertain.

## Verification

Run `node --test tests/restaurants.test.mjs tests/model.test.mjs`. These checks use real first hits on the two restaurant assemblies, including arch profiles, trestle gaps, the recess behind the curved stair, all 68 physical treads and the connection across the landing. Side clearances use the shared pedestrian boundary. Check final occlusion separately in the full May image and from `corneWest`, `corneArch`, `cornePiles`, `tamise`, `tamiseSide` and `tamiseArch`. The private May camera remains a diagnostic.
