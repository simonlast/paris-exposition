# Looking

What a render has to pass before anyone else sees it.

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

| Thing without evidence | Do |
|---|---|
| Room behind a door | Close the door, or keep it dark if a photograph shows the door open |
| Room behind an open archway | Plain walls and shade, no furniture |
| Painting, relief, poster, statue | Leave it out. An empty wall is honest |
| Sign or shop name | Leave it out, unless a plan or list of the time gives the name and a photograph shows there was lettering |
| Back or side of a building | The same material, openings and mouldings as the seen side, without its ornament |
| Far side of a statue | The plainest form that agrees with the seen sides |
| Goods in a window | Only what a photograph shows |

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

