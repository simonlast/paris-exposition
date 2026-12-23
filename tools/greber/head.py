"""Reads a carved head of tools/storefront/heads: skin first, then hair."""
from pathlib import Path
import gzip,numpy as np
def load(name):
    b=gzip.open(Path(__file__).parents[1]/f'storefront/heads/{name}.bin').read();n=np.frombuffer(b[:16],'<u4');o=16;r=[]
    for k in(0,2):
        P,F=int(n[k]),int(n[k+1]);w=6
        v=np.frombuffer(b[o:o+P*6],'<i2').reshape(-1,3)/1e5;o+=P*6
        nn=np.frombuffer(b[o:o+P*6],'<i2').reshape(-1,3);o+=P*6
        f=np.frombuffer(b[o:o+F*6],'<u2').reshape(-1,3).astype(int);o+=F*6
        r.append((v,f))
    return r
