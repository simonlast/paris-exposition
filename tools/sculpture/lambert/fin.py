import cv2,numpy as np
s=cv2.imread('s3.png')[...,0].astype('f4');H,W=s.shape
g=lambda a,k:cv2.GaussianBlur(a,(0,0),k)
def pm(p):m=np.zeros((H,W),'u1');cv2.fillPoly(m,[np.int32(p)],255);return m
def ln(p,w):m=np.zeros((H,W),'u1');cv2.polylines(m,[np.int32(p)],False,255,w);return m
# hem: replace a band by a membrane between its two sides, then give back the mottling
hem=ln([(258,563),(300,566),(322,563),(352,573),(372,587),(388,606)],13)
hand=pm([(250,470),(300,470),(318,520),(318,561),(300,563),(290,560),(272,560),(255,540)]);hem[hand>0]=0
hem[pm([(384,560),(420,560),(420,640),(393,620)])>0]=0
bright=ln([(262,650),(264,615),(274,580),(285,560)],7);bright[hand>0]=0
cover=cv2.bitwise_or(hem,bright)
y0,y1,x0,x1=520,690,230,420;sub=s[y0:y1,x0:x1].copy();m=cover[y0:y1,x0:x1]>0
fg0=pm([(258,540),(400,540),(400,560),(386,606),(389,625),(398,655),(398,680),(262,690),(256,655),(258,600)])
f=sub.copy();f[m]=np.median(sub[~m])
for _ in range(4000):
    b=cv2.blur(f,(3,3));f[m]=b[m]
rng=np.random.default_rng(1).normal(0,1,f.shape).astype('f4');rng=g(rng,1.3);rng/=rng.std();f[m]+=rng[m]*2.5
s[y0:y1,x0:x1]=f
w=g(pm([(352,592),(372,585),(392,600),(386,612),(350,615)]),6)/255
loc=g(s,9);s=s+(g(s,30)*.3+178*.7-loc)*np.clip(w*1.6,0,1)*.9
# rub out scraps
bg=pm([(389,618),(393,630),(399,650),(401,672),(404,690),(470,640),(425,600),(400,600)]);k=g(bg,.8)/255;s=s*(1-k)+60*k
bg=pm([(441,955),(470,955),(470,968),(446,968),(437,966)]);
sl=pm([(303,961),(388,961),(376,985),(316,980)]);k=g(sl,2)/255;t=214+rng.mean();s=s*(1-k)+(205+cv2.resize(rng,(W,H))*4)*k
cv2.imwrite('m544.png',np.clip(s,0,255).astype('u1'))
# onto the 1536 cut-out
A=cv2.imread('A.png',-1);G=A[...,0].astype('f4');a=A[...,3].astype('f4')/255;base=G*a+60*(1-a)
up=np.full((1536,1536),60,'f4');up[:,300:1068]=cv2.resize(s,(768,1536),interpolation=cv2.INTER_CUBIC)
mk=cv2.imread('kid-m2.png',0);mk=cv2.bitwise_or(cv2.dilate(mk,np.ones((5,5))),cv2.bitwise_or(cover,pm([(420,840),(470,840),(470,992),(420,992)])));mk[hand>0]=0
M=np.zeros((1536,1536),'f4');M[:,300:1068]=cv2.resize(g(mk,1.2)/255,(768,1536))
lg=np.load('legs.npy');lg[545:575,262:380]=1;lg[pm([(262,540),(400,540),(392,590),(384,606),(384,640),(340,640),(262,620)])>0]=1
lg=np.maximum(lg,pm([(165,961),(446,961),(487,998),(487,1088),(177,1088),(160,990)])/255.);hd=((s>82)&(pm([(440,560),(512,560),(512,625),(440,625)])>0));lg=np.maximum(lg,hd)
L=np.zeros((1536,1536),'f4');L[:,300:1068]=cv2.resize(g(lg.astype('f4'),.8),(768,1536));al=np.where(M>.5,L,a)
L*=np.clip((g(up,1)-67)/6,0,1);al=np.where(M>.5,L,a)
o=base*(1-M)+up*M
# dark interior stays solid
sol=(al>.5).astype('u1');c,h=cv2.findContours(sol,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
for q in range(len(c)):
    if h[0,q,3]>=0 and cv2.contourArea(c[q])<900:cv2.drawContours(sol,c,q,1,-1)
n,l,st,_=cv2.connectedComponentsWithStats(sol);sol=(l==1+st[1:,4].argmax()).astype('f4');sol=cv2.morphologyEx(sol,cv2.MORPH_OPEN,cv2.getStructuringElement(2,(7,7)));al=np.clip((g(sol,2)-.5)*3+.5,0,1)
o=np.clip(o,0,255);cv2.imwrite('B.png',np.dstack([o,o,o,al*255]).astype('u1'))
cv2.imwrite('l.jpg',cv2.resize((o*al+60*(1-al))[:,300:1068],None,fx=.9,fy=.9,interpolation=3))
