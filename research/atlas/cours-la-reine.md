# Cours-la-Reine · Poland, Sweden, Monaco, Japan and the Porte de la Concorde

Each building is drawn in its own frame, with its front on +z, in `src/cours/`. A camera with unknown position, turn, roll, lens and rise was solved for each plate against the edges of the model. The fits used the 960 pixel previews. Full scans were not available when this was written, so fine ornament is still a reading of small images.

| Building             | Plates                                | What fixes the scale                                     |
| -------------------- | ------------------------------------- | -------------------------------------------------------- |
| Poland               | A45677, A45411S, A45678S              | The 10.34 m width of the plot on the master plan         |
| Sweden               | A45526, A45691                        | The basin shared with Poland, 27.2 m from front to front |
| Monaco               | A45403                                | The width of the plot on the plan                        |
| Japan                | A45712S, A46150S, report plate LXXXII | The Belgian tower behind the house in A46150S            |
| Porte de la Concorde | A47212S, report plate XXIII           | The spacing of the piers around the ring                 |
| Czechoslovakia       | A45401S, A46201, report plate XCIII   | The 10.34 m width of the plot on the master plan         |

## Comparison cameras

Thirteen cameras are in `src/coursSurvey.ts`. A46150S has a full scan. The others compare against the 960 pixel preview until a larger copy can be fetched. A47214S repeats A47212S, and A45400S and plate XCIII repeat A45401S, so they are left out. The two Czechoslovak plates are 800 pixel copies from the open data portal of the Hauts-de-Seine and carry the museum's mark in one corner. A45411S was taken 17 m behind the Polish gate, inside the west end of the Dutch plot, so the stand-in for the Dutch pavilion now starts further east. The light for each plate is an estimate from its faint shadows.

## Read from the plates

- **Poland:** the faceted lantern, stepped gable, lettering, court and iron gate.
- **Sweden:** portico, blue wall, four pairs of reliefs, basin, urn, tubs and triton.
- **Monaco:** three doors to the avenue, three drawn panels above, jars and chairs.
- **Japan:** the two storeys, tiled roofs, chevron boards, woven panels, porch and bamboo fences.
- **Concorde:** ten piers in a ring, the statue of welcome, its stepped base and relief, kiosks and barriers.
- **Czechoslovakia:** the prow in coral glass and grey board, the lion, the gilt figure, the two low wings, the fountain in its pointed bed and the kiosk.

## Placed from the 1925 plan

[Plumet's plan](https://cdm17210.contentdm.oclc.org/digital/collection/steedman/id/145) is drawn at 0.47 m per pixel with south at the top. In full scan pixels, x = (1156 − X) × 0.47 and z = (1400 − Y) × 0.47. It puts the ring of the Porte de la Concorde at (338.3, −155.3), 14.3 m east of the earlier estimate, and the star of the Czechoslovak fountain at (325.2, −135.5).

## Roofs and the Polish hall

[IGN's aerial photographs of 24 May 1925](https://data.geopf.fr/telechargement/download/pva/CF0A-1445/A-144_0025.tif) (A-144_0025 is the sharpest) show the roofs from above.

- **Poland:** two pale grey slopes meeting on a ridge, a light kerb round the lantern and nothing else. The width of the zinc sheets, the rolls between them and the gutters are too small to see and follow Paris practice. The dark edge flashing is in A45678S.
- **The hall under the lantern** follows A45684S, A45685S and A73293: black faceted columns, stepped beam, grey ceiling, black dado and a floor of large triangles. The exact floor pattern is only partly visible. Zofia Stryjeńska's painted panels are still blank.
- **Still to do:** Monaco has a pale rim, a dark gutter and a low skylight in four strips. Sweden has a dark ribbed roof with a round bite in each long side and two skylights.

## Still uncertain

- Sides and backs that no plate shows are plain.
- The rooms behind the doors are shallow stand-ins, apart from the yellow and red salon in Monaco.
- The figures and Swedish reliefs have the right pose and size, but simplified modelling.
- Monaco's panels follow the composition of the drawings, not every line.
- The Czechoslovak hall behind the prow is a plain shed on the plan's outline.
- The second plot marked for Japan on the plan keeps its placeholder.

[Before and after](../reviews/cours/README.md)
