"""Anny laid into the Slave: finds joints and build so that skin weights can be lent to the scan"""
import sys,math,numpy as np,torch,trimesh
sys.path.insert(0,'/home/user/paris-exposition/tools/sculpture/body')
from person import *
from scipy.spatial import cKDTree
torch.set_num_threads(4)
d=np.load('slave.npz');V,F=d['v'],d['f'];M=trimesh.Trimesh(V,F,process=False);VN=M.vertex_normals
I=trimesh.ray.ray_pyembree.RayMeshIntersector(M,scale_to_box=False)
def hits(x,y):
    l,_,_=I.intersects_location([[x,y,2.]],[[0,0,-1.]]);return np.sort(l[:,2])[::-1]
surf={'breast.R':(-.135,1.265),'breast.L':(.055,1.28),'navel':(-.033,1.065),'nose':(.058,1.525),'chin':(.03,1.478)}
joint={'elbow.R':(-.168,1.12),'wrist.R':(-.165,.885),'elbow.L':(.185,1.12),'wrist.L':(.045,.925),'shoulder.R':(-.16,1.385),'shoulder.L':(.15,1.385),
 'knee.R':(-.055,.51),'knee.L':(.095,.53),'ankle.R':(.012,.20),'ankle.L':(.088,.165)}
P={}
for k,(x,y) in surf.items():P[k]=np.array([x,y,hits(x,y)[0]])
for k,(x,y) in joint.items():
    h=hits(x,y);P[k]=np.array([x,y,(h[0]+h[1])/2])
for k,v in P.items():print(k,v.round(3))
who=Person('woman');S=[n for n in BENDS];
par={'pose':torch.zeros(len(BENDS),3),'build':who.p0.clone(),'head':T([0.]),'scale':T([math.log(.97)]),'turn':T([0,0,0.]),'place':T([0,.88,.03])}
par['pose'][BENDS.index('upperarm01.L')]=T([0,.6,0]);par['pose'][BENDS.index('upperarm01.R')]=T([0,-.6,0])
rest=par['pose'].clone()
for v in par.values():v.requires_grad_(True)
above=torch.sigmoid((T(who.rest[:,1])-float(who.rest[who.point['chin'],1]))/.02);ofh=above*T(np.isin(np.arange(len(who.rest)),who.part('head','eye','neck03')))
def body(p):
    r=turn(p['pose']);v,b=who.pose({bone[n]:r[i] for i,n in enumerate(BENDS)},p['build'].clamp(0,1))
    c=b[bone['neck03']];v=v+(v-c)*ofh[:,None]*(torch.exp(p['head'])-1);m=b[bone['root']];y=turn(p['turn'][None])[0]*torch.exp(p['scale'])
    return (v-m)@y.T+p['place'],(b-m)@y.T+p['place']
f=who.faces;f=np.vstack([f[:,[0,1,2]],f[:,[0,2,3]]]) if f.shape[1]==4 else f;ft=torch.tensor(f.astype('i8'))
used=np.unique(f);tree=cKDTree(V)
hand=np.isin(np.arange(len(who.rest)),who.part('finger','metac'));eye=np.isin(np.arange(len(who.rest)),who.part('eye','tongue'))
use=np.array([i for i in used if not hand[i] and not eye[i]])
def normals(v):
    n=torch.zeros_like(v);c=torch.cross(v[ft[:,1]]-v[ft[:,0]],v[ft[:,2]]-v[ft[:,0]],dim=1)
    for k in range(3):n.index_add_(0,ft[:,k],c)
    return n/n.norm(dim=1,keepdim=True).clamp_min(1e-12)
opt=torch.optim.Adam([{'params':[par['pose'],par['turn'],par['place'],par['head']],'lr':.02},{'params':[par['build'],par['scale']],'lr':.01}])
N=700
for k in range(N):
    if k==550:
        for g in opt.param_groups:g['lr']*=.25
    opt.zero_grad();v,b=body(par);l=0
    w=1. if k<250 else .15
    for n,q in P.items():
        a=v[who.point[n]] if n in who.point else b[bone[who.joint[n]]]
        l=l+w*(((a-T(q))/.012)**2).sum().add(1).log()*2
    if k>=250:
        if k%5==0:
            with torch.no_grad():
                vn=v.detach().numpy();nn=normals(v).numpy()
                dd,ii=tree.query(vn[use],k=12);ok=(VN[ii]*nn[use][:,None]).sum(-1)>.6;dd=np.where(ok,dd,9);j=dd.argmin(1);di=dd[np.arange(len(use)),j];g=di<(.06 if k<450 else .035);ix=torch.tensor(use[g]);jj=ii[np.arange(len(use)),j][g];tp=T(V[jj]);tn=T(VN[jj])
        e=((v[ix]-tp)*tn).sum(1);e2=(v[ix]-tp).norm(dim=1)
        l=l+400*(torch.sqrt(1e-6+(e/.01)**2).mean()+.15*(e2/.01).mean())*.5
    l=l+.5*(((par['pose']-rest)/STIFF[:,None])**2).sum()+(((par['build']-who.p0)/T([.05,.2,.4,.4,.4,.4]))**2).sum()+(par['head']/.12).square().sum()
    l.backward();opt.step()
    if k%100==99:print(k,round(l.item(),1),(g.mean().round(3),(di[g]*1000).mean().round(2)) if k>=250 else '',flush=True)
v,b=[q.detach().numpy() for q in body(par)]
print({n:np.round(np.linalg.norm((v[who.point[n]] if n in who.point else b[bone[who.joint[n]]])-q)*1000) for n,q in P.items()});print(par['build'],par['head'],par['scale'])
torch.save({k:x.detach() for k,x in par.items()},'reg.pt');np.savez('reg.npz',v=v,b=b,f=f)
