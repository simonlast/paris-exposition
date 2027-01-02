"""join3.py raw LEG HIM out [h]: raw skin of the clean cut-out; her far leg below the knee from LEG; his front, which no photograph shows, from the plain measured volumes HIM; grooves in her pelvis that no photograph shows are left to the smooth filling"""
import sys
Z,LEG,HIM,OUT=sys.argv[1:5];Hh=float(sys.argv[5]) if len(sys.argv)>5 else .004;ARM='o/r3-512.npz';ONLY=sys.argv[6] if len(sys.argv)>6 else 'both';sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
from skin import *
from scipy.spatial import cKDTree
t0=time.time();P=F.Z['P_m1937'];C=-np.linalg.inv(P[:,:3])@P[:,3]
LL=['lkn-lank','lank-lheel','lank-ltoe','lheel-ltoe','lhip-lkn'];ly=J['lkn'][1]+.15
p,n=outward(Z,1100000);k=d(p,K);w=d(p,W);y=p[:,1]
def ray(z):
    z=np.load(z) if isinstance(z,str) else z;M=trimesh.Trimesh(z['v'].astype(float),z['f'],process=False);return trimesh.ray.ray_pyembree.RayMeshIntersector(M,scale_to_box=False)
def largest(M):
    c=M.split(only_watertight=False);return max(c,key=lambda m:len(m.faces))
def her():
    I=ray(Z);top=J['lhip'][1]-.13;leg=(d(p,LL)<=w+1e-6)&(y<top);vq=p-C;vq/=np.linalg.norm(vq,axis=1)[:,None];li=np.where(leg)[0];li=li[(n[li]*vq[li]).sum(1)<-.05];li=li[~I.intersects_any(p[li]+n[li]*.004,-vq[li])];leg[li]=0;s=(w<k)&~leg;pel=(y<J['waist'][1]+.05)&(y>J['lkn'][1]+.15)&s
    i=np.where(pel)[0];loc,ri,_=I.intersects_location(p[i]+n[i]*.004,n[i],multiple_hits=False);dd=np.linalg.norm(loc-p[i[ri]],axis=1);kk=d(loc,K)<d(loc,W);arm=d(loc,['rel-rwr','rwr-rhand','lel-lwr','lwr-lhand'])<.07;bad=i[ri[(dd<.07)&~kk&~arm]];q=C-p[bad];bad=bad[(n[bad]*(q/np.linalg.norm(q,axis=1)[:,None])).sum(1)<.1];s[bad]=0;print('groove',len(bad))
    hz=np.load('o/hip.npz');G=trimesh.Trimesh(hz['v'],hz['f'],process=False);gp,gi=trimesh.sample.sample_surface(G,900000,seed=1);gn=G.face_normals[gi];hc=np.array([-.01,.06,.205]);zone=lambda x:np.linalg.norm((x-hc)*[1,.8,1],axis=1)<.115
    j=np.where(s&zone(p))[0];dd,_=cKDTree(gp).query(p[j],workers=-1);s[j[dd>.004]]=0;dg,_=cKDTree(p[s]).query(gp,workers=-1);gk=zone(gp)&(dg>.004);print('hip out',(dd>.004).sum(),'in',gk.sum())
    an=J['lank'][1]-.012;e,m=outward(LEG,700000);e2,m2=outward('o/e-her.npz',700000);near=lambda x:(d(x,LL)<=d(x,W)+1e-6);T=cKDTree(p[s]);g=near(e)&(e[:,1]<an);g2=near(e2)&(e2[:,1]<top)&(e2[:,1]>an+.02);dd,_=T.query(e2[g2],workers=-1);j=np.where(g2)[0];g2[j[dd<.02]]=0
    e=np.r_[e[g],e2[g2],gp[gk]];m=np.r_[m[g],m2[g2],gn[gk]];g=np.ones(len(e),bool)
    print('her',s.sum(),'leg',g.sum())
    M,_,_=poisson(np.r_[p[s],e[g]],np.r_[n[s],m[g]],np.r_[np.ones(s.sum()),np.full(g.sum(),1.)],h=Hh,al=8.,it=45);M=largest(M);np.savez(OUT+'-her.npz',v=M.vertices,f=M.faces);print('her',M.volume,round(time.time()-t0),flush=True)
def him():
    global p,n
    I=ray(Z);q=p-C;q/=np.linalg.norm(q,axis=1)[:,None];c=-(n*q).sum(1);i=np.where((k<w)&(c>.03))[0];i=i[~I.intersects_any(p[i]+n[i]*.004,-q[i])]
    b,mb=outward(HIM,400000);T=cKDTree(b);dd,_=T.query(p[i],workers=-1);i=i[dd<.05];T=cKDTree(p[i]);dd,_=T.query(b,workers=-1);qb=b-C;qb/=np.linalg.norm(qb,axis=1)[:,None];cb=-(mb*qb).sum(1);keep=(dd>.02)&(cb<.1)|(dd>.03)&(d(b,['klel-klwr','krel-krwr'])<.06)
    AB=['krel-krwr','krwr-krhand'] if 'krwr-krhand' in K else ['krel-krwr'];a,na=outward(ARM,900000);ga=(d(a,K)<d(a,W))&((d(a,AB)<.055)|(np.linalg.norm(a-J['krwr'],axis=1)<.075))&(d(a,['khead-kneck'] if 'khead-kneck' in K else AB)<9)&(np.linalg.norm(a-J['khead'],axis=1)>.095);keep&=~((d(b,AB)<.06)|(np.linalg.norm(b-J['krwr'],axis=1)<.12)&(np.linalg.norm(b-J['khead'],axis=1)>.1));print('arm',ga.sum());p=np.r_[p,a[ga]];n=np.r_[n,na[ga]];i=np.r_[i,np.arange(len(p)-ga.sum(),len(p))]
    print('him seen',len(i),'rest',keep.sum());M,_,_=poisson(np.r_[p[i],b[keep]],np.r_[n[i],mb[keep]],np.r_[np.ones(len(i)),np.full(keep.sum(),.4)],h=Hh,al=5.,it=45,blur=1.5);M=largest(M);np.savez(OUT+'-him.npz',v=M.vertices,f=M.faces);print('him',M.volume,round(time.time()-t0))
if ONLY!='him':her()
if ONLY!='her':him()
a,b=np.load(OUT+'-her.npz'),np.load(OUT+'-him.npz');np.savez(OUT+'.npz',v=np.r_[a['v'],b['v']],f=np.r_[a['f'],b['f']+len(a['v'])])
