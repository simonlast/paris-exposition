# Even out lumps the shape model left on the arms: read each arm as distance from its
# axis, take the median over a patch, and put the surface back at that distance.
import numpy as np
from scipy import ndimage as nd
d=np.load('wz.npz');v=d['v'].astype(float).copy();f=d['f']
ss=lambda t,p,q:(lambda k:k*k*(3-2*k))(np.clip((t-p)/(q-p),0,1))
def arm(sel,y0,y1,out,win=13,near=.03,pc=30,ny=60,na=72,how=None):
    global v
    ys=np.linspace(y0-.02,y1+.02,40);c=[]
    for y in ys:
        q=v[sel&(abs(v[:,1]-y)<.006)];m=np.median(q,0)
        for _ in range(6): m=np.median(q[np.linalg.norm(q[:,[0,2]]-m[[0,2]],axis=1)<near],0)
        g=q[np.linalg.norm(q[:,[0,2]]-m[[0,2]],axis=1)<near];c.append((np.percentile(g,3,0)+np.percentile(g,97,0))/2)
    c=np.array(c);px=np.polyfit(ys,c[:,0],4);pz=np.polyfit(ys,c[:,2],4)
    i=np.where(sel&(v[:,1]>y0-.02)&(v[:,1]<y1+.02))[0];q=v[i];cx,cz=np.polyval(px,q[:,1]),np.polyval(pz,q[:,1]);X,Z=q[:,0]-cx,q[:,2]-cz;r=np.hypot(X,Z);a=np.arctan2(Z,X)
    k=r<out;i,q,X,Z,r,a,cx,cz=[w[k] for w in(i,q,X,Z,r,a,cx,cz)]
    gy=(q[:,1]-(y0-.02))/(y1-y0+.04)*(ny-1);ga=(a+np.pi)/(2*np.pi)*na
    # inner surface: lower percentile in each cell, so spurs do not count
    G=np.full((ny,na),np.nan);ii=np.clip(gy.round().astype(int),0,ny-1)*na+ga.round().astype(int)%na;o=np.argsort(ii);u,s=np.unique(ii[o],return_index=True)
    for uu,part in zip(u,np.split(r[o],s[1:])): G.flat[uu]=np.percentile(part,pc)
    w=np.isfinite(G);j=nd.distance_transform_edt(~np.hstack([w]*3),return_indices=True,return_distances=False);G=np.hstack([G]*3)[tuple(j)][:,na:2*na]
    G=np.hstack([G]*3);G=nd.median_filter(G,size=(win,win),mode='nearest')[:,na:2*na];G=nd.gaussian_filter(G,(1.6,2.0),mode=('nearest','wrap'))
    R=nd.map_coordinates(np.hstack([G]*3),[gy,ga+na],order=1,mode='nearest');b=np.clip((q[:,1]-y0+.0)/.02,0,1)*np.clip((y1-q[:,1])/.012,0,1);b=b*b*(3-2*b)
    if how=='lumps':
        e=np.zeros((ny,na));np.maximum.at(e,(np.clip(gy.round().astype(int),0,ny-1),ga.round().astype(int)%na),r-R)
        m=nd.gaussian_filter(nd.binary_dilation(np.hstack([e>.0016]*3),iterations=5).astype(float),2.2);w=np.clip(nd.map_coordinates(m,[gy,ga+na],order=1)*1.4,0,1);b=b*w*ss(q[:,1],-.03,-.018)
    elif how: b=b*how(q,np.degrees(a),r-R)
    n=r+(R-r)*b;v[i,0]=cx+X/r*n;v[i,2]=cz+Z/r*n;print(len(i),np.abs(n-r).max().round(3))
arm((v[:,0]<-.07)&(v[:,1]>.2),.275,.413,.05)
arm((v[:,0]<-.07)&(v[:,1]>.2),.39,.46,.09,win=9,how=lambda q,a,e:ss(a,-125,-95)*ss(-a,-30,0))
arm((v[:,0]>.07)&(v[:,1]>.2),.275,.437,.06)
for q_ in (-1,1): arm((v[:,0]*q_>.072)&(v[:,1]>.185),.205,.30,.055,win=13,how='lumps')
T=lambda:(abs(v[:,0])<.13)&(v[:,1]>-.16)&(v[:,1]<.17)
wart=lambda q,a,e:ss(e,.0008,.0022)*ss(q[:,1],-.03,-.02)
arm(T(),-.095,.08,.13,win=11,near=.12,pc=50,na=110,how='lumps')
# rough skin on the outer right hip
arm((v[:,0]<-.012)&(v[:,1]>-.2)&(v[:,1]<.03),-.165,.0,.1,win=9,near=.1,pc=50,na=90,how=lambda q,a,e:np.maximum(ss(a,95,120),ss(-a,125,150)))
import trimesh
t=trimesh.Trimesh(v,f,process=False);E=t.edges_unique;import scipy.sparse as sp
A=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(len(v),)*2).tocsr();A=sp.diags(1/np.maximum(A.sum(1).A1,1))@A
x,y=v[:,0],v[:,1];w=ss(y,-.42,-.38)*np.where(abs(x)<.062,1-ss(y,.185,.205),1)*np.where(x<0,1-ss(y,.405,.42),1-ss(y,.415,.43))
w*=1-.85*np.exp(-(((x+.021)**2+(y-.096)**2)/.012**2))*(v[:,2]>0)-.85*np.exp(-(((x-.031)**2+(y-.109)**2)/.012**2))*(v[:,2]>0)
w=np.clip(w,0,1)[:,None]
for _ in range(45):
    v+=.5*w*(A@v-v);v-=.515*w*(A@v-v)
np.savez('wz2.npz',v=v.astype('f4'),f=f)
