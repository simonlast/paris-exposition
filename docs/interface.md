# Interface

As little as possible. Simon asked for no captions, labels, buttons or instructions, so do not add them back. Credits and licences appear only inside an opened photograph.

- There is one way of moving and no walking or flying mode. Height above the surface is the only thing that changes. Scroll moves it, on the spot, with the heading unchanged and the gaze dipping with height (`climb` and `sink` in `src/flight.ts`). Do not add a mode, a snap or a special key.
- The surface is the floor: paving, steps, or the river. The eye follows the average ground within 60 cm (`footing` in `src/model.ts`), so steps feel like a slope with soft ends. Low down, walls and edges stop you. Higher up you pass over them. Speed grows with height, fastest just above the ground, and low flight builds up over two seconds while a key is held (`pace`). At eye level it is always the walk.
- A click anywhere goes there and ends at eye level. On the ground it is a fast walk around buildings (`src/route.ts`), and from the air a flight. Any input stops it. Orbs keep their own click. A click never lands in a corner without a way out (`leads` in `src/flight.ts`).
- Along a wall, a walk turns aside by the smallest free angle (`slide` in `src/model.ts`), so it never sticks. Under both ends of the bridge there are two floors: `low` on a view means the lower one, and `foothold` picks the floor that a stride leads to. Rising there leads out first. After anything on the quays moves, run `tools/quayWalk.py`. `node tools/wander.mjs` sends random visitors around and lists every jolt and trap.
- Lawns are open ground. `src/lawns.json` holds where one can stand on grass and how high, read off the finished scene, so a bed or a statue stops a visitor at its own edge without being listed. After a lawn, a bed or anything standing on grass moves, run `node tools/lawns.mjs`, or leave it to the join, which does it every time. `tests/lawns.test.mjs` walks across four gardens.
- There is no map page. The highest point (`summit` in `src/flight.ts`) shows the whole site, and old map links open there.
- `npm run test:flicker` rises at six places and walks towards thirteen things, and fails where the picture is restless. Add a place in one line in `tests/flickerSpots.mjs`. While moving, `src/renderer/steady.ts` blends each frame with the last, but only where a pixel hardly moves: from about seven pixels a frame it takes nothing, or a fast rise smears. The test films a fast rise too. After the last movement `src/main.ts` draws eight more frames, so that no blended frame stays on the screen. Aloft, the near plane must rise with the eye, or distant surfaces lose their depth.
- A white line one pixel high at eye level is a far sheet seen edge-on. Give its material `leaveOutSlivers` (`src/renderer/settle.ts`).
- When a solid patch flickers, `node tools/sharedPlanes.mjs x,y,z` names the faces that share a plane there.
- “Go here” opens at the photograph's own spot, height, direction and lens. The lens widens to the usual view with the first movement.
- Whatever floats over the scene lets a scroll, a pinch and a drag through (`overScene` in `src/main.ts`). Only a still press belongs to it. Add new overlays there.
- Every photo orb opens the same viewer: photograph on the left, scene on the right. Orbs are flat, see-through circles with no shading, at least 20 px wide (15 was too subtle), and the photograph opens 16 px clear of them. Simon turned down glowing balls, glass bubbles, shaded balls and a white ring.
- “Notes” in an opened comparison shows `public/data/notes/<id>.json` (`src/notes.ts`), closed at first and fetched when opened. The pictures shrink to stay in view. Text holds only `[[id]]` for another photograph and `[words](https://…)`. Mentions add an entry to the browser's history, which also keeps the line. All other views replace the current entry.
- Orbs never pop. `src/photoOrbs.ts` only decides which ones are on, and the style sheet fades them, so a fade turns round halfway by itself. An orb that is fading keeps its place in the scene, and one that is already on is harder to push aside than one coming in. Keep `fade` longer than the fades in `photoOrbs.css`.
- The tab and home screen icons are cut from the poster by `tools/tabIcon.mjs`.
- A plain visit opens on the 1925 poster in `index.html` (`tools/posterFoot.py` adds the bottom border the original never had), and a click enters. Any address with a view in it skips the click. Tests that open the bare address must click `#poster`.
- Visitors stay on the ground of the fair, the outline in `src/fair.ts`. Movement reads it through `walkable()`. Move its points to move the edge. Planting asks `clearGround()`, which knows neither the edge nor the lawns.
- Visits start on foot in front of the Porte d'Honneur.
- Every picture shown must link to the page it came from, on every screen size.
- The address bar always holds the current view, in place of a share button. Old links must keep working.
- `npm run check:quick` tests every control in about a minute. `tests/photoOrbs.test.mjs` checks that every orb can be seen. `tests/orbs.mjs` does so in the real scene and takes more than eight minutes in a container.

Simon's comments on the last release are in [FEEDBACK.md](../FEEDBACK.md), rows R18 to R20.
