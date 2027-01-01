# The fair pauses while nobody looks, 29 December

It went on drawing while another window was the active one, and behind another tab it went on fetching. Simon: "Like if you command tab away or you open another Chrome tab, it should automatically just pause the simulation and then just restart it when you go back into focus."

- Looked at means: the tab is seen and the window is the active one (`src/app/attention.ts`). Else no picture is asked for, and the last one stays on the screen. All work of the page and the card that goes with a picture rests with it.
- The one thing that went on without pictures was the worker that fetches rough shapes ahead (`src/marquetry/library.worker.ts`). It ends what is on its way and then waits.
- Coming back, clouds, water and leaves go on from where they stood. Held keys were let go. Nothing is loaded or built anew.
- Whoever leaves while it opens finds it open: it only rests once the door is open.
- A window of another size has an empty canvas, and a wheel turns over windows that aren't active. Both get pictures until a second after the last of them.
- Pictures are now asked for in one place (`next` in `src/app/main.ts`), which drops the one asked for before, so coming back quickly can't start a second row of them.
- Pages that a test drives (`navigator.webdriver`) never pause, nor does an address with `?awake`.

Tests: `tests/attention.test.mjs`, `tests/marquetry/pausedAhead.test.mjs`, and `lookAway` in `tests/browser.mjs`, which plays it through in the built page with a stand-in for the scene. Not yet seen on a real card.
