"""stand(v): brings the weight over the feet. Every point slides along its own ray of the 1937 camera, so the photograph's view stays the same.
python stand.py in.npz out.npz ; the same step for mother and child, last of all"""
import sys,json,numpy as np,torch
FP,HX,HY=600.,480.,440.;P=torch.load('/home/user/w/f/pose.pt') if __import__('os').path.exists('/home/user/w/f/pose.pt') else torch.load(__file__.replace('stand.py','pose.pt'))
d=float(torch.exp(P['dist'])[0]);px,py=P['place'].tolist();C=-np.array([(px-HX)/FP*d,-(py-HY)/FP*d,-d])
Y=[-1.2,-1.0,-.9,.35,.55,.75,2];Z=[0,0,.006,.142,.158,.163,.163]
from scipy.interpolate import PchipInterpolator
G=PchipInterpolator(Y,Z)
def stand(v):q=v-C;return v+q*(G(v[:,1])/q[:,2])[:,None]
if __name__=='__main__':
    z=dict(np.load(sys.argv[1]));z['v']=stand(z['v'].astype('f8'));np.savez(sys.argv[2],**z)
    import trimesh;print(trimesh.Trimesh(z['v'],z['f'],process=False).center_mass.round(3))
