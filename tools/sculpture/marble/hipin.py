"""hipin.py in.npz out.npz: hips forward over the thighs. Every point slides along its own ray of the 1937 camera, so the photograph's view stays the same; belly and thigh become one plane."""
import sys;A=sys.argv[:]
import numpy as np
from scipy.interpolate import PchipInterpolator
from camx import C
Y=[-2,-.32,-.22,-.15,-.07,-.01,.05,.11,.18,.27,2];Z=[0,0,.001,.008,.028,.046,.036,.020,.007,0,0];G=PchipInterpolator(Y,Z)
z=dict(np.load(A[1]));v=z['v'].astype('f8');q=v-C;z['v']=(v+q*(G(v[:,1])/q[:,2])[:,None]).astype('f4');np.savez(A[2],**z)
