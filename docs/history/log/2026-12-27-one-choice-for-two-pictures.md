27 December 2026 · Keep nearby detail loaded while turning

## Found

Some 10 ms of a picture in motion at Moser don't follow the number of dots. About half of that is choosing: which chunks and pieces of 2.7 million pairs are in view, near enough and not hidden, anew for every picture. In flight choosing took 5.6 ms. At rest one choice serves for 30 pictures. In motion it served for one, although hardly anything changes in a sixtieth of a second.

## Changed

While the eye moves a choice serves for the next picture too (`src/marquetry/serves.ts`, `choose` in `chooser.ts`).

- It is made for a view that is wider by as much as the eye turned since the picture before, and a third more, only to the side it turns to. The next picture takes it only if its whole view lies inside. Whoever turns back, leaps or turns by some 12 degrees a picture gets a choice of their own.
- What was left out as hidden is looked at again in every picture, as before. So whatever comes out from behind something is there at once.
- As soon as anything new is on the way to the card, or something appears or goes, it is chosen anew.
- `renderProbe.serves = 0` is the way of before, in the same build. 2 lets a choice serve for three pictures. No shader is another.

## Proof

- Motion test: "a random way" 0 of 301 pictures wrong, "the window changes on the way" 0 of 81. A second random way (`--seed=2`), on which files come late, had 19 of 301 wrong pictures before and has 11 now; with a choice for three pictures one more at frame 277.
- Moser's plants in software, against the same pictures with nothing remembered and all chosen anew. Mean error of 255, dots off by more than 24:

|                          | before    | for two   | for three |
| ------------------------ | --------- | --------- | --------- |
| walking and turning      | 0.29, 281 | 0.16, 115 | 0.11, 77  |
| turning, 0.7 degrees     | 0.21, 383 | 0.13, 211 | 0.10, 146 |
| to the side, turning 1.5 | 0.35, 689 | 0.18, 352 |           |

It comes nearer to the true picture because what was hidden and shows now is drawn whole while a choice is used again. Not more triangles are drawn (480 for 478 thousand).

On the live page, walking at Moser, about 24 of 35 choices had nothing new to send, turning 45 of 97. That was in a container with 10 pictures a second, where more is new in each than on a Mac.

## Open

- Times on the Mac mini. Every second picture is some 4 ms shorter, not each. One picture may wait at the card, which evens that out, but it has to be seen.
- New shapes that arrive could wait for the next choice too, if nothing they replace is written over meanwhile.
