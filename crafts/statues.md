# Statues and carvings

[All expert areas](README.md) · code in `tools/sculpture` · places in `src/sculptureSites.ts` · each piece and its sources in `research/sculpture.md`

## Best method

Never model a figure or a carving by hand. Take the form from the photograph, bake it to files and place it.

- **Look for the real piece first.** Name the work and the sculptor. A surviving cast or an open scan beats any reconstruction.
- **Carving on a wall.** `tools/sculpture/relief.py` solves a height for every point from the light and shade in the largest square-on plate, then `panel.py` packs it. It takes about a minute and wants 500 photo pixels or more across the panel.
- **Figure seen from several sides.** `cut.py`, `trellis.py`, `pack.py`, then `fit.py` for size and place. It takes about 30 minutes on a CPU. The far side is always a guess.
- **Reading a repeat through the grain.** Lay every repeat of a pattern over one another, folding mirrored halves, and average them. Then compare the result between photographs. It shows relief that no single repeat does. First used on the Gant tiles, then on the arches and piers of the bridge (`tools/sculpture/bridge_casts.py`).
- **Tone.** Laying the plate's own local tone lightly over the stone made the largest single gain in a carving's crispness.

The full recipe is in `tools/sculpture/README.md`.

**Known weakness.** Both routes get the pose and proportions right and lose the edges. A second stage is being built: keep the solved proportions, then sharpen edges, folds and overlaps against the plate until separate bodies are separate.

## Test pieces

<!-- pieces -->

### Mother and child, Lambert garden

| Photograph | 2 · best | 1 · beaten |
| --- | --- | --- |
| ![Mother and child, Lambert garden, photograph](pictures/mother-and-child/photo.jpg) | ![Mother and child, Lambert garden, version 2](pictures/mother-and-child/2.jpg) | ![Mother and child, Lambert garden, version 1](pictures/mother-and-child/1.jpg) |

- **2, 2026-12-22.** TRELLIS.2 from two averaged plates. Shape 0.7, detail 0.25, crisp 0.57. Lost: crisp. The pose, the bobbed hair and the climbing child follow the plate. Still too soft: outlines are rounded off, and the child melts into her leg.
- **1, 2026-12-22.** Modelled by hand from simple volumes. Shape 0.31, detail 0.19, crisp 0.65. A stand-in. Wrong pose, wrong proportions and no face.

Photograph: Roger Dumas, Musée départemental Albert-Kahn, [A45593S](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-jardin-de-jacques-lambert-sur-la-terrasse-de-la-gare-et-pavillon-du-gant-vue-vers-le-pont-alexandre-iii/617a7a42cf8b8968b337a3bc), CC BY-SA 4.0.

### Carving over L’Acropole

| Photograph | 2 · best | 1 · beaten |
| --- | --- | --- |
| ![Carving over L’Acropole, photograph](pictures/acropole/photo.jpg) | ![Carving over L’Acropole, version 2](pictures/acropole/2.jpg) | ![Carving over L’Acropole, version 1](pictures/acropole/1.jpg) |

- **2, 2026-12-22.** Height solved from the shading of the plate. Shape 0.88, detail 0.66, crisp 0.74. Lost: crisp. The drawing now follows the plate line by line. The edges look sanded down, which the crisp number shows.
- **1, 2026-12-22.** Traced by hand as a chart of heights. Shape 0.62, detail 0.36, crisp 1.03. Crisp, but the drawing is wrong and the two halves mirror each other. The real ones differ.

Photograph: Auguste Léon, Musée départemental Albert-Kahn, [A47195](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-une-boutique-d-art-moderne/617a7a42cf8b8968b337a6c3), CC0 1.0.

<!-- /pieces -->

## What Simon said

- 22 December 2026, on version 2 of both pieces: “It looks like you're getting a bit more accurate with the posing on the statue and the shape of the fresco, but the statue there looks quite blurry compared to the real one, which is much sharper.” The baby and the mother's leg are “blurred”, and it “needs to be fully accurate”. The carving looks “like it's been sanded down”, “losing all the fine details”. “Maybe you need to use, like, a combined approach, you know, where you start with the right proportions, but then you know, get it to, like, 100% accuracy.”
- 22 December 2026, on the Lambert garden: “the statue's not perfect yet, but it's looking pretty good, to be honest”.
- 22 December 2026: “we need to come up with state-of-the-art techniques for extracting these artistic pieces (murals, statues, ...) in a maximally lifelike way, where it actually expresses the artist and the exact details”.
- 22 December 2026: the carved front of Belgium “needs a lot of work”, and at Weil the “carvings are not right”.
- 22 December 2026, on the bridge: “You did a nice job on the fresco above the shops on the bridge”, but the one “on the pillar between the shops” and the one “in the big arch on the side” look “pretty bad”.

## Tried and dropped

| Tried | Why it was dropped |
|---|---|
| Colour photographs on flat planes | The shading was in the colour, so shadows could never follow the sun |
| Figures built from simple volumes | Read at once as mannequins. Pose and proportions were wrong |
| Tracing a carving by hand as a chart of heights | Crisp, but the drawing was wrong, and mirroring one half invented the other |
| Shading a carving with the plate's own soft tone and a soft height | Reads as dough. Cut the shadows with a clean edge and take the shade from the cut |
| One pass from photograph to form | Right proportions, soft edges. Needs the second stage above |

## Next

- Sharpen both test pieces and compare again.
- Then Italy's two niche figures, the other Lambert figures, the Belgian frieze and Weil.
- Later: the Dutch door terracottas (A46154), the Janniot group, La Maîtrise, the bridge groups, Kuna's marble and the Lalique fountain.
- A scan of Janniot's “Hommage à Jean Goujon” exists under CC BY 4.0 on Sketchfab, as “A Primavera”.
- One plate leaves the depth of a relief open. Find an oblique view or a cast shadow for L’Acropole.
