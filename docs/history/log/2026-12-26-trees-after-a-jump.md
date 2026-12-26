# Trees after a jump

26 December 2026 · Draw extreme detail everywhere efficiently

After a jump to Moser's garden or the grove only about a third of the pictures of the first 3 s came within 33 ms, the longest after 90 to 190 ms (Mac mini, 55.16). Profiles of the live page in a container, which is several times slower, showed two long pieces of work on the page.

- **The nearest trees**, some 370 ms at the grove and 170 to 220 at Moser's garden, all in the first picture. Most of it went into finding clusters of which neighbours have left nothing. The shader draws those with no size anyway, so after a jump they now stay listed until the worker has found them. The leaves within reach of the eye come from the worker too. Until then the crown shows them all, as it does for any tree a step further off. The balls round the clusters no longer work out the tree's bend for every single ball anew (2.6 times as quick).
- **The stored light around the visitor**, 190 to 250 ms. That one was the test's own doing: with an observer on the page all 75 blocks went to the card in one picture. Visitors get 8 a picture in flight and 2 at rest. `asVisited: true` in `renderProbe` now has tests get it the same way. So earlier times of the first pictures after a jump, taken with an observer, are longer than what visitors had.

The live page with the lines for the trees changed, without the quicker balls: longest task after the jump to the grove 319 ms instead of 523, all others of the next 5 s under 80. Moser's garden 155 instead of 382, then under 90. One run each, in a container. Not seen on the Mac mini.

What is left in the grove's first picture is mostly those balls, 133 ms before they were made quicker.
