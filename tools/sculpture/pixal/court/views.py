"""views.py cams.npz out.npz name:weight ... : each photograph re-aimed at the figure and cut out"""
import sys,cv2,numpy as np
N=1024;cen=np.array(eval(__import__('os').environ.get('CEN','[0,.51,.09]')));L=float(__import__('os').environ.get('L','1.32'));DULL='DULL' in __import__('os').environ;Z=np.load(sys.argv[1]);u_=lambda a:a/np.linalg.norm(a)
def dull(g,on): # polished bronze to matt: grey, glints pressed down, the broad light and dark of the room evened out
    y=g.mean(2);s=on>.5;b=lambda a,r:cv2.GaussianBlur(a*on,(0,0),r)/(cv2.GaussianBlur(on,(0,0),r)+1e-4);l=np.log(y+.04);l=l-.55*b(l,N*.06);lo,hi=np.percentile(l[s],[2,98]);t=((l-lo)/(hi-lo)).clip(0,1.15);t=t/(1+.35*t)*1.2;return np.repeat((.12+.72*t)[...,None],3,2).clip(0,1)*on[...,None]
def view(k,turn=False):
    P=Z[k];im=cv2.imread(f'dn/{k}.jpg').astype('f4')/255;m=cv2.imread(f'o/{k}-m.png',0).astype('f4')/255;o=-np.linalg.inv(P[:,:3])@P[:,3];f=u_(cen-o);r=u_(np.cross(f,[0,1,0]));u=np.cross(r,f)
    Q=np.stack([r,-u,f]);F=N/L*np.linalg.norm(cen-o);k_=np.array([[F,0,N/2],[0,F,N/2],[0,0,1.]]);H=k_@Q@np.linalg.inv(P[:,:3]);w=lambda a,i:cv2.warpPerspective(a,H,(N,N),flags=i)
    on=cv2.GaussianBlur(w(m,cv2.INTER_LINEAR),(0,0),1.5).clip(0,1);on=np.clip((on-.35)/.3,0,1);g=w(im,cv2.INTER_CUBIC).clip(0,1)*on[...,None];g=dull(g,on) if DULL else g;return (g*255).round().astype('u1')[...,::-1],np.ones((N,N),bool),k_@Q@np.c_[np.eye(3),-o],np.stack([u_(r*[1,0,1]),[0,1,0],u_(-f*[1,0,1])])
if __name__=='__main__':
    n=[a.split(':') for a in sys.argv[3:]];V=[view(a[0]) for a in n];np.savez(sys.argv[2],im=np.stack([v[0] for v in V]),ok=np.stack([v[1] for v in V]),P=np.stack([v[2] for v in V]),A=V[0][3],centre=cen,side=L,w=np.array([float(a[1]) for a in n]))
    cv2.imwrite('/tmp/v.jpg',np.hstack([cv2.resize(v[0],(420,420),interpolation=3)[...,::-1] for v in V]))
