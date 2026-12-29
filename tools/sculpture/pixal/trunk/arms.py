"""arms.py : both raised arms, from the open body model Anny (Apache 2.0): the left upper arm on its pixels, elbow up, forearm behind the head. The right one is hidden and mirrors it"""
import sys,numpy as np,trimesh;sys.path.insert(0,'../../body')
from person import Person,bones,bone,turn,T
P=Person('woman')
import torch
def arm(s_,S,E,W,out):
    v,b=P.pose({},P.p0);b=b.numpy();TW=np.array([[0,0,-1.],[0,1,0],[1,0,0]]);b=b@TW.T;v=torch.as_tensor(v.numpy()@TW.T);print([n for n in bones if n.endswith('.L') and any(s in n for s in('arm','shoulder','wrist','clav'))])
    g=lambda n:b[bone[n]];up_,lo_,wr=g('upperarm01.'+s_),g('lowerarm01.'+s_),g('wrist.'+s_);print(up_,lo_,wr)
    def align(a,c):
        a,c=a/np.linalg.norm(a),c/np.linalg.norm(c);x=np.cross(a,c);s=np.linalg.norm(x);return x/s*np.arctan2(s,a@c)
    R=lambda r:np.array(turn(T(r[None]))[0],dtype=float)
    A=R(align(lo_-up_,E-S));B=R(align(A@(wr-lo_),W-E))@A
    v=v.numpy();k=np.array([n.endswith('.'+s_) and n.startswith(('upperarm','lowerarm','wrist','metacarpal','finger')) for n in P.of])
    low=np.array([n.startswith(('lowerarm','wrist','metacarpal','finger')) for n in P.of]);s1=np.linalg.norm(E-S)/np.linalg.norm(lo_-up_);s2=np.linalg.norm(W-E)/np.linalg.norm(wr-lo_);s=(s1+s2)/2;print('scale',s1,s2)
    d=(wr-up_)/np.linalg.norm(wr-up_);t=((v-lo_)@((lo_-up_)/np.linalg.norm(lo_-up_)))/.05;q=np.clip(.5+t/2,0,1)[:,None];q=q*q*(3-2*q)
    C=(v-up_)@A.T*s+S;D=(v-lo_)@B.T*s+((lo_-up_)@A.T*s+S);V=C*(1-q)+D*q
    m=trimesh.Trimesh(V,P.faces[k[P.faces].all(1)],process=False);m.merge_vertices();m=max(m.split(only_watertight=False),key=lambda q:len(q.faces));
    for _ in range(2):m=m.subdivide_loop(1)
    e=np.sort(m.edges,1);o,n=np.unique(e,axis=0,return_counts=True);rim={tuple(x) for x in o[n==1]};op=np.array([x for x in m.edges if tuple(sorted(x)) in rim]);V=np.vstack([m.vertices,m.vertices[np.unique(op)].mean(0)]);F=np.vstack([m.faces,np.c_[op[:,::-1],np.full(len(op),len(V)-1)]])
    np.savez(out,v=V,f=F);print(len(V),V.min(0),V.max(0),trimesh.Trimesh(V,F).is_watertight)

arm('L',*[np.array(p) for p in([-1.650,1.445,7.585],[-1.665,1.735,7.650],[-1.60,1.735,7.43])],'o/armL.npz')
arm('R',*[np.array(p) for p in([-1.635,1.450,7.275],[-1.625,1.72,7.165],[-1.585,1.745,7.38])],'o/armR.npz')
