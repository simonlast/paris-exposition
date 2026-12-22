"""L'Art decoratif by Voguet, from the canvas on the Porte d'Orsay.

  python tools/voguet.py A45692S.jpg A45693S.jpg public/paintings/voguet.webp

Two autochromes of 17 July 1925 from the same tripod. Straightens both,
averages them where they agree, takes the clean one at each scratch, removes
the grain and restores contrast lost to the haze. Nothing is redrawn. Needs
the 2000 pixel scans of the museum. The corners below are for those.
"""
import sys

import cv2, numpy as np
from PIL import Image

S=200 # px per metre
W,H=5.23,11.95; w,h=int(W*S),int(H*S)
# canvas corners tl,tr, side-foot l,r, tip (metres from top left): y sides 9.9, tip 11.95
dst=np.float32([[0,0],[w,0],[0,9.9*S],[w,9.9*S]])
oa=(615.1,499.8)
A=np.float32([[oa[0]+75/2.4,oa[1]+92/2.4],[oa[0]+768/2.4,oa[1]+92/2.4],[oa[0]+82/2.4,oa[1]+1410/2.4],[oa[0]+785/2.4,oa[1]+1408/2.4]])
a=cv2.imread(sys.argv[1]).astype(np.float32)/255;b=cv2.imread(sys.argv[2]).astype(np.float32)/255
Ha=cv2.getPerspectiveTransform(A,dst)
ga=cv2.GaussianBlur(cv2.cvtColor(a,cv2.COLOR_BGR2GRAY),(0,0),1)
def feat(g,ref,box):
    x0,y0,x1,y1=box
    clahe=cv2.createCLAHE(4,(8,8)); s=cv2.SIFT_create(4000,contrastThreshold=.01)
    u=lambda m:clahe.apply(np.uint8(np.clip(m*255,0,255)))
    k1,d1=s.detectAndCompute(u(ref[y0:y1,x0:x1]),None);k2,d2=s.detectAndCompute(u(g),None)
    m=cv2.BFMatcher().knnMatch(d2,d1,k=2);m=[p for p,q in m if p.distance<.75*q.distance]
    P=np.float32([k2[p.queryIdx].pt for p in m]);Q=np.float32([k1[p.trainIdx].pt for p in m])+[x0,y0]
    M,i=cv2.findHomography(P,Q,cv2.RANSAC,2.5);print('matches',len(m),'in',int(i.sum()));return M
box=(600,520,960,1210)
gb=cv2.GaussianBlur(cv2.cvtColor(b,cv2.COLOR_BGR2GRAY),(0,0),1)
Mb=feat(gb,ga,box)
fl=cv2.INTER_LANCZOS4
ra=cv2.warpPerspective(a,Ha,(w,h),flags=fl);rb=cv2.warpPerspective(b,Ha@Mb,(w,h),flags=fl)
a,b=ra,rb;h,w=a.shape[:2]
soft=lambda m,s:cv2.GaussianBlur(m,(0,0),s)
g=lambda m:cv2.cvtColor(m,cv2.COLOR_BGR2GRAY)
# follow b onto a
def norm(m): 
    m=soft(g(m),3);u=soft(m,60);return np.uint8(np.clip(128+300*(m-u),0,255))
d=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);d.setFinestScale(1);d.setPatchSize(16)
fl=d.calc(norm(a),norm(b),None);fl=np.dstack([soft(np.clip(fl[...,i],-9,9),45) for i in (0,1)])
print('flow',np.abs(fl).mean(),np.abs(fl).max())
yy,xx=np.mgrid[:h,:w].astype(np.float32)
b=cv2.remap(b,xx+fl[...,0],yy+fl[...,1],cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
lin=lambda m:np.where(m<=.04045,m/12.92,((np.maximum(m,0)+.055)/1.055)**2.4).astype(np.float32)
scr=lambda m:np.where(m<=.0031308,m*12.92,1.055*np.maximum(m,1e-6)**(1/2.4)-.055).astype(np.float32)
# b to a's exposure, channel by channel (quantile map), plus slow daylight difference
q=np.linspace(1,99,40);core=np.s_[60:int(9.8*200),30:w-30]
for i in range(3): b[...,i]=np.interp(b[...,i],np.percentile(b[core][...,i],q),np.percentile(a[core][...,i],q)).astype(np.float32)
s=a-b;t=np.exp(-(np.abs(soft(s,4)).sum(2)/.12)**2);b+=np.dstack([soft(s[...,i]*t,70)/(soft(t,70)+1e-4) for i in range(3)])
# scratches: spots where the two plates disagree. Keep the plate that agrees with its surroundings.
df=soft(np.abs(a-b),2).sum(2);med=lambda m:cv2.medianBlur(np.uint8(np.clip(m*255,0,255)),31).astype(np.float32)/255
ea=np.abs(soft(a,2)-med(a)).sum(2);eb=np.abs(soft(b,2)-med(b)).sum(2)
bad=np.clip((df-.16)/.08,0,1);wa=.5*(1-bad)+bad*(ea<eb);wa=soft(wa.astype(np.float32),2.5)
m=a*wa[...,None]+b*(1-wa[...,None])

def guided(I,p,r,e):
    bx=lambda v:cv2.blur(v,(2*r+1,)*2);mi,mp=bx(I),bx(p);A=(bx(I*p)-mi*mp)/(bx(I*I)-mi*mi+e);return bx(A)*I+bx(mp-A*mi)
# grain first, while it is even over light and dark
k=.5
sm=cv2.resize(cv2.cvtColor(np.clip(m,0,1).astype(np.float32),cv2.COLOR_BGR2LAB),None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
G=4.2 # use the whole 8 bit range
lo=sm[...,0].min();l=np.uint8(np.clip((sm[...,0]-lo)*G,0,255));print('L',lo,sm[...,0].max())
n1=cv2.fastNlMeansDenoising(l,None,6,5,31).astype(np.float32);n2=cv2.fastNlMeansDenoising(l,None,10,7,35).astype(np.float32)
edge=np.clip((soft(np.abs(n1-soft(n1,3)),2)-5)/4,0,1)
raw=soft(l.astype(np.float32),.8);q=n1*edge+n2*(1-edge);sm[...,0]=(.72*q+.28*raw)/G+lo
for i in (1,2):
    c=np.uint8(np.clip(sm[...,i]*3+128,0,255));c=(cv2.fastNlMeansDenoising(c,None,17,7,35).astype(np.float32)-128)/3
    sm[...,i]=guided(sm[...,0]/60,c,4,2e-4)
clean=cv2.cvtColor(sm.astype(np.float32),cv2.COLOR_LAB2BGR)
L=lin(clean);cs=soft(clean,1.5);smp=lin(cs);c0=np.s_[30:int(9.8*100),15:w//2-15]
lum=smp[...,1];top=lum[c0]>np.percentile(lum[c0],98.7)
white=np.array([smp[c0][...,i][top].mean() for i in range(3)]);black=np.array([np.percentile(smp[c0][...,i],.8) for i in range(3)])
goal=lin(np.array([203,227,238],np.float32)/255)
o=np.clip((L-black*.72)/(white-black*.72)*goal,0,1.05)
o=np.clip(scr(o),0,1)**.84
lab=cv2.cvtColor(o.astype(np.float32),cv2.COLOR_BGR2LAB)
x=lab[...,0]/100;lab[...,0]=100*(x+.28*(x-.42)*np.clip(1-np.abs(x-.5)*1.7,0,1))
lab[...,1:]*=1.4
up=cv2.resize(lab,(w,h),interpolation=cv2.INTER_CUBIC)
def coherence(img,sigma=9,str_sigma=11,blend=.55,it=5):
    for _ in range(it):
        gr=np.float32(img[...,0])*2.55
        e=cv2.cornerEigenValsAndVecs(gr,str_sigma,3).reshape(h,w,3,2);x,y=e[:,:,1,0],e[:,:,1,1]
        gxx=cv2.Sobel(gr,cv2.CV_32F,2,0,ksize=sigma);gxy=cv2.Sobel(gr,cv2.CV_32F,1,1,ksize=sigma);gyy=cv2.Sobel(gr,cv2.CV_32F,0,2,ksize=sigma)
        gvv=x*x*gxx+2*x*y*gxy+y*y*gyy;mk=(gvv<0)[...,None]
        n=np.where(mk,cv2.dilate(img,None),cv2.erode(img,None))
        img=np.float32(img*(1-blend)+n*blend)
    return img
sh=coherence(up,5,6,.45,4)
out=.7*sh+.3*up
out[...,0]+=.55*(out[...,0]-soft(out[...,0],3))
# A fleck of green dye near the lower left border takes the border's colour.
m=np.uint8(np.clip(cv2.cvtColor(out.astype(np.float32),cv2.COLOR_LAB2BGR),0,1)*255+.5)
lab=cv2.cvtColor(m,cv2.COLOR_BGR2LAB).astype(np.float32);yy,xx=np.mgrid[:h,:w]
k=soft((np.hypot((xx-152)/62,(yy-2245)/85)<1).astype(np.float32),12)[...,None]
ref=np.median(lab[2160:2260,300:520].reshape(-1,3),0);t=lab.copy();t[...,1:]=ref[1:]
t[...,0]=np.clip(lab[...,0]+(ref[0]-soft(lab[...,0],25))*.6,0,255)
m=cv2.cvtColor(np.clip(lab*(1-k)+t*k,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR)
Image.fromarray(m[...,::-1]).save(sys.argv[3],quality=90,method=6)
