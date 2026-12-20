# DELZA · lettering in the face of the disc

[Auguste Léon, A45530](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-rue-des-boutiques-sur-le-pont-alexandre-iii-boutiques-sur-le-pont/617a7a42cf8b8968b3379ef9), 18 June 1925, x990–1200 y1130–1380. Five dark strokes, thin pale outlines and unequal curling terminals are legible. There is no strong shadow alongside the letters. The earlier sign had dark strokes projecting 21.7 mm and thick relief at the rim of each letter. Even in the registered view the shadow changed how several strokes read. D06 and H04 concern the face, independently of the clips or pleated lengths.

**D3 is preferred.** The five quadrilaterals now interrupt the enamel. Each 10 mm deep seat contains a dark insert inside a 3.8 mm mitred surround, supported by the metal back. The strokes stand 0.15 mm proud, the surround 0.5 mm. The ten separate fine curves and six terminals intersect the face and rise by 2.6 and 3 mm respectively. Their buried portions have no separately modelled slot. Sections, relief, support, enamel and metal are interpretations. One plate cannot establish those dimensions or identify the finish.

At native y1261 the five dark centres read approximately x1007, 1059, 1091, 1124 and 1171. At y1287 they read x1007, 1058, 1090, 1116 and 1181. Removing the shadow exposed a rightward offset of about 4 pixels at the D and 1.5 at the A. D2 moved the original enlarged tracing 10 chart pixels left and increased its width by 1.1%, retaining height, the outer disc, clips, wire paths and lighting. D3 uses the same fit with wider exposed wire and tips. The tests raycast both rows against the assembled inserts and openings. These were fitting checks.

| Round | Grayscale detail agreement | Main issue |
|---|---:|---|
| Previous | .781 | Glancing view shows deep applied bars and pronounced side shadows. |
| D1 | .691 | Shape sits in the plane, but letter centres remain too far right. |
| D2 | .886 | Better alignment. The E arm, A hairline and terminal dots fade on approach. |
| D3 | .882 | Clearer fine lines from walking height. Dark strokes remain too uniformly dark. |

The comparison above uses x861 y1078 w474 h356 from the native scan and the same camera cut rendered at 1280 × 950 then resized to 474 × 356. Convert to grayscale and subtract Gaussian blur σ8 px from σ1.4 px before Pearson correlation over native x987–1200 y1184–1316 inclusive. No registration search. This measures position and contrast together, with limited sensitivity to terminals. Visual judgement at the registered station and the 71.5° oblique governs. I grade D3 at 3.45/4 for fit and 3.1/4 for appearance. The wire is more consistently bright and the enamel more even than on the autochrome.

The enamel mesh has 10,354 triangles including its turned edge, replacing the 64,000-triangle front and separate side wall. Subdividing long edges to 35 mm keeps the daylight samples local. No material or rendering pass was added. Regenerate with `npm run daylight`, verify with `node --test tests/matches.test.mjs`, and inspect A45530 and both near approaches. Current matched and oblique stills show no visible triangular shading patches. This does not test temporal shimmer.

## Repeat the check

```sh
COMPARE_IDS=A45530 COMPARE_DIR=.test/inlay node tools/compare.mjs --raw
.venv/bin/python research/delza-inlay.py .test/inlay/A45530-inlay.png
```

This production control uses the exact double-size rectangle, 948 × 712. On the integrated scene the score was .8808. The ten measured centres were within .77 native pixels of the tracing. Two other readers graded D3 at 3.35/3.2 and 3.45/3.15 for technical and aesthetic quality. They flagged excess glint on L/Z and weak separation at the A crossbar on foot.
