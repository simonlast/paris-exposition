"""stand.py in.npz out.npz tilt camera : the computed shape leans along the line of sight; every point slides on its ray until the back stands upright"""
import sys,numpy as np
z=np.load(sys.argv[1]);v=z['v'].astype(float);P=np.load('o/cams.npz')[sys.argv[4]];o=-np.linalg.inv(P[:,:3])@P[:,3];d=-o*[1,0,1];D=np.linalg.norm(d);d/=D
t=float(sys.argv[3]);s=(v-o)@d;v=o+(v-o)*((s+t*(v[:,1]-.05))/s)[:,None];f=z['f'];a=v[f];vol=(a[:,0]*np.cross(a[:,1],a[:,2])).sum()/6;f=f if vol>0 else f[:,::-1];print('volume l',abs(vol)*1000);np.savez(sys.argv[2],v=v,f=f)
