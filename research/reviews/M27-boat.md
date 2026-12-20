# Amours and the northeast landing, M27

**Retain the continuous shading under the planter.** The deck furniture and the hull’s absolute registration are the strongest remaining discrepancies. I assessed the renders separately from the geometry tests. I helped implement the end-panel mapping. Grades run from 0 absent or contradicted through 3 close to 4 indistinguishable at the evidenced scale.

| Area | Technical | Aesthetic | Evidence and residuals |
| --- | ---: | ---: | --- |
| Hull and rectangular ports | 3.1 | 2.85 | [May](../../public/photos/full/A73764X.jpg) x1740–2140 y1060–1350. The ten arches fit the rhythm to 0.8 px after centring. [First and last port offsets](../bridge-survey/amours.md) are (−14,+1) and (−72,−13) px. The hull still looks short. The pale waterline detail near x2010–2130 is weak. |
| Trellis and trough | 3.45 | 3.15 | Both ends carry the shadow smoothly from scallops onto plain paint. V3 looked flat. The intermediate single-bay bake ended abruptly. The first dark recess and last pale backing now read separately. In the 1440 px broadside, x106–109 y530–565, a thin bright strip could be the lit jamb. Check it in motion. Regular alternation and backing colour remain uncertain. |
| Rail and planting | 3.2 | 2.9 | [September](../../public/photos/full/A47104S.jpg) x1246–1462 y739–977 supports the net and the clear strip below the handrail. The curved planter clears the fans. Lower plants still form repeated clumps with conspicuous sill gaps. Stills cannot resolve wire shimmer. |
| Deck furniture and light | 2.15 | 2.05 | In the high deck view the chair pairs align perfectly across bare pale decking. Feet cast little visible shadow. [June](../../public/photos/full/A45420S.jpg) x1490–1810 y1010–1240 shows denser, turned groups. September x147–820 y745–1313 resolves thin legs through the net. [A73765X](../quay-hall.md) shows slats clearly on neighbouring Délices. Arrangement and colour remain uncertain on Amours. |
| [Northeast landing](../bridge-survey/northeast.md) | 3.25 | 2.65 | Separate stairNorth and low landing views show the pylon seated and continuous paving around the lamp. Plain facing, weak course joints and flat window bands remain prominent. White flecks on grazing stair edges have a riser behind them in ray checks. Recheck while moving. |

## Follow-up checks

The deck trial left a 6.63 mm vertical gap below every top back slat. Extending the existing uprights along their slope raised verified slat contacts from 360 to 480 across 60 chairs, with no additional triangles. This correction was tested on geometry after the stills. Next inspect actual foot contact and compare direct shadows under the parasols from both sides before darkening the deck.

Run `node --test tests/quayBoat.test.mjs` and `node tools/amours.mjs --check`. Use `npm run snapshots -- amours treillage promenade poiretRail stairNorth` for repeatable detail views. Only May gives a registered full-hull comparison.
