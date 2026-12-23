import numpy as np
from scipy.spatial import cKDTree
z=np.load('field.npz');y0,out,Rm,hs=(z[k] for k in('y0','out','Rm','hs'));c=np.load('c/frame.npz');h=np.load('h/head.npz');V=h['v']@c['R'].T+c['o']
near=y0[:,1]>1.3;y0,out,Rm,hs=y0[near],out[near],Rm[near],hs[near]
dd,ii=cKDTree(y0).query(V,k=160,workers=4);w=np.exp(-(dd-dd[:,:1])**2/(2*(.008+dd[:,:1]*.5)**2));w/=w.sum(1,keepdims=True)
RR=np.einsum('vk,vkab->vab',w,Rm[ii]);u,_,vt=np.linalg.svd(RR);RR=u@vt;c0=(w[...,None]*y0[ii]).sum(1);c1=(w[...,None]*out[ii]).sum(1);k=(w*hs[ii]).sum(1)
W=c1+np.einsum('vab,vb->va',RR,V-c0)*k[:,None]
# the skull moves stiff: one turn for everything above the jaw
hh=h['v']*100;S3=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1));st=np.maximum(S3(-8.2,-3.4,hh[:,1]+.6*hh[:,2]),S3(-6,-3.4,hh[:,1])*S3(-2,-5,hh[:,2]))
a=V[st>.99];b=W[st>.99];ca,cb=a.mean(0),b.mean(0);U,S,T=np.linalg.svd((a-ca).T@(b-cb));D=np.diag([1,1,np.sign(np.linalg.det(U@T))]);Q=(U@D@T).T;s=(S*np.diag(D)).sum()/((a-ca)**2).sum()
Z=(V-ca)@Q.T*s+cb;print('size',s,'miss mm',np.linalg.norm(Z-W,axis=1)[st>.99].mean()*1000);W=W*(1-st[:,None])+Z*st[:,None]
# the photograph's own marks on the face turn the skull the last few degrees
import cam,json
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Ro
raw=lambda x,y:np.array([560+x/2.3077,20+y/2.3077])
mk=[((0,-.1,12.9),raw(301,452),1.),((0,-2.7,11.0),raw(297,464),1.2),((2.9,3.5,10.2),raw(353,372),1.5),((0,9.4,9.6),raw(322,283),2.),((0,-6.6,9.8),raw(300,497),2.5)]
P0=np.array([m[0] for m in mk])/100@c['R'].T+c['o'];P0=(P0-ca)@Q.T*s+cb;pv=np.array([0,-.02,0])@c['R'].T+c['o'];pv=(pv-ca)@Q.T*s+cb
sk=W[(st>.99)][::200]
def proj(p):
    r=p-cam.C;X=cam.HX+r[:,0]/-r[:,2]*cam.FP;Y=cam.HY-r[:,1]/-r[:,2]*cam.FP;return np.c_[(X-cam.OX)/cam.S,(Y-cam.OY)/cam.S]
def go(x,p):return Ro.from_rotvec(x[:3]).apply(p-pv)*np.exp(x[6])+pv+x[3:6]
def res(x):
    q=proj(go(x,P0));r=[((q[i]-mk[i][1])/mk[i][2]) for i in range(len(mk))];e=proj(go(x,sk));r.append([(e[:,1].min()-(20+52/2.3077))/1.5,(e[:,0].min()-(560+60/2.3077))/2.5,(e[:,0].max()-(560+455/2.3077))/2.5]);r.append(x[:3]/.12);r.append(x[3:6]/.02);r.append([x[6]/.04]);return np.concatenate(r)
x=least_squares(res,np.zeros(7)).x;print('skull turned',np.degrees(x[:3]).round(1),'moved mm',(x[3:6]*1000).round(1),'size',np.exp(x[6]).round(3));print((proj(go(x,P0))-np.array([m[1] for m in mk])).round(1).tolist())
W=W*(1-st[:,None])+go(x,W)*st[:,None]
nk=lambda q:(np.hypot(q[:,0],q[:,2]+1.5)<8.2)|((np.abs(q[:,0])<6)&(q[:,2]>0))|(q[:,1]>-4)
import trimesh,subprocess,sys
# the body follows the very same turn of the skull
def stiff(q):return np.maximum(S3(-8.2,-3.4,q[:,1]+.6*q[:,2]),S3(-6,-3.4,q[:,1])*S3(-2,-5,q[:,2]))
fl=np.load('field.npz');H=(fl['y0']-c['o'])@c['R']*100;b=np.load('slave-body.npz');B=b['v']+np.load('/mnt/project-files/sculpture/mother-work/torso-offsets.npz')['d'];bf=b['f']
sb=stiff(H)*(np.linalg.norm(H,axis=1)<22)*(H[:,1]>-13);Zb=(fl['y0']-ca)@Q.T*s+cb;B=B*(1-sb[:,None])+Zb*sb[:,None];B=B*(1-sb[:,None])+go(x,B)*sb[:,None]
np.savez('h/body-in.npz',v=B,f=bf);subprocess.run([sys.executable,'slit.py'],check=True)
B=np.load('h/body.npz')['v'];bn=trimesh.Trimesh(B,bf,process=False).vertex_normals
t=hh[:,1]+.35*np.maximum(hh[:,2],-3.5)+.9*np.maximum(-hh[:,2]-6,0);tb_=H[:,1]+.35*np.maximum(H[:,2],-3.5)+.9*np.maximum(-H[:,2]-6,0)*(H[:,1]>-6);low=(1-S3(-7.0,-4.8,t))*S3(-3.6,-4.6,hh[:,1]);ix=np.where((low>0)&(t>-8.5)&(np.hypot(hh[:,0],hh[:,2]+1.5)<10))[0];bandb=(tb_<-3)&(tb_>-10)&(np.hypot(H[:,0],H[:,2]+1.5)<11);tb=cKDTree(B[bandb]);dd,j=tb.query(W[ix],k=6,workers=4);q=np.zeros((len(ix),3));ww=1/(dd+1e-3)**2;ww/=ww.sum(1,keepdims=True)
for i in range(6):
    p=B[bandb][j[:,i]];nn=bn[bandb][j[:,i]];q+=ww[:,i:i+1]*(W[ix]-((W[ix]-p)*nn).sum(1,keepdims=True)*nn)
g=np.linalg.norm(q-W[ix],axis=1);print('settled mm',np.quantile(g,[.5,.9,.99])*1000);g=np.clip(.012/np.maximum(g,1e-9),0,1)
W[ix]+=(q-W[ix])*(low[ix]*g)[:,None]
np.savez('h/join.npz',hv=W.astype('f4'),hf=h['f'],ht=t,hn=nk(hh),bt=tb_,bn=nk(H)&(np.linalg.norm(H,axis=1)<24));tr_=(t<-7.6)|((t<-4)&(np.hypot(hh[:,0],hh[:,2]+1.5)>9.9)&~((np.abs(hh[:,0])<6)&(hh[:,2]>0))&(hh[:,1]<-4.));np.savez('h/head-posed.npz',v=W.astype('f4'),f=h['f'][~tr_[h['f']].any(1)])
keep=~((tb_>-5.6)&nk(H)&(np.linalg.norm(H,axis=1)<24))[bf].any(1);np.savez('h/body-cut.npz',v=B.astype('f4'),f=bf[keep]);print('body kept',keep.mean())
