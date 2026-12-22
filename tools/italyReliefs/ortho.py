import sys,pathlib; sys.path[:0]=[str(pathlib.Path(__file__).parent),str(pathlib.Path(__file__).parent.parent/'sculpture')]
import numpy as np, cv2
from cam import proj,W
P=str(pathlib.Path(__file__).parents[2]/'public/photos/full')+'/'
S={'A45525':(18.1279,-144.9937,1.62,-116.4164,-2.249,-.3023,34.1321,.3525),
'A47919S':(4.6305,-131.2692,1.62,-97.994,.2056,.3905,51.7542,.2362),
'A45523S':(11.6268,-140.8556,1.62,-108.6479,.2927,.4809,40.4299,.2554)}
def quad(k,x0,y0,x1,y1,z):
    im=cv2.imread(P+k+'.jpg'); h,w=im.shape[:2]
    q=proj(S[k],W([(x0,y1,z),(x1,y1,z),(x1,y0,z),(x0,y0,z)]),w,h); return im,np.float32(q)
def ortho(k,x0,y0,x1,y1,z,s):
    im,q=quad(k,x0,y0,x1,y1,z);w,h=int((x1-x0)*s),int((y1-y0)*s)
    return cv2.warpPerspective(im,cv2.getPerspectiveTransform(q,np.float32([[0,0],[w,0],[w,h],[0,h]])),(w,h),flags=cv2.INTER_CUBIC)
