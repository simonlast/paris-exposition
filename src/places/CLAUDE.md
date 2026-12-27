# src/places

One folder for each building, garden or shop.

- `index.ts` is the door: `district.ts`, `architecture.ts` and tests come in through it where they can. Other files are named for what they hold: `portal.ts`, `roof.ts`, `rooms.ts`.
- `plan.ts` holds the measurements, each with the photograph or plan it comes from. No size stands anywhere else twice.
- One place never imports another. What two need moves to a shared folder.
- What stands on the ground also stops a visitor: give walls, steps and beds to the plan, and keep doors that were open passable.
- Make things from the shared kit, finishes, lettering, planting and furniture. Read the [craft page](../../docs/crafts/README.md) before you make a statue, painting, garment, shop display or tree.
- Build what the photograph shows, and the [plainest continuation](../../docs/looking.md#dont-make-things-up) of what it does not. Write "inferred" on the [place page](../../docs/README.md#places).
- Reliefs are real 3D shape that casts its own shadows.
- When you change a place, reread the [note](../../notes/README.md) of every photograph that shows it. Correct it, or confirm it with `npm run notes -- seen A45501S`.

## Check

    npm test -- <place>
    npm run test:geometry        budgets, trees in doorways, walls a visitor could pass
    npm run check:ready          ready-made shapes are those the builders make
    node tools/closeups.mjs .test/around <photo> --around

Look from the left, the right, behind, close up and just beyond the frame. Nothing may be cut off, open, missing or floating.
