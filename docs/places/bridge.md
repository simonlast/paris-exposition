# Bridge

The two rows of shops on the Pont Alexandre III. Goods in the windows follow the [clothes and shop goods](../crafts/shop-goods.md) page.

## Settled

- Fix one spacing first, then hang the shops on it. The east row has 10.4 m between tall piers and mirrors about z -2.05. D.I.M. is the counterpart of Redfern. [Evidence](../../research/bridge-survey/symmetry.md).
- The rows are 4.3 m out of step along the bridge. They were in 1925 too. Do not square them up.
- A shop with no photograph of its window is closed: heavy plain curtains just behind the glass, on both sides (Simon, 23 December 2026). Do not design a front or a window from the name or trade of its owner. Simon found that “way too on the nose”. [The list](bridge-shops.md).
- Build the inside of each shop as far as one sees through the glass. Visitors do not walk in.
- The walls are grey cement render, darker than the road and the white awnings (A47154). `stucco` is that render; use `limestone` for the pylons and the quay. [Log](../history/log/2026-12-22-bridge-render.md). They are weeks old: sand and faint clouds, no rain lines. [Log](../history/log/2026-12-23-bridge-plaster.md).
- The pylons have the surveyed size. Only soot was missing. If one looks too big in a comparison, check the camera first.
- The panel over the shops is solved from A47195, and its narrow cuts are measured on Maciet 309-20-39 (link only), the sharpest view of it. After `tools/sculpture/acropole.py`, run `tools/sculpture/acropole_lines.py` once.
- Awnings are unbleached canvas, an albedo of about 0.6, sewn from breadths of 61 cm. Pure white burnt out in the sun. In A47154 the cloth lies over the bar, so the bar does not show from the street.
- No gold behind the panels over the shops. [*La Science et la Vie*, May 1925, p. 364](https://cnum.cnam.fr/pgi/fpage.php?SCVIE.095/13/100/102/0/0) gives them a gold ground and the bridge gold parts, but it was written before the painting was finished. The colour plate A47195 shows a pale stone panel, a grey-brown wall and green columns, and we follow the plate.

## Traps

- When a shop moves, move its camera in `src/archive/matches.ts` or `src/archive/surveys/shopSurvey.ts` and compare again. That caught two shops squashed by the new spacing.
- After moving bridge geometry, rebake the shelter, daylight, ground zones, shop probes and bounced light.
- Keep window contents out of distant views. The Cours-la-Reine view is already over its triangle limit.

## Open

The order to take these in is in [the record](../critique/views/bridge.md).

- Fourrures Weil: the ragged white strips high in both windows are not explained. Colours and species are inferred.
- Boutique Simultané: the front of the window is darker than in the photograph.
- The shops without a photograph are closed with curtains and wait for one. The [list of shops](bridge-shops.md) says what we have for each.
- Fourrures MAX: the letters of the wrought sign are too thick, and the awning's underside is missing from the reflections in the upper panes.
- Paul Kiss: the tops of both lamps are inferred. The grille's true width is not known; 3.5 m is assumed.
- D.I.M.: the plate puts the shop about 0.6 m further north or west than we do, while the arch next to it errs the other way. No photograph shows what stood in its room, so it is empty.
- Florina is 11% narrower than before and has not been checked against a photograph.
- The east central arch is 11.6 m wide and the west one 13.5 m. The plan draws them alike, and the photographs disagree.
