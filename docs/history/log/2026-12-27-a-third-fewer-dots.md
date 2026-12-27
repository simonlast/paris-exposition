27 December 2026 · Keep nearby detail loaded while turning

Moser's garden takes the card 21 ms a picture while one walks, 5 more than there is time for. What the finishes take follows the number of dots, and no single finish is large. So: fewer dots, without a softer picture.

## Found

Each dot of the scene holds four samples that lie apart, and they were averaged into one before the browser stretched the picture to the screen. Made from the samples themselves, the picture is as fine with fewer dots.

"Trees and walking faster" had tried that over all 5.9 million dots of the screen (6584cc542). It looked finer, but took longer, as each later step ran for all of them. Over the 2.4 million dots of before it is a tenth softer. In between it is at least as fine as before.

Moser's plants alone, in software, a third of the size, after the browser's stretch, turning by 0.35 degrees a picture. "Difference" and "flicker" are against the same view drawn twice as fine as the screen (mean of 255), "contrast" is between neighbours. That fine picture has 6.7.

| dots of the scene, of the picture | difference | contrast | flicker |
| --------------------------------- | ---------- | -------- | ------- |
| 2.4, 2.4 million (before)         | 7.9        | 2.6      | 10.5    |
| 1.6, 1.6                          | 8.7        | 1.7      | 11.2    |
| 1.6, 2.4                          | 8.4        | 2.4      | 10.9    |
| **1.6, 3.4**                      | 7.9        | 2.8      | 10.2    |
| 1.2, 4.3                          | 8.2        | 2.6      | 10.5    |

The second and third are from earlier runs, the second on slightly other plants. Walking gives the same order. So even half the dots of the scene look about as before, if the picture is larger. Which is quicker only the Mac mini can tell.

How far a sample reaches decides between soft and dotted, as the samples never lie evenly round a place. Level edges of a wall came out dotted at a width that is right for leaves. So the light's slope over the nine nearest dots is worked out first. Where it tells most of what they differ by, there is a clean edge, and samples along it count from farther off. Worked out for level edges: dots along them 0.07 as before, without this 0.15. Leaves have no such slope and stay sharp.

On the Mac mini the first version (fewer-1) saved 1.9 ms of the scene at Moser and took 1.55 for laying out. It read all 16 samples for each dot and kept them. Now the slope comes from the mean of each dot, which is there anyway, some 7 samples are read, and none in plain sky or walls. In software: 7.9, 2.6 and 10.3, before 7.8, 2.6 and 10.5.

## Changed

- While one moves, the scene is drawn with 1.6 million dots instead of 2.4, and laid out over 3.4 (`src/renderer/dots.ts`, `src/renderer/stretched.ts`, `stretch` in `src/marquetry/gl.ts`). At rest everything is as before. Where the card has time to spare both grow.
- Mirrors keep the size they had, as they gain nothing from this (`mirroredAs`).
- `renderProbe.drawn` says how many dots of the scene there are to one of the picture, at any time. `walkPixels = 2.4e6` without it is the old way, in the same build.

## Learned

- `contactPass` chooses by itself what is drawn. A test that calls `joined.prepare` as well chooses twice, and plants go missing in the old way only.
- A ground of two triangles 4 km wide lies centimetres off in software, by another amount at each size. Small plants sink into it. Divide it.

## Open

- Times on the Mac mini: Moser, Alsace, the bridge, the flight.
- Level edges and lettering in motion, which the garden has few of.
