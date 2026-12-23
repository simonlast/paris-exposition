exec(open('rect.py').read())
import cv2
from scipy.optimize import minimize
c=v[7];k=v[23];PP=320
A=rect([-(S-c*k),S],[S-c*k,S],.40,5.5,ppm=PP).astype('f4')
C=rect([S-c*k,S],[S,S-c],.40,5.5,ppm=PP).astype('f4')
lum=cv2.GaussianBlur(A,(0,0),40);sd=np.sqrt(cv2.GaussianBlur((A-lum)**2,(0,0),60))
N=(A-lum)/(sd+4)
N=cv2.GaussianBlur(N,(0,0),1.5)
g=PP/200*1.21
# sheets' tips in disp px
base=np.array([(150,90),(390,90),(50,250),(285,250),(520,250),(180,410),(410,410),(80,560),(310,565),(545,570),(205,712),(435,715)],float)*g
tw,th=int(300*g),int(330*g)
def tile(o): 
    M=np.float32([[1,0,-(o[0]-150*g)],[0,1,-(o[1]-60*g)]])
    return cv2.warpAffine(N,M,(tw,th),borderValue=float('nan'),flags=cv2.INTER_LINEAR)
off=base.copy()
for it in range(6):
    T=np.stack([tile(o) for o in off]);avg=np.nanmedian(T,0) if it==0 else np.nanmean(T,0)
    core=np.nan_to_num(avg)[int(40*g):int(260*g),int(60*g):int(230*g)].astype('f4')
    for i,o in enumerate(off):
        t=np.nan_to_num(tile(o)).astype('f4');r=cv2.matchTemplate(t,core,cv2.TM_CCOEFF_NORMED)
        y,x=np.unravel_index(r.argmax(),r.shape);d=np.array([x-int(60*g),y-int(40*g)]);
        if abs(d).max()<22: off[i]+=d*.8
        if it==5: print(i,d,round(float(r.max()),2),off[i].round(0))
T=np.stack([tile(o) for o in off]);avg=np.nanmean(T,0)
np.savez('lat.npz',N=N,C=C,avg=avg,off=off)
s=((avg+1.5)/4*255).clip(0,255).astype('u1');s=cv2.resize(s,None,fx=1.5,fy=1.5)
cv2.imwrite('check.jpg',s);print(s.shape)
