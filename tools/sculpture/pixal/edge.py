"""edge.py out-mask.png out.jpg : the hand-drawn outline of 1937 has straight sides. Walk along it and move every point to the real edge in the print (shortest path through the edge strengths), so that round forms get round outlines."""
import sys,cv2,json,numpy as np
E='/mnt/project-files/sculpture/guenot-evidence/';a=cv2.imread(E+'../mother-work/marseille-crop-1536.png',0).astype('f4');m=cv2.imread(E+'mask-m1937.png',0);hid=np.zeros_like(m)>0;m=np.where(m==255,255,0).astype('u1')
at=lambda p:np.round(np.array(p)*.3505+[740,400]).astype(int)
# the lit strip beside her hip is her flank and seat (1937 print stretched in its whites; the 1925 plate agrees), only the wedge above it is air
cv2.fillPoly(m,[at([(228,262),(285,248),(335,300),(380,380),(430,470),(512,745),(500,795),(470,840),(425,885),(410,930),(395,1000),(250,1000),(150,500),(165,290)])],255)
cv2.fillPoly(m,[at([(218,30),(395,290),(422,380),(430,470),(380,380),(335,300),(285,248),(228,262),(165,290),(195,230),(212,120)])],0)
g=cv2.GaussianBlur(a,(0,0),1.3);gx=cv2.Sobel(g,5,1,0)/8;gy=cv2.Sobel(g,5,0,1)/8
c,_=cv2.findContours((m==255).astype('u1'),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE);R=int(sys.argv[3]) if len(sys.argv)>3 else 22;S=np.arange(-R,R+.01,.5);new=[]
smooth=lambda p,s:np.stack([np.real(np.fft.ifft(np.fft.fft(p[:,k])*np.exp(-2*(np.pi*np.fft.fftfreq(len(p))*s)**2))) for k in (0,1)],1)
hd=np.zeros_like(m)
for q in c:
    p=q[:,0].astype(float);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.r_[p,p[:1]],axis=0),axis=1))];n=int(d[-1]);s=np.linspace(0,d[-1],n,endpoint=False);p=np.stack([np.interp(s,d,np.r_[p[:,k],p[:1,k]]) for k in (0,1)],1);p0=smooth(p,2.5)
    t=np.roll(smooth(p,5),-1,0)-np.roll(smooth(p,5),1,0);t/=np.linalg.norm(t,axis=1)[:,None];nn=np.stack([t[:,1],-t[:,0]],1)
    X=p0[:,None]+S[None,:,None]*nn[:,None];sm=lambda f:cv2.remap(f.astype('f4'),X[...,0].astype('f4'),X[...,1].astype('f4'),cv2.INTER_LINEAR)
    e=np.abs(sm(gx)*nn[:,None,0]+sm(gy)*nn[:,None,1]);h=sm(hd)>.3;e=e/(cv2.GaussianBlur(e.max(1)[:,None],(1,0) and (1,61),12)+2.);e=e.clip(0,1);cost=1-e+.2*(np.abs(S)[None]/12)**2*np.where((abs(p0-[775,1246])<[30,75]).all(1),.15,1)[:,None];lim=np.full(n,12.);lim[(abs(p0-[890,345])<[60,75]).all(1)]=1;lim[(abs(p0-[775,1246])<[30,60]).all(1)]=22;cost[np.abs(S)[None]>lim[:,None]]=3;cost[h]=1;cost[h.any(1)]=1+.5*np.abs(S)/R
    # closed shortest path: run the loop twice, keep the middle
    CC=np.r_[cost,cost,cost[:60]];D=CC[0].copy();B=np.zeros(CC.shape,int);K=len(S)
    for i in range(1,len(CC)):
        o=np.stack([np.r_[np.full(max(k,0),9e9),D[max(-k,0):K-max(k,0)],np.full(max(-k,0),9e9)]+.12*abs(k) for k in (-1,0,1)]);j=o.argmin(0);B[i]=np.arange(K)-(j-1);D=o.min(0)+CC[i]
    k=D.argmin();path=np.zeros(len(CC),int)
    for i in range(len(CC)-1,-1,-1):path[i]=k;k=B[i][k] if i else k
    off=S[path[n:2*n]] if 0 else S[np.r_[path[n:n+n//2],path[n//2:n]]];r=smooth(p0+off[:,None]*nn,2.2);w_=smooth(np.repeat(((abs(r-[890,340])<[45,50]).all(1)|(abs(r-[868,517])<[25,35]).all(1)).astype(float)[:,None],2,1),8);r=r*(1-w_)+smooth(r,20)*w_
    if n>3000: k=(r[:,1]<118)&(r[:,0]>585)&(r[:,0]<790);k&=(r[:,0]<648)|(r[:,0]>728)|(r[:,1]>90);crown=r[k] # lit hair before a lit wall has no edge to follow; a skull is round, so an ellipse through the sure parts of the outline closes it there
    new.append(r);print(n,'moved px median',np.median(np.abs(off)),'max',np.abs(off).max())
s=4;M=np.zeros((1536*s,)*2,'u1');cv2.fillPoly(M,[np.round(r*s+s/2).astype(int) for r in new if len(r)>50],255);el=cv2.fitEllipse(crown.astype('f4'));print('skull',el);T_=np.zeros_like(M);cv2.ellipse(T_,((el[0][0]*s,el[0][1]*s),(el[1][0]*s,el[1][1]*s),el[2]),255,-1);T_[int(108*s):]=0;M=np.maximum(M,T_);M=cv2.resize(M,(1536,1536),interpolation=cv2.INTER_AREA);np.save(sys.argv[1][:-4]+'.npy',M);O=np.where(M>127,255,np.where(hid,128,0)).astype('u1');cv2.imwrite(sys.argv[1],O)
b=cv2.resize(cv2.cvtColor(a.astype('u1'),8),None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC);cv2.polylines(b,[np.round(r*2).astype(int) for r in new if len(r)>50],True,(0,0,255),1);cv2.imwrite(sys.argv[2],np.hstack([b[60:980,1040:2080],b[900:1820,1040:2080],b[1900:2820,1040:2080]]))
