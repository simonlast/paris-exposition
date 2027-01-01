# The door counts the calm fair

1 January 2027. On a first visit the calm fair opened after 18.2 s, with the full one at 13.5. It waited 7 s for nothing but the card's programs, as it asked for all 248 before the door. Without that (`?calm=ways:0`) it opened after 11.3 s, but the gate was missing for 4.5 s and the street was black for 10.

**Cause.** A Mac counts with every build which programs show at the gate (`tools/makeFirst.mjs`), so that the door waits for those alone. It counted in the full fair, also when the calm one was built. That one draws the gate in other ways, and the list told that nobody sees them.

**Now.**

- The count opens the calm fair for its build (`CALM=1`), and so does the list of shapes and pictures for the first view.
- It goes on after the door: once all round, then 40 m into the fair, looking ahead and to both sides. What shows there the door waits for as well. What shows as one rises from there to 85 m is made first of all behind it.
- Behind the door the calm fair has one program made at a time while somebody moves, and eight while they stand. If the picture of now lacks one, up to four, that one first. It was always four, and a walk ran at 35 pictures a second meanwhile.
- `ways` in `src/renderer/calm.ts` is 0.

**Not known yet.** How many the door waits for then, and when it opens: that needs the card of a Mac.
