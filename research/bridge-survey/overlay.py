"""Project two cross-sections on the original Rol plate, without a 2D alignment step."""
import base64
from pathlib import Path

import numpy as np

from passage import BED, CORNER, MOUTH, POSE, intersect, native, opening, project

ROOT = Path(__file__).resolve().parents[2]
# Published pose and neutral joint surface at 0f2f522.
OLD = [-48.749772, 1.644423, 79.259918, 29.496137, -.2359, 0., 47.041222, -.043638]


def trace(eye, plane, centre, spring, radius, rise, foot, outer, start, end, heights):
    angle = np.linspace(0, 2.22, 144)
    arc = np.column_stack((angle*0+plane, spring+rise*np.sin(angle), centre-radius*np.cos(angle)))
    shape = np.vstack(([plane, foot, centre-radius], arc))
    lines = [shape]
    lines.extend(np.array([[outer, y, start], [outer, y, end]]) for y in heights)
    paths = []
    for line in lines:
        xy = project(eye, line) - [6520,2960]
        points = " ".join(f"{u:.2f},{v:.2f}" for u,v in xy)
        paths.append(f'<polyline points="{points}"/>')
    return "".join(paths)


def marks(picks, color):
    return "".join(f'<circle cx="{u}" cy="{v}" r="8" fill="{color}" stroke="#172521"/>'
                   for u,v in native(picks) - [6520,2960])


def main():
    # Keep the unresampled scan separate from the marks in the SVG.
    scan = base64.b64encode((ROOT / "public/photos/full/751.jpg").read_bytes()).decode()
    old = trace(OLD, -19.788, 60.6, -4.33, 2.94, 2.3, -6.562, -20.028, 53.68, 56.48,
                [-4.33+i*(.562 if i>=0 else .558) for i in range(-4,7)])
    outer, plane = -24.1, -23.85
    a = intersect(POSE,BED,outer)
    h = np.polyval(np.polyfit(np.arange(len(BED)),a[:,1],1), np.arange(len(BED)))
    z = np.median(intersect(POSE,CORNER,outer)[:,2])
    (centre,spring,radius), _ = opening(intersect(POSE,MOUTH,plane))
    new = trace(POSE,plane,centre,spring,radius,radius,h[-1],outer,58.52,z,h)
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1950 2040" fill="none" stroke-width="4">
    <title>Rol 751 · Measured joints and arch cut</title>
    <image x="-6520" y="-2960" width="8470" height="6167" href="data:image/jpeg;base64,{scan}"/>
    <g stroke="#ef6848" stroke-dasharray="17 7">{old}</g>
    <g stroke="#008e88">{new}</g>
    {marks(BED + CORNER + MOUTH[:15], '#fffbe3')}{marks(MOUTH[15:], '#ffbf35')}
    </svg>'''
    out = ROOT / '.test' / 'rol-passage.svg'
    out.parent.mkdir(exist_ok=True)
    out.write_text(svg)
    print(out)


if __name__ == "__main__":
    main()
