# Release 15 walked, recorded and swept

22 December 2026 · Record, walk and flicker · whole site

## Worked
- The [record](../../critique/climb.md) has all 151 comparisons. Outline scores rose most where cameras and buildings were settled together: A47058S from 23 to 57, Fourrures MAX from 14 to 44.
- The [walk](../../critique/walk.md) took in 55 views of the new places. The gates, Primavera and the toy village's front already look real. The largest new fault is small and everywhere: a dark collar under every trunk.
- The [flicker sweep](../../critique/restless.md) found the same kind of fault twelve times: two faces in one plane.

## Did not work
- Judging far shadows in a container. They break into square blocks there and are smooth on a Mac. Four critics named them.
- Three browsers at once. The container ran out of memory and lost two thirds of the record without a word. Two are safe.
- Waiting for one release to be checked before the next came out. Release 14 was replaced while its record was being drawn, so its record was dropped.

## Open
- CNAM-II-23 lost its picture: the Concorde gate has grown, and the camera now cuts off the head of the statue. It needs a new fit.
- A46163S too: the foreign gallery moved and its camera did not.

## Frame time on a Mac

Release 15.1 (0db4ff08), run 51022880706. One run on a virtual M1, scaled to an estimate for the M5. Runs differ by up to 30 %.

| View | Release 14 | Release 15.1 | Draw calls | Triangles |
|---|---|---|---|---|
| Garden | 47.4 ms | 64.7 ms | 2048 | 9.6 M |
| Esplanade | 43.5 ms | 68.1 ms | 1075 | 6.8 M |
| Gallery | 36.9 ms | 38.2 ms | 117 | 1.2 M |
| Map | 27 ms | 22.8 ms | 3392 | 18.5 M |
| River | 26 ms | 18.5 ms | 1671 | 10.4 M |

The avenue draws 11.5 million triangles in 20 ms and the gallery needs 38 ms for 1.2 million. The slow views are therefore probably slow per pixel, not per triangle. That is inferred: the passes were not timed one by one.

## Rooms on foot

`node tools/entrances.mjs`, now one minute instead of three or more because it tests the ground in strips, one per processor. A visitor can reach 177,097 square metres. Since release 12, Nancy, Tourisme, the eastern halls of Grande-Bretagne and the side rooms of Poland have opened. Still closed among the rooms we have photographs of: the wine towers' court, the Galerie française patio, Lalique, Art et Décoration, Lyon, the Collectionneur, Diamantaires, Sèvres, Primavera, the Japanese house, Pays-Bas, Belgique, Espagne, Afrique du Nord and Indochine. The list is in [rooms and doors](../../places/interiors.md).

Four comparison cameras stand where nobody can walk: A46201, A73293, A45684S and A47247.
