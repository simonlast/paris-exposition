"""hq.py out.jpg cx cy cz halfheight az,az mesh.. : close clay views of one part"""
import sys,numpy as np,cv2;from q import draw
c=np.array([float(x) for x in sys.argv[2:5]]);h=float(sys.argv[5]);A=[float(a) for a in sys.argv[6].split(',')];R=[]
for p in sys.argv[7:]:
    z=np.load(p);v,f=z['v'].astype(float),z['f'];m=(np.abs(v-c)<h*2.2).all(1);f=f[m[f].all(1)]
    R.append(np.hstack([draw(v,f,a,440,440,c,h) for a in A]))
cv2.imwrite(sys.argv[1],np.vstack(R),[1,92])
