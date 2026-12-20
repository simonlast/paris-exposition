# Pont Alexandre III · camera survey

The [photo archive](https://simonlast.org/paris-exposition/#0,70,94,29,-37,-11,1,-1,archive) opens an estimated camera at each station. The seven wider views below complement the [three shop studies](bridge.md). A station is a walkable camera near the inferred photographic position. A print, a stereo half or a second scan from the same position adds no new station by itself.

| View and original | Independent check | Limits |
| --- | --- | --- |
| [751 · Rol 100132](../public/photos/full/751.jpg), 21 April | Oblique span from the south quay, track level, opening, ironwork, lamp rhythm | Before opening. Boats, temporary works and railway extent changed. |
| [A73764X](../public/photos/full/A73764X.jpg), 12 May | Western elevation from an inferred position on Pont des Invalides, both southern pylons and their parallax, deck and crown | The smaller portal projects approximately 34 px too far right on the 960 px preview. The photo does not specify a camera station. |
| [A45534](../public/photos/full/A45534.jpg), 18 June | British pavilion, entrance width, fanlight, shoulders and crown | Crest, flags, sculpture and chairs absent |
| [A45536](../public/photos/full/A45536.jpg), 18 June | Side windows, fountain niche, gallery and depth of the entrance | Lantern provisional. North and rear largely unobserved. |
| [A47102S](../public/photos/full/A47102S.jpg), 24 September | Primavera roof pitch, entrance columns, window and sign | Estimated rib and lens counts, opaque lens material, schematic planting, no café furniture |
| [A47152S](../public/photos/full/A47152S.jpg), 5 October | Pomone entrance, steps, glazing, projecting bays | Simplified figures, incomplete fretwork and approximate lettering |
| [A45587S](../public/photos/full/A45587S.jpg), 22 June | Pomone side and rear projections, depth, octagonal lantern | Two upper roof corners off by roughly 35–47 px at 960 px. Gallery terrace and planters incomplete. |

See the [catalogue](../public/data/images.json) for authors, collection links and rights, and [source notes](README.md) for reuse. Structural controls include [AFGC's bridge dimensions](https://www.afgc.asso.fr/history-heritage/pont-alexandre-iii-a-paris/) (107 m span, rise/span 1/17), the [British competition drawings](https://usmodernist.org/AJUK/AJUK-1924-08-20.pdf#page=9) (pp. 266–271), the [published plans of Primavera and Pomone](https://www.chartes.psl.eu/sites/default/files/public/media/document/2026-02/08-napolitano_cjm2020-23-02-2026.pdf#page=13) (figs. 25–27) and [Primavera's 20 m dome](https://www.hbdd.fr/files/visites/Expo%201925%2C%20quand%20l%27Art%20D%C3%A9co%20s%C3%A9duit%20le%20monde.pdf#page=21). The competition proposal predates the finished exterior. Where they disagree, the photographs govern the British entrance. The track cutting and portal recess are local exterior models. The actual line and extent of the passage beneath the bridge remain unresolved.

## Repeating the checks

Run `npm test` for the projected [survey marks](../tests/survey.json) and `npm run compare` for the ten pairs. Each record stores scan width and height followed by points in the order x, z, height over local deck, image column, image row. Refit with a shifted rectilinear camera, constraining the eye to a plausible height and the camera to an open walking position. For 751 the last four marks on the gallery were withheld from the lens fit. The RMS numbers include these but exclude the separately reported misses on A73764X and the Pomone roof. They quantify alignment with chosen control points only. The real lens, crop, levels, building depth and exact station are uncertain. No archival colours are treated as calibrated reflectance. The model uses relative value, visible material transitions, and estimated daylight for the recorded date.

Run `npm run build && npm run test:orbs` to exercise walking discovery and activation for every registered camera on desktop and emulated touch. `SITE_URL` selects a published build. Markers use building envelopes for occlusion. A tree, vehicle or piece of sculpture may overlap them.

## Evidence held back

- [Rol 100313](../public/photos/full/753.jpg) shows the south approach above a crowd. The end bays, lamp and pylon do not yet agree closely enough in a single camera fit. Use it to revise the end bays before adding a jump.
- [A47104S](../public/photos/full/A47104S.jpg) constrains the Amours barge and the span from below quay level. The barge deck and camera height are uncertain. A47105S is its stereo companion. A47103S repeats A47102S and A45535 closely repeats A45534.
- [Italy and Britain](../public/photos/full/A45525.jpg), [Japan](../public/photos/full/A46150S.jpg), [Belgium](../public/photos/full/A47136S.jpg) and the [Ganterie garden](../public/photos/full/A47096S.jpg) provide context while those silhouettes remain provisional. A [Cité de l’architecture view](https://www.citedelarchitecture.fr/fr/oeuvre/exposition-des-arts-decoratifs-1925-lesplanade-des-invalides-vue-depuis-le-pont-alexandre) checks the southward sightline from the bridge.
- Priorities for new evidence are the east elevation, a clear view down the shopping street, both end runs, and the undersides of the portals. Later photographs can resolve permanent masonry and ironwork if it agrees with 1925. They cannot establish the location or appearance of temporary shops.
