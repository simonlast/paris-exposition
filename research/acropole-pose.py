"""A47195 case versus PL XXVI. Shop-local x right y up z outwards (m)."""
from math import sin, cos, radians
import numpy as np
from scipy.optimize import least_squares
np.set_printoptions(precision=2,suppress=True)
X=np.array([-1.76,-1.229,-.509,0,.538,1.269,1.766])
Z=np.array([.085,-.319,-.319,.085,-.319,-.319,.085])
# XYZ in local metres, then xy at native Moreau page resolution.
rail=np.c_[X,np.full(7,2.345),Z,[[151,513],[228,519],[360,526],[478,520],[531,529],[632,532],[742,530]]]
sign=np.array([[-1.754,3.602,.113,151,245],[1.754,3.602,.113,743,321],
               [-1.754,3.366,.113,151,286],[1.754,3.366,.113,743,358]])
base=np.c_[X,np.full(7,.221),Z,[[151,967],[234,924],[358,905],[484,924],[530,889],[635,877],[748,893]]]
tops=np.c_[X,np.full(7,.835),Z,[[150,832],[227,810],[368,800],[483,807],[526,790],[633,780],[746,785]]]


def project(cam,p):
    # Local XYZ, yaw/pitch/clockwise image roll in degrees, focal pixels,
    # principal point, optional door depth for the front controls only.
    X,Y,Z,a,b,r,f,cx,cy=cam[:9]
    x,y,z=p[:,:3].T-np.array([[X],[Y],[Z]])
    if len(cam)>9:z=z+np.where(np.isclose(p[:,2],-.319),.404-cam[9],0.)
    a,b,r=map(radians,[a,b,r])
    u=x*cos(a)+z*sin(a)
    d=x*sin(a)-z*cos(a)
    v=y*cos(b)-d*sin(b)
    k=f/(d*cos(b)+y*sin(b))
    return np.stack([cx+k*(u*cos(r)+v*sin(r)),cy+k*(u*sin(r)-v*cos(r))],1)


def err(delta):
    return np.sqrt(np.mean(np.sum(delta**2,axis=-1)))


def solve(p,opt=0,x0=None):
    # Prior principal point at image centre. A shifted lens or crop is possible.
    c0=np.array([-1.9,1.7,4.5,22.,0.,0.,842.,465.,590.,.404])
    if x0 is not None:c0[:len(x0)]=x0
    n=[7,9,10][opt]
    lo=[-8,.55,1,2,-12,-4,300,390,355,.01]
    hi=[-0.15,3.2,15,58,12,4,2600,540,805,.785]
    def cam(x):return np.r_[x,c0[n:9]]
    def cost(x):return (project(cam(x),p)-p[:,3:]).ravel()
    return cam(least_squares(cost,c0[:n],bounds=(lo[:n],hi[:n])).x)


# A47195 camera as authored in matches.ts, in the same local shop frame.
A=np.array([.118,1.703124,7.161,-.974,.116,0.,1024/np.tan(np.deg2rad(53.801/2)),760,1228.8])
room=np.array([[-.6705,1.446,-.23],[-1.006,1.56,-2.032],[-.327,1.56,-1.68],[.461,1.56,-1.68],[1.247,1.56,-2.032]])
# Left handle, four profile intersections, two tentative seat backs, two
# tentative tabletop ends. Columns A47195 xy, then Moreau xy.
pairs=np.array([
    [584,1299,334,685],
    [548,1279,196,668], [692,1279,288,664], [873,1279,410,662], [1042,1275,489,660],
    [602,1374,192,740], [979,1372,506,725],
    [722,1394,305,744], [863,1394,427,744]
])



def tri(c,pairs):
    def rms(point):
        return np.r_[project(A,point[None,:])[0]-p[:2],project(c,point[None,:])[0]-p[2:]]
    r=[]
    for p in pairs:
        fit=least_squares(rms,[0,1.6,-2])
        r.append(np.r_[fit.x,np.linalg.norm(fit.fun)])
    return np.array(r)


if __name__ == "__main__":
    # Unmodified glass planes. Never use trim or the room to choose the camera.
    front = np.vstack([rail,sign,tops])
    for label,data in [('upper',np.vstack([rail,sign])),('front',front),
                    ('incl floor',np.vstack([front,base]))]:
        for opt in [0,1,2]:
            C=solve(data,opt)
            print(label,opt, C.round(3),'rail sign tops feet RMS',
         np.array([err(project(C,q)-q[:,3:]) for q in (rail,sign,tops,base)]))
    c=solve(front,0)
    print('unaltered 3D profiles XYZ | A47195 reprojection | Moreau reprojection')
    print(np.c_[room,project(A,room),project(c,room)])
    print('conditional matches A47195 xy Moreau xy | XYZ | joint residual norm')
    print(np.c_[pairs,tri(c,pairs)])
    # Matched noise is an optimistic sensitivity check. It cannot check the
    # identification, metric datum, or geometric survey error.
    rng=np.random.default_rng(47195)
    estimates=[]
    for i in range(72):
        data=front.copy()
        data[:,3:]+=rng.normal(0,3,(len(data),2))
        C=solve(data,0)
        loose=solve(data,2,x0=C)
        points=pairs.astype(float)+rng.normal(0,3,pairs.shape)
        estimates.append(np.r_[loose[9],tri(C,points[:5])[:,2]])
    print('p10/50/90 free V spacing | handle and four conditional Z')
    print(np.percentile(estimates,[10,50,90],axis=0))
    print('fixed glass recess, shifted refit | fit RMS, floor hold-out RMS')
    for depth in [.0,.2,.30,.404,.45,.55,.70]:
        panel=front.copy()
        panel[np.isclose(panel[:,2],-.319),2]=.085-depth
        c2=solve(panel,1)
        print(depth, round(err(project(c2,panel)-panel[:,3:]),2),
        round(err(project(np.r_[c2,depth],base)-base[:,3:]),2))
    print('hypothetical common recess z | Moreau RMS after matching A47195 edge')
    for z in [-1.,-1.68,-1.9,-2.,-2.225,-2.93]:
        # Intersect A47195 rays with a vertical plane and compare in the other photo.
        uv=pairs[1:5]
        rays=[]
        for row in uv:
            xy=least_squares(lambda xy:project(A,np.array([[*xy,z]]))[0]-row[:2],[0,1.5]).x
            rays.append([*xy,z])
        print(z,round(err(project(c,np.array(rays))-uv[:,2:]),2))
