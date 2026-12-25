# Small panes that mirror trees, deeper roughcast, and a count of pictures

23 December 2026 · Materials, pavilions of the `Form` kit

> some of the shops are missing reflections
>
> Simon

## Worked

- Arched panes and small lights between glazing bars had only a glint of the sky. They now mirror trees, pale fronts and gravel, worked out for each pixel as in the house windows. What stands there is inferred. Tried on the great window of the Alsace house (A45706S) and the leaded windows of Spain (A45645S).
- Roughcast and stucco now shade the wall under each clot. Under a high or frontal sun their relief had vanished, and A45706S shows it strongly.
- `npm run check:pictures` counts what each material reads and fails above 15 pictures. The most today is 15, in six kinds of ground and stone.

## Did not work

- A lean that changes within a metre of glass pulls the mirrored trees into drips. It now changes over about seven metres.

## Found on the way

- A finish that works out its place from `modelMatrix` alone breaks as soon as one of its users is drawn as copies: joined drawing then draws all of them with `USE_INSTANCING`. In release 31 the amusement park did that to the plaster, and the mud of the foot ran across the middle of Sweden's wall. `siteOf` in `src/renderer/site.ts` does it right in nine files, and `tests/site.test.mjs` fails on the next one.
