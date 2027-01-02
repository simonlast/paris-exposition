# Small pictures are no larger than the gate needs

28 December 2026 · Open the scene faster as detail grows

- Every large picture came at 256 dots before the scene was built, 7 MB in all, and now 4.6. Many fill far fewer dots of the screen from the entrance, and others are there in full before the door opens, so nobody ever saw their small version.
- The count on the Mac now also tells how often each picture could be halved for the first view (`halved` in `tools/shade/first.json`). The build makes those as small as that, down to 64 dots, and puts their 256 dots into a second file that comes right behind the door.
- Whoever walks up to such a picture gets the second version from there (`betweenOf` in `src/renderer/pictures.ts`), and the full one as before. Whoever begins elsewhere than at the gate has the second file from the start.
- Nothing looks different from the gate: the rule that decides is the one that shrinks pictures on the card. Without a count, or for a new picture, all is as before.
