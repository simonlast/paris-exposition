# What corners share is sent once

29 December 2026 · Stop loading jitter while moving

- **Counted** in the file of the gate: 1.3 vertices for each triangle, where a closed surface has a half. Where faces meet at an edge a point has a vertex for each of them. More than half of all points were sent twice or more, and so were directions, colours and places in a picture.
- **Now** pieces of one shape that lie together in the file of a place are written `together` (`src/marquetry/once.ts`). Each kind of number lies by itself. What an earlier vertex of the piece had is told by how far back that one is, and only the rest is written, as how much more it is than the last. For each kind the build tries six ways and takes the shortest.
- **The file of the gate**, made in a container for 602 shapes of a list from the Mac: 23.5 instead of 33.3 MB, and up to the picture on which the door opens 13.0 instead of 18.6. All 10,700 pieces read back the same, number by number, and the build checks each as it writes.
- Unpacking takes longer: 0.75 instead of 0.28 s for all of it on one core of a container, shared by up to four workers beside the page.
- The file of outlines is written this way too. The files of other places that stand at the shapes' home still open as they are, and new ones come out smaller.
- **Did not work:** to guess each point from the triangle beside it (7 %). To write the small pictures and scans as AVIF: no smaller at the same error. To write the library itself this way: only 9 % on 97 of its shapes, as a step brings few vertices of its own and carvings have no edges.
- **To see on the mini:** when the door opens, and the marks of the first pictures.
