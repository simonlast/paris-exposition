"""head and body melted into one solid; above the box edge only the voxel skin, below it the body mesh itself"""
import numpy as np,trimesh,scipy.ndimage as nd
from scipy.spatial import cKDTree
from skimage import measure
J=np.load('h/join.npz');b=np.load('h/body.npz');h=.001
lo=np.array([-.46,.40,-.14]);hi=np.array([.24,.90,.38]);sh=np.ceil((hi-lo)/h).astype(int);print(sh)
def field(v,f,pad=.012):
    m=trimesh.Trimesh(v,f,process=False);I=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False);X,Y=np.meshgrid(lo[0]+(np.arange(sh[0])+.5)*h,lo[1]+(np.arange(sh[1])+.5)*h,indexing='ij')
    q=np.c_[X.ravel()+1e-6,Y.ravel()+1e-6,np.full(X.size,-3.)];l,r,t=I.intersects_location(q,np.tile([0,0,1.],(len(q),1)));sg=-np.sign(m.face_normals[t][:,2]);D=np.zeros((X.size,sh[2]+1),'i1')
    np.add.at(D,(r,np.clip(((l[:,2]-lo[2])/h).round().astype(int),0,sh[2])),sg.astype('i1'));ins=(np.cumsum(D,1,dtype='i2')[:,:-1]>0).reshape(sh);del D
    F=((nd.distance_transform_edt(~ins)-nd.distance_transform_edt(ins))*h).astype('f4');ix=np.argwhere(np.abs(F)<.0045);p=lo+(ix+.5)*h;n=m.vertex_normals;d,j=cKDTree(v).query(p,k=6,workers=4);e=np.zeros(len(p));u=1/(d+4e-4)**4;u/=u.sum(1,keepdims=True)
    for i in range(6):e+=u[:,i]*((p-v[j[:,i]])*n[j[:,i]]).sum(1)
    d=d[:,0];g=(d<.006)&((e*F[tuple(ix.T)]>0)|(np.abs(e)<.0015));F[tuple(ix[g].T)]=e[g];return nd.gaussian_filter(np.where(np.abs(F)<.006,nd.median_filter(F,3),F),.6)
FH=field(J['hv'],J['hf']);bv,bfs=trimesh.remesh.subdivide_loop(b['v'],b['f'],iterations=1);FB=field(bv,bfs)
S=lambda a,b_,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b_-a),0,1))
wh=S(-7.6,-5.4,J['ht'])*J['hn'];wb=S(-7.6,-5.4,J_bt:=J['bt'])*J['bn']
ix=np.argwhere(np.minimum(np.abs(FH),np.abs(FB))<.006);p=lo+(ix+.5)*h
pts=np.vstack([J['hv'][::3][J['ht'][::3]>-8.2],b['v'][J['bt']<-5.2],b['v'][(J['bt']>=-5.2)&~J['bn']]]);ww=np.r_[wh[::3][J['ht'][::3]>-8.2],wb[J['bt']<-5.2],np.zeros(((J['bt']>=-5.2)&~J['bn']).sum())]
d,j=cKDTree(pts).query(p,k=8,workers=4);u=1/(d+.002)**2;w=(ww[j]*u).sum(1)/u.sum(1)
Wt=np.zeros(sh,'f4');near=np.zeros(sh,'f4');Wt[tuple(ix.T)]=w;near[tuple(ix.T)]=1
Wt=nd.gaussian_filter(Wt,2.5)/np.maximum(nd.gaussian_filter(near,2.5),1e-3)
far=near<.5;hb=nd.uniform_filter(near,3)
G=FB*(1-Wt)+FH*Wt;G[far]=np.where(Wt[far]>.5,FH[far],FB[far]) 
band=np.exp(-((Wt-.5)/.42)**4);G=G*(1-band)+nd.gaussian_filter(G,2.2)*band
v,f,_,_=measure.marching_cubes(np.clip(G,-.02,.02),0);v=v*h+lo+.5*h
v=v.astype('f8');m=trimesh.Trimesh(v,f,process=False);v=np.array(m.vertices)
cc=trimesh.graph.connected_components(m.edges,nodes=np.arange(len(v)),min_len=2000);print('pieces',[len(q) for q in cc][:6]);k=np.zeros(len(v),bool);k[max(cc,key=len)]=1
f=f[k[f].all(1)&(v[:,1][f]>.425).all(1)];
bo=(b['v'][:,1]<.4305)
bf=b['f'][bo[b['f']].any(1)]
np.savez('h/all.npz',v=np.vstack([v,b['v']]).astype('f4'),f=np.vstack([f,bf+len(v)]));print(len(f),len(bf))
