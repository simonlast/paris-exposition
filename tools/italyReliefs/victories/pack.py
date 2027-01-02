"""Put the carved Victories into src/places/italy/reliefs.bin in place of the first ones.

  python pack.py vL-h.npz vR-h.npz
"""
import sys,pathlib,struct,importlib.util
import numpy as np
from scipy import ndimage as N
at=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('reliefs',at/'pack.py');reliefs=importlib.util.module_from_spec(spec);spec.loader.exec_module(reliefs)
CELL=1/800
def old():
    """the panels as they stand in the file"""
    b=open(at.parents[1]/'src/places/italy/reliefs.bin','rb').read();k=4;out=[]
    for _ in range(struct.unpack('<I',b[:4])[0]):
        n,f,x,y,_z,q=struct.unpack('<2I4f',b[k:k+24]);k+=24
        v=np.frombuffer(b[k:k+n*6],'<i2').reshape(-1,3)*q+[x,y,0];k+=n*6
        no=np.frombuffer(b[k:k+n*3],'i1').reshape(-1,3)/127;k+=n*3
        ao=np.frombuffer(b[k:k+n],'u1')/255;k+=n;k+=-k%4
        i=np.frombuffer(b[k:k+f*6],'<u2').reshape(-1,3);k+=f*6;k+=-k%4;out.append((v,no,ao,i))
    return out
def join(a):
    # from the ground the small cuts would run together into black lines
    a=[(v,n,ao**.35,i) for v,n,ao,i in a]
    n=np.cumsum([0]+[len(p[0]) for p in a]);return tuple(np.concatenate([p[k] for p in a]) for k in range(3))+(np.concatenate([p[3]+o for p,o in zip(a,n)]),)
if __name__=='__main__':
    new=[[],[]]
    # left edge of each picture on the wall, in metres; both tops lie at 16.175
    for path,x0 in zip(sys.argv[1:3],(-1.675,.025)):
        d=np.load(path);h=d['h'];H,W=h.shape;c=(x0+W*CELL/2,16.175-H*CELL/2);g=N.maximum_filter(d['g'],3)
        # rims stand well clear of the wall, so that they throw the shadow the photographs show
        new[0].append(reliefs.panel(h*1.12,CELL,*c,~N.minimum_filter(d['g'],3),23000,floor=.003))
        new[1].append(reliefs.panel(h*1.12,CELL,*c,g,2600,floor=.003))
    parts=old();parts[2:4]=[join(a) for a in new];reliefs.write(parts)
