# Rows and groves with a closed face

27 December 2026, trees and planting.

Behind the house of Alsace A48012 shows chestnuts as a closed wall of leafy shelves, bright on top with dark seams between. Ours was an even scatter with the house behind it showing through. The trees as grown have those shelves. The fair lost them afterwards.

- **Cause:** `src/plants/neighbours.ts` thins trees that stand close, to as little as a fifth of their leaves, and it took them from the side one sees as well.
- **The face stays** (`faced`): for each place in a crown it asks from twelve sides how many metres of crown lie before it. Up to 6 m the leaves stay. What a wood has too much goes from inside. Where two crowns meet, the one whose middle is nearer has the leaves.
- **Fewer leaves in all:** 25.2 million stand in the fair, 31.2 million in the live version of that day. The work at the start takes about a quarter of a second longer than its 0.8 s in the container.
- **Dark seams:** thinned crowns were lit as if every leaf had gained by the thinning. A leaf's shade comes mostly from its own spray, which stays. Counted from 36 sides of the sky, the root of the share fits (`letThrough`).
- **Leaflets of a chestnut** are narrower and end round and a little askew, so that they part from each other. Before they joined into a fan.

**A quick way to see it:** list every tree of the fair once, with its form and its matrix. Then a small program draws any row of them with their own shadows in seconds, with and without the thinning.
