"""headmask.py : the three heads' outlines set right by hand off the enlarged prints (parasol behind her out, shaded cheek in)"""
import cv2,numpy as np
def T(k,X0,x0,y0,q,pts,on):
    p=f'o/{k}-m.png';m=cv2.imread(p,0);big=cv2.resize(m[y0-20:y0+130,x0-20:x0+110],None,fx=8,fy=8,interpolation=1);P=np.array([[((X-X0)/q+20)*8,(Y/q+20)*8]for X,Y in pts],np.int32);cv2.fillPoly(big,[P],255 if on else 0);big=cv2.GaussianBlur(big,(0,0),6);big=((big>127)*255).astype('u1');m[y0-20:y0+130,x0-20:x0+110]=cv2.resize(big,(130,150),interpolation=cv2.INTER_AREA);cv2.imwrite(p,m)
T('A45591S',0,1692,722,8.34,[(222,500),(212,430),(205,375),(193,330),(189,290),(193,250),(204,200),(226,165),(262,133),(150,120),(110,300),(140,500)],0)
T('A46195S',1333,1348,838,10.42,[(1650,90),(1735,120),(1782,150),(1800,195),(1800,245),(1780,305),(1752,350),(1735,400),(1700,450),(1660,492),(1640,520),(1620,300)],1)
