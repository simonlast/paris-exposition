# The trees of the city are leaves to the renderer

28 December 2026 · Keep nearby detail loaded while turning

> And push hard on perf
>
> Simon, 28 December 2026

## Found

- Walking in the garden of the birds (A45409S) the card needs 6 ms to find out what shows, against 1 on the bridge. Counted along the photograph's own view, without what is hidden: 2.9 million triangles belong to 236 trees of the city, 410 to 860 m away, and 2.6 million to all beds and garden plants.
- A crown there is some 40 dots high and was drawn with all its 2,400 triangles. The renderer took it for a solid thing: it may join leaves, and leave out those that don't show in motion, only of shapes that say that they are leaves (`geometry.userData.massed`). These crowns never said so.

## Worked

- The crowns with loose leaves say it now ([greenery.ts](../../../src/places/city/greenery.ts)). At 520 m a crown takes 930 triangles in place of 2,400, at 700 m 340 in place of 1,440. Each step was held against pictures of the whole crown ([measure.ts](../../../src/marquetry/measure.ts)).
- All trees of the city with nothing before them, 1512 by 982, in software:

| | Triangles before | Now | Dots off by over 20 of 255 |
|---|---|---|---|
| From the ground, walking | 2.78 million | 1.23 | 0.03 % |
| From 45 m, flying | 2.11 million | 1.07 | 0.04 % |
| At rest, ground | 2.65 million | 2.74 | 0.01 % |

## Did not work

- The simplest crown, without loose leaves, gains nothing by it before 3 km, so it stays a solid thing.

## Open

- The time on a Mac. How many of these trees are hidden behind houses in the garden of the birds isn't counted.
