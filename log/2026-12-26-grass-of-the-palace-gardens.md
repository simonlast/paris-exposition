# The grass of the palace gardens joins the rest

26 December 2026. `src/plants/meadow.ts`, `src/plants/bedding.ts`

The wide lawns by the two palaces were laid out in meshes that came while one walked. What comes
late is drawn by itself: whole tiles behind the visitor were drawn, and each dot of a blade was
worked out on its own. The grass within 10 m now lies in sets that are there from the start, as the
hand-laid lawns do since the same day ([their note](2026-12-26-lawns-tile-by-tile.md)).

**What went wrong on the way.** The first try took half the time and was 5 to 10 % darker.

- Blades finished at their corners lost 7 % of their light. The sun reaches a blade a short way
  above its root and then stays, but between corners light can only rise evenly. The root now gives
  what is missing, so that the mean of the blade is right (`rootSun`). This was so on the hand-laid
  lawns since release 53; they gain the same light back.
- Joined grass beyond about 17 m got thin: a blade narrower than a dot is left out when a shape gets
  simpler, one blade after the other. So the rows beyond 10 m are still drawn by themselves.

**Measured** in software, a small scene of 960 by 600, against the grass before: mean brightness
within 0.3 of 255 standing and 2 % lower near the ground. A picture takes 3.0 s for 3.1 standing and
3.2 s for 4.1 near the ground. With the far rows joined as well it would be 1.8 s: worth another try
once shapes can be told to keep their thinnest parts. The card's own time was not measured here.
