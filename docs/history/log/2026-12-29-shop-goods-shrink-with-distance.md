# The pictures of shop goods shrink with distance

29 December 2026 · Keep nearby detail loaded while turning

Ten shops of the bridge kept their picture of 2048 x 2048 dots in full on the card, however far away one was: 22 MB each, about 235 MB in all, counted on the live page at the entrance. A picture may only shrink if the page can tell how each finish reads it, and the cloth, velvet and silk in these windows asked the card for the size of the picture, to lay one yarn on each of its dots. So nothing could be told, and the picture stayed whole (`whole` in `src/renderer/keep.ts`).

Now the yarns go by the size at which the prints were drawn. They are the same as before, and stay the same while a smaller picture lies on the card. The test in `reads.test.mjs` asks every kind of goods how it reads its picture, and failed for cloth before.

The text of the shaders changed, so the shaders of the whole fair have to be written anew on the Mac mini.
