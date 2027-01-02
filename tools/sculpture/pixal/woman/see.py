"""see.py shape.npz out.jpg [cams.npz] : clay beside each photograph through its camera, and from eight sides"""
import sys,numpy as np,cv2,trimesh
z=np.load(sys.argv[1]);v=z['v'].astype(float);f=z['f'];C=np.load(sys.argv[3] if len(sys.argv)>3 else 'o/cams.npz');m=trimesh.Trimesh(v,f,process=False);rt=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False);N=m.face_normals
def clay(P,x0,y0,s,W,H,L):
    X,Y=np.meshgrid(x0+(np.arange(W)+.5)/s,y0+(np.arange(H)+.5)/s);iM=np.linalg.inv(P[:,:3]);O=-iM@P[:,3];d=np.c_[X.ravel(),Y.ravel(),np.ones(W*H)]@iM.T;d*=np.sign(d[len(d)//2]@(np.array([0,1.08,0])-O));d/=np.linalg.norm(d,axis=1)[:,None];h=rt.intersects_first(np.tile(O,(len(d),1)),d);n=N[h];return np.where(h>=0,55+175*np.clip(n@L,0,1),20).clip(0,255).reshape(H,W).astype('u1'),(h>=0).reshape(H,W)
if __name__=='__main__':
    R=[]
    for k,b in (('A45591S',(1675,715,1880,1225)),('A46336S',(1078,850,1235,1262)),('A46195S',(1332,832,1442,1120))):
        P=C[k];s=800/(b[3]-b[1]);W,H=int((b[2]-b[0])*s),800;O=-np.linalg.inv(P[:,:3])@P[:,3];L=np.array([1.,.75,-.55]);L/=np.linalg.norm(L);c,on=clay(P,b[0],b[1],s,W,H,L);p=cv2.resize(cv2.imread(f'dl/{k}.jpg')[b[1]:b[3],b[0]:b[2]],(W,H),interpolation=2);M=cv2.resize(cv2.imread(f'o/{k}-m.png',0)[b[1]:b[3],b[0]:b[2]],(W,H))>127;print(k,'overlap',round((M&on).sum()/(M|on).sum(),3));c=cv2.cvtColor(c,8);cs,_=cv2.findContours(M.astype('u1'),0,1);cv2.drawContours(c,cs,-1,(0,0,255),1);R+=[p,c]
    E=[]
    for a in range(0,360,45):
        a=np.radians(a);D=np.array([np.sin(a),0.12,-np.cos(a)]);O=np.array([0,1.08,0])+D*12;F=-D/np.linalg.norm(D);r=np.cross(F,[0,1,0]);r/=np.linalg.norm(r);dn=np.cross(F,r);K_=np.array([[2900,0,145],[0,2900,300],[0,0,1.]]);Q=np.stack([r,dn,F]);P=K_@np.c_[Q,-Q@O];l=D+.7*r*-1+[0,.7,0];l/=np.linalg.norm(l);E.append(clay(P,0,0,1,290,600,l)[0])
    a=np.hstack(R);e=cv2.cvtColor(np.hstack(E),8);w=max(a.shape[1],e.shape[1]);g=lambda i:cv2.copyMakeBorder(i,0,0,0,w-i.shape[1],0);cv2.imwrite(sys.argv[2],np.vstack([g(a),g(e)]))
