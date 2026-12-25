# How we work

This folder, [crafts](../crafts/README.md), [critique](../critique/README.md) and [log](../log/README.md) are the project's shared memory. Simon's comments are in [FEEDBACK.md](../FEEDBACK.md). Several Claude threads work on the scene at once, and none of them remembers the last one. What is not written here is lost.

## Every piece of work

1. **See whether it is taken.** Before you start a place or a photograph, run `git fetch origin && git log --remotes --format='%h %cr %s' -5 -- notes/A47177.md` and the same with `--grep=A47177`. They search every unfinished branch. Read the newest lines of the shared task list too. Then write your name for the place there, before the work. On 23 December Gréber's garden was built twice from the same two photographs, an hour and a half apart.
2. **Read.** The page for the craft, the page for the place, the [notes](../notes/README.md) of the photographs that show it, and the open rows in [FEEDBACK.md](../FEEDBACK.md).
3. **Find the evidence.** The [source catalogue](../research/sources/README.md) lists every photograph, plan and plate, and what each shows.
4. **Make it with the current best method.** If you have a better idea, try it on the craft's test pieces first.
5. **Look.** Put the render beside the photograph, then look [from every side](#from-every-side). Go through the list below.
6. **Check.** Types, the unit tests of what you changed, `check:own` and `perf:check` ([if it fits in memory](../PERF.md)), with main merged in. The join runs every test and makes sky light, ground zones and tree trimming again, so don't bake or check those. `check:own` names the files with which a branch may change the sky light, and `node tools/shapesTouched.mjs <branch>` tells the joiner the same.
7. **Write.** Bring the [notes](../notes/README.md) of the photographs you touched up to date, or confirm them. Add an entry in `log/`, and whatever you learned on the craft or place page, in the same branch.
8. **Hand over.** Push your branch without opening a pull request, and tell the release thread the commit and the places you looked from. Small finished work in one place you can [publish yourself](publishing.md#who-may-publish). The release thread combines branches, bakes the light once and [publishes](publishing.md). If only documentation changed, say so, so that it can go in without waiting. The release is then added to the [record of every view](../critique/climb.md). Do not wait for any of it.

## From every side

> make sure when you are iterating on comparisons, you also check different perspectives to make sure we're holistically considering the [scene] and not leaving obvious gaps
>
> Simon, 23 December 2026, on Joseph Bernard's dancers, which were partly cut off

A visitor opens a photograph, then walks on. What was made for one camera shows its gaps from the next step. So every comparison is looked at from six places before it is handed over:

    node tools/closeups.mjs .test/around A46160 --around

This draws one sheet: the photograph's own view, the same camera with a wider lens, from the left, from the right, from behind, and close up. It prints where each one stands. When a wall or a tree is in the way, or the thing that matters stands off the middle, choose a better spot by hand.

Look for:

- Things that stop at the edge of the photograph, or that are hidden or cut by a wall, a floor or a neighbour.
- Open backs, missing sides, ends of walls without a corner, holes through which the sky shows.
- Things that float, sink or stand inside one another.
- Things that vanish, turn coarse or lose their picture when you come close or step aside.
- Carvings and figures that look right from the front alone.

Mend what you find by the rule below: with evidence if there is some, in the plainest way if not. Write in the handover which places you looked from.

## Don't make things up

> If there's a building interior that we have no photographic evidence of, and it's possible to just close the doors, then we should just not include it. If there's like a painting that we don't have a photo of, we probably should not include it. If there's a building where we have a photo of the front but not the back, it's okay to just continue the pattern, but we shouldn't make up new things on the other side.
>
> Simon, 22 December 2026

1. **Evidence:** build it as faithfully as you can. Evidence is a photograph, a plan or drawing, a written description from the time, or the surviving piece. Say which on the place page.
2. **None, and nobody would miss it:** leave it out. Close the door, leave out the painting, the poster, the sign.
3. **None, and the gap would break the illusion:** continue what is known in the plainest way. Repeat the front's pattern on the unseen back. Add no feature, ornament or art, and write "inferred" on the place page.

| Thing without evidence           | Do                                                                                                        |
| -------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Room behind a door               | Close the door, or keep it dark if a photograph shows the door open                                       |
| Room behind an open archway      | Plain walls and shade, no furniture                                                                       |
| Painting, relief, poster, statue | Leave it out. An empty wall is honest                                                                     |
| Sign or shop name                | Leave it out, unless a plan or list of the time gives the name and a photograph shows there was lettering |
| Back or side of a building       | The same material, openings and mouldings as the seen side, without its ornament                          |
| Far side of a statue             | The plainest form that agrees with the seen sides                                                         |
| Goods in a window                | Only what a photograph shows                                                                              |

Simon made one exception: bridge shops without a photograph have a minimal case with real objects of the period. If someone thinks a thing is invented and its maker doesn't, the evidence decides.

## Interiors

Simon, 22 December 2026: "Whenever we're doing interiors, you can actually walk in from the outside." He then narrowed it to rooms the public could enter.

- **No evidence of the inside, no inside.** Keep the doors closed, and put darkness, a blind or a curtain behind the glass. The one exception is an open archway or the like, where something has to be there: keep that plain. Simon, the same day.
- **Rooms the public could enter, and that we have evidence of,** are built, and a visitor walks in from outside: through the real door, over the real step, without a wall or a jump on the way. Leave the doors open.
- **Other rooms**, such as the shops on the bridge, are built with what a photograph shows of them from outside. Nobody has to be able to go in.
- Before you hand over a room, run `node tools/entrances.mjs` (one minute). It spreads out on foot from the bridge and shows how much of each building can be reached.

[Rooms and doors](places/interiors.md) lists the public rooms we have photographs of, and which can be entered.

## What Simon keeps noticing

Check for these before you hand anything over.

- Blur, or a sanded-down look. Outlines that should be sharp. Separate things melting together.
- Flat, even surfaces: grass without texture, paving as one grey mass, plain grey concrete.
- Reliefs that are flat: cut-outs, or shade painted on a wall. Every carving is real 3D shape.
- Ground that looks wet. Only fountains, basins and the river are.
- Glass without believable reflections. Lettering that looks solid and casts no shadow.
- Shadows sharper than real ones.
- Paintings that look dirty or lack fine detail.
- Missing objects, wrong roofs, simplified shapes, parts cutting through each other.
- Planting that is tidy, sparse or stiff.
- Anything that looks like a childlike copy of the real art.

## Who owns what

A request goes to the owner of that craft, place or shared job. A new thread starts only when nobody fits.

| Owner                                                      | Has                                                                       |
| ---------------------------------------------------------- | ------------------------------------------------------------------------- |
| Statues                                                    | Statues, reliefs and carving, everywhere                                  |
| Murals                                                     | Paintings, frescoes and posters, everywhere                               |
| Signs                                                      | Signs and lettering, everywhere                                           |
| Shop windows                                               | Clothes, mannequins, shoes and shop goods, and the bridge                 |
| Trees                                                      | Trees and all living plants                                               |
| Ground                                                     | Roads, kerbs, paving, lawns                                               |
| River                                                      | The Seine, the city, the sky and the view from above                      |
| Outline                                                    | The edge of the fair, its gates and fences                                |
| South esplanade, Cours-la-Reine, Italy and outer pavilions | Their buildings and layout                                                |
| Interface                                                  | Everything on screen that is not the scene                                |
| Loading                                                    | Load time and how shapes and pictures are built                           |
| Releases                                                   | Combining branches, shared light, publishing                              |
| Sources and log                                            | The source catalogue, this folder, `crafts/README.md` and `log/README.md` |

Place owners use the craft owners' methods. A craft owner may work in any place, after telling its owner.

## Who writes what, and when

| Page        | Who                                                         | When                                                                                     |
| ----------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `log/`      | Whoever did the work                                        | In the same branch                                                                       |
| Craft page  | The craft's owner, and anyone who used the method elsewhere | When a method wins or loses, or Simon comments                                           |
| Place page  | The place's owner                                           | When a position is settled, a trap is found, or an open point closes                     |
| `critique/` | Whoever judged a round, and the release thread              | After each round, and at each release                                                    |
| FEEDBACK.md | Whoever Simon told                                          | The same day. Change the state when a fix is live, and close it only when Simon is happy |
| This page   | Sources and log thread                                      | When the way of working changes                                                          |

Write what the next person needs and cannot see in the code. Replace what is no longer true instead of adding to it. Keep a page under about 100 lines. `check:assets` fails when a link here leads nowhere.

## Climb and grow

This is the standing work, and it has no end. Simon asked for it on 22 December 2026.

- **Climb.** Every located photograph is a comparison in the scene. Take the one with the most left to gain, and move it closer in up to three critique rounds: a critic, an improver, and a judge who does not know which version is new. Each round has to make the view more accurate or more beautiful, without losing either.
- **Grow.** We hold hundreds of photographs that are not located yet. Take the one that shows the most new ground, work out where it was taken, fit its camera, and add it to the set.

Growing helps climbing. A new photograph often shows that a building is wrong or stands in the wrong place, and that finding goes to the place's owner.

Large, obvious jobs come first, such as a missing pavilion or a method that every view needs. [The briefs and both queues](../critique/README.md). [What counts, and how we grade](../critique/rules.md).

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

## How things run

| Page                                                | Covers                                                                         |
| --------------------------------------------------- | ------------------------------------------------------------------------------ |
| [Light and exposure](light.md)                      | Sun, bounced light, rooms, exposure and checking against exact light           |
| [Stored light](baked-walk-light.md)                 | The walk's sun, shade and rays traced ahead: study and plan                    |
| [Light on surfaces](light-on-surfaces.md)           | How each surface keeps its own light: the walk's new store, with proof         |
| [Shop windows](glass.md)                            | One glass with true reflections, and how to use it                             |
| [Pools](water.md)                                   | Dark still water that mirrors what stands around it, and how to use it         |
| [Materials](materials.md)                           | Wood, wool and plaster that hold up close, and how to use them                 |
| [Interface](interface.md)                           | Flights, the archive and their checks                                          |
| [Proof](proof.md)                                   | Whether one version draws faster, or looks better, than another                |
| [Benchmark](bench.md)                               | The renderer's two scores, speed and closeness to full detail, at fixed places |
| [One way of drawing](one-way-of-drawing.md)         | What the new renderer does not draw yet, ranked                                |
| [Publishing](publishing.md)                         | Checks, going live, and putting an earlier release back                        |
| [Loading and speed](loading.md)                     | What the wait is made of, and the traps                                        |
| [ENGINE.md](../ENGINE.md) and [PERF.md](../PERF.md) | The renderer, and the speed check                                              |
| [REALISM.md](../REALISM.md)                         | The plan                                                                       |
