"""swap.py views base.npz donor.npz out-ss : coarse cells of base, with the pelvis (waist to mid thigh, no arms) and the child from donor"""
import sys;A=sys.argv[1:];sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
from guided import *
V=X.Views(A[0]);a,b=surface(A[1],V),surface(A[2],V);g=torch.cartesian_prod(*[torch.arange(64)]*3).numpy();p=((g+.5)/64-.5)*V.L@V.A.numpy()+V.c.numpy()
arms=['rel-rwr','rwr-rhand','lel-lwr','lwr-lhand','rsh-rel','lsh-lel'];w=d(p,W);k=d(p,K);ar=d(p,arms);wa=J['waist'][1];kn=J['lkn'][1];print('waist',wa,'knee',kn)
pel=(p[:,1]<wa+.01)&(p[:,1]>kn+.12)&(w<k)&(ar>w+.005);kid=(k<w) if len(A)>4 else np.zeros(len(p),bool);s=torch.tensor(pel|kid).reshape(64,64,64);o=torch.where(s,b,a);c=torch.argwhere(F.max_pool3d(o[None].float(),2)[0]>.5);print(a.sum().item(),b.sum().item(),o.sum().item(),len(c));np.savez(A[3],coords=c.numpy(),full=o.numpy())
