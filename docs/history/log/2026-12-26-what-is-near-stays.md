# What is near stays, whichever way one looks

26 December 2026 · Draw extreme detail everywhere efficiently

> when i look at a place, then click and drag to turn the view without moving, then drag back to where i was, it de loads and then reloads the full detail. this should never happen. the stuff near you should always stay loaded so you can freely look around
>
> Simon, 26 December 2026

The Mac mini repeated it on 55.6: at Moser's garden the hedge turned into shards 0.2 s after turning back, for half a second. The card's room for shapes, 1 GB, was full before anyone turned (1,073 of 1,074 MB). So whatever the other side needed pushed out what one had just looked at. What had been out of view for some four seconds went like anything else, and 45 MB of outlines went and came with each turn.

- **Twice the room**, 2 GB, on a computer with 8 GB of memory or more. The picture that holds the shapes is 8,192 dots wide now (`across` in `src/marquetry/sheet.ts`). As high as it may be, it was full with 1 GB before, whatever `renderProbe.room` said.
- **What one would miss on turning round goes last.** The card tells it for all sides (`round` in `chooser.ts`), and it held only for what stood around at the coarseness there was room for. Now what is hardly missed goes first, then outlines and what is plainly missed, and only then the rest (`stays` in `store.ts`).
- What does leave comes back from memory in the same picture ([the place one left](2026-12-26-the-place-one-left.md)).
- With room to spare, what stands around comes as fine as what is in view while one stands still. That was so before, but there never was any room to spare.

Not seen on the Mac mini yet, nor what it costs in memory there. All programs that read shapes have a new text, so their file has to be made anew.
