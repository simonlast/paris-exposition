"""Herbst plate 32, portable optical cross-check. Only needs Python 3."""
from contextlib import redirect_stdout
from math import atan, cos, degrees, radians, sin, sqrt, tan
import io
import json
import sys

# Coordinates in 623x814 plate 32, 665x814 plate 37. Pixel centres
# measured from top left. Use the PDF's normal DeviceN decoding.
# Pairs report source x then reflected x on plate 32.
front = [('S left',173,218), ('E stem',256.5,283.5), ('last E',356.5,363.5)]
spare = [('S right',219,255), ('I',236.5,267.5), ('G left',303,321), ('G right',340.5,349)]
opposite = [('T',367,269), ('R',286.5,293.5), ('H left',227.5,311.5), ('N left',149,336)]
extra = [('S',347,274.5), ('B',312.5,285), ('E',261.5,301), ('H right',247,305.5),
         ('É',184,326), ('N right',169,330)]

def align(name, points, checks):
    n = len(points)
    x, y = [sum(p[j] for p in points)/n for j in (1,2)]
    m = sum((u-x)*(v-y) for _,u,v in points)/sum((u-x)**2 for _,u,v in points)
    b = y-m*x
    print(f'{name}: reflected x = {m:.5f} x + {b:.3f}')
    for label, group in [('fit', points), ('held stems', checks)]:
        e = {key:m*u+b-v for key,u,v in group}
        print(' ',label,'RMS',round(sqrt(sum(t*t for t in e.values())/len(e)),2),
              'px', {k:round(t,2) for k,t in e.items()})
    return m,b

def fit():
    r,b = align('Rear of hanging sign, plate 32',front,spare)
    m,k = align('Opposing fascia, plate 37',opposite,extra)
    # Parallel optical planes. Fitting reflected x gives the vanishing
    # point of normals to the mirror. The y estimate uses a shared baseline.
    vx,vy = b/(1-r), (295-r*240)/(1-r)
    print(f'normal to rear glass vanishes near {vx:.1f},{vy:.1f}')
    # The front copy of ECKER is NOT part of this fit. Horizontal shop scale
    # from westSouth + pairedShop. Metres, increasing z = south = image left.
    shop = 5.18/5.75
    z0 = 20.02-.266*shop
    width = 4.15*shop
    letter_depth, recess = .178,1.45
    u0, uh = 316, m*330+k  # Fig 7 mouth centre and reflected Fig 8 centre
    sx, sy = 572/width, (746-156)/(3.703-.283)
    print(f'Mouth scale x {sx:.2f}, y {sy:.2f} px/m')
    def station(glass, ux=vx, xv=uh, sf=sx):
        # d to mouth, h to virtual image of the opposite shop
        d = 2*(glass-letter_depth)*r/(1-r)-letter_depth
        h = d+17+2*glass
        sh = sf*d/h
        z = z0+(u0-ux)/sf+(ux-xv)/sh
        return d,sh,z
    D, scale_h, zh = station(recess)
    print(f'opposite fascia centre predicted x={uh:.1f}, z={zh:.2f} m, '
          f'clear width estimate {abs(m)*570/scale_h:.2f} m')
    for dz,du in [(.0,-12),(.0,12),(-.2,0),(.2,0)]:
        print(f'  glass shift {dz:+.2f}m, vanishing shift {du:+}px: z {station(recess+dz,vx+du)[2]:.2f}')
    print(f'  vertical scale instead: z {station(recess,sf=sy)[2]:.2f}')

    # Exact game camera has no horizontal shift, so rotate the sightline
    # until the normal vanishes at vx. Fit scale by both mouth spans.
    def camera(scale):
        f = D*scale
        az = atan((vx-311.5)/f)
        yaw = -90-degrees(az)
        # Set projected mouth centre at (316,451). Small offset reflecting
        # the road and western sill elevations at these two deck stations.
        z = z0+D*((u0-311.5)/f-tan(az))/(1+(u0-311.5)*tan(az)/f)
        eye_y = (3.703+.283)/2 + (451-vy)/scale
        eye = eye_y - .044 + (z-20.02)*.017
        x = -8.5 + D
        print(f'\nCamera trial: x={x:.4f}, z={z:.4f}, eye={eye:.4f}, yaw={yaw:.4f}, pitch=0, '
              f'fov={degrees(2*atan(407/f)):.4f}, shift={(vy-407)/814:.6f}, aspect=623/814')
        def projection(t,dep,h):
            a = radians(yaw)
            dx, dz = -(D+dep), z0-z-shop*t
            forward = dx*sin(a)-dz*cos(a)
            return 311.5+f*(dx*cos(a)+dz*sin(a))/forward,vy+f*(eye_y-h)/forward
        def probe(label,t,d,h,u,v):
            a,b = projection(t,d,h)
            print(f'  {label:<13s} {a:6.1f},{b:6.1f}   residual {a-u:+5.1f},{b-v:+5.1f}')
        # Fit landmarks, also report the price of omitting roll and x shift.
        probe('mouth left', -2.075,0,3.703,30,164)
        probe('mouth right', 2.075,0,.283,602,746)
        print('  Unused image coordinates (not unseen by the original modeller):')
        probe('rear centre', 0,1.45,.516,321,663)
        probe('glass left', -1.015,1.45,.516,187,663)
        probe('glass right', 1.015,1.45,.516,455,663)
        for sign in [-1,1]:
            for side in [-1,1]:
                case_x = 1.255*sign + .2425*side*cos(.904)
                dep = .616 - sign*.2425*side*sin(.904)
                top = 1.824-.499*side
                u = (102,152,483,530)[(sign+1)+(side+1)//2]
                v = (401,544,396,543)[(sign+1)+(side+1)//2]
                probe('case',case_x,dep,top,u,v)
        return dict(x=x,z=z,eye=eye,yaw=yaw,pitch=0,fov=degrees(2*atan(407/f)),shift=(vy-407)/814)
    return camera((572*width+590*3.42)/(width**2+3.42**2))

if __name__ == '__main__':
    if sys.argv[1:] == ['--lens']:
        with redirect_stdout(io.StringIO()):
            lens=fit()
        print(json.dumps(lens))
    else:
        fit()
