"""emboss.py in.npz out.npz : recuts chosen places as heights seen from the plate's camera. The distance field is slid along the line of sight, so edges stay as sharp as its cells."""
import sys,cv2
from soften import *
from rays import *
from place import pj
from rl import *
K=8   # raster cells per plate pixel
def smooth(z,m,sg):
    a=nd.gaussian_filter(np.where(m,z,0),sg);b=nd.gaussian_filter(m.astype(float),sg);return a/np.maximum(b,1e-6)
def mesh(M): g=M.to_mesh();return np.asarray(g.vert_properties)[:,:3].astype(float),np.asarray(g.tri_verts)
def depths(M,x0,y0,x1,y1):
    S=Scan(*mesh(M));k=K//2;U,V=np.meshgrid(np.arange(x0,x1,1/k),np.arange(y0,y1,1/k));c=[ray(a,b)/(ray(a,b)@Fw) for a,b in((x0,y0),(x1,y0),(x0,y1))]
    d=c[0]+np.outer((U.ravel()-x0)/(x1-x0),c[1]-c[0])+np.outer((V.ravel()-y0)/(y1-y0),c[2]-c[0]);n=np.linalg.norm(d,axis=1);t,B,P=S.cast(np.tile(O,(len(d),1)),d/n[:,None]);z=np.where(t>=0,(P-O)@Fw,np.nan).reshape(U.shape)
    return cv2.resize(z.astype('f4'),None,fx=2,fy=2,interpolation=cv2.INTER_LINEAR)
def emboss(M,box,target,h=.0009,back=.03,pad=.004):
    x0,y0,x1,y1=box;Z=depths(M,*box);T,W=target(Z,x0,y0);dl=np.where(np.isfinite(Z)&(W>0),(T-np.nan_to_num(Z))*W,0)
    ok=np.isfinite(Z)&(W>0);dd=Z[ok];lo,hi=dd.min()-.02,np.percentile(dd,99)+back
    C=np.array([O+ray(u,v)*(d/(ray(u,v)@Fw)) for u in(x0,x1) for v in(y0,y1) for d in(lo,hi)]);LO,HI=C.min(0)-pad,C.max(0)+pad
    V,F=mesh(M);D,X,Y,Z_,h=field(V,F,LO,HI,h=h,reach=.012,N=1500000);G=np.stack(np.meshgrid(X,Y,Z_,indexing='ij'),-1);sh=G.shape[:3];P=G.reshape(-1,3);R=np.empty(len(P),'f4');ix=np.array([X[0],Y[0],Z_[0]])
    ref=np.where(np.isfinite(Z),Z,np.nanmax(Z)).astype('f4')
    for i in range(0,len(P),2000000):
        p=P[i:i+2000000];u=pj(world(s,p));a=np.clip((u[:,1]-y0)*K-.5,0,Z.shape[0]-1);b=np.clip((u[:,0]-x0)*K-.5,0,Z.shape[1]-1);dz=nd.map_coordinates(dl.astype('f4'),[a,b],order=1);r=nd.map_coordinates(ref,[a,b],order=1);d=(p-O)@Fw
        w=np.clip(1-(d-r-.012)/(back-.012),0,1);r_=(p-O)/d[:,None];q=p-r_*(dz*w)[:,None];R[i:i+2000000]=nd.map_coordinates(D,((q-ix)/h).T,order=1,mode='nearest')
    v,t,_,_=marching_cubes(np.pad(R.reshape(sh),1,constant_values=1.),0.);v=(v-1)*h+ix;B=m3.Manifold()
    for q in trimesh.Trimesh(v,t).split(only_watertight=True):
        if len(q.faces)<2500: continue
        if q.volume<0:q.invert()
        B=B+man(q.vertices,q.faces)
    bx=m3.Manifold.cube((HI-LO-.002).tolist()).translate((LO+.001).tolist());big=m3.Manifold.cube((HI-LO).tolist()).translate(LO.tolist());N=(M-bx)+(B^big);print('embossed',np.abs(dl).max().round(4),N.status(),N.num_tri(),flush=True);return N
def poly(shape,x0,y0,p):
    m=np.zeros(shape,'u1');cv2.fillPoly(m,[((np.array(p,float)-[x0,y0])*K).round().astype(int)],1);return m
def line(shape,x0,y0,p,w):
    m=np.ones(shape,'u1');cv2.polylines(m,[((np.array(p,float)-[x0,y0])*K).round().astype(int)],False,0,1,cv2.LINE_8);d=cv2.distanceTransform(m,cv2.DIST_L2,5)/K;return np.exp(-(d/w)**2)
from scipy.interpolate import PchipInterpolator,CubicSpline
def band(Z,x0,y0):
    sh=Z.shape;y,x=np.mgrid[:sh[0],:sh[1]].astype(float);x=x/K+x0;y=y/K+y0
    up=CubicSpline([556,566,578,590,605,620,635,652],[845,838.5,833.5,832,835,840.5,848,861]);dn=CubicSpline([556,566,580,595,610,625,638,652],[853,850.5,849.5,853,859,866,874,884])
    a,b=up(x),dn(x);t=(y-a)/(b-a);m=(t>-.12)&(t<1.12)&np.isfinite(Z)
    base=smooth(np.nan_to_num(Z,nan=2.),np.isfinite(Z)&(t>.05)&(t<.95),4*K);w=np.clip((x-558)/6,0,1)*np.clip((650-x)/5,0,1)*np.clip((t+.12)/.07,0,1)*np.clip((1.12-t)/.07,0,1)
    n=5.2;ph=n*t+.42*np.sin(2*np.pi*(x+.25*(y-845))/13.5);str_=np.abs(np.cos(np.pi*ph))   # rounded strands, sharp furrows
    inside=np.clip(t,0,1);bul=np.sqrt(np.clip(1-(2*inside-1)**2,0,1));edge=np.exp(-((t+.03)/.06)**2)+np.exp(-((t-1.03)/.06)**2)
    T=base+.0010-.0052*bul-.0021*(str_-.5)*bul**.5+.0032*edge;return T,w*m
def curl(Z,x0,y0):   # the lock before her ear, a drop that ends in a point
    sh=Z.shape;f=np.isfinite(Z);m=poly(sh,x0,y0,[(553.5,850),(555,846.5),(559,845.5),(564,848),(566,850.5),(563.5,855),(560.5,861),(558,863.5),(555,860.5),(553.2,855)]);d=cv2.distanceTransform(m,cv2.DIST_L2,5)/K
    base=smooth(np.nan_to_num(Z,nan=2.),f,4*K);g=line(sh,x0,y0,[(561.5,848.5),(559.5,854),(558,861)],.7)+line(sh,x0,y0,[(557.5,847.5),(556,853),(556.5,860)],.7)
    T=base-.0042*np.sqrt(np.clip(d/4.5,0,1))+.0009*g+.0010*np.exp(-((nd.distance_transform_edt(m==0)/K-.6)/.8)**2)*(m==0);o=nd.distance_transform_edt(m==0)/K;return T,np.clip((3-o)/2,0,1)*f
def cloth(Z,x0,y0):
    sh=Z.shape;f=np.isfinite(Z);area=poly(sh,x0,y0,[(638,1112),(683,1116),(692,1165),(698,1215),(700,1256),(645,1258),(641,1180),(639,1140)])>0
    rim=f&~area;I=np.nan_to_num(Z,nan=2.);g=cv2.resize(I.astype('f4'),None,fx=1/8,fy=1/8,interpolation=cv2.INTER_AREA);gm=cv2.resize(area.astype('u1'),(g.shape[1],g.shape[0]),interpolation=cv2.INTER_NEAREST)>0
    q=g.copy();q[gm]=g[~gm].mean()
    for _ in range(4000): q2=(np.roll(q,1,0)+np.roll(q,-1,0)+np.roll(q,1,1)+np.roll(q,-1,1))/4;q=np.where(gm,q2,g)
    B=cv2.resize(q,(sh[1],sh[0]),interpolation=cv2.INTER_CUBIC);L=np.zeros(sh)
    def panel(p,hem,h0,lift,reach):   # a pleat leans out toward its hem, then drops to the one beneath
        q=np.ones(sh,'u1');cv2.polylines(q,[((np.array(hem,float)-[x0,y0])*K).round().astype(int)],False,0,1);d=cv2.distanceTransform(q,cv2.DIST_L2,5)/K;m=poly(sh,x0,y0,p)>0;L[m]=(h0+lift*np.exp(-(d/reach)**1.3))[m]
    H1,H2,H3,H4=[(680,1131),(660,1139),(647.5,1147)],[(648,1151),(662,1155),(684,1167)],[(684,1168),(672,1186),(664,1190),(656.5,1201)],[(677.5,1222),(666,1228),(657.5,1241)]
    panel([(655,1196),(672,1182),(674,1200),(677.5,1222),(666,1228),(657,1241),(656,1215)],H4,.0005,.0085,13)
    panel([(648,1146),(652,1153),(684,1167),(672,1187),(664,1190),(656.5,1201),(655,1180)],H3,.0020,.0095,11)
    panel([(679,1130),(687,1160),(684,1168),(664,1156),(649,1151),(648,1146)],H2,.0045,.0080,8)
    panel([(640,1112),(684,1118),(680,1131),(660,1139),(647.5,1147),(643,1130)],H1,.0065,.0085,9)
    top=poly(sh,x0,y0,[(621,1060),(684,1060),(684.5,1122),(664,1116),(645,1117.5),(634,1112),(621,1107)])>0
    L=nd.gaussian_filter(L,.35*K);G=0
    for p in([(622,1107),(634,1112),(645,1117.5),(662,1116),(684,1122.5)],[(680,1131),(660,1139),(647.5,1147)],[(648,1151),(662,1155),(684,1167)],[(684,1168),(672,1186),(664,1190),(656.5,1201)],[(677.5,1222),(666,1228),(657.5,1241)]): G=G+.0016*line(sh,x0,y0,p,.7)
    for p in([(652,1155),(655,1180),(656.5,1215),(657,1250)],[(672,1187),(674.5,1205),(677.5,1222)]): G=G+.0010*line(sh,x0,y0,p,.9)
    W=np.clip(cv2.distanceTransform(area.astype('u1'),cv2.DIST_L2,5)/K/5,0,1);W=W*W*(3-2*W);W=W*np.clip((1256-(np.arange(sh[0])[:,None]/K+y0))/16,0,1);T=np.where(area,B-L,I)+G;T=T-np.where(top,0,0);W=np.where(G>.0002,np.maximum(W,1),W)
    return T,W*f
def legs(Z,x0,y0):   # one clean line between the thighs
    sh=Z.shape;f=np.isfinite(Z);y,x=np.mgrid[:sh[0],:sh[1]].astype(float);x=x/K+x0;y=y/K+y0;c=np.interp(y,[1222,1300,1385],[557,558.5,561.5]);d=np.abs(x-c);base=smooth(np.nan_to_num(Z,nan=2.),f&(d>5.5),4.5*K)
    ends=np.clip((y-1221)/9,0,1)*np.clip((1391-y)/9,0,1);T=base+.0085*np.exp(-(d/3.4)**1.3);return T,np.clip((11-d)/5,0,1)*ends*f
if __name__=='__main__':
    d=np.load(sys.argv[1]);M=man(d['v'],d['f'])
    for u,v,r,sg in((684,1032,.036,7),(629,1000,.028,6),(629,1040,.028,6),(522,905,.030,7)):
        S=Scan(*mesh(M));t,B_,p=S.cast(O[None],ray(u,v)[None]);print(u,v,p[0].round(3),flush=True);M=soften(M,p[0],r,sg) if t[0]>=0 else M
    M=emboss(M,(546,826,654,890),band);M=emboss(M,(548,840,572,870),curl);M=emboss(M,(618,1095,700,1262),cloth);M=emboss(M,(536,1216,584,1392),legs)
    v,f=mesh(M);np.savez(sys.argv[2],v=v,f=f);print(M.status(),M.num_tri(),len(M.decompose()))
