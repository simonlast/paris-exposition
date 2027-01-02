"""refine.py mesh.npz cams.npz out.npz : each camera moved until the shape fills the cut-out (distance between the two outlines), the points of cams.py held loosely"""
import sys,numpy as np,cv2,trimesh,cams as C
from scipy.optimize import least_squares
from scipy import ndimage as nd
z=np.load(sys.argv[1]);v=z['v'].astype(float);f=z['f'];Z=np.load(sys.argv[2]);c=Z['c'].copy();X=Z['X'];only=sys.argv[4].split(',') if len(sys.argv)>4 else C.names
def shade(P,k,s): # filled outline of the shape, by drawing its faces
    w,h=C.S[k][:2];q=C.pj(P,v)*s;im=np.zeros(SH,'u1');t=np.round(q[f]*16).astype('i4');
    for a in np.array_split(t,60):cv2.fillPoly(im,[],1) if 0 else [cv2.fillConvexPoly(im,p,1,shift=4) for p in a]
    return im
def edge(m):e=(m>0)&~nd.binary_erosion(m>0);y,x=np.where(e);return np.c_[x,y].astype(float)
out={}
for i,k in enumerate(C.names):
    if k not in only:out[k]=Z[k];continue
    H=C.S[k][2];s=min(1,260/H);m=cv2.resize((cv2.imread(f'o/{k}-m.png',0)>0).astype('f4'),None,fx=s,fy=s,interpolation=cv2.INTER_AREA)>.5;SH=m.shape;dm=nd.distance_transform_edt(m)-nd.distance_transform_edt(~m)
    g=trimesh.Trimesh(v,f,process=False);p=c[i].copy();p0=p.copy()
    def iou(p):a=shade(C.cam(p,k),k,s)>0;return (a&m).sum()/(a|m).sum()
    a0=iou(p)
    for it in range(12):
        P=C.cam(p,k);im=shade(P,k,s);e=edge(im) # outline of the shape: which vertices make it
        q=C.pj(P,v)*s;from scipy.spatial import cKDTree
        d,j=cKDTree(q).query(e);j=np.unique(j[d<1.5]);V=v[j];me=edge(m);
        def r(p):
            P=C.cam(p,k);q=C.pj(P,V)*s;o=nd.map_coordinates(dm,[q[:,1],q[:,0]],order=1,mode='nearest');b=cKDTree(q).query(me)[0]
            L=C.pj(P,X[[C.ix[a] for a in C.D[k]]])-np.array(list(C.D[k].values()));return np.r_[np.arctan(o/4)*4/np.sqrt(len(o)),np.arctan(b/4)*4/np.sqrt(len(b)),(L*s).ravel()*.02,(p-p0)[:3]*.5,(p[5]-p0[5])*.3]
        p=least_squares(r,p,x_scale='jac',max_nfev=12).x
    print(k,'overlap',a0.round(3),'->',iou(p).round(3),'turn',np.degrees(np.linalg.norm(p[:3]-c[i,:3])).round(1),'dist',np.exp(p[5]).round(2),flush=True);c[i]=p;out[k]=C.cam(p,k)
np.savez(sys.argv[3],c=c,X=X,**out)
