"""cam.py out.jpg x0,y0,x1,y1 scale mesh [mesh..] -- meshes through the 1937 camera, crop in raw px, beside the photograph"""
import sys,json,math,numpy as np,trimesh,cv2,torch
FP,HX,HY=600.,480.,440.;S,OX,OY=json.load(open('/home/user/w/f/crop.json'));P=torch.load('/home/user/w/f/pose.pt')
d=float(torch.exp(P['dist'])[0]);px,py=P['place'].tolist();o=np.array([(px-HX)/FP*d,-(py-HY)/FP*d,-d]);C=-o
def rays(x0,y0,x1,y1,k):
    W,H=int((x1-x0)*k),int((y1-y0)*k);u,v=np.meshgrid(x0+(np.arange(W)+.5)/k,y0+(np.arange(H)+.5)/k);X,Y=OX+u*S,OY+v*S
    q=np.stack([(X-HX)/FP,-(Y-HY)/FP,-np.ones_like(X)],-1).reshape(-1,3);return q/np.linalg.norm(q,axis=1,keepdims=True),W,H
def cast(ms,box,k):
    q,W,H=rays(*box,k);v=np.vstack([m['v'] for m in ms]);n=np.cumsum([0]+[len(m['v']) for m in ms]);f=np.vstack([m['f']+a for m,a in zip(ms,n)])
    M=trimesh.Trimesh(v,f,process=False);I=trimesh.ray.ray_pyembree.RayMeshIntersector(M,scale_to_box=False)
    t=I.intersects_first(np.tile(C,(len(q),1)),q);h=t>=0;fn=M.face_normals;l=np.zeros((len(q),3));nn=np.zeros((len(q),3))
    a=v[f[t[h],0]];s=((a-C)*fn[t[h]]).sum(1)/(q[h]*fn[t[h]]).sum(1);l[h]=C+q[h]*s[:,None]
    b=trimesh.triangles.points_to_barycentric(v[f[t[h]]],l[h]);vn=M.vertex_normals;nn[h]=(vn[f[t[h]]]*b[...,None]).sum(1);nn/=np.linalg.norm(nn,axis=1,keepdims=True).clip(1e-9)
    return h.reshape(H,W),l.reshape(H,W,3),nn.reshape(H,W,3),I,q.reshape(H,W,3)
def bronze(h,l,n,I,q,lights):
    """dark patinated metal under lamps with cast shadow"""
    r=q-2*(q*n).sum(-1,keepdims=True)*n;im=np.zeros(h.shape)
    for L,kd,ks,p in lights:
        L=np.array(L,float);L/=np.linalg.norm(L);sh=np.ones(h.shape)
        ix=np.where(h.ravel())[0];sh.reshape(-1)[ix]=1-I.intersects_any(l.reshape(-1,3)[ix]+n.reshape(-1,3)[ix]*2e-3,np.tile(L,(len(ix),1)))
        im+=sh*(kd*np.clip(n@L,0,1)+ks*np.clip(r@L,0,1)**p)
    fr=(1-np.abs((q*n).sum(-1)))**4;return np.clip(im+.05+.16*np.clip(.5+.5*n[...,1],0,1)*.6+.25*fr*np.clip(r[...,0]*.5+.5,0,1),0,1)
LIGHTS=[((1,.28,.05),.8,.5,8),((.55,.75,.35),.12,.35,18)]
if __name__=='__main__':
    box=[float(t) for t in sys.argv[2].split(',')];k=float(sys.argv[3]);ms=[np.load(t) for t in sys.argv[4:] if t[0]!='-']
    h,l,n,I,q=cast(ms,box,k);a=bronze(h,l,n,I,q,LIGHTS)*h+.42*(~h);c=np.clip(.12+.8*np.clip(n@np.array([-.45,.6,.66]),0,1),0,1)*h+.12*(~h)
    ph=cv2.imread('/home/user/w/m/raw.png',0);M=np.float32([[k,0,-box[0]*k],[0,k,-box[1]*k]]);p=cv2.warpAffine(ph,M,(h.shape[1],h.shape[0]),flags=cv2.INTER_CUBIC)
    e=cv2.Canny((h*255).astype('u1'),50,100);p2=cv2.cvtColor(p,8)
    if '--line' in sys.argv:p2[e>0]=(0,0,255)
    g=lambda t:cv2.cvtColor((np.clip(t,0,1)**.7*255).astype('u1'),8);cv2.imwrite(sys.argv[1],np.hstack([p2,g(a),g(c)]))
