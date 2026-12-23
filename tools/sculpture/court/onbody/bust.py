"""the chest and the hair over her ear, after the plate"""
def bump(x,y,cx,cy,rx,up,dn,p=2.):
    dy=y-cy;q=((x-cx)/rx)**2+np.where(dy>0,dy/up,dy/dn)**2;return np.clip(1-q,0,1)**p
sl,G=box((-.10,.10,-.03),(.16,.36,.16));x,y,z=G[...,0],G[...,1],G[...,2]
dz=.0165*bump(x,y,-.013,.266,.060,.085,.046)+.0095*bump(x,y,.074,.257,.058,.080,.046)
dz=dz-.0085*bump(x,y,-.010,.205,.070,.040,.075)-.0035*bump(x,y,.072,.200,.055,.036,.07)
dz=dz*S((x+.062)/.02)*S((z-.0)/.035);Q=G.copy();Q[...,2]-=dz
F[sl]=Fv(Q)
# the hair at the back of her head ends where the plate's does
sl,G=box(HD([-.014,.45,-.05])-.07,HD([-.014,.45,-.05])+.07);old=(G-T['head'][2])@Rh/T['head'][1]
w=S((old[...,1]-.424)/.016);o2=old.copy();o2[...,2]-=np.clip(-.022-old[...,2],0,None)*1.9*w;F[sl]=Fv(o2@Rh.T*T['head'][1]+T['head'][2])
# one full roll of hair over the ear, down to the jaw
q_=[at(139,95,.0400),at(150,103,.0455),at(159,112,.0470),at(160.5,120,.0430)];rq=(.0080,.0165,.0215,.0180)
sl,G=box(np.min(q_,0)-.05,np.max(q_,0)+.05);tt=np.linspace(0,3,13);qc=pc_(range(4),np.array(q_))(tt);rc=pc_(range(4),rq)(tt)
e=np.minimum.reduce([seg(G,list(a),list(b),c,d) for a,b,c,d in zip(qc[:-1],qc[1:],rc[:-1],rc[1:])]);e=nd.gaussian_filter(e,2)
dn=q_[3]-q_[0];dn/=np.linalg.norm(dn);sd=np.cross(dn,Rh@np.array([1.,0,0]));u=(G-q_[1])@sd;l_=(G-q_[1])@dn
e=e+.0010*np.cos(u*420+l_*45+18*u*l_*20);F[sl]=smin(F[sl],np.clip(e,-8*h,8*h),.007)
sk+=[(a,b,c+.006,d+.006) for a,b,c,d in zip(qc[:-1],qc[1:],rc[:-1],rc[1:])]
