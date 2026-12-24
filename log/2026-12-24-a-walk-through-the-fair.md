# A walk that finds the slowest places

24 December 2026 · Marquetry

Speed was measured at four to twelve chosen places. The slowest place known, Moser's garden, was found by chance.

## Worked

- `node tools/proof.mjs roam` walks 12 km past every open place and writes down every frame ([how](../docs/proof.md#a-walk-through-the-fair)). The way is found on the walking map itself, so a new garden is on it by itself.

## Failed

- Asking `leads` for every step of the way took minutes. Spreading out from the entrance says the same.
- Squares of 16 m made a way of 20 km. With 32 m it is 12 km, and still passes within 32 m of everything.

## Open

- The first run on the Mac mini.
