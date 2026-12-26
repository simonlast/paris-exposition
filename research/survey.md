# Pont Alexandre III · camera survey

The [photo archive](https://simonlast.org/paris-exposition/#0,70,94,29,-37,-11,1,-1,archive) opens an estimated camera at each station. The seven wider views below complement the [three shop studies](bridge.md). A station is a walkable camera near the inferred photographic position. A print, a stereo half or a second scan from the same position adds no new station by itself.

| View and original | Independent check | Limits |
| --- | --- | --- |
| [751 · Rol 100132](../public/photos/full/751.jpg), 21 April | Oblique span from the south quay, lower quay level, opening, ironwork, lamp rhythm | Before opening. Boats and temporary works changed. |
| [A73764X](../public/photos/full/A73764X.jpg), 12 May | Western elevation from an inferred position on Pont des Invalides, both southern pylons and their parallax, deck and crown | The smaller portal projects approximately 28 px too far right on the 960 px preview. The photo does not specify a camera station. |
| [A45534](../public/photos/full/A45534.jpg), 18 June | British pavilion, entrance width, fanlight, shoulders and crown | [Royal arms](pavilion-details.md) simplified, flags and roof sculpture absent, chair positions approximate |
| [A45536](../public/photos/full/A45536.jpg), 18 June | Side windows, fountain niche, gallery and depth of the entrance | Lantern provisional. North and rear largely unobserved. |
| [A47102S](../public/photos/full/A47102S.jpg), 24 September | Primavera roof pitch, entrance columns, window and sign | [Estimated lens counts](pavilion-details.md#primavera), opaque glass, provisional tree depth, chair spacing and canopy lettering |
| [A47152S](../public/photos/full/A47152S.jpg), 5 October | Pomone entrance, steps, glazing, projecting bays | Simplified figures, incomplete fretwork and approximate lettering |
| [A45587S](../public/photos/full/A45587S.jpg), 22 June | Pomone side and rear projections, depth, octagonal lantern | Two upper roof corners off by roughly 35–47 px at 960 px. See [garden test](garden.md) for stairs and vessels. Arcade depth and planting are estimates. |

See the [catalogue](../public/data/images.json) for authors, collection links and rights, and [source notes](README.md) for reuse. Structural controls include [AFGC's bridge dimensions](https://www.afgc.asso.fr/history-heritage/pont-alexandre-iii-a-paris/) (107 m span, rise/span 1/17), the [British competition drawings](https://usmodernist.org/AJUK/AJUK-1924-08-20.pdf#page=9) (pp. 266–271), the [published plans of Primavera and Pomone](https://www.chartes.psl.eu/sites/default/files/public/media/document/2026-02/08-napolitano_cjm2020-23-02-2026.pdf#page=13) (figs. 25–27) and [Primavera's 20 m dome](https://www.hbdd.fr/files/visites/Expo%201925%2C%20quand%20l%27Art%20D%C3%A9co%20s%C3%A9duit%20le%20monde.pdf#page=21). The competition proposal predates the finished exterior. Where they disagree, the photographs govern the British entrance. The lower quay and portal recess are local exterior models. The actual line and extent of the passage beneath the bridge remain unresolved.

The [southern portal study](portal-study.md) checks opening width independently of camera position. The [garden study](garden.md) tests projected stair and vessel edges on the actual meshes.

## Bridge pylons

The pylons follow the skew of the river. The four permanent footprints come from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [northwest](https://www.openstreetmap.org/way/230227013), [northeast](https://www.openstreetmap.org/way/230227014), [southwest](https://www.openstreetmap.org/way/230227015) and [southeast](https://www.openstreetmap.org/way/64959941). Using the [local axes](README.md#registration), take the midpoint of opposite outer corners of each footprint. The [model](../src/world/model.ts) keeps the same 5.7 m square plinths and uses the river bearing of −5.71°. The coordinate decimals preserve the calculation. The footprint outlines, 1925 alignment and relation to the lower quay passage remain uncertain. We kept the quay openings in place.

We refitted both cameras with the previous pitches, using the same image picks. We constrained the 751 shaft to clear the opening, and gave the additional pier and portal columns on A73764X a quarter of the weight in the residual vector. A fit farther west on Pont des Invalides let its parapet cut across the foreground, so we kept the camera on the eastern walkway. At 960 px wide, RMS error on the survey marks fell from 8.71 to 8.56 px for 751 and from 4.30 to 4.20 px for A73764X. The main gain is visibility. In 751 the shaft's left edge now projects at column 865 instead of 830, clearing the spring at 857.

## Repeating the checks

Run `npm test` for the projected [survey marks](../tests/survey.json) and `node tools/compare.mjs` for the ten pairs. Each record stores scan width and height followed by points in the order x, z, height over local deck, image column, image row. Refit with a shifted rectilinear camera, constraining the eye to a plausible height and the camera to an open walking position. The revised fit for 751 uses all thirteen marks. The RMS numbers exclude the separately reported misses on A73764X and the Pomone roof. They quantify alignment with chosen control points only. The real lens, crop, levels, building depth and exact station are uncertain. No archival colours are treated as calibrated reflectance. The model uses relative value, visible material transitions, and estimated daylight for the recorded date.

Run `npm run build && node tests/orbs.mjs` to exercise walking discovery and activation for every registered camera on desktop and emulated touch. `SITE_URL` selects a published build. Markers use building envelopes for occlusion. A tree, vehicle or piece of sculpture may overlap them.

On the full 8470 × 6167 Rol 100132 negative, inspect columns 3130–8150 and rows 4630–6040. Long stock lies under loose boards. The bundle stops short of the passage. There is no clear evidence for the parallel tracks or sleepers assumed in the first reconstruction. The lower quay remains. The summer scene omits these April construction materials.

## Evidence held back

- [Rol 100313](../public/photos/full/753.jpg) shows the south approach above a crowd. The end bays, lamp and pylon do not yet agree closely enough in a single camera fit. Use it to revise the end bays before adding a jump.
- [A47104S](../public/photos/full/A47104S.jpg) constrains the Amours barge and the span from below quay level. The barge deck and camera height are uncertain. A47105S is its stereo companion. A47103S repeats A47102S and A45535 closely repeats A45534.
- [Italy and Britain](../public/photos/full/A45525.jpg), [Japan](../public/photos/full/A46150S.jpg), [Belgium](../public/photos/full/A47136S.jpg) and the [Ganterie garden](../public/photos/full/A47096S.jpg) provide context while those silhouettes remain provisional. A [Cité de l’architecture view](https://www.citedelarchitecture.fr/fr/oeuvre/exposition-des-arts-decoratifs-1925-lesplanade-des-invalides-vue-depuis-le-pont-alexandre) checks the southward sightline from the bridge.
- Priorities for new evidence are the east elevation, a clear view down the shopping street, both end runs, and the undersides of the portals. Later photographs can resolve permanent masonry and ironwork if it agrees with 1925. They cannot establish the location or appearance of temporary shops.

## Western passage revision

[Previous fit](https://github.com/simonlast/paris-exposition/blob/2b0df7e2f65f/src/matches.ts) and [current camera](../src/archive/matches.ts). The survey centres stay fixed. The shaft silhouettes of about 107 and 84 px in A73764X and the oblique projection of each square imply an equivalent 3.5–3.6 m width. The older 5.7 m flat box concealed much of the opening in 751. The revised 3.6 m foot carries a narrower centre with four engaged columns. The projecting capitals are measured separately.

Refitting 751 to the opening, shaft and candelabrum moves the eye to (−48.749772, 79.259918), 1.644423 m above the walk. The three cornice and opening widths differ by 1.61%, 1.66% and 0.14%. Across the original thirteen controls the RMS rises from 0.89% to 1.53% of frame width, maximum 2.44%. In particular the southern ordinary lamps still drift. Keep this tension visible. See [the west review](reviews/west.md) and the numerical checks in [pylon.test.mjs](../tests/pylon.test.mjs).
