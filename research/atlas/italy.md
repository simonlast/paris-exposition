# Italie, plot 83

Armando Brasini, architect. The pavilion is a tall hall facing the avenue with a lower wing behind it, on one axis. Code in `src/italy`, dimensions in `src/italy/plan.ts`.

## Sources

| Source | Settles | Terms |
|---|---|---|
| [Brasini's drawings, 1924](https://collezionistoriche.polito.it/it//oggetti/3468-esposizione-di-parigi-1925-padiglione-italiano), Politecnico di Torino MC.176. Dimensioned 1:50 plan and rear elevation online | Every plan width and depth, west front | Link only |
| [A47919S](../../public/photos/full/A47919S.jpg), [A47918S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-de-l-italie/617a7a42cf8b8968b337acbd), Léon, 5 November 1925 | Heights, mouldings and foot of the front in low sun | CC0 |
| [A45523S](../../public/photos/full/A45523S.jpg), A45524S, Léon, 14 June 1925 | Brickwork, cornice, door, capitals | CC0 |
| [A45525](../../public/photos/full/A45525.jpg), Léon, 14 June 1925 | North flank, neighbours, tubs, kiosk | CC0 |
| [Lombardy print](https://www.lombardiabeniculturali.it/fotografie/schede/IMM-6m030-0001617/) | South flank: windows, panels, roundels, dedication “Venetia et Histria” | Link only |
| [POP 00159502](https://pop.culture.gouv.fr/notice/memoire/00159502) | Front and side together | Link only |
| IGN aerials, 24 May 1925 | Hipped roofs, tiled ledge of the attic, wing on the axis | Licence Ouverte 2.0 |
| [Rol 751](https://gallica.bnf.fr/ark:/12148/btv1b53145086f), A73765X | Roof and south flank from the river | Public domain, CC0 |
| A47910, A47911, Léon, November 1925 | Entrance hall and a furnished room. Not modelled yet | CC0 |

All Léon images courtesy Musée départemental Albert-Kahn, Département des Hauts-de-Seine.

## Position

The front piers stand at X −27.37, Z −126.6, bearing −5.71°. The evidence disagrees:

- Plumet's general plan puts the axis at Z −126.8. A45536 fits best at −126.6. The gap to the British pavilion in A45525 also asks for about this position.
- The two river views alone fit Z −122.05 with a rim at 18.9 m. At the chosen position their roof corners miss by up to about 60 px at 2560 px wide.

The nearer witnesses were preferred. The former model followed the river views only and set the wing 4.7 m off the axis, which the plan, Plumet and the aerials all contradict.

The coping stands at 19.7 m, scaled from the 16.4 m front of the 1:50 plan in A47919S. The former model had 18.9 m.

## Cameras

`src/italy/survey.ts`. Eye height is assumed to be 1.62 m. Root mean square misses are 0.57% of picture height for A45525 (18 corners), 0.47% for A47919S (18) and 0.46% for A45523S (13). The hour of the two front views comes from cast shadows: the corner of the great cornice falls about 2.2 m along and 0.8 m down the wall in A47919S, and almost straight down in A45523S.

Brick courses repeat every 4.4 to 4.7 cm in the spectrum of both plates. The horizontal repeat near 36 cm is taken as one stretcher. In June sun the raked joints and set-back bricks cast shadows, in November the wall looks nearly flat. The material computes that relief from the direction of the sun.

The tubs of A45525 fit within 5 px when seated on successive steps, and two of them only on a ledge 0.75 m up. A47919S and A45523S show the same ledge, a continuation of the two upper steps along the whole front.

## Not documented

- North flank below the string course is taken from the south flank.
- Lower storey of the wing, and its windows below the cornice.
- Inside of the west porch and its gates follow the drawing. No photograph has been found.
- Depth of the recesses, the ledge and the attic setback were estimated from shadows.
- Exact colours. The autochromes disagree between June and November.

## Still to do, most visible first

1. Two statues beside the inscription, the two flying Victories above it and the two roundel reliefs, from A47919S and A45523S.
2. Lion masks along the coping, and the letters round both capitals.
3. The Latin inscription and ITALIA over the door.
4. Festoons, figures and dedications in the flank panels.
5. The entrance hall behind an open door leaf, from A47910: vault and walls in patterned mosaic, Carrara niche and glass basin.
6. The double-armed avenue lamp in front of the right pier, near X −16.5, Z −135.5.
7. The setts and tram rails of the avenue in A45523S.

Comparisons: [front, former and new](../reviews/italy/front.jpg), [June](../reviews/italy/june.jpg), [avenue](../reviews/italy/avenue.jpg).

Run `node --test tests/italy.test.mjs` to check the outline in all three photographs, heights and depths, the steps and the tubs.
