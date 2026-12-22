import numpy as np,trimesh,sys
d=np.load('T9.npz');m=trimesh.Trimesh(d['v'],d['f'],process=False);un=lambda y:-.429+(y+.429)/1.025 if y>-.429 else y
c=np.array([float(q) for q in sys.argv[1].split(',')]);half=float(sys.argv[2])
for w in sys.argv[3:]:
    az,px,py=map(float,w.split(','));a=np.radians(az);X=np.array([np.cos(a),0,-np.sin(a)]);Z=np.array([np.sin(a),0,np.cos(a)]);o=c+(px/166.5-1)*half*X+np.array([0,(1-py/166.5)*half,0]);l,_,_=m.ray.intersects_location([o+Z*2],[-Z],multiple_hits=False)
    print(w,np.round([l[0][0],un(l[0][1]),l[0][2]],4) if len(l) else None)
