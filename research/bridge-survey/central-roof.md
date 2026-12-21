# Light between the corners of the bridge gallery

[Rol 751](../../public/photos/full/751.jpg), 21 April 1925, looks through the high western arcade towards the northeast statue. The leading edge at x3780–3950 falls well below the tip on its left. The first cylindrical pier projects above the long roof. The bright run appears again around x4150–4190, immediately below the breast of the distant horse. The older model runs a solid extrusion from one façade to the other at the full height of the lip. Its edge cuts through the pier and the sculpture.

The more frontal [Léon A73764X](../../public/photos/full/A73764X.jpg), 12 May, fixes the two outer corners and the dip between them. On each native scan, take seven columns centred at x and use the median of each row. Measure the strongest downward darkening after vertical Gaussian smoothing at 2.5 px. Search y1840–1909 in Rol, 694–740 in Léon. The inner corner x483 is a faint boundary above a darker return. Changing the smoothing radius from 1.5 to 4 moves that estimate by 3 px. The other corner at x375 has comparable uncertainty. The perimeter of the bright band at x4160 is partly obscured by the horse. The other three Rol marks are clear of it.

| Plate | x | Observed y | Full-depth crest | Raised edges |
| --- | ---: | ---: | ---: | ---: |
| 751 | 3810 | 1884 | 1824 | 1886 |
| 751 | 3900 | 1874 | 1825 | 1886 |
| 751 | 3950 | 1874 | 1826 | 1887 |
| 751 | 4160 | 1888 | 1829 | 1889 |

The model rows are approximate first opaque intersections in the western shop row alone. In Léon keep the tops near (375,704), (430,725) and (483,705). The front wall controls, the visible lower bounds on both sides, the corresponding lamp intersections on [A45530](../../public/photos/full/A45530.jpg) and [A47154](../../public/photos/full/A47154.jpg), and the [soffit study](soffit/soffit.md) limit any change to the faces or underside. Preserve the two mouldings. Limit the connecting roof to 9.815 m above the deck, the outer moulding tip at 10.455 less its existing 0.64 m dip. Seat a narrow return below each raised edge, using the construction of the southern entrance. The height away from the exposed ridge and the thickness of each return are estimates. The eastern row has no equivalent evidence for changing its section.

The two distant horses are different groups. The Ministry of Culture identifies [La Renommée des arts](https://pop.culture.gouv.fr/notice/memoire/AP22R000739) on the northeast pier and [La Renommée au combat](https://pop.culture.gouv.fr/notice/memoire/AP22R000748) on the southeast one. In [the survey frame](axes/README.md), sample the three IGN strips within ±3.55 m of each eastern axis in both horizontal coordinates, above y19. The northeast group has 243 returns, reaching y23.69. It projects into x4008–4267 in 751. The southeast group has 259 returns reaching y24.22. It projects into x1726–1823 on Léon, clear of the roof. The shared sketch reaches only y22.63. Changing the gallery alone cannot reproduce either outline. The western arcade hides the lower northeast group, including the cap, so do not estimate the shaft height from 751 alone. Use independent detail images for the groups, with the seat and lens fixed.

Run `npm run test:geometry` after rebuilding the lighting. The checks use both registered western sightlines, compare both faces with the solid roof from above and retain the existing close controls.
