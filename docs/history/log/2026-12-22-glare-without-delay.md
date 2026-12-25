# A glare without delay and a roof edge in one piece

22 December 2026 · River and city

Simon, on release 14: the sun fades away gradually when something blocks it, which looks incredibly fake. The Grand Palais still flickers, with squares at the edges of the roof.

## Worked

- The glare no longer remembers anything. Each frame reads every pixel of the sun's disc, about a hundred, and the glare is as strong as the part in sight. It is centred on that part, so at a wall it hangs on the edge.
- Checked against film of the sun through autumn leaves by Paul Riismandel ([Internet Archive](https://archive.org/details/Flickr-6342585913)): the glare appears and goes within one frame of 90 ms, small gaps give small glints, and only the exposure lags, by about a second. The scene now does the same. Behind the corner of a building it goes within 25 cm of walking, two or three frames.
- The squares on the roof were two surfaces in one place. The flat roof lay 5 cm over the tops of the cornice boxes, which overlapped each other at every corner: 4,215 square metres in all. Each course of stone is now one band cut on the mitre, and the cornice ends where the roof begins.
- `tests/onePlane.test.mjs` finds level surfaces less than 12 cm apart in every monument. It also found the setts of the two bridges west of the fair, now fixed.

## Did not work

- Letting the glare follow the leaves over 0.3 s hid the flicker of 28 samples, and made the sun fade like a lamp. More samples cure the flicker at its cause.
- Marking restless pixels in software renders missed the roof, because the pair fights only at the depth precision of a real card.

## Open

- The tracks of the Invalides station, the upper gallery of the Eiffel Tower and one pavilion roof still have doubled surfaces.
