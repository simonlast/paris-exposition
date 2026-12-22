"""fist.py -- a child's plain closed fist: a round palm, four curled fingers stacked along the arm, a thumb across them"""
import numpy as np
def smin(a,b,k):q=np.clip(k-abs(a-b),0,None)/k;return np.minimum(a,b)-q*q*k*.25
def seg(P,a,b,r0,r1):
    e=b-a;t=np.clip(((P-a)@e)/(e@e),0,1);return np.linalg.norm(P-a-t[...,None]*e,axis=-1)-(r0+(r1-r0)*t)
def fist(P,c,A,D):
    A=A/np.linalg.norm(A);D=D-(D@A)*A;D/=np.linalg.norm(D);B=np.cross(A,D);F=seg(P,c-A*.006,c+A*.007,.0118,.0112)
    fingers=9.
    for j in range(4):
        o=c+A*(.0105-.0061*j);r=[.0039,.0041,.0040,.0035][j];w=[.0118,.0126,.0122,.0108][j]
        p=[o+B*w*np.cos(t)+D*(w*.98)*np.sin(t) for t in np.radians([5,45,90,128])]
        f=np.min([seg(P,p[i],p[i+1],r,r*.97) for i in range(3)],0);fingers=f if j==0 else smin(fingers,f,.0011)
    F=smin(F,fingers,.0022);q=[c-A*.008-B*.0075+D*.004,c-A*.001-B*.0105+D*.0085,c+A*.0065-B*.0045+D*.0155];th=np.minimum(seg(P,q[0],q[1],.0046,.0043),seg(P,q[1],q[2],.0043,.0036));return smin(F,th,.0018)
