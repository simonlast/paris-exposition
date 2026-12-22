"""Small bare feet for the child: the photograph shows only their outline, so they are plain, with five toes each.

feet(K, g, lo, h, top, sites) cuts his legs above the ankle and grows a foot on each.
sites: (ankle x, z), (direction the toes point x, z), side (+1 right foot, -1 left).
"""
import numpy as np
from scipy import ndimage as nd
def smin(a,b,k):q=np.clip(k-abs(a-b),0,None)/k;return np.minimum(a,b)-q*q*k*.25
def cap(P,a,b,ra,rb,wide=1.):
    a,b=np.array(a,float),np.array(b,float);e=b-a;q=P-a;s=np.array([1,1,1/wide]);t=np.clip((q*s*s@e)/((e*s)@(e*s)),0,1)
    return np.linalg.norm((q-t[...,None]*e)*s,axis=-1)-(ra+(rb-ra)*t)
def foot(P):   # P: along the foot, up from the base, toward the big toe
    f=cap(P,[-.0105,.0128,0],[.004,.0135,0],.0132,.0125)
    f=smin(f,cap(P,[.002,.0165,0],[.0325,.0072,.0002],.0118,.0076,1.55),.014)
    f=smin(f,cap(P,[-.0015,.018,0],[-.001,.05,0],.0125,.0142),.012)
    f=smin(f,cap(P,[-.0125,.0072,0],[.030,.0062,0],.0100,.0080,1.18),.006)   # the sole sits on the base
    toes=None
    for r,z,a,w in((.0053,.0100,.0530,.0030),(.0041,.0030,.0520,.0006),(.0038,-.0029,.0497,-.0004),(.0036,-.0083,.0465,-.0012),(.0033,-.0131,.0425,-.0020)):
        t=smin(cap(P,[.030,.0072,z*.92],[a-r,r*.86,z+w*.3],r*.86,r*.9),np.linalg.norm(P-[a-r,r*.98,z+w*.3],axis=-1)-r,.0015)
        toes=t if toes is None else smin(toes,t,.0012)
    return smin(f,toes,.0045)
def measure(K,g,lo,h,top,at):   # his own leg above the ankle: how it leans, and how thick it is
    from scipy import ndimage as nd
    hs=np.arange(.054,.082,.004);C=[];R=[]
    for w in hs:
        lab,_=nd.label(K[:,int((top+w-lo[1])/h)]<0);x,z=np.meshgrid(g[0],g[2],indexing='ij');d=np.hypot(x-at[0],z-at[1])+(lab==0)*9;m=lab==lab.flat[d.argmin()]
        C.append((x[m].mean()-at[0],z[m].mean()-at[1]));R.append(np.sqrt(m.sum()*h*h/np.pi))
    C=np.array(C);print('leg',np.round(R,4),np.round(C,4).tolist())
    return np.polyfit(hs,C[:,0],1),np.polyfit(hs,C[:,1],1),[.016,.034,*hs],[.0125,R[0]*.94,*np.polyval(np.polyfit(hs,R,2),hs)]
def feet(K,g,lo,h,top,sites,other=None):
    legs=[measure(K,g,lo,h,top,q[0]) for q in sites]
    for n_,((ax,az),d,side) in enumerate(sites):
        d=np.array(d,float);d/=np.linalg.norm(d);mid=np.array([d[1],-d[0]])*side   # toward the other foot
        c=np.array([ax,top+.02,az]);i0=np.maximum(((c-.085-lo)/h).astype(int),0);i1=np.minimum(((c+.085-lo)/h).astype(int),K.shape);sl=tuple(slice(p,q) for p,q in zip(i0,i1))
        x,y,z=np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij');u,v=x-ax,z-az
        F=foot(np.stack([u*d[0]+v*d[1],y-top,u*mid[0]+v*mid[1]],-1));L=legs[n_];w=y-top;F=smin(F,np.maximum(np.hypot(u-L[0][0]*w-L[0][1],v-L[1][0]*w-L[1][1])-np.interp(w,L[2],L[3]),np.maximum(w-.115,.016-w)),.010)
        t=np.clip((.088-w)/.036,0,1);t=t*t*(3-2*t);near=1. if other is None else np.clip(.5+(np.hypot(u-other[0]*side,v-other[1]*side)-np.hypot(u,v))/.006,0,1)
        t=t*near;K[sl]=np.clip(np.where(t>=.999,F/h,np.where(t<=0,K[sl],K[sl]*(1-t)+np.clip(F/h,-5,5)*t)),-5,5)
    # no rings where the new ankle meets the old leg
    j0,j1=int((top+.016-lo[1])/h),int((top+.16-lo[1])/h);w=(g[1][j0:j1]-top)[None,:,None];s_=lambda q:(lambda e:e*e*(3-2*e))(np.clip(q,0,1));t=s_((w-.022)/.014)*s_((.105-w)/.035)
    for _ in range(4):K[:,j0:j1]=K[:,j0:j1]*(1-t)+nd.gaussian_filter(K[:,j0:j1],.0045/h)*t
    return K
def grown(P,pitch):
    """A grown woman's foot standing on its ball: toes flat, the rest turned up about the ball by `pitch`."""
    B=np.array([.072,.0115]);c,s=np.cos(pitch),np.sin(pitch);a,b=P[...,0]-B[0],P[...,1]-B[1]
    Q=np.stack([a*c-b*s+B[0],a*s+b*c+B[1],P[...,2]],-1)      # the raised part, laid flat again
    f=cap(Q,[-.0215,.0190,-.0005],[-.002,.029,0],.0165,.0165)
    f=smin(f,cap(Q,[.004,.036,.001],[.072,.0128,0],.0165,.0112,1.62),.020)
    f=smin(f,cap(Q,[-.002,.036,0],[-.002,.050,0],.0165,.0168),.018)
    f=smin(f,cap(P,[.066,.0112,0],[.082,.0088,.0005],.0108,.0078,2.25),.010)
    toes=None
    for r,z,a,w in((.0076,.0165,.1130,-.0010),(.0060,.0058,.1125,-.0004),(.0056,-.0028,.1075,-.0004),(.0053,-.0108,.1005,.0002),(.0050,-.0182,.0920,.0010)):
        t=smin(cap(P,[.074,.0110,z*.92],[a-r*1.9,r*1.12,z+w*.6],r*.92,r*.86),cap(P,[a-r*1.7,r*1.02,z+w*.6],[a-r,r*.93,z+w],r*.9,r),.002)
        toes=t if toes is None else smin(toes,t,.0014)
    return smin(f,toes,.006)
def raised(M,g,lo,h,top,at,d,side,pitch,lo_w=.074,hi_w=.112,peg=True):
    from scipy import ndimage as nd
    d=np.array(d,float);d/=np.linalg.norm(d);mid=np.array([d[1],-d[0]])*side;hs=np.arange(.092,.120,.004);C=[];R=[];X,Z=np.meshgrid(g[0],g[2],indexing='ij')
    for w in hs:
        lab,_=nd.label(M[:,int((top+w-lo[1])/h)]<0);q=np.hypot(X-at[0],Z-at[1])+(lab==0)*9;m=lab==lab.flat[q.argmin()];C.append((X[m].mean(),Z[m].mean()));R.append(np.sqrt(m.sum()*h*h/np.pi))
    C=np.array(C);px,pz,pr=np.polyfit(hs,C[:,0],1),np.polyfit(hs,C[:,1],1),np.polyfit(hs,R,1);jy=.0115+.036*np.cos(pitch)+.074*np.sin(pitch);jx,jz=np.polyval(px,jy),np.polyval(pz,jy);print('her ankle',np.round([jx,jy,jz],4),'thick',np.round(R,4))
    c=np.array([jx,top+.06,jz]);c[[0,2]]+=d*.03;i0=np.maximum(((c-[.115,.075,.115]-lo)/h).astype(int),0);i1=np.minimum(((c+[.115,.10,.115]-lo)/h).astype(int),M.shape);sl=tuple(slice(p,q) for p,q in zip(i0,i1))
    x,y,z=np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij');u,v,w=x-jx,z-jz,y-top;o=.072-.074*np.cos(pitch)+.036*np.sin(pitch)
    F=grown(np.stack([u*d[0]+v*d[1]+o,w,u*mid[0]+v*mid[1]],-1),pitch)
    F=smin(F,np.maximum(np.hypot(x-np.polyval(px,w),z-np.polyval(pz,w))-np.interp(w,[jy-.022,jy-.004,jy+.012,.096,.120],[.0130,.0172,.0190,np.polyval(pr,.096),np.polyval(pr,.120)]),np.maximum(jy-.022-w,w-.17)),.022)
    ub,wb=.072-.0955*np.cos(pitch)+.0095*np.sin(pitch)-o,.0115+.0955*np.sin(pitch)+.0095*np.cos(pitch);ach=np.stack([u*d[0]+v*d[1],w,u*mid[0]+v*mid[1]],-1);F=smin(F,cap(ach,[ub+.004,wb+.004,0],[-.0075,.104,0],.0120,.0125),.016)
    # the small support the bronze has under her heel
    if peg:
     hx=np.array([-.026-.072,.004-.0115]);hu=.072+hx[0]*np.cos(pitch)+hx[1]*np.sin(pitch)-o;hp=(jx+d[0]*hu,jz+d[1]*hu);hy=.0115-hx[0]*np.sin(pitch)+hx[1]*np.cos(pitch);F=np.minimum(F,np.maximum(np.hypot(x-hp[0],z-hp[1])-.0058,w-hy-.004))
    t=np.clip((hi_w-w)/(hi_w-lo_w),0,1);t=t*t*(3-2*t);q=np.stack([x,z],-1);p0=np.array([jx,jz])-d*.035;e=d*.16;s=np.clip(((q-p0)@e)/(e@e),0,1);t=t*np.clip((.046-np.linalg.norm(q-p0-s[...,None]*e,axis=-1))/.006,0,1)
    M[sl]=np.where(t>=.999,np.clip(F/h,-5,5),M[sl]*(1-t)+np.clip(F/h,-5,5)*t);return M
