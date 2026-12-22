"""His head as in the 1937 photograph: turned so that the ear is well inside the outline, tipped down to the right, and rounder."""
import numpy as np
from scipy import ndimage as nd
C=np.array([-.040,-.067,.137]);SC=1.05;PITCH=31.;YAW,ROLL,SY,DROP=-40.,19.,.93,np.array([-.0085,-.0170,-.0040])
EY=np.array([-.606,0,.795]);EX=np.array([.795,.02,.606]);EX=EX/np.linalg.norm(EX)
S=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1))
def rot(ax,a):
    ax=np.array(ax,float);ax/=np.linalg.norm(ax);a=np.radians(a);k=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+np.sin(a)*k+(1-np.cos(a))*k@k
def matrix(o):
    v=o-C;v[1]=0;v/=np.linalg.norm(v)                      # toward the camera
    return rot(v,-ROLL)@rot([0,1,0],YAW)@rot(EX,PITCH)@np.diag([SC,SC*SY,SC])
def far(F):                                                # distances kept to five cells, carried on outward and inward
    e=nd.distance_transform_edt(F>0)-nd.distance_transform_edt(F<=0);e=np.where(e>0,e-.5,e+.5);t=np.clip((np.abs(F)-3)/1.5,0,1);return F*(1-t)+e*t
SKULL=np.array([-0.04008, -0.06624, 0.135, 0.04919, 0.06, 0.05077])
def alone(P,h,ears,lift=.00795):
    """his shaped head by itself (kU.npz of kface.py), a plain round skull above the brow, the ears eased away"""
    z=np.load('kU.npz');U=far(np.clip(z['U'].astype('f4')*float(z['h'])/h,-5,5)*h/float(z['h']))*float(z['h'])/h;lo=z['lo']+[0,lift,0];kh=float(z['h'])
    G=np.stack(np.meshgrid(*[lo[j]+np.arange(U.shape[j])*kh for j in range(3)],indexing='ij'),-1);q=np.array([-.0418,-.0656+lift,.1254]);d=G-q;r=np.linalg.norm(d,axis=-1)+1e-9
    el=SKULL.copy();el[1]+=lift;E=(np.sqrt((((G-el[:3])/el[3:])**2).sum(-1))-1)*el[3:].mean()/h;hi=S((d[...,1]/r-.24)/.34);U=U*(1-hi)+E*hi
    for e in ears:
        w=S((.021-np.linalg.norm(G-e,axis=-1))/.008).astype('f4')
        for _ in range(14):U=U*(1-w)+nd.gaussian_filter(U,.0048/kh)*w
    f=-(d@EY);x=np.abs(d@EX);w=(S((x-.024)/.016)*S((f+.022)/.020)*S((.040-f)/.016)*S((d[...,1]+.034)/.018)*S((.046-d[...,1])/.034)).astype('f4')   # the painted cap line at his temples
    for _ in range(6):U=U*(1-w)+nd.gaussian_filter(U,.0028/kh)*w
    w=S((d@EY+.006)/.020).astype('f4')
    for _ in range(5):U=U*(1-w)+nd.gaussian_filter(U,.0045/kh)*w
    return nd.map_coordinates(U,np.moveaxis((P-lo)/kh,-1,0),order=1,mode='nearest')
def turn(K,g,lo,h,am,sm,ears):
    A=matrix(np.load(am)['o'].astype(float));B=np.linalg.inv(A);pad=.105;i0=((C-pad-lo)/h).astype(int);i1=((C+pad-lo)/h).astype(int);sl=tuple(slice(p,q) for p,q in zip(i0,i1))
    P=np.stack(np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij'),-1);K0=far(np.asarray(K[sl],'f4'));q=(P-C-DROP)@B.T+C
    d=P-C;arm=S((-(d@EX)/(np.linalg.norm(d[...,[0,2]],axis=-1)+1e-9)-.45)/.3)                # his raised arm is close on this side
    old=np.maximum(alone(P,h,[])-(.0120-.0065*arm+.0110*S((d@EX-.012)/.014)*S((-(d@EY)+.006)/.014))/h,(-.104-P[...,1])/h);body=np.maximum(K0,-old)
    lb_,n_=nd.label(body<0);big=np.argmax(np.bincount(lb_.ravel())[1:])+1;body=far(np.clip(np.where((lb_>0)&(lb_!=big),1.,body),-5,5))
    e_=.0060/h;er=body+e_;sd=nd.distance_transform_edt(er>0)-nd.distance_transform_edt(er<=0);op=np.where(sd>0,sd-.5,sd+.5)-e_   # shaved thinner, then grown again: thin leftovers of the old head are gone
    t=S((P[...,1]+.116)/.012);body=np.maximum(body,(op-.0022/h)*t-9*(1-t));body=far(np.clip(body,-5,5))
    head=np.maximum(alone(q,h,ears)*SY,(-.126-q[...,1])/h)
    d=q-C-[0,.006,0];x,y,v=d@EX,d@EY,d[...,1];cr=np.array([0,np.cos(.55),np.sin(.55)]);e1=np.array([1.,0,0]);e2=np.cross(cr,e1);D_=np.stack([x,v,y],-1)/(np.linalg.norm(d,axis=-1)[...,None]+1e-9)
    r=np.arccos(np.clip(D_@cr,-1,1));th=np.arctan2(D_@e2,D_@e1);loc=np.sin(11*th+5.5*r+.8*np.sin(3*th+2*r))+.45*np.sin(23*th+9*r+1.3*np.sin(5*th))      # short baby hair turning out from the crown
    line=v+.55*y-(-.012);hm=S((line)/.007)*S((r-.12)/.30);head=head-(hm*(.0004+.00028*loc))/h;F=sm(head,body,.016/h)
    r=np.abs(q[...,1]+.108);w=(S((.030-r)/.018)*S((.068-np.linalg.norm((P-C)[...,[0,2]],axis=-1))/.012)*S((((P-C-DROP)@(A@EY))+.030)/.020)).astype('f4')
    for _ in range(8):F=F*(1-w)+nd.gaussian_filter(F,.0050/h)*w
    K[sl]=np.clip(F,-5,5);return K,(lambda p:A@(np.array(p)-C)+C+DROP),A
