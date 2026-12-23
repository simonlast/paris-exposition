"""Lays the corner of the tower flat from the print of its door, PH1985:0166, which stands closer to it than the whole view."""
import cv2,numpy as np
m=[((152,210),(472,268)),((238,318),(517,362)),((255,515),(535,580)),((42,445),(405,565)),((80,908),(440,1090)),((302,948),(560,1098)),((155,965),(482,1140)),((240,1075),(525,1255)),((10,820),(392,1008)),((98,850),(440,1015)),((168,708),(485,820)),((80,765),(432,920)),((115,862),(460,1050)),((20,1555),(402,1865)),((95,1580),(445,1890)),((240,1495),(530,1745)),((85,1625),(445,1950)),((220,1650),(560,1980))]
c=np.float32([(np.array(a))*1.295 for a,_ in m]);q=np.float32([((b[0]-356)*.56+80,b[1]*.56+130) for _,b in m])
F,ok=cv2.findHomography(c,q,cv2.RANSAC,7)
e=np.linalg.norm(cv2.perspectiveTransform(c[None],F)[0]-q,axis=1);print(e.round(1),int(ok.sum()))
p=cv2.imread('prints/cca361425.jpg',0)
flat=cv2.warpPerspective(p,F,(434,2549),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP);cv2.imwrite('strip.png',flat)
if __name__=='__main__':
    b=cv2.imread('corner.png',0);o=np.hstack([b,flat,cv2.addWeighted(b,.45,flat,.75,-30)])
    cv2.imwrite('check.jpg',np.hstack([o[:1275],o[1275:2549][:1274] if 0 else cv2.resize(o[1274:2549],(1302,1275))]))
