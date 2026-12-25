"""Plan VII, 696 and the reverse AP27 card. Native pixels, no image downloads."""
import numpy as np
from scipy.optimize import least_squares

from optics import project, rays

# Fixed eyes including ground height. See src/archive/surveys/northSurvey.ts and east-heights.py.
LIP = [40.07392, 23.60496, -266.15915, -159.57508, .00033, .56757, 29.09305, -.26635]
DELZA = [18.58577694, 2.56470313, 8.55266177, -21.48683042, .77162308, -.02960828, 37.43524855, .25819103]
CARD = (3458, 2265)
LEON = (2560, 1900)


def plan(uv, nw_v=379):
    """Direct similarity pinned on NE and NW. Plan VII has south at top."""
    ne, nw = 24.211 - 70.762j, -24.194 - 65.562j
    a, b = 996 + 374j, complex(1618, nw_v)
    p = ne + (np.array(uv) - a) * (nw - ne) / (b - a)
    return np.column_stack((p.real, p.imag))


def section(camera, size, uv, z):
    d = rays(camera, np.array(uv), size)
    return camera[:3] + d * ((z - camera[2]) / d[:, 2, None])


def north():
    for name, z, marks in [
        ('1', -64.35, [1104+304j, 1124+307j, 1195+314j, 1217+316j]),
        ('2', -59.83, [1403+280j, 1423+284j, 1495+291j, 1517+293j]),
    ]:
        xz = plan(marks)
        print('Plan VII', name, 'XZ\n', xz.round(2))
        delta = plan(marks, 374) - xz
        print('NW v374 minus v379 XZ range', delta.min(axis=0).round(3),
              delta.max(axis=0).round(3), 'change in inner span (mm)',
              round(1000 * (delta[1, 0] - delta[2, 0]), 2))
        foot = np.column_stack((xz[:, 0], np.zeros(4), np.full(4, z)))
        print('696 nominal foot xy\n', project(LIP, foot, CARD).round(1))
    marks = [(1125, 1020), (1171, 1023), (1273, 1023), (1317, 1020),
             (1160, 913), (1228, 928), (1284, 910)]
    back = section(LIP, CARD, marks, -59.83)
    print('696 measured foot then curve XYZ\n', back.round(2))
    print('696 apparent inner and outer spans (m)', (back[[1, 0], 0] - back[[2, 3], 0]).round(2))
    print('696 pixel shift from a half metre laterally',
          round(np.ptp(project(LIP, np.array([[-11., 0., -59.83], [-11.5, 0., -59.83]]),
                               CARD)[:, 0]), 1))
    marks = [(2326, 1300), (2362, 1315), (2355, 1585)]
    print('DELZA candidate upright XYZ\n', section(DELZA, LEON, marks, -64.35).round(2))


# Horizontal trial only. No vertical calibration or assumption about print crop
# in Y. X midpoint of the image is assumed to be the optical axis.
def horizontal(camera, x, z):
    cx, cz, yaw, f = camera
    bearing = np.arctan2(np.asarray(x) - cx, cz - np.asarray(z))
    return 400 + f * np.tan(bearing - yaw)


def postcard():
    near = np.array([10, 48, 179, 247, 576, 620, 737, 788])
    horses = np.array([310, 546])
    # M95 Redfern and proposed DIM, each with two 1.82 m piers.
    x = np.array([-11.90, 11.36])[:, None] + [-4.57, -2.75, 2.75, 4.57]
    z = np.array([64.55, 60.])[:, None]

    def far(camera):
        return horizontal(camera, [-24.194, 24.211], [-65.562, -70.762])

    def error(camera):
        edges = horizontal(camera, x, z).ravel()
        # The two far figures have less certain centres than the near edges.
        return np.r_[edges - near, .6 * (far(camera) - horses)]

    cam = least_squares(error, [.0, 96., .0, 785.]).x
    print('AP27 X Z yaw(deg) f(px)', np.r_[cam[:2], np.degrees(cam[2]), cam[3]].round(3))
    print('heads x', horizontal(cam, x, z).round(1))
    print('far axes x', far(cam).round(1))
    # Reserve the entire first gate row. These numbers never enter the fit.
    gate = horizontal(cam, 1.44 + np.array([-14.19, -7.45, 7.45, 14.19]), -164)
    print('gate x', gate.round(1), 'inner minus observations', (gate[1:3] - [411, 456]).round(1))


def holdout():
    """An independent AP27 fit. Hide every shop opening, stile and gate post."""
    # Only outer corners of the transverse walls on V, left to right on AP27.
    uv = np.array([1918+1038j, 1806+1026j, 1615+1070j, 1498+1057j])
    plan_v = 24.18 + 65.581j + (-48.376 + 5.162j) / 628 * (uv - (1400+973j))
    face = plan_v.imag.reshape(2, 2).mean(axis=1)
    gate_x = 1.44 + np.array([-7.45, 7.45])
    for edges in ([10, 240, 578, 790], [10, 247, 576, 788]):
        def error(c):
            outer = horizontal(c, plan_v.real, plan_v.imag)
            horses = horizontal(c, [-24.194, 24.211], [-65.562, -70.762])
            return np.r_[outer - edges, .6 * (horses - [310, 546])]

        x, z, yaw, f = cam = least_squares(error, [0., 96., 0., 785.]).x
        print('AP27 outer corners', edges, 'residuals', error(cam)[:4].round(1),
              'withheld gate x', horizontal(cam, gate_x, -164).round(1))

        def back(u, station):
            return x + (z - station) * np.tan(yaw + np.arctan((np.array(u) - 400) / f))

        for recess in (0, 1.65):
            left, right = back([63, 181], face[0] - recess)
            a, bar, b = back([628, 707, 736], face[1] - recess)
            print('recess', recess, 'visible head spans W/E', round(right - left, 2),
                  round(b - a, 2), 'DIM X', np.round([a, bar, b], 2),
                  'stile fraction', round((bar - a) / (b - a), 4))


if __name__ == '__main__':
    north()
    postcard()
    holdout()
