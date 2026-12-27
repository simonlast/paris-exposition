# The British pavilion has its plaster and its rooms

22 December 2026 · Britain

## Worked

- Shoulders, stepped corners, hanging borders, the fountain hood and the gallery are now one plaster body drawn from A45534, A45536, A46152S and A46153S.
- The hall of honour and the gallery are built from one plate. Solving its camera first (2.4 pixels) gave every height, and moved the first guess by up to 30 cm. [Measurements](../../../research/atlas/britain.md).
- A47908 is a new comparison, and visitors can walk in from the street.
- The carved arms are the plate itself, flattened.
- Deep rooms were nearly black on foot. The eye now adapts up to 7 times instead of 2.6 (`src/renderer/contact.ts`), and surfaces far from any opening no longer mirror the open sky (`src/renderer/shelter.ts`), which had laid a grey veil over them. Outdoors nothing changes: only views darker than a covered walk reach the old limit.
- Rays shot from the rooms up through the roof told how much sky they see, in seconds, before the long light bake.

## Did not work

- Cloth that the bakes can see as a ceiling. They then find a closed room. Mark thin cloth `userData.sheer`.
- Giving that cloth normals to the sky without shadows. Seen towards the sun it glared white.
- One outline with four window holes for the gallery wall. A stray wedge covered part of the fourth window.
- `assert.equal` on two meshes. When it fails, printing them eats all memory and the test dies without a message.

## Open

- The hall of religious art (A47909), the wall fountain (A46321S), and the bronze on the table.
- The plan has the bays 5.35 m apart, the river front in A45536 has 4.67 m.
