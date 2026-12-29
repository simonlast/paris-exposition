"""cloth.py body.npz out.npz [sig steps faces] [x,y,z,r ...] : her dress without lumps (folds.py). Head, hands, foot and bare skin stay as they are, and so does the inside of each ball x,y,z,r"""
import sys,os,numpy as np;sys.path.insert(0,os.environ.get('PIXAL',os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')));from folds import calm,clean,sm
z=np.load(sys.argv[1]);V,F=clean(z['v'],z['f']);a=sys.argv[3:6];w=sm((1.19-V[:,1])/.08)
for x,y,q,r in [(-.045,1.02,-.31,.11),(.2,.03,-.08,.13)]+[tuple(map(float,s.split(','))) for s in sys.argv[6:]]:w*=sm((np.linalg.norm(V-np.array([x,y,q]),axis=1)-r)/.04)
u=calm(V,F,w,*[f(s) for f,s in zip((float,int,int),a)],across=float(os.environ.get('ACROSS',.12)));np.savez(sys.argv[2],v=u,f=F)
