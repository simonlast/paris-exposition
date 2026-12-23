exec(open('parts.py').read())
q=np.load('groups.npz');jb=new(np.load('f0.npz')['b']);J0=new(np.load('w0.npz')['b']-[0,.03,0])
from importlib import import_module
bones=np.load('bones.npy',allow_pickle=True).tolist();J=lambda n:jb[bones.index(n)]
print({n:J(n).round(3).tolist() for n in('foot.L','foot.R','lowerleg01.L','lowerleg01.R','wrist.L','wrist.R','upperarm01.L','upperarm01.R','head')})
sole=new([0,np.load('f0.npz')['v'][:,1].min()+.012,0])[1];print('sole',sole)
def put(R,s,t,c,ax,weight,pad=1.25,op='mix'):
    """copy the old shape inside the ellipsoid round c (old frame) through the turn"""
    global F
    c=np.array(c);C=s*R@c+t;r=max(ax)*s*pad;sl,G=box(C-r,C+r);o=(G-t)@R/s;w=weight(o,np.linalg.norm((o-c)/np.array(ax),axis=-1));f=Fold(o)*s;F[sl]=F[sl]*(1-w)+np.clip(f,-8*h,8*h)*w
T={}
for k in('head','handL','handR'):T[k]=fitrot(A[q[k]],B[q[k]],scale=1.09 if k=='head' else .97)
put(*T['head'],[-.0138,.447,.018],[.080,.080,.100],lambda o,e:S((1.15-e)/.2)*S((o[...,1]-.392-.25*np.clip(-.02-o[...,2],0,1))/.018))
#put(*T['handL'],[.150,.372,.010],[.036,.052,.040],lambda o,e:S((1.2-e)/.35))
put(*T['handR'],[-.150,-.030,.064],[.034,.065,.030],lambda o,e:S((1.2-e)/.35))
# feet stand flat; each points the way the fitted foot points
V=new(np.load('f0.npz')['v']);
for k,x,sg in(('footL',.016,1),('footR',-.036,-1)):
    ix_=q[k];p=V[ix_];d=p[np.argsort(-p[:,2])[:40]].mean(0)-p[np.argsort(p[:,2])[:40]].mean(0);yaw=np.arctan2(d[0],d[2]);print(k,np.degrees(yaw).round(1))
    yaw=np.clip(yaw,-.2,.45);R=np.array([[np.cos(yaw),0,np.sin(yaw)],[0,1,0],[-np.sin(yaw),0,np.cos(yaw)]]);s=.97;an=np.array([.027 if sg>0 else -.034,-.4985,.010 if sg>0 else 0.]);tgt=J('foot.'+k[-1]).copy();tgt[1]=sole;t=tgt-s*R@an
    put(R,s,t,[x,-.47,.045],[.042 if sg>0 else .040,.062,.070],lambda o,e:S((1.25-e)/.3)*S((-.425-o[...,1])/.025)*S((sg*(o[...,0]+.0095)+.0035)/.003))
np.savez('Fp.npz',F=F,lo=lo,sole=sole,**{'T'+k:np.r_[T[k][0].ravel(),T[k][1],T[k][2]] for k in T})
# --- wrist, and the garland closed behind both hands
from hand import seg
print('wrist',J('wrist.R'),J('lowerarm01.R'))
e_,w_=J('lowerarm01.R'),J('wrist.R');m_=e_*.45+w_*.55
RH=lambda p:T['handR'][1]*T['handR'][0]@np.array(p)+T['handR'][2];LH=lambda p:T['handL'][1]*T['handL'][0]@np.array(p)+T['handL'][2]
a1,a2=RH([-.150,.060,.0605]),RH([-.1505,.004,.0625]);sl,G=box(np.minimum(a1,a2)-.05,np.maximum(a1,a2)+.05);F[sl]=smin(F[sl],seg(G,list(a1),list(a2),.0190,.0150),.010)
from hand import hand
HD=lambda p:T['head'][1]*T['head'][0]@np.array(p)+T['head'][2]
TH=RH([-.150,-.030,.064]);exec(open('arm.py').read())
h1,h2=RH([-.127,.004,.050]),RH([-.124,-.055,.044]);sl,G=box(np.minimum(h1,h2)-.04,np.maximum(h1,h2)+.04);F[sl]=smin(F[sl],seg(G,list(h1),list(h2),.015,.013),.012)
sl,G=box((-.20,-.16,-.04),(-.03,.02,.09));F[sl]=smin(F[sl],seg(G,[-.132,-.090,.024],[-.108,-.030,.034],.031,.024),.014)
for n_ in('foot.L','foot.R'):
    c_=J(n_).copy();c_[1]=sole+.066;sl,G=box(c_-.06,c_+.06);w=S((.045-np.linalg.norm((G-c_)*[1,1.5,1],axis=-1))/.02);f=F[sl]
    for _ in range(3):f=f*(1-w)+nd.gaussian_filter(f,3)*w
    F[sl]=f
TH=RH([-.150,-.030,.064]);exec(open('leg.py').read())
# --- the garland over her far shoulder: the plate shows its flowers between her neck and her arm
from hand import seg
def tube(G,p,r):
    q=None
    for a,b,c,e in zip(p[:-1],p[1:],r[:-1],r[1:]):t=seg(G,list(a),list(b),c,e);q=t if q is None else np.minimum(q,t)
    return q
from scipy.interpolate import PchipInterpolator as pc
P_=np.array([[.03,.352,-.060],[-.035,.348,-.042],[-.090,.322,-.012],[-.126,.283,.008],[-.150,.230,.008],[-.166,.165,.0],[-.172,.10,-.012]]);t_=np.linspace(0,6,25)
sl,G=box(P_.min(0)-.06,P_.max(0)+.06);F[sl]=smin(F[sl],tube(G,pc(range(7),P_)(t_),pc(range(7),[.030,.031,.030,.031,.033,.035,.036])(t_)),.010)
sl,G=box((.086,-.60,.024),(.125,-.44,.17));F[sl]=8*h
# --- seams along both arms taken out
def calm(pts,r,s_,n=2):
    p=np.array(pts);sl,G=box(p.min(0)-r-.02,p.max(0)+r+.02);d_=np.min([seg(G,list(a),list(b),0,0) for a,b in zip(p[:-1],p[1:])],0);w=S((r-d_)/.012);f=F[sl]
    for _ in range(n):f=f*(1-w)+nd.gaussian_filter(f,s_)*w
    F[sl]=f
calm([J('upperarm01.R')+np.array([-.006,-.004,.0]),J('lowerarm01.R'),J('lowerarm01.R')*.2+J('wrist.R')*.8],.043,4.,3)

# --- the slab, flat
sl,G=box((-.33,-.60,-.14),(.33,sole+.003,.17));F[sl]=np.where(G[...,1]<sole-.0005,8*h,F[sl])
X,Y,Z=G[...,0],G[...,1],G[...,2]
def slab(x0,x1,y0,y1,z0,z1,r):
    q=np.stack([abs(X-(x0+x1)/2)-(x1-x0)/2+r,abs(Y-(y0+y1)/2)-(y1-y0)/2+r,abs(Z-(z0+z1)/2)-(z1-z0)/2+r],-1);return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
j=int((sole+.002-lo[1])/h)+1;foot=F[sl[0],j:j+1,sl[2]];bot=new([0,0,0])[1]
near=np.maximum(np.maximum(foot,np.where(Z>.02,.122,.098)-X),np.maximum(Y-sole-.004,bot+.004-Y))
F[sl]=np.clip(np.minimum.reduce([F[sl],near,slab(-.263,.095,bot+.012,sole,-.066,.092,.003),slab(-.2902,.3024,bot,bot+.0155,-.118,.070,.0015),slab(-.272,.103,bot,bot+.0155,.0,.100,.0015)]),-8*h,8*h)
F=nd.gaussian_filter(F,.6)
a_,b_,_,_=marching_cubes(F,0);m=trimesh.Trimesh(a_*h+lo,b_,process=False);p=m.split(only_watertight=False);m=max(p,key=lambda e:len(e.faces));print([len(e.faces) for e in p][:5]);np.savez('P1.npz',v=m.vertices.astype('f4'),f=m.faces.astype('i4'),up=1)
