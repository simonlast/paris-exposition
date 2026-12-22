# Shop cameras

Every photo orb opens the comparison viewer. These cameras were solved on 21 December 2026 from corners matched between each plate and the model. Heights, roll and pitch have weak priors, so a residual measures agreement with the current model. It does not establish the historical camera.

<<<<<<< HEAD
| Plate         | Shop                     | Points | RMS, percent of picture height | Main disagreement                                           |
| ------------- | ------------------------ | -----: | -----------------------------: | ----------------------------------------------------------- |
| CNAM-III-9    | Jungmann, north passage  |      8 |                            1.2 | Distant bank beyond the lamp                                |
| CNAM-XI-10    | Fourrures Weil           |      8 |                            3.3 | Case fronts. The sign is 1.7 or better                      |
| CNAM-XI-15    | Mme Pangon               |      9 |                            1.7 | Sign panels sit too low and are too short                   |
| CNAM-XI-17    | Fers émaillés            |     10 |                            0.5 | Side pier                                                   |
| CNAM-XI-21    | Chaussures Cécil         |     13 |                            1.9 | Cornice above the shop                                      |
| CNAM-XI-23    | Fourrures MAX            |      8 |                            1.1 | Awning, curtain and carved panel                            |
| CNAM-XI-26    | L’Acropole               |      9 |                            0.8 | Moved with the shop to plot 23. Bronze posts are simplified |
| CNAM-XI-30    | René Herbst              |     10 |                            1.9 | Folded door side, wallpaper and dress                       |
| CNAM-Jourdain | Francis Jourdain         |     10 |                            0.7 | Iron door and top shelf                                     |
| CH-Simultane  | Boutique Simultané, quay |     10 |                            2.2 | Awning, textiles and the open shelf                         |
| 753           | D.I.M., south approach   |      8 |                            0.7 | Terminal shop front                                         |
=======
| Plate | Shop | Points | RMS, percent of picture height | Main disagreement |
| --- | --- | ---: | ---: | --- |
| CNAM-III-9 | Jungmann, north passage | 8 | 1.2 | Distant bank beyond the lamp |
| CNAM-XI-10 | Fourrures Weil | 10 | 1.5 | Brackets beside the sign |
| CNAM-XI-15 | Mme Pangon | 9 | 1.7 | Sign panels sit too low and are too short |
| CNAM-XI-17 | Fers émaillés | 10 | 0.8 | Side pier |
| CNAM-XI-21 | Chaussures Cécil | 13 | 1.9 | Cornice above the shop |
| CNAM-XI-23 | Fourrures MAX | 8 | 1.1 | Awning, curtain and carved panel |
| CNAM-XI-26 | L’Acropole | 9 | 0.8 | Moved with the shop to plot 23 |
| CNAM-XI-30 | René Herbst | 10 | 1.9 | Folded door side, wallpaper and dress |
| CNAM-Jourdain | Francis Jourdain | 10 | 0.7 | Iron door and top shelf |
| CH-Simultane | Boutique Simultané, quay | 10 | 2.2 | Awning, textiles and the open shelf |
| 753 | D.I.M., south approach | 14 | 1.0 | Far sculpture base and a pylon corner |

The cameras of L’Acropole, Fers émaillés and Weil moved with their shops on 22 December, when the [east row](bridge-survey/symmetry.md) became regular. 753 was solved again with the rebuilt D.I.M. front.
>>>>>>> origin/main

[The crops](../public/photos/plates) come from the complete sheets by `tools/plates.py`. The boxes are in `src/plateCrops.json`. Boutique Simultané is plate 18 of Herbst’s 1925 album, [reproduced by Cooper Hewitt](https://www.cooperhewitt.org/wp-content/uploads/2011/04/694.jpg) under the Smithsonian’s [non-commercial terms](https://www.si.edu/termsofuse).

A73232XS stands 15 cm from A45593S and shows the same view, so it has no second orb.

Weil, Fers émaillés and D.I.M. were solved again on 22 December, after the eastern row was made regular.

## Match scores

`node tools/matchScore.mjs` draws every view and compares its outlines with the photograph. Give it photo ids to score only those. [The table](match-scores.md) is the baseline of 22 December. Low scores point to the views to look at first, but crowds, scaffolding and lost sky detail also cost points.

## General views

Solved the same way on 22 December. The last column is the largest thing still to correct in the scene.

| Photograph | View                             | Points | RMS, percent of picture height | Largest difference                                                                                      |
| ---------- | -------------------------------- | -----: | -----------------------------: | ------------------------------------------------------------------------------------------------------- |
| CNAM-II-10 | Porte d’honneur from inside      |      9 |                            0.9 | The dome behind is too slim and stands too far left                                                     |
| CNAM-III-5 | Porte d’honneur, outer pair      |     11 |                            3.5 | The bay under the relief is closed in the photograph and there is a fence                               |
| CNAM-II-80 | Italy, southeast corner          |     12 |                            1.0 | Banded brick and the pedimented side window are missing                                                 |
| CNAM-II-6  | Tourisme                         |      8 |                            3.1 | Vertical sign, terrace seats and the Grand Palais portal behind                                         |
| A47095     | La Maîtrise from the south       |     12 |                            2.3 | Stands 8 m nearer than the free fit (z 265), where a hall blocks the way. Hedges and chairs are missing |
| A45532S    | La Maîtrise, north side          |      6 |                            0.6 | The tower beyond has pavilion bays and a stepped base, not a plain office block                         |
| A47099     | Galerie des boutiques            |      8 |                            1.7 | The coil band runs on for at least fifteen bays. The scene has two                                      |
| A45418     | La Tamise and La Corne d’Or      |      8 |                            1.3 | Dance boat, lower terrace, striped awning over the first floor and the dome                             |
| 750        | Pont Alexandre III from the east |      6 |                            1.7 | April scaffolding and the contractor’s tramway, left out on purpose                                     |

Left out as near repeats: CNAM-II-70 of A47136S, CNAM-II-77 of A45536, A45588S of A45587S and A45687 of A45418.

## Photographs without an orb

The Musée des Arts décoratifs [forbids reuse without permission](https://madparis.fr/Legal-notice). Its views of Simultané from the avenue, Tétard, Pleyel, Florina, Alexandre, Dumas, Siegel, the west row and Becker Fils are links in the field notes. No open copy was found in a first search on 21 December 2026.
