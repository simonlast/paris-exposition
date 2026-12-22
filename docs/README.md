# How we work

This folder, [crafts](../crafts/README.md), [critique](../critique/README.md) and [log](../log/README.md) are the project's shared memory. Simon's comments are in [FEEDBACK.md](../FEEDBACK.md). Several Claude threads work on the scene at once, and none of them remembers the last one. What is not written here is lost.

## Every piece of work

1. **Read.** The page for the craft, the page for the place, and the open rows in [FEEDBACK.md](../FEEDBACK.md).
2. **Find the evidence.** The [source catalogue](../research/sources/README.md) lists every photograph, plan and plate, and what each shows.
3. **Make it with the current best method.** If you have a better idea, try it on the craft's test pieces first.
4. **Look.** Put the render beside the photograph, then walk round it. Go through the list below.
5. **Check.** Unit tests, types, `check:assets` and `perf:check`, with main merged in.
6. **Write.** A note in `log/`, and whatever you learned on the craft or place page, in the same branch.
7. **Hand over.** Push your branch without opening a pull request, and tell the release thread the commit. Small finished work in one place you can [publish yourself](publishing.md#who-may-publish). The release thread combines branches, bakes the light once and [publishes](publishing.md). If only documentation changed, say so, so that it can go in without waiting. The release is then added to the [record of every view](../critique/climb.md). Do not wait for any of it.

## Interiors

Simon, 22 December 2026: "Whenever we're doing interiors, you can actually walk in from the outside." He then narrowed it to rooms the public could enter.

- **Rooms the public could enter in 1925** are built, and a visitor walks in from outside: through the real door, over the real step, without a wall or a jump on the way. Leave the doors open.
- **No evidence, no room.** Later the same day: "If you have no evidence of the interior of a building don’t add it. Just keep the doors closed etc. Unless it’s like an open archway and we need it for realism." Put darkness, a blind or a curtain behind the glass.
- **Other rooms**, such as the shops on the bridge, are still built with what a passer-by could see from outside. Nobody has to be able to go in.
- **No evidence, no room.** Simon, 22 December 2026: "If you have no evidence of the interior of a building don't add it. Just keep the doors closed." The exception is an open archway that needs something behind it to look real.
- Before you hand over a room, run `node tools/entrances.mjs` (one minute). It spreads out on foot from the bridge and shows how much of each building can be reached.

[Rooms and doors](places/interiors.md) lists the public rooms we have photographs of, and which can be entered.

## What Simon keeps noticing

Check for these before you hand anything over.

- Blur, or a sanded-down look. Outlines that should be sharp. Separate things melting together.
- Flat, even surfaces: grass without texture, paving as one grey mass, plain grey concrete.
- Glass without believable reflections. Lettering that looks solid and casts no shadow.
- Shadows sharper than real ones.
- Paintings that look dirty or lack fine detail.
- Missing objects, wrong roofs, simplified shapes, parts cutting through each other.
- Planting that is tidy, sparse or stiff.
- Anything that looks like a childlike copy of the real art.

## Who owns what

A request goes to the owner of that craft, place or shared job. A new thread starts only when nobody fits.

| Owner | Has |
|---|---|
| Statues | Statues, reliefs and carving, everywhere |
| Murals | Paintings, frescoes and posters, everywhere |
| Signs | Signs and lettering, everywhere |
| Shop windows | Clothes, mannequins, shoes and shop goods, and the bridge |
| Trees | Trees and all living plants |
| Ground | Roads, kerbs, paving, lawns |
| River | The Seine, the city, the sky and the view from above |
| Outline | The edge of the fair, its gates and fences |
| South esplanade, Cours-la-Reine, Italy and outer pavilions | Their buildings and layout |
| Interface | Everything on screen that is not the scene |
| Loading | Load time and how shapes and pictures are built |
| Releases | Combining branches, shared light, publishing |
| Sources and log | The source catalogue, this folder, `crafts/README.md` and `log/README.md` |

Place owners use the craft owners' methods. A craft owner may work in any place, after telling its owner.

## Who writes what, and when

| Page | Who | When |
|---|---|---|
| `log/` | Whoever did the work | In the same branch |
| Craft page | The craft's owner, and anyone who used the method elsewhere | When a method wins or loses, or Simon comments |
| Place page | The place's owner | When a position is settled, a trap is found, or an open point closes |
| `critique/` | Whoever judged a round, and the release thread | After each round, and at each release |
| FEEDBACK.md | Whoever Simon told | The same day. Change the state when a fix is live, and close it only when Simon is happy |
| This page | Sources and log thread | When the way of working changes |

Write what the next person needs and cannot see in the code. Replace what is no longer true instead of adding to it. Keep a page under about 100 lines. `check:assets` fails when a link here leads nowhere.

## Climb and grow

This is the standing work, and it has no end. Simon asked for it on 22 December 2026.

- **Climb.** Every located photograph is a comparison in the scene. Take the one with the most left to gain, and move it closer in up to three critique rounds: a critic, an improver, and a judge who does not know which version is new. Each round has to make the view more accurate or more beautiful, without losing either.
- **Grow.** We hold hundreds of photographs that are not located yet. Take the one that shows the most new ground, work out where it was taken, fit its camera, and add it to the set.

Growing helps climbing. A new photograph often shows that a building is wrong or stands in the wrong place, and that finding goes to the place's owner.

Large, obvious jobs come first, such as a missing pavilion or a method that every view needs. [The briefs and both queues](../critique/README.md). [What counts, and how we grade](../critique/rules.md).

## Places

| Page | Covers |
|---|---|
| [Finding positions](places/positions.md) | The 1925 air photographs, plans and camera fitting. Read it before placing anything |
| [Outline, gates and fences](places/outline.md) | The edge of the fair, every entrance, the fence round the esplanade |
| [Cours Albert I<sup>er</sup>](places/cours-albert.md) | The French village, Horticulture and the colonial pavilions, with a traced plan of every building |
| [Toy village](places/toy-village.md) | The Village du jouet on the west side of the esplanade |
| [Rooms and doors](places/interiors.md) | Public rooms we have photographs of, and which can be entered |
| [Ground](places/ground.md) | Roads, kerbs, lawns, paving |
| [Bridge](places/bridge.md) | The two rows of shops |
| [Gardens by the bridge](places/gardens.md) | Lambert, Ganterie, Pomone, Clichy, and period furniture |
| [South esplanade](places/south-esplanade.md) | Wine towers, galleries and pavilions south of z 120 |
| [Cours-la-Reine](places/cours-la-reine.md) | Poland, Sweden, Monaco, Japan, Czechoslovakia, Belgium, the Concorde gate |
| [Pavillon du Vitrail](places/vitrail.md) | The dark hall of stained glass on the south quay, and which windows may be shown |
| [Club des architectes](places/club.md) | Tournon's pavilion on its terrace, plot 97, with the mosaic fountains and Gruber's window |
| [Italy and the outer pavilions](places/italy-and-outer.md) | Italy, L'Esprit Nouveau, the Halte-relais, the regions |
| [River and city](places/river-and-city.md) | The Seine, Paris around the site, the sky, the view from above |

## How things run

| Page | Covers |
|---|---|
| [Light and exposure](light.md) | Sun, bounced light, rooms, exposure and checking against exact light |
| [Shop windows](glass.md) | One glass with true reflections, and how to use it |
| [Materials](materials.md) | Wood, wool and plaster that hold up close, and how to use them |
| [Interface](interface.md) | Flights, the archive and their checks |
| [Proof](proof.md) | Whether one version draws faster, or looks better, than another |
| [Publishing](publishing.md) | Checks, going live, and putting an earlier release back |
| [Loading and speed](loading.md) | What the wait is made of, and the traps |
| [ENGINE.md](../ENGINE.md) and [PERF.md](../PERF.md) | The renderer, and the speed check |
| [REALISM.md](../REALISM.md) | The plan |
