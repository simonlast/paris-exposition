"""Four views of the craftsmen's panel, laid flat, aligned and averaged. PLATES: folder of the plates."""
import os,cv2,numpy as np
W,H=1392,700
B=[('A46338S',108,230,180,272,[(72,82),(908,80),(908,495),(76,492)]),('A46338S',462,230,536,272,[(108,84),(912,95),(912,487),(112,480)]),('A46339S',108,222,178,264,[(100,92),(967,95),(968,522),(105,520)]),('A46339S',464,224,536,266,[(124,85),(952,85),(948,490),(124,485)])]
V=[]
for n,x0,y0,x1,y1,c in B:
    a=cv2.imread(os.environ['PLATES']+f'/{n}.jpg');k=1.415*a.shape[0]/700;s=(int(x1*k)-int(x0*k))/1000
    p=np.float32([(int(x0*k)+x*s,int(y0*k)+y*s) for x,y in c]);M=cv2.getPerspectiveTransform(p,np.float32([(0,0),(W,0),(W,H),(0,H)]))
    V.append(cv2.warpPerspective(a,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype('f4'))
def norm(a,s=60):
    g=a.mean(2) if a.ndim==3 else a;g=cv2.GaussianBlur(g,(0,0),3);m=cv2.GaussianBlur(g,(0,0),s);d=np.sqrt(cv2.GaussianBlur((g-m)**2,(0,0),s));return ((g-m)/(d+3)).astype('f4')
R=norm(V[0]);out=[V[0]]
for v in V[1:]:
    M=np.eye(3,dtype='f4');cc,M=cv2.findTransformECC(R,norm(v),M,cv2.MOTION_HOMOGRAPHY,(3,200,1e-6),None,9);print(cc);out.append(cv2.warpPerspective(v,M,(W,H),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE))
def flat(v,s=70):
    g=v.mean(2);m=cv2.GaussianBlur(g,(0,0),s);d=np.sqrt(cv2.GaussianBlur((g-m)**2,(0,0),s));return (g-m)/(d+4)
F=np.mean([flat(v) for v in out],0);F=cv2.GaussianBlur(F,(0,0),2.2);lo,hi=np.percentile(F,[1,99]);I=np.clip((F-lo)/(hi-lo),0,1)*215+25
I=I.astype('u1');I=cv2.fastNlMeansDenoising(I,None,7,9,31);b=cv2.GaussianBlur(I,(0,0),7);I=np.clip(I*1.8-b*.8,0,255).astype('u1');cv2.imwrite('trades.png',I)
