# Shadows at every height, and rooms without light leaks

22 December 2026 · Light · whole site, Porte de la Concorde, Polish pavilion

## Worked
- Simon saw the shadows vanish on the way up at the Porte de la Concorde. The map used from the air ended 190 m east and west of the bridge. It now follows the outline of the fair, with a coarse band for the city, in the same memory as before.
- City houses and trees cast shadows for the first time, up to the map view.
- Compared rises from the ground to 30 to 160 m at the Concorde, the main gate, the esplanade, the river by the Alma, the Cours-la-Reine and the avenue by the Grand Palais.
- The light leaks in the Polish hall were real gaps. Walls, floor and ceiling met edge to edge. They now overlap, the hall has a solid wall behind its panels, and both openings have black casings. The casings are inferred from the black doors in A45684S and A73293. Slivers went from 16 to 0.
- `tools/light/leaks.py` finds such slivers by itself.
- Saw-toothed strips of light on narrow faces beside the Polish door are gone.
- Shade near lawns is neutral and the walking sun warmer, measured against about 25 colour plates. Sunlit stone in photographs is held a little further below white.
- Tree trunks in shade got about seven times the light that a path tracer gives them, and looked pale. They kept a fixed share of the open sky, although they stand under a crown. They now use the bounced light like everything else. The bark had been painted very dark to make up for it, so it is about twice as light now. It matches the dark trunks in A46147S.
- L'Esprit Nouveau's front looks grey in the walking light and exact light agrees within a fifth of a stop. It faces south, and the sun of the walk stands in the west.

## Later the same day
- The fine light of the Polish hall reached past its walls and drew a hard warm and blue seam on the gallery of the court. `halls` in `src/renderer/bounce.ts` now limits it to the hall and its hallway.
- Tree trunks in shade got about seven times the light that a path trace gives, from a fixed glow in the bark. Without it they are dark, as in the plates.
- The scales of the Polish crown (A45678S) showed near-black bands under their lips. A gentler curl, and more light from the sunlit court in that photograph, removes them.
- The statue in the Polish court threw a blocky, striped shadow on a wall that the sun only grazes. To soften a shadow, the whole filter was moved off the surface, by up to 10 cm, which slides the shadow far along such a wall. Each sample is now compared with the depth of the surface at its own spot (`slope` in `sunShadow`), and the false shadow is gone. Leaves keep the old step. The unbumped normal is used, so gravel no longer shifts its own shadow.
- 35 covered places can be walked into. A room was open to the sky for 7 cm over the Polish street door and 1 cm along the foot of the Tourism vestibule: both are closed. Slits behind the bridge shop fronts at x 60.8 went to the thread that is rebuilding them. Open pavilions such as Nancy give harmless hits beside columns, so only ten closed rooms are in the check.

## Did not work
- Taking the green out of the bounced light by itself turned shaded pedestals orange brown. The light now goes towards a nearly neutral grey instead.
- A paler sun and stronger light in photographs, as in release 14, lost blind judgings of CNAM-III-5 and A46147S.

## Open
- Single bright dashes near eye height on walls, in renders from a cloud container: a level surface behind the wall, seen exactly edge-on, wins the depth test. Haze, light and shadow were each ruled out. Probably only the software renderer; look for it on a real card before working on it.

See [Light and exposure](../docs/light.md#open).
