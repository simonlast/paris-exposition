# Plants within arm's reach grow after opening

22 December 2026 · Loading

## Worked

- The finest form of each plant serves only within one to four metres, yet they are a sixth of all triangles. The site now opens without them. Two workers grow them once the first picture is drawn (`later` in `src/workshop/jobs.ts`).
- Until then the next lighter plant stands there, as it does a step further away. A bed takes its finest plants only while nobody stands close to it, or when the visitor lands beside it in one leap (`Close.take` in `src/bedding.ts`), so nothing changes in sight.
- Shapes sent before opening went from 1,390 to 1,126 MB. The first picture and five beds from a metre or two away are the same as before.
- Photo tools, tests and bakes ask for a world without an opening view and still wait for every plant.

## Did not work

- Compiling the shaders from the first second, in a context of their own. On a hosted Mac, with every shader new to it, the first picture came after 116 instead of 117 seconds and 100 instead of 94: compiling took the cores that building needs. `node tools/earlyShaders.mjs` repeats the test.
- Compiling only what the opening view shows. It uses 101 of the 136 programs made ready for it. Leaving out what stands behind buildings spared 4, and of the 31 others only 8 are large. Fewer programs are the way.
- Tighter packing of the ready-made shapes. Stronger zipping saves a tenth, and only a tenth of the corners occur twice.

## Open

- From the gate, 3 of 33 million triangles are hidden in every direction, and 10 million more belong to things under 15 pixels wide. Most of those are goods in the bridge shops. They could follow after opening, but only with something in their place for a visitor who flies there at once.
- The new opening time on a Mac. Hosted Macs were not to be had this evening.
