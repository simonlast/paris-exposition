"""Folds, ridges and planes drawn as strokes on the 1937 photograph (768 px frame) and pressed into the field where they fall."""
import numpy as np
from scipy import ndimage as nd
# points, width, height (minus is a groove), taper at each end
MOTHER=[
 # waist fold: clearest at her left flank, dying out toward the navel; the hip crest stands just below it
 ([(420,238),(414,244),(408,248),(399,253),(388,258),(374,261),(358,262)],.0080,-.0019,(0,0)),
 ([(420,250),(411,256),(400,262),(388,267),(374,270)],.0160,.0012,(0,0)),
 # the edge where the front of her hip turns to the side, with the shallow hollow inside it
 ([(410,264),(417,276),(424,290),(429,305),(431,320),(428,335)],.0140,.0020,(0,0)),
 ([(402,276),(409,288),(414,302),(416,318)],.0120,-.0012,(0,0)),
 # groin
 ([(373,333),(367,341),(361,352),(358,362)],.0065,-.0020,(0,1)),
 # arch of the ribs and the hollow under it
 ([(352,206),(366,213),(378,225),(387,239),(393,250)],.0130,.0012,(0,0)),
 ([(346,218),(357,227),(366,238),(373,250)],.0150,-.0013,(0,0)),
 # furrow down the middle
 ([(343,198),(345,215),(346,235),(346,254)],.0110,-.0010,(0,0)),
 # belly: one round, taut form below the fold
 ([(362,284),(366,294),(368,304)],.0340,.0024,(.6,.6)),
]
S=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1))
def press(F,strokes,g,lo,h,am,top,gain=1.):
    P=np.load(am)['p'];un=lambda y:np.where(y>top,top+(y-top)/1.025,y)
    for px,w,a,(e0,e1) in strokes:
        q=np.array(px,float);t=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];tt=np.linspace(0,t[-1],24);q=np.c_[np.interp(tt,t,q[:,0]),np.interp(tt,t,q[:,1])]
        L=P[q[:,1].astype(int),q[:,0].astype(int)].astype(float);L[:,1]=un(L[:,1]);ok=np.isfinite(L[:,0]);L=L[ok];s=tt[ok]/t[-1]
        if (np.linalg.norm(np.diff(L,axis=0),axis=1)>.03).any():print('stroke jumps',px[0]);continue
        L=nd.gaussian_filter1d(L,2.5,axis=0,mode='nearest');amp=a*gain*np.minimum(e0+(1-e0)*S(s/.3),e1+(1-e1)*S((1-s)/.45))
        r=w*2.6;i0=np.maximum(((L.min(0)-r-lo)/h).astype(int),0);i1=((L.max(0)+r-lo)/h).astype(int)+1;sl=tuple(slice(p,q) for p,q in zip(i0,i1))
        G=np.stack(np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij'),-1);d=np.full(G.shape[:3],9.);A=np.zeros(G.shape[:3])
        for i in range(len(L)-1):
            v=L[i+1]-L[i];u=np.clip((G-L[i])@v/(v@v+1e-12),0,1);e=np.linalg.norm(G-L[i]-u[...,None]*v,axis=-1);m=e<d;d[m]=e[m];A[m]=(amp[i]+(amp[i+1]-amp[i])*u)[m]
        F[sl]=np.clip(F[sl]-nd.gaussian_filter((A/h*np.exp(-(d/w)**2)*S((r-d)/(.5*r))).astype('f4'),.35*w/h),-5,5)
    return F
CHILD=[
 ([(398,496),(402,520),(404,545)],.0380,.0045,(.6,.6)),          # a thick, round back
 ([(396,488),(408,500),(417,515)],.0170,.0012,(0,0)),            # shoulder blade
 ([(388,480),(387,498),(388,518),(390,540)],.0130,-.0012,(0,0)), # furrow of the spine
 ([(412,520),(430,526),(446,529)],.0190,.0016,(0,.6)),           # roll of flesh at his side
 ([(408,560),(426,566),(444,572)],.0110,-.0016,(0,.6)),          # the fold below it
 ([(425,456),(440,449),(455,438),(468,426)],.0160,.0030,(0,0)),  # his arm, rounder than ours was
]
