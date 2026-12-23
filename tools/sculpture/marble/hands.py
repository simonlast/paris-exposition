"""hands.py: each finger bent at its joints onto the photograph's marks and the child's own skin. h/legs.npz -> h/hands.npz"""
import sys,numpy as np,trimesh
sys.path.insert(0,'/home/user/paris-exposition/tools/sculpture/body')
from person import *
from cam import C,FP,HX,HY,S,OX,OY
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as Rt
from scipy.optimize import least_squares
N=lambda a:a/np.linalg.norm(a)
def px(p):q=p-C;return np.c_[((HX+q[:,0]/-q[:,2]*FP)-OX)/S,((HY-q[:,1]/-q[:,2]*FP)-OY)/S]
def ray(p):return N(np.array([(OX+p[0]*S-HX)/FP,-(OY+p[1]*S-HY)/FP,-1]))
z=np.load('h/legs2.npz');v=z['v'].astype('f8');f=z['f'];P=np.load('pose.npz');w=Person('woman');B=P['b'];pv=P['v'].astype('f8')
ch=np.load('h/child.npz');cm=trimesh.Trimesh(ch['v'],ch['f'],process=False);cn=cm.vertex_normals;ct=cKDTree(cm.vertices);CI=trimesh.ray.ray_pyembree.RayMeshIntersector(cm,scale_to_box=False)
mn=trimesh.Trimesh(v,f,process=False).vertex_normals;thigh=(v[:,1]<0)&~np.isin(np.arange(len(v)),[]);
def on(p):l,_,_=CI.intersects_location(C[None],ray(p)[None],multiple_hits=False);return l[0] if len(l) else None
arms=np.load('h/arms.npz');nb=len(arms['R']);_j=cKDTree(v[-nb:]).query(v[:-nb])[1];mask={k:np.r_[arms[k][_j],arms[k]].astype(float) for k in 'RL'}
def bez(p,s,dz):
    J=[B[bone[n+'.'+s]].copy() for n in('upperarm01','lowerarm01','wrist')];L1,L2=[np.linalg.norm(J[k+1]-J[k]) for k in(0,1)];u1=N(J[1]-J[0]);u2=N(J[2]-J[1])
    t1=((p-J[0])@u1)/L1;t2=((p-J[1])@u2)/L2;t=np.where(t1<1,np.minimum(t1,1),1)+np.clip(t2,0,1.0)*(t2>0)*(t1>.8);t=np.clip(t,0,2);from scipy.interpolate import PchipInterpolator as PI
    return PI([-.1,0,1,2,2.1],[0,0,dz[0],dz[1],dz[1]])(t)
SL={'R':(.055,.125),'L':(.02,.05)}
def slide(p,d):q=p-C;return p+q*(d/q[:,2])[:,None]
import scipy.sparse as sp
MM=trimesh.Trimesh(v,np.vstack([f,np.load('h/body.npz')['f']+len(v)-nb]),process=False);E=MM.edges_unique;nv=len(v);G=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(nv,nv)).tocsr();G=sp.diags(1/np.maximum(np.asarray(G.sum(1)).ravel(),1))@G
B=B.copy();v0=v.copy()
for s in 'RL':
    d=bez(v0,s,SL[s])*(mask[s]>.5)
    for _ in range(120):d=G@d
    v=slide(v,d);a=np.array([n.endswith('.'+s) and any(k in n for k in('finger','metac','wrist','lowerarm','upperarm')) for n in w.of]);an=np.array([n.endswith('.'+s) and any(k in n for k in('finger','metac','wrist','lowerarm','upperarm')) for n in bones])
    l=lambda:[np.linalg.norm(B[bone[q+'.'+s]]-B[bone[r+'.'+s]]).round(3) for q,r in(('upperarm01','lowerarm01'),('lowerarm01','wrist'))];l0=l();dp=bez(pv,s,SL[s])*a;db=bez(B,s,SL[s])*an;pv=slide(pv,dp);B=slide(B,db);print(s,'arm lengths',l0,l(),B[bone['wrist.'+s]].round(3))
WI=w.i.numpy();WW=w.w.numpy();out=v.copy();NB=len(bones);DBG={}
def hand(s,spec):
    b=lambda n:B[bone[n+'.'+s]];c=b('wrist');F=[[b(f'finger{i}-{k}') for k in(1,2,3)] for i in range(1,6)]
    im,lm,mm=F[1][0],F[4][0],F[2][0];nrm=np.cross(im-c,lm-c);nrm=N(nrm)
    pal=np.array([pv[(w.of==f'finger{i}-3.{s}')].mean(0) for i in(2,3,4,5)]).mean(0)   # resting fingers curl to the palm side
    if (pal-mm)@nrm<0:nrm=-nrm                                                      # nrm points out of the palm
    tip=[]
    for i in range(1,6):
        q=pv[w.of==f'finger{i}-3.{s}'];d=N(F[i-1][2]-F[i-1][1]);tip.append(q[np.argsort(-(q@d))[:6]].mean(0))
    ax=[]
    for i in range(5):
        d=N(F[i][1]-F[i][0]);a=N(np.cross(d,nrm)) if i else N(np.cross(d,N(np.cross(im-c,nrm))*np.sign(np.cross(im-c,nrm)@(lm-im)) *.6+nrm*.8));ax.append(a)
    # chain transforms: 0 forearm, 1 hand, 2.. finger joints
    names=['wrist']+[f'metacarpal{i}' for i in range(1,5)];col=np.zeros(NB,int);
    for n in names:col[bone[n+'.'+s]]=1
    for i in range(5):
        for k in range(3):col[bone[f'finger{i+1}-{k+1}.{s}']]=2+3*i+k
    la=N(c-b('lowerarm01'))
    def chain(x):
        R=[Rt.identity()]*17;t=[np.zeros(3)]*17;tw=Rt.from_rotvec(la*x[3]);R[1]=Rt.from_rotvec(x[:3])*tw;t[1]=c+x[4:7]-R[1].apply(c)
        for i in range(5):
            g=x[7+4*i:11+4*i];Rp,tp=R[1],t[1];sp=nrm if i else N(np.cross(ax[0],F[0][1]-F[0][0]))
            for k in range(3):
                r=Rt.from_rotvec(ax[i]*g[[0,2,3][k]])
                if k==0:r=Rt.from_rotvec(sp*g[1])*r
                j=F[i][k];Rn=Rp*r;tn=Rp.apply(j)+tp-Rn.apply(j);R[2+3*i+k]=Rn;t[2+3*i+k]=tn;Rp,tp=Rn,tn
        return R,t
    def skin(p,W,x,dt=None):
        R,t=chain(x);o=np.zeros_like(p)
        for j in range(17):
            m=W[:,j]>1e-4
            if m.any():o[m]+=W[m,j:j+1]*(R[j].apply(p[m])+t[j])
        return o
    def weights(q):
        d,j=cKDTree(pv[hs]).query(q,k=5);u=1/(d+.0015)**2;u/=u.sum(1,keepdims=True);W=np.zeros((len(q),17));ji=hs[j]
        for k in range(5):
            for e in range(WI.shape[1]):np.add.at(W,(np.arange(len(q)),col[WI[ji[:,k],e]]),u[:,k]*WW[ji[:,k],e])
        return W/W.sum(1,keepdims=True)
    hs=np.where(np.array([n.endswith('.'+s) and ('finger' in n or 'metac' in n or 'wrist' in n or 'lowerarm' in n) for n in w.of]))[0]
    sm=hs[col[[bone[w.of[k]] for k in hs]]>0];sm=sm[::4];Ws=weights(pv[sm]);Wt=np.eye(17)
    jp=lambda x:(lambda R,t:dict(tip=np.array([R[4+3*i].apply(tip[i])+t[4+3*i] for i in range(5)]),**{f'j{k}':np.array([R[2+3*i+k].apply(F[i][k])+t[2+3*i+k] for i in range(5)]) for k in range(3)}))(*chain(x))
    rest=np.zeros(27);rest[4:7]=spec.get('mv0',[0,0,0])
    for i in range(5):rest[7+4*i:11+4*i]=spec['rest'][i]
    sd=np.r_[[.6]*3,spec.get('tw',.6),spec.get('mv',[.005,.005,.02]),np.tile([.35,.10,.3,.22],5)]
    T3={k:np.array(p) for k,p in spec.get('at',{}).items()}
    def err(x):
        g=jp(x);e=[(x-rest)/sd]
        for (n,i),(u_,vv,sg) in spec['px'].items():e.append((px(g[n][i:i+1])[0]-[u_,vv])/sg)
        for (n,i),p in T3.items():e.append((g[n][i]-p)/.006)
        for i in range(1,5):e.append(np.array([min(x[7+4*i]+.3,0)*20,min(x[9+4*i],0)*20,(x[10+4*i]-.55*x[9+4*i])*3]))
        q=skin(pv[sm],Ws,x);d,j=ct.query(q);h=((q-cm.vertices[j])*cn[j]).sum(1);h=np.where(d<.05,h,.05);e.append(np.minimum(h+.0005,0)/.0035)
        d2,j2=bt.query(q);h2=((q-bp[j2])*bn[j2]).sum(1);h2=np.where(d2<.05,h2,.05);e.append(np.minimum(h2-.002,0)/.0035)
        e.append((chain(x)[0][1].apply(nrm)-N(np.array(spec['palm'])))/spec.get('pw',.6))
        for i in spec['touch']:e.append([(ct.query(g['tip'][i])[0]-.0005)/.002])
        for i,zz in spec.get('behind',{}).items():e.append([max(g['tip'][i][2]-zz,0)/.004,max(g['j1'][i][2]-zz-.02,0)/.006])
        return np.concatenate([np.ravel(k) for k in e])
    far=np.linalg.norm(v-c,axis=1)>.0;body=(cKDTree(pv).query(v)[1]);bb=~np.isin(body,np.where(np.array([n.endswith('.'+s) and any(k in n for k in('finger','metac','wrist','lowerarm','upperarm')) for n in w.of]))[0])&(v[:,1]<.1)&(mask['R']<.5)&(mask['L']<.5)&(np.linalg.norm(v-c,axis=1)<.35)
    bp=v[bb];bn=mn[bb];bt=cKDTree(bp)
    x=rest.copy();best=None
    for st in spec['starts']:
        x0=rest.copy();x0[:4]=st;r=least_squares(err,x0,max_nfev=40,loss='soft_l1',f_scale=3.)
        print(s,st,'cost',round(r.cost,1),flush=True)
        if best is None or r.cost<best.cost:best=r
    x=best.x;g=jp(x);print('wrist',(x[:4]*57.3).round(),'move',x[4:7].round(3));print((x[7:].reshape(5,4)*57.3).round())
    for (n,i),(u_,vv,sg) in spec['px'].items():print(n,i,(px(g[n][i:i+1])[0]-[u_,vv]).round(1),end=' ')
    print('\\ntip gap mm',[round(ct.query(p)[0]*1000,1) for p in g['tip']])
    # the carved surface
    hm=(mask[s]>.5)&(np.linalg.norm(v-c,axis=1)<.45);W=weights(v[hm]);Gh=G[hm][:,hm];Gh=sp.diags(1/np.maximum(np.asarray(Gh.sum(1)).ravel(),1e-9))@Gh
    for _ in range(14):W=Gh@W
    q=skin(v[hm],W,x)
    al=np.clip(1+((v[hm]-c)@la)/.22,0,1);al=al*al*(3-2*al);fr=W[:,0]  # forearm twists and slides along
    pf=v[hm];rel=pf-c;cc=c+np.outer(rel@la,la);tw=Rt.from_rotvec(np.outer(al*x[3],la)).apply(pf-cc)+cc+al[:,None]*x[4:7]
    q+=fr[:,None]*(tw-pf)
    if 'slim' in spec:   # a slimmer hand: narrowed about its middle line, knuckles to tips, lengths kept
        k0=c+x[4:7];mid=np.array([g['j0'][1:].mean(0),g['j1'][1:].mean(0),g['tip'][1:].mean(0)]);ys=np.r_[k0[1],mid[:,1]][::-1];cx=np.interp(q[:,1],ys,np.r_[k0[0],mid[:,0]][::-1]);cz=np.interp(q[:,1],ys,np.r_[k0[2],mid[:,2]][::-1])
        a=np.clip((k0[1]+.012-q[:,1])/.055,0,1);a=a*a*(3-2*a)*(1-np.clip(W[:,0],0,1));q[:,0]+=(cx-q[:,0])*(1-spec['slim'][0])*a;q[:,2]+=(cz-q[:,2])*(1-spec['slim'][1])*a
    if 'thin' in spec:   # each finger thinned about its own bones
        for i in range(5):
            Wf=W[:,2+3*i:5+3*i].sum(1);A=np.array([g['j0'][i],g['j1'][i],g['j2'][i],g['tip'][i]]);bd=np.full(len(q),9.);bp_=np.zeros_like(q);bt_=np.zeros(len(q))
            for k in range(3):
                d=A[k+1]-A[k];t=((q-A[k])@d)/(d@d);t=np.clip(t,0 if k else -1,1);pp=A[k]+t[:,None]*d;dd=np.linalg.norm(q-pp,axis=1);m=dd<bd;bd[m]=dd[m];bp_[m]=pp[m];bt_[m]=k+t[m]
            r=np.clip((bt_+.1)/.7,0,1);r=r*r*(3-2*r)*np.clip(Wf*1.6-.3,0,1);q+=(bp_-q)*((1-spec['thin'][i])*r)[:,None]
    if 'soft' in spec:   # no fold where the hand bends at the wrist
        lw=np.linalg.norm(q-(c+x[4:7]),axis=1);ws=np.clip((spec['soft']-lw)/.018,0,1)
        for _ in range(90):
            q+=(Gh@q-q)*(ws*.62)[:,None];q-=(Gh@q-q)*(ws*.64)[:,None]
    for i in spec['touch']:   # the pads rest on him
        W3=W[:,3+3*i]+W[:,4+3*i];m=W[:,4+3*i]>.7
        if m.sum()<20:continue
        dd,jj=ct.query(q[m]);h=((q[m]-cm.vertices[jj])*cn[jj]).sum(1);k=np.argsort(h)[:12];mv=-cn[jj[k]].mean(0)*(h[k].mean()+.0004);mv*=min(1,.012/np.linalg.norm(mv));print('pad',i,'gap mm',(h[k].mean()*1000).round(1));q+=np.clip(W3,0,1)[:,None]*mv
    out[hm]=q
R=dict(mv0=[-.025,.037,.0],mv=[.006,.006,.015],slim=(.69,.80),thin=(.85,.72,.72,.72,.74),soft=.058,px={('j0',4):(685,738,3),('j0',3):(698,739,3),('j0',2):(710,737,3),('j0',1):(719,733,3),('tip',0):(738,772,9),('tip',4):(696,799,2),('tip',3):(712,799,2),('tip',2):(728,796,2),('tip',1):(741,794,2)},palm=(0,-.25,-.95),
  rest=[[.2,0,.2,.2],[.3,0,.3,.17],[.3,0,.3,.17],[.3,0,.3,.17],[.3,0,.3,.17]],touch=[1,2,3,4],starts=[[-.5,0,-.6,-.5],[-1,.1,-.9,-.8]])
_h=cm.vertices[(np.linalg.norm(px(cm.vertices)-[966,838],axis=1)<14)];ZC=float(np.median(_h[:,2]));print('his hand depth',np.percentile(_h[:,2],[2,50,98]).round(3))
L=dict(thin=(.88,.86,.86,.86,.86),soft=.040,tw=2.5,pw=.3,slim=(.90,.92),mv=[.006,.009,.016],palm=(-.30,.0,.95),
  px={('j0',1):(1012,799,2),('j0',4):(946,802,4),('j1',1):(1007,838,3),('j1',4):(938,828,4),('tip',0):(996,842,5),('tip',1):(976,862,3),('tip',2):(968,857,5),('tip',3):(960,850,6),('tip',4):(953,842,7)},
  rest=[[.45,-.2,.3,.3]]+[[.75,0,.85,.48]]*4,touch=[1,2,3,4],starts=[[0,0,0,-1.6],[.3,0,0,-1.3]])
if __name__=='__main__':
    for s,sq in(('R',R),('L',L)):
        if len(sys.argv)>1 and s!=sys.argv[1]:continue
        print(s,'wrist now',B[bone['wrist.'+s]].round(3),px(B[bone['wrist.'+s]][None]).round(0))
        if s=='R':print('head under tips',[on(sq['px'][('tip',i)][:2]) for i in(1,2,3,4)])
        hand(s,sq)
    if len(sys.argv)>1 and sys.argv[1]=='L':
        from scipy.interpolate import interp1d
        m=mask['L']>.5;Q=px(out[m]);ys=np.arange(560,790,6);lo=np.array([Q[np.abs(Q[:,1]-y)<5,0].min() for y in ys]);hi=np.array([Q[np.abs(Q[:,1]-y)<5,0].max() for y in ys])
        pl=np.interp(ys,[560,610,680,720,745,790],[887,903,930,939,945,936]);pr=np.interp(ys,[560,610,680,700,745,770,790],[972,981,994,997,999,1006,1016]);import scipy.ndimage as nd
        a,b=[nd.gaussian_filter1d(t,3) for t in(pl-lo,pr-hi)];print('wrist edges',a.round()[::5],b.round()[::5]);y=Q[:,1];l,h=np.interp(y,ys,lo),np.interp(y,ys,hi);t=np.clip((Q[:,0]-l)/(h-l),0,1);st=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1))
        d=((1-t)*np.interp(y,ys,a)+t*np.interp(y,ys,b))*st(560,620,y)*st(800,765,y);e=np.zeros(len(out));e[m]=d
        for _ in range(20):e=G@e
        out[:,0]+=e*S/FP*(C[2]-out[:,2])
    if len(sys.argv)>1 and sys.argv[1]=='R':   # back of the hand in line with the forearm: both outlines, row by row, read off the photograph
        import scipy.ndimage as nd
        m=mask['R']>.5;Q=px(out[m]);fr=np.linalg.norm(out[m]-cm.vertices.mean(0),axis=1)<9;ys=np.arange(640,772,3);lo=np.array([np.percentile(Q[np.abs(Q[:,1]-y)<3,0],.5) for y in ys]);hi=np.array([np.percentile(Q[np.abs(Q[:,1]-y)<3,0],99.5) for y in ys])
        pl=np.interp(ys,[663,680,702,715,739,752],[620,634,654,660,669,675]);pr=np.interp(ys,[640,660,677,688,709,728,739,750],[676,686,694,700,711,722,730,736]);a,b=[nd.gaussian_filter1d(t,1.5) for t in(pl-lo,pr-hi)];print('crown hand edges off',a.round(1),b.round(1));y=Q[:,1];l,h=np.interp(y,ys,lo),np.interp(y,ys,hi);t=np.clip((Q[:,0]-l)/(h-l),0,1);st=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1))
        d=((1-t)*np.interp(y,ys,a)+t*np.interp(y,ys,b))*st(642,668,y)*st(752,734,y);e=np.zeros(len(out));e[m]=np.clip(d,-22,22)
        for _ in range(20):e=G@e
        out[:,0]+=e*S/FP*(C[2]-out[:,2])
    np.savez('h/hand'+(sys.argv[1] if len(sys.argv)>1 else 's')+'.npz',v=out,f=f,m=mask[sys.argv[1]] if len(sys.argv)>1 else 0)
