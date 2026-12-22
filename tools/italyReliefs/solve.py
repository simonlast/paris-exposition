import sys,pathlib; sys.path[:0]=[str(pathlib.Path(__file__).parent),str(pathlib.Path(__file__).parent.parent/'sculpture')]
from relief2 import job
def b(x,y,r=.88): return (x-r,y-r,x+r,y+r)
import numpy as np
yy,xx=np.mgrid[0:448,0:448];ro=np.hypot(xx-223.5,yy-223.5)/448*1.76
K=dict(keys=[(-.80,.27,.54),(-.32,.81,.5)],flat=(ro>.855).astype(np.float32))
broad=float(sys.argv[2]) if len(sys.argv)>2 else 1.2
if 'a' in sys.argv[1]: job('arte',[('A47919S',b(-7.23,5.70),0),('A45523S',b(-7.23,5.71),0)],448,448,1.76,[1,.8],broad,**K)
if 'l' in sys.argv[1]: job('labore',[('A47919S',b(7.25,5.71),0),('A45523S',b(7.24,5.74),0)],448,448,1.76,[1,.8],broad,**K)
