# The worker that counts comes before the door

After the door nothing around the visitor was asked for until the first count of what is needed. The card answered in 36 ms, but the script of the worker that counts ([needs.worker.ts](../../../src/marquetry/needs.worker.ts)) was asked for only then, and stood in line behind the shapes of the whole fair: 1.4 s on 55.69, and 3.7 s since more is fetched at once. Found on the Mac mini by letting each step say when it happened. The server there opens six lines at a time, so the wait on the live site may be shorter.

- The page names the script at the start, with the other helpers, and the worker is started as soon as somebody will count.
- `tests/marquetry/counting.test.mjs` failed before. `tests/startsWith.test.mjs` now stops at any new worker that is neither named nor known to come later.
