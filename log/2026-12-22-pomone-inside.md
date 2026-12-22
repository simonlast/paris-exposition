# The inside of Pomone

22 December 2026 · Gardens by the bridge · plot 48

## Worked
- The left door of the front stands open. Behind it lie the hall with its fountain, four lit cases, round gallery, two gilded reliefs and lantern, then the salon, dining room, study and two small rooms. Visitors walk in the hall and look into the rooms over ropes, as in 1925.
- The camera of the hall photograph was solved first (37.85, 111.445, eye 1.31, lens 52.3 degrees). Everything was measured against it, and the plan by Roux-Spitz gave the rooms it does not show.
- The outside is untouched. The old shell was solid, so its shader now skips what lies inside the rooms (`insidePomone`), and `cover.ts` no longer lets those blocks hide what stands behind them.
- Four room volumes in the bounced light. The rooms sit behind blinds and are far darker than the lens can follow, so a room may now have a `gain`.
- The rooms bake with 256 rays or more. With fewer, spots of sun leave streaks on the walls.

- Second round, after a hostile critique: near-black lacquer on the hall ceiling, a reeded roll bound by ribbons, single crossed rods and slim dark frames on the showcases, curtains that hang almost straight, glazing bars that show through the blinds, gold sprigs on the salon ceiling (plate 30), and stepped bands in the dining room that keep their distance from the walls and so meet at each corner.

## Did not work
- Cutting the rooms out of the shell's geometry: it broke the tests of the outside and still left the sides of blocks standing in the rooms.
- Thick glass in the cases. A standard glass material looked like milk. Faint vertex-coloured streaks look like glass.
- The key 'pomone-tub' for the chairs. It was already a flower tub in the garden, so the first chairs were crates. Keys of `relief()` are shared by the whole scene.
- Dressed mannequins round the gallery, as in the photograph. Simon took them for people, so they are gone. Leave them out.

## Open
- No source gives the colours of walls and ceilings. All are inferred.
- The study and the two small rooms are known from the plan and glimpses only. Their furniture is inferred from Follot's work in the photographed rooms.
- A bright line one pixel high crosses a curtain or a wall when the eye stands at certain exact heights and looks level (1.72 m in the salon, not 1.73 m). It is a division by zero in some shader, not a gap. Not found yet.
- The dancers of the two reliefs are still smoother than the plate. The wares in the cases repeat.
