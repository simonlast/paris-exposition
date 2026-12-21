# Pomone walls · hand-traced tile field

Auguste Léon's [A47152S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d0) and [A47153S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a5d1) both show fine diagonal divisions, stepped slashes, runs of short bars, scalloped half-discs with dark centres and small rays. These run across the lower stair enclosures onto the recessed side wall. There is a fainter pattern above, beneath the paired zigzag and tiny pendants. Roger Dumas's [A45587S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a3b6) shows traces on the much brighter garden walls and an upper zigzag. The repeated rings across the separate garden colonnade have their own evidence for overlap. This surface treatment excludes the rings and the glazed transom.

Coordinates use A47152S at 2560 × 1900, origin upper left. Two corresponding slashes near (1886,1020) and (1887,1406) reach the same stair bevel at heights 5.02 and 2.09 m in the model. Use a 2.94 m repeat. The sloping stripe between them carries about thirteen ticks. Secondary controls include the left fan near (760,1102), the scallop below the right window near (1655,1213), the turn by the entrance near (1553,1292) and the wing near (2110,1094). The wing alone suggests a slightly larger repeat, about 3.13 m, sensitive to the estimated wall depth. Both front exposures informed the drawing. They give weak independent depth evidence.

The drawing in `tools/pomoneGold.py` is a reconstruction on a 320-unit chart, converted to a linear mask by running `python3 tools/pomoneGold.py` with Pillow. Strong marks occupy 5.83% of its area. Individual connectors, hidden portions, rear coverage, exact lustre and hue are estimates. The rough stone still supplies the substrate. A 2.94 m chart in the tangent direction of each wall face controls colour, metalness and roughness. Phase varies by panel. No extra projecting bars or decal planes. The upper cornice pattern has a separate 1.24 m horizontal repeat. The revised hall uses 8,304 fewer triangles with the same number of draws, plus a 135,977-byte PNG and one additional texture read in the wall finish.

On the matched A47152S crop the 95th percentiles of the oblique detail response at the window breasts are 1.23 and 1.51. A47152S gives 1.21 and 1.18, A47153S gives 1.65 and 1.49. The bevels measure 1.67 and 2.38 against respective ranges of 1.30–1.64 and 2.23–2.61. The exposed outer bevel and wing return measure 1.92 and 1.49. The model overstates the dominant diagonal on the inner east bevel (+.47 vs +.13) and the upper west field is faint. Agreement in contrast alone cannot identify individual motifs. A six-position oblique approach and reversal at fixed time returned identical frames. The tower corners remain phase breaks, and the pattern is more regular on the rear walls than can be verified.

## Reproduce

See [period evidence and uncertainty](atlas/pomone.md#outer-wall-decoration). With the project dependencies installed, run these commands from the repo root.

```sh
COMPARE_IDS=A47152S COMPARE_DIR=.test/pomone node tools/compare.mjs --raw
.venv/bin/python research/pomone-walls.py .test/pomone/A47152S-walls.png
.venv/bin/python research/pomone-score.py --layers .test/pomone/A47152S-transom.png
node --test tests/pomoneGlazing.test.mjs
npm run test:court-motion
```

The oblique response uses the off-diagonal term of a structure tensor on a band of luminance detail. It downweights vertical frames and uncorrelated grain. Read both photographs. Exposure, grain and small shifts between them matter. A match in strength can coexist with a misplaced line. The ray test checks for dark marks near specific points as well as the repeat.

At the close stair, the grille and steps move against the background even for a 0.6 mm camera shift. The peak fraction of the frame changing by more than 22 green levels in M63 was 0.680%. In M64 it is 0.670%. The original arcade test still uses 0.300%. A second check follows the same unobscured wall points across nine 15 cm steps. The largest per-step 99th percentile change is 6.35 green levels out of 255, with an exact return at all stops. A separate review of 3,666 projections along five longer steps gave 1.09 levels RMS. The new checks use actual geometry to distinguish the paint from moving foreground edges.
