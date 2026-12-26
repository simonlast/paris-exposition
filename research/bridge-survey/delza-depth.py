"""Camera-only derivative of north-gallery.py. Run from the repository root."""
import argparse
from pathlib import Path
from runpy import run_path

import numpy as np
from scipy.optimize import least_squares
from scipy.spatial import ConvexHull

base = Path('research/bridge-survey')
north = run_path(str(base / 'north-gallery.py'))
from optics import project

size = (2560, 1900)
before = np.array([18.479018, 2.53857, 7.96251, -21.887164, .749337, .004749, 38.524866, .26175])
after = np.array([18.58577694, 2.56470313, 8.55266177, -21.48683042, .77162308, -.02960828,
                  37.43524855, .25819103])
outline = np.array([[591,1153],[610,1123],[635,1095],[660,1074],[684,1055],[700,1047]])
normals = np.column_stack([[1.55, 1.3, 1., .87, .7, .54], np.ones(6)])
normals /= np.linalg.norm(normals, axis=1)[:, None]


def vault(cache):
    palace = run_path(str(base / 'grand-palais.py'))
    points = palace['bridge'](np.load(cache, allow_pickle=False))
    # Permanent southern shoulder, building returns only. The support of the
    # perspective projection lies on the hull of these positive-depth points.
    q = points[(abs(points[:, 0] + 92.5) < 22.15) & (points[:, 2] > -212)
               & (points[:, 1] > 24) & (points[:, 3] == 6), :3]
    return q[ConvexHull(q).vertices], points[points[:, 3] != 65, :3]


def floor(z):
    y = [1.155, 1.14, 1.09, 1.015, .93, .84, .755, .665, .58, .465, .345, .22]
    return np.interp(abs(z), np.arange(len(y)) * 5, y) - .174


# Centre-line proxies for the four eastern tops during the fit. Keep the
# actual eastern stations and report exact pavement-relative tops separately.
z = north['east'][:, 2]
tips = np.array([[14.04, 9.96 - .18 * i, s] for i, s in enumerate(z)])
true_tips = np.array([[14.04, floor(s) + 9.04, s] for s in z])
west = np.array([[-14.04, 8.31, -27.65], [-8.46, 8.31, -27.65], [-14.04, 7.41, -37.72]])
west_marks = [[194,1066], [436,1056], [573,1170]]

# Use the complete aperture. The corner and sill controls follow the same frame.
pitch = (27.65 - 17.5) / 2
neighbour, gimel = -17.5 - pitch * np.array([.5, 1.5])
rim = gimel - (np.array([-2.2, 2.2]) - .485) * pitch / 5.75
shops = np.array([[-8.49, floor(neighbour) + 3.6, neighbour - 2.405 * pitch / 5.75],
                  *[[-8.49, floor(gimel) + 3.6, s] for s in rim],
                  [-8.49, floor(gimel) + .21, rim.mean()]])
shop_marks = [[194,1320], [223,1322], [399,1332], [310,1566]]
width = (37.72 - 27.65) / 2
station = -27.65 - width / 2
cloth = np.array([[-8.446 + reach, floor(station) + 3.705 - drop, station + d * width / 5.75]
                  for d in [1.827, -1.827] for reach, drop in [(0,0), (.95,1.17)]])
cloth_marks = [[521,1361], [569,1439], [659,1365], [696,1442]]
shade = np.array([[14.054 + x, floor(s) + 3.705 - drop, s + 1.827]
                  for s, r in [(-29.875,1.412),(-41.375,1.846)] for x, drop in [(0,0),(r,1.404)]])
shade_marks = [[2060,1335],[2173,1449],[2167,1385],[2275,1462]]


def residuals(cam, hull):
    def pixel(points):
        return project(cam, points, size)
    glazing = (pixel(north['windows']) - north['window_marks'])[north['mask']]
    tangent = (pixel(hull) @ normals.T).min(axis=0) - (outline * normals).sum(axis=1)
    return {
        'close prior': (pixel(north['close']) - project(north['old'], north['close'], size), .55),
        'returns': (pixel(north['ends']) - [[694,1711],[1521,1748],[703,915],[1521,868]], 8),
        'glazing': (glazing, 1.45),
        'east proxy': (pixel(tips) - north['east_marks'], [15,20]),
        'rail cloth': (pixel(shade) - shade_marks, [21,23]),
        'west': (pixel(west) - west_marks, [16,25]),
        'GIMEL': (pixel(shops) - shop_marks, [11,18]),
        'canvas': (pixel(cloth) - cloth_marks, 17),
        'IGN tangent': (tangent, 13 / 1.5),
    }


def held(cam):
    # British lantern. Coordinates follow britishFrame and places/britain/lantern.ts.
    az = np.deg2rad(-5.71)
    c, s = np.cos(az), np.sin(az)
    x, z = [-54.05, -91.65] + (52.17 / 2 - 1.75 - 37.65) * np.array([c, s])
    corners = np.array([[x + i*c - j*s, 23.807, z + i*s + j*c]
                        for i, j in [(-1.804,1.804),(1.804,1.804),(1.804,-1.804)]])
    spires = project(cam, corners, size)
    return {'ship and ring': project(cam, np.array([[x,29.147,z],[x,26.29,z]]), size)
            - [[274,782],[278,869]],
            'spires': spires[spires[:,0].argsort()] - [[208,926],[282,925],[344,940]]}


def jambs():
    t = np.linspace(.448, 4.122, 1025)
    cut = -.037 * np.sin((t - .504) * 2 * np.pi / .697)
    turns = np.where(np.diff(cut)[:-1] * np.diff(cut)[1:] < 0)[0] + 1
    rows = [[(1570,837,757),(1458,839,759),(1345,841,762),(1234,843,765),(1125,845,767)],
            [(1646,1325,1419),(1526,1327,1421),(1405,1329,1423),(1285,1331,1425),(1164,1333,1427)]]
    points, marks = [], []
    for j, side in enumerate([-1, 1]):
        for i, (y, a, b) in zip(turns[1-j::2], rows[j]):
            for distance, x in [(1.66, a), (2.24, b)]:
                points.append([11.25 + side * (distance + cut[i]), floor(-6.75) + t[i], -6.736])
                marks.append([x, y])
    return np.array(points), np.array(marks)


def solve(hull):
    door = np.loadtxt(Path(__file__).with_name('delza-door.csv'), delimiter=',', skiprows=1)
    jamb, marks = jambs()
    cord = np.array([[12.474, 4.422, -6.972]])

    def over(v, limit):
        return np.maximum(0, abs(v) - limit).ravel()

    def loss(cam):
        r = residuals(cam, hull)
        # Same zero-roll local frame as the physical jamb test.
        local = cam.copy()
        local[5] = 0
        lip = project(local, jamb, size) - marks
        window = project(cam, door[:, :3], size) - door[:, 3:]
        far = np.diff(project(cam, shade[2:], size), axis=0) - [108,77]
        loop = project(cam, cord, size) - project(before, cord, size)
        return np.r_[np.concatenate([(v / sigma).ravel() for v, sigma in r.values()]),
                     (cam - before) / [1.55,.27,4,6,3,.3,9,.13], lip.ravel()/11,
                     over(lip, [14.55,16.35])/.03, over(far, [9.6,16])/.032,
                     over(r['glazing'][0], [5.6]*4 + [5,4,5.6,6.6])/.034,
                     over(np.linalg.norm(window, axis=1), 3.66)/.035,
                     over(loop, [1.1*.51,1.1*1.25])/.03, window.ravel()/1.6, cam[5]/.063]

    fit = least_squares(loss, before, x_scale='jac',
                        bounds=([14.1,1.85,2,-40,-6,-1.5,25,.02], [19.31,3.02,14,-6,9,1.5,55,.49]))
    if not fit.success:
        raise ValueError(fit.message)
    return fit.x


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--cache', required=True, type=Path)
    hull, points = vault(parser.parse_args().cache)
    for name, cam in [('initial', before), ('revised', after)]:
        print(name, cam)
        checks = {k: v for k, (v, _) in residuals(cam, hull).items()}
        checks['east actual'] = project(cam, true_tips, size) - north['east_marks']
        checks.update(held(cam))
        for k, v in checks.items():
            print(k, 'RMS', round(float(np.sqrt(np.mean(v*v))), 2), 'offsets', v.round(1).tolist())
        uv = project(cam, points, size)
        print('vertical roof offsets', [round(float(min(uv[abs(uv[:,0]-x)<3,1])-y),1) for x,y in outline])
    trial = solve(hull)
    print('refit', trial.round(8))
    assert np.all(abs(after - trial) < .0005)
