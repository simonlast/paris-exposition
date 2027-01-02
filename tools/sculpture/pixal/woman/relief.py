"""relief.py in.npz out.npz plate x0 y0 x1 y1 up smooth keep : the fine relief read from a photograph's own light and dark. White stone in the sun: brightness is a function of the way the surface faces.
That function is fitted on the shape we have, then the shape is moved along each line of sight until it gives the photograph's shading, as little and as smoothly as will do."""
import sys,numpy as np,cv2,trimesh,torch;from scipy import ndimage as ndi
torch.set_num_threads(3);IN,OUT,K=sys.argv[1:4];x0,y0,x1,y1,up,SM,KEEP=map(float,sys.argv[4:11]);z=np.load(IN);v=z['v'].astype(float);F=z['f'];m=trimesh.Trimesh(v,F,process=False);rt=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False);P=np.load('o/cams.npz')[K]
W,H=int((x1-x0)*up),int((y1-y0)*up);X,Y=np.meshgrid(x0+(np.arange(W)+.5)/up,y0+(np.arange(H)+.5)/up);iM=np.linalg.inv(P[:,:3]);O=-iM@P[:,3];d=np.c_[X.ravel(),Y.ravel(),np.ones(W*H)]@iM.T;d*=np.sign(d[len(d)//2]@(np.array([0,1.08,0])-O));d/=np.linalg.norm(d,axis=1)[:,None]
j=rt.intersects_first(np.tile(O,(len(d),1)),d);on=j>=0;T=np.zeros(W*H);tri=m.triangles[np.maximum(j,0)];n=m.face_normals[np.maximum(j,0)];T=((tri[:,0]-O)*n).sum(1)/(d*n).sum(1);T[~on]=np.median(T[on])
A=np.float32([[up,0,-x0*up],[0,up,-y0*up]]);im=cv2.warpAffine(cv2.imread(f'dl/{K}.jpg'),A,(W,H),flags=2);I=((im.mean(2)/255.)**2.2).astype('f4');M=cv2.warpAffine(cv2.imread(f'o/{K}-m.png',0),A,(W,H))>150
on=on.reshape(H,W)&M;T=T.reshape(H,W);e=cv2.dilate(T.astype('f4'),np.ones((3,3)))-cv2.erode(T.astype('f4'),np.ones((3,3)));on&=e<.03;on=cv2.erode(on.astype('u1'),np.ones((3,3)))>0
D=torch.tensor(d.reshape(H,W,3),dtype=torch.float32);T0=torch.tensor(T,dtype=torch.float32);on_=torch.tensor(on);It=torch.tensor(I)
def normals(t):
    p=D*t[...,None];a=p[1:-1,2:]-p[1:-1,:-2];b=p[2:,1:-1]-p[:-2,1:-1];n=torch.linalg.cross(b,a);n=n/n.norm(dim=-1,keepdim=True).clamp_min(1e-9);s=torch.sign((n*D[1:-1,1:-1]).sum(-1,keepdim=True));return -n*s
def sh(n):x,y,z=n.unbind(-1);return torch.stack([torch.ones_like(x),x,y,z,x*y,y*z,z*x,x*x-z*z,3*y*y-1],-1)
c=on_[1:-1,1:-1];tt=It[1:-1,1:-1];N0=normals(T0);ker=lambda a,s:torch.tensor(cv2.GaussianBlur(a.numpy(),(0,0),s))
# the light: nine numbers over the whole figure, robustly, and a slow factor for what throws shade from far
S=sh(N0)[c];y=tt[c];w=torch.ones_like(y)
for _ in range(12):C=torch.linalg.lstsq(S*w[:,None],y*w).solution;r=(S@C-y).abs();w=1/(r+.03)**.5
base=(sh(N0)@C).clamp_min(.02);cf=c.float();SL=float(__import__('os').environ.get('SLOW','7'))*up;q=(ker((torch.log(tt.clamp_min(.01))-torch.log(base))*cf,SL)/(ker(cf,SL)+1e-3)).clamp(-1.2,1.2);print('light',C.numpy().round(2),'left',float(r.mean()))
g=torch.zeros(H,W,requires_grad=True);o=torch.optim.Adam([g],lr=2e-4);mm=float(T[on].mean()/P[0,0]) if 0 else None;px=float(np.median(np.linalg.norm(((D*T0[...,None])[:,1:]-(D*T0[...,None])[:,:-1]).numpy()[on[:,1:]],axis=1)));print('one step mm',px*1000)
lt=torch.log(tt.clamp_min(.01))
for k in range(int(__import__('os').environ.get('STEPS','700'))):
    o.zero_grad();t=T0+g;s=(sh(normals(t))@C).clamp_min(.02);e=(torch.log(s)+q-lt)*cf;L=(g[1:-1,2:]+g[1:-1,:-2]+g[2:,1:-1]+g[:-2,1:-1]-4*g[1:-1,1:-1])/px;loss=(torch.sqrt(e*e+.01)).sum()+SM*(L*L*1).sum()+KEEP*((g/.01)**2).sum();loss.backward();o.step()
    if k%175==0:print(k,float(loss),float(e.abs().sum()/cf.sum()))
G=(g.detach()*on_.float()).numpy();print('moved mm',(np.percentile(np.abs(G[on]),[50,95,99.5])*1000).round(1))
fd=cv2.GaussianBlur(cv2.erode(on.astype('f4'),np.ones((int(3*up),)*2)),(0,0),1.2*up);G*=fd
q2=np.c_[v,np.ones(len(v))]@P.T;q2=q2[:,:2]/q2[:,2:];U=((q2[:,0]-x0)*up-.5).astype('f4'),((q2[:,1]-y0)*up-.5).astype('f4');dv=v-O;tv=np.linalg.norm(dv,axis=1);dv/=tv[:,None];from_=lambda a,r:ndi.map_coordinates(a,[U[1],U[0]],order=r,mode='nearest');t0=from_(T.astype('f4'),1);mv=from_(G.astype('f4'),1);see=np.clip(1-(np.abs(tv-t0)-.004)/.006,0,1)*(U[0]>0)*(U[0]<W-1)*(U[1]>0)*(U[1]<H-1)*np.clip((-(m.vertex_normals*dv).sum(1)-.12)/.2,0,1)
for s in __import__('os').environ.get('SKIP','').split(): # boxes in the plate that stay as they are: x0,y0,x1,y1
    b=list(map(float,s.split(',')));see=see*np.clip(np.maximum(np.maximum(b[0]-q2[:,0],q2[:,0]-b[2]),np.maximum(b[1]-q2[:,1],q2[:,1]-b[3]))/6,0,1)
np.savez(OUT,**{k:z[k] for k in z.files if k!='v'},v=v+dv*(mv*see)[:,None]);print('vertices moved',int((see>0).sum()))
n1=(sh(normals(T0+g.detach()))@C*torch.exp(q)).numpy();n0=(base*torch.exp(q)).numpy();cv2.imwrite('/tmp/relief.jpg',np.hstack([(np.clip(a*b,0,1)**(1/2.2)*255).astype('u1') for a,b in((I[1:-1,1:-1],1),(n0,c.numpy()),(n1,c.numpy()))]))
