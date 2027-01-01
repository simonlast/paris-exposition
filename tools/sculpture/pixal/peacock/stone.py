"""stone.py in.npz out.npz : basin and pillar without the lumps of the shape model, the two raised rims down the edge of the pillar, and his feet. Rims and feet lie on their pixels in A47896S; how the toes spread is a peafowl's, the print shows them only as a blurred fan"""
import sys,os,numpy as np,scipy.sparse as ss,trimesh,manifold3d as m3;sys.path.insert(0,os.environ.get('PIXAL',os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')));from folds import clean,sm;from solid import fair;from volute import roll,put
z=np.load(sys.argv[1]);V,F=clean(z['v'],z['f']);P=np.load('o/cams.npz')['a'];O=-np.linalg.inv(P[:,:3])@P[:,3]
LEGS=[np.array([[.325,1.80,-.281],[.331,1.72,-.261]]),np.array([[.376,1.80,-.205],[.392,1.725,-.194]])]
def off(p,a,b):t=np.clip(((p-a)@(b-a))/((b-a)@(b-a)),0,1);return np.linalg.norm(p-a-t[:,None]*(b-a),axis=1)
w=sm((1.76-V[:,1])/.03)*sm((V[:,1]-.60)/.08)
for a,b in LEGS:w*=np.where(V[:,1]>1.70,sm((off(V,a,b)-.014)/.012),1)
for c,ax,l,r in (((-.29,.69,.93),(.70,0,.71),.06,.095),((.485,1.62,-.206),(.36,0,.93),.14,.074)): # the two scrolls keep their edges
    c,ax=np.array(c),np.array(ax)/np.linalg.norm(ax);w*=sm((off(V,c-ax*l,c+ax*l)-r)/.03)
for k in range(2):V=V+(fair(V,F,.013)-V)*w[:,None]
# the wall of the basin is one round sweep, without the hammered look
q=np.c_[V,np.ones(len(V))]@P.T;q=q[:,:2]/q[:,2:];b=w*sm((292-q[:,0])/25)*sm((V[:,1]-.70)/.05)*sm((1.02-V[:,1])/.04);V=V+(fair(V,F,.05)-V)*b[:,None]
# a boxy knob the shape model left on the wall behind his feet
k=sm((.095-np.linalg.norm(V-[.25,1.765,-.14],axis=1))/.035)
for a,b in LEGS:k*=sm((off(V,a+[0,.1,0],b)-.016)/.015)
i=np.where(k>0)[0];no=np.full(len(V),-1);no[i]=np.arange(len(i));e=trimesh.Trimesh(V,F,process=False).edges_unique;e=no[e];e=e[(e>=0).all(1)];A=ss.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(i),)*2).tocsr();A=ss.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A;p=V[i]
for _ in range(2500):p+=(A@p-p)*(.8*k[i])[:,None]
V[i]=p
# the rims: polylines in the print, raised where they are in sight
A=[(325.7,753.6),(318.6,762),(315.7,770.7),(312.9,782),(311.6,799),(312,820.7),(313,842),(315,863.6),(315.4,885),(311.4,899),(303,902)];B=[(317,742),(308.6,749),(304,760.7),(302,785),(301.4,806),(303,828)]
m=trimesh.Trimesh(V,F,process=False);n=np.array(m.vertex_normals);q=np.c_[V,np.ones(len(V))]@P.T;q=q[:,:2]/q[:,2:];near=(q[:,0]>292)&(q[:,0]<335)&(q[:,1]>735)&(q[:,1]<910)&(V[:,1]>.75)
i=np.where(near)[0];d=O-V[i];d/=np.linalg.norm(d,axis=1)[:,None];rt=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False);i=i[~rt.intersects_any(V[i]+n[i]*.004+d*.004,d)]
from scipy.interpolate import PchipInterpolator as C
for L,h,fade in((A,.011,0),(B,.008,1)):
    p=np.array(L);t=np.arange(len(p));s=np.linspace(0,len(p)-1,240);c=np.c_[C(t,p[:,0])(s),C(t,p[:,1])(s)];D=np.linalg.norm(q[i][:,None]-c[None],axis=2);j=D.argmin(1);D=D.min(1);e=s[j]/(len(p)-1);g=np.exp(-(D/1.7)**4)*sm(e/.08)*sm((1-e)/(.35 if fade else .08));V[i]+=n[i]*(h*g)[:,None];print('rim over',(g>.5).sum(),'points')
# feet: three toes forward, one back, each with a claw, lying on the ledge
m=trimesh.Trimesh(V,F,process=False);rt=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False);S=[];CUT=[]
def ledge(p):
    a=rt.intersects_location(np.array([[p[0],1.708,p[2]]])+[0,.05,0],np.array([[0,-1.,0]]),multiple_hits=True)[0];a=a[a[:,1]>1.60];return a[:,1]
def cone(a,b,ra,rb):
    s=[trimesh.creation.icosphere(2,r).apply_translation(p) for p,r in((a,ra),(b,rb))];return trimesh.convex.convex_hull(np.r_[s[0].vertices,s[1].vertices])
fw=np.array([.93,0,-.36]);fw/=np.linalg.norm(fw);sd=np.cross([0,1,0],fw)
for (a,b),turn in zip(LEGS,(.10,-.10)):
    base=b.copy();g=ledge(base+fw*.03);y0=g.max() if len(g) else 1.70;print('ledge',g.round(3))
    base[1]=y0+.007;top=a+(a-b)*.25;S.append(cone(top,base,.0095,.0105));e=trimesh.creation.cylinder(.034,1,sections=48);e.apply_transform(trimesh.geometry.align_vectors([0,0,1],[0,1,0]));mid=(a+b)/2;e.apply_scale([1,.05,1]);e.apply_translation([mid[0],1.775,mid[2]]);CUT.append(e) # the old leg goes, torn spur and all
    for ang,l in((-.42,.066),(0,.078),(.42,.066),(np.pi-.15,.034)):
        ang+=turn;d=np.cos(ang)*fw+np.sin(ang)*sd;pts=[base]
        for f,hh in((.28,.0105),(.62,.0075),(1.,.004)):
            p=base+d*l*f;g=ledge(p);y=g.max() if len(g) and g.max()<y0+.02 else y0;p[1]=max(y,y0-.03)+hh;pts.append(p)
        for p,k,r,r2 in zip(pts[:-1],pts[1:],(.0105,.0090,.0080),(.0090,.0080,.0060)):S.append(cone(p,k,r,r2))
        S.append(cone(pts[-1],pts[-1]+d*.012-[0,.006,0],.0045,.0012))
# the upper scroll anew on the same place: the ends of the first one were frayed
ax=np.array([.36,0,.93]);c=np.array([.485,1.619,-.206]);S.append(put(roll(.071,.285,True,h=.0018,turns=1.6,wave=.0006),c,ax))
M=lambda t:m3.Manifold(m3.Mesh64(np.asarray(t.vertices,float),np.asarray(t.faces).astype('u8')))
o=m3.Manifold.batch_boolean([M(m)-M(CUT[0])-M(CUT[1])]+[M(s) for s in S],m3.OpType.Add);o=max(o.decompose(),key=lambda p:p.volume()).to_mesh64();v=np.array(o.vert_properties)[:,:3];print('closed',len(v));np.savez(sys.argv[2],v=v,f=np.array(o.tri_verts).astype('i4'))
