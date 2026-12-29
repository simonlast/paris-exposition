"""arms.py : both arms hanging behind her, from the open body model Anny (Apache 2.0): the right one on its pixels in A47983, the left one is hidden and mirrors it"""
import sys,numpy as np,trimesh;sys.path.insert(0,__import__('os').environ['BODY'])
from person import Person,bones,bone,turn,T
P=Person('woman')
import torch
def grip(s_,bend):
    # the four fingers close, each joint about the line of the knuckles, towards the palm
    h=P.pose({},P.p0)[1].numpy();j=lambda i,k:h[bone[f'finger{i}-{k}.{s_}']];ax=j(2,1)-j(5,1);ax/=np.linalg.norm(ax);ax=np.array([ax[0],-ax[2],ax[1]]);wr=h[bone['wrist.'+s_]];best=None
    for sg in(1,-1):
        t={bone[f'finger{i}-{k}.{s_}']:turn(T((ax*sg*bend[k-1])[None]))[0] for i in(2,3,4,5) for k in(1,2,3)};q=P.pose(t,P.p0);e=np.mean([np.linalg.norm(q[1].numpy()[bone[f'finger{i}-3.{s_}']]-wr) for i in(2,3,4,5)]);best=min(best or (9,),(e,sg),key=lambda a:a[0])
    print('grip',best);return {bone[f'finger{i}-{k}.{s_}']:turn(T((ax*best[1]*bend[k-1])[None]))[0] for i in(2,3,4,5) for k in(1,2,3)}
def arm(s_,S,E,W,out,hand=None,palm=None,bend=None):
    v,b=P.pose(grip(s_,bend) if bend else {},P.p0);b=b.numpy();TW=TWF;b=b@TW.T;v=torch.as_tensor(v.numpy()@TW.T);print([n for n in bones if n.endswith('.L') and any(s in n for s in('arm','shoulder','wrist','clav'))])
    g=lambda n:b[bone[n]];up_,lo_,wr=g('upperarm01.'+s_),g('lowerarm01.'+s_),g('wrist.'+s_);print(up_,lo_,wr)
    def align(a,c):
        a,c=a/np.linalg.norm(a),c/np.linalg.norm(c);x=np.cross(a,c);s=np.linalg.norm(x);return x/s*np.arctan2(s,a@c)
    R=lambda r:np.array(turn(T(r[None]))[0],dtype=float)
    A=R(align(lo_-up_,E-S));B=R(align(A@(wr-lo_),W-E))@A
    v=v.numpy();k=np.array([n.endswith('.'+s_) and n.startswith(('upperarm','lowerarm','wrist','metacarpal','finger')) for n in P.of])
    low=np.array([n.startswith(('lowerarm','wrist','metacarpal','finger')) for n in P.of]);s1=np.linalg.norm(E-S)/np.linalg.norm(lo_-up_);s2=np.linalg.norm(W-E)/np.linalg.norm(wr-lo_);s=(s1+s2)/2;print('scale',s1,s2)
    d=(wr-up_)/np.linalg.norm(wr-up_);t=((v-lo_)@((lo_-up_)/np.linalg.norm(lo_-up_)))/.05;q=np.clip(.5+t/2,0,1)[:,None];q=q*q*(3-2*q)
    E1=np.array(E,float);Lu,Ll=np.linalg.norm(lo_-up_),np.linalg.norm(wr-lo_);uu,ul=(lo_-up_)/Lu,(wr-lo_)/Ll
    fu=lambda p:(p-up_)@A.T*s+S+np.clip((p-up_)@uu,0,Lu)[...,None]*(s1-s)*(A@uu);fl=lambda p:(p-lo_)@B.T*s+E1+np.clip((p-lo_)@ul,0,Ll)[...,None]*(s2-s)*(B@ul) # each bone as long as in the plate, as thick as the body's
    C=fu(v);D=fl(v);V=C*(1-q)+D*q
    if hand is not None:
        tr=fl;w0=tr(wr);k1,k5,k3=[tr(g(f'finger{i}-1.'+s_)) for i in(2,5,3)];u0=k3-w0;u0/=np.linalg.norm(u0);a0=k1-k5;a0-=u0*(a0@u0);a0/=np.linalg.norm(a0);tip=np.mean([tr(g(f'finger{i}-3.'+s_)) for i in(2,3,4,5)],0)-k3;n0=np.cross(u0,a0);n0*=np.sign(n0@tip)
        u1=np.array(hand,float);u1/=np.linalg.norm(u1);n1=np.array(palm,float);n1-=u1*(n1@u1);n1/=np.linalg.norm(n1);H=np.c_[u1,n1,np.cross(u1,n1)]@np.c_[u0,n0,np.cross(u0,n0)].T
        t=((V-w0)@u0)/.045;q=np.clip(.6+t/2,0,1)[:,None];q=q*q*(3-2*q)*low[:,None];V=V*(1-q)+((V-w0)@H.T+w0)*q;print('wrist',w0);hp=lambda p:(tr(p)-w0)@H.T+w0;np.savez(out.replace('.npz','-grip.npz'),tips=np.array([hp(g(f'finger{i}-3.'+s_)) for i in(2,3,4,5)]),base=np.array([hp(g(f'finger{i}-1.'+s_)) for i in(2,3,4,5)]),thumb=hp(g('finger1-3.'+s_)))
    m=trimesh.Trimesh(V,P.faces[k[P.faces].all(1)],process=False);m.merge_vertices();m=max(m.split(only_watertight=False),key=lambda q:len(q.faces));
    for _ in range(2):m=m.subdivide_loop(1)
    e=np.sort(m.edges,1);o,n=np.unique(e,axis=0,return_counts=True);rim={tuple(x) for x in o[n==1]};op=np.array([x for x in m.edges if tuple(sorted(x)) in rim]);V=np.vstack([m.vertices,m.vertices[np.unique(op)].mean(0)]);F=np.vstack([m.faces,np.c_[op[:,::-1],np.full(len(op),len(V)-1)]])
    np.savez(out,v=V,f=F);print(len(V),V.min(0),V.max(0),trimesh.Trimesh(V,F).is_watertight)

# in the figure's frame, her left side to the picture's right and towards the camera
from fig import at,world
Y_=np.radians(57);TWF=np.array([[np.cos(Y_),0,-np.sin(Y_)],[0,1,0],[np.sin(Y_),0,np.cos(Y_)]])
p=lambda c,z:np.r_[at([c],z)[0],z]
arm('L',p((705,625),.135),p((712,915),.205),p((728,565),.250),'o/armLf.npz',hand=(.55,.80,.12),palm=(.8,-.6,-.05),bend=(.35,1.0,.7))
z=dict(np.load('o/armLf.npz'));z['v']=world(z['v']);np.savez('o/armLw.npz',**z)
np.savez('o/armLm.npz',S=world(np.array([p((705,625),.135)]))[0],E=world(np.array([p((712,915),.205)]))[0])
