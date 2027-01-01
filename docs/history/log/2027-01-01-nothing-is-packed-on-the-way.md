# Nothing is packed on the way

The card packs surface pictures in blocks, which takes a quarter of the room (`src/renderer/packAway.ts`). In the calm fair all of them come right behind the door, 2 GB unpacked, and from 0.5 GB on the card packed some beside every picture of a walk. The Mac mini measured 1.4 ms for that rising and 2.7 ms in flight, for the first half minute of a first visit. It was half of what was still missing there.

Now nothing is packed while somebody moves (`unpacked` in `calm.ts`), and whoever stands still for .7 s leaves it the time, instead of 20 s before (`rests`). A picture that is late still stops it at once. The price: whoever never stands still keeps up to 1.5 GB more until they do. A second visit has the packed ones from the browser and packs nothing.
