# The Polish hall's light at its true height

23 December 2026 · Place: Poland, painted hall

## Worked

- The hall was raised to 5.04 m, with the lantern at 5.17 and new paint on both door walls. Its light is traced again; every other room and the open air keep theirs, byte for byte.
- One room can be traced on a machine with 16 GB, also when the kept bake in the shared folder is missing. The last raw passes in `.test/bounce` serve if `rooms` still has the same slices.

## Did not work

- `tools/bounce.py --new` compares the whole scene first, and ran out of memory at 157 million triangles against an empty record. A room that is named needs no comparison.
