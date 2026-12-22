"""the two Victories as height fields: every part at its own depth, rounded at its edge, with the redrawn picture's slopes on top"""
import sys,os,numpy as np,cv2;sys.path.insert(0,str(__import__('pathlib').Path(__file__).resolve().parents[2]/'sculpture'))
from relief import facing,integrate
from scipy import ndimage as nd
C=1/800.   # metres per pixel
Z=dict(w2=(.010,.012,.05),w1=(.018,.014,.05),x=(.012,.010,.015),f=(.022,.026,.022),f2=(.022,.026,.022),r1=(.006,.012,.012),r2=(.006,.012,.012),r3=(.006,.012,.012),l=(.018,.034,.045),b=(.020,.042,.07),a2=(.022,.022,.02),h=(.030,.036,.04),a1=(.034,.030,.028))
def one(n,cutoff):
    im=cv2.imread(n+'.png');H,W=im.shape[:2]
    if not os.path.exists(n+'-n.npy'):np.save(n+'-n.npy',facing(im))
    N=np.load(n+'-n.npy');p=np.load(n+'-parts.npz');bad=np.zeros((H,W),'u1')
    for q in cutoff:cv2.fillPoly(bad,[np.array(q)],1)
    p={k:p[k] for k in p.files};cl=lambda m,q:cv2.morphologyEx(m.astype('u1'),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(q,q))).astype(bool)
    wing=nd.binary_fill_holes(cl(p['w1'],13)|cl(p['w2'],13))
    for k in('h','l'):p[k]=p[k]&~wing
    for k in('h','l','a1','a2'):p[k]=nd.binary_opening(p[k],iterations=3)
    top=np.zeros((H,W),'f4');U=np.zeros((H,W),bool);lab=np.zeros((H,W),'i4')
    for i,k in enumerate(Z):
        if k not in p:continue
        m=p[k]&(bad==0);m=nd.binary_fill_holes(nd.binary_closing(m,iterations=4));m=cv2.GaussianBlur(m.astype('f4'),(0,0),2)>.5;L,_=nd.label(m);m=np.isin(L,np.nonzero(np.bincount(L.ravel())>400)[0][1:])
        base,amp,r=Z[k];t=np.clip(nd.distance_transform_edt(m)*C/r,0,1);z=base+amp*np.sqrt(1-(1-t)**2);new=m&(z>top);top[new]=z[new];lab[m]=i+1;U|=m
    her=np.isin(lab,[list(Z).index(k)+1 for k in('b','a1','h','l')]);gap=(cl(her,25)|cl(U,5))&~U   # slits between two parts that touch
    j=nd.distance_transform_edt(~U,return_distances=False,return_indices=True);sm=nd.gaussian_filter(top[tuple(j)],4);top[gap]=sm[gap]*.9;U|=gap
    top=cv2.GaussianBlur(top,(0,0),1.2);u=cv2.GaussianBlur(U.astype('f4'),(0,0),1)
    e=cv2.erode(U.astype('u1'),np.ones((5,5))).astype('f4');z=np.maximum(N[...,2],.25);S=[]
    for g in(-N[...,0]/z,N[...,1]/z):
        s=14;g=g-cv2.GaussianBlur(g*e,(0,0),s)/np.maximum(cv2.GaussianBlur(e,(0,0),s),.05);S.append(g*e)
    d=integrate(*S)*C;d-=cv2.GaussianBlur(d*e,(0,0),24)/np.maximum(cv2.GaussianBlur(e,(0,0),24),.05);d=np.clip(d*e,-.02,.02)
    t=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype('f4');fold=np.isin(lab,[list(Z).index(k)+1 for k in('w1','w2','b','h')]).astype('f4');fold=cv2.GaussianBlur(cv2.erode(fold,np.ones((5,5))),(0,0),2)
    fine=np.clip(cv2.GaussianBlur(t,(0,0),1.3)-cv2.GaussianBlur(t,(0,0),6),-34,12)*(.25+.75*fold)*.00012   # dark lines are cuts
    h=np.maximum(top+1.15*d+fine*e,.004)*u;print(n,'detail mm',np.percentile(np.abs(d[U]),[50,95])*1000,'top',h.max())
    gy,gx=np.gradient(h/C);nn=np.dstack([-gx,gy,np.ones_like(gx)]);nn/=np.linalg.norm(nn,axis=2)[...,None];o=np.clip(nn@np.array([-.5,.65,.6])/1.02,0,1);cv2.imwrite(n+'-z.jpg',(60+185*o).astype('u1'))
    G=np.zeros((H,W),bool)
    for k in('x','r1','r2','r3'):
        if k in p:G|=lab==list(Z).index(k)+1
    np.savez(n+'-h.npz',h=h.astype('f4'),g=G,u=U)
if __name__=='__main__':
    n=sys.argv[1];one(n,[[(100,90),(440,200),(400,232),(330,262),(100,180)]] if n=='vL' else [[(1178,372),(1279,372),(1279,445),(1090,425),(1088,412),(1170,404)]])
