"""shut.py in.npz out.npz cell[m] wave[m] [gap cells] : one closed figure from every piece of the model's shell: what the air outside can't reach is stone"""
import sys,numpy as np,trimesh
from scipy import ndimage as nd
from skimage.measure import marching_cubes
from solid import lay,fair
z=np.load(sys.argv[1]);h,l=map(float,sys.argv[3:5]);g=int(sys.argv[5]) if len(sys.argv)>5 else 1
m=trimesh.Trimesh(z['v'].astype(float),z['f'],process=True);lo=m.bounds[0]-(6+g)*h;n=np.ceil((m.bounds[1]-lo)/h).astype(int)+6+g
s=[m.vertices]
T=m.triangles;k=int(np.ceil(np.linalg.norm(T-np.roll(T,1,1),axis=2).max()/h*1.6))
for a in range(k+1):
    for b in range(k+1-a):s.append((T*np.array([a,b,k-a-b])[None,:,None]/k).sum(1))
near=np.zeros(tuple(n),bool)
for p in s:near[tuple(np.round((p-lo)/h).astype(int).T)]=1
fl=int(round((float(__import__('os').environ.get('FLOOR',.004))-lo[1])/h));foot=nd.binary_fill_holes(nd.binary_closing(near[:,fl:fl+4].any(1),iterations=6));near[:,fl]|=foot;near[:,:fl]=0
C=__import__('os').environ.get('CORE')
if C: # a coarser closed figure keeps the air out of the inside
    import igl
    q=np.load(C);u=2*h;N=(n+1)//2+1;G=np.stack(np.meshgrid(*[lo[i]+np.arange(N[i])*u for i in range(3)],indexing='ij'),-1).reshape(-1,3);I=np.abs(igl.fast_winding_number(np.asfortranarray(q['v'].astype(float)),np.asfortranarray(q['f'].astype('i4')),np.asfortranarray(G)))>.5
    I=nd.distance_transform_edt(I.reshape(N))*u>.012;near|=np.kron(I,np.ones((2,2,2),bool))[:n[0],:n[1],:n[2]]
wall=nd.binary_dilation(near,iterations=g) if g else near
a,_=nd.label(~wall);out=a==a[0,0,0]
if g:out=nd.binary_dilation(out,iterations=g,mask=~near)
S=~out;a,c=nd.label(S);S=a==1+np.argmax(np.bincount(a.ravel())[1:]);print('stone, litres',round(S.sum()*h**3*1000,1),'grid',n)
d=np.where(S,nd.distance_transform_edt(S)-1,-nd.distance_transform_edt(~S)) # the skin runs through the middle of the outer cells
t=trimesh.Trimesh(*marching_cubes(nd.gaussian_filter(d.astype('f4'),.8),0,spacing=(h,)*3)[:2]);t.vertices=t.vertices+lo;t=max(t.split(only_watertight=False),key=lambda p:len(p.faces))
if t.volume<0:t.invert()
F=np.array(t.faces);v=lay(t,m,h);w=fair(v,F,l);print('vertices',len(w),'moved mm',(np.percentile(np.linalg.norm(w-v,axis=1),[50,95])*1000).round(1));np.savez(sys.argv[2],v=w,f=F)
