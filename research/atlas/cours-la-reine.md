# Cours-la-Reine · Poland, Sweden, Monaco, Japan and the Porte de la Concorde

Each building is drawn in its own frame, with its front on +z, in `src/cours/`. A camera with unknown position, turn, roll, lens and rise was solved for each plate against the edges of the model. The fits used the 960 pixel previews. Full scans were not available when this was written, so fine ornament is still a reading of small images.

| Building | Plates | What fixes the scale |
|---|---|---|
| Poland | A45677, A45411S, A45678S | The 10.34 m width of the plot on the master plan |
| Sweden | A45526, A45691 | The basin shared with Poland, 27.2 m from front to front |
| Monaco | A45403 | The width of the plot on the plan |
| Japan | A45712S, A46150S | The Belgian tower behind the house in A46150S |
| Porte de la Concorde | A47212S | The spacing of the piers around the ring |

## Comparison cameras

Nine cameras are in `src/coursSurvey.ts`. A46150S has a full scan. The others compare against the 960 pixel preview until a larger copy can be fetched. A47214S repeats A47212S and is left out. A45411S was taken 17 m behind the Polish gate, inside the west end of the Dutch plot, so the stand-in for the Dutch pavilion now starts further east. The light for each plate is an estimate from its faint shadows.

## Read from the plates

- **Poland:** the faceted lantern, stepped gable, lettering, court and iron gate.
- **Sweden:** portico, blue wall, four pairs of reliefs, basin, urn, tubs and triton.
- **Monaco:** three doors to the avenue, three drawn panels above, jars and chairs.
- **Japan:** the two storeys, tiled roofs, chevron boards, woven panels, porch and bamboo fences.
- **Concorde:** ten piers in a ring, the statue of welcome, kiosks and barriers.

## Still uncertain

- Sides and backs that no plate shows are plain.
- The rooms behind the doors are shallow stand-ins, apart from the yellow and red salon in Monaco.
- The figures and Swedish reliefs have the right pose and size, but simplified modelling.
- Monaco's panels follow the composition of the drawings, not every line.
- The second plot marked for Japan on the plan keeps its placeholder.

[Before and after](../reviews/cours/README.md)
