"""seat.py spun.npz target.npz out.npz x,y,z half turn offx,offy -- put a part drawn over a soft.py view back where that view was taken. Offsets: where the 768 view sits on the cut-out's canvas. Depth: median gap to the target's visible skin."""
import sys,numpy as np,trimesh
d=np.load(sys.argv[1]);v=d['v'].astype(float);cx,cy,hf=d['frame'];S2=float(d['half']);c=np.array([float(q) for q in sys.argv[4].split(',')]);h=float(sys.argv[5]);t=np.radians(float(sys.argv[6]));ox,oy=(float(q) for q in sys.argv[7].split(','))
s=S2/384*h/hf;D=np.array([np.sin(t),0,np.cos(t)]);R=np.cross([0,1,0],D);U=np.array([0,1.,0])
x=(v[:,0]-cx)*s+(S2-ox-384)/384*h;y=(v[:,1]-cy)*s-(S2-oy-384)/384*h;z=v[:,2]*s
w=c+x[:,None]*R+y[:,None]*U+z[:,None]*D
T=np.load(sys.argv[2]);ray=lambda m,f:trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(m,f,process=False),scale_to_box=False)
g=np.linspace(-.9,.9,90)*h;gx,gy=np.meshgrid(g,g);o=c+gx.ravel()[:,None]*R+gy.ravel()[:,None]*U+D*1.5
def dep(m,f):
    I=ray(m,f);r=np.full(len(o),np.nan);l,i,_=I.intersects_location(o,np.tile(-D,(len(o),1)),multiple_hits=False);r[i]=(l-c)@D;return r
a,b=dep(T['v'].astype(float),T['f']),dep(w,d['f']);k=np.isfinite(a)&np.isfinite(b)&(abs(a)<h*1.5);q=(a-b)[k];print('scale',s,'depth gap',np.quantile(q,[.1,.25,.5,.75,.9]).round(4),k.sum())
w=w+D*np.median(q);np.savez(sys.argv[3],v=w.astype('f4'),f=d['f'],up=1)
