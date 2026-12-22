"""3. Both skins as distances on one grid, with slices to choose the joins from."""
import sys,numpy as np;sys.path.insert(0,str(__import__('pathlib').Path(__file__).resolve().parents[1]))
from field import field
import cv2
lo=np.array([-.17,.20,-.13]);h=.0013;n=(np.array([.40,.335,.28])/h).astype(int)
o=[]
for m in('Vs','Hb'):
    d=np.load(m+'.npz');o.append(field(d['v'].astype(float),d['f'],lo,n,h))
np.savez('two.npz',B=o[0],H=o[1],lo=lo,h=h)
rows=[]
for y in(.24,.28,.31,.33,.35,.37,.39,.41,.43,.46):
    j=int((y-lo[1])/h);a=o[0][:,j]<0;b=o[1][:,j]<0;im=np.full((*a.shape,3),30,'u1');im[a]=(200,200,200);im[b]=(90,140,230);im[a&b]=(120,200,120);im=im.transpose(1,0,2).copy();im=cv2.resize(im,None,fx=2,fy=2,interpolation=0)
    for x in np.arange(-.15,.23,.05):q=int((x-lo[0])/h)*2;cv2.line(im,(q,0),(q,430),(70,70,70),1)
    for z in np.arange(-.1,.15,.05):q=int((z-lo[2])/h)*2;cv2.line(im,(0,q),(620,q),(70,70,70),1)
    cv2.putText(im,'y%.2f'%y,(5,20),0,.6,(0,255,255),1);rows.append(im)
cv2.imwrite('sl.jpg',np.vstack([np.hstack(rows[:5]),np.hstack(rows[5:])]))
