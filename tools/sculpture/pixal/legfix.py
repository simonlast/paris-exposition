"""legfix.py her.npz out.npz : her far leg, hidden behind the child, set whole: plain measured limb (four photographs), its top matched to the thigh the print shows, foot from the posed round; joined as volumes with a soft union; and the crack behind her left hip filled"""
import sys;H,OUT=sys.argv[1:3];sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
import trimesh;from scipy import ndimage as nd;from skimage import measure
h=.005;ab=lambda n:np.load(n)
for k in ('khead','lkn','lhip','lank','ltoe','rkn'):print(k,np.round(J[k],3))
A=ab(H);lo=A['v'].min(0)-.05;hi=A['v'].max(0)+.05;lo[1]=min(lo[1],-1.09);n=np.ceil((hi-lo)/h).astype(int);X,Y=np.meshgrid(np.arange(n[0]),np.arange(n[1]),indexing='ij');o=np.c_[lo[0]+X.ravel()*h+1e-5,lo[1]+Y.ravel()*h+1e-5,np.full(X.size,-3.)]
def solid(v,f):
    M=trimesh.Trimesh(v,f,process=False);I=trimesh.ray.ray_pyembree.RayMeshIntersector(M,scale_to_box=False);l,r,_=I.intersects_location(o,np.tile([0,0,1.],(len(o),1)),multiple_hits=True);vol=np.zeros((X.size,n[2]+1),'i4');np.add.at(vol,(r,np.clip(np.ceil((l[:,2]-lo[2])/h).astype(int),0,n[2])),1);return (np.cumsum(vol,1)[:,:n[2]]%2).astype(bool).reshape(*n)
sdf=lambda b:nd.gaussian_filter((nd.distance_transform_edt(~b)-nd.distance_transform_edt(b)).astype('f4')*h,.9)
g=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing='ij'),-1).reshape(-1,3)
LB=['lhip-lkn','lkn-lank','lank-lheel','lank-ltoe','lheel-ltoe'];OT=[b for b in W if b not in LB];on=solid(A['v'].astype(float),A['f']).ravel();whole=on.copy();BAND=.13
i=np.where(on)[0];q=g[i];near=d(q,LB)<=d(q,OT);cut=J['khead'][1]+.10;print('cut',cut);sect=q[near&(abs(q[:,1]-cut-.01)<.006)];c1=(sect[:,[0,2]].min(0)+sect[:,[0,2]].max(0))/2;r1=np.ptp(sect[:,[0,2]],axis=0).mean()/2;drop=near&(q[:,1]<cut+BAND);on[i[drop]]=0
E=ab('o/e-her.npz');ev=E['v'].astype(float);ne=d(ev,LB)<=d(ev,OT);s=ev[ne&(abs(ev[:,1]-cut-.01)<.008)][:,[0,2]];c2=(s.min(0)+s.max(0))/2;r2=np.ptp(s,axis=0).mean()/2;an=J['lank'][1];t=np.clip((ev[:,1]-J['lank'][1]-.1)/(cut-J['lank'][1]-.1),0,1);t=t*t*(3-2*t);ys=[J[b][1] for b in ('lank','lkn','lhip')];ax=np.stack([np.interp(ev[:,1],ys,[J[b][k] for b in ('lank','lkn','lhip')]) for k in (0,2)],1);sc=1+(r1/r2-1)*t;print('top of leg',c1,r1,'plain',c2,r2)
top=np.array([np.interp(cut,ys,[J[b][k] for b in ('lank','lkn','lhip')]) for k in (0,2)]);C2=ax+(c2-top)*t[:,None];ev[:,[0,2]]=C2+(ev[:,[0,2]]-C2)*sc[:,None]+(c1-c2)*t[:,None]
leg=solid(ev,E['f']).ravel();i=np.where(leg)[0];q=E['v'];nq=d(g[i],LB)<=d(g[i],OT)+.01;leg[i[~nq|(g[i][:,1]>cut+BAND+.03)|(g[i][:,1]<an-.07)]]=0
Z=ab('o/z2-her.npz');ft=solid(Z['v'].astype(float),Z['f']).ravel();i=np.where(ft)[0];nq=d(g[i],LB)<=d(g[i],OT);ft[i[~nq|(g[i][:,1]>an+.03)]]=0
sm=lambda a,b,k:np.minimum(a,b)-np.maximum(k-np.abs(a-b),0)**2/(4*k)
Y=g[:,1].reshape(*n);q=E['v'].astype(float);plain=solid(q,E['f']).ravel();RB=['rhip-rkn','rkn-rank'];o1=[b for b in W if b not in RB];i=np.where(plain)[0];plain[i[d(g[i],RB)>d(g[i],o1)+.01]]=0;RL=sdf(plain.reshape(*n))
SO=sdf(on.reshape(*n));FR=J['khead']-J['rkn'];FR[1]=0;FR/=np.linalg.norm(FR);ty=np.clip((g[:,1]-J['rkn'][1])/(J['rhip'][1]-J['rkn'][1]),-1,1);m=np.clip((cut+.06-Y)/.10,0,1)*np.clip((Y-J['rkn'][1]+.24)/.12,0,1)*np.clip((d(g,LB)-d(g,RB)+.03)/.04,0,1).reshape(*n)*(np.minimum(d(g,['rwr-rhand']),9)>.03).reshape(*n)*np.clip((((g-J['rkn']-ty[:,None]*np.where(ty[:,None]>0,J['rhip']-J['rkn'],J['rkn']-J['rank']))@FR)/.05).reshape(*n),0,1);SO=SO*(1-m)+np.maximum(SO,RL-.012)*m # what stands out of her near thigh behind the child
f_=np.clip((Y-an+.045)/.06,0,1);f_=f_*f_*(3-2*f_);D=sm(SO,sdf(leg.reshape(*n))*f_+sdf(ft.reshape(*n))*(1-f_),.02);a=np.clip((Y-cut)/BAND,0,1);a=a*a*(3-2*a);D=D*(1-a)+np.where(d(g,LB).reshape(*n)<d(g,RB).reshape(*n)+.02,sdf(whole.reshape(*n)),D)*a
# between the thighs, where nothing is seen: one even skin; and her outer right thigh, shallow dents evened
def even(m,sig,k=0):
    global D
    S=nd.gaussian_filter(D,sig/h);D=D*(1-m)+S*m
nl=d(g,['lhip-lkn','lkn-lank']);nr=d(g,['rhip-rkn','rkn-rank']);mid=np.clip(1-np.abs(nl-nr)/.05,0,1)*np.clip((cut+.06-g[:,1])/.05,0,1)*np.clip((g[:,1]-J['rank'][1]-.1)/.1,0,1);even(nd.gaussian_filter(mid.reshape(*n),2)**.5,.016)
rt=np.clip((nl-nr)/.05,0,1)*np.clip((.02-g[:,1])/.1,0,1)*np.clip((g[:,1]-J['rkn'][1]+.12)/.1,0,1);even(rt.reshape(*n),.018)
# loose slivers: whatever a ball of 1.1 cm can't enter, feet and hands left out
b=D<0;e=nd.distance_transform_edt(nd.distance_transform_edt(b)*h<.011)*h<.0155;safe=(np.minimum(d(g,['rwr-rhand','lwr-lhand']),np.minimum(d(g,['rank-rheel','rank-rtoe','rheel-rtoe','lank-lheel','lank-ltoe','lheel-ltoe']),np.linalg.norm(g-J['head'],axis=1)-.12))<.09).reshape(*n);cut_=b&~e&~safe;print('slivers cm3',cut_.sum()*h**3*1e6);D=np.where(nd.binary_dilation(cut_,iterations=1)&~e&~safe,np.maximum(D,h*.6),D)
# crack: closing with a ball of 7.5 cm, faded in only round it
hc=np.array([-.01,.06,.205]);w=np.clip((.17-np.linalg.norm((g-hc)*[1,.8,1],axis=1))/.06,0,1).reshape(*n);sl=tuple(slice(max(0,int((hc[k]-.36-lo[k])/h)),int((hc[k]+.36-lo[k])/h)) for k in range(3));gs=g.reshape(*n,3)[sl].reshape(-1,3);AR=['rel-rwr','rwr-rhand','lel-lwr','lwr-lhand'];ar=((d(gs,AR)<.055)&(d(gs,AR)<d(gs,[b for b in W if not any(a in b for a in ('sh-','el-','wr-'))]))).reshape(D[sl].shape)
b=(D[sl]<0)&~ar;c=nd.distance_transform_edt(~b)*h<.09;c=nd.distance_transform_edt(c)*h>.09;e=nd.distance_transform_edt(c)*h>.03;e=nd.distance_transform_edt(~e)*h<.03;S=nd.gaussian_filter(sdf(e),2.5);ww=w[sl]*(~ar);D[sl]=D[sl]*(1-ww)+np.where(ar,D[sl],S)*ww;D=nd.gaussian_filter(D,.7)
v,f,_,_=measure.marching_cubes(D,0,spacing=(h,)*3);m=trimesh.Trimesh(v+lo,f,process=False);m=max(m.split(only_watertight=False),key=lambda x:len(x.faces));m.invert() if m.volume<0 else None;np.savez(OUT,v=m.vertices,f=m.faces);print(m.volume)
