# Trees out of the buildings

## Worked

- Simon saw a tree inside the Dutch pavilion in release 25.1. It was an estimated chestnut at (263.8, -119) behind its rear wall, with a crown that grew into the hall. Plans VI and VII show no trunk there, and it went with the northern move in release 26.
- The cause was wider. Trees were kept off ground where a visitor cannot walk, but an open room counts as free ground, and nothing looked at crowns.
- `tests/treesClear.mjs` takes the finished scene and follows every trunk upwards and 400 leaves of every crown: up to a roof, and out to walls on three sides. It takes 10 seconds for 2,010 trees and runs in `npm run test:geometry`.
- `node tools/clearTrees.mjs` cuts back what fails and writes `src/treeTrim.json`. In release 26 it cut back 162 trees and took out 10. Run it again when a building or a tree moves.

## Did not work

- Taking out every tree that could not be cleared entirely. Six stand on the plan hard against a house, so they stay, cut back as far as it goes, with up to 4% of their leaves behind a wall.

## Open

- One tree taken out is on the plan, at (-56.2, -112.5) against the Italian hall. Either the trunk or the hall is a metre or two off.
- The plants of the gardens, in tubs and beds, are not checked.
