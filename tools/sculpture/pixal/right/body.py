"""body.py : the carved marble (Powers, Greek Slave, CC0), mirrored, without arms, pillar and base, brought onto the outline that A47983 shows of the figure right of the door. o/body.npz"""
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
P=np.load('o/cams.npz')['A47983']
def pr(X):q=np.c_[X,np.ones(len(X))]@P.T;return q[:,:2]/q[:,2:]
S=1.25;C=np.array([5.13,.13,-.03]);V=(v0-[0,.092,0])*S+C
def outline(V,k,ys):
    q=pr(V[k]);return np.array([(q[abs(q[:,1]-y)<2.5][:,0].min(initial=9999),q[abs(q[:,1]-y)<2.5][:,0].max(initial=0)) for y in ys])
if __name__=='__main__':
    # depth and front edge at each height as the plate has them (its pixels in x), hidden back: a little flatter than the marble
    ys=np.arange(772,1012,6.);o=outline(V,keep&(v0[:,1]<1.40)&~((v0[:,2]>.2)&(v0[:,1]<1.0)),ys);b_=(o[:,1]<1)|(o[:,0]>9000);o=np.array([np.interp(ys,ys[~b_],o[~b_,j]) for j in(0,1)]).T
    F_=np.interp(ys,[745,770,785,805,835,860,880,905,925,945,970,1011],[929,935,938,938,935,932,934,938,942,939.5,936,936]);k=np.interp(ys,[745,790,840,880,930,1000],[.88,.90,.86,.72,.90,1.])
    from scipy.ndimage import gaussian_filter1d as gf
    mid=gf(o.mean(1),3,mode='nearest');fr=gf(o[:,1],1.5,mode='nearest');dz=(F_-(mid+k*(fr-mid)))/153;dz[ys>938]=np.interp(ys[ys>938],[938,990],[dz[ys<=938][-1],-.02]);dz=gf(dz,2.5,mode='nearest');print(dz.round(3))
    q=pr(V)[:,1];Zm=C[2]+(mid-pr(C[None]+[0,1,0])[0,0])/153;yy=np.interp(1.8,[1],[1]);a=lambda t:np.interp(q,ys,t)
    V[:,2]=a(Zm)+(V[:,2]-a(Zm))*a(k)+a(dz)
    # far leg: knee forward, the foot flat on the slab beside the other
    ll,lr=cap(v0,LEGS[1:]),cap(v0,LEGS[:1]);far=sm((lr-ll+.01)/.02)*(v0[:,1]<.60);at=lambda p:V[np.linalg.norm(v0-p,axis=1).argmin()]
    V[:,2]+=.235*far*sm((.50-v0[:,1])/.42)
    rf=keep&(v0[:,0]<-.03)&(v0[:,1]<.27)&(cap(v0,LEGS[:1])<.03);G=f[rf[f].all(1)][:,::-1];ring=lambda q:V[q].mean(0);ra=ring(rf&(np.abs(v0[:,1]-.205)<.012));la=ring(keep&(v0[:,0]>-.09)&(lr>ll)&(np.abs(v0[:,1]-.205)<.012));Q=(V-ra)*[-1,1,1];Q=Ro.from_euler('y',-4,degrees=True).apply(Q)+[la[0]+.02,ra[1],la[2]];np.savez('o/footL.npz',v=Q[np.unique(G)],f=np.searchsorted(np.unique(G),G));print('ankles',ra,la)
    keep&=~((lr>ll)&(v0[:,0]>-.09)&(v0[:,1]<.205))&~((v0[:,2]>.2)&(v0[:,1]<1.0))
    # head: smaller than the marble's, turned until nose, chin, brow, crown and nape lie on their pixels
    at=lambda p:V[np.linalg.norm(v0-p,axis=1).argmin()]
    nose=v0[(v0[:,1]>1.44)&(v0[:,1]<1.50)];nd=np.array([.35,0,.94]);cand=[nose[(nose@np.array([s*.35,0,.94])).argmax()] for s in(1,-1)];print('nose',cand)
    n0=cand[1];m0=[n0,n0+[.012,-.055,-.022],n0+[.01,.085,-.012],[0,1.65,.06]];M=np.array([at(p) for p in m0]);px=np.array([(938.5,724.5),(934.5,735.5),(933,707),(920,698.5)]);piv=at([.0,1.40,.02])
    def head(p,x,w):
        R=Ro.from_rotvec(np.asarray(x[:3])[None]*w[:,None]);return R.apply(p-piv)*(1+(x[6]-1)*w)[:,None]+piv+np.asarray(x[3:6])*w[:,None]
    def res(x):return np.r_[((pr(head(M,x,np.ones(4)))-px)/[[1],[1],[1.5],[2]]).ravel(),np.array(x[3:6])/.03,x[2]/.1,(x[6]-.86)/.03,(x[1]-.75)/.03]
    e_=lambda p,x:head(p,x,np.ones(len(p)));face=lambda x:(e_(np.array([M[0]]),x)-e_(np.array([at([0,1.52,.04])*0+at([0,1.65,.03])]),x))[0,0]*1.5
    x=least_squares(res,[0,.5,0,0,0,0,.87]).x;print('head',x.round(3),res(x).round(1))
    w=sm((v0[:,1]+.25*(v0[:,2]-.05)-1.32)/.13);w=w*(1-sm((np.abs(v0[:,0])-.06)/.06)*(1-sm((v0[:,1]-1.42)/.03)));V=head(V,x,w)
    hc=np.array([.0,1.555,.055]);r_=np.linalg.norm((v0-hc)/[1,1.05,1.12],axis=1);bun=(v0[:,1]>1.47)&(v0[:,2]<.06)&(r_>.092)&(v0[:,0]>-.03);u_=v0[bun].mean(0)-hc;u_/=np.linalg.norm(u_);p_=(v0-hc)@u_;bun=(p_>.060)&(np.linalg.norm(v0-hc-p_[:,None]*u_,axis=1)<.050)&(v0[:,1]>1.51);print('bun',bun.sum(),v0[bun].mean(0),v0[bun].min(0),v0[bun].max(0));keep&=~bun   # her hair is short
    k_=keep[f].all(1);c=trimesh.Trimesh(V,f[k_],process=False);c=max(c.split(only_watertight=False),key=lambda p:len(p.faces));np.savez('o/carved.npz',v=np.array(c.vertices),f=np.array(c.faces));np.save('o/marks.npy',np.array([V[(v0[:,1]>1.53)&(v0[:,1]<1.60)&~bun].mean(0)]+[at(p) for p in ([0,1.65,.05],hc+.09*u_,[.155,1.36,0],[-.155,1.36,.0],[.13,1.0,-.03],[-.13,1.0,-.03])]));print(np.load('o/marks.npy').round(3));print(c.bounds.round(3).tolist(),len(c.faces))
