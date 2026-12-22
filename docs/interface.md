# Interface

As little as possible. Simon asked for no captions, labels, buttons or instructions, so do not add them back. Credits and licences appear only inside an opened photograph.

- Rising from the ground leads into the air and on to the view of the whole site. Sinking leads back to walking. The view should not turn on the way.
- There is no map page. The highest point (`summit` in `src/flight.ts`) shows the whole site, and old map links open there.
- `npm run test:flicker` draws the climb frame by frame and fails if surfaces fight or switch. Aloft, the near plane must rise with the eye, or distant surfaces lose their depth.
- Every photo orb opens the same viewer: photograph on the left, scene on the right.
- Visits start on foot in front of the Porte d'Honneur.
- The address bar always holds the current view, in place of a share button. Old links must keep working.
- `npm run check:quick` tests every control in about a minute. `tests/photoOrbs.test.mjs` checks that every orb can be seen. `tests/orbs.mjs` does so in the real scene and takes more than eight minutes in a container.

Simon's comments on the last release are in [FEEDBACK.md](../FEEDBACK.md), rows R18 to R20.
