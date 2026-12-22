# Light under the trees, real trees in the park, leaf-shaped shadows

22 December 2026 · Planting

## Worked
- The walk of release 9 found the esplanade groves nearly black. The baked bounce volume holds the same crowns, so every leaf was shaded twice, and its own baked share of the sky was thrown away. Materials with `CROWN_LIGHT` skip the volume. Leaves seen from below now pass some sky.
- The surveyed trees by both palaces were single sheets of 300 leaves. Those within 120 m of the grounds are now `parkTrees` and join the grown trees, which draw few leaves when far away. Frame time did not change.
- The shadow map draws palmate leaves at about two thirds of the area of the crown, so sun flecks reach the ground. The cost is paid only when the shadow map is redrawn.
- Every level and species of leaf shares one program. `round`, veins and counts are uniforms.
- The bole spreads into six uneven roots over its last half metre.

## Did not work
- Adding transmitted light in the leaf shader alone. It changed the photo views and did nothing on the esplanade, because the bounce volume replaces the sum there.

## Open
- The ground in the groves is one bare sheet, without benches, paths or fallen leaves.
