# Leaves pick their shape in clusters

## Worked

- Until now a whole tree had one level of detail, set by its nearest leaf. A chestnut 8 m away drew all its leaves with 22 triangles each, also those behind the crown and outside the picture. Now clusters of 16 neighbouring leaves each pick a level by their own distance. Leaves behind others count as up to 1.9 times further away, by how much of the crown lies between. Near trees leave out the clusters outside the picture.
- Every leaf is still drawn at up to 70 m. The nearest leaves keep the shape they had.
- Triangles in one picture, before and after: village street 96.9 to 84.2 million, main gate (A46137S) 275.2 to 260.8, Monaco (A45403) 241.0 to 232.1, Alsace (A48013) 232.7 to 228.4. Photograph views count their shadows too. The pictures differ by less than 1.5 of 255, with the same brightness.
- Further off a tree is sent exactly the leaves its distance asks for. Before, each level sent every tree what its nearest one needed. So the far levels are one, with fewer draw calls.
- Our own code: 0.6 ms while turning and 1 ms while walking in the village, in a container. Nothing when standing still.

## Did not work

- Rebuilding the lists entry by entry took 4 ms while turning. Each tree now keeps its bunches ready, sorted by level, and they are copied whole.

## Open

- Frame time on the Mac mini.
