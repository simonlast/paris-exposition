# The comparison tools draw as the site does, on a Mac

The site draws with Marquetry since release 42, but close-ups, scores and trial cameras still used the way before it. So a critic could pass what no visitor sees.

## Worked

- `openStage({ asSite: true })` in `tools/stage.mjs` opens the scene with Marquetry when the tool is called with `--gpu`. `closeups`, `matchScore` and `locate` use it. `--old` draws in the way before.
- `locate` opens the scene through `openStage` like the others.
- The browser that stays open between runs is only for the way before, as it keeps WebGL programs. So each run on a Mac opens the scene anew.
- Checked in a container, in the way before: a score of A45530 (72), its close-ups from every side, and one trial camera. The first took nine minutes in a new browser, the trial camera two and a half in the one kept open.

## Did not work

- **The same by default in a container.** The fair opens there in six minutes. After that A45530 at 600 points was not done in nine minutes more, nor its first step in eight. A photograph asks for the finest detail everywhere, and the bare drawing that finds what shows runs with four samples a dot on one thread. The way before takes some minutes, so it stays the default there, and `--new` asks for the other.
- What draws with a graphics card has not been tried with these tools yet: that needs the Mac mini.
