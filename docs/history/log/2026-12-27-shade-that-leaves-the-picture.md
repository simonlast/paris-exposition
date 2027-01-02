# Shade of a neighbour that leaves the picture

27 December 2026 · Stop surfaces changing shade while walking

Simon, 27 December 2026: "we need to eliminate this sort of bug and get our rendering extremely smooth and lifelike".

## Found

On the walk past the Provence court (A46192S) the end of the tall wall at (250.05, 3.6, -147.4) got darker by 10 of 255 in one step of ten centimetres, and lighter by 15 six steps later. A round column stands beside it, at the left edge of the picture. The wide part of the contact shade (`room` in `src/renderer/contact.ts`) is worked out from what the picture shows, so it changed at once as the column reached the edge and as it left.

## Mended

What lies in the outer tenth of the picture gives this wide shade less and less, and nothing at the very edge. The same walk now: at most 2 of 255 from one step to the next. In the middle of the picture nothing changes; the outer tenth is lighter by about 1 of 255.

The avenue before the Polish pavilion and Lalique's fountain were walked in the same way and show no jump in shade.

## Rule

What is worked out from the picture alone must fade out towards its edge.
