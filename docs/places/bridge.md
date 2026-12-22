# Bridge

The two rows of shops on the Pont Alexandre III. Goods in the windows follow the [clothes and shop goods](../../crafts/shop-goods.md) page.

## Settled

- Fix one spacing first, then hang the shops on it. The east row has 10.4 m between tall piers and mirrors about z -2.05. D.I.M. is the counterpart of Redfern. [Evidence](../../research/bridge-survey/symmetry.md).
- The rows are 4.3 m out of step along the bridge. They were in 1925 too. Do not square them up.

## Traps

- When a shop moves, move its camera in `src/matches.ts` or `src/shopSurvey.ts` and compare again. That caught two shops squashed by the new spacing.
- After moving bridge geometry, rebake the shelter, daylight, ground zones, shop probes and bounced light.
- Keep window contents out of distant views. The Cours-la-Reine view is already over its triangle limit.

## Open

The order to take these in is in [the record](../../critique/views/bridge.md).

- Fourrures Weil: the ragged white strips high in both windows are not explained. Colours and species are inferred.
- Boutique Simultané: the front of the window is darker than in the photograph.
- Window contents are rebuilt one shop at a time, best photographed first. Simultané, Weil and Fers émaillés are done. Cécil is next.
- Florina is 11% narrower than before and has not been checked against a photograph.
- The east central arch is 11.6 m wide and the west one 13.5 m. The plan draws them alike, and the photographs disagree.
