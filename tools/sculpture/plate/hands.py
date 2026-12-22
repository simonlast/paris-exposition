"""Both hands of Kuna's figure rebuilt finger by finger. Every joint is given as a pixel of A45678S and a depth, so the plate places it."""
import sys;sys.path.insert(0,'../nude')
from rays import *
import trimesh,manifold3d as m3
from handlib import seg,smin,finger
from weldn import field
from scipy import ndimage as nd
from skimage.measure import marching_cubes
def at(u,v,d): e=ray(u,v);return O+e*(d/(e@Fw))
man=lambda V,F:m3.Manifold(m3.Mesh(np.asarray(V,'f4'),np.asarray(F,'u4')))
def prism(poly,d0,d1): return m3.Manifold.hull_points([at(u,v,d).tolist() for u,v in poly for d in(d0,d1)])
from rl import Scan
def hand(P,arm,wrist,pw,rows,rad,thumb,tr,pr=.0085,heel=()):
    p=None
    for i,r in enumerate(rows):
        s=seg(P,wrist+(rows[i][0]-np.mean([k[0] for k in rows],0))*.45,r[0],pw,pr);p=s if p is None else smin(p,s,.007)
    f=smin(seg(P,arm[0],arm[1],arm[2],arm[3]),seg(P,arm[1],wrist,arm[3],pw*1.15),.004);
    for a,b,c,d in heel: p=smin(p,seg(P,a,b,c,d),.010)
    f=smin(f,p,.014);fs=None
    for r,(a,b) in zip(rows,rad):
        s=finger(P,r,a,b);fs=s if fs is None else smin(fs,s,.0010)
    f=smin(f,fs,.004);t=None
    for i in range(len(thumb)-1):
        s=seg(P,thumb[i],thumb[i+1],tr[i],tr[i+1]);t=s if t is None else smin(t,s,.002)
    return smin(f,t,.006)
def put(M,cut,fn,pts,joint,k=.008,h=.0012,pad=.024,sig=5,groove=None):
    A=(M-cut).to_mesh();LO,HI=pts.min(0)-pad,pts.max(0)+pad
    D,X,Y,Z,h=field(np.asarray(A.vert_properties)[:,:3].astype(float),np.asarray(A.tri_verts),LO,HI,h=h,reach=.012,N=900000)
    G=np.stack(np.meshgrid(X,Y,Z,indexing='ij'),-1);H=np.concatenate([fn(g[None])for g in G],0) if fn else np.full(D.shape,.03);F=smin(D,np.minimum(H,.03),k) if fn else D
    d=np.linalg.norm(G-joint[0],axis=-1);w=np.clip((joint[1]-d)/(joint[1]*.45),0,1);w=w*w*(3-2*w);S=nd.gaussian_filter(np.clip(F,-.012,.012),sig);F=F+(S-F)*w
    if groove: Q=np.concatenate([groove(g[None])for g in G],0);F=-smin(-F,np.minimum(Q,.03),.0022)
    v,t,_,_=marching_cubes(np.pad(F,1,constant_values=1.),0.);v=(v-1)*h+[X[0],Y[0],Z[0]];B=m3.Manifold()
    for c in trimesh.Trimesh(v,t).split(only_watertight=True):
        if len(c.faces)<1500: continue
        if c.volume<0:c.invert()
        B=B+man(c.vertices,c.faces)
    box=m3.Manifold.cube((HI-LO).tolist()).translate(LO.tolist());big=m3.Manifold.cube((HI-LO+.003).tolist()).translate((LO-.0015).tolist());return (M-cut-box)+(B^big)
A=lambda l:[at(*p) for p in l]
RR=[A(l) for l in([(529,939,1.946),(530,927,1.948),(534,911,1.958),(540,900,1.968)],[(530,937,1.957),(531,923,1.960),(536,907,1.970),(542,896,1.980)],[(531,935,1.968),(532,921,1.972),(537,905,1.981),(543,895,1.990)],[(533,935,1.979),(534,922,1.983),(538,908,1.990),(543,899,1.997)])]
RT=A([(557,956,1.984),(562,944,1.992),(559,930,1.992),(556,919,1.988)])
right=lambda P:hand(P,(*A([(556,990,1.968),(558,975,1.972)]),.0215,.0200),at(556,965,1.974),.0118,RR,((.0061,.0044),(.0066,.0048),(.0067,.0049),(.0065,.0048)),RT,(.0105,.0076,.0066,.0052),heel=[(*A([(557,966,1.964),(533,944,1.952)]),.0150,.0098),(*A([(560,966,1.982),(538,944,1.974)]),.0140,.0095)])
RC=prism([(520,950),(545,981),(577,985),(592,965),(584,940),(568,925),(552,913),(512,905),(505,945)],1.86,1.991)+prism([(505,920),(546,920),(544,885),(512,872)],1.86,1.99)
LL=[A(l) for l in([(663,889,1.976),(662.5,872,1.974),(663,861,1.960),(664,856,1.946)],[(670.5,886,1.971),(669.5,869,1.968),(668.5,857,1.952),(669,853,1.936)],[(678,887,1.965),(677,871,1.960),(675.5,860,1.944),(675,857,1.930)],[(685,891,1.958),(685,877,1.953),(683.5,869,1.940),(682.5,867,1.929)])]
LT=A([(656,911,1.957),(653.5,899,1.949),(654.5,887,1.942),(657.5,877,1.940)])
left=lambda P:hand(P,(*A([(656,942,1.957),(658,930,1.956)]),.0215,.0200),at(665,918,1.956),.0128,LL,((.0062,.0047),(.0065,.0049),(.0063,.0047),(.0056,.0042)),LT,(.0115,.0080,.0068,.0052),heel=[(*A([(667,926,1.957),(681,897,1.959)]),.0165,.0120),(*A([(662,922,1.957),(668,900,1.967)]),.0150,.0110)])
LC=prism([(638,926),(700,922),(712,880),(700,836),(655,836),(651,870),(640,896)],1.84,1.995)
al=lambda *g:np.array([p for l in g for p in l])
if __name__=='__main__':
    q=np.load(sys.argv[1]);M=man(q['v'],q['f'])
    M=put(M,RC,right,al(*RR,RT,A([(545,1012,1.966),(580,1000,1.96)])),(at(562,980,1.972),.056));M=put(M,LC,left,al(*LL,LT,A([(652,962,1.956),(640,940,1.96)])),(at(656,933,1.956),.056))
    E=m3.Manifold()
    def hit(o,d): g=M.to_mesh();S=Scan(np.asarray(g.vert_properties)[:,:3].astype(float),np.asarray(g.tri_verts));t,B,p=S.cast(np.array([o],float),np.array([d],float));return p[0]
    B_=[('x',.332,-.022,.062,7),('-x',.352,-.030,.026,7),('-x',.236,.034,.032,7),('-x',.428,.008,.022,7),('-x',.352,.028,.030,6),('-x',.295,.034,.034,6)]
    for a,y_,z_,r_,sg in B_:
        c=hit([1 if a=='x' else -1,y_,z_],[-1 if a=='x' else 1,0,0]);print(c);M=put(M,E,None,np.array([c-r_*.7,c+r_*.7]),(c,r_),sig=sg)
    c=np.array([.0,.44,-.065]);M=put(M,E,None,np.array([c-.075,c+.075]),(c,.095),sig=2.6)
    for v_ in(965,990,1015):
        c=hit(O,ray(630,v_));print('cloth',c);M=put(M,E,None,np.array([c-.02,c+.02]),(c,.026),sig=4)
    g=M.to_mesh();np.savez(sys.argv[2],v=np.asarray(g.vert_properties)[:,:3],f=np.asarray(g.tri_verts));print(M.status(),M.num_tri(),len(M.decompose()))
