"""fig.py : her own frame (left +x, up y, front +z) and both cameras"""
import numpy as np
CAM=np.load('o/cams.npz');BOX={'A47966S':((435,565),6.),'A47983':((495,615),4.)}
def pr(k,X):q=np.c_[X,np.ones(len(X))]@CAM[k].T;return q[:,:2]/q[:,2:]
def px(k,X):return (pr(k,X)-BOX[k][0])*BOX[k][1]   # pixels of the enlarged crops
