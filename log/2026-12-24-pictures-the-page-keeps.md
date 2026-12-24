# The shade of the ground was kept twice

24 December 2026, `src/renderer/floor.ts`

## Worked

- The picture of the ground's shade is 134 MB once unpacked. The card got its copy and the page
  kept its own for good. It lets go of it now as soon as the card has it, as all other pictures
  already did. In the built fair, drawn in software, the page takes 2,097 to 2,109 MB from 130
  to 160 seconds after it is opened, against 2,246 to 2,250 before.
- `tools/pageMemory.js` names the worker a list came from, and the way to it.

## Did not work

- `layouts` in `src/renderer/alike.ts` asks for a list also where the shape's own numbers had stayed
  behind, and throws it away at once. Without that the page holds just as much afterwards.
- Emptying the list that another was rewritten from, once all is joined: not a byte less.

## Open

- 253 MB of the lists that helpers unpacked are still held by shapes that are not in the scene, most of
  them plants and carvings. Counted with only 1,200 of 9,100 shapes in the library, so it may be much
  less in a site built whole. Count there first: `pageMemory(25)`.
- While the fair is put together the page takes about 7 GB for half a minute, of which 4 GB are
  lists of numbers. After it they are down to 1.8.
