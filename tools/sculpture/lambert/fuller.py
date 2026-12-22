"""After the fifth critic: hollows filled where the bronze runs full, and the child's calves and heels made sturdy.

fill() only adds: the form is blurred and kept where it stands proud of the old one, so creases close and round forms stay.
"""
import sys,numpy as np,trimesh
from scipy import ndimage as nd
from skimage.measure import marching_cubes
from hand import smin as sm_,seg
Q=np.load('fields.npz');lo,h,top=Q['lo'],float(Q['h']),float(Q['top']);K,M=np.load('fK2.npy'),np.load('fM3.npy');g=[lo[i]+np.arange(K.shape[i])*h for i in range(3)]
S=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1));PX=np.load('am6.npz')['p']
def at(x,y):p=PX[y,x].astype(float);return p-[0,max(p[1]-top,0)*(1-1/1.025),0]
def zone(ln,r0,r1,pad=.02):
    ln=np.array(ln,float);assert np.isfinite(ln).all(),ln;i0=np.maximum(((ln.min(0)-r1-pad-lo)/h).astype(int),0);i1=((ln.max(0)+r1+pad-lo)/h).astype(int)+1;sl=tuple(slice(p,q) for p,q in zip(i0,i1))
    G=np.stack(np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij'),-1);d=np.full(G.shape[:3],9.)
    for p,q in zip(ln[:-1],ln[1:]) if len(ln)>1 else [(ln[0],ln[0]+[0,1e-5,0])]:t=np.clip((G-p)@(q-p)/((q-p)@(q-p)),0,1);d=np.minimum(d,np.linalg.norm(G-p-t[...,None]*(q-p),axis=-1))
    return sl,S((r1-d)/(r1-r0)).astype('f4'),G
def true(q,band=20):   # real distances, in cells, so that wide blurs see the form and not the clamp
    a=nd.distance_transform_edt(q>0)-nd.distance_transform_edt(q<=0)+np.where(q>0,-.5,.5);return np.where(abs(q)<4,q,np.clip(a,-band,band)).astype('f4')
def fill(F,ln,r0,r1,s,gain=1.,n=2,ease=0.,mask=None):
    sl,w,G=zone(ln,r0,r1);w=w if mask is None else (w*mask(G)).astype('f4');q=true(F[sl]);o=q
    for _ in range(n):b=nd.gaussian_filter(q,s/h);q=np.minimum(q,q+(b-q)*w*gain)
    if ease:q=q*(1-w)+nd.gaussian_filter(q,ease/h)*w
    F[sl]=np.clip(q,-5,5)
def calm(F,ln,r0,r1,s,n,mask=None):   # both ways: takes down what stands out as well
    sl,w,G=zone(ln,r0,r1);w=w if mask is None else (w*mask(G)).astype('f4');q=true(F[sl])
    for _ in range(n):q=q*(1-w)+nd.gaussian_filter(q,s/h)*w
    F[sl]=np.clip(q,-5,5)
# her chest: the breasts grow out of it, no pinch at the armpit, no dents under them
fill(M,[at(398,160),at(394,185),at(384,202)],.010,.028,.0075,1.,3,.0030)
fill(M,[at(372,206),at(352,200)],.008,.026,.0075,1.,3,.0030)
fill(M,[at(306,196),at(318,204),at(338,206)],.008,.028,.0080,1.,3,.0032)
fill(M,[at(330,170),at(345,185),at(350,200)],.006,.024,.0080,.8,2,.0030)
# the waist: a soft fold at her left flank only, gone before the navel
fill(M,[at(340,260),at(358,261),at(374,260),at(388,257)],.010,.030,.0090,.9,3,.0040)
WL=[at(q,262) for q in(340,346,358,372,386)];calm(M,WL,.004,.085,.0075,4,lambda G:S((G[...,2]+.045)/.03))
fill(M,[at(405,250),at(414,246)],.006,.020,.0050,.5,2,.0020)
# what the photograph does show there: a short fold at her left flank, and the edge where the front of her hip turns to the side
from planes import press
M=press(M,[([(420,240),(412,246),(402,251),(390,256)],.0085,-.0016,(.3,0)),([(410,262),(418,276),(425,290),(430,305),(431,320),(428,335)],.0150,.0018,(0,0)),([(402,276),(410,288),(415,302),(416,318)],.0130,-.0011,(0,0))],g,lo,h,'am6.npz',top)
# from collarbone to breast in one long slope
fill(M,[at(384,165),at(380,150),at(376,136)],.012,.032,.0120,.9,3,.0040)
fill(M,[at(306,172),at(312,158),at(322,144)],.010,.026,.0090,.35,2,.0030)
# her left wrist, without a cuff
fill(M,[[.1190,.080,.0890],[.1225,.055,.0915],[.1255,.030,.0925]],.024,.034,.0060,1.,3,.0030)
# his raised forearm stands clear beside his head, broad as in the photograph
FA=np.array([[-.0855,-.095,.0770],[-.0790,-.034,.0610],[-.0690,.000,.0545]]);sl,_,G=zone(FA,.02,.022);d=np.minimum(seg(G,FA[0],FA[1],.0140,.0125),seg(G,FA[1],FA[2],.0125,.0105));K[sl]=np.clip(sm_(K[sl],d/h,.008/h),-5,5);fill(K,FA,.018,.026,.0050,.8,2,.0025)
# his back and seat in one full curve, no bumps set beside each other; the flat place across his shoulders goes
bk=[at(395,470),at(398,500),at(402,530),at(410,552)]
fill(K,bk,.030,.060,.0110,.95,4,.0050,lambda G:S((G[...,1]+.285)/.03)*S((-.116-G[...,1])/.03))
fill(K,[at(425,560),at(440,535),at(440,510)],.018,.040,.0100,.85,3,.0040,lambda G:S((G[...,1]+.285)/.03))
calm(K,[at(400,480),at(412,515),at(418,555)],.030,.085,.0060,3,lambda G:S((G[...,1]+.300)/.06)*S((-.120-G[...,1])/.04))
# his chin and chest meet in one soft hollow, not a torn seam
fill(K,[[.026,-.098,.108],[.017,-.100,.097],[.000,-.100,.088]],.014,.026,.0040,1.,3,.0022)
# calves and ankles
hisL,hisR=np.array([.006,.064]),np.array([.027,.124])
for n_,c in enumerate((hisL,hisR)):
    C=[]
    lab_h=np.arange(top+.03,top+.125,.012)
    for y in lab_h:
        lab,_=nd.label(K[:,int((y-lo[1])/h)]<0);X,Z=np.meshgrid(g[0],g[2],indexing='ij');p=np.array(C[-1][:2]) if C else c;q=np.hypot(X-p[0],Z-p[1])+(lab==0)*9;m=lab==lab.flat[q.argmin()];m&=np.hypot(X-p[0],Z-p[1])<.026;C.append((X[m].mean(),Z[m].mean(),np.sqrt(m.sum()*h*h/np.pi)))
    C=np.array(C);print('his leg',C.round(4).tolist())
    P=np.c_[C[:,0],lab_h,C[:,1]];R=np.interp(lab_h-top,[.03,.05,.075,.10,.125],[.0172,.0185,.0232,.0238,.0225]);R=np.maximum(R,C[:,2]*.98);R[-1]=C[-1,2]*.9
    sl,_,G=zone(P,.03,.035);d=np.full(G.shape[:3],9.)
    for i in range(len(P)-1):d=np.minimum(d,seg(G,P[i],P[i+1],R[i],R[i+1]))
    K[sl]=np.clip(sm_(K[sl],d/h,.010/h),-5,5)
    fill(K,[[c[0],top+.020,c[1]],[c[0],top+.040,c[1]]],.018,.030,.0060,1.,3,.0022,lambda G:S((G[...,1]-top-.003)/.008))
    for _ in range(3):fill(K,P,.026,.034,.0075,.8,1,.0050,lambda G:S((G[...,1]-top-.022)/.014))
for p in([-.004,-.292,.085],[.040,-.292,.135]):calm(K,[np.array(p)-[0,.012,0],np.array(p)+[0,.022,0]],.012,.044,.0055,4)
for c in(hisL,hisR):calm(K,[[c[0],top+.020,c[1]],[c[0],top+.045,c[1]]],.014,.034,.0040,3,lambda G:S((G[...,1]-top-.006)/.010))
# the pinch where her left arm meets the chest
q=at(404,146);print('pinch',q.round(3));calm(M,[at(398,140),q,at(408,154)],.006,.034,.0065,4);fill(M,[q],.012,.030,.0090,.9,3,.0030)
# his left arm: no seam at the elbow where the new forearm starts, and one even roundness down to the wrist
from hold import SHO,ELB,MID
calm(K,[SHO-[.010,.004,0],ELB,MID],.030,.044,.0030,5);fill(K,[SHO,ELB,MID],.030,.044,.0060,1.,4)
# and now, on the calm body, the folds of a stout child as the 1937 photograph draws them: waist, hip, seat, back of the knee
K=press(K,[([(420,512),(436,516),(452,515)],.0180,.0012,(0,.5)),([(416,527),(432,532),(446,531),(456,528)],.0110,-.0013,(0,.5)),([(422,546),(438,553),(450,556)],.0210,.0018,(0,.6)),
 ([(403,572),(414,581),(426,585),(438,584)],.0105,-.0014,(0,0)),([(404,543),(405,560),(405,576)],.0080,-.0018,(0,.3)),([(388,490),(390,515),(396,538)],.0110,-.0012,(0,0)),([(420,606),(434,610),(446,608)],.0130,-.0012,(0,.4))],g,lo,h,'am6.npz',top)
# her hair, parted in the middle and combed down to both sides, thin at the part, so that no straight edge crosses the brow
un=lambda P:[np.array([x,top+(y-top)/1.025,z]) for x,y,z in P]
CR=un([[-.1190,.4532,.1063],[-.0904,.4590,.1163],[-.0582,.4544,.1191],[-.0350,.4500,.0950]]);calm(M,CR,.026,.050,.0026,4,lambda G:S((G[...,1]-.4180)/.010))
HC=np.array([-.084,top+(.45-top)/1.025,.050]);sl,_,G=zone([HC],.10,.11);q=true(M[sl]);U=np.arctan2(G[...,0]+.0895,G[...,2]-.050);YF=top+(G[...,1]-top)*1.025;AU=abs(U)
line=.4400-.0045*np.clip(AU/.35,0,1)-.0190*S((AU-.10)/1.05);band=S((1.45-AU)/.25)*S((YF-.412)/.004)
q=q+band*S((line-YF)/.0028)*S((YF-.4240)/.0030)*(.0060-.0025*S((AU-.5)/.6))/h
bw=band*S((line-.0005-YF)/.002)*S((YF-.4165)/.004)*S((1.15-AU)/.2)
for _ in range(5):q=q*(1-bw)+nd.gaussian_filter(q,2.6)*bw                     # the brow under it
st=YF+.030*(1-np.cos(np.clip(AU,0,1.5)))+.0014*np.sin(7*U+1)+.0011*np.sin(YF*330)                        # strands fall away from the part
ha=band*S((YF-line)/.002)*S((.492-YF)/.02)
q=q+ha*(.46*np.abs(np.sin(np.pi*st/.0088))**.6*-1+.31)*S((AU-.03)/.08)            # broad combed locks, cut by narrow lines
q=q+ha*.8*np.exp(-(AU/.028)**2)-ha*.55*np.exp(-((YF-line-.0025)/.0022)**2)       # the part, and a rounded lip along the edge
M[sl]=np.clip(nd.gaussian_filter(q,.7)*S(ha*9+band*3)+q*(1-S(ha*9+band*3)),-5,5).astype('f4')
np.save('fK3.npy',K);np.save('fM4.npy',M)
def fillet(F):
    for c_,r0,r1 in(((.112,-.055,.095),.034,.050),((-.085,.0,.075),.040,.055)):
        sl,w,_=zone([c_],r0,r1);k_=.0016/h;q_=np.clip(k_-abs(M[sl]-K[sl]),0,None)/k_;F[sl]=F[sl]-q_*q_*k_*.25*w;F[sl]=F[sl]*(1-w)+nd.gaussian_filter(F[sl],.0006/h)*w
    return F
B=np.load('base.npy');B=np.pad(B,[(0,K.shape[i]-B.shape[i]) for i in range(3)],mode='edge')
F=nd.gaussian_filter(sm_(fillet(np.minimum(M,K)),B,.0030/h),.6);p,q,_,_=marching_cubes(F,0);mm=trimesh.Trimesh(p*h+lo,q[:,::-1],process=False);sp_=mm.split(only_watertight=False);mm=max(sp_,key=lambda e:e.area)
if mm.volume<0:mm.invert()
print(mm.is_watertight,len(mm.faces),len(sp_));v=np.array(mm.vertices);v[:,1]=np.where(v[:,1]>top,top+(v[:,1]-top)*1.025,v[:,1]);np.savez('T9.npz',v=v.astype('f4'),f=mm.faces.astype('i4'),up=1)
