from fix_base import *
z=np.load(W+'mine.npz');V,F=z['v'].astype('f8'),z['f'];who=np.load(W+'who.npz')['who'];I=trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(V,F,process=False),scale_to_box=False)
t=np.radians(-60);e=np.radians(10);r=np.array([np.cos(t),0,-np.sin(t)]);d=np.array([np.sin(t)*np.cos(e),np.sin(e),np.cos(t)*np.cos(e)]);u=np.cross(d,r);c0=np.array([-.24,-.14,.33])
o=np.array([c0+r*((x-300)/2000)+u*((300-y)/2000)+d for x,y in((80,260),(80,380),(80,500),(95,130),(190,200),(60,320))]);l,i,_=I.intersects_location(o,np.tile(-d,(len(o),1)),multiple_hits=False);print(l.round(3))
D=KD(l).query(V,distance_upper_bound=.09)[0];on=(D<.09)&(who>=10)&(V[:,0]<-.2);f=F[on[F].all(1)];j=np.unique(f);nf=np.full(len(V),-1);nf[j]=np.arange(len(j));f=nf[f];A=graph(f,len(j));P=V[j].copy();w=(1-sm(.045,.08,D[j]))[:,None]
# not on the arm or hand
vn=trimesh.Trimesh(P,f,process=False)
for _ in range(300):P=P+(A@P-P)*w*.6;P=P-(A@P-P)*w*.585
print('moved mm',np.percentile(np.linalg.norm(P-V[j],axis=1),[50,99,100])*1000);V[j]=P;V=V.astype('f4');b=np.load(W+'v6.npz')['v'];t=np.where(np.abs(V-b).max(1)>1e-5)[0];np.savez_compressed(W+'moves-mine.npz',i=t.astype('u4'),p=V[t]);np.savez(W+'mine.npz',v=V,f=F);print(len(t))
