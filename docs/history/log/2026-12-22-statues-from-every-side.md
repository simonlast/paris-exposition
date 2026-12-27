# Statues from every side

22 December 2026 · Statues · branch claude/project-thread-7qr3sz

Simon found the statue in the decorators' court very off from the front. It had been judged beside its photograph, which looks at it from the side.

## Worked

- `tools/sculpture/round.mjs` draws 20 views of any statue in about two seconds each: a circle of twelve, one from above, three close-ups and a visitor's view of four sides, in the real material.
- `npm run check:statues` fails when a statue has no sheet, a sheet older than its shape, or no passed verdict. It is part of `check:assets`.
- All 44 live figures and carvings have a sheet and a verdict now, ranked in [critique/statues](../../critique/statues/README.md). Three pass.
- Two critics who saw the same nine sheets in a different order gave nearly the same ranking.

## Did not work

- Asking a critic only for pass or fail. All 45 failed, the approved mother and child too. A new piece is ranked beside her instead.

## Open

- 41 pieces fail and wait for their turn. Janniot's group is the worst of the free statues: its scan has no backs.
- The Swedish triton rests until it passes. Its block is empty.
