"""Bake the Paris that surrounds the grounds from surveyed outlines.

Source: IGN BD TOPO, Licence Ouverte 2.0, https://data.geopf.fr/wfs/ows.
Buildings carry an outline, a height at the gutter and, for half of them, the
year they were built. Most of the 7th and 8th arrondissements predates 1925.
Later buildings keep their plot and are lowered to the common cornice, since
something of ordinary height stood there. Vertical photograph A-145_0002
(IGN, 24 May 1925) confirms the outlines to about a metre.

  pip install numpy scipy shapely pillow
  python3 tools/parisCity.py .test/bdtopo            # --kerbs: only the kerbs of the Concorde
                                                     # --ministry: only the lawns of the foreign ministry
                                                     # --streets: only the streets in FLANKS and the trees of the avenue

The folder caches the download. Writes public/city/houses.bin (houses and
trees, little endian, deflated), public/city/ground.webp, kerbs.webp and
outskirts.webp, and src/ground/concordeKerbs.json.
"""
import json, math, re, subprocess, sys, time, urllib.parse, zlib
from multiprocessing import Pool
from pathlib import Path
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter
from scipy.special import erfinv
from PIL import Image, ImageDraw, ImageFilter
from shapely import constrained_delaunay_triangles, contains, distance, make_valid, points, prepare, set_precision, transform, STRtree
from shapely.geometry import LineString, MultiLineString, MultiPolygon, Point, Polygon, box, shape
from shapely.geometry.polygon import orient
from shapely.ops import linemerge, unary_union

from treeShade import tree_shade

ROOT = Path(__file__).resolve().parent.parent
CACHE = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / '.test/bdtopo')
# The survey frame of research/bridge-survey/axes: x east, z south.
EAST, NORTH, TURN = 649639.580, 6862845.079, math.radians(4.62)
DETAIL, REACH = 1950, 3150
# Ground picture in site metres.
X0, X1, Z0, Z1, CELL = -1950, 1950, -1650, 1350, 1.25
# A coarser picture carries roofs, streets and gardens on past the first.
WIDE = 3270

rng = np.random.default_rng(1925)


def fetch(kind, props):
    CACHE.mkdir(parents=True, exist_ok=True)
    start, out = 0, []
    while True:
        f = CACHE / f'{kind}-{start}.json'
        if not f.exists():
            q = dict(SERVICE='WFS', VERSION='2.0.0', REQUEST='GetFeature', OUTPUTFORMAT='application/json',
                     SRSNAME='EPSG:2154', TYPENAMES='BDTOPO_V3:' + kind, COUNT=5000, STARTINDEX=start,
                     SORTBY='cleabs', PROPERTYNAME=props,
                     BBOX=f'{EAST-3300:.0f},{NORTH-3300:.0f},{EAST+3300:.0f},{NORTH+3300:.0f},EPSG:2154')
            subprocess.run(['curl', '-sf', '--compressed', '-m', '120', '-o', str(f),
                            'https://data.geopf.fr/wfs/ows?' + urllib.parse.urlencode(q)], check=True)
            time.sleep(0.3)
        found = json.loads(f.read_text())['features']
        out += found
        start += len(found)
        if len(found) < 5000:
            return out


def survey(p):
    c, s = math.cos(TURN), math.sin(TURN)
    e, n = p[:, 0] - EAST, p[:, 1] - NORTH
    return np.column_stack((c * e - s * n, -s * e - c * n))


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# The fair on the left bank was placed on plan-1925.jpg, which is about 2 per
# cent too large. tools/airFrame.py measures that. Houses and streets there take
# the frame of the fair. src/places/city/frame.ts does the same for the monuments.
FAIR = json.loads((ROOT / 'src/places/city/frame.json').read_text())


def settle(p):
    x, z = p[:, 0], p[:, 1]
    q = np.column_stack((x, z, np.ones(len(p)))) @ np.array(FAIR).T
    w = smooth(0, 50, z + 0.1 * x) * (1 - smooth(1000, 1200, np.hypot(x, z)))
    return p + (q[:, :2] / q[:, 2:] - p) * w[:, None]


def local(p):
    return settle(survey(p))


def parts(g):
    if g.is_empty:
        return
    if g.geom_type == 'Polygon':
        yield g
    for p in getattr(g, 'geoms', []):
        yield from parts(p)


def shapes(features):
    for f in features:
        g = transform(shape(f['geometry']), local, include_z=False)
        for p in parts(g if g.is_valid else make_valid(g)):
            yield p, f['properties']


def pack(rows):
    """Columns of steps from row to row, low bytes first, which deflate well."""
    a = np.array(rows, 'i4')
    steps = np.diff(a, axis=0, prepend=0).T.astype('<i2').tobytes()
    return steps[::2] + steps[1::2]


def thin(points, gap):
    """Keep the first of any that stand closer than the gap."""
    taken, out = {}, []
    for x, z, h in points:
        i, j = int(x // gap), int(z // gap)
        near = (q for a in (-1, 0, 1) for b in (-1, 0, 1) for q in taken.get((i + a, j + b), ()))
        if all(math.hypot(x - q[0], z - q[1]) >= gap for q in near):
            taken.setdefault((i, j), []).append((x, z))
            out.append((x, z, h))
    return out


# How far in from the wall each slope runs, and how steeply it climbs.
KNEE, DEEP = 1.15, 8.2


def pitched(p, flags, high, tiled, step):
    """Slopes that rise from every open side and die against party walls.
    Returns corners with their height above the gutter, and triangles."""
    open_, pitch = [], 0.72 if tiled else 0.36 if high else 0.5
    for ring, f in zip([p.exterior, *p.interiors], flags):
        c = list(ring.coords)
        open_ += [LineString(c[i:i + 2]) for i, k in enumerate(f) if k < 2]
    walls = unary_union(open_)
    if walls.geom_type == 'MultiLineString':
        walls = linemerge(walls)
    rise = lambda d: (3 + pitch * (d - KNEE) if d >= KNEE else 3 * d / KNEE) if high else pitch * d
    corners, triangles = [], []

    def within(piece, d):
        if walls.is_empty:
            return []
        g = piece.difference(walls.buffer(d, cap_style='square', join_style='mitre', mitre_limit=3))
        return [q for q in parts(set_precision(g.simplify(0.25), 0.1)) if q.area > 0.8]

    def lay(g, levels):
        # Every corner sits on one of the outlines that made the band.
        for t in constrained_delaunay_triangles(g).geoms:
            tri = []
            for x, z in list(t.exterior.coords)[:3]:
                at = Point(x, z)
                y = next((y for ring, y in levels if ring.distance(at) < 0.06), levels[-1][1])
                tri.append((round(x, 1), round(z, 1), y))
            if t.area > 0.05:
                triangles.append(tri)

    def climb(piece, d):
        goal = KNEE if high and d == 0 else d + step
        inner = within(piece, goal) if d < DEEP else []
        if not inner and d < DEEP:
            # Close on the ridge as near as the plan allows.
            lo, hi = d, goal
            for _ in range(4):
                mid = (lo + hi) / 2
                q = within(piece, mid)
                if q:
                    lo, inner = mid, q
                else:
                    hi = mid
            goal = lo
            if inner and goal - d > 0.25:
                lay(piece.difference(unary_union(inner)), [(q.boundary, rise(goal)) for q in inner] + [(piece.boundary, rise(d))])
                for q in inner:
                    lay(q, [(q.boundary, rise(goal))])
                return
            inner = []
        if not inner:
            lay(piece, [(piece.boundary, rise(d))])
            return
        lay(piece.difference(unary_union(inner)), [(q.boundary, rise(goal)) for q in inner] + [(piece.boundary, rise(d))])
        for q in inner:
            climb(q, goal)

    climb(p, 0.0)
    index = {}
    faces = [[index.setdefault(c, len(index)) for c in t] for t in triangles]
    return list(index), faces


# Monuments and pavilions with their own models. x0, z0, x1, z1.
OWN = unary_union([box(*b) for b in [
    (-134, 60, 128, 592),  # Esplanade and its station
    (-110, 738, 108, 875),  # Hôtel des Invalides
    (-38, 875, 32, 1016),  # Its two churches
    (-250, -385, -48, -150),  # Grand Palais
    (30, -345, 140, -195),  # Petit Palais
    (391, 127, 401, 146),  # Portico of the Palais Bourbon
    (412, 475, 520, 615),  # Sainte-Clotilde
    (-1480, 550, -1220, 815),  # Eiffel Tower
    (515, -480, 775, -390),  # The two palaces on the Concorde
]])
# Outline of the Grand Palais, as in src/places/city/grandPalais.ts.
PALACE = Polygon([(-43.6, -157), (-43.6, -383), (-92, -389), (-135, -381), (-135, -321), (-199, -321), (-200, -340), (-245, -340),
                  (-245, -250), (-232, -195), (-186, -195), (-187, -218), (-135, -218), (-135, -157), (-92, -150)])
# Drawn by src/places/city/landmarks.ts: name, x, z, radius.
LANDMARKS = [(747, -693, 62), (69, -1373, 60), (-1837, 296, 110), (2517, 1775, 55), (2743, 1001, 72)]


def slant(a, b, near, far):
    """A band along the river between x = a and b, measured from its axis."""
    return Polygon([(a, near - 0.1 * a), (b, near - 0.1 * b), (b, far - 0.1 * b), (a, far - 0.1 * a)])


# The forecourt of the Invalides from A-145_0002: a moat, and lawns fanning out
# from the gate. The plan is even about x = -1.8.
def pair(*corners):
    return [Polygon(corners), Polygon([(-3.6 - x, z) for x, z in corners])]


MOAT = pair((-112.8, 742), (-112.8, 626.5), (-52, 616.3), (-52, 607), (-7.6, 607), (-4.8, 617.8), (-15.3, 617.8),
            (-43.5, 617), (-43.5, 623), (-104.3, 633), (-104.3, 742))
FORECOURT = box(-104.3, 617, 100.7, 744)
LAWNS = (pair((-92, 647), (-31.3, 637.2), (-29, 642.4), (-92, 714))
         + pair((-20, 647), (-55.6, 718), (-86, 718)) + pair((-9.8, 650), (-9.8, 718), (-50.6, 718)))
# The foreign ministry from D-117_0035: grass between the stairs, a bed behind the
# railing and the garden with one path, dark between its trees.
MINISTRY = [Polygon([(183.5, 114.5), (227.6, 115.4), (227.2, 127), (183, 126)]), Polygon([(184, 90.6), (213, 90.3), (211, 97.4), (186, 97.6)]),
            Polygon([(172, 152), (212.4, 152), (212.4, 214), (208, 240), (200, 276), (172, 276)]),
            Polygon([(215.6, 152), (243, 152), (243, 276), (203.6, 276), (211.4, 240), (215.6, 214)])]
LAWNS += MINISTRY

# The exposition's own ground, and the river with the quays modelled there.
WEST, EAST_END = -1000, 472
SITE = unary_union([
    slant(WEST, EAST_END, -72, 78),
    slant(-700, -200, -118, -50),
    slant(-240, 374, -196, -50),
    box(-34, -232, 34, -150),
    slant(-840, 374, 50, 70),
    slant(-150, 150, 50, 100),
    slant(-845, -240, 50, 108),  # The fair west of the Esplanade
    box(-132, 60, 128, 588),
    *MOAT,
])

# The Place de la Concorde of 1925. Kerbs traced in site metres from A-144_0005
# and D-117_0002, both fitted on ten points of the ground (statues, fountain,
# obelisk, bridge) as they lie in the survey. The two agree to about 2 m. The
# kerb of the gate itself comes from plan VI of the official report.
SQUARE = Polygon([
    # North side of the street past the gate, then the Champs-Élysées gardens
    (283, -217), (350, -191), (366, -184), (378, -177), (390, -181), (400, -190), (408, -203), (414.3, -217.5), (421.4, -241.4), (428.5, -263.5),
    (448.2, -291), (461.3, -319.4), (469.6, -348.8), (476, -377.1), (480.3, -402.5),
    # The two palaces, the terrace of the Tuileries and the quay
    (566, -410), (590, -398), (608, -392), (610, -386), (680, -352), (705, -350), (705, -336), (686, -335), (675, -325),
    (636, -213), (604, -140), (584, -84), (584, -72), (600, -59), (640, -42), (640, -22), (600, -36), (560, -52), (500, -74), (487, -76),
    (476, -81), (472, -86), (455, -95), (400, -118), (378, -124), (372, -113), (340, -110), (340, -122.4),
    # Pavement of the Porte de la Concorde
    (353, -123.5), (356.8, -126.8), (369, -148.5), (370.8, -155.7), (370.5, -161.3), (362.4, -172.4), (359.4, -174), (333.5, -171.5),
    (329.5, -175), (355.7, -177.6), (357.2, -179.6), (356.3, -181.8), (302.5, -202.5)])
ISLANDS = [Polygon(p).buffer(-2, join_style='mitre').buffer(2) for p in [
    # Six refuges with the statues of the towns
    [(450.7, -263.3), (456.5, -262.5), (482.9, -252.6), (483.8, -247.8), (480.7, -238), (462, -180.6), (454.2, -179.6), (424.2, -177.5), (421.5, -189), (425.5, -200.5)],
    [(462.8, -290.6), (463.8, -288.7), (493.2, -275.3), (497.2, -278.3), (503.5, -292.2), (524.2, -325.4), (523.4, -339.1), (511.5, -356), (506.6, -362.6), (496.6, -366.8), (489.6, -361.5)],
    [(508.8, -374.4), (522.1, -386), (530.2, -386.6), (565.9, -367.2), (563.7, -354.2), (552.2, -350.5), (541.8, -346), (534.6, -343.6), (530.6, -345.4)],
    [(600.3, -347.2), (605.6, -346.5), (652.9, -323.6), (645, -310), (611.5, -307.6), (595.9, -334), (596, -343)],
    [(615.6, -297.7), (647.1, -304), (654.8, -299.2), (652.4, -290), (634.1, -227.3), (627.5, -221.1), (594.4, -230.6), (593.4, -236.6)],
    [(578.2, -208.3), (583.5, -209.4), (619.6, -200.7), (622.8, -196.7), (621.6, -190.6), (592.8, -125), (587.4, -117), (582.1, -117.1), (559.4, -137.3), (555.3, -145.3), (556.5, -152.3)],
    [(513.8, -114.1), (513.9, -120), (519.1, -128.8), (538.6, -133.5), (547.9, -136.4), (561.2, -119.4), (571.5, -109.2), (565.1, -100.3), (558.8, -96.5), (551.5, -98.6)],
    [(424, -164.2), (439.4, -168), (461.9, -170), (466.7, -165.2), (470.4, -153.5), (479.2, -143.8), (479, -130.2), (472.1, -131.2), (429.4, -146), (423.8, -152.7)],
    # Fountain, obelisk, fountain
    [(511.3, -214.2), (515.4, -215.3), (537.7, -206.7), (539.7, -202.8), (537.5, -192.9), (529, -175.1), (521.7, -167.2), (511.6, -167.2), (503.6, -173), (501.7, -181.8)],
    [(530.4, -264.8), (534.5, -265.9), (557, -259.6), (561.1, -253.8), (547.1, -218.8), (543, -216.7), (522.6, -224.2), (519.7, -230.1)],
    [(558.9, -315.2), (567.2, -314.6), (575.4, -305), (575.3, -293.1), (567.6, -271.9), (563.4, -266.8), (540.8, -275.9), (539.8, -281.8), (546.3, -300.8)],
    # Tram stops on either side of the bridge
    [(422, -128), (426, -132), (430, -131.5), (471, -116), (472, -111.5), (468, -110.5), (424, -126)],
    [(420, -115.5), (421, -120), (426, -120.5), (468, -105), (469, -102.5), (463, -98)],
    [(507, -96), (511, -101), (515, -100.5), (553, -86), (554, -83), (551, -80)],
    [(502, -86), (503, -91), (507, -91.5), (550, -75.5), (551, -72), (548, -69), (544, -68.5)],
]] + [Point(393, -129).buffer(3.2)]
# Streets of today that crossed none of this in 1925.
CLEARED = unary_union([
    SQUARE, box(300, -205, 480, -84), Polygon([(470, -110), (640, -60), (640, -15), (470, -75)]),
    Polygon([(684, -334), (675, -325), (636, -213), (604, -140), (584, -84), (602, -84), (624, -140), (656, -213), (700, -334)]),
    # The roads by the water, and their ramps, came with the motor car. Between
    # the two bridges in the west this was the fair, up to its fence.
    slant(-845, -600, -112, -48), slant(-705, -285, -122, -48), slant(-845, -250, 48, 110), slant(100, 395, 48, 80),
    LineString([(300, 35), (345, 35), (520, 104)]).buffer(8),
    Polygon([(296, 34), (341, 34), (341, 55.2), (306, 58.7)])])  # The slip road up from the port
# The pavement above the river, up to the wall that src/places/quays/concorde.ts draws. Its
# two rows of trees stood behind the kerb, not on the port (A-144_0005).
RIVERSIDE = Polygon([(372, -111), (378, -124), (400, -118), (455, -95), (474, -84), (480, -40), (380, -60)])
QUAY_ROWS = [LineString([(383, -118.5), (401, -114.3), (456, -91)]), LineString([(418, -101.5), (452, -86)])]
# Promenades under trees, trodden gravel in every photograph of the quays.
# Their lawns are of today.
GRAVEL = unary_union([slant(-845, -240, 50, 118), slant(-705, -285, -130, -110), slant(130, 420, 50, 110),
                      slant(-1000, -690, -116, -40)])
# The crossing with the avenue Victor-Emmanuel III, open road in plan IX.
CROSSING = Polygon([(-311, -116), (-262, -121), (-258, -90), (-311, -90)]).difference(LineString([(-330, -108), (-314, -109.5)]).buffer(4.2))
PLACE = SQUARE.buffer(-1.5, join_style='mitre').buffer(1.5).difference(unary_union(ISLANDS))

# Rue de Constantine and rue Fabert along the esplanade. Kerbs traced in site
# metres from the vertical photograph A-145_0002, where they show as sharp lines
# (z by 5 to 50 m, good to 0.3 m). The side of the fence keeps the lines of
# plans I to III, as in src/ground/layout.ts. The rue de l'Université on the
# west lies in shade there, so its two kerbs are inferred from the fronts.
FLANKS = [box(119, 97, 160, 588).union(box(111, 284, 119.5, 301)), box(-160, 158.6, -124, 588)]
# The square before the Invalides, from the same photograph: the kerb along the
# end of the esplanade, the footway outside the moat and four refuges.
FLANKS.append(unary_union([box(-160, 588, 168, 636), box(-126.6, 574, 121.5, 588.1)])
              .difference(unary_union([*MOAT, box(-52, 607.2, 48.4, 640)])).buffer(0))
BEFORE_MOAT = Polygon([
    # West to east along the fair
    (-126.8, 570), (-126.8, 590.3), (-78.5, 590.3), (-70.2, 585), (-69.3, 574), (-58.6, 574), (-58.4, 579), (-56.4, 580.9), (-27.7, 580.7),
    (-24.4, 579), (-23.2, 575.6), (-8.4, 575.3), (-7.0, 576.8), (-5.2, 577.8), (-3.3, 578.5), (-1.2, 578.8), (0.8, 578.5), (2.7, 577.8), (4.5, 576.8), (5.9, 575.3), (21, 575.4), (22.2, 578.6), (24.2, 580.1),
    (53.2, 580), (55.4, 578), (55.6, 574), (60, 574), (60.6, 577.5), (64, 581.5), (70, 586), (75.5, 588.6), (121.55, 588.6), (121.55, 570),
    (133, 570), (133, 605), (131, 613), (131.4, 618.4), (134, 620.4), (150, 621.8), (170, 624.2),
    # Back along the moat
    (170, 643.2), (160, 639.3), (128.6, 629.5), (120, 626), (111.8, 620.7), (99.5, 615.2), (81.4, 610.5), (70.5, 606.8), (62, 603.9),
    (57.7, 602.8), (5.5, 602.7), (5.5, 612), (-8.6, 612), (-8.6, 602.7), (-57.7, 603), (-65, 605.4), (-77.7, 609.7), (-89.5, 613.8),
    (-108.6, 620), (-115.4, 623.8), (-118.6, 627.6), (-119.8, 632), (-119.8, 645), (-135.6, 645), (-135.6, 570)])
# The avenue between the palaces, north to the Champs-Élysées, and the mouths of
# the streets round it. Kerbs traced from A-144_0024 and A-144_0029, laid flat on
# the plan of the avenue; the two agree to 0.3 m. Trees hide the south kerb of
# the Champs-Élysées beyond the corners: it goes on along the two refuges, which
# lie on it and leave the width that the survey gives. The fair's own chart ends
# at z = -343 (src/ground/layout.ts).
AVENUE = unary_union([box(-100, -512, 110, -343), box(46, -343.1, 66, -330)])
FLANKS.append(AVENUE)
BEHIND_PALACES = Polygon([
    # East kerb, and round the corner lawn into the street behind the Petit Palais
    (10.5, -330), (10.5, -352), (10.1, -373), (13, -378), (20, -381.6), (27, -384), (30, -382.4), (33, -376.6), (36.5, -370.6),
    (46, -358.6), (55, -344.8), (52, -341), (40, -341), (40, -336.9), (62, -336.9), (66, -335.8), (66, -342.6), (62, -347),
    (56, -359), (47, -369), (40.5, -379), (34.2, -389), (35.2, -393), (41, -402.2), (43, -404.2), (50.6, -404.4), (53.6, -411.6), (56, -414.6), (62, -415.4),
    # Champs-Élysées, and the avenue de Marigny on its north side
    (112, -395.1), (112, -422.2), (100, -427), (0, -467.5), (0.6, -477), (3.6, -490), (8, -501), (14.6, -515), (4.6, -515),
    (-2, -501), (-6.4, -490), (-9.4, -480), (-12, -472.5), (-50, -486.8), (-103, -506.4), (-103, -482.2), (-36, -455),
    # The street behind the Grand Palais
    (-34, -447), (-36, -436), (-38, -426), (-38.5, -414), (-41, -407.5), (-47, -404), (-60, -405.4), (-75, -407.4), (-90, -408.8),
    (-103, -408), (-103, -401), (-75, -400.6), (-60, -399.4), (-45, -396.6), (-38, -394.4), (-25, -387.4), (-13, -381), (-10.2, -376), (-9.8, -368), (-9.8, -330)])
# Its trees. The survey's stand in the road and on the lawns, or leave gaps where
# the photographs show closed crowns. Those are filled 6 to 8 m apart, each by a
# trunk under a crown that both photographs show, so single trunks are inferred.
OPEN = unary_union([
    BEHIND_PALACES.buffer(0.9),
    Polygon([(33, -388), (43, -406), (55, -416), (68, -412), (57, -403), (54, -396), (45, -390), (38, -387)]),  # Pavement
    Polygon([(9, -340), (9, -375), (28, -385), (34, -370), (28.5, -360), (28.5, -352), (36, -352), (36, -340)]),  # Lawn and path
    Polygon([(-9, -343), (-9, -378), (-25, -389), (-46, -398), (-41, -378), (-31, -364), (-13.6, -364), (-13.6, -343)]),  # Lawn behind the Grand Palais
])
GROWN = [
    (-38.8, -455.6, 17), (-43, -449, 18), (-39.6, -443.5, 16), (-41, -436.5, 18), (-42.4, -429, 17), (-42.5, -421.5, 18), (-43.5, -414, 16),
    (-48, -459, 18), (-56.5, -462.5, 17), (-65, -466, 18), (-50.5, -453, 17), (-49, -442.5, 18), (-50, -433, 17), (-93, -478, 17), (-84, -474.5, 18),
    (-18.8, -359.6, 17), (-24.8, -354, 18), (-18.6, -350.6, 16),
    (38.6, -364, 15), (33, -362.4, 14), (38, -356.6, 15), (43.6, -354.6, 14), (33, -356, 13),
    (48.5, -374, 16), (54, -367.5, 15), (42.6, -385, 16), (64, -405, 16), (71, -407.5, 17), (79, -403.5, 17), (87.5, -400.5, 16), (96, -398, 17), (104, -394, 16),
    # Beyond the Champs-Élysées they close the view from the gate (A46338S).
    (-3.4, -497, 17), (-7.6, -503, 18), (-0.5, -508.5, 17), (13.6, -497, 17), (17.4, -505.5, 17),
]


def avenue_trees(survey):
    """Trees round the end of the avenue, for src/places/city/greenery.ts."""
    out = []
    for x, z, h in survey:
        p = Point(x, z)
        if not AVENUE.contains(p):
            continue
        # The row behind a kerb stands clear of the stone.
        kerb = BEHIND_PALACES.exterior.interpolate(BEHIND_PALACES.exterior.project(p))
        gap = p.distance(kerb)
        if BEHIND_PALACES.contains(p) and gap < 1.3 and z < -412:
            x, z = x + (kerb.x - x) * (gap + 1.2) / gap, z + (kerb.y - z) * (gap + 1.2) / gap
        elif not BEHIND_PALACES.contains(p) and gap < 1.2:
            x, z = kerb.x + (x - kerb.x) * 1.2 / gap, kerb.y + (z - kerb.y) * 1.2 / gap
        if not OPEN.contains(Point(x, z)):
            out.append((x, z, h))
    out += [t for t in GROWN if all(math.hypot(t[0] - x, t[1] - z) > 3.4 for x, z, _ in out)]
    return [(round(x, 1), round(z, 1), round(h, 1)) for x, z, h in out]


def eased(corners, rounds=3):
    """An open run of read points as an even curve."""
    for _ in range(rounds):
        cut = [((a[0] * u + b[0] * (4 - u)) / 4, (a[1] * u + b[1] * (4 - u)) / 4) for a, b in zip(corners, corners[1:]) for u in (3, 1)]
        corners = [corners[0], *cut[1:-1], corners[-1]]
    return corners


# Lawns, as src/ground/plazaPlan.ts lays them. They show green from the air.
def avenue_lawns():
    text = (ROOT / 'src/ground/plazaPlan.ts').read_text()
    return [Polygon(json.loads(re.sub(r',\s*\]', ']', text.split(f'const {name}: Spot[] = ')[1].split('\n]')[0] + ']')))
            for name in ('cornerLawn', 'sideLawn', 'westLawn')]


REFUGES = [Polygon(eased([(-21, -430.6), (27, -411.1), (28.5, -410.5), (30.2, -408), (28.4, -402), (22, -396), (14, -392.2), (4, -390.5), (-6, -392.5), (-15, -398), (-22, -406),
                    (-25.6, -416), (-25, -425), (-21, -430.6)])).buffer(-1.2).buffer(1.2),
           LineString([(-12.8, -442.6), (-8.2, -440.6)]).buffer(1.4), LineString([(26, -427.2), (30, -425.6)]).buffer(1.4),
           Point(-114.4, 608).buffer(2.2).union(Polygon([(-115.6, 606.2), (-105.6, 601.9), (-104.4, 604.2), (-113.2, 609.8)]))
           .buffer(-0.6).buffer(0.6), Point(114.4, 604.1).buffer(2.4),
           LineString([(-64.5, 588.2), (-61.9, 588.2)]).buffer(1.4), box(59, 585.7, 66.4, 588.6).buffer(-0.7).buffer(0.7)]
FLANK_ROADS = [
    Polygon([(121.55, 60), (134.7, 60), (134.7, 100), (134.5, 180), (134, 215), (133.8, 288), (133.5, 300), (133.4, 404),
             (133.2, 470), (132.8, 505), (133, 540), (133, 600), (121.55, 600)]),
    # The way in to the Porte Université-Constantine, from plan III
    Polygon([(130, 289.51), (111.9, 288.51), (111.9, 295.41), (130, 296.41)]),
    Polygon([(130, 288.7), (141, 288.6), (165, 287.8), (165, 298.9), (141, 299), (130, 299)]),
    Polygon([(130, 405.6), (137, 405.3), (165, 403), (165, 410), (137, 412.3), (130, 412.6)]),
    # Its first corner is that of the chart of the fair.
    Polygon([(-126.7, 158.5), (-140.06, 158.54), (-139.09, 158.8), (-138.23, 159.3), (-137.5, 159.98), (-136.97, 160.83), (-136.67, 161.78),
             (-136.5, 162.8), (-136.3, 170), (-135.9, 285), (-135.9, 340), (-135.8, 430), (-135.6, 470), (-135.6, 600), (-126.7, 600)]),
    # The rue de l'Université lies in shade. The garden wall on its north side stands on z 297.2, the
    # houses opposite on 305.9 to 308.3 (A-145_0002). Footways of about 1.7 m are inferred.
    Polygon([(-133, 298.9), (-141, 298.9), (-165, 298.9), (-165, 306.6), (-141, 304.4), (-133, 304)]),
    Polygon([(-133, 430.6), (-141, 430.9), (-165, 433.2), (-165, 440.2), (-141, 437.9), (-133, 437.6)]),
]


def flanked(roads):
    """The survey's streets with the two beside the esplanade as they lay in 1925."""
    # The way in to the gate turns on 4 m, as `sweep` draws it in layout.ts.
    way = unary_union(FLANK_ROADS[:2]).buffer(4, quad_segs=16).buffer(-4, quad_segs=16)
    streets = unary_union([way, *FLANK_ROADS[2:], BEFORE_MOAT, BEHIND_PALACES])
    # Pavements turn their corners on a radius of 2.4 m (A47114).
    streets = streets.buffer(2.4, quad_segs=16).buffer(-2.4, quad_segs=16)
    streets = streets.difference(unary_union(REFUGES))
    flanks = unary_union(FLANKS)
    return unary_union([roads.difference(flanks), streets.intersection(flanks)])


# Woods the present survey no longer holds, clear of the pavilions among them.
PLOTS = json.loads((ROOT / 'src/world/places.json').read_text())
GROVES = [g.difference(unary_union([box(p['x'] - p['w'] / 2, p['z'] - p['d'] / 2, p['x'] + p['w'] / 2, p['z'] + p['d'] / 2)
                                    .buffer(4.5) for p in PLOTS if p['ref'] not in ('H', 'GP') or p['z'] > -200]
                                   + [PALACE.buffer(4)]))
          for g in (box(-186, -217, -137, -166), box(-250, -194, -186, -168), box(-172, -152, -114, -143),
                    Polygon([(-262, -350), (-249, -350), (-243, -200), (-254, -200)]),
                    box(-199, -345, -137, -323), box(-250, -372, -200, -343), box(-134, -412, -52, -391),
                    box(-40, -372, -29, -304))]


def main():
    if '--ministry' in sys.argv:
        return ministry()
    houses = list(shapes(fetch('batiment', 'geometrie,hauteur,nombre_d_etages,date_d_apparition,nature,construction_legere,materiaux_de_la_toiture,usage_1')))
    green = [p for p, q in shapes(fetch('zone_de_vegetation', 'geometrie,nature')) if q['nature'] != 'Vigne']
    water = unary_union([p for p, q in shapes(fetch('surface_hydrographique', 'geometrie,nature,persistance')) if p.area > 3000])
    # Paths and works roads aside, today's carriageways keep the old lines.
    # Tunnels, slip roads and the low expressways came later.
    ways, lanes = [], []
    for f in fetch('troncon_de_route', 'geometrie,nature,importance,largeur_de_chaussee,position_par_rapport_au_sol'):
        q = f['properties']
        if q['position_par_rapport_au_sol'] != '0' or not q['nature'].startswith(('Route', 'Rond')) or q['importance'] > '5':
            continue
        line = transform(shape(f['geometry']), local, include_z=False)
        lanes.append((line, q['largeur_de_chaussee'] or 6))
        ways.append(line.buffer(max(3.5, 0.62 * (q['largeur_de_chaussee'] or 6))))
    roads = flanked(unary_union([unary_union(ways).difference(FORECOURT).difference(CLEARED), PLACE, CROSSING]))
    if '--streets' not in sys.argv:
        kerbstones(roads)
    streetstones(roads)
    if '--streets' in sys.argv:
        # Only the streets beside the fair, in the pictures that are there.
        path = ROOT / 'public/city/kerbs.webp'
        edge = np.asarray(Image.open(path).convert('L'), 'f4') / 255 * 2 * KERB - KERB
        save_kerbs(trace_flanks(edge.copy(), roads))
        return replant()
    if '--kerbs' in sys.argv:
        return
    kerbs = roads.buffer(4.5).difference(FORECOURT)
    # Lawns of the avenue and the court of the Petit Palais (A-144_0025).
    lawns = [box(x * 31 - 7, z - 11, x * 31 + 7, z + 11) for x in (-1, 1) for z in (-328,)]
    lawns += [box(39.5, a, 43.2, b) for a, b in ((-313, -283), (-253, -223))]
    court = Point(66, -268).buffer(22).intersection(box(68, -300, 100, -240))
    paths = unary_union([LineString([(60, -268), (100, -268)]).buffer(2), Point(80, -268).buffer(3.4)])
    lawns += list(parts(court.difference(paths))) + LAWNS
    out = []
    for p, q in houses:
        c = p.centroid
        r = math.hypot(c.x, c.y)
        h = q['hauteur'] or 0
        if r > REACH or q['construction_legere'] or p.area < 24 or (h and h < 3):
            continue
        if OWN.contains(c) or any(math.hypot(c.x - x, c.y - z) < R for x, z, R in LANDMARKS):
            continue
        # A house of today where the hall of the amusement park stood.
        if -312 < c.x < -292 and 105 < c.y < 117:
            continue
        # The square has only its statues and fountains, modelled in landmarks.ts.
        if water.contains(c) or SQUARE.contains(c):
            continue
        year = int(q['date_d_apparition'][:4]) if q['date_d_apparition'] else 0
        # Towers and slabs built since give way to the common gutter line.
        if not h:
            h = 7
        if year > 1932 or h > 27:
            h = min(h, 17 + 3.5 * rng.random())
        out.append([p, float(h), year, (q['materiaux_de_la_toiture'] or '')[:1], q['nature'], r])
    near = [o for o in out if o[5] < DETAIL]
    print('houses in detail', len(near), 'beyond', len(out) - len(near))

    # Blocks close the gaps between neighbours. What a block encloses is a court.
    solid = unary_union([o[0].buffer(0.6, join_style=2) for o in near])
    filled = unary_union([Polygon(p.exterior) for p in parts(solid)])
    records, plans = [], []
    tidy = []
    for p, h, year, roof, nature, r in near:
        q = set_precision(p.simplify(0.7 if r < 700 else 1.1 if r < 1100 else 1.6), 0.1)
        for part in parts(q):
            if part.area > 20:
                tidy.append((orient(part, 1.0), h, year, roof, nature, r))
    tree = STRtree([t[0] for t in tidy])

    for i, (p, h, year, cover, nature, r) in enumerate(tidy):
        holes = [x for x in p.interiors if Polygon(x).area > 12]
        rings = [list(p.exterior.coords)[:-1]] + [list(x.coords)[:-1] for x in holes]
        flags = []
        for ring in rings:
            f = []
            for a, b in zip(ring, ring[1:] + ring[:1]):
                mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
                L = math.hypot(b[0] - a[0], b[1] - a[1])
                nx, nz = (b[1] - a[1]) / L, -(b[0] - a[0]) / L
                probe = Point(mx + 0.9 * nx, mz + 0.9 * nz)
                kind = 1
                for j in tree.query(probe):
                    if j != i and tidy[j][0].covers(probe):
                        # Party wall. Hidden unless this house is the taller.
                        kind = 3 if tidy[j][1] >= h - 1.2 else 2
                        # The stack belongs to one of the two houses.
                        if j > i or L < 6:
                            kind += 2
                        break
                else:
                    if not filled.contains(Point(mx + 2.5 * nx, mz + 2.5 * nz)):
                        kind = 0
                f.append(kind)
            flags.append(f)
        solid_p = Polygon(rings[0], rings[1:])
        plans.append((solid_p if solid_p.is_valid else p, flags, h >= 7.5, cover == '1', 2.1 if r < 600 else 3.4))
        records.append((rings, flags, h, 1, year, cover, nature, r))
    with Pool() as pool:
        roofs = pool.starmap(pitched, plans, 64)
    print('roof triangles', sum(len(t) for _, t in roofs), 'corners', sum(len(c) for c, _ in roofs))

    # Simple masses to the horizon: every group of touching houses in one.
    far = []
    for p, h, *_ in out:
        if _[-1] >= DETAIL:
            far.append((p, h))
    groups = unary_union([p.buffer(1.5, join_style=2) for p, _ in far])
    ft = STRtree([p for p, _ in far])
    blocks = []
    for g in parts(groups):
        g = g.simplify(3.5)
        if g.area < 250:
            continue
        idx = ft.query(g, predicate='intersects')
        w = np.array([far[j][0].area for j in idx])
        h = float((w * np.array([far[j][1] for j in idx])).sum() / w.sum())
        for q in parts(g):
            q = orient(set_precision(q, 0.1), 1.0)
            for s in parts(q):
                rings = [list(s.exterior.coords)[:-1]] + [list(x.coords)[:-1] for x in s.interiors if Polygon(x).area > 120]
                blocks.append((rings, [[0] * len(x) for x in rings], max(8, h), 0, 0, '', '', DETAIL))
    print('far blocks', len(blocks), sum(len(x) for b in blocks for x in b[0]))

    # Trees stand inside the surveyed canopy at a mature pitch.
    keep = unary_union([box(-134, 78, 128, 592), box(-840, -215, 374, 100), box(-132, 590, 128, 756),
                        SQUARE.buffer(1), RIVERSIDE])
    spots = []
    for g in green:
        if g.centroid.x**2 + g.centroid.y**2 > 2150**2:
            continue
        x0, z0, x1, z1 = g.bounds
        step = 7.6
        n = 0
        slim = g.buffer(-1.0)
        slim = g if slim.is_empty else slim
        for z in np.arange(z0 + step / 2, z1 + step / 2, step):
            for x in np.arange(x0 + step / 2, x1 + step / 2, step):
                a, b = x + rng.uniform(-1.9, 1.9), z + rng.uniform(-1.9, 1.9)
                q = Point(a, b)
                if slim.contains(q) and not keep.contains(q):
                    spots.append((a, b, 11 + 6 * rng.random()))
                    n += 1
        if not n:
            c = g.representative_point()
            if not keep.contains(c):
                spots.append((c.x, c.y, 9 + 4 * rng.random()))
    # Woods round the Grand Palais, closed over in A-144_0025.
    for g in GROVES:
        x0, z0, x1, z1 = g.bounds
        for z in np.arange(z0 + 3, z1, 6.4):
            for x in np.arange(x0 + 3, x1, 6.4):
                a, b = x + rng.uniform(-1.7, 1.7), z + rng.uniform(-1.7, 1.7)
                if g.contains(Point(a, b)):
                    spots.append((a, b, 13 + 5 * rng.random()))
    for row in QUAY_ROWS:
        for t in np.arange(1, row.length, 7.4):
            q = row.interpolate(t)
            spots.append((q.x + rng.uniform(-0.4, 0.4), q.y + rng.uniform(-0.4, 0.4), 12 + 3 * rng.random()))
    # Rows along every street wide enough to carry them, as A-144_0047 shows,
    # and a tree or two in the larger courts.
    grown = STRtree([Point(x, z) for x, z, _ in spots])
    fronts = STRtree([o[0] for o in out])
    clear = lambda q, d: not len(fronts.query(q, predicate='dwithin', distance=d))
    rows, courts = [], []
    for line in lanes:
        half = max(3.5, 0.62 * line[1]) + 2.0
        g = line[0]
        for side in (-half, half):
            row, places = [], np.arange(4 + 3 * rng.random(), g.length - 4, 8.2)
            for t in places:
                a, b = g.interpolate(t), g.interpolate(t + 0.5)
                L = max(a.distance(b), 1e-3)
                q = Point(a.x - side * (b.y - a.y) / L + rng.uniform(-0.4, 0.4), a.y + side * (b.x - a.x) / L + rng.uniform(-0.4, 0.4))
                if math.hypot(q.x, q.y) > 2100 or keep.contains(q) or not clear(q, 5.2):
                    continue
                if len(grown.query(q, predicate='dwithin', distance=6)):
                    continue
                row.append((q.x, q.y, 9 + 4 * rng.random()))
            # Stray gaps between houses are no avenue.
            if len(row) > 0.6 * len(places):
                rows += row
    for c in parts(filled.difference(solid)):
        if c.area < 170 or keep.contains(c.centroid):
            continue
        for _ in range(min(5, int(c.area / 170))):
            q = Point(rng.uniform(c.bounds[0], c.bounds[2]), rng.uniform(c.bounds[1], c.bounds[3]))
            if rng.random() < 0.6 and c.contains(q) and clear(q, 3) and not len(grown.query(q, predicate='dwithin', distance=6)):
                courts.append((q.x, q.y, 7 + 5 * rng.random()))
    # A height below nought marks a tree that only the air can see.
    spots += thin(rows, 5.5) + [(x, z, -h) for x, z, h in thin(courts, 5.5)]
    solid_tree = STRtree([o[0] for o in out] + list(parts(roads)))
    bare = []
    for x, z, h in spots:
        if len(solid_tree.query(Point(x, z), predicate='intersects')) or water.contains(Point(x, z)):
            continue
        bare.append((x, z, h))
    print('trees', len(bare))

    # The ground beyond the exposition, with quay walls where it meets water.
    edge = unary_union([water.intersection(box(-WIDE, -WIDE, WEST, WIDE)),
                        water.intersection(box(372, -WIDE, WIDE, WIDE))])
    land = box(-WIDE, -WIDE, WIDE, WIDE).difference(edge.simplify(0.8)).difference(SITE)
    ground, seen = [], edge.buffer(0.5)
    for g in parts(land):
        if g.area < 60:
            continue
        g = orient(g, 1.0)
        rings = [list(g.exterior.coords)[:-1]] + [list(q.coords)[:-1] for q in g.interiors if Polygon(q).area > 20]
        flags = [[int(seen.contains(Point((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))) for a, b in zip(r, r[1:] + r[:1])] for r in rings]
        ground.append((rings, flags, 0, 0, 0, '', '', 0))
    river = [([list(g.exterior.coords)[:-1]] + [list(q.coords)[:-1] for q in g.interiors], None, 0, 0, 0, '', '', 0)
             for g in map(lambda g: orient(g, 1.0), parts(edge.simplify(0.8)))]
    river = [(r, [[0] * len(x) for x in r], *rest) for r, _, *rest in river]

    # Header, then houses: rings, corners in decimetres, a flag for each side.
    data = bytearray()
    every = records + blocks + ground + river
    data += np.array([len(records), len(blocks), len(ground), len(river), len(bare)], '<u4').tobytes()
    small = lambda v: np.int16(round(v * 10))
    corners, sides, meta = [], [], []
    for rings, flags, h, d, year, roof, nature, r in every:
        meta.append([len(rings), round(h * 4), round(d * 10),
                     (1 if roof == '1' else 0) + (2 if nature in ('Eglise', 'Chapelle') else 0) + (4 if year > 1932 else 0)])
        for ring, f in zip(rings, flags):
            sides.append(len(ring))
            sides += f
            corners += [[small(x), small(z)] for x, z in ring]
    meta, sides, corners = np.array(meta, 'u1'), np.array(sides, 'u2'), np.array(corners, 'i2')
    data += np.array([len(sides), len(corners)], '<u4').tobytes()
    data += np.array([[small(x), small(z), small(h)] for x, z, h in bare], '<i2').tobytes()
    data += corners.astype('<i2').tobytes()
    data += sides.astype('<u2').tobytes()
    data += meta.tobytes()
    data += bytes(-len(data) % 2)
    data += np.array([[len(c), len(t)] for c, t in roofs], '<u2').tobytes()
    data += pack([[small(x), small(z), small(y)] for c, _ in roofs for x, z, y in c])
    data += pack([t for _, f in roofs for t in f])
    path = ROOT / 'public/city/houses.bin'
    path.write_bytes(zlib.compress(bytes(data), 9))
    print(path.name, len(data), '->', path.stat().st_size, 'corners', len(corners))

    paint(out, filled, green, water, bare, roads, kerbs, lawns)
    outskirts(out, green, roads)
    replant(fresh=True)


def straighten(kerb):
    """In 1925 the kerb ran straight in front of the Porte de la Concorde, a pace
    before the statue (A47212S). Today it bulges out there. The same line is
    `concordeGLSL` in src/ground/layout.ts."""
    p = np.array(kerb['line'], float).reshape(-1, 3)[:, :2]
    x, z = p[:, 0] - 338, p[:, 1] + 147.1
    out, along = 0.995 * x - 0.0995 * z, 0.995 * z + 0.0995 * x
    bulge = np.flatnonzero((out > 20.5) & (out < 40) & (along > -17) & (along < 24.7))
    if kerb['closed'] or not len(bulge):
        return kerb
    a, b = bulge[0], bulge[-1] + 1
    turn = np.radians(np.arange(0, 91, 15))
    new = [(20.5 + 2 * np.sin(t), along[a] + 2 - 2 * np.cos(t)) for t in turn] + [(22.5, 24.5)]
    new = [(338 + 0.995 * u + 0.0995 * v, -147.1 - 0.0995 * u + 0.995 * v) for u, v in new]
    line = LineString([*p[:a], *new, *p[b:]])
    n = round(line.length)
    stones = [line.interpolate(k / n, normalized=True) for k in range(n + 1)]
    return {'closed': False, 'line': [v for k, q in enumerate(stones) for v in (round(q.x, 2), round(q.y, 2), k)]}


def stones_of(run, fine=1):
    """A point for every stone. With `fine`, that many to a stone where the kerb
    bends, and only the two ends where it runs straight."""
    n = round(run.length) * fine
    p = np.array([run.interpolate(k / n, normalized=True).coords[0] for k in range(n + 1)])
    keep = range(n + 1)
    if fine > 1:
        def thin(a, b):
            t = np.linspace(0, 1, b - a + 1)[:, None]
            off = np.linalg.norm(p[a:b + 1] - p[a] - t * (p[b] - p[a]), axis=1)
            worst = int(off.argmax())
            return [a] if off[worst] < 0.008 else thin(a, a + worst) + thin(a + worst, b)
        keep = [*thin(0, n), n]
    return {'closed': bool(run.is_ring), 'line': [v for k in keep for v in (round(p[k, 0], 3), round(p[k, 1], 3), k / fine if k % fine else k // fine)]}


def streetstones(roads):
    """Kerbs of the streets beside the fair, with the road on the right. Along
    the fence and the palaces src/ground/kerbs.json has them already."""
    drawn = unary_union([box(110, 232, 128, 544), box(-131, 100, -120, 544), box(-20, -352, 20, -330),
                         box(40, -343.1, 47.441, -339), box(40, -339, 47.274, -330)])
    out = []
    for g in parts(roads.intersection(unary_union([box(-260, 60, 260, 640), box(-101, -513, 111, -330)]))):
        g = orient(g, -1.0)
        for ring in [g.exterior, *g.interiors]:
            for flank in FLANKS:
                cut = LineString(ring.coords).intersection(flank.buffer(-0.05).difference(drawn))
                cut = linemerge(cut) if cut.geom_type == 'MultiLineString' else cut
                for run in getattr(cut, 'geoms', [cut]):
                    if run.geom_type == 'LineString' and run.length > 6:
                        out.append(stones_of(run, 4))
    path = ROOT / 'src/ground/streetKerbs.json'
    path.write_text(json.dumps(out, separators=(',', ':')) + '\n')
    print(path.name, len(out), sum(len(k['line']) // 3 for k in out))


def trace_flanks(edge, roads):
    """Measure from the traced lines beside the esplanade. `edge` is changed."""
    for flank in FLANKS:
        x0, z0, x1, z1 = flank.bounds
        i, j = [np.arange(round((a - o) / CELL), round((b - o) / CELL)) for a, b, o in ((x0, x1, X0), (z0, z1, Z0))]
        spots = points(*[g.ravel() for g in np.meshgrid(X0 + (i + 0.5) * CELL, Z0 + (j + 0.5) * CELL)])
        held = contains(flank.buffer(CELL), spots).reshape(len(j), len(i))
        near = roads.intersection(flank.buffer(12))
        prepare(near)
        # Where the cut ends the road goes on, so measure from kerbs alone.
        lines = near.boundary.intersection(flank.buffer(11))
        traced = (np.where(contains(near, spots), 1, -1) * distance(lines, spots)).reshape(len(j), len(i))
        edge[np.ix_(j, i)] = np.where(held, traced, edge[np.ix_(j, i)])
    return edge


def replant(fresh=False):
    """Write the trees at the end of the avenue, and give the ground there the
    shade of those. The picture has the shade of the survey's trees when `fresh`,
    or else of the trees written last."""
    data = zlib.decompress((ROOT / 'public/city/houses.bin').read_bytes())
    count = int(np.frombuffer(data, '<u4', 5)[4])
    old = [tuple(t) for t in np.frombuffer(data, '<i2', count * 3, 28).reshape(-1, 3) / 10]
    path = ROOT / 'src/places/city/avenueTrees.json'
    new = avenue_trees(old)
    last = [] if fresh else json.loads(path.read_text())
    path.write_text('[\n' + ',\n'.join('  ' + json.dumps(t) for t in new) + '\n]\n')
    print(path.name, len(new))
    x0, z0, x1, z1 = AVENUE.buffer(16).bounds
    i0, i1, j0, j1 = [round(v / CELL) for v in (x0 - X0, x1 - X0, z0 - Z0, z1 - Z0)]
    reach = AVENUE.buffer(40)
    around = [t for t in old if reach.contains(Point(t[0], t[1]))]
    stay = [t for t in around if not AVENUE.contains(Point(t[0], t[1]))]
    shade = lambda trees: tree_shade((i1 - i0, j1 - j0), (X0 + i0 * CELL, Z0 + j0 * CELL), CELL, trees, SUN)
    path = ROOT / 'public/city/ground.webp'
    picture = np.asarray(Image.open(path).convert('RGB'), 'f4').copy()
    cut = picture[j0:j1, i0:i1]
    # What a house or the palace shades stays as it was.
    before = 1 - shade(around if fresh else stay + last)
    built = np.where(before > 0.45, ((cut[..., 0] / 255 - 0.12) / 0.88 / np.maximum(before, 0.45)).clip(0, 1), 1)
    red = 255 * (0.12 + 0.88 * built * (1 - shade(stay + new)))
    # Fade into the picture that is there.
    spots = points(*[g.ravel() for g in np.meshgrid(X0 + (np.arange(i0, i1) + 0.5) * CELL, Z0 + (np.arange(j0, j1) + 0.5) * CELL)])
    held = (1 - distance(AVENUE, spots) / 12).clip(0, 1).reshape(red.shape)
    cut[..., 0] += (red - cut[..., 0]) * held
    cut[..., 2] = cut[..., 0]
    # Roads and pavements carry no turf.
    bare = contains(OPEN.intersection(AVENUE), spots).reshape(red.shape)
    cut[..., 1][bare] = 0
    cut[..., 1][contains(unary_union(avenue_lawns()), spots).reshape(red.shape)] = 255
    im = Image.fromarray(picture.clip(0, 255).astype('u1'))
    im.save(path, quality=82, method=6)
    print(path.name, im.size, path.stat().st_size)


def ministry():
    """Lay the lawns of the foreign ministry in the picture that is there."""
    path = ROOT / 'public/city/ground.webp'
    picture = np.asarray(Image.open(path).convert('RGB')).copy()
    i0, i1, j0, j1 = [round(v / CELL) for v in (138 - X0, 246 - X0, 90 - Z0, 278 - Z0)]
    x, z = np.meshgrid(X0 + (np.arange(i0, i1) + 0.5) * CELL, Z0 + (np.arange(j0, j1) + 0.5) * CELL)
    green = contains(unary_union(MINISTRY), points(x.ravel(), z.ravel())).reshape(x.shape)
    picture[j0:j1, i0:i1, 1] = np.where(green, 255, 0)
    Image.fromarray(picture).save(path, quality=92, method=6)


def save_kerbs(edge):
    im = Image.fromarray(np.rint((edge + KERB) / (2 * KERB) * 255).clip(0, 255).astype('u1'))
    path = ROOT / 'public/city/kerbs.webp'
    im.save(path, quality=92, method=6)
    print(path.name, im.size, path.stat().st_size)


def kerbstones(roads):
    """Stones of the kerbs round the Place de la Concorde: x, z and the number
    of metre stones from the start, with the road on the right."""
    x0, z0, x1, z1 = SQUARE.bounds
    out = []
    for g in parts(roads.intersection(box(x0 - 40, z0 - 40, x1 + 40, z1 + 40))):
        g = orient(g, -1.0)
        for ring in [g.exterior, *g.interiors]:
            line = LineString(ring.coords)
            cut = line if SQUARE.buffer(1).covers(line) else line.intersection(SQUARE.buffer(0.5).intersection(box(300, z0, x1, z1)))
            cut = linemerge(cut) if cut.geom_type == 'MultiLineString' else cut
            for run in getattr(cut, 'geoms', [cut]):
                if run.geom_type != 'LineString' or run.length < 10:
                    continue
                out.append(stones_of(run))
    out = [straighten(k) for k in out]
    path = ROOT / 'src/ground/concordeKerbs.json'
    path.write_text(json.dumps(out, separators=(',', ':')) + '\n')
    print(path.name, len(out), sum(len(k['line']) // 3 for k in out))


def paint(out, filled, green, water, trees, roads, kerbs, lawns):
    """Red: light left by houses and trees. Green: turf and gardens.
    Kerbs go in a picture of their own, as metres from the kerb line."""
    w, d = int((X1 - X0) / CELL), int((Z1 - Z0) / CELL)
    k = 2
    at = lambda p: [((x - X0) / CELL * k, (z - Z0) / CELL * k) for x, z in p]

    def raster(polys, holes=True):
        im = Image.new('L', (w * k, d * k), 0)
        g = ImageDraw.Draw(im)
        for p in polys:
            g.polygon(at(p.exterior.coords), fill=255)
            for x in p.interiors:
                g.polygon(at(x.coords), fill=0)
        return im

    inside = [o for o in out if o[5] < 2700]
    light = Image.new('L', (w * k, d * k), 0)
    g = ImageDraw.Draw(light)
    # Sweep each outline along its shadow.
    sx, sz = SUN
    for p, h, *_ in inside:
        ring = list(p.exterior.coords)
        e = (h + 3) * np.array([sx, sz])
        g.polygon(at([(x + e[0], z + e[1]) for x, z in ring]), fill=255)
        for a, b in zip(ring, ring[1:]):
            g.polygon(at([a, b, (b[0] + e[0], b[1] + e[1]), (a[0] + e[0], a[1] + e[1])]), fill=255)
    light = light.resize((w, d), Image.BOX).filter(ImageFilter.GaussianBlur(0.6))
    built = raster([o[0] for o in inside]).resize((w, d), Image.BOX)
    # Sky closed off by nearby fronts.
    near = np.asarray(built.filter(ImageFilter.GaussianBlur(7)), 'f4') / 255
    sun = 1 - np.asarray(light, 'f4') / 255
    sun *= 1 - tree_shade((w, d), (X0, Z0), CELL, trees, SUN)
    red = 255 * (0.12 + 0.88 * sun) * (1 - 0.55 * np.clip(near * 1.4, 0, 1))
    turf = np.asarray(raster([q for p in green for q in parts(p.difference(GRAVEL))]).resize((w, d), Image.BOX).filter(ImageFilter.GaussianBlur(1.2)))
    # Carriageways: four metres off a front, or as surveyed in open ground.
    fine = lambda polys: np.asarray(raster(polys)) > 127
    front = distance_transform_edt(~fine([o[0] for o in inside])).astype('f4') * CELL / k
    road = fine(list(parts(roads)))
    # Courts and yards away from any street carry none.
    street = fine(list(parts(roads.buffer(8)))) & ~fine([q for p in parts(filled) if p.area < 40000 for q in parts(p.buffer(-1))])
    lane = np.where(front < 10.5, (front > 4) & street & ((front < 9) | fine(list(parts(kerbs)))), road)
    # Drop slivers, then measure in metres from the kerb, positive on the road.
    soft = gaussian_filter(lane.astype('f4'), 3.6)
    lane = soft > 0.5
    outside, within = distance_transform_edt(~lane), distance_transform_edt(lane)
    edge = gaussian_filter(((within - outside) * CELL / k).astype('f4'), 1.2)
    # Counting cells makes a kerb wander by half a cell. Next to it the slope of
    # the blurred lane tells the distance more finely.
    fine_edge = 3.6 * CELL / k * math.sqrt(2) * erfinv((2 * soft - 1).clip(-0.98, 0.98))
    t = ((np.abs(edge) - 1) / 1.5).clip(0, 1)
    edge = fine_edge * (1 - t) + edge * t
    edge = edge.reshape(d, k, w, k).mean(axis=(1, 3))
    # The square was traced, so measure from its lines.
    x0, z0, x1, z1 = SQUARE.bounds
    i, j = [np.arange(int((a - o) / CELL), int((b - o) / CELL)) for a, b, o in ((x0, x1, X0), (z0, z1, Z0))]
    spots = points(*[g.ravel() for g in np.meshgrid(X0 + (i + 0.5) * CELL, Z0 + (j + 0.5) * CELL)])
    near = SQUARE.buffer(6)
    prepare(near)
    kerb = roads.intersection(box(x0 - 20, z0 - 20, x1 + 20, z1 + 20))
    traced = np.where(contains(kerb, spots), 1, -1) * distance(kerb.boundary, spots)
    keep = contains(near, spots) & (front[np.ix_(j * k, i * k)].ravel() > 10.5)
    patch = edge[np.ix_(j, i)]
    edge[np.ix_(j, i)] = np.where(keep, traced, patch.ravel()).reshape(patch.shape)
    save_kerbs(trace_flanks(edge, roads))
    mask = lambda g: np.asarray(raster(list(parts(g))).resize((w, d), Image.BOX), 'f4') / 255
    turf = np.maximum(turf * (1 - mask(kerbs)), 255 * mask(unary_union(lawns)))
    im = Image.fromarray(np.dstack((red, turf, red)).clip(0, 255).astype('u1'))
    path = ROOT / 'public/city/ground.webp'
    im.save(path, quality=82, method=6)
    print(path.name, im.size, path.stat().st_size)


def outskirts(out, green, roads):
    """The whole reach at 3.3 m. Red: roofs in their own tones above half,
    lit ground below it. Green: turf and trees. Blue: carriageways."""
    n, k = 2000, 2
    at = lambda p: [((x + WIDE) / (2 * WIDE) * n * k, (z + WIDE) / (2 * WIDE) * n * k) for x, z in p]
    tone, turf, lane = (Image.new('L', (n * k, n * k), v) for v in (96, 0, 0))
    draw = [ImageDraw.Draw(im) for im in (tone, turf, lane)]
    for p in green:
        draw[1].polygon(at(p.exterior.coords), fill=255)
    for p in parts(roads):
        draw[2].polygon(at(p.exterior.coords), fill=255)
        for x in p.interiors:
            draw[2].polygon(at(x.coords), fill=0)
    # Shade on the ground first, then the roofs over it.
    sx, sz = SUN
    for p, h, *_ in out:
        ring = list(p.exterior.coords)
        e = (0.7 * h * sx, 0.7 * h * sz)
        for a, b in zip(ring, ring[1:]):
            draw[0].polygon(at([a, b, (b[0] + e[0], b[1] + e[1]), (a[0] + e[0], a[1] + e[1])]), fill=34)
    for p, h, *_ in sorted(out, key=lambda o: o[1]):
        own = 150 + 90 * rng.random()
        draw[0].polygon(at(p.exterior.coords), fill=int(own))
        # The slope away from the sun lies in shade.
        lee = p.intersection(transform(p, lambda q: q + [5.5, 0.8]))
        for q in parts(lee):
            draw[0].polygon(at(q.exterior.coords), fill=int(own * 0.86))
        for x in p.interiors:
            draw[0].polygon(at(x.coords), fill=30)
        for im in draw[1:]:
            im.polygon(at(p.exterior.coords), fill=0)
    im = Image.merge('RGB', [c.resize((n, n), Image.BOX) for c in (tone, turf, lane)])
    path = ROOT / 'public/city/outskirts.webp'
    im.save(path, quality=60, method=6)
    print(path.name, im.size, path.stat().st_size)


# Metres on either side of a kerb that the picture can tell apart.
KERB = 6
# Shadow of a one metre post under the walking sun of src/light/parisLight.ts.
SUN = (2.0756, 0.1032)
if __name__ == '__main__':
    main()
