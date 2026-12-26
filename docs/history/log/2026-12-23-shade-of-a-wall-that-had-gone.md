# The shade of a wall that had gone

23 December 2026 · bank below the Porte de la Concorde

A brown stripe a metre wide lay across the pavement by the gate in release 40. It ran where the old parapet had stood.

## Worked

- Turning pixels of the picture back into places on the ground. They lay on one line, 22.3 m from the line of the bank, which was the old edge of the street.
- Looking for that line in `public/light/ground.webp`. It held the sky's light as traced for release 36, before the wall moved. Tracing the right bank again took the stripe away: `node tools/bounce.mjs`, then `python3 tools/light/floors.py "right bank"`.

## Did not work

- Expecting the release to mend it. The release makes the sky light again, but not the traced shade of the ground.
