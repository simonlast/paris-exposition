# Every number is written where the card reads it

New renderer only. Follows the dark water of Sèvres ([faults of the built site](2026-12-23-faults-of-the-built-site.md)).

## Worked

- **Checked.** `tests/marquetry/places.mjs` works out from the finished WGSL alone where each number is read, and compares that with where `src/marquetry/glsl.ts` has it written. The fair was opened in a container at 7b55c4fa2: 139 programs, 6,245 numbers, 204 lists, structs 384 times. None is in a wrong place. The page did not finish opening in software, so programs that only later views ask for are not among them.
- **Kept as a test.** `tests/marquetry/places.test.mjs` makes up 300 finishes with numbers of every kind, in lists and structs, in every order, and translates them as the page does.
- Lists of `bool` are refused by the translator with a clear message. The fair has none.
