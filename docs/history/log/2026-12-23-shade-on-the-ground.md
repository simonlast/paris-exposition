# Shade on the ground, a cooler bounce and a light for each Sèvres plate

23 December 2026 · Light everywhere, tried first at the French gallery (A45557S)

## Worked
- The probes stand 1.7 m apart, so nothing small shaded the ground it stood on. `tools/light/floors.py` now traces how much sky each 5 cm of ground sees and lays it over the ground as a picture, 45 KB for 36 by 88 m. `src/renderer/floor.ts` reads it up to a little above the ground. Shade under chairs, at the feet of posts and along the covered walk now fades as it should.
- The bounce made pale walls in shade brown. Out of doors it keeps half its warmth.
- The bounce ended in a hard line 19 m up, on the wine towers. It fades over the last 7 m.
- Five plates of Sèvres and the pool arch (A47208) had no light of their own and took the 16:00 sun of the walk. They have one, and `tests/ownLight.test.mjs` finds the next one that lacks it.
- The Collectionneur's round salon was black for two reasons: a plain wall behind its windows, and the coarse copy of that wall for the river and window mirrors. The trace leaves mirror copies out.

## Good to know
- The ground picture is of what stands still. Something that moves needs its own soft shade on top.
- The hours of the Sèvres plates are guesses, since no shadow in them has an edge.
