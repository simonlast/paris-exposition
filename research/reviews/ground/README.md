# Ground · 21 December 2026

Each picture shows M95 on the left and the new ground on the right, from the same walking camera.

![Main avenue](garden.jpg)
![Forecourt](fore.jpg)
![Kerb and gutter](foredown.jpg)
![Bridge](bridge.jpg)

- Road edges come from [Plumet's general plan](https://cdm17210.contentdm.oclc.org/digital/collection/steedman/id/145) at 0.47 m per pixel, so expect errors near one metre. The fork at the south end and the oval round the Sèvres garden are included.
- Surface tones, tyre tracks and damp patches are estimates from A45486, A47957S, A45561S and A47096S.
- Drawing cost against main at 8af708a, in a software renderer at 1280 × 800. Texture storage rose from 318 to 322 MB. This is not an M5 frame rate, which has not been measured since the change.

| View | Frame, main | Frame, new | Draw calls | Million triangles |
| --- | --- | --- | --- | --- |
| Bridge | 5.3 s | 6.3 s | 788 → 792 | 4.05 → 4.09 |
| Forecourt | 1.7 s | 2.9 s | 421 → 425 | 1.41 → 1.64 |
| Avenue | 1.4 s | 2.8 s | 143 → 146 | 0.49 → 0.71 |
| Down at gravel | 0.6 s | 3.2 s | 10 → 13 | 0.06 → 0.28 |
| North square | 1.9 s | 2.9 s | 119 → 123 | 0.59 → 0.82 |

- The baked shop reflections still show the previous pavement.
