"""Estimate April gallery stations from Rol 100133, scan 750.
Run from the repository root. Only independent permanent controls enter the fit."""
import sys
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares

sys.path.insert(0, str(Path('research/bridge-survey').resolve()))
from optics import project, rays

size = (8488, 6138)
# Native pixels in the east elevation. Both far southern cornices and
# east lamp centres. Omit lamps lost in the central lettering and scaffold.
caps = np.array([[1791,2065,2111],[2687,2907,2181]])
lamps = np.array([[2586,2545],[2804,2528],[3028,2506],[np.nan,np.nan],
                  [3487,2466],[3729,2450],[3974,2433],[np.nan,np.nan],
                  [np.nan,np.nan],[4905,2385],[5188,2371],[5478,2359],
                  [5779,2353],[np.nan,np.nan]])
# Measured independently from the bright rail, excluding bases.
rail = np.array([[2490,2660],[2850,2634],[3190,2607],[3445,2590],
                 [3760,2570],[4090,2550],[4640,2520],[5280,2497],[5550,2488]])
# Held out from fit. Two crowns at each gallery station.
outer = np.array([[4611.5,2210],[4995.5,2221],[5396.5,2226],[5818,2235]])
inner = np.array([[4683,2215],[5063.5,2229],[5457.5,2230],[5864.5,2241]])
stations = -np.array([9.75,21.25,32.75,44.25])
h = np.array([9.9565,9.50,8.90,8.35])
a = -np.arctan(.106)


def verify(scan):
    from PIL import Image
    from hashlib import sha256

    assert sha256(scan.read_bytes()).hexdigest() == '05c578b7847c813d634e0bab997b97d22b11a950bfbf3a23ce7f1f38f552341d'
    with Image.open(scan) as image:
        assert image.size == size
        patch = np.asarray(image.crop((4500,2130,6150,2600)).convert('L'))
    seeds = [(4610,2210),(4995,2221),(5396,2226),(5810,2236),
             (4684,2215),(5064,2228),(5460,2231),(5870,2241)]
    for seed, expected in zip(seeds, np.vstack([outer,inner])):
        x, y = seed[0]-4500, seed[1]-2130
        window = patch[y-10:y+23,x-14:x+15]
        t = (np.median(window[0])+np.median(window[21]))/2
        row = y-10 + int(np.median(np.argmax(window<t, axis=0)))
        line = patch[row + (4 if x>1200 else 8)]
        # A dark vertical pole covers the inner edge of the last pair.
        # Its left margin bounds the hidden edge, not a measured intersection.
        left = 5834-4500 if seed[0] == 5870 else next(
            i for i in range(x,x-48,-1) if line[i]>t
        )
        right = next(i for i in range(x,x+48) if line[i]>t)
        observed = [(left+right)/2+4500, row+2130]
        assert np.allclose(observed, expected, atol=2), observed
    print('Eight upper rows verified. Final inner left edge is masked.')


def cornice(x, z):
    return np.array([[x + u*np.cos(a)+v*np.sin(a), 17.48,
                      z + v*np.cos(a)-u*np.sin(a)]
                     for u in [-3.02,3.02] for v in [-3.02,3.02]])


def seat(b, rise):
    y = np.interp(abs(b), np.arange(0,56,5),
                  [1.155,1.14,1.09,1.015,.93,.84,.755,.665,.58,.465,.345,.22])
    return [20.14-.0065*b, y+rise, b-.106*20.14]


beds = [cornice(24.18,65.581),cornice(-24.196,70.743)]
lamps3 = np.array([seat(sign*j*3.627,4.05) for sign in [1,-1]
                   for j in (np.arange(13.5,0,-2) if sign>0 else np.arange(1.5,14,2))])
rail3 = np.array([seat(b,1.015) for b in np.arange(-55,56)])


def errors(p):
    silhouette = []
    for bed in beds:
        u,v = project(p, bed, size).T
        silhouette.append([u.min(),u.max(),v.mean()])
    tracks = project(p, rail3, size)[::-1]
    return (np.array(silhouette)-caps,
            project(p,lamps3,size)-lamps,
            np.interp(rail[:,0],*tracks.T)-rail[:,1])


def fit(with_lamps=True, with_rail=True, with_caps=True):
    def residuals(p):
        dc,dl,dr = errors(p)
        return np.r_[(dc/[5,5,4]).ravel()*with_caps,
                     (dl/[5,5])[np.isfinite(dl)]*with_lamps,dr/4*with_rail,
                     (p[1]+4)/1.8,p[4]/2,p[7]/.13]
    return least_squares(residuals, [233,-4,-78,-109,0,-2,36,-.04],
                         x_scale='jac', loss='soft_l1').x


def assess(p):
    print('pose', p.round(5))
    print('RMS cap, lamps, rail', [round(float(np.sqrt(np.nanmean(m*m))),2) for m in errors(p)])
    for x,points in [(14.,outer),(8.5,inner)]:
        d = rays(p,points,size)
        hit = p[:3]+d*(x-p[0])
        expected = project(p,np.c_[[x]*4,h,stations],size)
        print('x',x,'observed Z Y', hit[:,[2,1]].round(2).tolist(),
              'model minus reference', (expected-points).round(1).tolist())
    for z in [-49,-52,-56,-60]:
        terminal = np.array([[14,7.35,z],[17,6.5,z],[19,6.5,z]])
        print('z',z,'terminal',project(p,terminal,size).round(1).tolist())


def compare_street(p):
    # Cross the two sightlines in plan, leaving the vertical mismatch free.
    # A45530 sees a corner offset from the centre of the transverse cap.
    from runpy import run_path
    street = run_path(str(Path(__file__).with_name('east-heights.py')))
    lens, marks = street['camera'], street['outlines'][0][2]
    a = rays(lens, np.array(marks), street['size'])
    b = rays(p, outer, size)
    dx, dz = .50, .47
    x = (p[2] - b[:,2]*p[0] + dz - lens[2] - a[:,2]*(dx - lens[0])) / (a[:,2]-b[:,2])
    z = p[2] + b[:,2]*(x-p[0])
    y = lens[1] + a[:,1]*(x+dx-lens[0])
    v = p[1] + b[:,1]*(x-p[0])
    print('Plan intersection X Z, Y(A45530), Y(750)')
    print(np.c_[x,z,y,v].round(3))
    foot = np.array([[2326,1300],[2362,1315],[2355,1585]])
    d = rays(lens, foot, street['size'])
    for z in [-56,-61.5]:
        hit = lens[:3] + d*((z-lens[2])/d[:,2])[:,None]
        print('Terminal plane Z',z,'X Y',hit[:,:2].round(3))


if __name__ == '__main__':
    verify(Path(sys.argv[1] if len(sys.argv)>1 else 'public/photos/full/750.jpg'))
    for opt in [{},dict(with_rail=False),dict(with_caps=False)]:
        print('options',opt)
        p = fit(**opt)
        assess(p)
        if not opt:
            print('lamp positions', project(p,lamps3,size).round(1))
            print('individual discrepancies',*[d.round(1) for d in errors(p)])
    p = fit()
    print('Independent north caps, compared to first visible ledge x=6788 y=1644')
    for x,z in [(24.211,-70.762),(-24.194,-65.562)]:
        print(x,project(p,cornice(x,z),size).round(1))
    compare_street(p)
