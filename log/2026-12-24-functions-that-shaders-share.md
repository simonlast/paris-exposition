# Functions that shaders share are written down once

24 December 2026 · Open the scene faster as detail grows

- **Seen.** The texts of the shaders that a build translates ahead had grown to 57 and 48 MB with the light stored for the walk, 35 and 29 before it. Every line was already written once, but most of the half million lines were there only because of a number in them: the translator counts its names through the whole text (`_e12345`, `param_37`), so a function that fifty shaders share had other names in each.
- **Now.** Each function numbers its names from its own start (`numbered` in `src/marquetry/glsl.ts`), right after the translation, so what is built on those texts later sees the same names. The file has lines, parts between two empty lines, and shaders as lists of parts (`src/marquetry/kept.ts`).

## Worked

- The file of the opening goes from 35.2 to 5.8 MB, packed from 7.2 to 1.2. A container parses it in 12 ms instead of 155 and puts all 333 shaders together in 43.
- With the light stored for the walk, the two files go from 56.8 and 47.8 MB to 7.8 and 5.8.
- Named back, all 333 are word for word what they were. `check:webgpu` compiles and draws with the new texts.

## Did not work

- Renaming what `main` takes. A place called `position` also stands in `@builtin(position)`, and the card refused it. `main` keeps its names.
- Calling each intermediate result after what it holds, so that functions which differ in one early line share the rest: 0.85 instead of 1.2 MB packed. Too little for what it adds.

## Open

- `indirectLight` alone is some 330 KB in each of 86 shaders, mostly tests against the walls of rooms, written out one by one. What that costs a card while it makes a program is not measured.
