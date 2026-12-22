import sys;sys.path.append('/home/user/w/nude')
import numpy as np,trimesh,manifold3d as m3
from scipy.optimize import least_squares
from scipy import ndimage as nd
from cams import C,proj
from place import world
p=np.load('place.npy');sc=p[1]
d=np.load('wz2.npz');v=d['v'].astype(float);f=d['f'];n=np.asarray(trimesh.Trimesh(v,f,process=False).vertex_normals).copy()
# short hair, combed back close to the skull
c=np.array([0,.262,-.036]);fd=np.array([0,.55,.835]);fd/=np.linalg.norm(fd);u=np.array([0,fd[2],-fd[1]]);q=v-c;a=q@fd;b=q@u;x=q[:,0];rr=np.linalg.norm(q,axis=1)
line=np.where(b>0,.004+.42*b,-.004+.25*b)-.012*np.exp(-((b+.004)/.012)**2)*0;h=np.clip((line-a)/.004,0,1)*np.clip((b+.040)/.010,0,1)*(rr<.075)*(v[:,1]>.205)
rng=np.random.default_rng(4);tab=nd.gaussian_filter1d(rng.normal(size=720),2.0,mode='wrap');tab/=tab.std();tb2=nd.gaussian_filter1d(rng.normal(size=720),4.5,mode='wrap');tb2/=tb2.std()
s=np.degrees(np.arctan2(x,b))+a*260*np.sign(x)*.35;k=lambda t:np.interp((s*2)%720,np.arange(720),t)
v=v+n*(h*(.0009+.00055*k(tab)+.0007*k(tb2)))[:,None]
# to metres; the figure keeps its own frame: she faces +z, feet on the dome
W=(v+[0,.5,0])*sc
org=lambda P:P    # world -> local
a0=p[0];co,si=np.cos(a0),np.sin(a0)
def loc(P): r=np.asarray(P)-p[2:5];return np.array([r[0]*co-r[2]*si,r[1],r[0]*si+r[2]*co])
def triang(sp,pp):
    t1=np.array(sp)*1.28;t2=np.array(pp,float)+[p[5],p[6]]
    g=least_squares(lambda P:np.r_[proj(C['S'],[P])[0]-t1,(proj(C['P'],[P])[0]-t2)],[36,4.4,170]);print('residual',g.fun.round(1));return g.x
tip=loc(triang((106,101),(386,652)));print('tip',tip.round(3))
grip=(v[(v[:,0]<-.12)&(v[:,1]>.455)&(v[:,1]<.492)].mean(0)+[0,.5,0])*sc;top=W[(v[:,0]<-.12)&(v[:,1]>.488)].mean(0);print('knob',grip.round(3),top.round(3),'blade',np.linalg.norm(tip-grip))
man=lambda V,F:m3.Manifold(m3.Mesh(np.asarray(V,'f4'),np.asarray(F,'u4')))
ax=tip-grip;Lg=np.linalg.norm(ax);ax/=Lg;e1=np.cross(ax,[0,0,1.]);e1/=np.linalg.norm(e1);e2=np.cross(ax,e1)
def blade():
    ts=np.r_[0,.02,.04,np.linspace(.06,1,40)];V=[]
    for t in ts:
        w=np.interp(t,[0,.05,1],[.030,.028,.0035]);th=np.interp(t,[0,.05,1],[.019,.017,.003])
        for g in np.linspace(0,2*np.pi,24,endpoint=False):
            r=1/(abs(np.cos(g))**1.15+abs(np.sin(g))**1.15)**(1/1.15);V.append(grip+ax*t*Lg+e1*w*r*np.cos(g)+e2*th*r*np.sin(g))
    m=len(ts);V=np.array(V);i=np.arange(m-1)[:,None]*24+np.arange(24);j=np.arange(m-1)[:,None]*24+(np.arange(24)+1)%24;F=np.vstack([np.c_[i.ravel(),j.ravel(),(i+24).ravel()],np.c_[j.ravel(),(j+24).ravel(),(i+24).ravel()]]);e=len(V);V=np.vstack([V,V[:24].mean(0),V[-24:].mean(0)]);z=np.arange(24);w=(z+1)%24
    F=np.vstack([F,np.c_[w,z,np.full(24,e)],np.c_[z+(m-1)*24,w+(m-1)*24,np.full(24,e+1)]]);t=trimesh.Trimesh(V,F,process=False)
    if t.volume<0: t.invert()
    return man(t.vertices,t.faces)
# the half ball she stands on, with its low rim
feet=W[W[:,1]<.03];fc=np.array([feet[:,0].mean(),feet[:,2].mean()]);print('feet',feet.min(0).round(3),feet.max(0).round(3))
R,H=.392,.392;pr=[(0,0),(.396,0),(.398,.010),(.392,.016)]+[(R*np.cos(t),.012+(H-.012)*np.sin(t)) for t in np.linspace(.03,np.pi/2,60)];pr[-1]=(0,H)
cs=m3.CrossSection([np.array(pr)]);D=cs.revolve(256).rotate([-90,0,0]).translate([fc[0],0,fc[1]]);bb=D.bounding_box();print('dome',np.round(bb,3))
lift=H-.012      # toes sink a little into the crown of the ball
from toes import shod
F=shod(W,f,fc).translate([0,lift,0]);
def rod(a,b,ra,rb):
    L=np.linalg.norm(b-a);w=(b-a)/L;q=m3.Manifold.cylinder(L,ra,rb,32);z=np.array([0,0,1.]);T=trimesh.geometry.align_vectors(z,w);T[:3,3]=a;return q.transform(T[:3,:])
end=grip-ax*.262
B=(blade()+rod(grip,end,.0135,.0135)+rod(end+ax*.022,end-ax*.004,.0165,.0195)).translate([0,lift,0]);U=F+D+B;print(U.status(),U.num_tri());g=U.translate([-fc[0],0,-fc[1]]).to_mesh();V,T=np.asarray(g.vert_properties)[:,:3].astype(float),np.asarray(g.tri_verts)
k=max(trimesh.Trimesh(V,T,process=False).split(only_watertight=False),key=lambda q:len(q.faces));V,T=k.vertices,k.faces
np.savez('U.npz',v=V,f=T);import trimesh.remesh as rm
V,T=rm.subdivide_to_size(V,T,.014,max_iter=8);t=trimesh.Trimesh(V,T,process=True);import pack
# settle the seam between new ankles and old shins
import scipy.sparse as sp
E_=t.edges_unique;P_=np.asarray(t.vertices).copy();A_=sp.coo_matrix((np.ones(2*len(E_)),(np.r_[E_[:,0],E_[:,1]],np.r_[E_[:,1],E_[:,0]])),shape=(len(P_),)*2).tocsr();A_=sp.diags(1/np.maximum(np.asarray(A_.sum(1)).ravel(),1))@A_
yy=P_[:,1]-lift;g_=lambda a,b:np.clip((yy-a)/(b-a),0,1);w_=(g_(.125,.20)*(1-g_(.33,.39))*(yy>.1))[:,None]
i_=np.where(w_[:,0]>0)[0];Ai=A_[i_]
for _ in range(60): P_[i_]+=.5*w_[i_]*(Ai@P_-P_[i_])
t=trimesh.Trimesh(P_,t.faces,process=False)
np.savez('J.npz',v=t.vertices.astype('f4'),f=t.faces.astype('i4'),n=pack.normals(np.asarray(t.vertices),np.asarray(t.faces)).astype('f4'),up=1);print(len(t.faces),t.bounds.round(3))
P=p[2:5]+np.array([fc[0]*co+fc[1]*si,-lift,-fc[0]*si+fc[1]*co]);print('site',P.round(3),'facing',np.degrees(a0).round(1))
