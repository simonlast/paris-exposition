"""Bake the Paris that surrounds the grounds from surveyed outlines.

Source: IGN BD TOPO, Licence Ouverte 2.0, https://data.geopf.fr/wfs/ows.
Buildings carry an outline, a height at the gutter and, for half of them, the
year they were built. Most of the 7th and 8th arrondissements predates 1925.
Later buildings keep their plot and are lowered to the common cornice, since
something of ordinary height stood there. Vertical photograph A-145_0002
(IGN, 24 May 1925) confirms the outlines to about a metre.

  pip install numpy scipy shapely pillow
  python3 tools/parisCity.py .test/bdtopo

The folder caches the download. Writes public/city/houses.bin (houses and
trees, little endian, deflated), public/city/ground.webp and kerbs.webp.
"""
import json, math, subprocess, sys, time, urllib.parse, zlib
from multiprocessing import Pool
from pathlib import Path
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter
from PIL import Image, ImageDraw, ImageFilter
from shapely import constrained_delaunay_triangles, make_valid, set_precision, transform, STRtree
from shapely.geometry import LineString, MultiLineString, MultiPolygon, Point, Polygon, box, shape
from shapely.geometry.polygon import orient
from shapely.ops import linemerge, unary_union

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


def local(p):
    c, s = math.cos(TURN), math.sin(TURN)
    e, n = p[:, 0] - EAST, p[:, 1] - NORTH
    return np.column_stack((c * e - s * n, -s * e - c * n))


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
    (-110, 725, 102, 861),  # Hôtel des Invalides
    (-38, 861, 28, 1000),  # Its two churches
    (-250, -385, -48, -150),  # Grand Palais
    (30, -345, 140, -195),  # Petit Palais
    (384, 128, 394, 146),  # Portico of the Palais Bourbon
    (412, 475, 520, 615),  # Sainte-Clotilde
    (-1480, 550, -1220, 815),  # Eiffel Tower
    (515, -480, 775, -390),  # The two palaces on the Concorde
]])
# Outline of the Grand Palais, as in src/backdrop/grandPalais.ts.
PALACE = Polygon([(-43.6, -157), (-43.6, -383), (-92, -389), (-135, -381), (-135, -321), (-199, -321), (-200, -340), (-245, -340),
                  (-245, -250), (-232, -195), (-186, -195), (-187, -218), (-135, -218), (-135, -157), (-92, -150)])
# Drawn by src/backdrop/landmarks.ts: name, x, z, radius.
LANDMARKS = [(747, -693, 62), (69, -1373, 60), (-1837, 296, 110), (2517, 1775, 55), (2743, 1001, 72)]


def slant(a, b, near, far):
    """A band along the river between x = a and b, measured from its axis."""
    return Polygon([(a, near - 0.1 * a), (b, near - 0.1 * b), (b, far - 0.1 * b), (a, far - 0.1 * a)])


# The forecourt of the Invalides from A-145_0002: a moat, and lawns fanning out
# from the gate. The plan is even about x = -1.8.
def pair(*corners):
    return [Polygon(corners), Polygon([(-3.6 - x, z) for x, z in corners])]


MOAT = pair((-112.8, 722), (-112.8, 626.5), (-52, 616.3), (-52, 607), (-7.6, 607), (-4.8, 613), (-15.3, 617),
            (-43.5, 617), (-43.5, 623), (-104.3, 633), (-104.3, 722))
FORECOURT = box(-104.3, 617, 100.7, 727)
LAWNS = (pair((-92, 647), (-31.3, 637.2), (-29, 642.4), (-92, 714))
         + pair((-20, 647), (-55.6, 718), (-86, 718)) + pair((-9.8, 650), (-9.8, 718), (-50.6, 718)))

# The exposition's own ground, and the river with the quays modelled there.
WEST, EAST_END = -1000, 472
SITE = unary_union([
    slant(WEST, EAST_END, -72, 78),
    slant(-700, -200, -118, -50),
    slant(-240, 374, -196, -50),
    box(-34, -232, 34, -150),
    slant(-840, 374, 50, 70),
    slant(-150, 150, 50, 100),
    box(-132, 60, 128, 588),
    *MOAT,
])

# Woods the present survey no longer holds, clear of the pavilions among them.
PLOTS = json.loads((ROOT / 'src/places.json').read_text())
GROVES = [g.difference(unary_union([box(p['x'] - p['w'] / 2, p['z'] - p['d'] / 2, p['x'] + p['w'] / 2, p['z'] + p['d'] / 2)
                                    .buffer(4.5) for p in PLOTS if p['ref'] not in ('H', 'GP') or p['z'] > -200]
                                   + [PALACE.buffer(4)]))
          for g in (box(-186, -217, -137, -166), box(-250, -194, -186, -168), box(-172, -152, -114, -143),
                    Polygon([(-262, -350), (-249, -350), (-243, -200), (-254, -200)]),
                    box(-199, -345, -137, -323), box(-250, -372, -200, -343), box(-134, -412, -52, -391),
                    box(-40, -372, -29, -304))]


def main():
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
    roads = unary_union(ways).difference(FORECOURT)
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
        if water.contains(c):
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
    keep = unary_union([box(-134, 78, 128, 592), box(-840, -215, 374, 100), box(-132, 590, 128, 742)])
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
    for x, z, h in trees:
        h = abs(h)
        a = 0.62 * h * np.array([sx, sz])
        r = 0.33 * h
        x, z = x + a[0], z + a[1]
        g.ellipse(at([(x - r, z - r), (x + r, z + r)])[0] + at([(x + r, z + r)])[0], fill=255)
    light = light.resize((w, d), Image.BOX).filter(ImageFilter.GaussianBlur(0.6))
    built = raster([o[0] for o in inside]).resize((w, d), Image.BOX)
    # Sky closed off by nearby fronts.
    near = np.asarray(built.filter(ImageFilter.GaussianBlur(7)), 'f4') / 255
    sun = 1 - np.asarray(light, 'f4') / 255
    red = 255 * (0.12 + 0.88 * sun) * (1 - 0.55 * np.clip(near * 1.4, 0, 1))
    turf = np.asarray(raster(green).resize((w, d), Image.BOX).filter(ImageFilter.GaussianBlur(1.2)))
    # Carriageways: four metres off a front, or as surveyed in open ground.
    fine = lambda polys: np.asarray(raster(polys)) > 127
    front = distance_transform_edt(~fine([o[0] for o in inside])).astype('f4') * CELL / k
    road = fine(list(parts(roads)))
    # Courts and yards away from any street carry none.
    street = fine(list(parts(roads.buffer(8)))) & ~fine([q for p in parts(filled) if p.area < 40000 for q in parts(p.buffer(-1))])
    lane = np.where(front < 10.5, (front > 4) & street & ((front < 9) | fine(list(parts(kerbs)))), road)
    # Drop slivers, then measure in metres from the kerb, positive on the road.
    lane = gaussian_filter(lane.astype('f4'), 3.6) > 0.5
    outside, within = distance_transform_edt(~lane), distance_transform_edt(lane)
    edge = gaussian_filter(((within - outside) * CELL / k).astype('f4'), 1.2)
    edge = edge.reshape(d, k, w, k).mean(axis=(1, 3))
    im = Image.fromarray(np.rint((edge + KERB) / (2 * KERB) * 255).clip(0, 255).astype('u1'))
    path = ROOT / 'public/city/kerbs.webp'
    im.save(path, quality=92, method=6)
    print(path.name, im.size, path.stat().st_size)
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
# Shadow of a one metre post under the walking sun of src/parisLight.ts.
SUN = (2.0756, 0.1032)
if __name__ == '__main__':
    main()
