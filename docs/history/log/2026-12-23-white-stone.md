# White stone in the sun, and samples close together in a covered walk

23 December 2026 · Light everywhere

## Worked
- Every bright surface was about a quarter too warm in red over blue, on the walk and in the photographs. The sun was `0xffead0` and is `0xfff0db` now, the same for both. Under haze it turns almost neutral. The skylight of the walk lost most of its warmth. White stone looks white, and the sun still reads as warm beside the shade.
- What is much brighter than pale stone no longer runs into flat white. The film has a longer shoulder.
- Toward the sun a veil of glare three times too strong lay over all near things.
- Shadow edges on roads climbed in steps two pixels wide, because a block of four pixels shared one light. Where a pixel covers more than 30 cm of ground it keeps its own.
- Three esplanade plates (A45504S, A45520S, pc-esplanade-day) stand under a clearer day. They were flat and lilac.
- The French gallery (A45557S) had its light from the wrong side: the traced bounce holds the afternoon sun that falls into the arcade on the walk. In the plate the sun stands behind it, so only a fifth of that bounce is left.
- The eastern covered walk is a room of the light volume now, with samples 30 cm apart from the wall outwards. The light fades from the edge to the back wall.

## Did not work
- Letting every pixel keep its own light close to the visitor made patches of sun under trees look woven.
- Opening the eye for deep shade by a higher threshold washed out sunny views as well. A steeper curve leaves those alone.

## Good to know
- `python3 tools/bounce.py 160 --new` traces only rooms that were just added, in four minutes. The full trace of the release still has to follow.
