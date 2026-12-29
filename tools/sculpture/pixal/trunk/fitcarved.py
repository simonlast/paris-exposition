"""fitcarved.py : a really carved standing woman (Powers, Greek Slave, CC0), mirrored, laid on the computed shape. Turned and scaled, bent with broad moves only, her head turned to the profile the photograph shows. Arms, pillar and base are left off. o/carved.npz"""
import numpy as np,trimesh;from scipy.spatial import cKDTree as KD;from scipy.spatial.transform import Rotation as Ro;from scipy.optimize import least_squares
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
z=np.load('o/slave1.npz');v0,f=z['v'].astype(float),z['f'];m=trimesh.Trimesh(v0,f,process=False);f=f if m.volume>0 else f[:,::-1]
ARMS=[[(-.165,1.35,.05,.062),(-.172,1.2,.075,.062),(-.18,1.08,.145,.046),(-.115,.98,.19,.036),(-.03,.89,.222,.028),(-.01,.77,.21,.034)],[(.158,1.35,0,.062),(.155,1.2,-.03,.06),(.155,1.05,-.075,.044),(.155,.86,-.05,.037),(.17,.72,-.05,.045)]]
LEGS=[[(-.10,.90,.06,.11),(-.10,.70,.085,.085),(-.105,.50,.075,.058),(-.115,.38,.045,.058),(-.095,.20,.02,.038),(-.095,.135,-.01,.042),(-.085,.115,.16,.035)],[(.055,.90,.05,.10),(.045,.70,.06,.08),(.05,.56,.08,.066),(.035,.47,.085,.057),(0,.36,.01,.052),(-.02,.25,-.07,.044),(-.04,.18,-.11,.035),(-.045,.135,-.13,.037),(.03,.115,.0,.035)]]
def cap(p,C):
    d=np.full(len(p),9.)
    for L in C:
        for a,b in zip(L,L[1:]):a,b=np.array(a),np.array(b);u=(b-a)[:3];t=np.clip((p-a[:3])@u/(u@u),0,1);d=np.minimum(d,np.linalg.norm(p-a[:3]-t[:,None]*u,axis=1)-(a[3]+t*(b-a)[3]))
    return d
da,dl=cap(v0,ARMS),cap(v0,LEGS)
# skin of an arm looks away from its axis, the hip behind it looks towards it
N0=np.array(trimesh.Trimesh(v0,f,process=False).vertex_normals)
def out(C):
    d=np.full(len(v0),9.);o=np.zeros(len(v0))
    for L in C:
        for a,b in zip(L,L[1:]):
            a,b=np.array(a),np.array(b);u=(b-a)[:3];t=np.clip((v0-a[:3])@u/(u@u),0,1);w=v0-a[:3]-t[:,None]*u;r=np.linalg.norm(w,axis=1);e=r-(a[3]+t*(b-a)[3]);k=e<d;d[k]=e[k];o[k]=((w*N0).sum(1)/np.maximum(r,1e-6))[k]
    return o
oa,ol=out(ARMS),out(LEGS);da=np.where((v0[:,1]<1.17),np.where(oa>-.1,da-.022,.02),np.where(oa>-.1,da-.01,.02));dl=np.where((ol<0)&(v0[:,1]>.17),.05,dl);dl=np.where(v0[:,1]<.17,dl-.022,dl);dl=np.where((v0[:,0]<-.03)&(v0[:,1]>.17)&((ol>-.1)|(v0[:,1]>.6)),0,dl)
foot=((v0[:,0]<-.03)&(v0[:,0]>-.13)&(v0[:,2]>-.045)&(v0[:,2]<.19)&(v0[:,1]>.089))|((v0[:,0]>=-.085)&(v0[:,0]<.075)&(v0[:,2]<.01)&(v0[:,2]>-.18)&(v0[:,1]>.101)&(dl<.012))
arms=(v0[:,1]>1.10)&(v0[:,1]<1.345)&((v0[:,0]<-.121)|(v0[:,0]>.126))
keep=(da>.010)&~arms&np.where(v0[:,1]<.16,foot,(v0[:,1]>.80)|(dl<.02))
W=lambda p:np.c_[-p[:,2],p[:,1],p[:,0]] # she faces west
v=W(v0);v[:,1]=np.interp(v0[:,1],[0,.092,.49,.83,1.225,1.416,1.65],[-.11,-.03,.45,.79,1.262,1.507,1.78]);v[:,[0,2]]*=1.15
s=np.load('o/s1.npz');sh=trimesh.Trimesh(s['v'].astype(float),s['f'],process=False);sn=np.array(sh.vertex_normals);sv=np.array(sh.vertices);t=KD(sv)
def nn(p,q,cut):
    d,j=t.query(p,k=6);c=(sn[j]*q[:,None]).sum(2);d=np.where(c>.3,d,9);k=d.argmin(1);i=np.arange(len(p));return sv[j[i,k]],d[i,k]<cut
nor=lambda v:np.array(trimesh.Trimesh(v,f,process=False).vertex_normals)
R=Ro.from_euler('y',-10,degrees=True).as_matrix();V=v@R.T+[-1.62,0,7.40];n=nor(V);use=keep&(v0[:,1]<1.32)&(v0[:,1]>.58)&(n[:,0]<.25);id=np.where(use)[0][::6];N=n[id]
for i in range(40):q,ok=nn(V[id],N,.16 if i<25 else .08);V=V+(q-V[id])[ok].mean(0)*[1,0,1]
print('gap mm',(np.linalg.norm(q-V[id],axis=1)[ok].mean()*1000).round(1),ok.mean())
K=trimesh.points.remove_close(V[keep&(v0[:,1]>.45)],.14)[0];g=lambda p,w=.20:np.exp(-((p[:,None]-K[None])**2).sum(2)/(2*w*w))
for i in range(14):
    G=g(V[id]);G=G/(G.sum(1,keepdims=True)+1e-3);q,ok=nn(V[id],nor(V)[id],.09 if i<5 else .05);A=G[ok];w=np.linalg.solve(A.T@A+3.*np.eye(len(K)),A.T@(q-V[id])[ok])
    for a in range(0,len(V),20000):B=g(V[a:a+20000]);V[a:a+20000]+=.6*(B/(B.sum(1,keepdims=True)+1e-3))@w
print('after bend mm',(np.linalg.norm(q-V[id],axis=1)[ok].mean()*1000).round(1),ok.mean())
# her left shin stands further forward than the marble's
ll,lr=cap(v0,LEGS[1:]),cap(v0,LEGS[:1]);V[:,0]-=.085*sm((.50-v0[:,1])/.25)*sm((lr-ll+.01)/.02)
# the head: turned about the neck until nose, chin, brow and crown lie on their pixels
P=np.load('o/cams.npz')['A47966S'];at=lambda p:V[np.linalg.norm(v0-p,axis=1).argmin()]
nose=v0[(v0[:,1]>1.44)&(v0[:,1]<1.49)];nose=nose[(nose@[-.35,0,.94]).argmax()];M=np.array([at(nose),at([-.04,1.428,.135]),at([-.045,1.565,.205]),at([.01,1.65,.11])]);px=np.array([(653.5,597.5),(660.5,617),(654,570),(668,549)]);piv=at([.02,1.42,.02])+[0,0,0]
def head(p,x,w=1.):
    R=Ro.from_rotvec(np.asarray(x[:3])[None]*np.atleast_1d(w)[:,None]);return R.apply(p-piv)+piv+np.asarray(x[3:6])*np.atleast_1d(w)[:,None]
def res(x):q=np.c_[head(M,x,np.ones(4)),np.ones(4)]@P.T;return np.r_[((q[:,:2]/q[:,2:]-px)/[[1],[1],[1.5],[3]]).ravel(),np.array(x[3:6])/.02,np.array([x[0],x[2],(x[1]-.9)*2])/.35]
r=least_squares(res,[0,.6,0,0,0,0]);x=r.x;print('head',x.round(3),res(x)[:8].round(1))
w=sm((v0[:,1]+.25*(v0[:,2]-.05)-1.33)/.12);ax=np.array([.015,0,.045]);w=w*(1-sm((np.abs(v0[:,0]-ax[0])-.06)/.06)*(1-sm((v0[:,1]-1.42)/.03)));V=head(V,x,w)
# her left foot stood in cloth: the right one mirrored on its ankle
rf=keep&(v0[:,0]<-.03)&(v0[:,1]<.27)&(cap(v0,LEGS[:1])<.03);G=f[rf[f].all(1)][:,::-1];ring=lambda q:V[q].mean(0);ra=ring(rf&(np.abs(v0[:,1]-.205)<.012));la=ring(keep&(v0[:,0]>-.09)&(lr>ll)&(np.abs(v0[:,1]-.205)<.012));Q=(V-ra)*[1,1,-1];Q=Ro.from_euler('y',12,degrees=True).apply(Q)+[la[0],ra[1],la[2]];np.savez('o/footL.npz',v=Q[np.unique(G)],f=np.searchsorted(np.unique(G),G));print('ankles',ra,la)
keep&=~((lr>ll)&(v0[:,0]>-.09)&(v0[:,1]<.205))
k=keep[f].all(1);F=f[k];c=trimesh.Trimesh(V,F,process=False);c=max(c.split(only_watertight=False),key=lambda p:len(p.faces));np.savez('o/carved.npz',v=np.array(c.vertices),f=np.array(c.faces));print(c.bounds.round(3).tolist(),len(c.faces))
