"""4. Join head, neck, forearm and raised hand to the body."""
import sys,numpy as np;H=__import__('pathlib').Path(__file__).resolve().parents[1];sys.path[:0]=[str(H),str(H/'lambert')]
from scipy import ndimage as nd
from skimage.measure import marching_cubes
from hand import seg
import trimesh
d=np.load('two.npz');B,H,lo,h=d['B'],d['H'],d['lo'],float(d['h'])
def true(q,b=30):a=nd.distance_transform_edt(q>0)-nd.distance_transform_edt(q<=0)+np.where(q>0,-.5,.5);return np.where(abs(q)<4,q,np.clip(a,-b,b)).astype('f4')*h
B,H=true(B),true(H);G=np.stack(np.meshgrid(*[lo[i]+np.arange(B.shape[i])*h for i in range(3)],indexing='ij'),-1).astype('f4');X,Y,Z=G[...,0],G[...,1],G[...,2]
def smin(a,b,k):q=np.clip(k-abs(a-b),0,None)/k;return np.minimum(a,b)-q*q*k*.25
smax=lambda a,b,k:-smin(-a,-b,k)
# --- the new head: without the veil behind it and without the bust below the neck
c0=np.array([.0395,.449,.0505]);ax=np.array([.0530,.0530,.0555]);R=(np.linalg.norm((G-c0)/ax,axis=-1)-1)*.053
S=lambda t:(lambda q:q*q*(3-2*q))(np.clip(t,0,1))
# behind the ears and on her right the skull ends the head, so the veil goes and her smooth cap of hair stays
rear=S((.034-Z)/.016);right=S((.016-X)/.012)*S((.445-Y)/.01);w=np.maximum(rear,right)
head=smax(H,np.where(w>0,R-.0025-(1-w)*.05,-1.),.005)
head=smax(head,.379-Y-(X-.055).clip(-.02,.02)*.2,.006);head=smax(head,X-.098+np.clip(Y-.42,0,1)*-3.,.004)
head=smin(head,np.where(Z<.045,R+.0035+np.clip(Z-.01,0,1)*.3,.05),.004)
# --- the body without its own face
c=np.array([.060,.452,.036]);old=np.linalg.norm((G-c)/np.array([1.,1.05,1.]),axis=-1)-.112
cut=smax(old,smax(.340-Y,smax(.004-Z-np.clip(Y-.410,0,1)*2.,.012-X-np.clip(Y-.425,0,1)*4,.01),.006),.008)
body=smax(B,-cut,.014)
# --- neck: from between the shoulders to under the jaw and the back of the skull
neck=smin(seg(G,[.026,.340,-.006],[.052,.405,.026],.040,.0305),seg(G,[-.030,.372,-.010],[.030,.432,.026],.028,.034),.02)
F=smin(body,neck,.034);F=smin(F,head,.010)
# --- hand: the restored one, on a forearm that comes up from the old elbow
zone=np.minimum(seg(G,[.169,.215,.035],[.148,.345,.046],.034,.036),seg(G,[.148,.345,.046],[.150,.385,.040],.036,.030))
zone=smax(zone,.012-Z-np.clip(Y-.385,0,1),.004);zone=np.minimum(zone,smax(seg(G,[.192,.305,.038],[.187,.345,.026],.026,.026),-.004-Z,.003))
arm=seg(G,[.1680,.215,.0330],[.1475,.345,.0225],.0225,.0150);t=S((Y-.215)/.075);air=np.maximum(np.maximum(F,-zone),0.)
F=np.where((zone<0)&(Y>.215),F*(1-t)+t*arm,F)
hand=smax(H,np.linalg.norm((G-np.array([.150,.378,.012]))/np.array([1.,1.3,1.1]),axis=-1)-.040,.004);hand=smax(hand,.335-Y,.004);hand=smax(hand,.112-X,.003)
F=smin(F,hand,.008)
def calm(w,s):
    global F;F=F*(1-w)+nd.gaussian_filter(F,s/h)*w
calm(S((.030-np.linalg.norm(G-np.array([.045,.350,.045]),axis=-1))/.015)*S((.372-Y)/.008),.005)
calm(S((.022-Z)/.012)*S((Y-.425)/.012)*S((.012-abs(R))/.006),.005)
calm(S((.030-np.linalg.norm(G-np.array([.190,.335,.0]),axis=-1))/.012)*S((X-.166)/.01),.006)
# the raised hand: gaps between the fingers become grooves
q=true(F/h);sw=S((.050-np.linalg.norm((G-np.array([.150,.385,.012]))/np.array([1.,1.1,1.1]),axis=-1))/.010)*S((Y-.352)/.008)
big=nd.distance_transform_edt(q<=.0042)*h;shut=.0042-big;F=np.where(sw>0,np.minimum(F,shut*sw+(1-sw)*1.+.0004),F)
# her hair is full behind the ear and low on the neck
e=np.array([.066,.424,.006]);roll=(np.linalg.norm((G-e)/np.array([.022,.031,.023]),axis=-1)-1)*.023+.0010*np.sin((Y*.9+Z*.5+.004*np.sin(Z*160))*2*np.pi/.0085);F=smin(F,roll,.012)
F=nd.gaussian_filter(F,.7);np.save('F0.npy',F)
v,f,_,_=marching_cubes(F,0);v=v*h+lo;m=trimesh.Trimesh(v,f[:,::-1],process=False);p=m.split(only_watertight=False);p.sort(key=lambda q:-len(q.faces));print([len(q.faces) for q in p[:6]]);m=p[0]
np.savez('Gr.npz',v=m.vertices.astype('f4'),f=m.faces,up=1)
