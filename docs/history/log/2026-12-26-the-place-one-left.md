# The place one left stays in memory

26 December 2026 · Draw extreme detail everywhere efficiently

On a third jump to Moser's garden 520 of 580 MB had been on the card before, and at the far spot 244 of 244 (Mac mini, 55.7). The card's one picture for shapes holds 1 GB, one place takes half of it, and what stands around the next one takes the rest. A larger one is no cure: the next place would fill that too.

So what goes to the card now also stays in ordinary memory, as the packed parcel it came in. That is two to three times smaller than on the card, so 384 MB hold about the last gigabyte that went there (`recalls` in `src/marquetry/store.ts`). Whatever is asked for again goes to the card in the same picture, without a worker, the disk or the line. The one that went there longest ago goes first.

- `renderProbe.forgetful = true` turns it off.
- It costs up to 384 MB of memory. Not measured on the Mac mini yet, and neither is the time.
