"""soft.py in out : tones for the computation. Blown whites are held back; at her left hip the hard line between dark and lit is evened, because the foyer photograph shows one round turn there, not a fold"""
import sys,cv2,json,numpy as np
z=dict(np.load(sys.argv[1]));P=z['P'][0];src=z['im'][0][...,0];g=src.astype(float)/255;g=np.where(g>.5,.5+.36*np.tanh((g-.5)/.36*.8),g) if len(sys.argv)>3 else g;s=(g*255).astype('f4')
E='/mnt/project-files/sculpture/guenot-evidence/';c=json.load(open(E+'cameras.json'))['m1937'];K,R,t=(np.array(c[k],float) for k in 'KRt');P0=K@np.c_[R,t];G=P[:,:3]@np.linalg.inv(P0[:,:3])
q=np.array([(60,300),(228,262),(285,248),(335,300),(380,380),(430,470),(512,745),(500,795),(470,840),(425,885),(410,930),(395,1000),(120,1000),(180,800),(280,640),(230,480),(150,360)])*.3505+[740,400];q=cv2.perspectiveTransform(q[None].astype(float),G)[0]
M=np.zeros(src.shape,'f4');cv2.fillPoly(M,[q.round().astype(int)],1.);on=(src>8).astype('f4');g=src.astype('f4');W=cv2.GaussianBlur(M,(0,0),7);lum=lambda s:cv2.GaussianBlur(g*on,(0,0),s)/np.maximum(cv2.GaussianBlur(on,(0,0),s),.02)
low=lum(22);low=np.where(low>95,95+45*np.tanh((low-95)/90),low);h=low+(g-lum(10)).clip(-12,12)*.5;r=s*(1-W)+h*W;r=np.where(on>0,np.maximum(r,9),0);z['im']=np.repeat(r.clip(0,255).round().astype('u1')[None,...,None],3,-1);np.savez(sys.argv[2],**z)
