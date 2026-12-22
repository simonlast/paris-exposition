import sys;sys.path.insert(0,'/home/user/py');sys.path.append('/home/user/w/nude')
import numpy as np,trimesh,manifold3d as m3
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator as Pi
from rl import Scan
from torso import tube,N,C,S
from weld import weld,band,ss
d=np.load('wm.npz');v,f=d['v'].astype(float),d['f'];sc=Scan(v,f)
Y=np.array([-.42,-.38,-.34,-.30,-.26,-.22,-.18,-.14,-.10,-.06])
L=np.array([[.034,-.043],[.030,-.043],[.028,-.041],[.028,-.036],[.029,-.027],[.030,-.014],[.033,-.008],[.037,-.005],[.038,-.008],[.038,-.008]])
R=np.array([[-.018,.026],[-.020,.022],[-.024,.018],[-.021,.019],[-.021,.018],[-.024,.020],[-.029,.015],[-.032,.010],[-.033,.004],[-.033,.004]])
lo,hi=-.405,-.125;yy=np.arange(lo-.012,hi+.032,.0025);man=lambda V,F:m3.Manifold(m3.Mesh(np.asarray(V,'f4'),np.asarray(F,'u4')));T=[]
for A,B in((L,R),(R,L)):
    c=np.stack([Pi(Y,A[:,0])(yy),Pi(Y,A[:,1])(yy)],1);b=np.stack([Pi(Y,B[:,0])(yy),Pi(Y,B[:,1])(yy)],1)
    o=np.stack([np.repeat(c[:,0],N),np.repeat(yy,N),np.repeat(c[:,1],N)],1);D=np.stack([np.tile(C,len(yy)),np.zeros(N*len(yy)),np.tile(S,len(yy))],1);t,_,q=sc.cast(o,D);r=np.where(t>=0,((q-o)*D).sum(1),.03).reshape(len(yy),N)
    u=b-c;H=np.linalg.norm(u,axis=1)/2;u/=2*H[:,None];dot=u[:,:1]*C+u[:,1:]*S;toward=dot>.35
    # toward the other leg the shape is hidden: carry the limb round from its two sides
    rr=r.copy()
    for k in range(len(yy)):
        g=np.where(~toward[k])[0];rr[k]=np.interp(np.arange(N),np.r_[g-N,g,g+N],np.tile(r[k,g],3))
    r=np.minimum(rr,.058);seen=np.clip((-C*.7071+S*.7071)*1.6+.3,0,1)
    a=nd.gaussian_filter(r,(2.2,1.8),mode=('nearest','wrap'));e=nd.gaussian_filter(nd.median_filter(np.hstack([r]*3),(15,13),mode='nearest')[:,N:2*N],(6,5),mode=('nearest','wrap'));r=a*seen+e*(1-seen)
    r=np.minimum(r,np.where(dot>.02,(H[:,None]-.0004)/np.maximum(dot,.02),9));r=r-np.clip((yy-hi-.002)/.028,0,1)[:,None]*.012-np.clip((lo-.002-yy)/.01,0,1)[:,None]*.004;print('r',r.min(0).min().round(4),r.max().round(4))
    T.append(man(*tube(yy,c[:,0],c[:,1],r)))
M=man(v,f);print(M.status());box=m3.Manifold.cube([.4,hi-lo,.4]).translate([-.2,lo,-.2]);M=(M-box)+T[0]+T[1];print(M.status(),M.num_tri())
def wt(x,y,z): return np.maximum(band(y,lo,.008,.018),band(y,hi,.012,.03)*np.clip(.45+(x-z)*9,0.15,1))
M=weld(M,np.array([-.09,lo-.03,-.09]),np.array([.10,hi+.05,.08]),wt);g=M.to_mesh();V,F=np.asarray(g.vert_properties)[:,:3].astype(float),np.asarray(g.tri_verts)
k=max(trimesh.Trimesh(V,F,process=False).split(only_watertight=False),key=lambda q:len(q.faces));np.savez('wl.npz',v=k.vertices.astype('f4'),f=k.faces,n=np.asarray(k.vertex_normals).astype('f4'),up=1);print(len(k.faces),k.is_watertight)
