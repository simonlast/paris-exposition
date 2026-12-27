"""ground.py her him out : both on the bronze's own thin plinth, soles resting on it, with the small post the 1937 photograph shows under her lifted heel; one closed solid"""
import sys,numpy as np,trimesh,manifold3d as m3
from scipy.spatial import cKDTree as KD
a,b=[np.load(p) for p in sys.argv[1:3]];A,AF,K,KF=a['v'].astype(float),a['f'],b['v'].astype(float),b['f'];FL=-1.043
def seat(V,sel,name,top=.075,sink=.0018):
    i=np.where(sel&(V[:,1]<FL+top+.05))[0];lo=np.percentile(V[i,1],.3);t=np.clip((FL+top+.03-V[i,1])/top,0,1);t=t*t*(3-2*t);V[i,1]+=(FL-sink-lo)*t;print(name,'moved mm',(FL-sink-lo)*1000)
    low=V[i,1]<FL-sink;V[i[low],1]=FL-sink-(FL-sink-V[i[low],1])*.2 # soles flatten a little
hx_=A[A[:,1]<-.99];print('her feet x',np.histogram(hx_[:,0],12))
R=(A[:,0]+.9*(A[:,2]-.3)*0)<-.15;seat(A,R,'her right');seat(A,(~R)&(A[:,1]<-.9),'her left')
z=np.where(K[:,2]>.37,1,0);seat(K,z==1,'his right');
# his left foot is on a low block (1937: a dark band under it), so it keeps its height
lk_=K[(z==0)&(K[:,1]<FL+.12)];BT=np.percentile(lk_[:,1],.3)+.002;q=lk_[lk_[:,1]<BT+.03];print('block top over the plinth mm',(BT-FL)*1000)
M=lambda v,f:m3.Manifold(m3.Mesh64(v,f.astype('u8')))
def box(lo,hi,r=.004):
    lo,hi=np.array(lo),np.array(hi);c=(lo+hi)/2;bb=[m3.Manifold.cube(tuple(hi-lo-2*r*(1-np.eye(3)[i])),True) for i in range(3)];return m3.Manifold.batch_hull(bb).translate(tuple(c))
heel=A[(A[:,0]>-.02)&(A[:,1]<-.86)&(A[:,1]>-1.03)];hx=heel[:,0].max()-.030;h=heel[np.abs(heel[:,0]-hx)<.004];hz=(h[:,2].min()+h[:,2].max())/2;hy=h[np.abs(h[:,2]-hz)<.008][:,1].min();print('heel',hx,hy,hz)
al=np.vstack([A[A[:,1]<FL+.03],K[K[:,1]<FL+.03]]);bx=(al[:,0].min()-.035,max(al[:,0].max(),hx)+.03);bz=(al[:,2].min()-.035,al[:,2].max()+.025);print('plinth',bx,bz)
def rough(lo,hi,r=.004,a=.0005): # cast surfaces are never dead flat, and flat ones break up when the mesh is reduced
    from scipy import ndimage as nd;m=box(lo,hi,r).refine_to_length(min(.012,(hi[0]-lo[0])/5)).to_mesh64();v=np.array(m.vert_properties)[:,:3];rg=np.random.default_rng(3);N=nd.gaussian_filter(rg.normal(size=(64,64,64,3)),(1.5,1.5,1.5,0));N/=N.std();u=((v-v.min(0))/.02).T;v=v+a*np.stack([nd.map_coordinates(N[...,k],u,order=1,mode='wrap') for k in range(3)],1);return M(v,np.array(m.tri_verts))
bx=(bx[0]-.055,bx[1]+.03);bz=(bz[0]-.02,bz[1]+.02) # as wide beside the feet as in the garden in 1925
P=[M(A,AF),M(K,KF),rough((bx[0],FL-.12,bz[0]),(bx[1],FL,bz[1])),rough((q[:,0].min()-.045,FL-.01,q[:,2].min()-.018),(q[:,0].max()+.01,BT,q[:,2].max()+.018),.002,.0003)]
if hy-FL>.012:P.append(rough((hx-.012,FL-.01,hz-.012),(hx+.012,hy+.012,hz+.012),.003,.0004))
print([p.status() for p in P],[p.volume() for p in P]);U=m3.Manifold.batch_boolean(P,m3.OpType.Add);c=U.decompose();c.sort(key=lambda p:-p.volume());print('parts',[round(p.volume()*1e6,1) for p in c[:5]]);m=c[0].to_mesh64()
np.savez(sys.argv[3],v=np.array(m.vert_properties)[:,:3],f=np.array(m.tri_verts).astype('i4'));v=np.array(m.vert_properties);print('height',np.ptp(v[:,1]),len(v))
