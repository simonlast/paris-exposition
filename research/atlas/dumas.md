# Impressions Paul Dumas

[Atlas](README.md) · [Shop 29](register.md) · [Eastern row](east.md) · [Shop order](shop-order.md) · [MAD-Dumas](../../src/archive/surveys/bridgeSources.ts)

## Evidence

The [Musée des Arts décoratifs list](https://dr.madparis.fr/les-boutiques-du-pont-alexandre-iii) labels [Maciet 309-20-34, 2000 × 1734](https://dr.madparis.fr/IMG/jpg/maciet-309-20-34-expo-1925-dumas.jpg) *Boutique 29 · Dumas*. These are one photographic witness. Photographer and exposure date within 1925 remain unresolved. [Fonds René Herbst, HERB 12, formerly ARCH-HERB 1](https://collections.madparis.fr/fr/document/collections/6630f3440764b651e7408893) independently lists “Impressions” Paul Dumas among five shops on the bridge. Its 55 prints and six drawings cover the group. [MAD’s exhibition text, p.18](https://madparis.fr/IMG/pdf/abecedaire_version_pdf_v3.pdf#page=18) identifies Herbst’s own boutique as 27. No open image licence established. Link to the records only.

On Maciet, the pale raised **IMPRESSIONS · PAUL · DUMAS** sits between chevron bands. The model preserves the large P, reduced AUL, pointed U of DUMAS, thin sweeping S strokes and low square stops. The lower right plinth reads *RENÉ-HERBST* at x1564–1718, y1548–1578. The tiny credit and any text following it are omitted. The central grille at x927–1120, y965–1150 reads *LES / ARTICLES / EXPOSÉS / SONT LA / PROPRIÉTÉ / DE*. The wire bends in the obscured bottom row suggest *G. VERNET*. This reading is provisional and does not identify the owner.

Each splayed case shows two curved supports with gathered textiles, a taller garment-like sample behind and an illustrated card low in front. The left patterns are checked, the right floral. The model retains the clear sightline through the centre to the rail and lamp, a chequered threshold, linked zigzags high and low and the gathered awning. Colours, fibre, card copy and rear stock remain uncertain.

## Placement and limits

**[Plan V](plan-v.md) confirms 29 at ES4.** Counting south from [Herbst](herbst.md) puts the model at X +8.50, Z +25.80. The exact metric fit and lamp spacing remain open. The same plan contradicts the present Acropole placement. The [frame and paving fit](../bridge-survey/dumas/README.md) estimates a 3.20 m mouth, 0.80 m door, 0.595 m recess, 26° cheeks and 145 mm tiles. The splayed installation takes up roughly 34 mm each side within the existing 3.265 m clear opening.

The lamp at x1254 was withheld. Projecting the nearest [lamp stations](../../src/places/bridge/bridgeIron.ts) with [survey skew](../../src/archive/surveys/bridgeSurvey.ts) and the fitted camera gives x749, 1179 and 1549 for ES3, ES4 and ES5 at Z +21.06, +25.80 and +31.00. ES4 wins locally. Nominal WN4 at −25.1125 yields x1301, closer still. Lamp pitch alone cannot identify the row. Correcting the full 0.42 m station discrepancy by shifting the shop alone would cross the northern jamb by nearly 0.39 m. Neither the shop nor the lamp has been moved to erase this difference.

The official key places Studio Manuel Frères on the street at 32, WS5. Keep the opposite façades unsigned until their lettering is documented. The reflected *G. L. … FRÈRES* and *… D’URVILLE ÉTOILE* plausibly identify [Manuel frères](https://catalogue.bnf.fr/ark%3A/12148/cb401456815). A 60 mm uncertainty in pane setback spreads the inferred opposite sign centre 10.1–14.5 m south of Dumas, across the S5/S6 boundary.

## Checking the reconstruction

Run `node --test tests/dumas.test.mjs`. The test assembles both cuts through the southeast backing and casts four rays through the front and rear panes. It checks the exposed bevels of the name, clearances at the case cheeks and card intersections with the six cloth surfaces. The floral and checked repeats are drawn procedurally. Support wire, colour, pattern detail, the marks on the two cards and the low stand at the far window are approximations. The original shows more variation in the gathered hems and a brighter left case.

For the [Maciet projection](../bridge-survey/dumas/dumas.py), use X 1.57, Z 26.94859, eye 1.66654 m above pavement, yaw 79.77592°, level, vertical field 29.82597°, aspect 2000/1734 and vertical shift +0.047897. The estimated principal point is (929.84, 950.05) px. A full-width subframe starting at +0.035079 of the image width accounts for the horizontal offset. Omitting it moves everything 70 px right. A yaw adjustment changes the perspective of the two cheeks and cannot reproduce that framing exactly.

| Landmark | Print, approximate px | Model projection, px |
| --- | --- | --- |
| Name, horizontal | 310–1733 | 317–1728 |
| Name, vertical | 228–410 | 227–411 |
| Left high sample, horizontal | 420–664 | 419–676 |
| Right high sample, horizontal | 1470–1748 | 1443–1728 |

The display bounds are for complete surfaces, including areas hidden by the jambs. The fitted sign and displays share the same photographic control. Only the lamp and reflected lettering provide independent checks here. For an ordinary unshifted view of the door, stand at X 6.25, Z 25.80 facing 90°.
