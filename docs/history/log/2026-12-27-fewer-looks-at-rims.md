# Fewer looks at the rims of shadows

27 December 2026 · Renderer · `sunShadow` in `src/renderer/shadow.ts`

The sun's shadow is the largest known share of the finishes: 6 of 21 ms at Moser's garden at rest, 4.9 of them at rims, where light and shade lie within a hand's breadth of each other (Mac mini, `parts.mjs --sun`). Such a dot asked the map 16 to 60 times.

- **How far off is what throws the shade?** Twelve looks asked that, in three rings: does anything stand 1, 3 or 7 m towards the sun? The small map (`shadowSteps.ts`) has just told how near to the sun anything in this block comes. Where that is closer by than the ring asks, the ring is empty without a look. Same picture to the last bit; in the test scene this saves a third of the rims at least one ring.
- **Narrow soft rims.** The disc was laid over the corners between the map's dots, and each look there reads the four dots around it, so each dot was read four times. `textureGather` hands over four dots at once, each with a weight of its own: about a third as many looks. 5 of 256,000 dots differ. Wide discs read each dot once already and stay.
- **Every look names the full map** (`textureLod`). Before, the card worked out from the slope between dots which of the map's steps to read, for each look.

WebGL has no such single looks, so there all stays as it was.

## Did not help

- Asking the small map once more after the rings, when it is known how few dots count: it told no more than before in all but 116 of 92,000 rims.

## Open

- The time on the Mac mini. Without a build: `newText.json` with `parts.mjs --sun --trials='new text'` lays this change on the live page.
