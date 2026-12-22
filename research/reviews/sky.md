# Sky · 22 December 2026

![West, north, east and south in the evening walk](sky/directions.jpg)
![A73764X beside the same view](sky/A73764X.jpg)

- [skyPlate.py](../../tools/skyPlate.py) packs two CC0 scans from Poly Haven into `public/bridge/skies.jpg`: [Sunflowers](https://polyhaven.com/a/sunflowers_puresky) for the fair evening and [Kloofendal Overcast](https://polyhaven.com/a/kloofendal_overcast_puresky) for the photographs. Values are stored on a curve that keeps radiance up to 14, where the old plate clipped at 1.
- The overcast scan replaces a flat veil. It takes over from haze 0.03 to 0.4 and its glow follows the sun of each photograph.
- Light from the clear sky on level ground stays within 1% of the former sky in each channel (1.08, 1.33, 1.53 against 1.07, 1.32, 1.52), estimated outside the renderer. The traced bounce need not change for the sky.
- The reflection probe keeps its former mean but now has highlights around the sun.

Median sky values in matching patches, sRGB:

| Plate | Photograph | Scene |
| --- | --- | --- |
| A73764X | 198, 200, 215 | 199, 200, 208 |
| 751 | 221, 221, 221 | 218, 224, 231 |
| A45530 | 227, 221, 212 | 229, 230, 235 |
| A45587S | 246, 241, 228 | 250, 250, 251 |
| A45534 | 187, 189, 194 | 246, 246, 246 |

The overcast level was set on A73764X. The others are checks. A45534 is far too bright at its present exposure in `parisLight.ts`.

Both scans are modern skies elsewhere. They stand in for the weather, which is not recorded for these exposures.
