"""ground.py her him out : both on the bronze's own thin plinth, soles resting on it, with the small post the 1937 photograph shows under her lifted heel; one closed solid"""
import sys,numpy as np,trimesh,manifold3d as m3
from scipy.spatial import cKDTree as KD
a,b=[np.load(p) for p in sys.argv[1:3]];A,AF,K,KF=a['v'].astype(float),a['f'],b['v'].astype(float),b['f'];FL=-1.043
def seat(V,sel,name,top=.075,sink=.0018):
    i=np.where(sel&(V[:,1]<FL+top+.05))[0];lo=np.percentile(V[i,1],.3);t=np.clip((FL+top+.03-V[i,1])/top,0,1);t=t*t*(3-2*t);V[i,1]+=(FL-sink-lo)*t;print(name,'moved mm',(FL-sink-lo)*1000)
    low=V[i,1]<FL-sink;V[i[low],1]=FL-sink-(FL-sink-V[i[low],1])*.2 # soles flatten a little
s_=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1));hw=s_((A[:,0]+.10)/.12)*s_((-.68-A[:,1])/.22)*s_((.55-A[:,2])/.05);A[:,1]-=.034*hw # her lifted heel as low as in the 1937 print, 25 of its pixels
hx_=A[A[:,1]<-.99];print('her feet x',np.histogram(hx_[:,0],12))
R=A[:,0]<-.125;seat(A,R,'her right');seat(A,(~R)&(A[:,1]<-.9),'her left')
sg=lambda a,b:(lambda a,b:np.linalg.norm(K[:,[0,2]]-a-(((K[:,[0,2]]-a)@(b-a)/((b-a)@(b-a))).clip(0,1))[:,None]*(b-a),axis=1))(np.array(a),np.array(b))
z=np.where(sg([-.092,.352],[-.028,.462])<sg([-.112,.245],[-.066,.361]),1,0) # his two feet, heel to toe as himleg.py sets them
seat(K,z==1,'his right');
# his left heel is on a low slab: the 1937 print shows its front edge, its left corner and its height
BT=FL+.0325;q=np.array([[-.153,BT,.150],[-.010,BT,.258]]);print('block top over the plinth mm',(BT-FL)*1000)
M=lambda v,f:m3.Manifold(m3.Mesh64(v,f.astype('u8')))
def box(lo,hi,r=.004):
    lo,hi=np.array(lo),np.array(hi);c=(lo+hi)/2;bb=[m3.Manifold.cube(tuple(hi-lo-2*r*(1-np.eye(3)[i])),True) for i in range(3)];return m3.Manifold.batch_hull(bb).translate(tuple(c))
heel=A[(A[:,0]>-.02)&(A[:,1]<-.86)&(A[:,1]>-1.03)];hx=heel[:,0].max()-.017;h=heel[np.abs(heel[:,0]-hx)<.004];hz=(h[:,2].min()+h[:,2].max())/2;hy=h[np.abs(h[:,2]-hz)<.008][:,1].min();print('heel',hx,hy,hz)
al=np.vstack([A[A[:,1]<FL+.03],K[K[:,1]<FL+.03]]);bx=(al[:,0].min()-.035,max(al[:,0].max(),hx)+.03);bz=(al[:,2].min()-.035,al[:,2].max()+.025);print('plinth',bx,bz)
def rough(lo,hi,r=.002,a=.0003): # cast surfaces are never dead flat, and flat ones break up when the mesh is reduced
    from scipy import ndimage as nd;m=box(lo,hi,r).refine_to_length(min(.012,(hi[0]-lo[0])/5)).to_mesh64();v=np.array(m.vert_properties)[:,:3];rg=np.random.default_rng(3);N=nd.gaussian_filter(rg.normal(size=(64,64,64,3)),(1.5,1.5,1.5,0));N/=N.std();u=((v-v.min(0))/.02).T;v=v+a*np.stack([nd.map_coordinates(N[...,k],u,order=1,mode='wrap') for k in range(3)],1);return M(v,np.array(m.tri_verts))
bx=(bx[0]-.030,bx[1]-.008);bz=(bz[0]-.005,bz[1]+.005) # beside the feet as in the garden in 1925
P=[M(A,AF),M(K,KF),rough((bx[0],FL-.12,bz[0]),(bx[1],FL,bz[1]),.002),rough((q[0,0],FL-.01,q[0,2]),(q[1,0],BT,q[1,2]),.002,.0003)]
if hy-FL>.012:P.append(rough((hx-.012,FL-.01,hz-.012),(hx+.012,hy+.012,hz+.012),.003,.0004))
print([p.status() for p in P],[p.volume() for p in P]);U=m3.Manifold.batch_boolean(P,m3.OpType.Add);c=U.decompose();c.sort(key=lambda p:-p.volume());print('parts',[round(p.volume()*1e6,1) for p in c[:5]]);m=c[0].to_mesh64()
np.savez(sys.argv[3],v=np.array(m.vert_properties)[:,:3],f=np.array(m.tri_verts).astype('i4'));v=np.array(m.vert_properties);print('height',np.ptp(v[:,1]),len(v))
