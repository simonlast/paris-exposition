"""The head of Hanak's bronze, modelled by hand. Heights and widths are read in the front plate, depths in the side plate (metres, front is -y).
shouting_head.py body.npz out.npz [step of the grid]"""
import sys,numpy as np,trimesh,manifold3d as m3
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
from weldn import field
q=np.load(sys.argv[1]);V=q['v'].astype(float);F=q['f'];z0=V[:,2].min();S=np.ptp(V[:,2])/2.4;V=(V-[0,0,z0])/S
LO=np.array([-.135,-.05,1.69]);HI=np.array([.135,.285,2.035])
OFF=np.array([0,0,1.9])                               # field() looks down from .6
D,X,Y,Z,h=field(V-OFF,F,LO-OFF,HI-OFF,h=float(sys.argv[3]) if len(sys.argv)>3 else .0012,reach=.03,N=900000)
Z=Z+1.9
x,y,z=np.meshgrid(X.astype('f4'),Y.astype('f4'),Z.astype('f4'),indexing='ij')
rng=np.random.default_rng(3)
def wob(size,amp):                                    # slow unevenness, so that the two sides differ
    n=nd.zoom(rng.normal(0,1,[int(s*h/size)+4 for s in x.shape]),1.,order=1)
    c=[(np.arange(s)*h/size+1) for s in x.shape];g=np.meshgrid(*c,indexing='ij');return (amp*nd.map_coordinates(n,g,order=3)).astype('f4')
x0,y0,Z0=x,y,z
x=x+wob(.05,.0016)-.004*np.clip((1.86-z)/.12,0,1);y=y+wob(.045,.0016);z=z+wob(.05,.0016)+.03*x*np.clip((.09-y)/.05,0,1)*.6
a=abs(x)
def smin(a,b,k):q=np.clip(k-abs(a-b),0,None)/k;return np.minimum(a,b)-q*q*k*.25
smax=lambda a,b,k:-smin(-a,-b,k)
def ell(c,r,X=None):
    u=[((x if X is None else X)-c[0]),y-c[1],z-c[2]];k0=np.sqrt(sum((p/s)**2 for p,s in zip(u,r)));k1=np.sqrt(sum((p/s**2)**2 for p,s in zip(u,r)))+1e-6;return k0*(k0-1)/k1
def seg(p,q,r0,r1,X=None):
    X=x if X is None else X;e=np.subtract(q,p);t=np.clip(((X-p[0])*e[0]+(y-p[1])*e[1]+(z-p[2])*e[2])/(e@e),0,1)
    return np.sqrt((X-p[0]-t*e[0])**2+(y-p[1]-t*e[1])**2+(z-p[2]-t*e[2])**2)-(r0+(r1-r0)*t)
def path(P,R,X=None,k=.004):
    f=None
    for i in range(len(P)-1):s=seg(P[i],P[i+1],R[i],R[i+1],X);f=s if f is None else smin(f,s,k)
    return f
# bone
f=ell((0,.146,1.902),(.090,.112,.100))
f=smin(f,ell((0,.092,1.868),(.066,.072,.108)),.03)                              # face
f=smin(f,seg((.052,.115,1.800),(.012,.040,1.760),.024,.021,a),.022)              # jaw
f=smin(f,ell((0,.036,1.754),(.026,.024,.019)),.012)                             # chin
f=smin(f,seg((0,.150,1.80),(0,.132,1.66),.064,.080),.03)                         # neck
f=smin(f,seg((.060,.140,1.80),(.024,.052,1.68),.015,.013,a),.012)                # cords of the neck
f=smin(f,seg((.034,.036,1.858),(.064,.074,1.868),.012,.011,a),.014)              # cheekbones
# hollows
f=smax(f,-ell((.076,.055,1.918),(.012,.030,.024),a),.016)                        # temples
f=smax(f,-ell((.031,.018,1.881),(.021,.021,.0145),a),.010)                       # sockets
# brow, drawn up in the middle
f=smin(f,path([(.010,.0285,1.907),(.030,.0290,1.9045),(.053,.045,1.896)],(.0085,.0100,.0075),a),.014)
f=smax(f,-seg((.0,.020,1.913),(.0,.022,1.902),.0032,.0025),.005)
for zz,w in((1.926,.030),(1.940,.034)):f=smax(f,-path([(0,.0215+(zz-1.92)*.3,zz),(w,.031+(zz-1.92)*.3,zz-.003)],(.0022,.0012),a),.006)
# eyes and lids
f=smin(f,ell((.032,.0485,1.8785),(.0150,.0145,.0140),a),.002)
f=smin(f,path([(.0165,.040,1.8790),(.026,.0335,1.8865),(.038,.0355,1.8865),(.049,.047,1.8780)],(.003,.0040,.0042,.003),a),.003)
f=smin(f,path([(.0165,.040,1.8760),(.027,.0345,1.8690),(.039,.0365,1.8690),(.049,.047,1.8760)],(.003,.0040,.0040,.003),a),.003)
f=smin(f,path([(.019,.034,1.866),(.034,.031,1.8585),(.050,.044,1.864)],(.004,.0062,.004),a),.007)   # bags
# nose
f=smin(f,path([(0,.0275,1.902),(0,.013,1.876),(0,-.0095,1.8475)],(.0072,.0080,.0082)),.012)
f=smin(f,ell((.0120,.0080,1.8410),(.0070,.0125,.0075),a),.008)
f=smax(f,-ell((.0070,.000,1.8335),(.0036,.0075,.0040),a),.002)
# mouth: the open cry
f=smin(f,ell((0,.062,1.803),(.046,.060,.046)),.020)
f=smax(f,-ell((.066,.034,1.815),(.016,.040,.025),a),.024)
f=smin(f,path([(.033,.034,1.8585),(.052,.050,1.8620),(.070,.082,1.866)],(.0085,.0095,.009),a),.010)
f=smax(f,-ell((0,.004,1.7985),(.0285,.036,.0105)),.005)
f=smin(f,path([(.0345,.026,1.7890),(.027,.0135,1.8035),(.012,.0045,1.8105),(0,.0030,1.8090)],(.0030,.0044,.0052,.0046),a),.009)
f=smin(f,path([(.0340,.026,1.7875),(.022,.0115,1.7835),(0,.0065,1.7845)],(.0030,.0046,.0056),a),.009)
f=smax(f,-ell((0,.004,1.7705),(.026,.012,.0050)),.008)
f=smin(f,ell((0,.028,1.752),(.024,.019,.0135)),.008)
f=smin(f,path([(.019,.0165,1.843),(.036,.0245,1.820),(.047,.038,1.790)],(.0035,.0050,.0030),a),.018)  # folds
f=smax(f,-path([(.0245,.0045,1.833),(.0425,.014,1.806)],(.0022,.0018),a),.004)
# thumbed planes over the whole face, as on the body
b=np.argwhere(abs(f)<.012);B=np.c_[X[b[:,0]],Y[b[:,1]],Z[b[:,2]]]
def facets(size,tilt,rise,sharp):
    c=B[rng.choice(len(B),int(.12*1.6/size**2),replace=False)];t=rng.normal(0,tilt,(len(c),3));o=rng.normal(0,rise,len(c))
    d,i=cKDTree(c).query(B,k=6,workers=-1);w=np.exp(-(d**2-d[:,:1]**2)/(sharp*size)**2);w/=w.sum(1,keepdims=True)
    return (w*(np.einsum('ijk,ijk->ij',t[i],B[:,None]-c[i])+o[i])).sum(1)
f[tuple(b.T)]-=(facets(.020,.055,.0003,.6)+facets(.0085,.045,.0001,.6)).astype('f4')
# hair: a wide mass of short curls, low over the ears
hair=smin(ell((0,.151,1.902),(.101,.108,.103)),ell((.074,.140,1.832),(.027,.058,.050),a),.03)
hair=smin(hair,ell((0,.195,1.800),(.066,.052,.050)),.03)
hair=smin(hair,path([(0,.066,1.980),(.040,.073,1.972),(.072,.088,1.940)],(.0185,.0190,.017),a),.035)
cut=np.sqrt((a/.074)**2+((z-1.852)/.112)**2)-1
hair=smax(hair,-smax(cut*.075,(y-.112),.02),.007)
n0=np.argwhere(abs(hair)<h*.8);c=n0[rng.permutation(len(n0))];P=np.c_[X[c[:,0]],Y[c[:,1]],Z[c[:,2]]]
b=np.argwhere(abs(hair)<.018);B=np.c_[X[b[:,0]],Y[b[:,1]],Z[b[:,2]]];g=np.gradient(nd.gaussian_filter(hair,3),h)
G=lambda c:np.stack([k[tuple(np.array([np.clip(np.round((c[:,j]-o)/h),0,s-1) for j,(o,s) in enumerate(zip((X[0],Y[0],Z[0]),hair.shape))]).astype(int))] for k in g],-1)
def noise(size):
    n=nd.zoom(rng.normal(0,1,[int(s*h/size)+4 for s in hair.shape]),1.,order=1);return nd.map_coordinates(n,((B-[X[0],Y[0],Z[0]])/size+1).T,order=3)
Bw=B+np.stack([noise(.018) for _ in range(3)],-1)*.0035
def locks(gap,long,deep,groove,seed):
    """Short twisted locks: each lies its own way, is longer than wide, stands out differently and laps over its neighbours."""
    R=np.random.default_rng(seed);keep=[]
    for p in P[R.permutation(len(P))[:7000]]:
        if not keep or min(np.sum((np.array(keep)-p)**2,1))>(gap*R.uniform(.75,1.35))**2:keep.append(p)
    C=np.array(keep);N=G(C);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-6
    U=np.cross(N,R.normal(size=N.shape));U/=np.linalg.norm(U,axis=1,keepdims=True);W=np.cross(N,U)
    d,i=cKDTree(C).query(Bw,k=5,workers=-1);e=Bw[:,None]-C[i];u=(e*U[i]).sum(2);w=(e*W[i]).sum(2);bend=R.normal(0,28,len(C))[i];w=w+bend*u*u
    top=R.normal(0,.30,len(C))[i];q=(1+top)-(u/(gap*long))**2-(w/(gap*.62))**2          # a mound; the highest one wins
    o=np.argsort(-q,1);k=np.arange(len(q));best=q[k,o[:,0]];ww=w[k,o[:,0]];uu=u[k,o[:,0]]
    h_=deep*np.sqrt(np.clip(best+.35,0,None));ph=R.uniform(0,6.28,len(C))[i[k,o[:,0]]]
    return h_-deep*.8+groove*np.sin(ww/(gap*.62)*5.2+uu/gap*1.3+ph)*np.clip(best+.3,0,1)
lift=locks(.0165,1.05,.0078,.0008,1)+.45*locks(.0095,1.2,.0040,.0004,2)+.0016*noise(.03)
hair[tuple(b.T)]-=lift.astype('f4')
hair=nd.gaussian_filter(hair,.8)
f=smin(f,hair,.007)
# the old head goes, the raised arms beside it stay, and the body's own neck turns into the new one
lim=np.interp(Z0,[1.70,1.765,1.785,1.805,1.85,2.04],[.066,.072,.086,.100,.108,.110]).astype('f4')
R=smax(1.742-Z0-.10*np.clip(y0-.05,-.05,.2),abs(x0)-lim,.030)                      # below nought: where the old head was
rest=smax(D,-R,.016)
f=f+1.0*np.clip(1.722-Z0,0,None)          # under the collar bones there is only the body
W=smin(rest,np.clip(f,-.03,.03),.006+.020*np.clip((1.800-Z0)/.03,0,1)*np.clip((Z0-1.697)/.02,.02,1))
soft=np.clip(1-abs(Z0-1.735)/.05,0,1)*np.clip((.105-abs(x0))/.03,0,1);W=W+(nd.gaussian_filter(W,2.5)-W)*soft*np.clip(1-np.clip(1.748-Z0,-.012,0)/-.012,0,1)
v,t,_,_=marching_cubes(np.pad(W,1,constant_values=1.),0.);v=(v-1)*h+[X[0],Y[0],Z[0]]
man=lambda V,F:m3.Manifold(m3.Mesh(np.asarray(V,'f4'),np.asarray(F,'u4')))
def clean(m):
    M=m3.Manifold()
    for c in m.split(only_watertight=True):
        if len(c.faces)<1500:continue
        if c.volume<0:c.invert()
        M=M+man(c.vertices,c.faces)
    return M
lo=LO+.004;hi=HI-[.004,.004,0]
box=m3.Manifold.cube((hi-lo).tolist()).translate(lo.tolist());box2=m3.Manifold.cube((hi-lo+.003).tolist()).translate((lo-.0015).tolist())
body=clean(trimesh.Trimesh(V,F,process=True));new=clean(trimesh.Trimesh(v,t))
M=(body-box)+(new^box2);M=max(M.decompose(),key=lambda c:c.volume());g=M.to_mesh();print(M.status(),M.num_tri(),body.num_tri(),new.num_tri(),new.volume(),(new^box2).num_tri())
p=np.asarray(g.vert_properties)[:,:3].astype(float);t=np.asarray(g.tri_verts)
# the cut's own edge is rubbed away
from scipy.sparse import coo_matrix
import warnings
_,inv=np.unique(np.round(p/2e-5).astype(int),axis=0,return_inverse=True);inv=inv.ravel();n=inv.max()+1;P1=np.zeros((n,3));P1[inv]=p;t=inv[t];t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
q=(P1-(lo+hi)/2);half=(hi-lo)/2;dist=np.max(abs(q)-half,1);w=np.clip(1.6-abs(dist)/.004,0,1)
e=np.r_[t[:,:2],t[:,1:],t[:,[2,0]]];A=coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(n,n)).tocsr();A.data[:]=1;deg=np.asarray(A.sum(1)).ravel()
for _ in range(25):P1+=((A@P1)/np.maximum(deg,1)[:,None]-P1)*w[:,None]*.6
np.savez(sys.argv[2],v=P1.astype('f4'),f=t.astype('u4'))
