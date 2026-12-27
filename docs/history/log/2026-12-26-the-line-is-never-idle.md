# The pictures of the first view come beside its shapes

26 December 2026 · Open the scene faster as detail grows

- **Read** from the Mac mini's list of a first visit (55.14's successor 08b421e8e, 100 Mbit/s): 152 MB come before the first picture is drawn, after 13.5 s. In seconds 4, 7, 10 and 12 only
  7 to 10 MB came where the line takes 12.5. That is about 1.2 s in all.
- The longest of these gaps: the file of the first view, 34 MB, comes at 8.7 MB a second when it is alone. 12 MB of pictures, which the door waits for as well, were asked for only
  after 11.3 s, when the file was nearly through. They were kept back so that shapes go first, and that made sense while the door opened without them.
- **Now** they are asked for as soon as the file has said what is in it, after about 9 s, and the file no longer waits for them either.
- Expected: up to 0.8 s, more if the file grows.

## What the mini found, and what changed

- **55.16 opened after 20.0 and 21.4 s,** no sooner than without. The pictures were there by 11 s in place of 13, but the first picture had only ever waited for the shapes because its pictures did. So it was
  drawn without them, the eye asked for 84 MB piece by piece, and the file of the first view, beside all that, was through only after 19 s in place of 13.
- **Now** the first picture waits for that file itself (`filed` in `src/app/world.ts`). Whoever wants to go still waits 2.5 s at most.
- **All trees flashed pale** as the door of 55.16 opened, for 0.3 s. The light on the leaves is only asked for behind the first view's file, so it came after the door. It comes in time now,
  and the door waits for it as well, within the 6 s that it may wait for shadows.
- The list from three windows is only 5 % longer than from one. So the window isn't what makes the eye ask for pieces beside the file; that is still open.
- **What the eye asks for beside the file,** 43 MB on the line and about 4 s, are mostly pieces that no list names. Read from the mini's requests: they stand straight ahead, 350 to 900 m away. When
  the list is made they count as hidden behind nearer things, and when a visitor arrives as seen. That this is because less is known at first of what hides what is a guess.
- So the list is **made in two rounds** (`tools/makeFirst.mjs`). The second opens the scene with the file of the first, as a visitor does, and adds what is missed on the way to the door. Not yet timed.
- `tools/makeFirst.mjs` gives up after three minutes. It had waited for the very list that it was making.

## Looked at and left

- **Tighter packing.** Brotli at its best saves 1 % on the trees, zstd at 19 saves 3 % on the heads of all shapes. The browser unpacks neither by itself.
- **A rougher first view,** 3 in place of 2 times what anyone sees: 15 % fewer pieces, 5 MB. Not worth a coarser picture.
- **The trees' file,** 10 MB: a walk reads all of it, leaf by leaf.
- **The stored light of the whole fair,** 8.6 MB: the third nearest the gate and a coarse rest would save about 4 MB, 0.3 s, but the light on far walls would change behind the open door.
