# Pictures at the size they are seen, and whole chair backs far off

22 December 2026 · Renderer

## Worked
- Pictures leave the card at sizes that no pixel can show: about 340 MB of 2,240. Ten views look the same with and without it (at most 1.7 of 255 on the worst patch, in software). Fast flights had at most two pictures late, sharp again within 0.3 s.
- Finding out how a shader reads a picture cost 15 s of opening in software. Only the pictures that a finish holds are looked up now, about 2.5 s with the rest of the work.
- Slatted chair backs, crossed legs, balusters and the wire cages on the esplanade posts were missing parts beyond 28 m, also on the live site. The proof thread found it with a slow reference picture. The simpler shapes collapsed everything thinner than their grid. They now keep the area of thin parts.

## Did not work
- Judging a picture's size by its densest part. An awning and a barge became blurred. The most stretched part decides.
- Halving the grid alone for thin parts. A grid with points at both ends of a rod keeps it with fewer triangles.

## Open
- Neither change has been timed on a Mac. The thin parts add up to 1.1 million triangles all round the esplanade, only part of them in view. Most are chairs of 3,808 triangles, which now stay whole: a far version made by hand would be cheaper.
- About 720 MB of pictures still stay whole. See ENGINE.md for the reasons.
- The ribbed gilt posts of the walled garden still get uneven light far off, because a simpler shape takes the direction of one corner.
