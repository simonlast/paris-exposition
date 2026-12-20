"""Build the A47152S glass polygons. Requires Node 24 and Shapely 2."""
import json
from pathlib import Path
import subprocess

import shapely as g

root = Path(__file__).resolve().parents[1]
# Take only the lines enclosing lights from the measured lead drawing.
# The fine surface strips and applied sign sit on separate planes.
# The lower inset wedges (7.0412 m) sit below the measured leading (7.0425 m).
script = """
import {transom} from './src/pomoneLights.ts'
const lines = []
transom((x,y,z,X,Y,Z,w) => {
  if (z>7.042 && z<7.09) lines.push([100*x+267,855-100*y,100*X+267,855-100*Y,w*100])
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


# One point inside each surveyed pane, in cm, plus its stable sheet
# number. Keep the same rolled surface when an unrelated bar changes.
# Place a fresh mark inside a new light when revising the tracing.
marks = [
    (100.8,35.2,0), (75.7,11.9,1), (47.0,6.8,2), (19.5,20.9,3), (10.5,379.3,4),
    (93.3,396.2,5), (147.7,338.4,6), (211.0,295.8,7), (236.5,240.0,8), (136.8,239.8,9),
    (252.1,153.0,10), (275.7,70.3,11), (177.0,109.0,12), (268.9,42.1,13), (194.3,42.8,14),
    (247.1,10.0,15), (229.3,8.2,16), (201.3,5.5,17), (168.9,4.4,18), (43.3,366.8,19),
    (63.1,338.8,20), (51.1,327.5,21), (65.5,300.4,22), (31.3,260.6,23), (117.8,166.2,24),
    (77.1,211.8,25), (30.6,206.8,26), (77.2,164.1,27), (109.1,113.2,28), (139.1,107.5,29),
    (148.3,86.4,30), (135.0,79.6,31), (157.2,63.7,32), (154.6,29.6,33), (61.1,18.2,34),
    (6.6,366.4,35), (9.2,353.1,36), (17.6,324.9,37), (35.2,167.4,38), (48.3,134.8,39),
    (64.9,115.4,40), (65.5,87.2,41), (54.1,111.7,42), (64.5,55.0,43), (8.6,151.5,45),
    (27.6,145.2,46), (33.2,94.1,47), (36.6,115.6,49), (11.7,175.4,50), (86.3,127.3,52),
    (158.1,282.2,53), (107.9,275.2,54), (123.9,209.8,55), (123.9,186.9,56), (84.3,313.7,57),
    (103.1,310.1,58), (79.5,329.8,59), (91.8,331.4,60), (204.6,12.3,61), (219.3,17.8,62),
    (156.0,147.7,63), (161.2,184.2,64), (203.6,172.0,65), (199.5,80.5,66), (137.6,120.8,67),
    (234.0,364.2,68), (514.4,402.6,69), (426.7,394.9,70), (323.8,396.8,71), (425.0,276.5,72),
    (401.7,268.6,73), (330.4,312.1,74), (356.8,254.2,75), (399.7,243.5,76), (400.5,216.3,77),
    (367.9,193.0,78), (379.8,168.4,79), (404.7,167.7,80), (413.9,137.5,81), (417.6,192.1,82),
    (429.6,145.8,83), (489.3,100.4,85), (469.3,71.5,86), (465.6,16.7,87),
    (500.5,28.7,88), (523.8,10.2,89), (306.4,227.5,90), (338.9,208.9,91), (376.4,229.2,92),
    (370.5,207.8,93), (337.5,183.7,94), (358.9,111.6,95), (310.5,73.1,96), (353.2,51.2,97),
    (426.3,38.5,98), (383.1,16.4,99), (332.5,17.4,100), (304.0,11.0,101), (312.8,139.9,102),
    (400.3,120.9,103), (282.7,272.7,104), (429.6,117.4,105), (466.2,359.7,106), (440.8,325.4,107),
    (463.4,289.5,108), (463.1,275.0,109), (475.2,261.0,110), (490.5,229.8,111), (460.4,193.4,112),
    (488.9,130.1,113), (509.4,95.8,114), (518.3,67.2,115), (519.9,237.1,116), (526.5,261.0,117),
    (506.1,277.4,118), (492.4,312.5,119), (498.2,341.4,120), (506.4,367.0,121), (488.5,148.0,122),
    (514.9,149.8,123), (524.4,131.7,124),
]

def sheet(coords):
    panel = g.Polygon(zip(coords[::2],coords[1::2]))
    keys = [key for x,y,key in marks if g.contains_xy(panel,x,y)]
    if len(keys) != 1:
        raise ValueError(f'Expected one pane mark in {panel.bounds}, found {keys}')
    return [keys[0], *coords]

parts = sorted(sheet(p) for p in parts)
if [p[0] for p in parts] != sorted(key for _,_,key in marks):
    raise ValueError('Check for missing panes')

out = root / 'src' / 'pomonePanels.json'
rows = [json.dumps(p, separators=(',', ':')) for p in parts]
out.write_text('[\n' + ',\n'.join(rows) + '\n]\n')
print(f'{len(parts)} glazed sections in {out}')
