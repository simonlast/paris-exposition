# Walk and Mac timing of release 17

22 December 2026 · Sources and record

175 views judged by four fresh critics. The [walk](../../critique/walk.md) has 43 open finds. The timing is of release 17.1 (`ad60bb50`), against release 16 (`bca8e8dd`) on the same kind of hosted Mac.

## Worked

- The new renderer pays off. The time measured on the hosted Mac fell in eight of ten views, by 12 to 47 %, and held in the other two. Draw calls fell by 34 to 92 %.

| View | 16 | 17.1 | Draw calls |
|---|---:|---:|---:|
| redfern | 61 ms | 32 ms | 797 → 162 |
| river | 116 ms | 66 ms | 1632 → 723 |
| garden | 74 ms | 44 ms | 1864 → 143 |
| cours | 146 ms | 86 ms | 1869 → 517 |
| avenue | 83 ms | 55 ms | 1242 → 483 |
| map | 196 ms | 136 ms | 3586 → 861 |
| esplanade | 66 ms | 50 ms | 840 → 132 |
| delza | 48 ms | 42 ms | 420 → 241 |
| crossing | 51 ms | 53 ms | 380 → 208 |
| gallery | 27 ms | 27 ms | 102 → 67 |

- Bristles on snow, the bare oval by the Grand Palais and the board across the western path are gone.

## Open

- The check still fails. Its estimate for the M5 is over 28 ms in esplanade (65), gallery (46), garden (43), crossing (37) and delza (32). Two runs of the same scene can differ by 30 %.
- Textures take 1,642 MB, over the limit of 1,200. The scene opens in 18 s on that machine, 13 times as long as the first milestone.
- The dark groves with their pale trunks were named by the critics again and look worse than in release 15.
- The flicker sweep waits for a hosted Mac.
