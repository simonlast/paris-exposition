"""cuthand.py body.npz out.npz wx,wy,wz dx,dy,dz sx,sy,sz reach -- take off everything beyond a plane at the wrist that hangs together with the seed, and cap the stump"""
import sys,numpy as np,trimesh,scipy.sparse as sp
from scipy.sparse.csgraph import connected_components
d=np.load(sys.argv[1]);v,f=d['v'].astype(float),d['f'];w,n,s=(np.array([float(q) for q in a.split(',')]) for a in sys.argv[3:6]);n/=np.linalg.norm(n);r=float(sys.argv[6])
side=(v-w)@n;b=(side>0)&(np.linalg.norm(v-s,axis=1)<r);m=trimesh.Trimesh(v,f,process=False);e=m.edges_unique;e=e[b[e].all(1)]
if len(sys.argv)>7:
    g0,g1=(np.array([float(q) for q in a.split(",")]) for a in sys.argv[7:9]);b&=((v-g0)@g1>0);e=e[b[e].all(1)]
k,l=connected_components(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(v),)*2),directed=False);i=np.flatnonzero(b);h=l==l[i[np.argmin(np.linalg.norm(v[i]-s,axis=1))]];p=v[h];print('taken',h.sum(),p.min(0).round(3),p.max(0).round(3),'far edge',np.linalg.norm(p-s,axis=1).max())
np.save('taken.npy',h)
g=f[~h[f].any(1)];o=trimesh.Trimesh(v,g,process=False)
# cap every open rim with a fan
E=np.sort(o.edges,1);u,c=np.unique(E,axis=0,return_counts=True);rim=set(map(tuple,u[c==1]));he=[tuple(x) for x in o.edges if tuple(sorted(x)) in rim];nx={}
for a,z in he:nx.setdefault(a,[]).append(z)
new=[];caps=[]
while nx:
    a=next(iter(nx));loop=[a];cur=a
    while cur in nx:
        z=nx[cur].pop()
        if not nx[cur]:del nx[cur]
        if z==a:break
        loop.append(z);cur=z
    if len(loop)<3:continue
    ci=len(v)+len(new);new.append(v[loop].mean(0));caps+=[(loop[(q+1)%len(loop)],loop[q],ci) for q in range(len(loop))];print('rim',len(loop),v[loop].mean(0).round(3))
v=np.vstack([v,new]) if new else v;g=np.vstack([g,caps]) if caps else g;o=trimesh.Trimesh(v,g,process=False);print('closed',o.is_watertight);o.remove_unreferenced_vertices();np.savez(sys.argv[2],v=o.vertices.astype('f4'),f=o.faces,up=1)
