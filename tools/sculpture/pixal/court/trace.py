"""trace.py : the cut-outs. Left edges by SAM, the sunlit edges against the white wall by hand from sums of both plates"""
import cv2,numpy as np
R={'A47983':[(550,640),(565,630),(586,630),(593,640),(595,655),(600,667),(597,672),(594,682),(592,688),(583,689),(581,697),(588,712),(594,728),(598,742),(597,752),(597,780),(600,810),(604,840),(608,865),(613,890),(616,910),(619,940),(619,965),(616,990),(612,1020),(612,1040),(622,1060),(640,1073),(646,1078),(650,1101),(607,1109),(530,1108),(530,700)],
'A47966S':[(487,585),(490,578),(497,576),(506,577),(513,582),(517,590),(518,597),(517,606),(513,613),(513,620),(518,625),(520,632),(518,642),(518,650),(519,660),(521,672),(524,690),(526,710),(526,780),(526,800),(524,815),(522,832),(524,842),(528,848),(536,849),(538,862),(480,864),(460,863),(460,820),(456,800),(455,740),(453,700),(452,670),(451,640),(450,616),(445,611),(452,602),(460,594),(470,590),(478,586),(484,589),(489,598),(490,592)]}
if __name__=='__main__':
    o=[]
    for k,p in R.items():
        im=cv2.imread(f'dl/{k}.jpg');q=cv2.imread(f'o/{k}-big.png',0);x0,y0,s=np.load(f'o/{k}-box.npy');h=8
        m=np.zeros((im.shape[0],im.shape[1]),'u1')
        big=np.zeros_like(q);cv2.fillPoly(big,[np.int32((np.float32(p)-[x0,y0])*s)],255)
        if k=='A47983':q[int((1109-y0)*s):]=0;big|=q
        big=cv2.GaussianBlur(big,(0,0),4);n,l,st,_=cv2.connectedComponentsWithStats(np.uint8(big>127));big=np.uint8(l==1+np.argmax(st[1:,4]))*255
        x0,y0=int(x0),int(y0);small=cv2.resize(big,None,fx=1/s,fy=1/s,interpolation=cv2.INTER_AREA);m[y0:y0+small.shape[0],x0:x0+small.shape[1]]=small;cv2.imwrite(f'o/{k}-m.png',m)
        d=cv2.imread(f'o/{k}-crop.png');cs,_=cv2.findContours(big,0,1);cv2.drawContours(d,cs,-1,(0,0,255),1);o.append(d)
    cv2.imwrite('/tmp/m.png',np.hstack(o))
