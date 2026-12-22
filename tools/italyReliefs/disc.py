"""Medallions: height from the lit bodies in both plates, with the plate's own light and shade kept as tone."""
import sys,pathlib; sys.path[:0]=[str(pathlib.Path(__file__).parent),str(pathlib.Path(__file__).parent.parent/'sculpture')]
import numpy as np, cv2
from scipy import ndimage as N
from ortho import ortho
from compose import relit, show
S=430; C=1.70/S; y,x=np.mgrid[0:S,0:S]; X=(x+.5)*C-.85; Y=.85-(y+.5)*C; r=np.hypot(X,Y)
band=(Y<.53)&(Y>-.395)&(r<.725)
inside=N.gaussian_filter(band.astype(float),2.)
def plate(k,ox,oy,s):
    a=ortho(k,ox-.85,oy-.85,ox+.85,oy+.85,0,900).astype(np.float32).mean(2)
    # grain is one photo pixel, about 9 of these: a small edge-keeping filter, then a light blur
    a=cv2.GaussianBlur(a,(0,0),s);a=cv2.bilateralFilter(a,0,16,7)
    a=cv2.resize(a,(S,S),interpolation=cv2.INTER_AREA)
    lit=N.gaussian_filter(N.percentile_filter(a,85,size=71),16);return a/lit
rows=[]
for name,(ox,oy) in {'arte':(-7.23,5.70),'labore':(7.25,5.725)}.items():
    a,b=plate('A47919S',ox,oy,2.6),plate('A45523S',ox,oy,3.2)
    low=np.percentile(a[band],[4,55]);t=np.clip((a-low[0])/(low[1]-low[0]),0,1)
    lb=np.percentile(b[band],[4,50]);u=np.clip((b-lb[0])/(lb[1]-lb[0]),0,1)
    form=.78*t+.22*u;form=form*form*(3-2*form)
    body=.024*N.gaussian_filter(form,2.6)+.030*N.gaussian_filter(form,5.)+.022*N.gaussian_filter(form,11.)
    d=np.load(f'{name}.npz')['h'];d=cv2.resize(d.astype(np.float32),(S,S))
    d=d-N.gaussian_filter(d,14);d*=.007/np.percentile(np.abs(d[band]),95);d=np.clip(d,-.012,.012)
    h=np.where(band,body+d,.07);h=N.gaussian_filter(h,.9)
    h=np.where(r<.735,h,np.where(r<.765,.082,np.where(r<.80,.074,np.where(r<.825,.066,0.))));h=N.gaussian_filter(h,1.)
    tone=np.clip(.75*(a/np.percentile(a[band],70))+.25*(b/np.percentile(b[band],70)),.3,1.06)
    tone=1+inside*(tone-1)*.42
    np.savez(f'{name}-rel.npz',h=h,metres=1.70,tone=tone)
    row=[np.uint8(np.clip(a,0,1.05)/1.05*255)]
    for l in ((-.80,.27,.54),(-.32,.81,.5),(.75,.35,.56)): row.append(np.uint8(show(relit(h,l,C,.5),1.25)*tone.clip(0,1)))
    rows.append(np.hstack(row))
cv2.imwrite('disc.png',np.vstack(rows))
