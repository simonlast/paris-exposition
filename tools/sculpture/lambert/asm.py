import sys,numpy as np,trimesh,cv2,time
from scipy import ndimage as nd
from skimage.measure import marching_cubes
from sdf import field
t0=time.time();h=float(sys.argv[2])
d=np.load('G3.npz');v,f,k=d['v'].astype(float),d['f'],int(d['split']);m,mf=v[:k],f[f[:,0]<k];c,cf=v[k:],f[f[:,0]>=k]-k
low=m[m[:,1]<-.455];(cx,cz),(a,b),ang=cv2.minAreaRect(low[::7][:,[0,2]].astype('f4'));print('slab',cx,cz,a,b,ang)
if a<b:a,b,ang=b,a,ang+90
ang=(ang+90)%180-90;A=np.radians(ang);X=np.array([np.cos(A),0,np.sin(A)]);Z=np.array([-np.sin(A),0,np.cos(A)]);C=np.array([cx,0,cz])
top=float(sys.argv[3]);lowc=np.sort(c[:,1])[40];c=c+[0,top-lowc-.002,0]   # his soles on the base
ft=c[c[:,1]<top+.06];fz=((ft-C)@Z).max();fx=((ft-C)@X).max();mt=m[(m[:,1]>top+.004)&(m[:,1]<top+.05)];print('child lift',top-lowc,'feet front',fz,'side',fx,'her feet',((mt-C)@X).min(),((mt-C)@X).max(),((mt-C)@Z).min(),((mt-C)@Z).max(),'slab',a,b)
x0,x1=-a/2,max(a/2,fx+.012);z0,z1=-b/2,max(b/2,fz+.014);bot=-.5
lo=np.array([m[:,0].min(),-.5,min(m[:,2].min(),-.2)])-6*h;hi=np.maximum(m.max(0),c.max(0));cn=np.array([C+X*q+Z*r for q in(x0,x1) for r in(z0,z1)]);lo=np.minimum(lo,[cn[:,0].min()-6*h,lo[1],cn[:,2].min()-6*h]);hi=np.maximum(hi,[cn[:,0].max(),-1,cn[:,2].max()]);hi=hi+6*h;n=np.ceil((hi-lo)/h).astype(int)
g=[lo[i]+np.arange(n[i])*h for i in range(3)];print(n,flush=True)
M=field(m,mf,lo,n,h)
H=np.load('Hc.npz');hv=H['v'].astype(float);hs=int((hv[:,1].min()-lo[1])/h)-8   # only the slab of grid the bust lies in
lh=lo+[0,hs*h,0];nh=n.copy();nh[1]=n[1]-hs;U=field(hv,H['f'],lh,nh,h)
yy=g[1][hs:][None,:,None];zz=g[2][None,None,:];S=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1))
side=((yy-.396)*.036+(zz-.004)*.053)/.0641;rr=np.sqrt((g[0][:,None,None]+.065)**2+(yy-.422)**2+(zz-.05)**2);W=(S(side/.02+.5)*S((.094-rr)/.016)).astype('f4')
M[:,hs:]=M[:,hs:]*(1-W)+U*W;del U
# old base and its crumbs go; feet stay
y=g[1][None,:,None]
M=np.maximum(M,((top-.003)-y)/h).astype('f4')
from hands import fit_hands
M=fit_hands(M,g,lo,n,h)
b=np.array([.142,-.048,.08]);i0=((b-.045-lo)/h).astype(int);i1=np.minimum(((b+.045-lo)/h).astype(int),n);sl=tuple(slice(p,q) for p,q in zip(i0,i1));q=M[sl];gg=np.stack(np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij'),-1);w8=np.clip((.043-np.linalg.norm(gg-b,axis=-1))/.015,0,1).astype('f4');M[sl]=q*(1-w8)+nd.gaussian_filter(q,.0021/h)*w8   # comb her fingertips
K=field(c,cf,lo,n,h)
gx,gz=np.meshgrid(g[0]-cx,g[2]-cz,indexing='ij');u=(gx*np.cos(A)+gz*np.sin(A)-(x0+x1)/2)[:,None,:];w=(-gx*np.sin(A)+gz*np.cos(A)-(z0+z1)/2)[:,None,:];r=.007
qx=abs(u)-(x1-x0)/2+r;qz=abs(w)-(z1-z0)/2+r;qy=abs(y-(top+bot)/2)-(top-bot)/2+r
B=np.sqrt(np.maximum(qx,0)**2+np.maximum(qz,0)**2+np.maximum(qy,0)**2)+np.minimum(np.maximum(np.maximum(qx,qz),qy),0)-r;B=np.clip(B/h,-5,5).astype('f4')
over=(M<-.5)&(K<-.5);print('bodies overlap, cells',over.sum(),'deepest',(np.minimum(-M,-K)[over].max() if over.any() else 0)*h*1.68*1000,'mm at 1.68 m',(np.argwhere(over).mean(0)*h+lo) if over.any() else '')
np.savez('fields.npz',lo=lo,n=n,h=h,top=top);np.save('fM.npy',M);np.save('fK.npy',K);np.save('fB.npy',B)
def skin(F):
    p,q,_,_=marching_cubes(F,0);mm=trimesh.Trimesh(p*h+lo,q[:,::-1],process=False);s=mm.split(only_watertight=False);mm=max(s,key=lambda e:e.area) if len(s)>1 else mm
    if mm.volume<0:mm.invert()
    return mm
F=np.minimum(np.minimum(M,K),B);F=nd.gaussian_filter(F,.6);o=skin(F);print(o.is_watertight,len(o.faces),time.time()-t0)
np.savez(sys.argv[1],v=o.vertices.astype('f4'),f=o.faces.astype('i4'),up=1)
