"""parts.py : her left hand round the garland's edge, and both feet, from the open body model Anny (Apache 2.0), on their pixels"""
import sys,numpy as np,trimesh;sys.path.insert(0,__import__('os').environ.get('BODY','../../body'))
from hand import hand,place
from person import Person,bones,bone,T
P0=np.load('o/cams.npz')['A47966S'];px=lambda p:(lambda q:(q[:,:2]/q[:,2:]).round(1).tolist())(np.c_[np.atleast_2d(p),np.ones(len(np.atleast_2d(p)))]@P0.T)
v,f=hand('L',{1:(.10,.45,.35),2:(1.15,.55,.3),3:(1.2,.6,.3),4:(1.25,.6,.3),5:(1.3,.6,.3)},spread=.03)
W=np.array([-1.757,1.418,11.370]);v=place(v*[1.02,1,1.08],W,[.02,1,.05],[-1,.05,-.25],.112);np.savez('o/hand.npz',v=v,f=f);print('hand',v.min(0),v.max(0),'wrist',px(W))
P=Person('woman');q,b=P.pose({},P.p0);q=q.numpy();b=b.numpy();of=np.array(P.of);print(sorted({n for n in of if n.endswith('.L') and ('foot' in n or 'toe' in n or 'lowerleg' in n)}))
def foot(s,an,az,scale,out):
    k=np.array([n.endswith('.'+s) and n.startswith(('foot','toe','lowerleg02')) for n in of]);m=trimesh.Trimesh(q,P.faces[k[P.faces].all(1)],process=False);m.merge_vertices();m=max(m.split(only_watertight=False),key=lambda t:len(t.faces))
    for _ in range(2):m=m.subdivide_loop(1)
    e=np.sort(m.edges,1);o,n=np.unique(e,axis=0,return_counts=True);rim={tuple(x) for x in o[n==1]};op=np.array([x for x in m.edges if tuple(sorted(x)) in rim]);V=np.vstack([m.vertices,m.vertices[np.unique(op)].mean(0)]);F=np.vstack([m.faces,np.c_[op[:,::-1],np.full(len(op),len(V)-1)]])
    a=b[bone['foot.'+s]];V=(V-a)*scale;low=V[:,1]<V[:,1].min()+.03;tip=V[low][V[low][:,2].argmax()] if abs(np.ptp(V[low][:,2]))>abs(np.ptp(V[low][:,0])) else None;d=np.radians(az)
    R=np.array([[np.cos(d),0,np.sin(d)],[0,1,0],[-np.sin(d),0,np.cos(d)]]);V=V@R.T+an;print(s,'foot',V.min(0).round(3),V.max(0).round(3),'length',np.ptp(V[low],0).round(3));np.savez(out,v=V,f=F)
print('ankles at rest',b[bone['foot.L']],b[bone['foot.R']],'lowest',q[:,1].min(),'forward',q[np.array([n=='toe1-2.L' for n in of])].mean(0)-b[bone['foot.L']])
for y in(-.03,-.015,0,.015):print(y,px([-1.845,y,11.24]),px([-1.845,y,10.86]))
foot('L',np.array([-1.735,.103,11.268]),-84,.92,'o/footL.npz');foot('R',np.array([-1.705,.103,11.135]),-93,.92,'o/footR.npz')
