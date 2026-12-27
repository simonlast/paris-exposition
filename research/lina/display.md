# Lina Mouton, the display

## Source

The autochrome [A47154](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-lina-mouton-couture-specialite-robes-de-jeunes-filles/617a7a42cf8b8968b337a5d2), Auguste Léon, 5 October 1925, is the only picture of this window with its stock. Use the 2560 × 1900 scan in `public/photos/full`, x 2060 to 2420, y 1140 to 1520. Its title gives the trade: couture, a specialist in dresses for young girls. The window is 360 pixels wide. Take out the grain with a non-local mean filter (strength 7 for light, 12 for colour), stretch the tones and enlarge five times, and the four figures come out clearly.

[Humberto Huergo Cardoso, Fig. 11](https://www.arteyciudad.com/revista/ayc/article/download/una-breve-historia-del-escaparate-madrileno-moderno/266#page=13) reproduces plate 5 of Herbst's album. It shows the same joinery with another display: one rigid figure, slim arms and feet on a low plate. It supports the front, not the stock.

## What it shows

The camera is solved, and both panes come back within 9 pixels. `plate(x, y, depth)` in `tools/storefront/lina.mjs` turns a pixel into a place in the shop. The eye is at 1.36 m above the deck of the shop, so everything on row 1319 is at that height. Feet and hems give the depth.

| Figure | Seen | Height |
|---|---|---|
| By the door | Long white dress: a bodice that falls a little over a low waist, a skirt in three or four broad folds to the ankle, sleeves that widen to the wrist, and one round ornament at the front of the waist. Net runs level from the head to the left, falls in two bands to the breast and sweeps from the left shoulder to the floor | 1.63 m |
| Behind it, left | Grey blue skirt with a dark band at the hem, dark hair | about 1.6 m |
| Middle, set back | Mauve sleeveless dress, gathered skirt with a paler flounce, both arms held off | 1.6 m |
| Right, close to the glass | A girl in rose: cap sleeves, skirt flared from a low waist with a petal hem, hands together, white stockings, auburn hair, head turned to the door and raised | 1.36 m |

A thin spray hangs above the girl, pale pink at the top and green at the lower end. A wedding or first communion dress would explain the veil. That is an inference.

## Not settled

- The bright band on row 1300 with toothed edges, and the slope above it. They cross the head of the mauve figure and are most likely a reflection. Our own glass shows the far bank and the bridge there.
- A small dark thing on the floor at the lower right corner. Left out.
- Faces, wreath, the cut of the flower, shoes, the brown hangings and the carpet are inferred. The plate only shows that the room is dark brown and its floor a lighter grey brown.

## Build

```sh
python tools/storefront/lina_prints.py
node tools/storefront/lina.mjs
node --test tests/lina.test.mjs
```

The tests cast rays from the camera of the plate at the heads, skirts, hands and veil, and compare the outline of the girl with eleven rows of the scan to 8 pixels.
