"""fitmask.py out.jpg mesh.. : overlap with the four outlines (hidden parts left out) and the shape beside each photograph"""
import sys,numpy as np,cv2,trimesh
E='/mnt/project-files/sculpture/guenot-evidence/';Z=np.load(E+'cameras.npz',allow_pickle=True);NM=['m1937','side','front','back'];BOX={};_m37=cv2.imread('/home/user/w/new/pixal/mask37.png',0);Z=dict(Z);Z['mask_m1937']=_m37
def crop(n):
    m=Z['mask_'+n];y,x=np.where(m==255);p=.06*np.ptp(y);H,W=m.shape;return max(0,int(x.min()-p)),max(0,int(y.min()-p)),min(W,int(x.max()+p)),min(H,int(y.max()+p))
def rays(P,b,k):
    M=P[:,:3];o=-np.linalg.inv(M)@P[:,3];x0,y0,x1,y1=b;W,H=int((x1-x0)*k),int((y1-y0)*k);u,v=np.meshgrid(x0+(np.arange(W)+.5)/k-.5,y0+(np.arange(H)+.5)/k-.5)
    q=np.stack([u,v,np.ones_like(u)],-1).reshape(-1,3)@np.linalg.inv(M).T;q*=1 if (q[0]@(np.array([-.13,-.2,.29])-o))>0 else -1;return o,q/np.linalg.norm(q,axis=1,keepdims=True),W,H
def clay(v,f,P,b,k,up=np.array([0,1.,0])):
    M=trimesh.Trimesh(v,f,process=False);I=trimesh.ray.ray_pyembree.RayMeshIntersector(M,scale_to_box=False);o,q,W,H=rays(P,b,k)
    l,i,t=I.intersects_location(np.tile(o,(len(q),1)),q,multiple_hits=False);bc=trimesh.triangles.points_to_barycentric(v[f[t]],l);n=(M.vertex_normals[f[t]]*bc[...,None]).sum(1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    w=-q[len(q)//2];r=np.cross(up,w);r/=np.linalg.norm(r);L=-.55*r+.7*up+.45*w;L/=np.linalg.norm(L);sh=~I.intersects_any(l+n*.003,np.tile(L,(len(l),1)));g=np.full(W*H,30.);g[i]=np.clip(.12+.4*(n@w)+.5*np.clip(n@L,0,1)*(.3+.7*sh),0,1)*240;hit=np.zeros(W*H,bool);hit[i]=1;return g.reshape(H,W).astype('u1'),hit.reshape(H,W)
def photo(n):
    p=str(Z['image_'+n]);a=cv2.imread(E+p,0)
    if n!='m1937':m=Z['mask_'+n]==255;lo,hi=np.percentile(a[m],[1,99]);a=((a.astype(float)-lo)/(hi-lo)).clip(0,1)**.7*255
    else:a=(a/255.)**.75*255
    return a.astype('u1')
def overlap(v,f,n,k=None):
    b=crop(n);k=k or 500/(b[3]-b[1]);g,h=clay(v,f,Z['P_'+n],b,k);m=cv2.resize(Z['mask_'+n][b[1]:b[3],b[0]:b[2]],h.shape[::-1],interpolation=cv2.INTER_NEAREST);a=m==255;kn=m!=128;return (a&h).sum()/((a|h)&kn).sum(),g,h,m
if __name__=='__main__':
    rows=[]
    for p in sys.argv[2:]:
        z=np.load(p);v,f=z['v'].astype(float),z['f'];f=f[:,::-1].copy() if trimesh.Trimesh(v,f,process=False).volume<0 else f;r=[]
        for n in NM:
            H=760 if n!='back' else 760;b=crop(n);o,g,h,m=overlap(v,f,n,H/(b[3]-b[1]));print(p.split('/')[-1],n,round(o*100,1))
            ph=cv2.resize(photo(n)[b[1]:b[3],b[0]:b[2]],g.shape[::-1],interpolation=cv2.INTER_CUBIC);c=cv2.cvtColor(g,8);e=cv2.Canny(((m==255)*255).astype('u1'),50,100)>0;e&=cv2.dilate((m==128).astype('u1'),np.ones((5,5)))==0;c[e]=(0,0,255);r+=[cv2.cvtColor(ph,8),c]
        rows.append(np.hstack([t[:750] for t in r]))
    cv2.imwrite(sys.argv[1],np.vstack(rows))
