27 December 2026 · Keep nearby detail loaded while turning

Moser's garden took the card 20 ms a picture while one walks, 4 more than there is time for. What the finishes take follows the number of dots, and no single finish is large. So: fewer dots there, without a much softer picture.

## Found

Each dot of the scene holds four samples that lie apart, and they were averaged into one before the browser stretched the picture to the screen. Made from the samples themselves, the picture is finer than its dots.

"Trees and walking faster" had tried that over all 5.9 million dots of the screen (6584cc542). It took longer, as each later step ran for all of them. Over 3.4 million (fewer-1) the scene at Moser took 1.9 ms less, laying out 1.55 and the later steps 0.65 more. Over the 2.4 million of before, with half as many in the scene, Moser went from 19.2 and 20.8 to 17.0 and 17.6 ms on the Mac mini, turning from 20.5 and 20.8 to 18.0 and 17.7.

Moser's plants alone, in software, a third of the size, after the browser's stretch, turning by 0.35 degrees a picture. "Difference" and "flicker" are against the same view drawn twice as fine as the screen (mean of 255), "contrast" is between neighbours, where that view has 6.4.

| dots of the scene, of the picture | difference | contrast | flicker |
| --------------------------------- | ---------- | -------- | ------- |
| 2.4, 2.4 million (before)         | 7.7        | 2.6      | 14.0    |
| 1.2, 2.4                          | 8.7        | 2.0      | 14.5    |
| **1.2, 2.4, sharpened**           | 8.7        | 2.5      | 14.7    |
| 1.2, 3.4, sharpened by half that  | 8.5        | 2.8      | 14.5    |

The second row's contrast is from another run, where the way of before had 2.6 too.

How far a sample reaches decides between soft and dotted, as the samples never lie evenly round a place. Level edges of a wall came out dotted at a width that is right for leaves. So the light's slope over the nine nearest dots is worked out first. Where it tells most of what they differ by, there is a clean edge, and samples along it count from farther off. Worked out for level edges: dots along them 0.07 as before, without this 0.15. Leaves have no such slope and stay sharp. Some 7 samples are read for a dot, and none in plain sky or walls.

## Changed

- A stage below the usual one (`src/renderer/dots.ts`): half the dots of the scene in a picture as large as before. It comes only where the middle one of 40 pictures took over 19 ms, twice in a row. With 16 late ones of 40 it also came at the bridge, the entrance and the avenue after single bursts, and went up and down there. All dots are tried again 15 m on or after a minute, and twice as far on where that failed. Elsewhere, and at rest, all is as before.
- The picture is laid out from the samples (`src/renderer/stretched.ts`, `stretch` in `src/marquetry/gl.ts`) and sharpened by what it lacks (`lacking` in `src/renderer/contact.ts`).
- `renderProbe.drawn` says how many dots of the scene there are to one of the picture, at any time. `walkPixels = 2.4e6` without it is the usual stage, with `drawn = 0.5` the new one, in the same build.

## Learned

- `contactPass` chooses by itself what is drawn. A test that calls `joined.prepare` as well chooses twice, and plants go missing in the old way only.
- A ground of two triangles 4 km wide lies centimetres off in software, by another amount at each size. Small plants sink into it. Divide it.

## Open

- A bar one dot wide is a little rougher than before.
- Some 10 ms at Moser don't follow the dots at all: choosing what to draw, and drawing it bare.
