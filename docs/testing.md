# Testing

Times are those of a cloud container with four processors.

## While you work

| Command                                                | Covers                                                         | Time                         |
| ------------------------------------------------------ | -------------------------------------------------------------- | ---------------------------- |
| `npx tsc --noEmit`                                     | Types                                                          | 2 s                          |
| `npm test -- britain`                                  | Unit tests whose name or imports have the word in them         | seconds                      |
| `npm test`                                             | All unit tests but the slow files                              | 3 min                        |
| `npm run test:slow -- workshop`                        | The slow files, listed in [tools/test.mjs](../tools/test.mjs)  | up to 10 min                 |
| `npm run check:own`                                    | Baked files, sources, statues, notes, links between the guides | 1 to 2 min                   |
| `npm run photos -- A45530 --size=1400`                 | One photograph beside the scene, in `.test/match-scores`       | 6 min the first time, then 2 |
| `node tools/closeups.mjs .test/around A46160 --around` | The same from six places                                       | a few min                    |

Test what the change touches, once. The whole set runs when branches are joined and on the pull request.

## Which test for which change

| Changed                                                               | Run                                                                                                   |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| A building or garden                                                  | `npm test -- <place>`, `npm run test:geometry`, `closeups.mjs --around`                               |
| A shape built by a worker                                             | `npm run check:ready`: the ready-made shapes are those the builders make                              |
| `src/marquetry`                                                       | `npm test -- marquetry`, `npm run test:renderer`, `npm run test:renderer -- hard`                     |
| `reflections.ts`, `glass.ts`, `water.ts`, `river.ts`, `plainLight.ts` | `npm test -- reflections`, `npm run test:mirrors`                                                     |
| `src/renderer`, shaders                                               | `npm run test:renderer`, `node tools/pictures.mjs`, then pictures and times on the Mac mini           |
| Interface                                                             | `npm run build && npm run test:browser -- --quick` (1 min), `-- --touch`, `-- --archive`, `-- --tour` |
| Loading, files of the build                                           | `npm run build && node tests/stale.mjs`: as somebody who still has the last release's files           |
| The pictures one looks about in while the fair is built               | `node tests/firstLook.mjs`: before their distances have come                                          |
| Light or a baked file                                                 | `npm run bake -- <name>`, `npm run check:assets`                                                      |
| A guide or a command                                                  | `node tools/docs.mjs`                                                                                 |
| Tools of the release                                                  | `npm run join` on a branch of your own                                                                |

## Before a release

The [gate](gate.md) says whether a version may go live: something better, nothing worse than chance explains.

| Command                      | Covers                                                                           |
| ---------------------------- | -------------------------------------------------------------------------------- |
| `npm run join -- <branches>` | Merges, runs every test, makes again what no longer fits                         |
| `npm run check`              | All that a pull request checks, without merging                                  |
| `npm run check:drawn`        | On the Mac mini: walks the fair, tries the workers and what happens without them |
| `npm run perf:check`         | Estimated frame time against main ([guide](performance.md))                      |
| `npm run bench`              | Speed and closeness to full detail ([guide](bench.md))                           |

GitHub runs the unit tests in two halves, `test:geometry`, `check:assets` and `check:ready` for each pull request ([pages.yml](../.github/workflows/pages.yml)).

## Drawing in a cloud container

Set `CHROME=/opt/pw-browsers/chromium`. The first run takes some six minutes, the next about two, because a browser stays open with its shaders ready. It ends after half an hour without work. Before a bake or another heavy job, end it with `node tools/stage.mjs --stop`. The whole fair needs most of 16 GB, so run one such thing at a time.

## Special tools

| Tool                                                | Use                                                                                                      |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `npm run repro -- '<link>'`                         | Opens the scene at a reported view and saves it to `.test/repro`. `--open` leaves it open                |
| `node tools/whatIs.mjs`                             | What a picture shows at a pixel, and whose it is                                                         |
| `node tools/entrances.mjs`                          | Which places can be entered on foot                                                                      |
| `node tools/restless.mjs`, `node tests/flicker.mjs` | What flickers when a visitor moves                                                                       |
| `node tests/orbs.mjs`                               | Every photograph's sphere can be seen, in the real scene (8 min)                                         |
| `node tests/walk.mjs [part]`                        | Walks a route and compares pictures                                                                      |
| `node tools/blind.mjs`                              | Lays out pictures for a blind judge                                                                      |
| `node tests/finish.mjs`                             | Draws every effect of the finish on a small scene, in WebGL and WebGPU                                   |
| `node tools/besideWalk.mjs`                         | Draws the walk with a photograph's frame, for [the judge of old against new](critique/walk-beside.md)    |
| `node tools/shapesTouched.mjs <branch>`             | Files with which a branch may change the sky light                                                       |
| `node tools/shapeCount.mjs`                         | Triangles in view at four places beside what is live, without a card, before shapes change (2 min)       |
| `node tools/shapeView.mjs`                          | Shapes from any spot, whole and as simple as the page takes them, and which differ. No card (1 to 4 min) |
| `node tools/loadTime.mjs`, `node tools/opening.mjs` | Stages of the opening                                                                                    |
| `node tests/marquetry/calls.mjs`                    | What our own code costs in a frame of many draws                                                         |
| `node tests/marquetry/shown.mjs`                    | The count of what shows at the gate finds what a wall hides, and changes no dot (1 min)                  |
| `node tests/marquetry/opens.mjs`                    | The first pictures of a scene draw only what shows, as all later ones do                                 |
| `node tests/marquetry/keptBlocks.mjs`               | Pictures packed on one visit come packed on the next (1 min)                                             |
| `python3 tools/light/leaks.py --check`              | Stored light that leaks through walls                                                                    |

**Pages without Marquetry:** a page under development, and a build without `MARQUETRY=1`, draw everything whole with three.js on WebGL, except trees, of which each takes one level by its distance (`src/marquetry/plain.ts`). This is for machines without a graphics card. No visitor gets it, so it needs no speed and shows nothing of how the site draws. Add `?gpu&core=new` for the visitor's way.

**The page rests while nobody looks at it.** One that Playwright drives goes on. Any other that is measured behind another window needs `?awake` before the `#` of its address.

**A crash somebody reports:** ask for `log.html` of the site, opened in the same browser. It holds the last six visits there, with the reason why the card was lost and the frame rate at each place, slowest first ([src/app/logbook.ts](../src/app/logbook.ts)).

## A build for a trial

`LIBRARY=near npx vite build` takes ten seconds and not five minutes after a change in `src/marquetry` alone. That code draws shapes and makes none, so the ready-made ones from the build before are taken (`fitting` in `tools/shapes.mjs`). A site is always built without it.
