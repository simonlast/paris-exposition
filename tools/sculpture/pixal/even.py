"""even.py slave.npz out.npz : the carved marble (Powers, Greek Slave, CC0) standing on two like legs. Below the waist its good right half is mirrored; towards the waist the mirrored half goes over into the marble's own left side. One closed skin"""
import os,sys,numpy as np,trimesh,scipy.sparse as ss
from scipy.spatial import cKDTree as KD
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
z=np.load(sys.argv[1]);v,f=z['v'].astype(float),z['f']
def big(v,f,s):c=trimesh.graph.connected_components(trimesh.Trimesh(v,f,process=False).face_adjacency,nodes=np.arange(len(f)),min_len=int(len(f)*s));return f[np.concatenate(c)]
f=big(v,f,.1);u=np.unique(f);f=np.searchsorted(u,f);v=v[u]
# the middle plane: through the fork and the navel's height, leaning as the trunk does
XM=lambda y:np.interp(y,[.80,1.04],[float(a) for a in sys.argv[3:5]]);CUT=1.045;K=float(sys.argv[5]);Z0=.19
side=lambda p:(p[:,0]-XM(p[:,1])-K*(p[:,2]-Z0))/np.hypot(1,K)
ns={};exec(open(os.path.dirname(os.path.abspath(__file__))+'/right/body.py').read().split('da,dl=cap')[0],ns);cap,LEGS=ns['cap'],ns['LEGS'];ll,lr=cap(v,LEGS[1:]),cap(v,LEGS[:1])
bent=(ll<lr)&(v[:,1]<.835)|(side(v)>.004)&(v[:,1]<.862)&(v[:,1]>.80)&(ll<lr);f=f[~bent[f].any(1)]
d=v[:,0]-XM(v[:,1]);low=v[:,1]<CUT
def clip(v,f,s):  # cut the skin cleanly where s changes sign, keep s<0
    k=s<0;c=k[f].sum(1);keep=[f[c==3]];nv=[v];N=len(v);E={}
    out=[]
    def mid(a,b):
        q=(min(a,b),max(a,b))
        if q not in E:t=s[q[0]]/(s[q[0]]-s[q[1]]);E[q]=N+len(E);out.append(v[q[0]]*(1-t)+v[q[1]]*t)
        return E[q]
    ff=[]
    for a,b,c_ in f[(c==1)|(c==2)]:
        t=[a,b,c_];n=[k[i] for i in t]
        if sum(n)==1:i=n.index(True);a,b,c_=t[i],t[(i+1)%3],t[(i+2)%3];ff.append((a,mid(a,b),mid(a,c_)))
        else:i=n.index(False);a,b,c_=t[i],t[(i+1)%3],t[(i+2)%3];p,q=mid(a,b),mid(a,c_);ff+=[(b,c_,p),(c_,q,p)]
    F=np.vstack([f[c==3],np.array(ff,int).reshape(-1,3)]);V=np.vstack([v]+([np.array(out)] if out else []));u=np.unique(F);return V[u],np.searchsorted(u,F)
vu,fu=clip(v,f,CUT-v[:,1])                      # above the cut: as it is
vl,fl=clip(v,f,v[:,1]-CUT)                      # below
leg=vl[:,1]<.80
vr,fr=clip(vl,fl,side(vl)-.3*sm((.852-vl[:,1])/.022));fr=big(vr,fr,.05);u_=np.unique(fr);vr=vr[u_];fr=np.searchsorted(u_,fr)  # its right half
vm=vr-2*side(vr)[:,None]*np.array([1,0,-K])/np.hypot(1,K);fm=fr[:,::-1]
# over the waist: towards his own left side
L=vl[(side(vl)>-.004)&(vl[:,1]>.86)];D=L[KD(L).query(vm)[1]]-vm;D[:,1]*=.3
m=trimesh.Trimesh(vm,fm,process=False);e=m.edges_unique;A=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(vm),)*2).tocsr();A=ss.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
D0=D.copy()
for _ in range(25):D=A@D
D=D*(1-sm((vm[:,1]-(CUT-.03))/.03))[:,None]+D0*sm((vm[:,1]-(CUT-.03))/.03)[:,None]
s=side(vm);vm=vm+D*(sm((vm[:,1]-.90)/.13)*sm(s/.03))[:,None]
V=np.vstack([vu,vr,vm]);F=np.vstack([fu,fr+len(vu),fm+len(vu)+len(vr)])
np.savez(sys.argv[2],v=V,f=F,s=np.r_[np.full(len(vu),9.),np.abs(side(vr)),np.abs(side(vr))],right=np.r_[np.zeros(len(vu),bool),np.ones(len(vr),bool),np.zeros(len(vm),bool)],left=np.r_[np.zeros(len(vu),bool),np.zeros(len(vr),bool),np.ones(len(vm),bool)]);print(len(vu),len(vr),len(vm))
