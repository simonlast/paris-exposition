"""Pomone upper storey. Run at project root with Python, NumPy, SciPy and Node."""

import json
import subprocess

import numpy as np
from scipy.optimize import least_squares

proj = json.loads(
    subprocess.check_output(
        [
            "node",
            "--input-type=module",
            "-e",
            """
import * as T from 'three'
import {places,rad} from './src/world/model.ts'
import {findMatch} from './src/archive/matches.ts'
const q=places.find(p=>p.kind==='pomone')
let all={}
for(const id of ['A47152S','A45587S']){
 const m=findMatch(id), c=new T.PerspectiveCamera(m.fov,m.aspect,.12,2500)
 c.position.set(m.x,m.eye,m.z); c.rotation.set(m.pitch*rad,-m.yaw*rad,0,'YXZ')
 c.projectionMatrix.elements[9]=2*m.shift; c.updateMatrixWorld()
 for(let i=0;i<8;i++)all[id+'-'+i]=new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse).multiply(new T.Matrix4().makeRotationY((-135-i*45)*rad).setPosition(q.x,0,q.z)).elements
}
console.log(JSON.stringify(all))
""",
        ]
    )
)

# Native upper-left pixel coordinates. Each corner appears once, shared corners
# on the adjacent facets omitted. The extreme left in June might be a rib.
# For each plane, tuples in order of drip underside, window opening and cap.
# Each tuple is (end: -1 left or +1 right, u, v). An unseen edge adds no term.
controls = [
    (
        "A47152S",
        0,
        [(-1, 955, 411), (1, 1544, 360)],
        [(-1, 1043, 474), (1, 1476, 438)],
        [(-1, 979, 355), (1, 1542, 308)],
    ),
    ("A47152S", 1, [(-1, 822, 496)], [(-1, 884, 530), (1, 940, 501)], [(-1, 864, 440)]),
    (
        "A47152S",
        7,
        [(1, 1806, 418)],
        [(-1, 1611, 450), (1, 1724, 472)],
        [(1, 1766, 362)],
    ),
    (
        "A45587S",
        6,
        [(-1, 144, 369), (1, 650, 276)],
        [(-1, 231, 427), (1, 592, 364)],
        [(-1, 187, 308), (1, 653, 216)],
    ),
    ("A45587S", 5, [(1, 986, 316)], [(-1, 735, 365)], [(1, 958, 261)]),
    ("A45587S", 4, [(1, 1256, 492)], [], []),
]


def residual(p, overhang=0.12, exclude=False, rows=controls, scaled=False):
    n, q, drip, light, height, narrow, cap, step = p
    out = []
    for photo, j, *courses in rows:
        M = np.array(proj[f"{photo}-{j}"]).reshape((4, 4)).T
        for tier, points in enumerate(courses):
            inset = [0, overhang, step][tier]
            z = ((n + q) / np.sqrt(2) if j % 2 else n) - inset
            half = ((n - q) / np.sqrt(2) if j % 2 else q) - inset * (np.sqrt(2) - 1)
            if tier == 2 and scaled:
                factor = 1 - step / n
                z = ((n + q) / np.sqrt(2) if j % 2 else n) * factor
                half = ((n - q) / np.sqrt(2) if j % 2 else q) * factor
            if tier == 1:
                half = narrow if j % 2 else light
            y = [drip, height, cap][tier]
            for sign, u, v in points:
                if exclude and j == 6 and sign == -1 and tier != 1:
                    continue
                X, Y, _, W = M @ [sign * half, y, z, 1]
                out.append([1280 * (1 + X / W) - u, 950 * (1 - Y / W) - v])
    return np.array(out)


# n is the main outer apothem, q its half width at the drip.
# In stock the dark drip and cap are concentric regular octagons.
def report(label, p, overhang=0.12):
    print(label)
    for subset in [controls[:3], controls[3:], controls]:
        diff = residual(p, overhang, rows=subset, scaled=True)
        print(
            "n",
            len(diff),
            "RMS (x,y), radial, worst",
            np.round(np.sqrt((diff**2).mean(0)), 2),
            round(np.sqrt((diff**2).sum(1).mean()), 2),
            round(np.linalg.norm(diff, axis=1).max(), 2),
        )


n0 = 5.95 + 0.151 * np.cos(np.pi / 8)
report(
    "stock",
    [
        n0,
        n0 * (np.sqrt(2) - 1),
        11.89,
        1.98,
        11.015,
        1.98,
        12.535,
        0.211 * np.cos(np.pi / 8),
    ],
    n0 - 5.9755,
)
trial = [5.30, 2.95, 12.20, 2.21, 11.53, 0.76, 12.84, 0.24]
report("recommended", trial)
for exclude in [False, True]:
    for overlap in [0.05, 0.12, 0.20]:
        fit = least_squares(
            lambda p, d=overlap, omit=exclude: residual(
                p, d, omit, scaled=True
            ).ravel(),
            trial,
        )
        print(
            "omit uncertain June left edge",
            exclude,
            "overhang",
            overlap,
            np.round(fit.x, 3),
        )
print("model minus photo residuals", np.round(residual(trial, scaled=True), 1))
