28 December 2026 · Keep nearby detail loaded while turning

## Found

A film of the live 55.43 on the Mac mini: whoever stops in Moser's garden sees the front basin and the channel with the pale, soft reflection of the walk until 1.6 s, and then for 0.4 s how the clear, darker one with leaves fades in.

The true mirror of each pool was drawn in 16 parts, one a picture, and three pools can be in view. With ten pictures to fade in that makes up to 68 pictures, and at rest, where all dots are drawn, each takes some 30 to 40 ms.

## Changed

The first pool comes in 8 parts and each further one in 4, so three take 16 pictures in place of 48 (`calmParts` in `src/renderer/around.ts`). If one of these takes longer than 70 ms, the next pool has twice as many parts. It fades in with 5 pictures.

What the mirror shows is the same. Whoever turns on the spot keeps it, as before.

## Open

The time from the stop to the clear mirror on the Mac mini, which should fall from about 2 s to under 1, and how long single pictures take meanwhile.
