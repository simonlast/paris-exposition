# The graveyard of the French village

Plot 120 Q, behind the choir of the church: two rows of tombs on an alley, a funeral chapel by Hector Guimard, a stone cloth hung over four posts, trellis and hedge all round, a granite arch to the village place and a gate beside the marble mason's house. Code in `src/places/albert/cimetiere*.ts`, all measures in `cimetierePlan.ts`.

## Sources

| Source | Shows |
| --- | --- |
| [A45615S](../../public/photos/A45615S.jpg), 1 July 1925, in colour | The alley to the east: chapel, the tomb with iron scrolls, the wide stone with its pall, troughs, trellis |
| A45616S, July 1925, in colour | The same alley |
| Ministry notices [00159199](https://pop.culture.gouv.fr/notice/memoire/00159199) and [00159200](https://pop.culture.gouv.fr/notice/memoire/00159200), link only | The tombs by the east gate and that gate |
| Plan of the church and graveyard, and a view of the granite arch, in the [Cercle Guimard's study](https://www.lecercleguimard.fr/?p=17605), measuring only | Every grave, the hedges, the arch from the front |
| Engraving of the chapel in the catalogue of its stone yard, measuring only | Its door, hood and cross |

## How it was measured

The camera of A45615S was solved on the slabs along the alley in the plan. The iron scrolls were traced from the plate (`tools/graveyard_scroll.py`). The stone cloth was not modelled by hand: `tools/pall.mjs` lets a sheet fall over the four posts and lets it stiffen, with its drop measured on the plate.

## Inferred

- The graves that only the plan draws: a plain slab with a low stone at its head.
- The backs of the tombs, continued from their fronts.

## Left out

- Carved figures and portraits on the tombs. They wait for a method that makes real statues.
- Inscriptions nobody can read.
