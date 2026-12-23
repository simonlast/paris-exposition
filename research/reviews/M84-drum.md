# Pomone · interrupted strokes above the front clerestory

[Auguste Léon, A47152S](../../public/photos/full/A47152S.jpg) and [A47153S](../../research/photographs/full/A47153S.jpg), 5 October 1925, Musée départemental Albert-Kahn. The broad upper opening has two fluted centres near (1080,425) and (1321,407) on the first exposure. At fixed geometry they land 2.428 m apart and 2 mm apart vertically. That supports retaining the previous 2.425 m repeat. The diagnostic treats the native camera as given and offsets the second plate by the same small affine displacement as [the opening study](../pomone-clerestory.py). They are nearly the same view, so neither depth nor true lustre follows from their agreement.

The evidence is more extensive than a repeated small fan and a diagonal. In each half, a short fluted mark sits beside an angular descending line and five short pale dashes running down to the right. A low bright stroke returns underneath. On the left the dashes start near (1159,412) and end near (1205,417). At right the matching ends are (1402,394) and (1450,399). The drawing approximates these as flat colour over plaster. It retains the existing rough surface and ordinary illumination. Small connective strokes, exact widths and pigment are uncertain, especially around the left end of the low return. The window grille, projecting coping and uprights have separate evidence. No extra photo pixels, decals, triangles or texture lookups are involved.

## Controls

Rectify the 5.18 m front plane, from 12.20 m down to 11.53 m. Compare the first 225 cm across each 242.5 cm repeat, 11–56 cm below the cap. Use luma blurred by 1.12 pixels minus 4.8 pixels at scan resolution. These marks informed the tracing, so the comparison tests placement, not independent historical accuracy.

| Window half | Before r 52 / 53 | Revised r 52 / 53 | Dash minus gap 52 / 53 | Before → revised |
|---|---:|---:|---:|---:|
| Left | .017 / .030 | .204 / .349 | 5.95 / 9.84 | .09 → 10.64 |
| Right | −.029 / −.026 | .483 / .500 | 13.35 / 8.81 | −.11 → 10.76 |

The upper strip still has less fine variation than the archive. The revised model has local standard deviations 2.22 and 2.15 against 3.52–4.06, which includes grain. The lower right dot appears rather blunt. The end reeds are darker and more conspicuous than in either scan. Their projection, colour and count deserve a separate check. Neither the broader upper decoration nor the bright dots imply a broad metallic relief. See [period accounts](M79-plaster.md) for limitations.

From the repository root, use native crops produced with the normal raw comparison tool.

```sh
.venv/bin/python tools/pomoneGold.py
node --test tests/pomoneGlazing.test.mjs
.venv/bin/python research/pomone-drum-paint.py "$BEFORE/A47152S-drum.png" "$AFTER/A47152S-drum.png"
```

The 128 × 68 drawing uses B at (448,532) in the existing tile. The side margins repeat the opposite 16 columns and the vertical margin is bare. The first-hit test checks the measured strokes, four clear intervals, both fan elevations and the margins. On its own the edit leaves the October walls and June drum byte-identical at the registered crops. The upper-left stroke is the weakest match. No alternative phases have been imposed on the other seven facets.
