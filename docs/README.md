# How we work

Several Claude threads work on the scene at once, and none of them remembers the last one. What is not written here is lost. The steps of a piece of work are in the root [CLAUDE.md](../CLAUDE.md).

## Handing over

- Say your name for a place in the shared task list before you start. On 23 December Gréber's garden was built twice from the same two photographs, an hour and a half apart.
- Bring the [notes](../notes/README.md) of the photographs you touched up to date, or confirm them with `npm run notes -- seen A45501S`.
- Merge main in, and run the checks of the root page. The join runs every test and makes sky light, ground zones and tree trimming again, so don't bake or check those. `node tools/shapesTouched.mjs <branch>` names the files with which a branch may change the sky light.
- Push your branch without a pull request. Tell the release thread the commit and the places you looked from. Small finished work in one place you can [publish yourself](publishing.md#who-may-publish).
- If only documentation changed, say so. Do not wait for any of it.

## Climb and grow

This is the standing work, and it has no end. Simon asked for it on 22 December 2026.

- **Climb.** Every located photograph is a comparison in the scene. Take the one with the most left to gain, and move it closer in up to three rounds: a critic, an improver, and a judge who does not know which version is new.
- **Grow.** Take the photograph that is not located yet and shows the most new ground, work out where it was taken, fit its camera, and add it. A new photograph often shows that a building is wrong; that finding goes to the place's owner.

Large, obvious jobs come first, such as a missing pavilion or a method that every view needs. [The briefs and both queues](critique/README.md). [What counts, and how we grade](critique/rules.md).

## Who owns what

A request goes to the owner of that craft, place or shared job. A new thread starts only when nobody fits. Place owners use the craft owners' methods; a craft owner may work in any place after telling its owner.

| Owner                                                      | Has                                                    |
| ---------------------------------------------------------- | ------------------------------------------------------ |
| Statues                                                    | Statues, reliefs and carving                           |
| Murals                                                     | Paintings, frescoes and posters                        |
| Signs                                                      | Signs and lettering                                    |
| Shop windows                                               | Clothes, mannequins, shoes, shop goods, and the bridge |
| Trees                                                      | Trees and all living plants                            |
| Ground                                                     | Roads, kerbs, paving, lawns                            |
| River                                                      | The Seine, the city, the sky and the view from above   |
| Outline                                                    | The edge of the fair, its gates and fences             |
| South esplanade, Cours-la-Reine, Italy and outer pavilions | Their buildings and layout                             |
| Interface                                                  | Everything on screen that is not the scene             |
| Loading                                                    | Load time and how shapes and pictures are built        |
| Releases                                                   | Combining branches, shared light, publishing           |
| Sources                                                    | The source catalogue and this folder                   |

## Places

| Page                                                       | Covers                                                                                            |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| [Finding positions](places/positions.md)                   | The 1925 air photographs, plans and camera fitting. Read it before placing anything               |
| [Outline, gates and fences](places/outline.md)             | The edge of the fair, every entrance, the fence round the esplanade                               |
| [Cours Albert I<sup>er</sup>](places/cours-albert.md)      | The French village, Horticulture and the colonial pavilions, with a traced plan of every building |
| [Toy village](places/toy-village.md)                       | The Village du jouet on the west side of the esplanade                                            |
| [Rooms and doors](places/interiors.md)                     | Public rooms we have photographs of, and which can be entered                                     |
| [Ground](places/ground.md)                                 | Roads, kerbs, lawns, paving                                                                       |
| [Bridge](places/bridge.md)                                 | The two rows of shops                                                                             |
| [Gardens by the bridge](places/gardens.md)                 | Lambert, Ganterie, Pomone, Clichy, and period furniture                                           |
| [South esplanade](places/south-esplanade.md)               | Wine towers, galleries and pavilions south of z 120                                               |
| [Cours-la-Reine](places/cours-la-reine.md)                 | Poland, Sweden, Monaco, Japan, Czechoslovakia, Belgium, the Concorde gate                         |
| [Pavillon du Vitrail](places/vitrail.md)                   | The dark hall of stained glass on the south quay, and which windows may be shown                  |
| [Italy and the outer pavilions](places/italy-and-outer.md) | Italy, L'Esprit Nouveau, the Halte-relais, the regions                                            |
| [Ville de Paris](places/ville-de-paris.md)                 | The city's own pavilion, its fountain, the garden of the birds and the marble works of Saint-Pons |
| [River and city](places/river-and-city.md)                 | The Seine, Paris around the site, the sky, the view from above                                    |

## Subjects

| Page                                                   | Covers                                                                       |
| ------------------------------------------------------ | ---------------------------------------------------------------------------- |
| [Looking](looking.md)                                  | From every side, don't make things up, interiors, what Simon keeps noticing  |
| [Crafts](crafts/README.md)                             | The best method for statues, paintings, lettering, flags, plants, shop goods |
| [Critique](critique/README.md)                         | Which photograph to improve or locate next, and how each view has changed    |
| [Feedback](feedback.md)                                | What Simon said, and its state                                               |
| [Priorities](priorities.md)                            | The targets, and where open work is listed                                   |
| [Architecture](architecture.md)                        | How the code is put together                                                 |
| [Rendering](rendering.md)                              | Pipelines, joined drawing, what walls hide, picture sizes                    |
| [Testing](testing.md)                                  | Every test and command, and how long it takes                                |
| [Performance](performance.md)                          | Targets, and how to measure                                                  |
| [Loading](loading.md)                                  | What the wait is made of, and the traps                                      |
| [Publishing](publishing.md)                            | Checks, going live, and putting an earlier release back                      |
| [Interface](interface.md)                              | Flights, the archive and their checks                                        |
| [Light and exposure](light.md)                         | Sun, bounced light, rooms, exposure                                          |
| [Soft light](soft-light.md)                            | The walk's shade, traced ahead and kept in the air                           |
| [Materials](materials.md), [pale walls](pale-walls.md) | Wood, wool, stone and plaster that hold up close                             |
| [Surfaces](surfaces.md)                                | The surfaces seen most and closest: what we have, which scan to try          |
| [Shop windows](glass.md), [pools](water.md)            | One glass with true reflections, and dark still water                        |
| [Marquetry](../src/marquetry/README.md)                | The renderer library                                                         |
| [One way of drawing](one-way-of-drawing.md)            | What Marquetry does not draw yet, ranked                                     |
| [Benchmark](bench.md), [proof](proof.md)               | Whether one version draws faster, or looks better, than another              |
| [Release check](release-check.md)                      | One command on the Mac mini that says yes or no to a release                 |
| [Opening times](opening-times.md)                      | Of each release                                                              |
| [History](history/README.md)                           | The closed archive: old plans, the work log, what was tried                  |
