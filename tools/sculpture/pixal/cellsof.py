"""cellsof.py views mesh out-ss : coarse cells straight from a skin"""
import sys,numpy as np;sys.path.insert(0,'.')
from guided import *
V=X.Views(sys.argv[1]);o=surface(sys.argv[2],V);c=torch.argwhere(F.max_pool3d(o[None].float(),2)[0]>.5);print(len(c));np.savez(sys.argv[3],coords=c.numpy(),full=o.numpy())
