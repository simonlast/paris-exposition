# Statues measured against their plates

22 December 2026 · Statues · branch claude/project-thread-7qr3sz

Simon, on a garland figure that critics had passed: "The head is like way too small. I think you need to dig deeper on like how you're preserving like proportions and scale and like perspective across these statues."

## Worked

- `tools/sculpture/plate/ratios.py` draws plate and shape at one height on a ruler, in about a second.
- `npm run check:statues` now fails a new human figure without measured head length and width, or with any measure more than 6 percent from the plate. Animals are marked as such.
- The faults and numbers of four standing figures are in [critique/statues](../../critique/statues/README.md). The woman with the sword had passed the critics; her head is about a quarter too big, so she is back on the list.

## Did not work

- Two finished figures were held back before they went in. Music at the Grand Palais: bow arm too low, hands a third too big. The woman left of the decorators' door: head a seventh too narrow. Their places stay empty. Tracing the outline, letting the image model clear it and shaping that keeps the pose, not the build.
- Welcome at the Concorde gate had one good verdict and two lesser ones. She counts as failing, and her arms measure a fifth too thin.

## Open

- The ruler draws without perspective. Figures seen steeply from below need their camera solved first.
- Figures that crouch or lie are not measured: the Swedish triton, the Nymphéas girl, the small marble by Place Clichy.
- No new human figure goes in until proportions are locked before the detail.
