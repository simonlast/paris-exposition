"""even.py her.npz out.npz : evens what the joins left on her back: a step across the ribs, a line at the shoulder blades, rough shoulders and a flat shelf in her right armpit. Her front, breasts, face and hair stay"""
import sys,numpy as np,trimesh,scipy.sparse as ss
z=np.load(sys.argv[1]);y=z['v'].astype(float);F=z['f'];sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1));y0=y.copy()
e=trimesh.Trimesh(y,F,process=False).edges_unique;A=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(y),)*2).tocsr();A=(ss.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A).tocsr()
f=np.array([-.64,0,.77]);k=(y[:,1]>.28)&(y[:,1]<.62);c=np.median(y[k],0);b=-(y-c)@f;Y=y[:,1];print('middle',c.round(3),'depth',np.percentile(b[k],[2,50,98]).round(3))
back=sm((b-.0)/.03);band=lambda m,h,s:sm((h-np.abs(Y-m))/s)
strong=back*np.maximum(band(.338,.07,.045),.0);soft=np.maximum(back*band(.52,.11,.05),0)
n=trimesh.Trimesh(y,F,process=False).vertex_normals;sh=np.where((n[:,1]<-.85)&(np.abs(Y-.353)<.02)&(np.abs(b)<.13)&(y[:,0]<c[0]))[0];print('shelf',len(sh),y[sh].mean(0).round(3) if len(sh) else '')
arm=sm((.055-np.linalg.norm(y-y[sh].mean(0),axis=1))/.03) if len(sh)>30 else 0*Y
def run(w,n,m): # there and back again, so that nothing shrinks
    i=np.where(w>1e-3)[0];B=A[i];W=w[i,None]
    for t in range(n):y[i]+=(B@y-y[i])*W*(.6 if t%2==0 else m)
belly=sm((-b-.02)/.03)*band(.105,.065,.03);run(np.maximum(np.maximum(strong,soft),belly),600,-.609)
# the step and the shelf are taken out and the skin around them is carried across, bending as little as it can
from scipy.sparse.linalg import spsolve;from scipy.sparse.csgraph import connected_components as cc_
def carry(i):
    k=np.zeros(len(y),bool);k[i]=1;L=ss.identity(len(y),format='csr')-A;r=np.unique(np.r_[i,A[i].indices]);r=np.unique(np.r_[r,A[r].indices]);M=L[r];Mi=M[:,i].tocsc();o=np.where(~k)[0];rh=-(M[:,o]@y[o]);N=(Mi.T@Mi).tocsc();R=Mi.T@rh;y[i]=np.stack([spsolve(N,R[:,q]) for q in range(3)],1)
i=np.where((np.abs(Y-.335)<.034)&(b>.0))[0];l=cc_(A[i][:,i])[1];j=i[l==np.bincount(l).argmax()];print('carried across',len(i),len(j));carry(j)
if len(sh)>30:carry(np.where(np.linalg.norm(y-y0[sh].mean(0),axis=1)<.034)[0])
d=np.linalg.norm(y-y0,axis=1)*1000;print('moved mm, most',d.max().round(1),'typical',np.percentile(d[d>.05],[50,95]).round(2))
np.savez(sys.argv[2],v=y,f=F)
