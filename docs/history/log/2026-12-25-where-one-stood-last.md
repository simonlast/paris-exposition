# The view one stood in last

25 December 2026 · Open the scene faster as detail grows

An opening at the esplanade took 12.0 s on the Mac mini and one at the gate 10. The difference was the wait for the shapes in view, 4.3 against 1.8 s: only the gate has a list of what its first view needs, made with the site. Whoever loads the page anew, or comes back by the address in the browser, starts where they stood last.

## Worked

- The page makes such a list itself (`src/marquetry/lately.ts`): once a visitor has stood still for 3 s and nothing in view is rough, it asks of each step that is there how much rougher the view would be without it, by the same rule as `tools/firstPage.js`. The last one is kept in the browser's store.
- At the next opening within 3 m and 20 degrees of that place, with the same files, the worker reads those steps while the page builds, and they go to the card at once, as at the gate. The bytes themselves lie on the visitor's disk already (`shelf.ts`).

## Open

- What it saves on a Mac. A container needs 20 s a picture there, so only that the list is kept and read again was tried.
- A first visit to a place that somebody sent as a link still finds its shapes picture by picture, and so does the first visit after a release, whose files are others.
