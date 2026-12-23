"""The second gateway from two plates and the last gateway from one, laid flat. PLATES: folder, P37: page."""
import os,cv2,numpy as np
def warp(a,c,W,H):return cv2.warpPerspective(a,cv2.getPerspectiveTransform(np.float32(c),np.float32([(0,0),(W,0),(W,H),(0,H)])),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype('f4')
def flat(g,s=90):
    m=cv2.GaussianBlur(g,(0,0),s);d=np.sqrt(cv2.GaussianBlur((g-m)**2,(0,0),s));return ((g-m)/(d+4)).astype('f4')
def out(F,n,sig,amt):
    F=cv2.GaussianBlur(F,(0,0),sig);lo,hi=np.percentile(F,[1,99]);I=(np.clip((F-lo)/(hi-lo),0,1)*215+25).astype('u1');I=cv2.fastNlMeansDenoising(I,None,6,9,31);b=cv2.GaussianBlur(I,(0,0),7);cv2.imwrite(n,np.clip(I*(1+amt)-b*amt,0,255).astype('u1'))
W,H=1392,704;K=os.environ['PLATES']+'/'
V=[]
for n,x0,y0,c in (('A46138S',724,804,[(106,172),(878,232),(878,692),(108,652)]),('A46137S',728,817,[(108,210),(882,272),(882,728),(110,688)])):
    a=cv2.imread(K+n+'.jpg').mean(2).astype('f4');q=.191 if n[-2]=='8' else .190;V.append(flat(warp(a,[(x0+x*q,y0+y*q) for x,y in c],W,H)))
b=lambda v:cv2.GaussianBlur(v,(0,0),4)
cc,M=cv2.findTransformECC(b(V[0]),b(V[1]),np.eye(3,dtype='f4'),cv2.MOTION_HOMOGRAPHY,(3,200,1e-6),None,9);print(cc)
out((V[0]+cv2.warpPerspective(V[1],M,(W,H),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE))/2,'dance.png',3,.6)
a=cv2.imread(os.environ['P37'],0).astype('f4');a=cv2.GaussianBlur(a,(0,0),1.0);q=182/1000
out(flat(warp(a,[(322+x*q,334+y*q) for x,y in [(8,38),(985,36),(985,382),(8,382)]],1536,544)),'seven.png',4,.6)
