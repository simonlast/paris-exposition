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

## Did not work
- Taking the green out of the bounced light by itself turned shaded pedestals orange brown. The light now goes towards a nearly neutral grey instead.
- A paler sun and stronger light in photographs, as in release 14, lost blind judgings of CNAM-III-5 and A46147S.

## Open
See [Light and exposure](../docs/light.md#open).
