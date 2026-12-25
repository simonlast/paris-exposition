# Paris 1925

A walkable reconstruction of the 1925 Paris exposition in Three.js. It should look real, not like a 3D model, at 60 frames per second on the Mac mini.

> Remember, the end goal with our comparisons is that each one is accurate, but also incredibly beautiful and detailed. It should be like, wow, okay, this looks like it might have looked at the most beautiful day, at that time.
>
> Simon, 22 December 2026

## Where things are

| Folder | Holds | Rules |
|---|---|---|
| `src/` | The site | [src/CLAUDE.md](src/CLAUDE.md), and one more each in `places`, `renderer` and `marquetry` |
| `tools/` | Build, bakes, photo comparisons, speed, publishing | [tools/CLAUDE.md](tools/CLAUDE.md) |
| `tests/` | Unit tests, and tests that draw | [tests/CLAUDE.md](tests/CLAUDE.md) |
| `docs/` | [How we work](docs/README.md), a page per place, crafts, critique | [docs/CLAUDE.md](docs/CLAUDE.md) |
| `notes/` | [One note per photograph](notes/README.md): why it looks as it does | |
| `research/` | [Sources](research/sources/README.md) and measurements | |

## Rules everywhere

- **Photographs first.** Find the 1925 photograph that shows the thing, put it beside your render, and name what still differs.
- **Don't make things up.** With evidence, build it faithfully. Without, leave it out: close the door, leave out the painting. If a gap would break the illusion, continue what is known in the plainest way and record it as inferred. [In full](docs/looking.md#dont-make-things-up). No AI upscaling that invents detail.
- **Never remove visible detail for speed.** Save on what can't be seen.
- Nothing looks wet except fountains, basins and the river.
- No people in the scene. Statues, furniture and plants are fine.
- Keep the interface minimal: no new buttons, labels, captions or instructions.
- This repository is public. Leave out anything personal, and do not publish [link-only sources](research/sources/README.md).

## Every piece of work

1. See whether another branch has it: `git fetch origin && git log --remotes --oneline -5 -- <file>`.
2. Read the CLAUDE.md of the folder, the page of the [place](docs/README.md#places) or [craft](docs/crafts/README.md), and search what was tried: `grep -ril <word> docs notes research`.
3. Do the work yourself. No subagents, except critics and blind judges: they see only the pictures and the brief, and try to prove that the scene is fake.
4. Look at your own render, close up and [from every side](docs/looking.md#from-every-side).
5. Check: `npx tsc --noEmit`, `npm test -- <area>`, `npm run check:own`.
6. Hand it over or [publish it](docs/publishing.md), and move on. Simon never has to test, approve or run anything.

## Commands

| Command | Use |
|---|---|
| `npm run dev` | The scene on a local server |
| `npm test -- britain` | Unit tests of an area. Without a word all but the slow ones, `test:slow` has those |
| `npm run check:own` | Before you hand over: baked files, sources, guides |
| `npm run photos -- A45530 --size=1400` | Draw a photo comparison to `.test/match-scores` |
| `npm run bake` | Lists every baked file; with a name, makes it again |
| `npm run join -- <branch>` | Merge main and finished branches, check, remake what no longer fits |

[All tests and commands, and how long they take](docs/testing.md). In a cloud container set `CHROME=/opt/pw-browsers/chromium`.
