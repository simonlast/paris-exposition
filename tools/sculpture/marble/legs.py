"""legs.py: feet turned at the ankle onto the photograph's marks, right knee back behind the child. h/all.npz -> h/legs.npz"""
import sys,json,numpy as np,trimesh,torch
sys.path.insert(0,'/home/user/paris-exposition/tools/sculpture/body')
from person import *
from cam import C,FP,HX,HY,S,OX,OY
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as Rt
from scipy.optimize import least_squares
from scipy.interpolate import PchipInterpolator
z=np.load('h/all.npz');v=z['v'].astype('f8');f=z['f'];P=np.load('pose.npz');w=Person('woman');J=lambda n:P['b'][bone[w.joint[n]]]
def px(p):q=p-C;return np.c_[((HX+q[:,0]/-q[:,2]*FP)-OX)/S,((HY-q[:,1]/-q[:,2]*FP)-OY)/S]
def ray(p):r=np.array([(OX+p[0]*S-HX)/FP,-(OY+p[1]*S-HY)/FP,-1]);return r/np.linalg.norm(r)
M=trimesh.Trimesh(v,f,process=False);I=trimesh.ray.ray_pyembree.RayMeshIntersector(M,scale_to_box=False)
def pick(p):l,_,_=I.intersects_location(C[None],ray(p)[None],multiple_hits=False);assert len(l),p;return l[0]
near=cKDTree(P['v']).query(v,k=6)
def region(*n):r=np.isin(np.arange(len(P['v'])),w.part(*n)).astype(float);u=1/(near[0]+.004)**2;return (r[near[1]]*u).sum(1)/u.sum(1)
sdL=(w.rest[near[1][:,0],0]>0);print('left is +x',w.rest[w.point['toe.L'],0]>0)
step=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1))
FEET={'R':dict(a=[(560,1374),(549,1340),(545,1360),(717,1312),(700,1338),(661,1284)],b=[(616,1381),(546,1371),(573,1381),(731,1308),(712,1326),(644,1283)],w=[1,1,1,1,1,.6]),
      'L':dict(a=[(856,1376),(926,1362),(952,1310),(957,1335)],b=[(803,1384),(868,1385),(941,1310),(936,1327)],w=[.4,.4,1,1])}
FL=-1.05
for s,m in FEET.items():
    A=np.array([pick(p) for p in m['a']]);B=np.array(m['b'],float);W=np.array(m['w'])[:,None];c=J('ankle.'+s);k=J('knee.'+s)
    go=lambda x,p:c+(Rt.from_rotvec(x[:3]).apply(p-c))*np.exp(x[6])+x[3:6]
    toes=[0,1,2] if s=='R' else [0,1]
    def err(x):q=go(x,A);return np.r_[((px(q)-B)/4*W).ravel(),(q[toes,1]-FL)/.006,x[:3]*.8,x[3:6]/.03,x[6]/.05]
    r=least_squares(err,np.zeros(7));x=r.x;print(s,'turn',(x[:3]*57.3).round(1),'move',x[3:6].round(3),'size',np.exp(x[6]).round(3));print((px(go(x,A))-B).round(1).tolist())
    ax=(k-c)/np.linalg.norm(k-c);t=(v-c)@ax
    side=sdL==(s=='L')
    a=step(.13,-.03,t)*side*(t<.45);mv=step(.40,-.02,t)*side*(t<.45)*(v[:,1]<-.4);i=np.where(mv>0)[0]
    q=v[i]-c;Rw=Rt.from_rotvec(x[:3]*a[i,None]);v[i]=c+Rw.apply(q)*np.exp(x[6]*a[i,None])+x[3:6]*mv[i,None]
    # the last centimetre: slid across the picture, depth kept, fading out within a hand's width
    Q=px(v);Aq=px(go(x,A));sg=34.;K=lambda a,b:np.exp(-((a[:,None]-b[None])**2).sum(-1)/(2*sg**2));co=np.linalg.solve(K(Aq,Aq)+.12*np.eye(len(Aq)),(B-Aq)*np.minimum(W*1.2,1));i=np.where(side&(t<.25))[0]
    D=K(Q[i],Aq)@co*step(.25,.08,t[i])[:,None];print('left over',np.abs(K(Aq,Aq)@co-(B-Aq)).max().round(1));dz=C[2]-v[i,2];v[i,0]+=D[:,0]*S/FP*dz;v[i,1]-=D[:,1]*S/FP*dz
# her standing foot: turned on towards the picture's left and slimmer across, toes and heel on the photograph
M=trimesh.Trimesh(v,f,process=False);I=trimesh.ray.ray_pyembree.RayMeshIntersector(M,scale_to_box=False)
Qf=px(v);ft=~sdL&(v[:,1]<-.8);print('foot in the picture',np.percentile(Qf[ft],[0,2,98,100],0).round().tolist())
def near_(p):
    d=np.where(ft,np.linalg.norm(Qf-p,axis=1),1e9);k=np.where(d<max(7,d.min()+3))[0];return v[k[v[k,2].argmax()]]
A=np.array([near_(p) for p in [(668,1374),(572,1366),(716,1304),(622,1372)]]);B=np.array([(631,1383),(546,1373),(729,1303),(590,1380)],float);c=J('ankle.R').copy();k=J('knee.R');ax=(k-c)/np.linalg.norm(k-c)
c=c+(A[2]-c)*np.array([.5,0,.5]);fd=(A[0]+A[1])/2-A[2];fd[1]=0;fd/=np.linalg.norm(fd);lat=np.array([fd[2],0,-fd[0]])
def turn(x,p,a=1.):
    q=p-c;q=q+np.outer(q@lat,lat)*((np.exp(x[4])-1)*a if np.isscalar(a) else ((np.exp(x[4])-1)*a)[:,None]);return c+Rt.from_rotvec(np.outer(np.broadcast_to(a,len(p)),x[:3])).apply(q)+np.outer(np.broadcast_to(a,len(p)),[x[3],x[5],x[6]])
r=least_squares(lambda x:np.r_[((px(turn(x,A))-B)/3).ravel(),(turn(x,A)[:,1]-A[:,1])/.004,x[:3]*np.array([4,.3,4]),x[3]/.01,(x[4]+.16)/.05,x[5:]/.01],np.zeros(7));x=r.x
print('foot R turn',(x[:3]*57.3).round(1),'width',np.exp(x[4]).round(2),'move',x[[3,5,6]].round(3),(px(turn(x,A))-B).round(1).tolist())
t=(v-c)@ax;i=np.where(~sdL&(t<.24)&(v[:,1]<-.65))[0];v[i]=turn(x,v[i],step(.17,.02,t[i]));v[i,0]-=24*S/FP*(C[2]-v[i,2])*step(.22,.0,t[i])
# right knee back along the camera's rays
kb=PchipInterpolator([-1.2,-.90,-.7,-.46,-.25,-.02,.1,1],[0,0,-.04,-.075,-.045,0,0,0]);rg=region('upperleg01.R','upperleg02.R','lowerleg01.R','lowerleg02.R','foot.R')
E=M.edges_unique;import scipy.sparse as sp
n=len(v);G=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr();G=sp.diags(1/np.maximum(np.asarray(G.sum(1)).ravel(),1))@G
for _ in range(60):rg=G@rg
q=v-C;v=v+q*(kb(v[:,1])*np.clip(rg,0,1)/q[:,2])[:,None]
# leg edges row by row: (row, ours left, photo left, ours right, photo right)
def rows(v,m,T,lo,hi):
    T=np.array(T,float);Q=px(v[m]);y=Q[:,1];r=np.arange(T[0,0]-150,T[-1,0]+150);tb=[nd.gaussian_filter1d(np.interp(r,T[:,0],T[:,k]),24) for k in range(1,5)];g=[np.interp(y,r,t) for t in tb];t=np.clip((Q[:,0]-g[0])/(g[2]-g[0]),0,1);t=t*t*(3-2*t);d=(1-t)*(g[1]-g[0])+t*(g[3]-g[2])
    d*=step(lo,lo+130,y)*step(hi+40,hi-20,y);e=np.zeros(len(v));e[m]=d
    for _ in range(80):e=G@e
    v[:,0]+=e*S/FP*(C[2]-v[:,2])
import scipy.ndimage as nd
low=(v[:,1]<-.35);x_=lambda t:530+t/2.2
rows(v,low&~sdL,[(900,x_(345),x_(300),x_(500),x_(460)),(950,x_(336),x_(302),x_(500),x_(475)),(1005,x_(318),x_(316),x_(490),x_(490)),(1060,x_(292),x_(312),x_(475),x_(490)),(1130,x_(282),x_(303),x_(455),x_(480)),(1180,x_(283),x_(292),x_(428),x_(462)),(1240,x_(262),x_(275),x_(386),x_(425)),(1280,x_(242),x_(242),x_(410),x_(432)),(1310,x_(200),x_(200),x_(440),x_(440))],800,1290)
rows(v,low&sdL,[(1100,800,797,900,897),(1200,860,853,918,912),(1240,870,860,932,923),(1320,870,861,951,942),(1400,850,848,951,948)],1080,1400)
# the thighs above: outer edges
np.savez('h/legs.npz',v=v,f=f)
