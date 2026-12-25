# Pavillon du Gant, plot 46

The [site plan, plate 1](https://cdm17210.contentdm.oclc.org/digital/collection/steedman/id/145) puts the Grenoble glove pavilion east of the central avenue. Its two display windows face the avenue. The rounded principal entrance looks toward Pont Alexandre III. The smaller clipped doorway opens onto the garden to the south.

## Which photograph checks which face?

All three survey views are Musée départemental Albert-Kahn autochromes, reproduced at 2560 × 1900 with reduced previews. The registration errors below are radial RMS at native scale on hand-marked controls used in the fit. They measure camera and architectural agreement together.

| Survey view | Where to look | Registration |
|---|---|---|
| [A47967S](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Pavillon_du_Gant_%28Grenoble%29%2C_esplanade_des_Invalides_-_A47967S.jpg) · Roger Dumas, catalogue date 30 November 1925 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | Two west windows at x328–556 and 816–1126, y1232–1368. Compare the crown steps and the different animal outlines above the lettering. | 19 marks, 13.64 px. Both top steps project 21–26 px too far right. |
| [A47096S](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Pavillon_du_Gant_%28Grenoble%29%2C_sur_l%27esplanade_des_Invalides_-_A47096S.jpg) · Auguste Léon, 24 September 1925 · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | South portal shoulders at x313 and 648 near y834, doorway at x397–494, and Pomone emerging beyond the right wall. | 24 marks, 25.62 px. Excluding the disputed crest gives 7.80 px on 23 marks, including 13 on Pomone. |
| [A45593S](https://commons.wikimedia.org/wiki/File:L%27Exposition_des_arts_d%C3%A9coratifs%2C_Jardin_de_Jacques_Lambert_%2C_sur_la_terrasse_de_la_gare_et_pavillon_du_Gant%2C_vue_vers_le_pont_Alexandre_III_-_A45593S.jpg) · Roger Dumas, 22 June 1925 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | South wall between the two pylons across Jacques Lambert’s garden. This view constrains the whole gable more clearly than the September plate. | 12 marks, 14.71 px. Foreground planting, sculpture and lanterns remain incomplete. |

[La Construction moderne, 4 October 1925, pp. 5–6](https://gargantuart.com/en/books/la-construction-moderne-1925-1926) describes the different entrances, stepped display fronts, applied lettering, painted chamois and fluted fields. The [additional oblique reproduced here](https://doportoenaoso.blogspot.com/2025/07/) helps distinguish the rounded northern hood and separate parapet blocks. [A73791X](https://commons.wikimedia.org/wiki/File:L%27exposition_des_arts_d%C3%A9coratifs%2C_d%C3%A9molition_du_pavillon_des_gantiers_de_Grenoble_sur_l%27esplanade_des_Invalides%2C_%C3%A0_l%27entr%C3%A9e_du_pont_Alexandre_III_-_A73791X.jpg), also from Albert-Kahn, exposes the truss during dismantling. Its ten marks give 14.64 px RMS. Use this photograph for span and pitch only. A finished pavilion overlaid on the exposed skeleton would give a misleading public comparison.

The selection favours distinct sightlines. A45588S and A47103S are close companions to existing views of Pomone and Primavera. A47977S adds an eastern sightline through the Place Clichy gallery, but the foreground piers and camera position still need independent calibration.

## Reconstructing the common footprint

Run `python research/gant.py` with NumPy and SciPy. The four cameras share one rectangular shell, a pitched roof and the major openings. The script reuses the [Pomone survey](../pomone-opening.py), weights less certain picks more loosely and uses a robust fit. The first two control sets were read at 950 px wide and rescaled. X runs east and Z south. Camera output lists X, eye height, Z, yaw, pitch, vertical field of view and principal point offset as a fraction of the image height.

The fitted width and length are 8.159 × 13.897 m. The [built shell](../../src/places/gant/gant.ts) rounds to 8.16 × 13.90 m at X 15.10, Z 126.87 with a 6.51 m eave and 0.53 m rise. The plan proxy was 12.22 × 15.51 m at X 17.29, Z 136.30. From the September station that old rectangular envelope would intercept all 13 rays toward the Pomone controls. All 13 clear the revised envelope. This check depends on the same scale transfer as the fit.

## Roof, porch and tiles

The roof was first built as a plain gable, which was wrong. The [aerial oblique A-144_0025](https://data.geopf.fr/telechargement/download/pva/CF0A-1445/IGNF_PVA_1-0__1925-05-24__CCF0A-1445_1925_CAF_A-144_0025.tif) of 24 May 1925 looks down on a glass roof hipped at both ends, with a ridge over about the middle two fifths and lighter panes in four bays on each side. A45593S and A47096S show the same bars rising behind a level parapet, about 55 cm apart, with one thin purlin. This also explains the September crest pick at (325, 449) that the earlier fit rejected: it is the near end of the ridge, not a gable. In A45593S the ridge stands 1.17 m above the parapet, if it ends 3.9 m behind the garden wall as the vertical aerial shows.

The walls beside the garden porch come forward to a blunt prow 1.8 m either side of the axis. Its feet and edge in A47096S give a depth of .63 to .75 m, built as .72.

The pressed tiles are mirrored pairs 86.5 cm wide and 55.25 cm high. Joints fall on the corners of the building and on both edges of the garden door, eight whole courses stand on the plinth, and the course under the coping is only the foot of a tile. The size comes from counting repeats between the plinth and the coping in A47968S and A47967S, and from fitting three half tiles into the 1.30 m beside the porch in A47096S. An earlier reading of 64 by 60 cm was wrong, and averaging at that size blurred the figure into soft rings.

At the right size the figure comes out clearly: two leaves with a deep hook, a broken ring, three strokes across each corner, a stem with flutes at its head, and two small pockets below. [stack.py](../../tools/gant/stack.py) lays 67 half tiles from the three plates over one another, each moved onto the mean of the others. [gantTile.ts](../../src/places/gant/gantTile.ts) is drawn over that image. The outlines are read. The cut depth of 30 mm, the slope of the hook's floor and the slight swelling of the leaves are guesses from their shade.

The garden door stands open in A47096S with a cord across it, and tiles cover the whole back wall of the porch. The brass frame built earlier is not in any plate and is gone. The blocks beside the steps are square.

The shop windows open 1.7 m to the right of the name in A47967S, more than a square opening allows, so their returns are splayed. The camera of that plate sees every object in them. [gant.mjs](../../tools/storefront/gant.mjs) puts each one on its own line of sight and takes its colour from the plate. South window: a long skin drawn up to the top corner, two figures in close hats leaning on gloved hands, one in a dark coat with a pale front, a fourth at the end, gloves and a dark dress on a wire, dark skins and white cloth on the floor. North window: a great pale skin hung from a rail, a dark board, two busts and loose gloves. The depth of each object is a guess.

The animals above them are drawn piece by piece over the plate in [animals.mjs](../../tools/gant/animals.mjs), after dividing it by the plain wall around and averaging it with A47968S. Two antelopes leap over arched bushes to the south. To the north an ibex with one great curved horn stands between two more, with peaks behind and plants below. They are cut into the wall: the raised letters under them are bright on their left edge, and the carving is dark there. An earlier version turned the tone of the plate straight into depth, which gave one creased patch. Each figure stands round inside its sunk outline, up to 15 mm deep at the edge. Its light and shade are the plates' own: [carving_tone.py](../../tools/gant/carving_tone.py) straightens A47967S and A47968S, divides out the wall and averages them. The ground among the figures is paler than the wall in both. The depths are inferred. The crown is one flat wall whose outline climbs in three steps, at half widths of 2.04, 1.40 and 0.82 m, about 32 cm apart, with a short coping on the open part of each.

The joints between the pressed tiles are pointed flush. A47967S hardly shows them and A47096S gives a fine grey line. The rain streaks under the copings are inferred.

The globes are 32 cm across, 40 px in A47967S. The two on the southern steps of each display come from A47967S. Their twins on the far side of the building, the exact glass and the northern hip bars are inferred.

Run `node --test tests/gant.test.mjs` for physical first hits across both window pairs, the portal, the three flights, the curved soffit and the roof seams. The collision check covers the low mesh and preserves routes past both sides. The doors remain closed.
