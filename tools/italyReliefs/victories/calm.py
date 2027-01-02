"""Lay the wings of the Victories almost flat behind the bodies, as in A47919S.

  python -P calm.py      once, after pack.py

The chips between the feathers were finer than the plates show and turned to stipple from the square.
Moves the points of the mesh as it stands. None is added.
"""
import sys,runpy,pathlib
import numpy as np,cv2
at=pathlib.Path(__file__).resolve().parent
pack=runpy.run_path(str(at/'pack.py'),run_name='library')
C=1/400.;X0,Y1=-1.7,16.2;W,H=1360,500
WING=.5          # how far the wings stand out, against before
def raster(v,n,f):
    """heights and normals seen from the front, the highest on top"""
    z=np.zeros((H,W),'f4');m=np.zeros((H,W,3),'f4');m[...,2]=1
    p=np.stack([(v[:,0]-X0)/C,(Y1-v[:,1])/C],1)
    for t in f[np.argsort(v[f][:,:,2].mean(1))]:
        q=np.round(p[t]*16).astype('i4')
        cv2.fillConvexPoly(z,q,float(v[t,2].mean()),shift=4);cv2.fillConvexPoly(m,q,tuple(map(float,n[t].mean(0))),shift=4)
    return z,m,p
def calm(v,n,ao,f):
    z,m,p=raster(v,n,f)
    look=lambda a:cv2.remap(a.astype('f4'),p[:,0].astype('f4').reshape(-1,1),p[:,1].astype('f4').reshape(-1,1),cv2.INTER_LINEAR).reshape(len(v),*a.shape[2:])
    x=np.arange(W)*C+X0;side=((x<-.77)|(x>.70))[None]
    body=cv2.dilate((z>.05).astype('u1'),np.ones((9,9)))*1.
    wing=look(cv2.GaussianBlur(side*(1-body),(0,0),1.5))
    seen=(z>.004)*1.
    soft=lambda a,s:cv2.GaussianBlur(a*(seen if a.ndim<3 else seen[...,None]),(0,0),s)/np.maximum(cv2.GaussianBlur(seen,(0,0),s),.05)[(...,None) if a.ndim>2 else ...]
    far=soft(m,2.6);low=look(soft(z,2.6))
    out=v.copy();up=v[:,2]>.004                      # the rim stays in the wall
    out[:,2]=np.where(up,wing*WING*(.35*v[:,2]+.65*low)+(1-wing)*v[:,2],v[:,2])
    q=look(far);a=q*[.75,.75,1]
    w=wing[:,None];n=a*w+n*(1-w);n/=np.linalg.norm(n,axis=1,keepdims=True)
    return out,n,ao+(1-ao)*.7*wing,f
if __name__=='__main__':
    parts=pack['old']()
    parts[2]=calm(*parts[2])
    pack['reliefs'].write(parts,*map(pathlib.Path,sys.argv[1:2]))
