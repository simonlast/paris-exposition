# Light, sky and tone · 21 December 2026

Before on the left, after on the right.

![Bridge street, arch, forecourt and Primavera](light/walk.jpg)
![Comparison plates 11 to 18 after the change](light/plates.jpg)

- Bounced light is traced offline and stored in `src/baked/bounce.bin`. After geometry
  or colours change, run `CHROME_PATH=... node tools/bounce.mjs`, then
  `python3 tools/bounce.py 160` (needs numpy and embreex).
- The volume stops at the esplanade. The Cours-la-Reine keeps the older ambient.
- Italy and Tourisme have an estimated 9:12 UTC morning sun.
- Cost against main at 640 × 400 in software rendering: draw calls and
  triangles unchanged. Frame time rose 21% (street), 14% (arch) and
  34% (forecourt), from 6 to 15 frames each. This is not a GPU timing.
- M5 baseline before this change, walking the street view at 1536 × 1152 with
  the GPU finished each frame: 14.0 ms median, 21.6 ms p95.
- Open: the sky toward the sun is still flat, and the deepest shade under the
  arches may be too dark.
