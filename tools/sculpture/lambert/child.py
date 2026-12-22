"""child.py -- G3.npz: the child in plain full volumes, a smooth ball of a skull with short tufts along the nape"""
import numpy as np,trimesh
from scipy.ndimage import gaussian_filter as G
from scipy.optimize import least_squares
from skimage.measure import marching_cubes
from sdf import field
d=np.load('G3.npz');v,f,k=d['v'].astype(float),d['f'],int(d['split']);c,cf=v[k:],f[f[:,0]>=k]-k;S=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1))
b=(c[:,1]>-.098)&(c[:,0]>-.092)&(c[:,0]<.004)&(c[:,2]>.075);p=c[b];C0=(p.min(0)+p.max(0))/2;print('box',p.min(0),p.max(0));use=((p-C0)[:,2]>-.012)|((p-C0)[:,1]>.015)
res=lambda q:(np.sqrt((((p[use][::9]-q[:3])/q[3:])**2).sum(1))-1)*.04
q=least_squares(res,[*C0,.043,.043,.043],loss='soft_l1',f_scale=.002,bounds=([*(C0-.02),.03,.03,.03],[*(C0+.02),.055,.055,.055])).x;q=np.array([q[0],q[1]+.0075,q[2],.0480,.0470,.0475]);print('skull',q.round(4))
h=.0014;lo=c.min(0)-12*h;n=np.ceil((c.max(0)+12*h-lo)/h).astype(int);F=field(c,cf,lo,n,h,band=9)*h
g=[(lo[i]+np.arange(n[i])*h).astype('f4').reshape([-1 if j==i else 1 for j in range(3)]) for i in range(3)]
s=G(F,.0055/h)-.0006;hand=np.maximum(S((.030-np.sqrt((g[0]+.06)**2+(g[1]-.0)**2+(g[2]-.07)**2))/.012),S((.03-np.sqrt((g[0]-.14)**2+(g[1]+.05)**2+(g[2]-.08)**2))/.012));w=(S((g[1]+.415)/.03)*(1-hand)).astype('f4');F=F*(1-w)+s*w
u=[(g[i]-q[i])/q[3+i] for i in range(3)];r=np.sqrt(sum(a*a for a in u))+1e-6;E=(r-1)*q[3:].mean()
fc=(u[0]*.5-u[2]*.866)/r;uy=u[1]/r
wt=np.maximum(S((.30-fc)/.35),S((uy-.6)/.25))*S((uy+.55)/.3)*S((1.45-r)/.2);wt=wt.astype('f4')
def smin(a,b,k):m=np.clip(k-abs(a-b),0,None)/k;return np.minimum(a,b)-m*m*k*.25
near=S((1.5-r)/.2)*S((.45-fc)/.25);F=np.where(near>0,F*(1-near)+smin(F,E,.008)*near,F);F=(F*(1-wt)+E*wt).astype('f4')
# short tufts, only along the nape and behind the ear
rn=np.random.default_rng(4).normal(size=F.shape).astype('f4');z=G(rn,(.0035/h,.0022/h,.0035/h));z/=z.std();edge=-.42;tu=np.exp(-((uy-edge)/.20)**2)*S((.35-fc)/.25)*S((.009-abs(F))/.004)*S((1.22-r)/.1)
z2=G(rn[::-1],.0052/h);z2/=z2.std();F-=(.00045*np.clip(z2,-1.5,2)*wt*S((.009-abs(F))/.004)).astype('f4');F-=(.0013*tu*np.clip(z+.4,0,2.2)).astype('f4')
F=G(F,.6);a,t,_,_=marching_cubes(F,0);m=trimesh.Trimesh(a*h+lo,t[:,::-1],process=False);m=max(m.split(only_watertight=False),key=lambda s:s.area)
if m.volume<0:m.invert()
V=np.vstack([v[:k],m.vertices]);np.savez('G3.npz',v=V.astype('f4'),f=np.vstack([f[f[:,0]<k],m.faces+k]).astype('i4'),up=1,split=k);print(m.is_watertight,len(m.faces))
