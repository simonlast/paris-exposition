"""relief.py in.npz out.npz : the garlands' flowers and leaves from the mean of both plates. They lie in even shade there, so dark is deep and pale stands out.
The part no plate shows repeats the seen part, mirrored, band by band"""
import sys,numpy as np,cv2,trimesh,scipy.sparse as ss
from scipy import ndimage as nd
from join import zl,zr,sm
z=np.load(sys.argv[1]);v,f=z['v'].astype(float),z['f']
v,f=trimesh.remesh.subdivide(v,f,face_index=np.where(~((v[f].mean(1)[:,2]>zl(v[f].mean(1)[:,1]))&(v[f].mean(1)[:,2]<zr(v[f].mean(1)[:,1]))&(v[f].mean(1)[:,0]<-1.70)))[0])[:2]
m=trimesh.Trimesh(v,f,process=False);n=np.array(m.vertex_normals);P=np.load('o/cams.npz')['A47966S'];M=np.linalg.inv(P[:,:3]);O=-M@P[:,3];N=len(v)
E=m.edges_unique;A=ss.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(N,)*2).tocsr();A=ss.diags(1/np.asarray(A.sum(1)).ravel())@A
x,y,w=v.T
from strip import ARC,ths
H=np.load('o/flowers.npy');th=np.degrees(np.arctan2(w-11.22,x+1.60))%360;s=np.interp(th,ths,ARC)*1000
s=s-np.where((th>195)&(th<242)&(y<1.1),900*np.maximum(x+1.765,0),0);r=np.hypot(w-11.22,x+1.60);K=np.load('o/bulk.npz');rm=np.interp(th,ths,np.median(nd.gaussian_filter(K['r'],(1,2),mode=('nearest','wrap'))[110:135],0));Y=y+np.where(y>1.34,np.clip(rm-r,0,.3),0)*.85
hh=nd.map_coordinates(H,[(1.6-np.where(Y>1.55,3.1-Y,Y))*1000,s],order=1,mode='nearest')
from scipy.spatial import cKDTree as KD
far=sm((KD(np.load('o/hand.npz')['v']).query(v)[0]-.006)/.012)
front=sm((w-zl(y))/.012+.5)*sm((zr(y)-w)/.012+.5)*sm((-1.665-x)/.03)*sm((y-.03)/.02) # her body
arm=1-sm((KD(np.vstack([np.load('o/arm.npz')['v'][np.load('o/arm.npz')['v'][:,1]>.87],np.load('o/handR.npz')['v']])).query(v)[0]-.003)/.010)
base=sm((.03-y)/.008)*sm((-1.785-x)/.004);lv=np.load('o/laid.npz')['v'];lv=lv[lv[:,1]>1.53];head=1-sm((KD(lv).query(v)[0]-.026)/.01)
a_,b_=np.array([-1.762,1.15,11.378]),np.array([-1.757,1.42,11.37]);t_=np.clip((v-a_)@(b_-a_)/((b_-a_)@(b_-a_)),0,1);head=np.maximum(head,1-sm((np.linalg.norm(v-a_-t_[:,None]*(b_-a_),axis=1)-.050-.022*sm((1.36-y)/.08))/.008))
G=(1-front)*(1-arm)*(1-base)*(1-head)*far*sm((y+.075)/.02);G=np.where(x>-1.51,G*.85,G)
for _ in range(30):G=.5*G+.5*(A@G)
nn=n.copy()
for _ in range(60):nn=A@nn
nn/=np.linalg.norm(nn,axis=1)[:,None];hh=np.where(hh<2,2+(hh-2)*.55,hh)*(1-.6*sm((y-1.50)/.12)*sm((x+1.70)/.04));q=hh*G
v=v+nn*(q*.00135)[:,None]
for _ in range(1):v=v+(A@v-v)*(.15*G)[:,None]
n=np.array(trimesh.Trimesh(v,f,process=False).vertex_normals);u=v.copy();c=0*x;body=(1-G)>.5
for i in range(1,321): # hollows darker, crests paler: petals and lids, leaves, folds
    u=A@u
    if i in(10,70,320):
        qq=((v-u)*n).sum(1);c=c+np.where(body,np.tanh(qq/(2.2*np.std(qq[(y>1.52)&body]))),np.tanh(qq/(2*np.std(qq[G>.5]))))*{10:.4,70:.35,320:.25}[i]
hair=sm((1.80-y)/.001)*0
tt=(1.0-.13*G+c*(.10-.03*G)+.004*(q-3*G)).clip(.55,1.1)
np.savez(sys.argv[2],v=v,f=f,t=tt.astype('f4'));print('garland share',G.mean())
