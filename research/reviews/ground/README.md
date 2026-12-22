# Ground · 21 December 2026

Each picture shows M95 on the left and the new ground on the right, from the same walking camera.

![Main avenue](garden.jpg)
![Forecourt](fore.jpg)
![Kerb and gutter](foredown.jpg)
![Bridge](bridge.jpg)

- Road edges come from [Plumet's general plan](https://cdm17210.contentdm.oclc.org/digital/collection/steedman/id/145) at 0.47 m per pixel, so expect errors near one metre. The fork at the south end and the oval round the Sèvres garden are included.
- Surface tones, tyre tracks and damp patches are estimates from A45486, A47957S, A45561S and A47096S.
- Drawing cost against main at 8af708a, in a software renderer at 1280 × 800. Texture storage rose from 318 to 322 MB. This is not an M5 frame rate, which has not been measured since the change.

| View           | Frame, main | Frame, new | Draw calls | Million triangles |
| -------------- | ----------- | ---------- | ---------- | ----------------- |
| Bridge         | 5.3 s       | 6.3 s      | 788 → 792  | 4.05 → 4.09       |
| Forecourt      | 1.7 s       | 2.9 s      | 421 → 425  | 1.41 → 1.64       |
| Avenue         | 1.4 s       | 2.8 s      | 143 → 146  | 0.49 → 0.71       |
| Down at gravel | 0.6 s       | 3.2 s      | 10 → 13    | 0.06 → 0.28       |
| North square   | 1.9 s       | 2.9 s      | 119 → 123  | 0.59 → 0.82       |

- The baked shop reflections still show the previous pavement.

## Against the photographs

Photograph, ground before this pass, ground after it, from the same registered camera.

![A47154, A47967S, A45534 and A45590](photos.jpg)

| Road brightness over the wall beside it | Photograph | Before | After |
| --------------------------------------- | ---------- | ------ | ----- |
| A47154, bridge                          | 0.99       | 0.63   | 1.11  |
| A45534, north square                    | 1.01       | 0.58   | 0.72  |

- Dry roads were about as pale as the pavements. A45486, A45494 and A47967S agree. The asphalt now carries a skin of dust, torn in streaks along the traffic as in A45486 and A47957S.
- A45525 and A47136S show the north square dark. They look wet, so they do not set the dry tone.
- The Clichy court was paved in scored slabs (A45590, A45570, A45499S), not gravel. Slab size, half a metre, is estimated by eye. The stone threshold across the court and the wide puddle by the lawn are missing.
- A47967S has a different sun from the scene, so its road stays in shadow here.
- The south apron keeps its setts, now pale and about 14 cm across as in A45561S. The avenue wears through along its crown (A45486, A47957S).
- Still open: rounded kerbed islands under the lamps (A45534) and the pale paths beside the lawn (A47096S).
- `npm run perf:check` against main: esplanade 22.5 to 18.9 ms, garden 19.4 to 16.6, avenue 18.6 to 17.0, the rest level or better. These are estimates for the M5, not measurements.
