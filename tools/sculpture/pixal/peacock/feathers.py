"""feathers.py in.npz out.npz : overlapping pointed feathers down the whole train. Length, width and run are read from the print, where single ones can be made out along the edge and the middle; the exact place of each is inferred"""
import sys,numpy as np,trimesh;from scipy.spatial import cKDTree;from solid import fair
z=np.load(sys.argv[1]);v=z['v'].astype(float);F=z['f'];P=np.load('o/cams.npz')['a'];sm=lambda a:(lambda a:a*a*(3-2*a))(np.clip(a,0,1))
u=np.array([.93,0,-.36]);u/=np.linalg.norm(u);t=v@u;y=v[:,1];lim=np.interp(y,[1.0,1.1,1.4,1.7,1.9,2.0],[.0,.03,.15,.28,.40,.46])
T=sm((lim-t)/.012)*sm((y-.935)/.03)*sm((1.885-y+.5*(t-.3))/.06);print('train',int((T>.5).sum()))
v=fair(v,F,.004+.022*T);m=trimesh.Trimesh(v,F,process=False);n=np.array(m.vertex_normals)
# straight axis down the train
i=T>.8;c=np.array([v[i&(abs(y-a)<.02)].mean(0) for a in np.arange(1.0,1.8,.05)]);o=c.mean(0);g=np.linalg.svd(c-o)[2][0];g*=-np.sign(g[1]);print('axis',g.round(2))
s=(v-o)@g;s0,s1=s[i].min(),s[i].max();apex=o+g*(s0-.75);rng=np.random.default_rng(11);h=np.zeros(len(v));w=np.where(T>.02)[0];V,Nn=v[w],n[w];tree=cKDTree(V);H=np.zeros(len(w));f_=np.clip((s[w]-s0)/(s1-s0),0,1)
flow=V-apex;flow/=np.linalg.norm(flow,axis=1)[:,None];flow-=(flow*Nn).sum(1)[:,None]*Nn;flow/=np.linalg.norm(flow,axis=1)[:,None]+1e-9
free=np.ones(len(w),bool);count=0
for c in rng.permutation(len(w)):
    if not free[c]:continue
    f=f_[c];k=.95+.65*f;count+=1;D=flow[c];X=np.cross(Nn[c],D);j=np.array(tree.query_ball_point(V[c],.165*k));d=V[j]-V[c];ok=(np.abs(d@Nn[c])<.035)&(Nn[j]@Nn[c]>.2);j=j[ok];d=d[ok];a_,x_=d@D,d@X
    free[j[(a_/(.044*k))**2+(x_/(.024*k))**2<1]]=False
    le=rng.uniform(-.2,.2);l=.125*k*rng.uniform(.8,1.3);wd=.0185*k*rng.uniform(.85,1.2);p=1+a_/l;x=x_-le*(a_+l*.5)+.10*(a_+l*.5)**2/l*rng.normal()*2 # c is the tip
    q=x/(wd*np.minimum(1,(np.clip(p,0,1)/.3+.05)**.6)*np.where(p>.4,(1-np.clip((p-.4)/.6,0,1)**2.2),1)+1e-5);k_=(p>0)&(p<1)&(np.abs(q)<1);p,q,x=p[k_],q[k_],x[k_]
    hh=(.0155*p+.0075*(1-q*q)+.0028*np.exp(-(x/.0022)**2)*(p<.92))*(1+.18*rng.normal())
    H[j[k_]]=np.maximum(H[j[k_]],hh)
print('feathers',count)
h[w]=H-.008;v=v+n*(h*T)[:,None];v=fair(v,F,.0042+0*T);np.savez(sys.argv[2],v=v,f=F)
