"""a pixel of the plate box and a plane x=const give a point on her"""
import numpy as np
from view import *
def P(px,py,x):
    f=lambda q:pix((np.atleast_2d(q)*1.989+[0,1.12,0]))[0]-[px,py]
    q=np.array([x,(610-py)/540*.97-.47,.02])
    for _ in range(8):
        e=f(q);J=np.stack([(f(q+d)-e)/1e-3 for d in(np.array([0,1e-3,0]),np.array([0,0,1e-3]))],1);q[1:]-=np.linalg.solve(J,e)
    return q
