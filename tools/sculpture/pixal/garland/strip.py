"""strip.py : the seen side of the garland rolled out flat: metres along its skin by height"""
import numpy as np,cv2
from scipy import ndimage as nd
P=np.load('o/cams.npz')['A47966S'];K=np.load('o/bulk.npz');R,ys,ths=K['r'],K['y'],K['t'];X0,Y0=970,450;cx,cz=-1.60,11.22
R=nd.gaussian_filter(R,(1,2),mode=('nearest','wrap'));mid=np.median(R[20:130],0);mid=np.where((ths>150)&(ths<228),np.minimum(mid,.165/np.maximum(np.abs(np.cos(np.radians(ths))),.3)),mid);pt=np.c_[mid*np.cos(np.radians(ths)),mid*np.sin(np.radians(ths))];ARC=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pt,axis=0),axis=1))];px=.001
if __name__=='__main__':
    y=np.arange(1.60,-.08,-px);s=np.arange(0,ARC[-1],px);S,Y=np.meshgrid(s,y);T=np.interp(S,ARC,ths);r=nd.map_coordinates(R,[(Y+.08)/.01,T/2],order=1,mode='nearest');Q=np.stack([cx+r*np.cos(np.radians(T)),Y,cz+r*np.sin(np.radians(T)),1+0*T],-1)@P.T;u=(Q[...,0]/Q[...,2]-X0).astype('f4');v=(Q[...,1]/Q[...,2]-Y0).astype('f4')
    im=np.load('o/avg.npy').mean(2);z=np.load('o/bulk.npz');a=cv2.remap(cv2.GaussianBlur(im,(0,0),.8),u,v,cv2.INTER_CUBIC)
    i0,i1=[int(np.interp(t,ths,ARC)/px) for t in(35,150)];print('strip',i0,i1,'round',ARC[-1]);c=a[:,i0:i1];cv2.imwrite('o/strip.png',c.clip(0,255).astype('u1'));np.save('o/strip.npy',np.array([i0,i1]))
    g=np.log(c+10);d=g-cv2.GaussianBlur(g,(0,0),45);o=cv2.cvtColor((128+d*420).clip(0,255).astype('u1'),8)
    for i in range(0,o.shape[1],50):cv2.putText(o,str(i),(i,10),0,.4,(0,0,255),1)
    for i in range(0,o.shape[0],100):cv2.putText(o,f'{1.6-i*px:.1f}',(0,i+4),0,.4,(0,255,255),1)
    h=o.shape[0]//2;cv2.imwrite('/tmp/s.png',np.hstack([o[:h],o[h:2*h]]))
