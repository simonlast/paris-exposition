# Full pictures come in the order in which one looks at them

26 December 2026 · Draw extreme detail everywhere efficiently

Simon walked and zoomed about on release 54.2 and found it "very low res" and that it "takes way too long to load up". Surfaces open with small versions of their pictures, 256 dots long. Read in the code, not measured: some 370 of the fair's pictures are 1,024 dots long or more, 3 GB once unpacked, and all full ones went to the card one after the other, 4 MB a frame and at most one picture in each. That takes 14 s at 60 frames a second and twice that at 30. The order was that in which they had been noticed, so what one looked at stood behind all that one had passed before.

- `src/renderer/inTurn.ts`: twelve are under way at a time. What is in view goes first, by how much it lacks, then the end of a flight. The order is judged anew every few frames, and what is out of reach by now goes back.
- Small pictures share a frame. While the eye rests, and for a second and a half after a leap, a frame may send 12 MB instead of 4.
- Pictures that come back after they had made room are fetched 16 at a time instead of 6, and the next look follows as soon as one has come.
- Right after a leap they appear at once. Elsewhere they still sharpen gently, against flicker.

Not yet timed on the Mac mini. Next: pictures that a build has packed for the card, which need no unpacking and a quarter of the bytes on the way to it.
