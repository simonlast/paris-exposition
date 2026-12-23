"""The wide walls: the sheets of carve.py with the runner and the reader of corner.py between them, laid on by four points of a sheet."""
import numpy as np,cv2
from carve import wall,view
from corner import runner,reader
P=np.float32([(0,0),(105,157),(143,414),(-135,275)]);k=500/320/1.5;Q=np.float32([(0,0),(115,137),(172,373),(-100,282)])*k
M=np.linalg.lstsq(np.hstack([P,np.ones((4,1))]),Q,rcond=None)[0]
def laid(items,first,tip,at):
    # Only the figure and what it holds: stems, boxes and columns beside it belong to the sheets.
    for kind,w,h,q in items[first:]:
        q=[(min(x,372),y) for x,y in q if x<430]
        if len(q)<2 or min(x for x,_ in q)>=306: continue
        yield kind,w,h,(np.array(q,float)-tip)@M[:2]+M[2]+at
def more(base):
    a=next(i for i,q in enumerate(runner) if q[0]=='f' and q[3][0]==(100,728));b=next(i for i,q in enumerate(reader) if q[0]=='f' and q[3][0]==(104,1920))
    for i in(0,1): yield from laid(runner,a,(200,300),base[i])
    for i in(3,5,6): yield from laid(reader,b,(200,1257),base[i])
h=wall(more);np.save('wall.npy',h);view(h,'wall.png')
cv2.imwrite('check.jpg',cv2.resize(cv2.imread('wall.png',0),None,fx=.6,fy=.6,interpolation=3))
