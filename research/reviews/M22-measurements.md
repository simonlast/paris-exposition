# Geometric review at 90d045e7125a

These are diagnostics on ten paired views and 28 crops. None is a visual pass. Independent review still has to check the material, physical detail, composition, on-foot view and motion. [M22 western details](M22.md) records those judgments for the ironwork and landing.

## Reading the measurements

- Fine is chance-corrected agreement of oriented edges at 512 px width. Light is the broad-scale brightness pattern agreement at the same width. Both use the fixed pose. A perfect match gives 100. Zero indicates chance-level outlines or uncorrelated light patterns. Either score may be negative. A low score may reflect geometry, sun direction, materials, glazing, objects omitted from the reconstruction or a poorly constrained lens.
- Windows counts the local matches that survived the checks, then the number attempted. The windows overlap. The last two columns give the median and 90th percentile length of displacement **only among matches**, in original paired image pixels. Each full panel is 942 px wide, except L’Acropole at 684. Each detail panel is 900 px wide. See [the measurement method](../offsets.md).
- A small distance with few matches leaves most of the picture unexplained. For example, the full Invalides view has a small median among the matched structures and a poor outline score overall. A blank means fewer than three matches. Do not rank the views by these distances or use them to shift a whole camera.

## Full comparisons

| View | Fine | Light | Windows | Median px | P90 px |
| --- | ---: | ---: | ---: | ---: | ---: |
| 751 | 75.2 | 79.9 | 31/54 | 2.0 | 5.1 |
| A47195 | 70.6 | 80.8 | 41/54 | 2.8 | 5.1 |
| A45530 | 62.1 | 61.4 | 11/54 | 1.4 | 5.4 |
| A47154 | 68.9 | 30.9 | 11/54 | 4.1 | 13.9 |
| A73764X | 48.7 | 68.2 | 17/54 | 1.0 | 8.1 |
| A47102S | 73.2 | 67.0 | 8/54 | 9.1 | 16.7 |
| A47152S | 75.5 | 73.0 | 24/54 | 4.5 | 11.1 |
| A45587S | 78.8 | 80.7 | 15/54 | 2.0 | 5.6 |
| A45534 | 78.9 | 74.1 | 30/54 | 1.4 | 5.1 |
| A45536 | 71.6 | 82.1 | 19/54 | 2.2 | 4.4 |

## Detail comparisons

| View | Fine | Light | Windows | Median px | P90 px |
| --- | ---: | ---: | ---: | ---: | ---: |
| 751-candelabrum | 42.5 | 40.9 | 6/153 | 13.7 | 20.8 |
| 751-ironwork | 34.9 | 29.6 | 4/72 | 19.9 | 24.3 |
| 751-landing | 47.9 | 71.0 | 13/18 | 7.1 | 7.8 |
| 751-north-landing | 41.6 | 44.4 | 6/36 | 3.0 | 6.7 |
| 751-passage | 64.3 | 80.5 | 20/99 | 2.2 | 4.1 |
| 751-petit-palais | 39.6 | 20.8 | 4/54 | 12.4 | 15.5 |
| 751-shop-roofs | 23.9 | 21.4 | 3/36 | 19.4 | 20.1 |
| A45530-delza | 62.3 | 75.4 | 28/54 | 2.8 | 5.0 |
| A45530-delza-facade | 74.4 | 60.2 | 34/63 | 2.1 | 5.1 |
| A45530-delza-left-jamb | 28.2 | 13.7 | 6/207 | 24.8 | 32.5 |
| A45530-delza-ornament | 61.9 | 55.2 | 6/63 | 12.2 | 27.4 |
| A45530-delza-right-jamb | 38.8 | 53.8 | 6/207 | 18.6 | 25.8 |
| A45530-delza-window | 66.1 | 65.8 | 28/63 | 3.6 | 10.7 |
| A45534-british-portal | 66.2 | 73.8 | 41/126 | 6.1 | 10.2 |
| A45536-concert-hall-lantern | 26.4 | 44.3 | 21/135 | 16.1 | 30.1 |
| A45536-fountain-court | 35.5 | 54.0 | 14/90 | 5.8 | 8.0 |
| A45536-portal-return | 56.5 | 66.2 | 28/144 | 11.0 | 19.5 |
| A45587S-terrace-urns | 56.2 | 56.1 | 7/54 | 18.0 | 23.6 |
| A47102S-door-towers | 40.1 | 32.5 | 1/135 | — | — |
| A47102S-opal-glass | 63.7 | 50.7 | 0/36 | — | — |
| A47152S-entrance-grille | 43.7 | 30.6 | 22/108 | 15.1 | 19.2 |
| A47154-adjoining-shops | 28.0 | 24.4 | 12/135 | 5.3 | 23.9 |
| A47154-lina-mouton | 28.6 | 52.8 | 16/27 | 14.5 | 19.0 |
| A47154-portal-shoulder | 17.7 | -1.2 | 1/126 | — | — |
| A47195-display-cases | 59.9 | 72.9 | 22/54 | 4.5 | 14.0 |
| A47195-l-acropole | 59.3 | 57.7 | 13/16 | 3.6 | 12.4 |
| A47195-relief | 35.3 | 17.8 | 1/45 | — | — |
| A73764X-moorings | 38.5 | 44.9 | 9/63 | 2.2 | 3.7 |
