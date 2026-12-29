"""clay.py out.jpg scale shape... : clay of shapes in metres seen from the front (+z), its left, back, right ; orthographic"""
import sys,numpy as np,trimesh,cv2
def pic(v,f,az,s=420,W=.95,H=1.85,y0=-.05,L=(-.5,.6,.7)):
    m=trimesh.Trimesh(v,f,process=False);R=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False);a=np.radians(az);D=np.array([np.sin(a),0,np.cos(a)]);S=np.array([np.cos(a),0,-np.sin(a)]);w,h=int(W*s),int(H*s)
    X,Y=np.meshgrid((np.arange(w)+.5)/s-W/2,y0+H-(np.arange(h)+.5)/s);o=S*X[...,None]+[0,1,0]*Y[...,None]+D*3;o=o.reshape(-1,3);l,r,t=R.intersects_location(o,np.tile(-D,(len(o),1)),multiple_hits=False)
    b=trimesh.triangles.points_to_barycentric(m.triangles[t],l);n=(m.vertex_normals[m.faces[t]]*b[...,None]).sum(1);n/=np.linalg.norm(n,axis=1)[:,None]+1e-9;l_=np.array(L)/np.linalg.norm(L);G=S*l_[0]+np.array([0,1,0])*l_[1]+D*l_[2]
    q=R.intersects_any(l+n*4e-3+G*3e-3,np.tile(G,(len(l),1)));c=np.full(len(o),20.);c[r]=25+95*np.clip(n@D,0,1)*.7+45*np.clip(n[:,1],0,1)*.6+130*np.clip(n@G,0,1)*(1-.7*q);return c.clip(0,255).reshape(h,w).astype('u1')
if __name__=='__main__':
    s=float(sys.argv[2]);out=[]
    for p in sys.argv[3:]:
        p,*a=p.split(':');z=np.load(p);out+=[pic(z['v'].astype(float),z['f'],float(k),s) for k in (a or ['0','90','180','270'])]
    cv2.imwrite(sys.argv[1],np.hstack(out))
