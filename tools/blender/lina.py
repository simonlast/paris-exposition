"""Lina Mouton window props reconstructed in Blender. Dimensions in metres.
With Blender's Python, run from the project root after installing bpy and node dependencies.
"""

import argparse
from math import pi, sin, cos, exp
from pathlib import Path
import sys
import json
import bpy
import bmesh
from mathutils.bvhtree import BVHTree
from mathutils import Matrix, Vector
from bpy_extras.object_utils import world_to_camera_view

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument(
    "out", type=Path, help="Output directory for the Blender source, local GLB and projected controls"
)
parser.add_argument("--preview", action="store_true", help="Render two Cycles previews on the CPU")
args = parser.parse_args()
OUT = args.out.resolve()
OUT.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, str(Path.cwd() / "tools" / "blender"))
from plates import camera

bpy.ops.wm.read_factory_settings(use_empty=True)
cam = camera("A47154")
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.length_unit = "METERS"
frame = Matrix.Translation((-11.25, -9.095, 0.9258)) @ Matrix.Rotation(pi, 4, "Z")
asset = []


# Input points use the shop frame of linaWindow (+u to the right, +v up, +w in front).
# The exported glTF will be local to this same frame.
def point(p):
    return (p[0], -p[2], p[1])


def mat(name, rgb, rough, metal=0):
    c = bpy.data.materials.new(name)
    c.use_backface_culling = True
    rgba = tuple((int(rgb[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1.0,)
    c.diffuse_color = rgba
    bs = c.node_tree.nodes["Principled BSDF"]
    bs.inputs["Base Color"].default_value = rgba
    bs.inputs["Metallic"].default_value = metal
    bs.inputs["Roughness"].default_value = rough
    return c


ivory = mat("01 · oyster satin", "e2d9c8", 0.54)
pearl = mat("02 · pearl binding", "eee2ca", 0.38)
smoke = mat("03 · mink ribbon", "867362", 0.51)
blush = mat("04 · tea rose", "c5a498", 0.71)
mauve = mat("05 · mauve taffeta", "84666a", 0.64)
wax = mat("06 · mannequin lacquer", "caba9f", 0.43)
bob = mat("07 · walnut moulding", "3f302b", 0.47)
foot = mat("08 · glazed shoes", "483935", 0.4)
plinth = mat("09 · dark metal plate", "393532", 0.52, 0.55)


# Sequence of (lateral, vertical, depth, half width, half depth) sections.
def build(name, material, verts, faces, smooth=True):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([point(v) for v in verts], [], faces)
    mesh.materials.append(material)
    if mesh.validate(verbose=True):
        raise ValueError(name)
    for f in mesh.polygons:
        f.use_smooth = smooth
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.matrix_world = frame
    asset.append(obj)
    return obj


def ring(name, m, rows, n=12, shape=None, bend=False, smooth=True):
    v, f = [], []
    for j, (x, y, z, w, d) in enumerate(rows):
        # Parallel horizontal sections for the cloth, transported frame for arms.
        if bend:
            a, b = Vector(rows[max(j - 1, 0)][:3]), Vector(rows[min(j + 1, len(rows) - 1)][:3])
            T = (b - a).normalized()
            if not j:
                N = Vector((1, 0, 0))
            N = (N - N.dot(T) * T).normalized()
            B = N.cross(T)
        for i in range(n):
            t = 2 * pi * i / n
            r = shape(j, t, (x, y, z, w, d)) if shape else (w * cos(t), 0, d * sin(t))
            if bend:
                p = Vector((x, y, z)) + N * r[0] + B * r[2]
            else:
                p = (x + r[0], y + r[1], z + r[2])
            v.append(place(*p))
            if j:
                u = (j - 1) * n + i
                q = (j - 1) * n + (i + 1) % n
                f.append((u, u + n, q + n, q))
    for j in [0, len(rows) - 1]:
        # A rolled-in lid, separate flat cap normals at the base and rim.
        k = len(v)
        v.append(place(*rows[j][:3]))
        for i in range(n):
            p, q = j * n + i, j * n + (i + 1) % n
            f.append((k, q, p) if j else (k, p, q))
    obj = build(label + " / " + name, m, v, f, smooth)
    for poly in list(obj.data.polygons)[-2 * n :]:
        poly.use_smooth = False
    return obj


def setup(name, u, w, angle):
    global place, label
    label = name

    def place(x, y, z):
        # A continuous counterpoise around the feet. The sections of a
        # mannequin move together, including the binding above its hip.
        h = max(0, y - 0.37)
        lean = sin(min(h, 1.3) * 2.4)
        if name == "Train":
            x += 0.035 * lean - 0.013 * h
            z -= 0.024 * lean
            tilt = 0.067
        elif name == "Centre":
            x += 0.041 * lean + 0.020 * h
            z += 0.020 * lean
            tilt = -0.045
        else:
            x += 0.029 * lean + 0.004 * h
            z -= 0.018 * lean
            tilt = 0.075
        a = min(1, h * 2.5) * tilt
        y += a * x
        z += x * a * h
        return (u + x * cos(angle) - z * sin(angle), y, w + x * sin(angle) + z * cos(angle))


def base(w, d, x=0, z=0):
    ring(
        "footplate",
        plinth,
        [
            (x, 0.291, z, w - 0.004, d - 0.004),
            (x, 0.295, z, w, d),
            (x, 0.304, z, w, d),
            (x, 0.308, z, w - 0.006, d - 0.006),
        ],
        20,
    )


def legs(h, s, spread, bias=0):
    for a in (-1, 1):
        x = spread * a
        z = a * bias
        ring(
            "slipper",
            foot,
            [
                (x, 0.308, z + 0.031 * s, 0.035 * s, 0.097 * s),
                (x, 0.318, z + 0.031 * s, 0.036 * s, 0.103 * s),
                (x, 0.339, z + 0.03 * s, 0.036 * s, 0.095 * s),
                (x, 0.353, z + 0.008 * s, 0.032 * s, 0.060 * s),
                (x, 0.357, z, 0.027 * s, 0.035 * s),
            ],
            12,
        )
        ring(
            "jointed leg",
            wax,
            [
                (x, 0.345, z, 0.022 * s, 0.029 * s),
                (x, 0.377, z - 0.005, 0.022 * s, 0.026 * s),
                (x + 0.005 * a, 0.44, z - 0.012, 0.024 * s, 0.027 * s),
                (x + 0.015 * a, 0.512, z - 0.015, 0.034 * s, 0.038 * s),
                (x + 0.015 * a, 0.566, z - 0.015, 0.037 * s, 0.04 * s),
                (x + 0.012 * a, 0.622, z, 0.036 * s, 0.038 * s),
                (x + 0.01 * a, 0.68, z, 0.037 * s, 0.039 * s),
                (x, 0.756, z, 0.041 * s, 0.041 * s),
                (x, h, z, 0.052 * s, 0.05 * s),
            ],
            12,
        )


def head(y, s, a):
    # Turned neck, chin, blank angled planes and a darker moulded crown.
    # No eyes, human features, or invented hat ornament.
    def at(u, z):
        return (u * cos(a) - z * sin(a), u * sin(a) + z * cos(a))

    def cap(j, t, row):
        u, z = at(cos(t) * row[3], sin(t) * row[4])
        return u, 0.038 * s * max(0, sin(t)) * max(0, 1 - j / 2), z

    def face(j, t, row):
        u, z = at(cos(t) * row[3], sin(t) * row[4])
        return u, -0.009 * s * sin(t) * max(0, 1 - abs(j - 1) / 2), z

    def stack(data):
        return [(s * x, y + s * v, s * z, s * r, s * d) for x, v, z, r, d in data]

    ring(
        "neck",
        wax,
        stack(
            [
                (0, -0.085, 0, 0.061, 0.057),
                (0, -0.012, 0.001, 0.048, 0.044),
                (0, 0.043, 0, 0.040, 0.043),
                (0, 0.099, -0.006, 0.047, 0.049),
            ]
        ),
    )
    ring(
        "lacquer",
        wax,
        stack(
            [
                (0, 0.047, 0.028, 0.028, 0.042),
                (0, 0.063, 0.026, 0.051, 0.058),
                (0, 0.091, 0.016, 0.064, 0.071),
                (0, 0.128, 0.009, 0.070, 0.080),
                (0, 0.162, 0.005, 0.072, 0.078),
                (0, 0.196, 0.002, 0.066, 0.067),
                (0, 0.217, 0, 0.048, 0.045),
                (0, 0.228, 0, 0.017, 0.017),
            ]
        ),
        16,
        face,
    )
    ring(
        "cap",
        bob,
        stack(
            [
                (0, 0.095, -0.037, 0.069, 0.054),
                (0, 0.106, -0.031, 0.078, 0.066),
                (0, 0.143, -0.021, 0.079, 0.080),
                (0, 0.168, -0.007, 0.079, 0.094),
                (0, 0.198, -0.006, 0.071, 0.078),
                (0, 0.220, -0.006, 0.053, 0.064),
                (0, 0.232, -0.004, 0.026, 0.032),
                (0, 0.235, -0.003, 0.011, 0.015),
            ]
        ),
        16,
        cap,
    )


def arm(side, s, path):
    # Smooth cast arms underneath the sleeve caps. The little hand is a
    # single tapering moulding ending in a rounded tip.
    a = side
    rows = [(x * a, y, z, w * s, d * s) for x, y, z, w, d in path]
    ring("sleeve support", wax, rows, 12, bend=True)


def dress(name, material, rows, folds, n, phase, amount, hem=0):
    # Fold depth is keyed along the height. The diagonal warp follows
    # each panel to its hem to preserve the continuity of the folds.
    def pleat(j, t, row):
        x, y, z, w, d = row
        q = (y - rows[0][1]) / (rows[-1][1] - rows[0][1])
        p = (
            t * folds
            + phase
            + 0.34 * sin(t * 3 + 1.8 * q)
            + 0.16 * cos(5 * t - 2 * q)
            + 0.58 * q * sin(2 * t + q)
        )
        p += 0.47 * sin(2 * t + 7 * q + phase) + 0.43 * cos(5 * t + phase - q * 2)
        if name == "gown":
            p += 0.96 * sin(t + 0.9 + q * 4.51)
        if name == "trailing drape":
            p += 1.88 * q
        k = 0.5 + 0.5 * cos(p)
        b = amount[j] * (1 + 0.19 * cos(t * 3.0 + phase) + 0.21 * sin(t * 2 + q)) * (k * k * 1.52 - 0.48)
        flutter = hem * (0.64 * sin(3 * t + phase) + 0.48 * cos(p) + 0.47 * sin(5 * t + 1)) * exp(-12 * q)
        if name == "pleated dress":
            # Bias cut and uneven gathers relaxed under the belt.
            if label == "Petite":
                w *= 0.91 + 0.045 * exp(-(((y - 0.926) / 0.118) ** 2))
            else:
                w *= 1.04
            b *= 1.24
            pinch = exp(-(((y - 0.996) / 0.036) ** 2))
            w -= 0.009 * pinch
            d -= 0.012 * pinch
            b *= 1 - 0.86 * pinch
            flutter += 0.017 * sin(2 * t + phase) * exp(-9 * q)
        elif name == "gown":
            w *= 0.91
            pinch = exp(-(((y - 1.24) / 0.058) ** 2))
            d -= 0.015 * pinch
            b *= (1.44 - 0.67 * max(0, -sin(t))) * (1 - 0.86 * pinch)
            # Cloth pooling on the viewer-left side of the low belt.
            b += 0.009 * sin(31 * y - 3.7 * cos(t)) * exp(-44 * (y - 1.41) ** 2) * (0.5 - 0.5 * cos(t))
            flutter += (0.029 * sin(t + phase - 0.6) - 0.034 - 0.023 * cos(t)) * exp(-6 * q)
        elif name == "trailing drape":
            b *= (1.42 - 0.63 * max(0, -sin(t))) * (1 - 0.55 * max(0, (q - 0.76) / 0.24))
        elif "sleeve" in name or "shoulder drape" == name:
            b *= 1.34
            flutter = 0.018 * (0.53 * cos(p) + 0.63 * sin(3 * t + phase) + 0.31 * sin(4 * t - 1)) * (1 - q)
        return (w + b) * cos(t), flutter, (d + 0.83 * b) * sin(t)

    obj = ring(name, material, rows, n, pleat)
    # Recess the lining inside the garment above the free hem edge.
    obj.data.vertices[-2].co.z += 0.082 if name in ("gown", "pleated dress") else 0.018
    return obj


def short(right):
    if right:
        setup("Petite", 1.133, -0.247, 0.335)
    else:
        setup("Centre", 0.728, -0.776, 0.48)
    y = 0.038 if right else 0.076
    h = 0.0 if right else -0.021
    tint = blush if right else mauve
    base(0.135, 0.135, z=0.024)
    legs(0.92, 0.8, 0.046, 0.024 if right else -0.016)
    head(1.426 + y, 0.88, 0.17 if right else -0.12)
    # Dropped waist, slight flare from the hip and a close double turn.
    heights = [
        0.657 + h,
        0.664 + h,
        0.674 + h,
        0.687 + h,
        0.706 + h,
        0.746 + h,
        0.806 + h,
        0.88 + h,
        0.928 + h,
        0.965 + h,
        0.98 + h,
        0.99 + h,
        1.005 + h,
        1.016 + h,
        1.026 + h,
        1.05,
        1.106,
        1.185,
        1.27 + y,
        1.327 + y,
        1.368 + y,
        1.39 + y,
        1.409 + y,
        1.423 + y,
    ]
    width = [
        0.272,
        0.283,
        0.284,
        0.276,
        0.279,
        0.268,
        0.249,
        0.218,
        0.199,
        0.178,
        0.174,
        0.169,
        0.164,
        0.158,
        0.158,
        0.155,
        0.145,
        0.137,
        0.140,
        0.143,
        0.15,
        0.142,
        0.101,
        0.053,
    ]
    depth = [
        0.116,
        0.12,
        0.122,
        0.119,
        0.121,
        0.119,
        0.114,
        0.11,
        0.106,
        0.103,
        0.104,
        0.103,
        0.101,
        0.102,
        0.101,
        0.094,
        0.086,
        0.082,
        0.085,
        0.086,
        0.081,
        0.076,
        0.066,
        0.054,
    ]
    strength = [
        0.022,
        0.027,
        0.027,
        0.024,
        0.029,
        0.024,
        0.022,
        0.021,
        0.021,
        0.019,
        0.017,
        0.012,
        0.012,
        0.009,
        0.011,
        0.008,
        0.006,
        0.004,
        0.005,
        0.004,
        0.003,
        0.003,
        0.002,
        0,
    ]
    rows = [
        (0.004 * sin(v * 10), v, 0.0, w * (1 if right else 0.95), d * (1 if right else 1.09))
        for v, w, d in zip(heights, width, depth)
    ]
    if right:
        # The bell hem is broad, the side of the upper body close to
        # the arm. Draw it in to clear the cast forearms on both sides.
        rows = [
            (x, v, z, w * (0.84 + 0.16 * min(1, max(0, (1.29 - v) / 0.23))), d) for x, v, z, w, d in rows
        ]
    dress("pleated dress", tint, rows, 12, 64, 1.9 if right else 0.4, strength, 0.011)
    ring(
        "belt",
        tint if right else smoke,
        [
            (0, 1.013 + h, 0, 0.154 if right else 0.174, 0.111),
            (0, 1.018 + h, 0, 0.160 if right else 0.179, 0.117),
            (0, 1.039 + h, 0, 0.157 if right else 0.175, 0.113),
            (0, 1.043 + h, 0, 0.152 if right else 0.171, 0.109),
        ],
        24,
    )

    # Rounded collar with two lobes and shallow V at the throat.
    def collar(j, t, r):
        return r[3] * cos(t), -0.057 * max(0, sin(t)) ** 5 * (1 - j / 3), r[4] * sin(t)

    ring(
        "collar",
        tint if right else smoke,
        [
            (0, 1.395 + y, 0.003, 0.114, 0.101),
            (0, 1.403 + y, 0.003, 0.115, 0.104),
            (0, 1.425 + y, 0.003, 0.081, 0.078),
            (0, 1.430 + y, 0.003, 0.051, 0.051),
        ],
        24,
        collar,
    )
    for a in (-1, 1):
        drop = 0.042 if right else 0.081
        end = 1.282 + y - drop * (0.79 + a * 0.21)
        sleeve = [
            (0.179 * a, end, 0.008, 0.052, 0.060),
            (0.179 * a, end + 0.006, 0.008, 0.054, 0.062),
            (0.178 * a, end + 0.021, 0.007, 0.056, 0.063),
            (0.171 * a, 1.313 + y, 0, 0.059, 0.068),
            (0.152 * a, 1.357 + y, 0, 0.054, 0.06),
            (0.137 * a, 1.382 + y, 0, 0.037, 0.043),
            (0.121 * a, 1.396 + y, 0, 0.021, 0.029),
        ]
        if right:
            # A47154. The light dress has a cap only just beyond its
            # shoulder. Carry the small hem over the start of the arm.
            sleeve = [
                (x * 0.80, 1.425 + 0.70 * (v - 1.425), z, w * 0.64, d * 0.70) for x, v, z, w, d in sleeve
            ]
        dress(
            "gathered cap sleeve",
            tint,
            sleeve,
            5,
            28,
            1.7 * a,
            [0.012, 0.012, 0.013, 0.009, 0.005, 0.003, 0.001],
        )
        if right:
            start = [
                (0.124, 1.347 + y, 0.0, 0.025, 0.026),
                (0.138, 1.312 + y, 0.002, 0.025, 0.025),
                (0.153, 1.265 + y, 0.009, 0.024, 0.024),
                (0.159, 1.199 + y, 0.009, 0.025, 0.024),
            ]
        else:
            start = [
                (0.15, 1.347 + y, 0.0, 0.039, 0.037),
                (0.17, 1.312 + y, 0.002, 0.035, 0.034),
                (0.183, 1.265 + y, 0.003, 0.030, 0.030),
                (0.19, 1.199 + y, 0.009, 0.027, 0.026),
            ]
        if a > 0 and right:
            arm(
                a,
                1,
                start
                + [
                    (0.17, 1.154, 0.012, 0.024, 0.024),
                    (0.168, 1.117, 0.032, 0.026, 0.026),
                    (0.150, 1.087, 0.079, 0.024, 0.023),
                    (0.120, 1.05, 0.106, 0.021, 0.02),
                    (0.083, 1.014, 0.129, 0.018, 0.019),
                    (0.054, 0.995, 0.139, 0.016, 0.016),
                    (0.034, 0.978, 0.144, 0.014, 0.017),
                    (0.010, 0.965, 0.149, 0.013, 0.021),
                    (-0.010, 0.962, 0.148, 0.010, 0.016),
                    (-0.027, 0.961, 0.145, 0.006, 0.010),
                ],
            )
        elif right:
            arm(
                a,
                1,
                start
                + [
                    (0.173, 1.176, 0.011, 0.024, 0.024),
                    (0.181, 1.111, 0.019, 0.023, 0.024),
                    (0.186, 1.066, 0.028, 0.019, 0.021),
                    (0.190, 1.015, 0.046, 0.016, 0.017),
                    (0.194, 0.963, 0.061, 0.015, 0.016),
                    (0.195, 0.944, 0.068, 0.017, 0.018),
                    (0.203, 0.900, 0.078, 0.016, 0.014),
                    (0.215, 0.884, 0.081, 0.008, 0.008),
                ],
            )
        else:
            arm(
                a,
                1,
                start
                + [
                    (0.192, 1.13 + y, 0.014, 0.026, 0.027),
                    (0.200, 1.078 + y, 0.031, 0.024, 0.026),
                    (0.216, 1.021 + y, 0.055, 0.022, 0.02),
                    (0.224, 0.965 + y, 0.060, 0.016, 0.017),
                    (0.232, 0.921 + y, 0.056, 0.015, 0.016),
                    (0.243, 0.891 + y, 0.048, 0.02, 0.018),
                    (0.246, 0.862 + y, 0.05, 0.017, 0.014),
                    (0.259, 0.846 + y, 0.045, 0.008, 0.008),
                ],
            )


def long():
    setup("Train", -0.311, -0.604, 0.664)
    base(0.183, 0.169, z=0.025)
    legs(0.92, 1.06, 0.066, 0.011)
    head(1.973, 1.02, 0.26)
    rows = [
        (0.031, 0.466, 0, 0.312, 0.167),
        (0.031, 0.472, 0, 0.324, 0.171),
        (0.031, 0.485, 0, 0.323, 0.170),
        (0.028, 0.514, 0, 0.318, 0.165),
        (0.026, 0.547, 0, 0.318, 0.164),
        (0.025, 0.630, 0, 0.306, 0.165),
        (0.019, 0.718, 0, 0.294, 0.162),
        (0.018, 0.849, 0, 0.284, 0.157),
        (0.017, 0.994, 0, 0.269, 0.152),
        (0.009, 1.119, 0, 0.231, 0.139),
        (0.005, 1.185, 0, 0.211, 0.130),
        (0.004, 1.217, 0, 0.202, 0.128),
        (0.002, 1.229, 0, 0.202, 0.128),
        (0.001, 1.252, 0, 0.197, 0.129),
        (0, 1.287, 0, 0.196, 0.128),
        (-0.012, 1.351, 0.006, 0.188, 0.126),
        (-0.016, 1.425, 0.009, 0.176, 0.123),
        (-0.014, 1.506, 0.006, 0.168, 0.119),
        (-0.009, 1.571, 0, 0.163, 0.115),
        (-0.006, 1.637, 0.002, 0.169, 0.118),
        (-0.003, 1.683, 0.004, 0.174, 0.119),
        (0, 1.764, 0.007, 0.184, 0.123),
        (0, 1.824, 0.008, 0.184, 0.122),
        (0, 1.861, 0.006, 0.182, 0.114),
        (0, 1.915, 0, 0.191, 0.101),
        (0, 1.937, 0, 0.173, 0.090),
        (0, 1.958, 0, 0.131, 0.078),
        (0, 1.966, 0, 0.076, 0.064),
    ]
    dress(
        "gown",
        ivory,
        rows,
        14,
        72,
        1.65,
        [
            0.031,
            0.034,
            0.033,
            0.033,
            0.036,
            0.033,
            0.028,
            0.029,
            0.026,
            0.027,
            0.028,
            0.024,
            0.018,
            0.014,
            0.014,
            0.015,
            0.009,
            0.009,
            0.015,
            0.011,
            0.007,
            0.008,
            0.006,
            0.007,
            0.006,
            0.004,
            0.005,
            0.002,
        ],
        0.017,
    )
    # Long bunched drape flows down from the pleated dropped waist.
    tail = [
        (0.431, 0.312, -0.046, 0.163, 0.096),
        (0.428, 0.322, -0.044, 0.171, 0.098),
        (0.412, 0.337, -0.041, 0.173, 0.095),
        (0.368, 0.408, -0.030, 0.161, 0.099),
        (0.348, 0.491, -0.026, 0.128, 0.093),
        (0.297, 0.653, -0.018, 0.123, 0.094),
        (0.255, 0.822, -0.011, 0.112, 0.093),
        (0.226, 0.954, 0.004, 0.107, 0.098),
        (0.210, 1.094, 0.008, 0.100, 0.107),
        (0.182, 1.15, 0.018, 0.098, 0.107),
        (0.177, 1.207, 0.026, 0.080, 0.099),
        (0.168, 1.232, 0.028, 0.071, 0.088),
        (0.144, 1.253, 0.020, 0.059, 0.074),
    ]
    dress(
        "trailing drape",
        pearl,
        tail,
        7,
        36,
        0.13,
        [0.017, 0.02, 0.021, 0.019, 0.016, 0.017, 0.022, 0.017, 0.019, 0.017, 0.020, 0.019, 0.015],
        0.003,
    )
    ring(
        "hip wrap",
        pearl,
        [
            (0, 1.212, 0, 0.206, 0.134),
            (0, 1.221, 0, 0.218, 0.141),
            (0, 1.235, 0, 0.219, 0.15),
            (0, 1.249, 0, 0.212, 0.145),
            (0, 1.261, 0, 0.218, 0.147),
            (0, 1.270, 0, 0.206, 0.137),
            (0, 1.28, 0, 0.196, 0.131),
        ],
        36,
        lambda j, t, r: (r[3] * cos(t), -0.017 * cos(t) + 0.006 * sin(3 * t + j * 0.3), r[4] * sin(t)),
    )
    # Taper along the oblique value change on the bodice.
    ring(
        "shoulder band",
        smoke,
        [
            (-0.153, 1.937, 0.029, 0.046, 0.032),
            (-0.136, 1.926, 0.074, 0.043, 0.021),
            (-0.113, 1.862, 0.117, 0.039, 0.015),
            (-0.077, 1.79, 0.142, 0.038, 0.014),
            (-0.047, 1.717, 0.148, 0.039, 0.016),
            (0.005, 1.604, 0.140, 0.038, 0.015),
            (0.062, 1.463, 0.137, 0.043, 0.017),
            (0.098, 1.36, 0.121, 0.044, 0.018),
            (0.124, 1.303, 0.117, 0.040, 0.019),
            (0.140, 1.25, 0.105, 0.035, 0.020),
            (0.149, 1.237, 0.062, 0.026, 0.02),
        ],
        20,
        lambda j, t, r: (
            r[3] * cos(t),
            0,
            r[4] * sin(t) * (1 + 0.17 * min(1, j / 3) * cos(8 * cos(t) + j * 0.66)),
        ),
        bend=True,
    )
    for a in (-1, 1):
        sleeve = [
            (0.223 * a, 1.66 + 0.034 * a, 0.006, 0.059, 0.063),
            (0.222 * a, 1.67 + 0.034 * a, 0.006, 0.062, 0.067),
            (0.212 * a, 1.786, -0.003, 0.074, 0.084),
            (0.206 * a, 1.856, -0.001, 0.078, 0.092),
            (0.192 * a, 1.899, 0, 0.082, 0.080),
            (0.164 * a, 1.932, 0, 0.065, 0.066),
            (0.138 * a, 1.947, 0, 0.042, 0.046),
            (0.119 * a, 1.954, 0, 0.022, 0.024),
        ]
        dress(
            "shoulder drape",
            ivory,
            sleeve,
            6,
            32,
            0.73 * a,
            [0.017, 0.017, 0.014, 0.010, 0.005, 0.003, 0.002, 0.001],
        )
        z = -0.03 if a > 0 else 0.055
        arm(
            a,
            1,
            [
                (0.184, 1.836, 0, 0.048, 0.047),
                (0.213, 1.71, 0, 0.042, 0.04),
                (0.228, 1.624, 0.008, 0.037, 0.038),
                (0.238, 1.533, 0.014, 0.033, 0.034),
                (0.244, 1.483, 0.024, 0.035, 0.035),
                (0.257, 1.432, 0.041, 0.034, 0.033),
                (0.271, 1.347, 0.057 + z / 2, 0.028, 0.027),
                (0.289, 1.258, 0.088 + z, 0.021, 0.023),
                (0.288 if a > 0 else 0.313, 1.209, 0.111 + z, 0.020, 0.023),
                (0.287 if a > 0 else 0.330, 1.18, 0.116 + z, 0.022, 0.026),
                (0.281 if a > 0 else 0.341, 1.138, 0.124 + z, 0.018, 0.021),
                (0.269 if a > 0 else 0.352, 1.110, 0.116 + z, 0.009, 0.012),
            ],
        )


long()
short(False)
short(True)
bpy.context.view_layer.update()


# Simulate free skirt panels with fixed waist. Remove caps for the
# calculation so only the draping surface carries the internal springs.
def gravity():
    shells = []
    for o in asset:
        if not any(k in o.name for k in ("gown", "pleated dress", "trailing drape")):
            continue
        floor = o.name.endswith("trailing drape")
        long = o.name.endswith("gown")
        n = 72 if long else 36 if floor else 64
        # Simulate the first free rings below each hip.
        top = 14 if long else 13 if floor else 15
        x = o.data
        mesh = bpy.data.meshes.new("Cloth")
        mesh.from_pydata(
            [v.co for v in x.vertices[: n * top]], [], [list(f.vertices) for f in x.polygons[: n * (top - 1)]]
        )
        shell = bpy.data.objects.new("Test · " + o.name, mesh)
        scene.collection.objects.link(shell)
        shell.matrix_world = frame
        group = shell.vertex_groups.new(name="Pin")
        for j in range(top):
            y = j / (top - 1)
            weight = 1 if y > 0.76 else 0.70 if y > 0.63 else 0.22 if y > 0.48 else 0.00
            if floor:
                weight = max(weight, 0.66 if y < 0.24 else 0.16)
            group.add(list(range(n * j, n * (j + 1))), weight, "REPLACE")
        sim = shell.modifiers.new("Free hem", "CLOTH")
        sim.settings.vertex_group_mass = group.name
        sim.settings.mass = 0.13
        sim.settings.quality = 6
        sim.settings.air_damping = 3
        sim.settings.tension_stiffness = 35
        sim.settings.compression_stiffness = 28
        sim.settings.shear_stiffness = 9
        sim.settings.bending_stiffness = 0.65
        sim.settings.pin_stiffness = 14
        sim.settings.time_scale = 0.55
        sim.collision_settings.use_collision = False
        shells.append((shell, o, n, top, floor, long))
    for f in range(1, 18):
        scene.frame_set(f)
        deps = bpy.context.evaluated_depsgraph_get()
        for shell, o, *_ in shells:
            shell.evaluated_get(deps)
    for shell, o, n, top, floor, long in shells:
        ev = shell.evaluated_get(deps)
        shifts = []
        for v in ev.data.vertices:
            p = o.data.vertices[v.index]
            y = (v.index // n) / (top - 1)
            amount = min(1, max(0, (0.76 - y) * 3.6))
            # Preserve the rolled edge, avoid dipping through the stand.
            if floor:
                amount *= min(1, max(0, y * 4.2 - 0.8))
            diff = v.co - p.co
            if diff.length > 0.062:
                diff *= 0.062 / diff.length
            p.co += diff * amount
            shifts.append(diff.length * amount)
        o.data.vertices[-2].co = sum((v.co for v in o.data.vertices[:n]), Vector()) / n + Vector(
            (0, 0, 0.018 if floor else 0.082)
        )
        print("Relaxed", o.name, max(shifts), sum(shifts) / len(shifts))
        o.data.update()
    for shell, *_ in shells:
        mesh = shell.data
        bpy.data.objects.remove(shell, do_unlink=True)
        bpy.data.meshes.remove(mesh)
    scene.frame_set(1)


gravity()


def qa():
    total = 0
    info = {}
    trees = {}
    for o in asset:
        m = bmesh.new()
        m.from_mesh(o.data)
        bmesh.ops.triangulate(m, faces=list(m.faces))
        m.normal_update()
        m.faces.ensure_lookup_table()
        m.faces.index_update()
        assert all(e.is_manifold and e.is_contiguous for e in m.edges), o.name
        assert all(p.calc_area() > 1e-10 for p in m.faces), o.name
        assert m.calc_volume(signed=True) > 0, o.name
        tree = BVHTree.FromBMesh(m)
        cross = [
            (i, j)
            for i, j in tree.overlap(tree)
            if i < j and not set(m.faces[i].verts) & set(m.faces[j].verts)
        ]
        assert not cross, (o.name, cross[:4])
        trees[o] = BVHTree.FromBMesh(m, epsilon=0.00002)
        points = [world_to_camera_view(scene, cam, o.matrix_world @ v.co) for v in m.verts]
        px = [2560 * p.x - 2030 for p in points]
        py = [1900 * (1 - p.y) - 1120 for p in points]
        box = [round(v, 2) for v in (min(px), min(py), max(px), max(py))]
        obj = [[v.co.x, v.co.z, -v.co.y] for v in m.verts]
        limits = [[round(f(c), 6) for c in zip(*obj)] for f in (min, max)]
        info[o.name] = dict(bounds=limits, px=box, triangles=len(m.faces), crossings=len(cross))
        assert limits[0][1] >= 0.291 and limits[1][1] < 2.402, o.name
        assert limits[0][2] > -1.56 and limits[1][2] < -0.066, o.name
        assert limits[0][0] > -1.46 and limits[1][0] < 1.46, o.name
        if "footplate" in o.name:
            assert limits[0][1] == 0.291, o.name
        total += len(m.faces)
        m.free()
    connected = {o for o in asset if "footplate" in o.name}
    for i in range(len(trees)):
        extra = {
            o for o in asset if o not in connected and any(trees[o].overlap(trees[a]) for a in connected)
        }
        if not extra:
            break
        connected.update(extra)
    assert len(connected) == len(asset), [o.name for o in asset if o not in connected]
    for i, o in enumerate(asset):
        for p in asset[i + 1 :]:
            if p.name.split(" / ")[0] != o.name.split(" / ")[0]:
                assert not trees[o].overlap(trees[p]), (o.name, p.name)
    # Native photo extents of visible stock in the 410 × 410 detail.
    # These diagnose registration only. The left edge of the middle
    # skirt passes behind the train and has no unambiguous photo pick.
    for name, idx, pick in [
        ("Train / gown", 1, 111),
        ("Train / shoulder drape", 0, 56),
        ("Train / trailing drape", 2, 201),
        ("Train / trailing drape", 3, 369),
        ("Centre / pleated dress", 2, 249),
        ("Centre / pleated dress", 3, 317),
        ("Petite / pleated dress", 0, 267),
        ("Petite / pleated dress", 2, 354),
        ("Petite / pleated dress", 3, 314),
        ("Petite / cap", 1, 157),
    ]:
        predicted = info[name]["px"][idx]
        assert abs(predicted - pick) < 10, (name, pick, predicted)
        print(name, ("left", "top", "right", "bottom")[idx], round(predicted - pick, 2), "px")
    print("Triangles", total)
    (OUT / "qa.json").write_text(json.dumps(info, indent=2))


qa()
# Export only the props with the Three shop frame as the GLB basis.
for o in asset:
    o.select_set(True)
    o.matrix_world = Matrix.Identity(4)
bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(
    filepath=str(OUT / "lina.glb"),
    export_format="GLB",
    use_selection=True,
    export_yup=True,
    export_materials="EXPORT",
    export_normals=True,
)
for o in asset:
    o.matrix_world = frame
    o.select_set(False)
bpy.context.view_layer.update()
# Preview shell only. Shop frame and lighting do not enter the export.
dark = mat("Preview · lining", "594a40", 0.9)
black = mat("Preview · metal", "343131", 0.35, 0.36)


def box(name, xyz, scale, m):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object
    o.name = name
    o.matrix_world = frame @ Matrix.Translation(point(xyz))
    o.dimensions = (scale[0], scale[2], scale[1])
    o.data.materials.append(m)


box("plinth", (0, 0.261, -0.845), (2.936, 0.06, 1.575), dark)
box("back", (0, 1.35, -1.575), (2.93, 2.15, 0.03), dark)
box("canopy", (0, 2.47, -0.82), (2.95, 0.12, 1.64), dark)
for a in (-1, 1):
    box("side", (a * 1.485, 1.35, -0.82), (0.04, 2.15, 1.64), dark)
for x in (-1.445, -0.697, 1.445):
    box("upright", (x, 1.348, -0.014), (0.048, 2.107, 0.104), black)
for y in (0.292, 2.413):
    box("rail", (0, y, -0.008), (2.94, 0.035, 0.091), black)


def world(p):
    return frame @ Vector(point(p))


def aim(o, p):
    o.rotation_euler = (world(p) - o.location).to_track_quat("-Z", "Y").to_euler()


scene.world = bpy.data.worlds.new("Daylight")
scene.world.color = (0.23, 0.25, 0.30)
for loc, size, power in [((-2.1, 3.34, 1.47), 2.35, 212), ((2.4, 1.65, 2.84), 3.1, 58)]:
    bpy.ops.object.light_add(type="AREA", location=world(loc))
    l = bpy.context.object
    l.data.energy = power
    l.data.shape = "DISK"
    l.data.size = size
    aim(l, (0, 1.42, -0.51))
r = scene.render
r.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 12
scene.cycles.use_denoising = True
r.threads_mode = "FIXED"
r.threads = 5
r.image_settings.file_format = "PNG"
r.use_border = True
r.use_crop_to_border = True
r.border_min_x = 2030 / 2560
r.border_max_x = 2440 / 2560
r.border_min_y = 1 - 1530 / 1900
r.border_max_y = 1 - 1120 / 1900
r.resolution_percentage = 200
r.filepath = str(OUT / "registered.png")
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "lina.blend"), relative_remap=True)
if args.preview:
    bpy.ops.render.render(write_still=True)
    r.use_border = False
    r.resolution_percentage = 100
    r.resolution_x = 1200
    r.resolution_y = 875
    bpy.ops.object.camera_add(location=world((0.03, 1.31, 4.25)))
    c = bpy.context.object
    c.data.lens = 50
    aim(c, (0, 1.31, -0.49))
    scene.camera = c
    r.filepath = str(OUT / "front.png")
    bpy.ops.render.render(write_still=True)
