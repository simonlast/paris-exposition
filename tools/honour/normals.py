"""normals.py in.png out.npy : which way each spot of the picture faces"""
import sys,torch;torch.set_num_threads(2);sys.path.insert(0,__file__.rsplit('/',2)[0]+'/sculpture')
import cv2,numpy as np
from relief import facing
a=cv2.imread(sys.argv[1]);n=facing(a);np.save(sys.argv[2],n);cv2.imwrite(sys.argv[2][:-4]+'.jpg',((n*.5+.5)*255).clip(0,255).astype('u1'))
