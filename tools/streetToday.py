"""Lay a street front that still stands flat, from open street photographs.

  python3 tools/streetToday.py out x,z x,z [low high]   metres, left end first as seen from the street

Panoramax holds the City of Paris's own drives of June 2024 and 2025 (Licence Ouverte):
one photograph every few metres, 95 degrees wide, looking along the street.
Each is turned until the ledges of the front lie level and its jambs upright,
then every strip of wall comes from the nearest picture that shows it. 40 pixels
to the metre, with a tick for each metre along the head and up the left side.

The car passed more than once, and its place is not equally good each time, so
every drive gets a sheet of its own. Use the one whose strips meet.

Widths are good to 1 in 50, heights to about 0.4 m. The whole sheet can sit up
to 7 m off along the street, so set it by the survey's party walls. Balconies
and cornices stand before the plane and lean. A house may be younger than 1925
or have grown a storey since: compare the air photographs first
(tools/streetFronts.py, A-144_0046).

Pictures and poses are kept in /tmp/street-today. Needs numpy, scipy and opencv.
"""
import http.client, json, math, os, sys, time, urllib.request
from multiprocessing import Pool

import cv2
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import minimize

KEEP = '/tmp/street-today'
SCALE, EYE, REACH = 40, 2.25, 45
WIDE, HIGH = 4096, 2160
FOCUS = WIDE / 2 / math.tan(math.radians(47.5))
# The plan's origin in Lambert 93, its turn, and the true bearing of its north.
EAST, NORTH, TURN, BEARING = 649639.580, 6862845.079, math.radians(4.62), 4.1
E, N, C = 0.0818191910428158, 0.7256077650532670, 11754255.426096


def plan(lon, lat):
    p = math.radians(lat)
    up = math.log(math.tan(math.pi / 4 + p / 2) * ((1 - E * math.sin(p)) / (1 + E * math.sin(p))) ** (E / 2))
    r, g = C * math.exp(-N * up), N * math.radians(lon - 3)
    dx, dy = 700000 + r * math.sin(g) - EAST, 12655612.049876 - r * math.cos(g) - NORTH
    return dx * math.cos(TURN) - dy * math.sin(TURN), -(dx * math.sin(TURN) + dy * math.cos(TURN))


def fetch(url):
    ask = urllib.request.Request(url, headers={'User-Agent': 'research-client/1.0'})
    for turn in range(4):
        try:
            return urllib.request.urlopen(ask, timeout=90).read()
        except (OSError, http.client.IncompleteRead):
            if turn == 3:
                raise
            time.sleep(2 << turn)


def pictures(a, b):
    """The drive's photographs that look along the front from a to b."""
    # A degree here is about 73 km east and 111 km north.
    lon0, lat0 = 2.31326, 48.86379
    for _ in range(6):
        x, z = plan(lon0, lat0)
        mx, mz = (a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - z
        lon0, lat0 = lon0 + mx / 73200, lat0 - mz / 111200
    half = math.dist(a, b) / 2 + REACH
    box = (lon0 - half / 73200, lat0 - half / 111200, lon0 + half / 73200, lat0 + half / 111200)
    found = json.loads(fetch('https://api.panoramax.xyz/api/search?limit=1000&bbox=' + ','.join('%.6f' % v for v in box)))
    out = []
    for f in found['features']:
        q = f['properties']
        if (q.get('pers:interior_orientation') or {}).get('field_of_view') != 95 or q.get('license') != 'etalab-2.0':
            continue
        x, z = plan(*f['geometry']['coordinates'])
        out.append({'id': f['id'], 'x': x, 'z': z, 'yaw': q['view:azimuth'] - BEARING, 'url': f['assets']['hd']['href'], 'drive': q['datetime'][:13].replace('T', '-')})
    return out


def picture(o):
    path = f"{KEEP}/{o['id']}.jpg"
    if not os.path.exists(path):
        data = fetch(o['url'])
        with open(path, 'wb') as file:
            file.write(data)
    return cv2.imread(path)


def seen(o, pose, wall, along, heights):
    """Where points of the wall fall in a picture."""
    (ax, az), (tx, tz) = wall
    s, y = np.meshgrid(along, heights)
    ray = np.stack([ax + tx * s - o['x'], y - EYE, -(az + tz * s - o['z'])], -1)
    yaw, pitch, roll = (math.radians(v) for v in pose)
    ahead = np.array([math.sin(yaw) * math.cos(pitch), math.sin(pitch), math.cos(yaw) * math.cos(pitch)])
    right = np.array([math.cos(yaw), 0, -math.sin(yaw)])
    up = np.cross(ahead, right)
    c, d = math.cos(roll), math.sin(roll)
    q = ray @ np.stack([right * c + up * d, up * c - right * d, ahead]).T
    deep = np.where(q[..., 2] > 0.01, q[..., 2], np.nan)
    u, v = WIDE / 2 + FOCUS * q[..., 0] / deep, HIGH / 2 - FOCUS * q[..., 1] / deep
    inside = (u > 40) & (u < WIDE - 40) & (v > 40) & (v < HIGH - 40)
    return np.where(inside, u, -9).astype(np.float32), np.where(inside, v, -9).astype(np.float32), inside


def ahead_of(o, wall):
    """Metres along the wall from the picture, counted the way it looks."""
    (ax, az), (tx, tz) = wall
    way = math.copysign(1, tx * math.sin(math.radians(o['yaw'])) - tz * math.cos(math.radians(o['yaw'])))
    return (o['x'] - ax) * tx + (o['z'] - az) * tz, way


def turned(job):
    o, wall = job
    path = f"{KEEP}/{o['id']}.json"
    if os.path.exists(path):
        with open(path) as file:
            return json.load(file)
    grey = cv2.GaussianBlur(cv2.cvtColor(picture(o), cv2.COLOR_BGR2GRAY), (0, 0), 2)
    at, way = ahead_of(o, wall)
    along, heights = at + way * np.linspace(11, 34, 460), np.linspace(20, 0.2, 396)

    def cost(pose):
        u, v, ok = seen(o, pose, wall, along, heights)
        flat = cv2.remap(grey, u, v, cv2.INTER_LINEAR).astype(np.float32)
        total = 0
        for axis in (0, 1):
            both = ok[1:] & ok[:-1] if axis == 0 else ok[:, 1:] & ok[:, :-1]
            edge = np.clip(np.abs(np.diff(flat, axis=axis)), 0, 25) * both
            line = edge.sum(1 - axis) / (both.sum(1 - axis) + 60)
            total -= ((line - gaussian_filter1d(line, 10)) ** 2).mean()
        return total + 0.15 * (pose[0] - o['yaw']) ** 2 + 0.3 * (pose[1] - 4.2) ** 2 + 0.3 * (pose[2] + 0.6) ** 2

    start = np.array([o['yaw'], 4.2, 0])
    simplex = start + np.array([[0, 0, 0], [1.5, 0, 0], [0, 2, 0], [0, 0, 1.5]])
    pose = minimize(cost, start, method='Nelder-Mead', options={'initial_simplex': simplex, 'maxfev': 70, 'xatol': 0.02, 'fatol': 1e-4}).x.tolist()
    with open(path, 'w') as file:
        json.dump(pose, file)
    return pose


def sheet(a, b, low, high):
    long = math.dist(a, b)
    wall = (a, ((b[0] - a[0]) / long, (b[1] - a[1]) / long))
    w, h = int(long * SCALE), int((high - low) * SCALE)
    along, heights = (np.arange(w) + 0.5) / SCALE, high - (np.arange(h) + 0.5) / SCALE
    near = []
    for o in pictures(a, b):
        at, way = ahead_of(o, wall)
        off = abs((o['x'] - a[0]) * wall[1][1] - (o['z'] - a[1]) * wall[1][0])
        turn = abs(wall[1][0] * math.sin(math.radians(o['yaw'])) - wall[1][1] * math.cos(math.radians(o['yaw'])))
        # Within a street's width, and looking along it.
        if 3 < off < 16 and turn > 0.98 and any(5 < way * (s - at) < REACH for s in (0, long / 2, long)):
            near.append(o)
    if not near:
        sys.exit('No photograph looks along this front.')
    os.makedirs(KEEP, exist_ok=True)
    with Pool(4) as pool:
        poses = pool.map(turned, [(o, wall) for o in near], chunksize=1)
    drives = {}
    for o, pose in zip(near, poses):
        drives.setdefault(o['drive'], []).append((o, pose))
    return {drive: flat(shots, wall, along, heights, low, high) for drive, shots in drives.items()}


def flat(shots, wall, along, heights, low, high):
    w, h, long = len(along), len(heights), len(along) / SCALE
    out, best = np.zeros((h, w, 3), np.uint8), np.full((h, w), np.inf)
    for o, pose in shots:
        at, way = ahead_of(o, wall)
        u, v, ok = seen(o, pose, wall, along, heights)
        far = np.where(ok, way * (along - at), np.inf)
        better = far < best
        if better.any():
            out[better] = cv2.remap(picture(o), u, v, cv2.INTER_LINEAR)[better]
            best[better] = far[better]
    for m in range(math.ceil(low), int(high) + 1):
        y = int((high - m) * SCALE)
        cv2.line(out, (0, y), (12 if m % 5 else 30, y), (0, 0, 255), 2)
    for m in range(int(long) + 1):
        cv2.line(out, (m * SCALE, 0), (m * SCALE, 8 if m % 5 else 20), (0, 0, 255), 2)
    return out


if __name__ == '__main__':
    out, a, b, *span = sys.argv[1:]
    low, high = map(float, span or ('-0.5', '26'))
    for drive, front in sheet(tuple(map(float, a.split(','))), tuple(map(float, b.split(','))), low, high).items():
        cv2.imwrite(f'{out}-{drive}.jpg', front)
        print(f'{out}-{drive}.jpg')
