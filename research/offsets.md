# Find displaced details in the registered pairs

Use the same capture sizes as [the outline check](../tools/outlines.mjs). The Python script reads the existing JPEG pairs and needs Pillow, NumPy and SciPy. It has no effect on the renderer, camera or score. Generate all ten full views and the detail pairs together, or pass just the files under investigation.

```sh
export COMPARE_DIR=.test/inspection
npm run compare -- --details
node tools/outlines.mjs
node tools/outlines.mjs --details
python3 research/offsets.py "$COMPARE_DIR"/751*.jpg "$COMPARE_DIR"/A*.jpg > "$COMPARE_DIR"/offsets.json
python3 research/test_offsets.py
python3 research/measurements.py "$COMPARE_DIR" "$(git rev-parse --short=12 HEAD)" > "$COMPARE_DIR/report.md"
```

Each record gives an upper-left-origin window centre in the photograph and the displacement to a matching pattern in the simulation. A negative `dx` means the simulated feature is left of the photograph. Coordinates are panel pixels at the capture resolution. For a native crop measurement, multiply each axis by the original crop span divided by the captured span on that axis. Use the exact rectangles in [crops.mjs](../tools/crops.mjs). A displacement does not establish which dimension of a 3D object needs to change.

## Matching and rejection

The detector smooths both luminance planes, represents edge orientation by its double angle, and saturates the weight of strong edges. This allows the same border to be light on dark in one picture and dark on light in the other. It uses normalized cross-correlation of three centred channels over a 160 × 160 px window. The displacement limit is 36 pixels per axis. The short fascia pair uses 96 and 24 instead. Search twice as far for competing peaks, but never accept a displacement on or beyond the limit. At an edge, compare only complete windows in the available data. The grid advances by half the window size.

A window must have appreciable contrast in multiple directions, a peak correlation of at least 0.23, an advantage of at least 0.055 over the best peak more than nine pixels away, and a peak inside the search boundary. A reverse search from the simulated feature must return within two pixels of the starting coordinate. These are diagnostic settings, not confidence probabilities. Windows overlap. Two agreeing windows can measure the same feature. Blank regions, isolated long edges and repeating bays can leave no observations. Patterns that recur outside the wider search can still alias. Even a unique two-way peak may belong to the wrong ornament. Check the original before fitting geometry.

## One verified example

In the [M22 capture](reviews/M22-measurements.md) the 751 landing window centred at (276, 116) found a displacement of (−8, 0) px. At the same time, two windows on the railing to the left found horizontal displacements of zero. Measuring the edges on the native scan then confirmed a local placement error. After a trial translation along the coping, both upper windows measured a horizontal displacement of −1 px. Always retain the number of tested and accepted windows when comparing results. Use a separate fixed set of geometric controls for the final decision.
