"""Build the A47152S glass polygons. Requires Node 24 and Shapely 2."""
import json
from pathlib import Path
import subprocess

import shapely as g

root = Path(__file__).resolve().parents[1]
# Take only the lines enclosing lights from the measured lead drawing.
# The fine surface strips and applied sign sit on separate planes.
script = """
import {transom} from './src/pomoneLights.ts'
const lines = []
transom((x,y,z,X,Y,Z,w) => {
  if (z>7.04 && z<7.09) lines.push([100*x+267,855-100*y,100*X+267,855-100*Y,w*100])
})
console.log(JSON.stringify(lines))"""
bars = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', script], cwd=root))
cuts = []
for x, y, X, Y, width in bars:
    line = g.LineString([(x, y), (X, Y)])
    cuts.append(line.buffer(width * 0.68, quad_segs=1, cap_style="square"))

# Extend the cut beneath the lead, then round to the centimetre tracing grid.
pane = g.box(0, 0, 534, 435) - g.union_all(cuts)
parts = []
for p in pane.geoms:
    if p.area < 25:
        continue
    outline = p.buffer(0.39, join_style='mitre', mitre_limit=1.1).simplify(0.59)
    for piece in g.get_parts(g.set_precision(outline, 1)):
        if piece.area > 10:
            parts.append([int(v) for point in list(piece.exterior.coords)[:-1] for v in point])

out = root / 'src' / 'pomonePanels.json'
rows = [json.dumps(p, separators=(',', ':')) for p in parts]
out.write_text('[\n' + ',\n'.join(rows) + '\n]\n')
print(f'{len(parts)} glazed sections in {out}')
