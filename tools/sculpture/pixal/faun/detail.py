"""detail.py in.npz out.npz : the finest carving, cut last. Lines are read in the sharpest photograph (ag, pixels) and laid on the shape
through its camera: lids, nostrils, lips, the edge of the fringe, combed hair, fur on the knees, the hooves' tufts. One pixel is 1.1 mm."""
import sys,numpy as np,trimesh
from scipy.spatial import cKDTree
z=np.load(sys.argv[1]);v=z['v'].astype(float);f=z['f'];k=z['scale'];sh=z['shift'];P=np.load('o/cams2.npz')['ag']
U=lambda v:(v-sh)/k # figure heights
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
u=U(v);
def split(v,f,need,long): # every long edge of the needed faces cut in half, neighbours with it, so no crack opens
    e=np.sort(np.stack([f,np.roll(f,-1,1)],-1),-1);E,ix=np.unique(e.reshape(-1,2),axis=0,return_inverse=True);ix=ix.reshape(-1,3)
    b=np.zeros(len(E),bool);b[ix[need].ravel()]=1;b&=np.linalg.norm(v[E[:,0]]-v[E[:,1]],axis=1)>long;N=np.full(len(E),-1);N[b]=len(v)+np.arange(b.sum());v=np.r_[v,v[E[b]].mean(1)];M=N[ix];c=(M>=0).sum(1);o=[f[c==0]]
    a,x=f[c==3].T,M[c==3].T;o+=[np.c_[a[0],x[0],x[2]],np.c_[x[0],a[1],x[1]],np.c_[x[2],x[1],a[2]],np.c_[x[0],x[1],x[2]]]
    for t in range(3):
        k=(c==1)&(M[:,t]>=0);a,y=np.roll(f[k],-t,1).T,M[k,t];o+=[np.c_[a[0],y,a[2]],np.c_[y,a[1],a[2]]]
        k=(c==2)&(M[:,t]<0);a,y=np.roll(f[k],-t,1).T,np.roll(M[k],-t,1).T;o+=[np.c_[a[0],a[1],y[1]],np.c_[a[0],y[1],y[2]],np.c_[y[2],y[1],a[2]]]
    return v,np.concatenate(o),int(b.sum())
def near(v,f):c=U(v)[f].mean(1);return ((v[f][:,:,1].min(1)>.009)|((c[:,2]>.12)&(v[f][:,:,1].min(1)>.0012)))&((c[:,1]>.66)|((c[:,2]>.12)&(c[:,1]<.56)&(np.abs(c[:,0])<.16)))
for _ in range(3):
    v,f,cutn=split(v,f,near(v,f),.0010);print('edges cut',cutn)
m=trimesh.Trimesh(v,f,process=False);import scipy.sparse as ss
E=m.edges_unique;A=ss.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(len(v),)*2).tocsr();A=ss.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
free=sm((v[:,1]-.006)/.006)[:,None]
for _ in range(8):v=v+.5*free*(A@v-v);v=v-.52*free*(A@v-v) # the steps of the grid and of the cuts go
u=U(v);q=u@P[:,:3].T+P[:,3];q=q[:,:2]/q[:,2:];o0=-np.linalg.inv(P[:,:3])@P[:,3]
for p in((182.5,93),(241,92)):
    e=((q-p)/[15,18]);e=np.sqrt((e**2).sum(1));ok=(u[:,1]>.72)&(u[:,2]>.02);ring=ok&(e>1)&(e<1.75);B=lambda q:np.c_[np.ones(len(q)),(q-p)/15,((q-p)/15)**2,np.prod((q-p)/15,1)]
    dist=np.linalg.norm(u-o0,axis=1);co=np.linalg.lstsq(B(q[ring]),dist[ring],rcond=None)[0];j=np.where(ok&(e<1.2))[0];to=B(q[j])@co;w=1-sm((e[j]-.8)/.4);v[j]+=((u[j]-o0)/dist[j][:,None]*((to-dist[j])*w)[:,None])*k
u=U(v);e=np.min([np.sqrt((((q-p)/[15,18])**2).sum(1)) for p in((182.5,93),(241,92))],0);j=((u[:,1]>.72)&(u[:,2]>.02)&(e<1.5))[:,None]*.5
for _ in range(60):v=v+j*(A@v-v)
# the jaw is broader than the photo model made it
u=U(v);q=u@P[:,:3].T+P[:,3];q=q[:,:2]/q[:,2:];w=np.exp(-((q[:,1]-203)/11)**2)*sm((u[:,2]-.03)/.06)*(u[:,1]>.6);v[:,0]+=.0052*np.tanh((q[:,0]-216)/14)*w
u=U(v)
kn=(u[:,1]>.30)&(u[:,1]<.60)&(u[:,2]>.06)&(np.abs(u[:,0])<.105);i=np.where(kn)[0]
near2=np.where((q[i,0]>195.5)&(q[i,0]<245.5),.86,1.)*np.minimum(np.abs(q[i,0]-195.5),np.abs(q[i,0]-245.5));v[i,1]-=.0115*np.clip(near2/25,0,1.1)**2.4*sm((374-q[i,1])/34)*sm((u[i,2]-.06)/.05)*sm((.105-np.abs(u[i,0]))/.018)
m=trimesh.Trimesh(v,f,process=False);n=np.array(m.vertex_normals);u=U(v);q=u@P[:,:3].T+P[:,3];q=q[:,:2]/q[:,2:];O=(-np.linalg.inv(P[:,:3])@P[:,3])*k+sh;d=O-v;d/=np.linalg.norm(d,axis=1)[:,None]
fc=(n*d).sum(1);w=np.where(fc>.12)[0];rt=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False);h=rt.intersects_any(v[w]+n[w]*.0012+d[w]*.0008,d[w]);see=np.zeros(len(v));see[w]=np.where(h,0,sm((fc[w]-.12)/.25));print('vertices',len(v),'seen',int((see>0).sum()))
def line(p,step=.25):
    p=np.array(p,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];from scipy.interpolate import PchipInterpolator as C;s=np.arange(0,t[-1],step);return np.c_[C(t,p[:,0])(s),C(t,p[:,1])(s)]
face=(u[:,1]>.6)&(see>0);out=np.zeros(len(v))
def cut(p,deep,wide,taper=3.,where=face): # + rises, - sinks; millimetres, pixels
    L=line(p);i=np.where(where)[0];dd,j=cKDTree(L).query(q[i]);a=np.minimum(j,len(L)-1-j)*.25;out[i]+=deep*np.exp(-(dd/wide)**2)*sm(.25+a/taper)*see[i]
def spot(p,deep,rx,ry,where=face):
    i=np.where(where)[0];e=((q[i]-p)/[rx,ry]);out[i]+=deep*np.exp(-(e**2).sum(1))*see[i]
eyes=(([(177,137),(181,132.5),(189,129),(196,131),(202,136)],[(178,138),(184,140.6),(191,141.6),(198,139.4),(202,136.4)],(189.5,135.3)),([(228,134),(232,129.6),(239,127),(247,129),(253,134)],[(229,135),(235,138),(242,138.8),(249,137),(253,134.4)],(240.5,133)))
for up,lo,mid in eyes:
    up,lo=np.array(up,float),np.array(lo,float);cut(up-[0,3.4],-.9,1.9);cut(up,1.05,1.5);cut(lo,.7,1.5);cut(lo+[0,2.6],-.5,1.5);cut(up+[0,2.3],-.8,1.0);spot(mid,1.0,6.,2.9)
part=np.array([(198,186.6),(205,185.2),(211,184.2),(216,184.7),(221,184.2),(228,185.2),(234.5,186.2)]);cut(np.array([(201,182.2),(208,180.4),(212.5,179.6),(216,180.4),(219.5,179.6),(225,180.4),(232,182.2)]),1.15,2.3,8.);cut(np.array([(202,189.3),(209,190),(216,189.8),(223,190),(231,189.3)]),1.35,2.5,8.);cut(part,-1.7,1.2,5.);cut([(207,195.5),(216,196),(225,195.5)],-.6,2.2)
for x in(197,235.5):spot((x,187),-.7,2.2,2.)
for x in(180,251):spot((x,167),1.3,13.,15.)
spot((215.5,175),-.5,1.4,3.)
for x in(206,224):spot((x,166.8),-1.3,2.1,1.5)
fr=[(163,124),(172,118),(186,112.5),(196,111),(215,110.6),(232,111),(244,112),(258,117),(268,124)];fl=line(fr);rf=np.random.default_rng(8);t=np.r_[0,np.cumsum(rf.uniform(18,32,40))];t=t[t<len(fl)-6].astype(int);zz=[]
for a,b in zip(t[:-1],t[1:]):
    h=rf.uniform(.2,.9);zz+=[fl[a]-[0,h],fl[(a+b)//2]+[0,h*.8]];cut([fl[a]+[0,.6],fl[a]-[rf.uniform(-.8,.8),7],fl[a]-[rf.uniform(-1,1),rf.uniform(12,20)]],-1.25,1.0,14.)
zz=np.array(zz);cut(zz+[0,1.2],-1.0,1.35);cut(zz-[0,1.8],.6,1.5);cut([(163.5,125),(160.5,140),(161,152),(163,164)],-1.0,1.3);cut([(267,125),(269.5,140),(269,152),(267,164)],-1.0,1.3)
# collarbones, the hollows above them, the two cords of the neck and the pit between
nk=(u[:,1]>.5)&(u[:,1]<.72)&(see>0)
for ridge_,hollow in(([(140,253),(156,250),(172,249),(188,251),(203,256)],[(150,243.5),(165,243),(178,243.5),(188,245)]),([(296,253),(280,250),(264,249),(247,251),(233,256)],[(286,243.5),(271,243),(258,243.5),(248,245)])):cut(ridge_,1.7,3.6,26.,nk);cut(hollow,-2.3,3.6,16.,nk)
cut([(179,214),(183,228),(190,242),(202,253)],1.5,3.3,12.,nk);cut([(256,214),(252,228),(245,242),(234,253)],1.5,3.3,12.,nk);spot((218,254),-2.2,6.,5.,nk)
# combed hair: strands fall from the crown, a little wavy; the fringe is cut deepest
rng=np.random.default_rng(3)
def noise(p): # smooth noise in 3 dimensions
    i=np.floor(p).astype(int);g=p-i;g=g*g*(3-2*g);T=noise.T;r=0
    for a in range(8):
        o=np.array([a&1,a>>1&1,a>>2&1]);j=(i+o)&63;r=r+T[j[:,0],j[:,1],j[:,2]]*np.prod(np.where(o,g,1-g),1)
    return r
noise.T=rng.random((64,64,64))
import cv2
fa=np.zeros((2440,1720),'u1');cv2.fillPoly(fa,[(np.array([(164,123),(172,118.5),(190,111.5),(233,111.5),(258,117.5),(267,123),(266,165),(261,192),(215,240),(170,192),(163,165)])*4).astype('i4')],1);inside=np.zeros(len(v),bool);i=np.where(u[:,1]>.6)[0];inside[i]=(fa[np.clip((q[i,1]*4).astype(int),0,2439),np.clip((q[i,0]*4).astype(int),0,1719)]>0)&(u[i,2]>.02)
hd=(u[:,1]>.69);R=np.hypot(u[:,0],u[:,2]-.04);hair=hd&~inside&((R>.085)|(u[:,1]>.8));g=hair.astype(float)
for _ in range(6):g=np.minimum(A@g,g+.0)if 0 else A@g
for p in((181,97),(241,97)):g*=1-np.exp(-(((q-p)/[7.5,12])**2).sum(1)**2)*(see>0)
i=np.where(g>.02)[0];a=np.arctan2(u[i,0],u[i,2]-.04);y=u[i,1];wav=.35*(noise(np.c_[a*4+20,y*26,a*0])-.5)
def ridge(t):return 1-np.abs(2*(t-np.floor(t))-1)**1.3*2
s1=ridge((a+wav*.35)*88/(2*np.pi)+1.2*noise(np.c_[a*9+30,y*9,a*0+3]));s2=ridge((a+wav*.35)*171/(2*np.pi)+noise(np.c_[a*17+60,y*12,a*0+9]));amp=.35+.75*noise(np.c_[a*14+40,y*14,a*0+5]);front=sm((u[i,2]-.08)/.05);pole=sm((R[i]-.03)/.05);out[i]+=(.30+.22*front)*(.65*s1+.35*s2)*amp*g[i]*pole
# fur
low=(u[:,1]<.56)&(see>0)
# two knees with a cleft between them, on every side of them
i=np.where((u[:,1]>.30)&(u[:,1]<.57)&(u[:,2]>.10)&(np.abs(u[:,0])<.075))[0];c=np.where(see>0)[0];c=c[np.abs(q[c]-[219.5,350]).max(1)<1.5];xc=np.median(u[c,0]);print('cleft at',xc.round(4),'depth of the knees',np.median(u[c,2]).round(3))
b=sm((u[i,1]-.31)/.10)*sm((u[i,2]-np.median(u[c,2])+.10)/.05);out[i]-=2.6*np.exp(-((u[i,0]-xc)/.0125)**2)*b
i=np.where(low)[0]
for x in(194.5,246):out[i]+=3.*np.exp(-(((q[i]-(x,352))/(19,24))**2).sum(1)**1.5)*see[i]
# the upper hand: four fingers, thumb
for p in([(216.5,497),(230,512),(243.5,527)],[(206.5,504.5),(220,519),(234,534)],[(196.5,509),(208,522),(221,537)]):cut(p,-3.4,1.5,7.,low)
for p in([(221,494),(234,508.5),(246,522)],[(212,502),(226,516.5),(239,531)],[(202.5,508),(215,521.5),(228,536)],[(192.5,512),(202,525),(213,538)]):cut(p,1.5,2.9,6.,low);spot(p[0],.8,3.5,3.5,low)
cut([(212,468),(224,473),(237,479),(247.5,486)],1.7,3.2,6.,low);cut([(219,480),(229,487.5),(239,493),(246,493)],-2.6,1.9,5.,low);cut([(222,484),(230,493),(240,504.5),(249,515.5)],-2.8,1.6,6.,low)
shins=np.zeros((2440,1720),'u1');cv2.fillPoly(shins,[(np.array([(172,322),(270,322),(267,350),(259,385),(243,430),(229,452),(203,452),(194,430),(181,385),(171,350)])*4).astype('i4')],255);shins=cv2.GaussianBlur(shins.astype('f4')/255,(0,0),9)
def fur(c,r,ang,gap,deep,lo=low,bend=0.,to=None):
    i=np.where(lo)[0];p=q[i]-c;e=((p/r)**2).sum(1);mk=sm((1.25-e)/.6)*np.clip(shins[np.clip((q[i,1]*4).astype(int),0,2439),np.clip((q[i,0]*4).astype(int),0,1719)]*2-1,0,1);t=np.radians(ang)+bend*p[:,0]/r[0];s=-p[:,0]*np.sin(t)+p[:,1]*np.cos(t);l=p[:,0]*np.cos(t)+p[:,1]*np.sin(t)
    if to is not None:p2=q[i]-to;l=np.hypot(p2[:,0],p2[:,1]);s=np.arctan2(p2[:,0],-p2[:,1])*34
    s=s+2.4*(noise(np.c_[p/12+20,p[:,0]*0])-.5)*2;a=ridge(s/gap+.8*noise(np.c_[p/6+40,p[:,0]*0+2]));b=.45+.9*noise(np.c_[s/gap*.9+50,l/(6.5 if to is not None else 13)+20,l*0]);a=.7*a+.3*ridge(s/gap*2.3+noise(np.c_[p/5+30,p[:,0]*0+7]));out[i]+=deep*a*b*mk*see[i]
fur((194,352),(24,29),62,4.6,.75,to=(197,391));fur((247,352),(24,29),118,4.6,.75,to=(242,391));fur((219,420),(34,42),90,4.4,.42)
hoof=low&(u[:,1]<.15);flute=out.copy()
for x in(184.5,196,206,214.5,223.5,232.5,241):cut([(x+.5,541),(x,555),(x-.6,572)],-2.9,1.7,3.,hoof)
for x in(190,201,210.5,219,228,237,248):cut([(x+.3,543),(x,556),(x-.3,572)],1.1,3.0,3.,hoof)
for p in([(178,514),(182,527),(188,540)],[(185,519),(190,530),(196,541)],[(192,524),(198,534),(204,542)],[(256,505),(251,520),(247,538)],[(263,510),(258,526),(254,541)]):cut(p,-2.0,1.5,5.,hoof);cut(np.array(p)+[3.6,-1.],1.2,2.0,5.,hoof)
cut([(180,541),(192,543.5),(206,544),(220,544),(236,543.5),(252,541)],-1.5,1.5,6.,hoof)
flute=out-flute
out=.4*out+.6*(A@(A@out));front=hoof&(u[:,2]>.12);out*=np.where(front,sm((v[:,1]-.0005)/.003),sm((v[:,1]-.004)/.010));v2=v+n*out[:,None]*1e-3;print('deepest, highest mm',out.min().round(2),out.max().round(2))
def horn(base,mid,tip,r):
    c=[];iM=np.linalg.inv(P[:,:3]);o=-iM@P[:,3];w=np.where((u[:,1]>.7)&(see>.0))[0]
    root=u[w[np.argmin(((q[w]-base)**2).sum(1))]];far=(P[:,:3]@root+P[:,3])[2];back=(root-o)/np.linalg.norm(root-o)
    for p,lift in((base,-.016),(mid,.012),(tip,.020)):c.append(iM@(np.array([*p,1.])*far)+o-back*lift)
    c=np.array(c);t=np.linspace(0,1,56)[:,None];C=(1-t)**2*c[0]+2*t*(1-t)*c[1]+t*t*c[2];T=np.gradient(C,axis=0);T/=np.linalg.norm(T,axis=1)[:,None];X=np.cross(T,back);X/=np.linalg.norm(X,axis=1)[:,None];Y=np.cross(T,X)
    a=np.linspace(0,2*np.pi,40,endpoint=False);R=r*(1-.62*t)*np.sqrt(np.clip(1-((t-.86)/.14).clip(0)**2,.0,1))*(1+.014*np.sin(t*30));V=(C[:,None]+R[:,:,None]*(np.cos(a)[None,:,None]*X[:,None]+np.sin(a)[None,:,None]*Y[:,None])).reshape(-1,3)
    F=[]
    for i in range(55):
        for j in range(40):a0,a1,b0,b1=i*40+j,i*40+(j+1)%40,(i+1)*40+j,(i+1)*40+(j+1)%40;F+=[(a0,b0,a1),(a1,b0,b1)]
    F=np.array(F+[(j,(j+1)%40,len(V)) for j in range(40)]+[(55*40+(j+1)%40,55*40+j,len(V)+1) for j in range(40)]);V=np.r_[V,C[:1],C[-1:]];g=trimesh.Trimesh(V,F,process=False);F=F if g.volume>0 else F[:,::-1]
    return V*k+sh,F
px=1/np.linalg.norm(P[0,:3])*np.abs((P[:,:3]@np.array([0,.8,.1])+P[:,3])[2])
for h in(((194.5,108),(189,94),(180.5,83)),((239.5,108),(243.5,94),(249.5,83))):
    V,F=horn(*h,7.6*px);import manifold3d as M;mk=lambda v,f:M.Manifold(M.Mesh64(np.asarray(v,'f8'),np.asarray(f,'u8')))
    if h[0][0]<200:whole=mk(v2,f);print('body',whole.status(),whole.num_tri())
    g=mk(V,F);print('horn',g.status(),g.num_tri());whole=whole+g
q3=whole.to_mesh64();v2,f=np.array(q3.vert_properties)[:,:3],np.array(q3.tri_verts).astype('i4');print('joined',len(f))
np.savez(sys.argv[2],v=v2,f=f.astype('i4'),scale=k,shift=sh)
