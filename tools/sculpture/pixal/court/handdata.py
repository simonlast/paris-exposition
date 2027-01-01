"""handdata.py : her right hand up on the bundle, laid over the block the shape model left there. Place from both photographs, fingers inferred"""
import sys,numpy as np;sys.path.insert(0,__import__('os').environ.get('BODY','../../body'))
from hand import hand,place
v,f=hand('R',{1:(.15,.25,.2),2:(.30,.45,.25),3:(.34,.5,.3),4:(.38,.52,.3),5:(.42,.5,.3)},spread=.05)
back=np.array([-.62,.18,.76]);v=place(v*[1.02,1,1.05],np.array([-.200,1.735,.034]),[-.02,1,.15],back,.108);np.savez('o/hand.npz',v=v,f=f);print(v.min(0),v.max(0))
