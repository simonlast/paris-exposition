"""Reduce the solved height fields to small meshes with the full-size normals."""
import sys,pathlib; sys.path[:0]=[str(pathlib.Path(__file__).parent),str(pathlib.Path(__file__).parent.parent/'sculpture')]
import numpy as np, struct
from scipy import ndimage as N
def panel(h,cell,cx,cy,keep,target,floor=.0015,tone=None):
    import fast_simplification as fs
    H,W=h.shape;iy,ix=np.mgrid[0:H,0:W]
    v=np.stack([(ix+.5)*cell-W*cell/2,H*cell/2-(iy+.5)*cell,h],-1).reshape(-1,3)
    i=np.arange(H*W).reshape(H,W);a,b,c,d=i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]
    f=np.concatenate([np.stack([a,b,c],-1).reshape(-1,3),np.stack([a,c,d],-1).reshape(-1,3)])
    k=(keep&(N.maximum_filter(h,3)>floor)).ravel();f=f[k[f].all(1)]
    u,inv=np.unique(f,return_inverse=True);v=v[u].copy();v[:,2]-=.004;f=inv.reshape(-1,3)
    v,f=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=target,agg=5)
    gy,gx=np.gradient(N.gaussian_filter(h,.7),cell);n=np.dstack([-gx,gy,np.ones_like(h)]);n/=np.linalg.norm(n,axis=2,keepdims=True)
    ao=np.ones_like(h)
    for r in (2,5,12,25): ao*=np.exp(-np.clip(N.gaussian_filter(h,r)-h,0,None)/(r*cell)*1.1)
    if tone is not None: ao=ao**.2*tone
    p=[H/2-.5-v[:,1]/cell,W/2-.5+v[:,0]/cell]
    s=lambda q:N.map_coordinates(q,p,order=1,mode='nearest')
    n=np.stack([s(n[...,j]) for j in range(3)],1);n/=np.linalg.norm(n,axis=1,keepdims=True)
    v=v+[cx,cy,0]
    return v,n,s(ao),f
def write(parts,path=pathlib.Path(__file__).parents[2]/'src/places/italy/reliefs.bin'):
    out=struct.pack('<I',len(parts))
    for v,n,ao,f in parts:
        mid=(v.min(0)+v.max(0))/2;mid[2]=0;q=np.abs(v-mid).max()/32000
        print(len(v),len(f),v.min(0).round(2),v.max(0).round(2),ao.min().round(2))
        out+=struct.pack('<2I4f',len(v),len(f),*mid,q)+np.round((v-mid)/q).astype('<i2').tobytes()
        out+=np.round(n*127).astype('i1').tobytes()+np.round(np.clip(ao,0,1)*255).astype('u1').tobytes()
        out+=b'\0'*(-len(out)%4)+f.astype('<u2').tobytes();out+=b'\0'*(-len(out)%4)
    open(path,'wb').write(out);print(len(out))
if __name__=='__main__':
    parts=[]
    for name,x,y in (('arte',-7.23,5.70),('labore',7.25,5.725)):
        d=np.load(f'{name}-rel.npz');h=d['h'];cell=float(d['metres'])/h.shape[0]
        parts.append(panel(h,cell,x,y,np.ones_like(h,bool),24000,tone=d['tone']))
    d=np.load('glory-rel.npz');g=N.maximum_filter(d['gilt'],3)>.5;b=d['box'];cell=float(d['cell'])
    m=((b[0]+b[2])/2,(b[1]+b[3])/2)
    parts.append(panel(d['h'],cell,*m,N.minimum_filter(d['gilt'],3)<.5,22000));parts.append(panel(d['h'],cell,*m,g,3500))
    d=np.load('lion-rel.npz');parts.append(panel(d['h']*.8,float(d['cell']),0,0,np.ones_like(d['h'],bool),5000))
    write(parts)
