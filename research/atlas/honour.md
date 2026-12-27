## Porte d’honneur · H

A pair of stepped wings stood between the Grand and Petit Palais. Each had four traversable openings and three pierced side walls. The [Musée Lalique account, p. 7](https://www.musee-lalique.com/wp-content/uploads/2025/02/dp-expo-architecte-et-decorateur-web.pdf#page=7) attributes the architecture to Henry Favier and André Ventre and describes the participation of Edgar Brandt. Much of the decoration used **staff**, a reinforced plaster, with a fountain motif. The proposed glass finials did not go ahead. The trial uses pale matte surfaces. The exact surface and tint of each individual component remain uncertain.

### Constraints

- [LIP · J. Cormault postcard](https://commons.wikimedia.org/wiki/File:Paris-FR-75-Expo_1925_Arts_d%C3%A9coratifs-Porte_d%27Honneur_%26_Pont_Alexandre_III.jpg), public domain, card dated 3 July 1925, photographer and exposure date unknown. The 3458 × 2265 scan (696) preserves the open central axis, the stagger of both wings and the western side walls.
- [Auguste Léon, A46137S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-porte-d-honneur-entre-grand-et-petit-palais/617a7a42cf8b8968b337a58b), 26 August 1925, Musée départemental Albert-Kahn, CC0. The 2560 × 1900 scan resolves the western piers against Italy, the clock and the trees. The [Rijksmuseum oblique](https://hdl.handle.net/10934/RM0001.COLLECT.557616) confirms the order of the returns. Its less certain lens gives it little weight in the dimensional fit.
- Léon, [A46338S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-la-porte-d-honneur-entre-le-grand-et-le-petit-palais/617a7a42cf8b8968b337d2ac), 11 September, and [A47920](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-porte-d-honneur-entre-grand-et-petit-palais/617a7a42cf8b8968b337acbf), 5 November 1925, same collection and licence. The photographs show a five-figure relief, a folded stepped terminal and closely spaced overlapping fountain arches. Rectifying one return to a 1000 × 500 chart gives about ten intervals across and staggered rows about 128 units apart. The role of the short loops in connecting the successive arch courses is visible. Hidden fixings and the exact depth of the ribs are unresolved.
- Léon, A46138S, 26 August 1925: the same station as A46137S with the lens lower. It shows two carved gateways and the cell of the screens most clearly.
- Report, vol. III, pl. V (CNAM-III-5): the last gateway of the east side from the north, with seven upright figures and a closed recess.

### Measurements, 22 December 2026

A46338S, A47920 and A46138S were solved together from about 60 edges, to 3 to 5 pixels in 2000. The gate had stood 3 m too far south and 1 m too far west.

| Part | Metres |
|---|---|
| Axis, first row | x 2.48, z -167.1. Rows step north by 11.09 |
| Shafts | Inner ones 7.12 either side of the axis, then every 6.72 |
| Plan of a shaft | Eight-sided, 1.30 across the avenue and 1.96 along it. Narrow face 0.60, side face 1.14 |
| Heights | Shaft 9.33, collar 9.82, tip 12.64 |
| Doorway | Opening 3.06 wide, 4.67 high. Carving 3.5 by 1.76, foot at 5.17. Hood 6.93 to 7.35 |
| Screen | Openwork 8.48 long, 1.74 to 6.94 high. Stems every 0.834, courses 2.6 apart, neighbours half a course lower. About 20 cm thick, ribs 8 cm across on the flat outer face (A47920) and 4 cm on the rounded inner one (A46137S) |
| Last gateway | Pier to pier 8.09, opening 4.16, carving 5.0 by 1.76. Recess eight-sided, 6 wide and 4.4 deep (plan, CNAM-III-5) |
| Banded masts | A pair, 21.5 high, at x 19.4 and -14.4, z -161.7. The plan has both. CNAM-III-5 shows the east one |
| Tall street lamps | 7.8 high. One on the paved island at (-9.6, -138.8), sighted from A45523S, A45525 and 696. One by the west kerb at (-21.4, -116.4), from A45525 and 696. One at (13.6, -138.3) from the plan alone, good to 2 m |
| Lawns before the gate | The western one comes to a point at (-9.4, -197.3) and runs north along x -9.5, in 696 and A46137S to 0.5 m. The eastern one has a round end near (18, -194.4), in 696 |

The plan of a shaft comes from 24 folds and outlines in the three plates (3 pixels, worst 8). A regular octagon fits A47920 alone and is a third too wide in A46338S.

### The carvings

By the sculptor Navarre, cast by Auberlet and Laurent, as the official plate III-5 names them. `tools/honour/panels.sh` has every step, and `tools/sculpture/panel.py` packs the heights.

- First gateways, craftsmen: four straightened views from A46338S and A46339S, averaged, then drawn clear on their own outlines.
- Second: A46138S averaged with A46137S. Three men haul at a bar, two women carry bundles on the shoulder, and a figure sits over a great sack among pots and tools. Older notes called them dancers and players.
- Third: another subject, too small in every photograph. It repeats the second.
- Last, seven figures: one half-tone plate, CNAM-III-5. Two men at benches, three women with one arm held forward, a man in a smock, a woman reaching out. What the women hold can't be read, so their hands are empty.
- Inferred everywhere: faces, fingers, and the depth, about 10 cm.
- Heads against the whole figure, one figure per panel: 12.2 percent of the height (craftsmen), 13.2 (second), 15.3 (last). The plates are blurred, so each is good to about 5 percent.
- North faces repeat the south ones. A46138S shows carvings there.

`node --test tests/honour.test.mjs` checks the ways through, the openwork and the tips against 696 and A46137S.

### Planting beside the clock

A46137S places the crest around (995,578), (1230,460) and (1440,357) on the 2560 × 1900 frame. In 696 the mass rises through x2520–3000, y820–727. The lower shaft is lost in the trees while the dial clears the skyline. The Rijksmuseum oblique supports that ordering. The pale clock and trees need to be evaluated together.

For the [walk](../../src/world/model.ts) three crowns share the standing plantings of the grove. The trial at X −22.75 and Z −178.50 closed off the hall through the third gate. Shifting the northern trunk towards the wall, staggering the crowns and keeping the central leader above its neighbours leaves a clear line along X −22.15. The shaft and dial can also be inspected from the far corner of the hall at X −40.8 and Z −191. Number, positions, species and individual heights of the trees are hypotheses. The sparse foreground tree, separate parasol and planting on the other side of the avenue still need locating.
