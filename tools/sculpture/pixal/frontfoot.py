"""frontfoot.py her.npz legA.npz out.npz : her front foot. An adult foot (Anny, Apache 2.0) is laid on the 1937 photograph: heel, ankle bone, ball and the tips of all five toes on their pixels, the toes flat on the plinth and bent at the ball because her heel is lifted; it runs into her own shin"""
import sys;HER,LEG,OUT=sys.argv[1:4];sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
import numpy as np,trimesh,manifold3d as m3,fitmask as FM;from scipy import ndimage as nd;from scipy.optimize import least_squares;from scipy.spatial.transform import Rotation as Ro;from scipy.spatial import cKDTree;from skimage.measure import marching_cubes
P=FM.Z['P_m1937'];Z=np.load(LEG);nn=lambda x:x/np.linalg.norm(x);sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1));px=lambda x:(lambda q:q[:,:2]/q[:,2:])(np.c_[x,np.ones(len(x))]@P.T);FL=-1.043
an=Z['ankle'];F0=lambda p:np.c_[-(p[:,1]-an[1]),p[:,2]-an[2],an[0]-p[:,0]] # forward, up, outward; from the ankle
v0,f0=trimesh.remesh.subdivide_loop(Z['v'].astype(float),Z['f'],3);v=F0(v0);j=lambda n:F0(Z[n][None])[0];zb=v[:,1].min();low=v[:,1]<zb+.05
tips=[];pads=[]
for k in range(1,6):
    a=j(f'toe{k}-1_R');s=low&(np.abs(v[:,2]-j(f'toe{k}-2_R')[2])<.008);i=np.where(s)[0];tips.append(v[i[v[i,0].argmax()]]);pads.append(v[i[np.argmin(v[i,1]+9*(v[i,0]<v[i,0].max()-.022))]])
tips,pads=np.array(tips),np.array(pads);hb=v[np.where(low)[0][v[low,0].argmin()]];i=np.where((v[:,0]<hb[0]+.035)&(np.abs(v[:,2]-hb[2])<.01))[0];hu=v[i[v[i,1].argmin()]]
i=np.where((np.abs(v[:,1]-.0)<.03)&(np.abs(v[:,0])<.03))[0];mb=v[i[v[i,2].argmin()]];m1,m5=j('toe1-1_R'),j('toe5-1_R');bl=np.array([m1[0]-.004,zb,m1[2]-.012])
ht=nn((m5-m1)*[1,0,1]);hn=nn(np.cross(ht,[0,1.,0]));hn*=np.sign(hn[0]);hp=(m1+m5)/2;print('donor length',tips[:,0].max()-hb[0])
def bend(p,ph,cu=0.):
    t=(p-hp)@hn;k=sm((t+.010)/.022)*ph;y=p-hp;ax=ht*np.sign(np.cross(ht,hn)[1]);r=Ro.from_rotvec(ax*k[:,None]);return hp+r.apply(y)*1.0
def X(x,p):return Ro.from_rotvec(x[:3]).apply(bend(p,x[7])*x[6]*np.array([1,x[9],x[8]]))+x[3:6]
LM=np.vstack([tips,hb,hu,mb,bl]);PX=np.array([[616,1382],[592,1383.5],[571,1384],[554,1381],[544,1374],[733,1307.5],[722,1328],[676,1302],[637,1385.]]);W=np.array([2,3,5,8,14,1.5,2,2,3.])
def res(x):
    q=X(x,LM);pd=X(x,pads);b=X(x,bl[None])[0];a=x[3:6]
    return np.r_[((px(q)-PX)/W[:,None]).ravel(),(pd[:,1]-FL)/.0015,(b[1]-FL)/.002,(x[6]-1.15)/.03,(x[8]-1)/.025,(x[9]-1)/.06,(a[[0,2]]-[-.20,.165])/.01,(x[7]-.5)/.2]
best=None
for yaw in(-60,-90,-120):
    for pit in(-20,-45):
        # donor axes forward,up,medial -> world
        a=np.radians(yaw);f=np.array([np.sin(a),0,np.cos(a)]);u=np.array([0,1.,0]);md=np.cross(f,u);R=Ro.from_matrix(np.stack([f,u,md],1));R=Ro.from_rotvec(md*np.radians(pit))*R
        s=least_squares(res,np.r_[R.as_rotvec(),-.21,-.93,.18,1.12,.5,1,1],loss='linear',max_nfev=300);best=s if best is None or s.cost<best.cost else best;print(yaw,pit,round(s.cost,1))
x=best.x;print('scale',x[6:10].round(3),'heel',X(x,hu[None]).round(3),'toes bent',np.degrees(x[7]).round(),'ankle',x[3:6].round(3),'px off',(px(X(x,LM))-PX).round(1).tolist(),'pads mm',((X(x,pads)[:,1]-FL)*1000).round(1),'length',x[6]*(tips[:,0].max()-hb[0]))
# above the ankle it turns onto her own shin
z=np.load(HER);V=z['v'].astype(float);F_=z['f'];M=trimesh.Trimesh(V,F_,process=False)
def ring(y):s=V[(np.abs(V[:,1]-y)<.005)&(V[:,0]<-.13)&(V[:,2]<.4)];return np.array([(s[:,0].min()+s[:,0].max())/2,y,(s[:,2].min()+s[:,2].max())/2])
A=x[3:6];K=ring(-.70);R=Ro.from_rotvec(x[:3]);shin=nn(R.apply(F0(Z['knee'][None])[0]));to=nn(K-A);ax=np.cross(shin,to);sn=np.linalg.norm(ax);ax/=sn;th=np.arctan2(sn,shin@to);Y=X(x,v);up=v[:,1];k=sm((up+.012)/.07);Y=A+Ro.from_rotvec(ax*(th*k)[:,None]).apply(Y-A);print('ankle bent',np.degrees(th).round())
# what turn and size leave over: every landmark and both traced edges of foot and shin go sideways onto their pixels (the sculptor spreads her toes wider than a living foot), evenly over the skin between them; depth stays
from scipy.interpolate import RBFInterpolator as RB
mm=.0014326;cr=nn(np.cross(P[2,:3],[0,1.,0]));cr*=np.sign((px(A[None]+cr*.01)-px(A[None]))[0,0]);iL=cKDTree(v).query(LM)[1];Q=px(Y);S0=[];S1=[]
for n,i in enumerate(iL):S0.append(v[i]);S1.append([(PX[n,0]-Q[i,0])*mm,-(PX[n,1]-Q[i,1])*mm if n in(5,6,7) else 0])
for k in range(5):S0.append(j(f'toe{k+1}-1_R'));S1.append([S1[k][0]*.55+.45*S1[8][0]*(k<2),0])
for q,sg in(((655,1257.5),-1),((657,1240),-1),((643,1276),-1),((630,1295),-1),((615,1319),-1),((600,1340),-1),((724,1267.5),1),((724,1240),1),((723,1254),1),((727,1285),1),((671,1348),1),((660,1360),1),((650,1370),1)):
    i=np.where((np.abs(Q[:,1]-q[1])<2)&(up<.19))[0];i=i[(sg*Q[i,0]).argmax()];S0.append(v[i]);S1.append([(q[0]-Q[i,0])*mm,0])
S0,S1=np.array(S0),np.array(S1);print('to the edges, mm',(S1[:,0]*1000).round());w=RB(S0,S1,kernel='thin_plate_spline',smoothing=2e-6)(v);Y=Y+cr*w[:,:1]+np.c_[0*w[:,0],w[:,1],0*w[:,0]]
dy=np.array([FL-Y[np.linalg.norm(v-p,axis=1)<.012,1].min() for p in pads]);Y[:,1]+=RB(np.vstack([pads,bl,LM[5:8]]),np.r_[dy,0,0,0,0],kernel='thin_plate_spline',smoothing=1e-6)(v)
m=trimesh.Trimesh(Y,f0,process=True);e=m.edges[trimesh.grouping.group_rows(m.edges_sorted,require_count=1)];ci=len(m.vertices);m=trimesh.Trimesh(np.r_[m.vertices,[m.vertices[np.unique(e)].mean(0)]],np.r_[m.faces,np.c_[e[:,1],e[:,0],np.full(len(e),ci)]],process=False);m.invert() if m.volume<0 else None;print('closed',m.is_watertight)
h=.0016;lo=np.array([-.52,-1.075,.02]);hi=np.array([-.02,-.50,.46]);n_=tuple(np.ceil((hi-lo)/h).astype(int));AX=[lo[i]+np.arange(n_[i])*h for i in range(3)];g=np.stack(np.meshgrid(*AX,indexing='ij'),-1).reshape(-1,3)
def field(v,f):
    t=trimesh.Trimesh(v,f,process=False);o=np.stack(np.meshgrid(AX[0],AX[1],indexing='ij'),-1).reshape(-1,2);o=np.c_[o+1e-5,np.full(len(o),-3.)];l,r,_=trimesh.ray.ray_pyembree.RayMeshIntersector(t,scale_to_box=False).intersects_location(o,np.tile([0,0,1.],(len(o),1)),multiple_hits=True);vol=np.zeros((len(o),n_[2]+1),'i4');np.add.at(vol,(r,np.clip(np.ceil((l[:,2]-AX[2][0])/h).astype(int),0,n_[2])),1);b=(np.cumsum(vol,1)[:,:n_[2]]%2).astype(bool).reshape(n_);E=nd.distance_transform_edt;D=((E(~b)-E(b))*h).astype('f4').ravel()
    k=((v>lo-.02)&(v<hi+.02)).all(1);f=f[k[f].all(1)];s,_=trimesh.sample.sample_surface(trimesh.Trimesh(v,f,process=False),500000,seed=1);k=np.where(np.abs(D)<.004)[0];d,_=cKDTree(s).query(g[k],workers=-1);D[k]=np.where(d<.005,d*np.sign(D[k]),D[k]);return D
D0=field(V,F_);DF=field(m.vertices,m.faces)
# the inner ankle bone, a clear round knob in the photograph at pixel 675, 1302
su=lambda a,b,k:(lambda h_:b*(1-h_)+a*h_-k*h_*(1-h_))(np.clip(.5+.5*(b-a)/k,0,1));q=px(m.vertices);i=np.where(np.linalg.norm(q-[675,1302],axis=1)<2.5)[0];C=-np.linalg.inv(P[:,:3])@P[:,3];i=i[np.argmin(np.linalg.norm(m.vertices[i]-C,axis=1))];kn=m.vertices[i]-m.vertex_normals[i]*.0135;DF=su(DF,np.linalg.norm((g-kn)*[1,.85,1],axis=1)-.018,.016);al=(g-A)@to
mine=1.
sh=cr*(.0115*sm((-.605-g[:,1])/.13))[:,None];D1=nd.map_coordinates(D0.reshape(n_),((g+sh-lo)/h).T,order=1,mode='nearest') # her lower shin 8 pixels to the left, onto both its edges
m_=m.vertices;print('heel reaches x',m_[(m_[:,1]<-.98),0].max().round(4));k=sm((al-.035)/.09);D=DF*(1-k)+D1*k;w=(sm((.075-np.abs(al-.07))/.03)*1.).reshape(n_);bd=D.reshape(n_).astype('f4');w=np.maximum(w,0);bd=bd*(1-(k_:=(sm((al-.03)/.04)*sm((-.60-g[:,1])/.05)).reshape(n_)))+nd.gaussian_filter(bd,3)*k_;D=(bd*(1-w)+nd.gaussian_filter(bd,6)*w).ravel();D=D0*(1-mine)+D*mine
S=nd.gaussian_filter(D.reshape(n_).astype('f4'),.7);v2,f2,_,_=marching_cubes(np.pad(S,1,constant_values=.05),0);nm=trimesh.Trimesh((v2-1)*h+lo,f2,process=False);nm.invert() if nm.volume<0 else None
Mf=lambda v,f:m3.Manifold(m3.Mesh64(np.asarray(v,float),np.asarray(f).astype('u8')));b1=np.array([-.034,hi[1]-.08,hi[2]-.006]);cb=lambda p,q:m3.Manifold.cube(tuple(np.subtract(q,p))).translate(tuple(p));l0=lo+.006
box=cb(l0,[-.119,-.984,b1[2]])+cb([l0[0],-.986,l0[2]],[-.104,-.79,b1[2]])+cb([l0[0],-.80,l0[2]],b1).trim_by_plane((-.7071,0,-.7071),-.125*.7071) # her other leg and foot stay outside
r=((Mf(V,F_)-box)+(Mf(nm.vertices,nm.faces)^box)).simplify(2e-5);c=r.decompose();c.sort(key=lambda p:-p.volume());print('parts',[round(p.volume()*1e6,1) for p in c[:4]]);o=c[0].to_mesh64();y=np.array(o.vert_properties)[:,:3];F9=np.array(o.tri_verts).astype('i4')
import scipy.sparse as ss;e=trimesh.Trimesh(y,F9,process=False).edges_unique;A_=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(y),)*2).tocsr();A_=ss.diags(1/np.maximum(np.asarray(A_.sum(1)).ravel(),1))@A_
wl=sm((.11-np.abs(y[:,1]+.635))/.08)*(y[:,0]+y[:,2]<.125)
for i in range(90):y=y+(A_@y-y)*(wl*.5)[:,None]
np.savez(OUT,v=y,f=F9)
