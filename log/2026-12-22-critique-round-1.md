# Critics and judges now work from matched close-ups

22 December 2026 · Critique rounds · no change to the scene

## Worked

- `tools/closeups.mjs` cuts each detail from the largest scan we hold and draws the scene at the same crop in full resolution. It also stands a visitor a few steps from the main objects. About 40 seconds a photograph in a container.
- One shared brief each for the critic and the judge, `critique/critic.md` and `critique/judge.md`. They assume that the scene is fake and give a pass or fail for every close-up.
- The first ten photographs on release 11, one fresh critic each: no close-up passed. Each critic took under a minute and named faults that three earlier passes over whole pictures had missed, such as metre-wide leaves over the road to the main gate and daylight through the wall of the diamond pavilion.

- The second ten, the same day on release 11: no close-up passed here either. A47058S, A45501S, 750, CNAM-XI-15, A45418, A45557S, A45594S, 753, 696 and A47095.
- The third ten, the same day on release 11: no close-up passed for realism. In A45530 two passed for accuracy, the painted panels and the Delza disc. The ten are A45486, A45489, A45551, A47970, A73765X, A73764X, A45514, A46334S, A45530 and A45568S. The lines on the wine tower in A45489 and on the roof and the tiled building in A45551 are our own reading, not the critic's.
- The fourth ten, on release 12, and on the signs branch 1df20fed for the two Gant views: no close-up passed; one walking view of the gravel in A45415 did, narrowly. The ten are A47967S, A47096S, A45415, A46723S, A45678S, A46163S, A45420S, A45572S, CNAM-XI-30 and A47206S. A46723S, the Janniot group, is the worst photograph so far at 4.

## What they have in common

- Carving and statues read as melted wax in every view that shows any.
- Windows are black or grey boards: no reflection, nothing behind.
- Small patches of sun between leaves still show a fine woven pattern. It is in the soft edge of the sun's shadow, so the cure for the contact shading did not reach it.
- Curves close to the eye are made of visible straight pieces: gate screens, chains, scrolls, column bands.
- The large pavings are blurred and streaked, with nothing to look at.
- Photograph views have a nearly white sky and grey walls where the plate has brilliant ones.

- The second ten differ most by whole things that are missing or stand in the wrong place: the entrance front of the Collectionneur, the houseboat, the tram line on the quay, the seated stone woman on the bridge pylon, the brick pavilion and hedges opposite the French gallery.
- Far versions of objects sometimes stay when the camera is near. In 696 a tree in the forecourt is a heap of flat green polygons. In 753 the children on the bridge lamp are skittles, although the near version is good.
- In the third ten the nearest objects are the weakest: the archer in A45568S, the big pot and evergreens in A45514, the glass fountain in A45486, the barge in A73765X. Evergreens are a black pole or cone inside loose blades in every garden view.
- Critics given an incomplete folder still answer. One had only walking views because the drawing had not finished. Its report was thrown away and a fresh critic used. Pack a folder only once `whole.jpg` is there.
- In the fourth ten the subject of the photograph is often what fails: the statue group in A46723S, the marble nude in A45678S, the display figure in CNAM-XI-30, the sunburst in A47206S. Simple masses are right almost everywhere.
- The close-up tool photographed the painting in A45415 before it had loaded, and the critic called it blank. The find was struck out and its art grade raised by half. The tool now counts pictures that are still being fetched or decoded, and draws again. Look at a blank panel twice before you report it.

## First blind judging

The river branch at f535e562, against the release 10 that it was built on, one fresh judge a photograph.

| Photograph                          | Accuracy | Beauty | Outcome        |
| ----------------------------------- | -------- | ------ | -------------- |
| CNAM-II-10, new palace dome         | new      | new    | kept, 3 to 2.5 |
| A46137S, chariot and roofline moved | new      | tie    | kept, 3 to 2.5 |
| A45492, Invalides rebuilt           | new      | old    | a tie, 3 each  |
| A45560S, new roofs behind           | tie      | tie    | a tie, 3 each  |

Release 12 against release 11, and the south esplanade branch at 9e9b609a against release 11:

| Photograph                                  | Accuracy    | Beauty | Outcome                                                                                    |
| ------------------------------------------- | ----------- | ------ | ------------------------------------------------------------------------------------------ |
| CNAM-III-5, giant leaves gone from the gate | new         | new    | kept, still 3                                                                              |
| A47136S, Belgian front and frieze           | new         | new    | kept, still 3 after Simon's look                                                           |
| CNAM-II-10, small changes in the shade      | new, barely | tie    | kept, still 2.5                                                                            |
| A47963, Diamond pavilion                    | new         | new    | kept, 3 to 2.5 by the stricter rules                                                       |
| A47963, Diamond pavilion (branch)           | new         | old    | open: the branch lacks release 11's cure for the dotted shade, and that cost it the beauty |
| A45486, Cour des Métiers (branch)           | old         | new    | open: an invented hedge rings the fountain                                                 |

The arcade branch at e27785af against release 11. Its own thread had a judge first and then changed more, so these are fresh judges on the final pictures:

| Photograph                     | Accuracy | Beauty | Outcome                                   |
| ------------------------------ | -------- | ------ | ----------------------------------------- |
| A47099, arcade rebuilt         | new      | new    | kept, 3.5 to 2, closer in all 13 pictures |
| A45587S, Pomone and the arcade | new      | new    | kept, 3 to 2.5; the wall relief was lost  |

Six branches, each against the release that it was built on:

| Photograph                           | Branch                   | Accuracy | Beauty | Outcome                                                      |
| ------------------------------------ | ------------------------ | -------- | ------ | ------------------------------------------------------------ |
| A47058S, Collectionneur garden front | south esplanade 896eaad6 | new      | new    | kept, 4 to 2.5, closer in all 15 pictures                    |
| A45486, Lalique fountain             | south esplanade 896eaad6 | new      | new    | kept, 3 to 2.5; its chairs stand in the pool                 |
| A45514, Vacherot garden              | south esplanade 896eaad6 | new      | new    | kept, 3 to 2.5; pool and big pot are partly out of the frame |
| CNAM-III-5, outer gate               | main gate 15113be5       | new      | new    | kept, 4 to 2.5; the earlier version showed the wrong gate    |
| CNAM-II-10, gate from inside         | main gate 15113be5       | new      | new    | kept, 2.5; the dome had won once already, so no new round    |
| A46137S, gate from the avenue        | main gate 15113be5       | new      | new    | kept, 3 to 2.5                                               |
| 696, gate from above                 | main gate 15113be5       | old      | old    | lost: both lawns before the gate had gone                    |
| A45418, houseboat and La Tamise      | river 6398cc8e           | new      | new    | kept, 3.5 to 2.5                                             |
| A45492, avenue to the Invalides      | river 6398cc8e           | new      | tie    | kept, still 3, no round: the arches in front decide it       |
| CNAM-XI-23, Fourrures MAX            | bridge shops 0bc071f3    | new      | new    | kept, 3.5 to 2.5                                             |
| A45557S, French gallery north        | French gallery 8854191   | new      | new    | kept, 3.5 to 2                                               |
| A45594S, French gallery south        | French gallery 8854191   | new      | new    | kept, 3 to 2                                                 |

Release 13 against release 12, and branches against the release that they were built on:

| Photograph                           | Version                     | Accuracy | Beauty | Outcome                                                                           |
| ------------------------------------ | --------------------------- | -------- | ------ | --------------------------------------------------------------------------------- |
| A47122S, Cour des Métiers            | release 13                  | new      | new    | kept, 3 to 2.5; the vase and the lawns did it                                     |
| A45415, wine tower and its mural     | release 13                  | new      | tie    | kept, still 3; the painting is right, the posts and relief are not                |
| A45560S, Studium Louvre              | release 13                  | new      | new    | kept, 3 to 2.5, mostly by the refitted camera                                     |
| A46154, Le Poète                     | release 13                  | new      | new    | kept, still 3; only the painting changed                                          |
| A47967S, Gant front                  | signs 6f27a36d              | new      | new    | kept, 3 to 2.5                                                                    |
| A47967S, Gant window figures         | signs 20c00f79              | new      | new    | kept, 2.5; it answers the same critique, so no new round                          |
| A47096S, Gant across to Pomone       | signs 6f27a36d              | new      | new    | kept, 3 to 2.5                                                                    |
| A47058S, Collectionneur garden front | south esplanade a6d53305    | new      | new    | kept, 2.5, second round                                                           |
| A47963, Diamond pavilion             | south esplanade a6d53305    | new      | new    | kept, 2.5 to 2, second round                                                      |
| 696, gate from above                 | main gate 14d29def          | new      | new    | kept, 3 to 2.5, with its lawns back                                               |
| A47095 and A47206S, La Maîtrise      | arcade 461bb9da             | new      | new    | kept, 3 to 2 each; judged by a fresh agent of its own thread, small changes since |
| A45415, wine tower and its mural     | murals 054c11a4             | new      | tie    | kept, still 3; the blue and the dark moulding of the plate                        |
| A46154, Le Poète                     | murals 054c11a4             | new      | new    | kept, still 3; the moulding decided it                                            |
| CNAM-XI-15, Le Batik Français        | bridge shops bbc8f7da       | new      | new    | kept, 3.5 to 2, closer in all 11 pictures                                         |
| A47136S, Belgium                     | Cours-la-Reine 845bec74     | new      | new    | kept, 3.5 to 2.5, second round; figures, side frieze and stone still fail         |
| A45678S, Polish court                | release 14                  | new      | new    | kept, 3.5 to 3                                                                    |
| A45492, avenue to the Invalides      | release 14                  | tie      | tie    | not kept, 3                                                                       |
| CNAM-III-5, outer gate               | release 14                  | old      | old    | lost: milky haze and bleached stone                                               |
| A46147S, Sweden                      | release 14                  | old      | old    | lost: green cast on white walls                                                   |
| A45418, houseboat and La Tamise      | release 14                  | old      | new    | not kept, 2.5; the light bleaches the tent roof                                   |
| A47222, Mulhouse                     | south esplanade 1b87531d    | new      | new    | kept, 3.5 to 2.5; the front, fountain and beds are rebuilt from the plate         |
| A45514, pergola garden               | south esplanade 1b87531d    | new      | new    | kept, 2.5                                                                         |
| A47175S, Dutch entrance              | galleries ac947cf5          | new      | new    | kept, 3 to 2.5; clay reliefs fail                                                 |
| A46154, Le Poète                     | galleries ac947cf5          | new      | new    | kept, 3 to 2.5; black edges until the sky light is baked again                    |
| A45489, wine tower and pergola       | galleries ac947cf5          | new      | new    | kept, 2.5 to 2                                                                    |
| A45590, Place Clichy                 | release 15                  | new      | new    | kept, 3 to 2.5; the archer fails                                                  |
| A46137S, main gate                   | release 15                  | old      | tie    | not kept: the front tree hides the chariot and the lamp moved                     |
| A47967S, Gant windows                | signs bc19a233              | old      | new    | not kept as a whole; the glove display itself won                                 |
| A47096S, Gant garden                 | signs bc19a233              | old      | old    | not kept, compared with 6f27a36d; the rougher lawn decided it                     |
| A45568S, garden fence                | release 15                  | new      | new    | kept; fence and rosettes got worse                                                |
| A45678S, Polish court                | light 50c9c7c8              | new      | new    | kept; a new warm and blue seam on the side gallery                                |
| CNAM-III-5, main gate                | light 50c9c7c8              | new      | new    | kept, narrowly                                                                    |
| A45492, Nymphéas basin               | light 50c9c7c8              | new      | new    | kept                                                                              |
| A46147S, Sweden                      | light 50c9c7c8              | new      | new    | kept, narrowly; brown stains on the gravel                                        |
| CNAM-XI-30, René Herbst              | shops b5f40955              | new      | new    | kept, 3.5 to 2.5                                                                  |
| A47963, Diamond pavilion             | esplanade 3eb74533          | new      | new    | kept, 2.5 to 2, against the live site                                             |
| A45420S, blue barge                  | murals e591b53d             | new      | new    | kept, 3 to 2.5; timber got block joints, since corrected                          |
| A45557S, French gallery              | esplanade 3eb74533          | new      | new    | kept, 3 to 2.5; only the chairs changed                                           |
| A47222, Mulhouse                     | esplanade 3eb74533          | new      | new    | kept, 3.5 to 2.5, against the live site                                           |
| A46722S, child on the ball           | esplanade 3eb74533          | new      | new    | kept, 3.5 to 2.5, all twenty pictures                                             |
| A47099, arcade                       | arcade 00b22229             | new      | old    | not kept; closer in every picture, but the sky turned blank white                 |
| A47095, La Maîtrise                  | release 16                  | new      | new    | kept, 3 to 2.5                                                                    |
| A47136S, Belgium                     | release 16                  | new      | new    | kept, 3.5 to 2.5                                                                  |
| A47154, small arch                   | murals 9c8e5d48             | new      | new    | kept, 3 to 2.5                                                                    |
| A47963, Diamond pavilion             | esplanade 187d5192          | new      | new    | kept, 2.5                                                                         |
| A45514, pergola garden               | esplanade 187d5192          | new      | new    | kept, 3 to 2, all seventeen pictures                                              |
| A47222, Mulhouse                     | esplanade 187d5192          | split    | split  | not kept; paper geraniums, brown beams, broken basin water                        |
| A47099, arcade                       | arcade 2f6ea0bc             | new      | new    | kept, 3 to 2.5, all thirteen pictures                                             |
| A46137S, main gate                   | italy 67cd3e64              | new      | new    | kept, 3 to 2.5                                                                    |
| A45489, Dutch side                   | galleries 3ddb1796          | new      | new    | kept, 2.5 to 2                                                                    |
| A47910, Italy's hall                 | italy 32576e07              | new      | new    | kept, 3 to 2.5                                                                    |
| A45557S, French gallery              | galleries 3ddb1796          | new      | new    | kept, 3 to 2.5                                                                    |
| A45530, bridge ceiling               | murals 9c8e5d48             | new      | new    | kept, 3 to 2.5; one shop lost its sign                                            |
| CNAM-XI-15, Le Batik Français        | shops 017f1e60              | new      | new    | kept, 3.5 to 2, all eleven pictures                                               |
| A45578S, avenue by Mulhouse          | galleries 3ddb1796          | new      | new    | kept, 3 to 2.5                                                                    |
| A45415, wine tower court             | murals 699bf567             | new      | new    | kept, 3.5 to 2.5                                                                  |
| A47222, Mulhouse                     | esplanade 222f080c          | new      | new    | kept, 3 to 2                                                                      |
| A45514, pergola garden               | esplanade 222f080c          | old      | old    | not kept; tiny flowers in the front pot, lamp in the gap                          |
| A47099, arcade                       | arcade 3abe1dfa             | new      | new    | kept, 2.5                                                                         |
| A47963, Diamond pavilion             | esplanade 222f080c          | new      | new    | kept, 2.5 to 2                                                                    |
| A47967S, Gant pavilion               | Gant 27ba17b3               | new      | new    | kept, 3 to 2                                                                      |
| A47095, La Maîtrise                  | arcade fe4ca615             | new      | new    | kept, 3 to 2.5, all seventeen pictures                                            |
| CNAM-XI-30, René Herbst              | shops a7a1c92f              | new      | new    | kept, 2.5; the fascia is now too dark                                             |
| CNAM-XI-15, Le Batik Français        | shops a7a1c92f              | tie      | tie    | no visible change from 017f1e60                                                   |
| A45514                               | south esplanade d86aabce    | new      | new    | kept over 187d5192, 2.5                                                           |
| A47910, Italy's hall                 | italy 82b00a71              | new      | new    | kept, 3 to 2.5                                                                    |
| A46137S, main gate                   | release 19                  | old      | old    | lost to italy 67cd3e64: the rebuilt palace horses and urns                        |
| A46137S, main gate                   | release 19 against 36675529 | new      | new    | better than the version live last night, 2.5                                      |
| A47963, Diamond pavilion             | release 19 (55b7568b)       | new      | new    | kept, 2.5                                                                         |
| A45489, Dutch side                   | galleries b2470b97          | new      | new    | kept, 2.5                                                                         |
| CNAM-XI-23, Max, furrier             | shops dba02deb              | new      | new    | kept, 3 to 2.5                                                                    |
| CNAM-Jourdain, Francis Jourdain      | shops 766ecaac              | new      | new    | kept, 3 to 2                                                                      |
| CNAM-XI-21, Chaussures Cécil         | shops 766ecaac              | new      | new    | kept, 3 to 2                                                                      |

- A photograph can stay at 3 while one part of it is nearly done. Le Poète alone would get 1.5, but the post in front of it, the reliefs and the missing pergola decide the whole. Grade the part in the notes, so that nobody redoes the good piece.
- Judge a branch only on photographs that it changes. The murals branch drew A46154 exactly as release 13 does, and the judge found nothing between them. Compare the two pictures by eye first.
- Objects placed for one photograph can block another. The post of A45415 stands right in front of the fresco in A46154, where the plate shows an open wall.

- One cure can break another view. The gate's new forecourt was right in three street photographs and took the lawns out of the one from above. Draw every photograph that sees the place before you hand a branch over.

- Judges are too kind to a version that is much better than the last. One gave the Belgian front's stone a 2. Simon saw the same stone, frieze and door carving live and called them very fake. Flat stone, waxy figures and block ornament are now plain fails in `critique/rules.md`, and judges grade against the real place, not against the other picture.
- Draw a branch against the release that it was built on. Against a newer one, the judge sees changes that belong to somebody else.
- A new dome under a grey haze loses its beauty even when its shape is better.
- The same branch moves the summer clock by half an hour. That changes which faces are in sun in the walking views, and the judge counted it. Compare light changes on their own.
- Release 14's light won once, tied twice and lost twice. Grass throws a green cast on shaded white walls, sunlit stone lost its warmth, and narrow edges show saw-toothed strips of light. It bleaches pale cloth such as La Tamise's tent roof. Judge a change of light on at least four places before it goes out.
- The shop that was rebuilt whole from its plate, frame, lettering and goods together, gained more in one step than any photograph that was corrected piece by piece.

## Open

- The corrected light won all four. A warm and blue seam in the Polish court and brown stains beside Sweden are left.

Lessons from release 15:

- The drawing tool counted fetched pictures but not plain images, so Italy's hall was drawn with bare walls and a white bowl. `tools/closeups.mjs` now waits for both. Before believing that a painting is missing, look at the close-ups of the same drawing.
- A place can lose without anyone working on it. The main gate lost to its own branch because a tree and a lamp moved in the same release. Judge the joined release as well as the branch.
- What fails first is nearly always a figure: the archer, the welcome statue, the Dutch reliefs and Britain's arms each hold a whole picture back.
- A blank white sky loses a picture that is closer in everything else. The plates are pale because of the emulsion. Match the softness of their light on the building, and keep a sky with depth.
- Compare the two drawings by eye before a judging. The arcade branch changed nothing that A45590 sees, so it was not judged.

## Release 19 against last night

Eighteen photographs of the live release (9bb5d5d3) were judged blind against the version live when the night began (36675529), whole views and close-ups only. Seventeen won on both accuracy and beauty. The view under the bridge arch was a split, because its shops had become empty.

| Photo      | Release 19 against last night | Accuracy | Beauty        | Result |
| ---------- | ----------------------------- | -------- | ------------- | ------ |
| CNAM-XI-15 | 9bb5d5d3                      | new      | new           | 2      |
| A47222     | 9bb5d5d3                      | new      | new           | 2      |
| A47095     | 9bb5d5d3                      | new      | new           | 2      |
| A45514     | 9bb5d5d3                      | new      | new           | 2      |
| A47967S    | 9bb5d5d3                      | new      | new           | 2      |
| A47963     | 9bb5d5d3                      | new      | new           | 2      |
| A45489     | 9bb5d5d3                      | new      | new           | 2      |
| A47099     | 9bb5d5d3                      | new      | new           | 2      |
| A45415     | 9bb5d5d3                      | new      | new           | 2.5    |
| A47910     | 9bb5d5d3                      | new      | new           | 2.5    |
| A46722S    | 9bb5d5d3                      | new      | new           | 2.5    |
| A46137S    | 9bb5d5d3                      | new      | new           | 2.5    |
| A45557S    | 9bb5d5d3                      | new      | new           | 2      |
| CNAM-XI-30 | 9bb5d5d3                      | new      | new           | 2.5    |
| A47136S    | 9bb5d5d3                      | new      | new           | 2.5    |
| A47154     | 9bb5d5d3                      | new      | new           | 2.5    |
| A45420S    | 9bb5d5d3                      | new      | new           | 3      |
| A45530     | 9bb5d5d3                      | new      | old, narrowly | 2.5    |

## Release 19.1 (804dbd7b)

| Photo                                          | Against            | Accuracy      | Beauty        | Result                                                                 |
| ---------------------------------------------- | ------------------ | ------------- | ------------- | ---------------------------------------------------------------------- |
| A47963, Diamond pavilion at its measured size  | 9bb5d5d3           | new           | new           | kept, 2.5 to 2                                                         |
| A45523S, Italy front                           | main gate 14d29def | new           | new, narrowly | kept, still 3: statues missing                                         |
| A46723S, Janniot's group at the Collectionneur | release 12         | new           | new           | kept, 3.5 to 2                                                         |
| A46137S, main gate                             | 9bb5d5d3           | new           | new, narrowly | kept, still 2.5: better palace horses and urns                         |
| A45514, pergola garden                         | 9bb5d5d3           | new, narrowly | new           | kept, still 2.5 by this judge                                          |
| A47212S, Porte de la Concorde                  | release 15         | new           | new           | kept, 3 to 2.5, all eight pictures                                     |
| A45492, Sèvres water garden                    | light 50c9c7c8     | new           | new           | kept, 3 to 2.5                                                         |
| A47971S, applied arts pavilion                 | release 15         | new           | new           | kept, 3 to 2.5                                                         |
| A45501S, Sèvres arch                           | release 11         | new, narrowly | new           | kept, 3.5 to 3 by this judge                                           |
| A45678S, Polish court                          | light 50c9c7c8     | new           | new           | kept, 3.5 to 3 by this judge                                           |
| 750, the bridge from the river                 | release 11         | old, narrowly | new, narrowly | split: the right quay ends in open water                               |
| A45520S, Sèvres garden and urn                 | release 12         | new           | new           | kept, 3 to 2.5                                                         |
| A45583S, Sèvres garden and fountain            | release 12         | new, narrowly | new           | kept, 3 to 2.5                                                         |
| CNAM-II-6, Tourisme                            | release 14         | new           | new           | kept, 3.5 to 2.5                                                       |
| 753, the bridge at the inauguration            | release 11         | old, narrowly | old, narrowly | worse than release 11: shallow carving, blank porch board, road stains |
| A46215S, Sèvres urns                           | signs 6f27a36d     | old, narrowly | new           | split, 2.5: an invented spire and an open gap by the tower             |
| A46147S, Sweden                                | light 50c9c7c8     | new           | new           | kept, 3 to 2.5, all seven pictures                                     |
| A45591S, Lambert garden on the terrace         | release 12         | new, narrowly | new, narrowly | kept, 3.5 to 3 by this judge                                           |
| A45572S, La Maîtrise and the gallery           | release 12         | new           | new           | kept, 3 to 2.5                                                         |

## Release 19.2 (fbe34ee9) and later branches

| Photo                                                | Version                    | Against                   | Accuracy      | Beauty         | Result                                                                                                                                         |
| ---------------------------------------------------- | -------------------------- | ------------------------- | ------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| A45514, pergola garden                               | esplanade c3936dff         | 804dbd7b                  | new           | new, narrowly  | kept, 2.5 to 2                                                                                                                                 |
| 750, the bridge from the river                       | fbe34ee9                   | 804dbd7b                  | new           | old, narrowly  | split, 4 to 3: tracks and tree are in, the gravel is black pyramids                                                                            |
| A46137S, main gate                                   | fbe34ee9                   | 804dbd7b                  | new           | new            | kept, still 2.5: the screens are open now                                                                                                      |
| A47963, Diamond pavilion                             | esplanade c3936dff         | 804dbd7b                  | new, narrowly | new, slightly  | kept, 2: dark roof bars                                                                                                                        |
| A47910, Italy's entrance hall                        | fbe34ee9                   | 9bb5d5d3                  | tie           | new, by a hair | tie, still 2.5: the same picture                                                                                                               |
| pc-christofle, Christofle from close by              | esplanade c3936dff         | first critique            |               |                | 2.5: carving, porch marble and the lion group behind                                                                                           |
| 753, D.I.M. at the inauguration                      | fbe34ee9                   | release 11                | new, narrowly | tie            | kept, still 3: the lost ground of 19.1 is made up                                                                                              |
| A45523S, Italy's front in June                       | italy 73d15237             | 804dbd7b                  | new           | new            | kept, 3 to 2.5: dark setts and tram rails                                                                                                      |
| A45420S, Poiret's quay                               | cours eeb3bf64             | 9bb5d5d3                  | new           | new            | kept, 3 to 2.5: the carousel and pavilion stand in the view                                                                                    |
| A47222, the house with the patterned gable           | esplanade 6f66714b         | 9bb5d5d3                  | new           | new            | kept, 2.5 to 2: roof, windows and pergola                                                                                                      |
| A45693S, Porte d'Orsay                               | italy 73d15237             | 36675529                  | new           | new            | kept, 3 to 2.5: the painted canvas hangs clear between the trees                                                                               |
| A46722S, the rose garden and the child on the ball   | esplanade 6f66714b         | 9bb5d5d3                  | new           | new            | kept, 2.5: roses and a leafy middle tier                                                                                                       |
| 750, the bridge from the river                       | fbe34ee9                   | 36675529                  | new           | old, narrowly  | split again, for the same black gravel                                                                                                         |
| A45514, pergola garden                               | esplanade 6f66714b         | c3936dff                  | tie           | new, narrowly  | kept; this judge graded both 2.5. The pink shrubs hide the steps                                                                               |
| A45549S, the patterned gable house from the road     | esplanade 6f66714b         | 36675529                  | new           | new            | kept, 3 to 2: pergola, conifers and hedge stand right                                                                                          |
| A45591S, Lambert's garden to the south               | lambert 68e6dcfc           | 804dbd7b                  | new           | new, narrowly  | kept, 3.5 to 3: shafts, lean-to and lamp; the statue still fails                                                                               |
| A45578S, the avenue by the patterned gable house     | esplanade 6f66714b         | 36675529                  | new           | new            | kept, 3 to 2, best in all eight pictures                                                                                                       |
| A45572S, La Maîtrise, north terrace                  | lambert 68e6dcfc           | 804dbd7b                  | new           | new, narrowly  | kept, still 2.5: flower bed, kerb and frieze                                                                                                   |
| A47095, La Maîtrise                                  | lambert 68e6dcfc           | 9bb5d5d3                  | new, narrowly | tie            | kept, still 2.5: truer camera on the arcade, the porch is cut                                                                                  |
| CNAM-II-65                                           | release 20 (4ca59e60)      | first critique            |               |                | 3: the carved figure and the enclosing trees are missing                                                                                       |
| A45499S, Primavera's shop side                       | lambert 68e6dcfc           | release 14                | new           | new            | kept, 3.5 to 3: statue, lawn and fence are in                                                                                                  |
| A47096S, Lambert's garden, a foliage test photo      | release 20                 | first critique            |               |                | 2.5: the tubs have disc leaves and ball flowers                                                                                                |
| A45486, the glass fountain and the gate              | release 20                 | first critique            |               |                | 3: cream road, plaster-like glass                                                                                                              |
| A45403, Monaco                                       | release 20                 | first critique            |               |                | 2.5: door iron, leaves over the lettering                                                                                                      |
| A45568S, the archer and Primavera                    | lambert 68e6dcfc           | release 15                | new           | new            | kept, 3.5 to 3: fence, chairs and sky; the archer still fails                                                                                  |
| A45494, the Collectionneur from the Nymphéas garden  | release 20                 | first critique            |               |                | 3: the children in the arches are bald dolls                                                                                                   |
| A45532S, La Maîtrise, north side                     | release 20                 | first critique            |               |                | 3: a wall across the garden, wrong jars, few roses                                                                                             |
| A45693S, Porte d'Orsay                               | italy a8b4e540             | italy 73d15237            | new           | new            | kept, 3 to 2: the two booths, clear dark trees                                                                                                 |
| CNAM-II-51, the Halte-relais                         | release 20                 | first critique            |               |                | 3: leaves like confetti, empty terrace, no great shrub                                                                                         |
| A46201, the fountain, the prow and the lion wall     | release 20                 | first critique            |               |                | 3: no chestnut wall, wax fountain figure                                                                                                       |
| A47152S, Pomone's front                              | release 20                 | first critique            |               |                | 2.5: sparse wire screen, one glowing face on the crown                                                                                         |
| A47970, La Stèle and Évolution                       | release 20                 | first critique            |               |                | 3: opaque glass wall, black side entrance                                                                                                      |
| A73765X, the painted barge and the far bank          | release 20                 | second critique           |               |                | 3: gangway and mast missing, sparse deck                                                                                                       |
| A73765X, the painted barge and the far bank          | release 20                 | release 11                | new, narrowly | new            | kept, 3 to 2.5; the white restaurant across the river lost its arches                                                                          |
| A45587S, Pomone from the garden                      | release 20                 | arcade e27785af           | new           | new            | kept, still 2.5: planting; one wall panel burns white                                                                                          |
| A73764X, the bridge and the barges                   | release 20                 | release 11                | new, narrowly | new            | kept, still 2.5: light, trees and the painted barge                                                                                            |
| A45626S, the Halte-relais in colour                  | release 20                 | first critique            |               |                | 3: no white building behind, empty terrace, chip flowers                                                                                       |
| A46334S, the great urns towards the wine tower       | release 20                 | release 11                | new, narrowly | new            | kept, still 3: the wine tower is not in the view                                                                                               |
| A46211S, Roubaix-Tourcoing                           | release 20                 | first critique            |               |                | 3: pale smooth brick, printed carving, tunnel door                                                                                             |
| A46200, Roubaix-Tourcoing and Nancy                  | release 20                 | first critique            |               |                | 3: Nancy stands across the sign, no chairs, no leafy column                                                                                    |
| A46213S, Nancy et l'Est                              | release 20                 | first critique            |               |                | 2.5: a lamp post across the view, mirrored carving, black portal                                                                               |
| A47908, inside the British gallery                   | release 20                 | first critique            |               |                | 3: matt floor, flat ceiling, missing sculpture                                                                                                 |
| A47973, the portal of Nancy                          | release 20                 | first critique            |               |                | 3: other glass panels, capsule fountain, floating light strips                                                                                 |
| A73293, the painted room with the carved posts       | release 20                 | first critique            |               |                | 3: the painting is cut where a post hid it                                                                                                     |
| A45684S, the painted room in July and August         | release 20                 | first critique            |               |                | 2.5: blank maroon wall where the glazed door stood, light too even                                                                             |
| GARVEST-1925, the painted hall with its door open    | release 20                 | first critique            |               |                | 3.5: no glazed hood, no lattice doors, statue hidden                                                                                           |
| A45673S, the patio by the Constantine gate           | release 20                 | first critique            |               |                | 3: dead water, blurred mosaic, see-through doorway                                                                                             |
| A45675S, the toy village                             | release 20                 | first critique            |               |                | 2.5: blank paving, blobs on the painted arch, plain JOUET letters                                                                              |
| A45420S, Poiret's barges with the rebuilt Lévy house | 58dabd0e                   | eeb3bf64                  | new, clearly  | new, narrowly  | 3 to 2.5: whole sign and round posts in place                                                                                                  |
| A47188S, the gabled toy shops                        | release 20                 | first critique            |               |                | 3: same toys in every window, smooth roofs, ridge stripes lean the wrong way                                                                   |
| A47247, the mill and house of the toy village        | release 20                 | first critique            |               |                | 3: striped column in the way, clay for thatch, no trees behind                                                                                 |
| A73764X, the Invalides with the rebuilt Lévy house   | 58dabd0e                   | release 20                | new           | tie            | 2.5: house in its right place, a tree hides half of it                                                                                         |
| A47224S, the doll shop of the toy village            | release 20                 | first critique            |               |                | 3: cloned dolls, clay eave, column bands in the wrong order                                                                                    |
| A46172S, court with paintings, bronzes and fountains | release 20                 | first critique            |               |                | 3: coffers, steps and the carved fountain missing                                                                                              |
| A47172, east wall of the Cour des Métiers            | release 20                 | first critique            |               |                | 3: hedge hides the basin, jar too high, waxy pillar reliefs                                                                                    |
| A47198S, the garden of the toy village               | release 20                 | first critique            |               |                | 3: clay eave, repeated toys, thick wire edging                                                                                                 |
| A47249S, the gate on the rue Fabert                  | release 21                 | first critique            |               |                | 3: smooth wall, branch in the way, sparse lattice                                                                                              |
| A47245S, the painted arch of the toy village         | release 20                 | first critique            |               |                | 3: blue bands on the arch, roof edge over the lamp, wide pickets                                                                               |
| A47196S, the toy village from the north arch         | release 20                 | first critique            |               |                | 3: left pavilion's sculpted roof and sign missing, yard fence open                                                                             |
| A47186S, the lane of the toy village                 | release 20                 | first critique            |               |                | 3: low roof for a lumpy dome, open window, fat blue awnings                                                                                    |
| A47983, the door of class 7                          | release 20                 | first critique            |               |                | 3.5: five statues missing, a trunk over the column                                                                                             |
| A47965S, the decorators' court                       | release 20                 | first critique            |               |                | 3.5: five statues missing, waxy reliefs, no room behind the door                                                                               |
| A47920, the main gate with the Grand Palais          | release 20                 | first critique            |               |                | 2.5: screens dissolve, soft tower crowns, road without setts                                                                                   |
| A47092S, the diamond pavilion's dome                 | release 20                 | first critique            |               |                | 3: awnings over the lettering, trees missing, dark ribs                                                                                        |
| A45542S, the Spanish porch                           | 7e586763                   | first critique            |               |                | 2.5: lettering matches; arms, trees and white walls do not                                                                                     |
| A73233X, Porte Université-Fabert with its new signs  | d67d602f                   | first critique            |               |                | 2.5: letters match; faceted plumes, bulging canopy                                                                                             |
| A45542S, the Spanish porch with ESPAÑA redrawn       | 7e586763                   | release 21                | new           | new, narrowly  | 3 to 2.5: letters, frame and size of the arms                                                                                                  |
| A48046S, the gate from the fence with posters        | d67d602f                   | first critique            |               |                | 3: giant plumes, banner and MÉTRO sign missing                                                                                                 |
| A45526, Sweden's portico and urn                     | release 21                 | first critique            |               |                | 3: chestnuts missing, waxy sculpture, bald bush                                                                                                |
| A47114, Porte Université-Constantine                 | d67d602f                   | first critique            |               |                | 3: leaves over tower and METRO sign, flat obelisks                                                                                             |
| A46205, the horticulture pavilion                    | d67d602f                   | first critique            |               |                | 3: asphalt for gravel, melted carving, stepped shadow                                                                                          |
| CNAM-II-23, the statue of welcome                    | release 21                 | first critique            |               |                | 3: climber missing, faceless figure, blank inscription                                                                                         |
| CNAM-II-74, Copenhagen's two porcelain pavilions     | d67d602f                   | first critique            |               |                | 2.5: daisies too tall, no slabs, window without reflections                                                                                    |
| A48006S, Algeria                                     | d67d602f                   | first critique            |               |                | 3: well placed; blank windows, wrong tile pattern, grey walls                                                                                  |
| A47919S, Italy's front in low winter sun             | release 21                 | main gate 14d29def        | old, narrowly | new, narrowly  | 3: split; brick too loud, white post, statues missing                                                                                          |
| 753, D.I.M. at the inauguration                      | release 22                 | release 19.2              | new           | new, modestly  | kept, 3 to 2.5: open lit window and carved towers; pylon statue missing, bare road                                                             |
| A46334S, Sèvres, the great urns                      | Sèvres garden 61c41333     | release 20                | new           | new            | kept, 3 to 2.5: tower and gate piers in place; scrolls blank, road without setts                                                               |
| A45494, Sèvres arches towards the round salon        | Sèvres garden 61c41333     | release 20                | new           | new            | kept, 3 to 2.5: arches in place and in size; children faceless, blotched brick                                                                 |
| A46215S, Sèvres, urns and wine tower                 | Sèvres garden 61c41333     | release 19.1              | new           | new            | kept, 2.5: tower complete and in place; spirals of the urns lost, blotched arches                                                              |
| A45501S, Sèvres, the veined arch and pool            | Sèvres garden 61c41333     | release 19.1              | new           | new, narrowly  | kept, still 3: right wall and chain behind; figure and marble fail, kiosk missing                                                              |
| A47136S, Belgium                                     | release 22                 | release 19                | new           | new            | kept, 2.5: side frieze filled; but the left figures of the front frieze are shattered live                                                     |
| A45611S, Bretagne's tea terrace                      | release 22                 | first critique            |               |                | 3: piers like tile, blank porch, thin climbers                                                                                                 |
| A45689S, Bretagne's Ti Breiz                         | release 22                 | first critique            |               |                | 2.5: smooth walls, wax relief, tree over the roof, chairs that are not there                                                                   |
| A45568S, the woman with the sword                    | release 23                 | trees and shade of 14:10  | new           | new            | kept, 3 to 2.5: the real statue in place of a wooden dummy; the carved post fails                                                              |
| A45590, Place Clichy, terrace and gallery            | release 23                 | release 15                | new           | new            | kept, 2.5: the real statue, dark glass; paving joints lost, crouching figure melted                                                            |
| A45571X, Place Clichy through the gallery            | release 23                 | first critique            |               |                | 3: camera too far back, letters collide, thin beds, arch missing                                                                               |
| A45499S, Place Clichy, both pavilions                | release 23                 | trees and shade of 14:10  | new           | new            | kept, 3 to 2: the stone nude is whole, with her face and leaves; blank ground, smeared gilding                                                 |
| A45572S, La Maîtrise, north terrace                  | release 23                 | trees and shade of 14:10  | new           | new, narrowly  | kept, 2.5: the nude reads as a figure; paving joints lost, gilded group dull                                                                   |
| A45532S, La Maîtrise, north side                     | release 23                 | trees and shade of 14:10  | new           | new, narrowly  | kept, 3 to 2.5: urns and nude right; grey pier at the edge, left jar missing                                                                   |
| A45494, Collectionneur from the Nymphéas             | south esplanade d9930200   | Sèvres garden 61c41333    | new           | new            | kept, 2.5: near arch whole with its studs; dolls on the arches, slatted gallery roof, chairs before the group                                  |
| A45501S, Nymphéas garden, two arches in line         | south esplanade d9930200   | Sèvres garden 61c41333    | new           | new            | kept, 3 to 2.5: marble arch and domed pavilion right; doll on the arch, step too large                                                         |
| A46215S, Sèvres, the great urns                      | south esplanade d9930200   | Sèvres garden 61c41333    | new           | new            | kept, 2.5: urns carved all round again; rosettes missing, apartment block in the gap                                                           |
| A47981S, Janniot group and the wine tower            | south esplanade d9930200   | first critique            |               |                | 3: overexposed, group like clay, dolls on the arches, trees one green wall                                                                     |
| A47136S, Belgium from the avenue                     | release 25                 | release 22                | new, clearly  | new, narrowly  | kept, 3 to 2.5: the two broken figures are whole; clay skin, name on a slab that sticks out                                                    |
| A45420S, the barges from the bridge                  | release 25                 | release 22                | new           | new            | kept, 3 to 2.5: Poiret’s barge rebuilt with lattice, stepped deck and dog; blank quay wall, pale river                                         |
| A45587S, Pomone and the arcade                       | release 25                 | release 20                | new           | new, modestly  | kept, 3 to 2.5: the white hole in the roof crown is gone; repeated wall relief, mown strip in the lawn                                         |
| A47152S, Pomone, front                               | release 25                 | release 20                | new           | new            | kept, 3 to 2: screen, dark marble strips and green glass fountains right; printed marble, wire-line door                                       |
| A45549S, Mulhouse, the flower border                 | release 25                 | release 22                | new           | new            | kept, 2.5 to 2: box edging and blue drifts right; flat lawn, paved corner, thin hedge                                                          |
| A47136S, Belgium from the avenue                     | cours 9f41322a             | release 25                | new           | new            | kept, 2.5 to 2: two draped women and trees before the tower; side frieze still stock figures                                                   |
| A47212S, Porte de la Concorde from the square        | cours 9f41322a             | release 19.1              | new           | new, narrowly  | kept, 2.5: trees fill the gaps between the piers; faceless statue, Eiffel Tower too visible, pale caps                                         |
| A46201, Czechoslovakia                               | cours 9f41322a             | release 20                | new, clearly  | new            | kept, 3 to 2.5: the chestnuts fill the right side; both figures and the lion fail                                                              |
| A47154, bridge shops, Lina Mouton                    | bridge shops b1e0519d      | release 19                | old           | old, narrowly  | not kept, 2.5 against 2: Pleyel’s awning is gone and Ecker’s window is a beige box; its new figure is better                                   |
| 753, the opening, D.I.M.                             | bridge shops b1e0519d      | release 22                | tie           | tie            | no change to see: pylon’s seated figure still missing, lamp figures without faces                                                              |
| A45578S, Mulhouse and Lyon                           | release 25                 | release 22                | new           | new            | kept, 2.5 to 2: the beds have the plate’s leaves and colours; flat box edging, black dormers                                                   |
| A45520S, Sèvres, urns and arches from the south      | release 25                 | release 19.1              | new, clearly  | new            | kept, 3 to 2.5: layout now right, red marble arches; wax bronzes, blank arch linings                                                           |
| A45583S, Sèvres, through the arches                  | release 25                 | release 19.1              | new           | new, modestly  | kept, 3 to 2.5: right pavilion and marble; wax bronzes in the wrong poses, ENTRÉE missing                                                      |
| A45492, Sèvres, basin to the Invalides               | release 25                 | release 19.1              | new           | new            | kept, 3 to 2, round 3: red marble, pool with lilies; bald wax figures, bare canes                                                              |
| A45523S, Italy, front and brickwork                  | release 25                 | release 19.2              | new           | new            | kept, 3 to 2.5, round 3: the niches have their statues, but the left one is the wrong figure                                                   |
| A45702S, Alsace, front                               | release 25                 | first critique            |               |                | gap 2.5: right arrangement; thin steps, sky through the roof edge, capitals and planting plain                                                 |
| A47993, Bretagne in September                        | release 25                 | first critique            |               |                | gap 2.5: blue joinery and rooflines right; blank render, slit in the chimney, no mesh fence                                                    |
| A45501S, Sèvres, the girl on the arch                | f920f990 (south esplanade) | d9930200                  | new           | new            | kept, 3.5 to 2.5: the bald wax doll is now the bobbed girl of the photograph; one clay tone, pasted marble veins                               |
| A45520S, Sèvres, urns and arches from the south      | f920f990 (south esplanade) | release 25                | new           | new            | kept, 3 to 2.5, round 3: children with faces, planters, chains, blue globe; bowl off centre, toothed pier edges (right, see A45505) too coarse |
| A45583S, Sèvres, through the arches                  | f920f990 (south esplanade) | release 25                | new           | new            | kept, 3 to 2.5, round 3: children with faces, carved urns; toothed pier edges (right, see A45505) too coarse                                   |
| A47983, decorators’ court, class 7 door              | 0fc1bc89 (class seven)     | release 20                | new           | new            | kept, 3.5 to 3: open door, lamp, hut, column; five statues still missing                                                                       |
| A47965S, decorators’ court, front with the reliefs   | 0fc1bc89 (class seven)     | release 20                | new           | new, narrowly  | kept, 3.5 to 3: door and beds right; all statues missing, canopy face and steps lost                                                           |
| A47154, bridge shops, Lina Mouton and Ecker          | 235d8a2d (bridge shops)    | release 19                | new           | new            | kept, 2.5 to 2: the awning is back, veiled bride and spotted cape in the windows; carving still soft                                           |
| A46163S, foreign gallery, the painted gable          | 3fcb419d (painted gable)   | release 12                | new           | new            | kept, 3.5 to 2, the biggest step so far: right view, daylight at the end of the walk; reliefs melted                                           |
| A47229S, stained glass, La Mer                       | release 25                 | first critique            |               |                | gap 2, the best first critique so far: the real window line for line; sooty bars, burnt whites, tile grid                                      |
| A47232S, stained glass, Titania                      | release 25                 | first critique            |               |                | gap 2: the real window; glass too smooth, stray bright lines, neighbouring panels missing                                                      |
| A47239S, stained glass, L’Assomption                 | release 25                 | first critique            |               |                | gap 2: the real window; black box round it, whites burnt out, lettered label missing                                                           |
| A47240S, stained glass, La Pêche                     | release 25                 | first critique            |               |                | gap 2: the real window; grey bars, waves without glints, hard black frame                                                                      |
| A47175S, foreign gallery, Dutch entrance             | release 25                 | ac947cf5 (Dutch entrance) | new           | new            | kept, 2.5 to 2: sunlit gate, ironwork, balcony; front left hedge lost, reliefs melted                                                          |
| A45560S, Louvre from the avenue                      | release 25                 | release 13                | new, clearly  | new            | kept, 3 to 2: kiosk, gate posts, lamp and awnings in place; smeared road, sign grey on grey                                                    |
| A45405, French West Africa                           | release 25                 | first critique            |               |                | gap 3: strong mass and right arrangement; plaster smooth or like bark, blank porch, melted carving                                             |
| A45444S, Tunisia and French West Africa              | release 25                 | first critique            |               |                | gap 3: tree over the left third, statue missing, creeper and door wrong                                                                        |
| A45446S, Indochina across the court                  | release 25                 | first critique            |               |                | gap 3: right arrangement; all carving melted, tree over the right wing, flat walls                                                             |
| A45449, Indochina and Colonial Art                   | release 25                 | first critique            |               |                | gap 2.5: layout right; melted dragons and panels, blank walls, smeared gravel                                                                  |
| A45540S, Soviet pavilion, stair                      | release 25                 | first critique            |               |                | gap 2.5: strong likeness; tree at right missing, flat paint, triangles across the cloth                                                        |
| A45629, Berry-Nivernais, farm court                  | release 25                 | first critique            |               |                | gap 2.5: layout and shutters right; near tree, corner stones and roof edges wrong                                                              |
| A45634S, Spanish pavilion, corner                    | release 25                 | first critique            |               |                | gap 3: chestnut canopy missing, walls blown white, door and beasts wrong                                                                       |
| A45645S, Spanish pavilion from the garden            | release 25                 | first critique            |               |                | gap 2.5: arrangement right; windows wires on black, dark columns, ball trees                                                                   |
| A46139S, Colonial Art across the flower bed          | release 25                 | first critique            |               |                | gap 2.5: arrangement right; blue ground, blurred carving, flat galleries                                                                       |
| A46203S, flower bed with the glazed elephants        | release 25                 | first critique            |               |                | gap 3, beauty 2: composition exact; elephants, carp and dark leaves wrong close up                                                             |
| A47100, Tunisian doorway                             | release 25                 | first critique            |               |                | gap 3: tiles and arch right; creeper of chips, court a flat picture                                                                            |
| A47101S, Moroccan bronze door                        | release 25                 | first critique            |               |                | gap 2.5: lettering and pattern right; brackets, walls and mat wrong, door flat                                                                 |
| A48001S, blue jar and Colonial Art                   | release 25                 | first critique            |               |                | gap 3: a bench of ours stands across the jar; trees too short; carving blurred                                                                 |
| A45706S, Maison d’Alsace, Haug                       | release 25                 | first critique            |               |                | gap 2.5: arrangement and light right; black slab in the window, faceted curves                                                                 |
| A48012, Maison d’Alsace, September                   | release 25                 | first critique            |               |                | gap 2.5: house right; tree, shrubs and roof tiles wrong, window murky                                                                          |
| A48013, Maison d’Alsace, porch                       | release 25                 | first critique            |               |                | gap 3: two trunks across the house, awning and lantern missing                                                                                 |
| CNAM-II-42, transformer tower                        | release 25                 | first critique            |               |                | gap 2.5: shape, light and lettering right; smooth walls, no crowns behind                                                                      |
| A47136S, Belgium from the avenue                     | release 26                 | release 25                | new, narrowly | new, narrowly  | kept, 2.5: frieze pose and trees better; the trees at the left have gone and a loose slab lies in front                                        |
| A73293, Polish painted hall                          | release 26                 | release 20                | new           | new            | kept, 3 to 2: post in its place, paintings glow; ceiling too black, floor without its pool of light                                            |
| A45684S, Polish painted hall, July and August        | release 26                 | release 20                | new           | new            | kept, 2.5 to 2: door, lamp and collars there; sawtooth light leak along the wall top                                                           |
| GARVEST-1925, Polish hall toward the court           | release 26                 | release 20                | new, narrowly | new, narrowly  | kept, 3.5 to 3: benches, lamp and court better; hooded door and statue still missing                                                           |
| A45678S, Polish court                                | release 26                 | release 19.1              | old, narrowly | new            | not better, 3.5: the marble woman is missing, the rest is finer                                                                                |
| A45677, Poland from the pool                         | release 26                 | first critique            |               |                | gap 2.5: everything in place; spire like card, no statue in the door                                                                           |
| A45411S, Polish front                                | release 26                 | first critique            |               |                | gap 2.5: everything exactly placed; blank walls, blocky sunburst, simple gate                                                                  |
| A46147S, Sweden, avenue side                         | release 26                 | release 19.1              | old           | old, narrowly  | not better, 2.5 to 3: the moved tree covers urn, bench and portico, shrubs close the view                                                      |
| A45504S, the avenue from its south end               | release 26                 | release 12                | new           | new            | kept, 3 to 2.5: tower gallery and planting right; lamp too far left, no doorway or chairs                                                      |
| A45415, wine tower, sculpture court                  | release 26                 | release 19                | old           | new, narrowly  | tie: greens and stone are richer, but a tree now covers the tower and part of the galleries                                                    |
| A45501S, Nymphéas garden, two arches in line         | release 27                 | last night (15.2)         | new           | new            | live: 3.5 to 2, the bronze girl and the kiosk in place                                                                                         |
| A45520S, Nymphéas garden, on the axis                | release 27                 | last night (15.2)         | new           | new            | live: 3.5 to 2, flower bowl, red arches and carved urns in place                                                                               |
| A45583S, Nymphéas garden, toward Sèvres              | release 27                 | last night (15.2)         | new           | new            | live: 3.5 to 2, red arches with their girls, carved urns, dense planting                                                                       |
| A45678S, Polish court                                | release 27                 | release 19.1              | old, narrowly | new            | not better, 3.5: the new marble stands 15 m away, where the pavilion was                                                                       |
| A45678S, Polish court, marble on her block           | fix for release 28         | release 19.1              | new           | new            | kept, 3.5 to 2.5: she is Kuna's marble; eagle, side gallery and doorway still wrong                                                            |
| A45492, Nymphéas basin to the Invalides              | release 27                 | release 25                | new           | new            | kept, 3 to 2 by this judge: the bronze girls crown the arches; marble without joints                                                           |
| A46338S, the main gate from the river                | release 27                 | photograph                | 3             | 2.5            | first critique, gap 3: waxy friezes, a smooth dome and toy houses where trees should close the avenue                                          |
