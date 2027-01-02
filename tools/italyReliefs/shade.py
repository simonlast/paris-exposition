"""Darken the ground between the children of the medallions, as it is in A47919S.

  python -P shade.py      once, after pack.py

The stored shade came from gaps up to 8 cm wide. The gaps between the children are wider, and in the
plate they are the darkest part of the whole front. Moves no point.
"""
import sys,runpy,pathlib
import numpy as np,cv2
at=pathlib.Path(__file__).resolve().parent
pack=runpy.run_path(str(at/'victories/pack.py'),run_name='library')
C=1/300.
def shade(v,n,ao,f):
    x0,y1=v[:,0].min(),v[:,1].max();W=int((v[:,0].max()-x0)/C)+2;H=int((y1-v[:,1].min())/C)+2
    p=np.stack([(v[:,0]-x0)/C,(y1-v[:,1])/C],1);z=np.zeros((H,W),'f4')
    for t in f[np.argsort(v[f][:,:,2].mean(1))]:
        cv2.fillConvexPoly(z,np.round(p[t]*16).astype('i4'),float(v[t,2].mean()),shift=4)
    # Light from the open side: how far the neighbours rise over a spot, near and farther off.
    open_=np.ones_like(z)
    for r in (.012,.025,.05,.09):
        lift=cv2.GaussianBlur(z,(0,0),r/C)-z
        open_*=np.exp(-np.clip(lift-.0015,0,None)/r*2.6)
    y,x=np.mgrid[:H,:W]*C;mid=(W*C/2,H*C/2);inside=(np.hypot(x-mid[0],y-mid[1])<.70)&(y<1.24)
    # The rim, the field over the frame and the field with the title stay as they were.
    k=cv2.GaussianBlur(inside.astype('f4'),(0,0),2)
    at_=lambda a:cv2.remap(a.astype('f4'),p[:,0].astype('f4').reshape(-1,1),p[:,1].astype('f4').reshape(-1,1),cv2.INTER_LINEAR).ravel()
    m=at_(k);return v,n,np.minimum(ao,1)*(1-m)+m*np.minimum(ao,at_(open_)),f,(z,open_*k+1-k)
if __name__=='__main__':
    parts=pack['old']();seen=[]
    for i in (0,1):
        *parts[i],look=shade(*parts[i]);seen.append(look)
    pack['reliefs'].write(parts,*map(pathlib.Path,sys.argv[1:2]))
    if sys.argv[2:]:cv2.imwrite(sys.argv[2],np.vstack([np.hstack([np.clip(z/.08,0,1)*255 for z,_ in seen]),np.hstack([np.clip(o,0,1)*255 for _,o in seen])]).astype('u1'))
