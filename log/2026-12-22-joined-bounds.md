# Parts of buildings that vanished from some directions

22 December 2026 · joined drawing

## Worked

Joined drawing cuts a long shape in runs and leaves out each run that is out of view. The bounds of the runs were read three numbers at a time. The castings of `src/cours/form.ts` keep four numbers for each corner, so their bounds were wrong and runs went missing in plain view: Morocco's brackets, the slats of its chair, window bars, and the panes behind its arches.

- `src/renderer/joined.ts` now reads as many numbers as each corner has.
- `tests/joined.test.mjs` compares the bounds of one long shape kept both ways. It fails without the fix.
- Found by standing at x -541.28, z -27.8, yaw 26, pitch 12, with joined drawing and with `renderProbe.apart`. Both now show the same parts.

## Did not work

- Checking from the front only. A picture taken straight on had looked complete. Look from two sides.
