# Less perfect surfaces, in five strengths

23 December 2026 · trial for the realism study · A45409S, A45530, A45420S

`?worn=0` to `?worn=4` in the address (`src/renderer/worn.ts`): 0 is the scene as it was, 1 subtle, 2 clear, 3 strong, 4 plainly too much. It changes surfaces only, never the sun, sky, exposure or haze. Without it nothing changes.

## Worked

- Measured on A45409S, the lit wall between the windows: today's wall is a third as uneven as the plate's at every size from a hand to a pace. Strength 3 matches it (0.052, 0.033, 0.028, 0.024 stops from fine to broad, plate 0.053, 0.040, 0.035, 0.029).
- Clouds of tone made from the stain scan crossed with itself. Used once, its stains all lean one way and a strong wall looks like veined marble.
- The marble band of the Ville de Paris: in the plate half of it is plain grey cream. `tools/ville_quiet.py` lays the pale end of the traced slab on beside the veined part.
- A path of worn patches with wide, grainy borders. With sharp ones it looks like torn paper.
- Low kerbs move by a few millimetres in waves the length of a brick, so each sits a little askew.

- The bridge (A45530) needs hardly any of it. The band over Delza's shop is as uneven today as in the plate, or more (0.046 and 0.062 stops at the two broader sizes, plate 0.028 and 0.030, with some of ours coming from the shade across it). Strength 1 at most. The bridge has a plaster of its own, `limewash` in `src/streetMaterials.ts`.
- Poiret's quay (A45420S) was one smooth sheet. With the switch on it is drawn in the limestone of the other Seine walls, `quayForm`, and shows its courses as in the plate.

## Did not work

- Judging the first pictures of the bridge by eye. They looked fine at strength 4, but nothing in the plaster had changed. Subtract two strengths from each other before believing either.

- One long wave along a kerb: it bends like rubber.
- Moving corners in metres: the shapes are stored in units of their own, and the kerbs flew about.

## Open

- The kerbs of the bed are still brown on the shaded side, where the plate shows them pale.
- Dust on ledges and soil along the bed are placed by reasoning from A45409S, not traced: inferred.
- A45420S at 3 and 4: the sand of the low quay turns too dark. 2 is the most it takes.
- Not timed. It adds about seven readings of one picture to each dot of a wall when switched on, none when off.
