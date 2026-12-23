exec(open('rect.py').read())
c=v[7];k=v[23]
def go(ins,c,h0,h1):
    s=S-ins;return np.hstack([rect([s-c*k,s],[s,s-c],h0,h1,400),rect([s,s-c],[s,-(s-c)],h0,h1,400)])
b=[go(v[17],v[20],5.86,6.97),go(v[18],v[21],6.93,7.97),go(v[19],v[22],7.93,8.87)]
np.savez('bands.npz',b1=b[0],b2=b[1],b3=b[2],c=np.array([v[20],v[21],v[22]])*np.hypot(1,k))
print([x.shape for x in b],v[17:23],k)
import cv2
w=max(x.shape[1] for x in b)
o=[]
for x in b:
    x=x.astype('f4');l=cv2.GaussianBlur(x,(0,0),30);x=((x-l)*2.2+125).clip(0,255).astype('u1');x=cv2.copyMakeBorder(x,0,12,0,w-x.shape[1],cv2.BORDER_CONSTANT)
    for q in range(0,w,100): cv2.putText(x,str(q),(q,10),0,.4,255,1)
    o.append(x)
cv2.imwrite('check.jpg',np.vstack(o))
