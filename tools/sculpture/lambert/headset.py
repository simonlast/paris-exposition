"""Where her head sits, measured against the 1937 photograph: lower on the neck, and a little broader across the cheeks."""
import numpy as np
C=np.array([-.075,.455,.055]);A=np.radians(-20);T=np.array([np.cos(A),0,-np.sin(A)]);W=1.09;D=np.array([-.0030,-.0260,.0050])
def mv(p):p=np.asarray(p,float);return p+((p-C)@T)[...,None]*(W-1)*T+D
def unmv(x,y,z):
    x,y,z=x-D[0],y-D[1],z-D[2];s=((x-C[0])*T[0]+(z-C[2])*T[2])*(1-1/W);return x-s*T[0],y+0*s,z-s*T[2]
def low(p):
    """her shoulders, set lower as the photograph shows them"""
    q=np.array(p,float);t=np.clip((q[...,1]-.295)/.05,0,1);q[...,1]-=.0125*t*t*(3-2*t);return q
