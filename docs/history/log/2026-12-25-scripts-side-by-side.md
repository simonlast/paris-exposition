# The start's scripts side by side

25 December 2026 · Open the scene faster as detail grows

The Mac mini's very first visitor of release 54.1 waited 2.9 s longer for scripts than the second one. They came one after the other: page, first script, the question which release is live, main script, the scene's script, then shaders, helpers, translators. Each step cost 240 to 390 ms before its first byte.

- `tools/startsWith.mjs` writes all of them into the finished page. Modules come from the build's own graph, helpers from a list, and a build that lacks one of the list stops.
- The question for the live release is asked by the page as well, and `newerPage` takes that answer.
- The order counts. With everything at once, a line of 20 Mbit/s had the scene's script after 6.5 instead of 4.4 s, as the translators shared the line. Now modules, fonts and shaders come first, and the 16 helpers when the modules are there. The scene's script runs half a second before it calls them.

In a trial copy over HTTP/2, 250 ms to the first byte, one visit each, in a container:

| Line       | Renderer starts, before | Now   |
| ---------- | ----------------------- | ----- |
| 400 Mbit/s | 2.3 s                   | 1.5 s |
| 100 Mbit/s | 2.7 s                   | 1.6 s |
| 20 Mbit/s  | 5.1 s                   | 4.7 s |

On the slow line the poster is whole after 1.1 instead of 0.7 s, as the trial's server doesn't know that a picture is more urgent. Cloudflare's should. Nothing is fetched twice.

Trap: the trial's server kept a packed copy of the first page, so changes to it seemed to do nothing.

Not done: scripts from the shapes' home. Side by side they cost one wait instead of eight, and what a year's life would still spare must show on the mini first.
