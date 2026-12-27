# First shadows without every picture

22 December 2026 · Loading

## Worked

- On a hosted Mac a second visit took about 21 seconds to the first picture at release 15.2 and 54 at release 19, one visit each. The first shadows had grown from 1.4 to 9.5 seconds of that.
- The shadow map of the whole site was drawn by rendering the scene for a camera that sees nothing. Shapes drawn together are never culled by three, so each of their finishes was set up for that camera, and its pictures went to the card. `src/renderer/cast.ts` now asks for shadows with a camera that sees one layer of its own, with only the sun on it.
- Counted in a container: pictures sent in that step went from 1,272 to 8 MB, and 168 pictures instead of 312 are sent before the scene opens.
- The others follow one per frame after opening (`sendPictures` in `src/renderer/prepare.ts`), so turning round does not wait for them.
- Four views before and after are the same, but for six pixels in one.

## Did not work

- The separate layer alone. The joined groups switch on every layer, so the new camera drew them all and compiled 79 programs more. They now leave out the layer of the sun.

## Open

- The time saved on a Mac is not measured yet.
- Mirrors in the shop windows are the next large step in the first picture.
