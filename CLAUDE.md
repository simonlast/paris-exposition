# Paris 1925

A walkable reconstruction of the 1925 Paris exposition in Three.js. The goal is that it looks real, not like a 3D model, at a steady 30 frames per second on an M5 Mac.

> Remember, the end goal with our comparisons is that each one is accurate, but also incredibly beautiful and detailed. It should be like, wow, okay, this looks like it might have looked at the most beautiful day, at that time.
>
> Simon, 22 December 2026

**Don't make things up** (Simon, 22 December 2026):

1. Where there is evidence, build it as faithfully as you can.
2. Where there is none and it can be left out without breaking the illusion, leave it out. Close the door. Leave out the painting.
3. Where leaving it out would break the illusion, continue what is known in the plainest way, such as the pattern of the front on a back nobody photographed. Add no new features, ornament or art, and record it as inferred.

Read these before you start. They are short.

1. [How we work](docs/README.md): the steps for every piece of work, who owns what, and what Simon keeps noticing.
2. [Expert areas](crafts/README.md), if you make a statue, carving, painting, garment, shop display, tree or garden. Use the best method there.
3. [The page for the place](docs/README.md#places) you are changing. It lists settled positions, traps and what is open.
4. [Climb and grow](critique/README.md): which photograph to improve or locate next, and how each view has changed.
5. [What counts in a comparison](critique/rules.md): what to ignore in a photograph, which version we chose where photographs disagree, and how we grade.
6. [The note of every photograph](notes/README.md) that shows the place: why it looks as it does, and what must not be lost.
7. Search what was tried: `grep -ril <word> log docs crafts research LOG.md`.

## Rules

- Before you start a place or a photograph, see whether another branch has it: `git fetch origin && git log --remotes --oneline -5 -- notes/A47177.md`.
- Work from the 1925 photographs. Find the plate that shows the thing, put it beside your render, and name what still differs. Mark anything you could not see as inferred.
- Look at your own render before you hand it over, close up and from more than one side.
- **A comparison is a place, not a picture.** Whenever you work on one, look at the same things from the left, from the right, from behind, close up, and just beyond the frame of the photograph: `node tools/closeups.mjs .test/around A46160 --around`. Nothing may be cut off, open, missing or floating there. Name the places you looked from when you hand over. [Why and how](docs/README.md#from-every-side).
- No invented art. Paintings, patterns and figures come from the photographs or from surviving pieces. No AI upscaling that invents detail.
- Every carved relief is real 3D shape: figures that rise from the stone, turn, and cast their own shadows. Never a flat cut-out, a shaded picture or a bump map. Look along the wall, steeply from the side, before you hand one over (Simon, 23 December 2026).
- Nothing looks wet except fountains, basins and the river. Ground, paving and stone are dry: no sheen, no mirror, no dark damp patches (Simon, 23 December 2026).
- No people in the scene. Statues, furniture and plants are fine.
- Keep the interface minimal. Do not add buttons, labels, captions or instructions.
- When you change a scene or a comparison, reread the [note](notes/README.md) of every photograph that shows it. Correct it, or confirm it with `npm run notes -- seen A45501S`. A photograph without one gets one when you work on it.
- Bring a short note in [log](log/README.md) with every branch that changes `src` or `public`, and update the page you worked from.
- Do your own work yourself. No subagents, except critics and blind judges: they see only the pictures and the brief, and try to prove that the scene is fake.
- Simon never has to test, approve or run anything. Check your own work, hand it over and move on.
- This repository is public. Leave out anything personal, and do not publish [link-only sources](research/sources/README.md).

## Commands

| Command | Use |
|---|---|
| `npm run dev` | The scene on a local server |
| `npm test`, `npx tsc --noEmit` | Unit tests and types |
| `npm run check:own` | Before you hand over: baked files of your own, sources, expert areas and the log |
| `npm run check:assets` | The same with sky light, ground zones and the record, which only the join makes again |
| `npm run check:quick` | Every control of the interface, without drawing the scene |
| `npm run check:motion` | Every frame of twelve ways to move in the new renderer, with files that come late, against the scene drawn whole. Part of a name runs one |
| `npm run perf:check` | Estimated frame time against main, no GPU needed ([guide](PERF.md)) |
| `npm run join -- <branch>` | Merge main and finished branches, check, and remake only the baked files that no longer fit ([publishing](docs/publishing.md)) |
| `npm run shelter` | Sky light. The join does this; bake it yourself only to look at your own pictures |
| `npm run record` | Rebuild the record of every photo comparison |
| `npm run notes` | Rebuild the photo notes for the site. `-- seen <ids>` confirms them, `-- due` lists what to reread |
| `npm run sources` | Rebuild the source list and thumbnails |

`node tools/matchScore.mjs A45530 --size=1400` draws one photo comparison to `.test/match-scores`. In a cloud container set `CHROME=/opt/pw-browsers/chromium`. The first run there takes some six minutes, the next ones about two, as a browser stays open with its shaders ready. It ends after half an hour without work. Before a bake or another heavy job, end it with `node tools/stage.mjs --stop`. New tools that draw open the scene with `openStage` ([stage.mjs](tools/stage.mjs)).
