# Square chips for leaves

## Worked

- Critics kept naming square cards on clipped balls (A45526, A45563S). They came from one old routine, `Form.ball` and `Form.leaf` in `src/places/cours/form.ts`: thousands of four-cornered chips on a dark ball. The balls and edgings of Sweden, the bays and tubs of the Concorde gate, the bowls and the round bed of Czechoslovakia and the yew of Monaco are now grown plants like all others (`src/places/cours/clippedBox.ts`), with leaves at their true size and lighter forms far off.
- `Form.leaf` still serves small sprigs in ten other places. It draws an oval of six corners now.
- The hedge of the walled garden (A46166S) had cherry laurel leaves of 8 cm. At 4.5 mm to a pixel the plate has blunt leaves of 3 to 5 cm, and bare stems at the foot with gravel showing between them. It is spindle now, open below the knee.

- In every photo comparison with traced light, each leaf of a crown got the same light from around the tree. The share by place and tilt that `src/plants/treeCrown.ts` works out was thrown away in `src/renderer/shelter.ts`. Handing it on (`leafShare`, and `leafGlow` for the sky that shines through) gave lit boughs over dark hollows. Beside A73770X the middle tone of the crowns fell from 62 to 43, against 31 in the plate. The walk uses the other path and changed little.
- Chestnut leaves lie nearly level on their shoots (`tools/plants/grow.mjs`).
- The conifers beside the chequered pergola (A45489) had thinned to twigs when their ovals became needles. `spruce` has more arms and half as many twigs again.
- The table that places every shape was 1024 wide and needed 8206 rows. Cards that stop at 8192 refused it, and buildings vanished without an error, only a warning that an image is too big. It is 2048 wide now (`src/renderer/joined.ts`).

## Did not work

- Darkening the hollows in `treeCrown.ts` alone changed nothing in a photograph. Switching sun, sky and shine off one by one showed that the green came from later in the program.

- `clearTrees.mjs` empties `src/baked/treeTrim.json` while it works. The geometry test must not run beside it: it then finds every tree uncut.

## Open

- The quay trees at the left of A45526 are too tall and narrow and hang too low. The plate has wide crowns on leaning trunks.
- The plant in the British room (`src/britishRooms.ts`) is still a ball of loose leaves.
