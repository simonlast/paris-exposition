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
def near(v,f):c=U(v)[f].mean(1);return ((v[f][:,:,1].min(1)>.009)|((c[:,2]>.12)&(v[f][:,:,1].min(1)>.0012)))&((c[:,1]>.66)|((c[:,2]>.12)&(c[:,1]<.56)&(np.abs(c[:,0])<.16))|((c[:,1]<.30)&(c[:,2]>-.03)))
for _ in range(3):
    v,f,cutn=split(v,f,near(v,f),.0010);print('edges cut',cutn)
m=trimesh.Trimesh(v,f,process=False);import scipy.sparse as ss
E=m.edges_unique;A=ss.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(len(v),)*2).tocsr();A=ss.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
free=sm((v[:,1]-.006)/.006)[:,None]
soft=(sm((.20-U(v)[:,1])/.05)*sm((U(v)[:,2]-.02)/.06)*sm((.235-U(v)[:,2])/.03))[:,None]*free*.5 # cloth-like folds along the feet go, locks are cut below
for _ in range(160):v=v+soft*(A@v-v)
for _ in range(8):v=v+.5*free*(A@v-v);v=v-.52*free*(A@v-v) # the steps of the grid and of the cuts go
u=U(v);q=u@P[:,:3].T+P[:,3];q=q[:,:2]/q[:,2:];o0=-np.linalg.inv(P[:,:3])@P[:,3]
for p in((182.5,93),(241,92)):
    e=((q-p)/[15,18]);e=np.sqrt((e**2).sum(1));ok=(u[:,1]>.72)&(u[:,2]>.02);ring=ok&(e>1)&(e<1.75);B=lambda q:np.c_[np.ones(len(q)),(q-p)/15,((q-p)/15)**2,np.prod((q-p)/15,1)]
    dist=np.linalg.norm(u-o0,axis=1);co=np.linalg.lstsq(B(q[ring]),dist[ring],rcond=None)[0];j=np.where(ok&(e<1.2))[0];to=B(q[j])@co;w=1-sm((e[j]-.8)/.4);v[j]+=((u[j]-o0)/dist[j][:,None]*((to-dist[j])*w)[:,None])*k
u=U(v);e=np.min([np.sqrt((((q-p)/[15,18])**2).sum(1)) for p in((182.5,93),(241,92))],0);j=((u[:,1]>.72)&(u[:,2]>.02)&(e<1.5))[:,None]*.5
for _ in range(260):v=v+j*(A@v-v)
# the small knob low on his back is his tail, it stands in the photograph of 1925: leave it
# the jaw is broader than the photo model made it
u=U(v);q=u@P[:,:3].T+P[:,3];q=q[:,:2]/q[:,2:];cw=np.exp(-((q[:,1]-206)/13)**2-((q[:,0]-216)/24)**2)*sm((u[:,2]-.07)/.05)*(u[:,1]>.6);v[:,2]+=.0055*cw;v[:,1]-=.002*cw
w=np.exp(-((q[:,1]-203)/11)**2)*sm((u[:,2]-.03)/.06)*(u[:,1]>.6);v[:,0]+=.0026*np.tanh((q[:,0]-216)/14)*w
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
spot((215.5,175),-.7,1.5,3.)
# the brow a sharp ridge over a deep socket, the bridge of the nose crisp, its wings set off from the cheeks
for br,so in(([(169,127),(177,121),(188,117.6),(198,118.4),(205,123),(209,131)],[(174,130),(181,125.4),(190,123.6),(198,125.2),(203.5,130)]),([(262,127),(254,121),(243,117.4),(233,118),(226,123),(222,131)],[(257,129.5),(249,124.6),(241,122.4),(233,124),(227.5,129.5)])):cut(br,1.5,2.5,10.);cut(so,-1.25,2.3,8.)
cut([(214.6,131),(214.4,140),(214.4,150),(214.6,160)],1.3,2.5,8.);spot((214.8,161.5),.7,4.5,3.4)
for x,g_ in((203.6,-1),(226.4,1)):spot((x,161.4),1.15,3.0,3.6);cut([(x+g_*2.6,155),(x+g_*4.4,160.5),(x+g_*3.4,166)],-1.0,1.5,4.);cut([(x+g_*5.,166),(x+g_*8.5,173),(x+g_*10.5,181)],-.65,2.6,8.)
for x in(206,224):spot((x,166.8),-1.3,2.1,1.5)
fr=[(163,124),(172,118),(186,112.5),(196,111),(215,110.6),(232,111),(244,112),(258,117),(268,124)];fl=line(fr);rf=np.random.default_rng(8);t=np.r_[0,np.cumsum(rf.uniform(18,32,40))];t=t[t<len(fl)-6].astype(int);zz=[]
for a,b in zip(t[:-1],t[1:]):
    h=rf.uniform(0,.35);zz+=[fl[a]-[0,h],fl[(a+b)//2]+[0,h*.8]];cut([fl[a]+[0,.6],fl[a]-[rf.uniform(-.8,.8),7],fl[a]-[rf.uniform(-1,1),rf.uniform(12,20)]],-1.2,1.2,14.)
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
for bx,by,sg in((193,103,-1),(241,103,1)):
    for rr,dp in((10.5,.75),):
        a=np.radians(np.linspace(-35,215,14));cut(np.c_[bx+sg*rr*.82*np.cos(a),by-6-rr*1.15*np.sin(a)],dp,1.7,8.);cut(np.c_[bx+sg*(rr+2.1)*.82*np.cos(a),by-6-(rr+2.1)*1.15*np.sin(a)],-dp*.8,1.2,8.)
# fur
low=(u[:,1]<.56)&(see>0)
# two knees with a cleft between them, on every side of them
i=np.where((u[:,1]>.30)&(u[:,1]<.57)&(u[:,2]>.10)&(np.abs(u[:,0])<.075))[0];c=np.where(see>0)[0];c=c[np.abs(q[c]-[219.5,350]).max(1)<1.5];xc=np.median(u[c,0]);print('cleft at',xc.round(4),'depth of the knees',np.median(u[c,2]).round(3))
b=sm((u[i,1]-.31)/.10)*sm((u[i,2]-np.median(u[c,2])+.10)/.05);out[i]-=(3.0+1.4*sm((u[i,1]-.36)/.06))*np.exp(-((u[i,0]-xc)/.0165)**2)*b
i=np.where(low)[0]
for x in(194.5,246):out[i]+=3.*np.exp(-(((q[i]-(x,352))/(19,24))**2).sum(1)**1.5)*see[i]
# the upper hand: four fingers, thumb
for p in([(216.5,497),(230,512),(243.5,527)],[(206.5,504.5),(220,519),(234,534)],[(196.5,509),(208,522),(221,537)]):cut(p,-4.6,1.35,5.,low)
for p in([(221,494),(234,508.5),(246,522)],[(212,502),(226,516.5),(239,531)],[(202.5,508),(215,521.5),(228,536)],[(192.5,512),(202,525),(213,538)]):cut(p,1.5,2.9,6.,low);spot(p[0],.8,3.5,3.5,low)
cut([(212,468),(224,473),(237,479),(247.5,486)],1.7,3.2,6.,low);cut([(219,480),(229,487.5),(239,493),(246,493)],-2.6,1.9,5.,low);cut([(222,484),(230,493),(240,504.5),(249,515.5)],-2.8,1.6,6.,low)
shins=np.zeros((2440,1720),'u1');cv2.fillPoly(shins,[(np.array([(172,322),(270,322),(267,350),(259,385),(243,430),(229,452),(203,452),(194,430),(181,385),(171,350)])*4).astype('i4')],255);shins=cv2.GaussianBlur(shins.astype('f4')/255,(0,0),9)
def fur(c,r,ang,gap,deep,lo=low,bend=0.,to=None):
    i=np.where(lo)[0];p=q[i]-c;e=((p/r)**2).sum(1);mk=sm((1.25-e)/.6)*np.clip(shins[np.clip((q[i,1]*4).astype(int),0,2439),np.clip((q[i,0]*4).astype(int),0,1719)]*2-1,0,1);t=np.radians(ang)+bend*p[:,0]/r[0];s=-p[:,0]*np.sin(t)+p[:,1]*np.cos(t);l=p[:,0]*np.cos(t)+p[:,1]*np.sin(t)
    if to is not None:p2=q[i]-to;l=np.hypot(p2[:,0],p2[:,1]);s=np.arctan2(p2[:,0],-p2[:,1])*34
    s=s+2.4*(noise(np.c_[p/12+20,p[:,0]*0])-.5)*2;a=ridge(s/gap+.8*noise(np.c_[p/6+40,p[:,0]*0+2]));b=.45+.9*noise(np.c_[s/gap*.9+50,l/(6.5 if to is not None else 13)+20,l*0]);a=.7*a+.3*ridge(s/gap*2.3+noise(np.c_[p/5+30,p[:,0]*0+7]));out[i]+=deep*a*b*mk*see[i]
rk=np.random.default_rng(21);fell=low&(np.abs(u[:,0]-xc)<.085)&(np.abs(u[:,0]-xc)>.017)&(shins[np.clip((q[:,1]*4).astype(int),0,2439),np.clip((q[:,0]*4).astype(int),0,1719)]>.45)
def tuft(p,ang,ln,deep,wide,where,bend=.35):
    t=np.radians(ang);d=np.array([np.cos(t),np.sin(t)]);o=np.array([-d[1],d[0]]);p=np.array(p,float);c=p+d*ln*.5+o*ln*bend*.35;e=p+d*ln;m=where&(np.abs(q-c).max(1)<ln*.7+8);cut([p,c,e],-deep,wide,2.2,m);cut(np.array([p,c,e])+o*wide*1.9,deep*.65,wide*1.25,2.2,m)
# the locks on his knees, read one by one in the print: they part at the top of the knee, close in below it and end in points
kl=np.where((u[:,1]>.22)&(u[:,1]<.60)&(np.abs(u[:,0]-xc)<.11)&(see>0))[0];pile=np.zeros(len(kl))
def lock(a,b,c,wide,high):
    global pile
    L=line([a,b,c]);d,j=cKDTree(L).query(q[kl]);t=j/(len(L)-1);T=np.gradient(L,axis=0);T/=np.linalg.norm(T,axis=1)[:,None];dl=q[kl]-L[j];sd=dl[:,0]*-T[j,1]+dl[:,1]*T[j,0];W=wide*np.minimum(1,.45+2.2*t)*np.sqrt(np.clip(1-t**3.2,0,1))+.05;e=sd/W;ok=(np.abs(e)<1)&(np.hypot(*dl.T)<wide+.6)
    n_=max(3,round(wide*.75));st=np.cos(np.pi*n_*e+3.*np.sin(t*4+a[0]))*np.clip(1.15-np.abs(e),0,1);h=(high*(.35+.65*t)*(1-e**2)**.6+.30*st)*sm(t/.12);h[~ok|(t>=.999)]=0;pile=np.maximum(pile,h)
for a in(((197,378),(200,388),(202,401),4,1.),((209,380),(211,391),(207,404),4,1.),((186,374),(188,385),(193,397),4,1.),((232,377),(234,389),(237,403),4,1.),((247,378),(246,390),(242,402),4,1.),((219,348),(218,371),(224,394),5.,1.5),
  ((184,335),(178,352),(189,380),5.8,1.8),((190,333),(186,353),(195,373),5.8,2.1),((197,332),(196,352),(200,372),5.4,1.9),((203,334),(207,351),(202,374),5.4,2.1),((209,339),(213,357),(206,381),5.2,1.8),
  ((235,336),(227,352),(231,380),5.8,1.8),((242,333),(236,353),(236,373),5.8,2.1),((249,333),(246,352),(240,373),5.8,1.9),((255,336),(254,357),(242,386),5.4,2.1),((261,342),(264,360),(252,385),5.2,1.8)):lock(*a)
out[kl]+=pile*see[kl]
fur((219,424),(34,36),90,4.4,.42)
hoof=low&(u[:,1]<.15);flute=out.copy()
for x in(184.5,196,206,214.5,223.5,232.5,241):cut([(x+.5,541),(x,555),(x-.6,572)],-2.9,1.7,3.,hoof)
for x in(190,201,210.5,219,228,237,248):cut([(x+.3,543),(x,556),(x-.3,572)],1.1,3.0,3.,hoof)
for p in([(178,514),(182,527),(188,540)],[(185,519),(190,530),(196,541)],[(192,524),(198,534),(204,542)],[(256,505),(251,520),(247,538)],[(263,510),(258,526),(254,541)]):cut(p,-2.0,1.5,5.,hoof);cut(np.array(p)+[3.6,-1.],1.2,2.0,5.,hoof)
cut([(180,541),(192,543.5),(206,544),(220,544),(236,543.5),(252,541)],-1.5,1.5,6.,hoof)
flute=out-flute
# the two sides, each through its own photograph
C2=np.load('o/cams2.npz')
def look(name,hi=.5):
    global q,see
    p=C2[name];q=u@p[:,:3].T+p[:,3];q=q[:,:2]/q[:,2:];o=(-np.linalg.inv(p[:,:3])@p[:,3])*k+sh;d=o-v;d/=np.linalg.norm(d,axis=1)[:,None];c=(n*d).sum(1);w=np.where((c>.1)&(u[:,1]<hi))[0];h=rt.intersects_any(v[w]+n[w]*.0012+d[w]*.0008,d[w]);see=np.zeros(len(v));see[w]=np.where(h,0,sm((c[w]-.1)/.25))
side=out*0;keep=out;out=side;front0=(q,see)
look('s03');leg=(see>0)&(u[:,1]<.45)
cut([(338,440),(302,467),(264,503),(230,537),(186,553)],-6.5,8.5,40.,leg);cut([(345,466),(303,500),(262,540),(232,562)],3.6,11.,40.,leg);cut([(352,498),(336,532),(324,568),(318,606)],-2.6,4.5,20.,leg);cut([(318,500),(306,535),(286,566),(250,586)],-2.0,8.,40.,leg)
for i,(a,b,c) in enumerate([((374,520),(358,548),(340,570)),((366,518),(350,542),(334,560)),((380,528),(366,556),(350,577)),((356,512),(343,530),(331,545))]):cut([a,b,c],-1.1,1.5,6.,leg);cut(np.array([a,b,c])+[3.6,1.5],1.1,2.,6.,leg)
for x in np.arange(338,520,6.4):
    for y,ln in((568,17),(589,18)):tuft((x+rk.uniform(-2.5,2.5),y+rk.uniform(-4,4)),92+rk.uniform(-20,26),ln*rk.uniform(.75,1.2),rk.uniform(.5,1.15),1.35,leg,rk.uniform(-.2,.6))
look('s04');leg=(see>0)&(u[:,1]<.45)
cut([(742,410),(766,440),(797,480),(823,512),(862,540)],-6.5,8.,40.,leg);cut([(728,432),(760,468),(795,508),(826,548)],3.6,10.5,40.,leg);cut([(700,470),(716,502),(742,545),(752,575)],-2.6,4.5,20.,leg)
for a,b,c in[((702,498),(716,503),(733,500)),((705,508),(720,514),(738,513)),((707,518),(722,526),(740,526)),((709,528),(723,537),(741,540)),((710,538),(720,546),(734,550))]:cut([a,b,c],-1.1,1.5,6.,leg);cut(np.array([a,b,c])+[0,3.8],1.1,2.,6.,leg)
for x in np.arange(562,705,6.2):
    for y,ln in((541,15),(560,16)):tuft((x+rk.uniform(-2.5,2.5),y+rk.uniform(-4,4)),88+rk.uniform(-26,20),ln*rk.uniform(.75,1.2),rk.uniform(.5,1.15),1.35,leg,rk.uniform(-.6,.2))
# hair is a thick cap: a deep shadow under its hem and before its front edge; the jaw has a crisp edge. Read in the side photograph, laid on both sides
look('s03',2.);hs=np.where((see>.02)&(u[:,1]>.55))[0];ht=cKDTree(q[hs]);T3=cKDTree(u)
def both(p,deep,wide,taper=10.,under=None):
    d,i=ht.query(line(p,1.));a=u[hs[i[d<2.5]]];print('laid',len(a),'of',len(d))
    for B in(a,a*[-1,1,1]):
        B=u[T3.query(B)[1]];L=np.linalg.norm(np.diff(B,axis=0),axis=1);B=B[np.r_[True,L<.02]];K=np.array([np.interp(np.arange(0,len(B)-1,.25),np.arange(len(B)),B[:,c]) for c in range(3)]).T
        for _ in range(12):K[1:-1]=(K[:-2]+2*K[1:-1]+K[2:])/4
        i=np.where((u[:,1]>.55)&(u[:,1]<.95))[0];d,j=cKDTree(K).query(u[i],distance_upper_bound=.05);g=np.isfinite(d);i,d,j=i[g],d[g],j[g];e=np.minimum(j,len(K)-1-j)*.25;W=np.full(len(i),wide) if under is None else wide+(under-wide)*sm((K[j,1]-u[i,1])/.010+.3);out[i]+=deep*np.exp(-(d/W)**2)*sm(.2+e/taper)
both([(357,184),(353,200),(350,220),(353,240),(347,254)],-4.2,.0052);both([(349,184),(345,200),(342,220),(344,238)],1.8,.0075)
both([(344,265),(318,273),(292,277),(258,281)],-4.4,.0055,26.,.0135);both([(336,256),(314,262),(290,266),(262,269)],2.0,.0080)
both([(350,263),(364,275),(379,285)],.7,.0070,14.);both([(346,276),(360,288),(372,296)],-1.6,.0120,14.)
q,see=front0;out=keep+side
out=.4*out+.6*(A@(A@out));front=hoof&(u[:,2]>.12);out*=np.where(front,sm((v[:,1]-.0005)/.003),sm((v[:,1]-.004)/.010));v2=v+n*out[:,None]*1e-3;print('deepest, highest mm',out.min().round(2),out.max().round(2))
def horn(base,mid,tip,r):
    c=[];iM=np.linalg.inv(P[:,:3]);o=-iM@P[:,3];w=np.where((u[:,1]>.7)&(see>.0))[0]
    root=u[w[np.argmin(((q[w]-base)**2).sum(1))]];far=(P[:,:3]@root+P[:,3])[2];back=(root-o)/np.linalg.norm(root-o)
    for p,lift in((base,-.010),(mid,.010),(tip,.016)):c.append(iM@(np.array([*p,1.])*far)+o-back*lift)
    c=np.array(c);t=np.linspace(0,1,56)[:,None];C=(1-t)**2*c[0]+2*t*(1-t)*c[1]+t*t*c[2];T=np.gradient(C,axis=0);T/=np.linalg.norm(T,axis=1)[:,None];X=np.cross(T,back);X/=np.linalg.norm(X,axis=1)[:,None];Y=np.cross(T,X)
    a=np.linspace(0,2*np.pi,40,endpoint=False);from scipy.interpolate import PchipInterpolator as Pc;R=r*Pc([0,.2,.42,.65,.85,.96,1],[.60,.74,.84,.74,.50,.27,.0])(t);V=(C[:,None]+R[:,:,None]*(np.cos(a)[None,:,None]*X[:,None]+np.sin(a)[None,:,None]*Y[:,None])).reshape(-1,3)
    F=[]
    for i in range(55):
        for j in range(40):a0,a1,b0,b1=i*40+j,i*40+(j+1)%40,(i+1)*40+j,(i+1)*40+(j+1)%40;F+=[(a0,b0,a1),(a1,b0,b1)]
    F=np.array(F+[(j,(j+1)%40,len(V)) for j in range(40)]+[(55*40+(j+1)%40,55*40+j,len(V)+1) for j in range(40)]);V=np.r_[V,C[:1],C[-1:]];g=trimesh.Trimesh(V,F,process=False);F=F if g.volume>0 else F[:,::-1]
    return V*k+sh,F
px=1/np.linalg.norm(P[0,:3])*np.abs((P[:,:3]@np.array([0,.8,.1])+P[:,3])[2])
for h in(((191.5,107.5),(187,97),(176.5,84.5)),((238.5,107.5),(241,97),(250.5,83.5))):
    V,F=horn(*h,8.6*px);import manifold3d as M;mk=lambda v,f:M.Manifold(M.Mesh64(np.asarray(v,'f8'),np.asarray(f,'u8')))
    if h[0][0]<200:whole=mk(v2,f);print('body',whole.status(),whole.num_tri())
    g=mk(V,F);print('horn',g.status(),g.num_tri());whole=whole+g
q3=whole.to_mesh64();v2,f=np.array(q3.vert_properties)[:,:3],np.array(q3.tri_verts).astype('i4');print('joined',len(f))
np.savez(sys.argv[2],v=v2,f=f.astype('i4'),scale=k,shift=sh)
