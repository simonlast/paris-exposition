# Christofle and Baccarat on plot 45

Plot 45 was a plain box without a name. It is now the pavilion of Christofle and Baccarat by Georges Chevalier, with Chassaing's carvings, and a new comparison: `pc-christofle`.

## Worked

- The postcard (National Gallery of Victoria 80193, public domain) shows the lion of the bridge and the minarets of La Corne d'Or at the right. That gives the direction of view, so only plot 45 is possible.
- Camera and building were solved together, with the air photograph as a weak prior on the plan. All corners fall within 3 pixels of 1280. The minarets, 240 m away, fixed the last half degree.
- With the camera known, each detail was read on its own plane: letters, steps, blocks, trough, kerbs, lamp.
- The end wall was squared up through the camera at 260 pixels to the metre. The carvings were then built shape by shape from that picture, as tilted blocks with cut edges and round forms for the figure.
- The striped shaft and trellis at the left are Lambert's. They mirror the ones behind the glove pavilion across the avenue.

- Second round on the postcard: calmer and paler stucco, beds closed into one bank of pale leaves, a block of grey marble in place of the tapered pedestal, a dome that spreads toward its foot, and Chassaing's three panels standing 4 cm off the wall so that each has an edge.

## Did not work

- Calling `computeVertexNormals` on a painted shape. Its normals are packed in bytes and overflow, which drew dark panels on the piers.
- Reading the craftsmen's lists. Only Chevalier, Chassaing, "collaborateurs" and Barillet can be read, so the other lines are left out.
