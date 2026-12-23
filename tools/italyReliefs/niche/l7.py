src=open('r7.py').read()
from tidy import *
d=np.load('L5u.npz');v=d['v'].astype(float);f=d['f'];F,lo,h=field(v,f)
exec(src[src.index("X=[lo"):src.index("close((-.10")])
close((-.16,-.505,-.12),(.07,-.10,.16));close((.03,.02,-.02),(.15,.34,.16));close((-.16,.02,-.02),(-.03,.27,.16))
# a straighter, shorter nose, and a full chin
k=(v[:,1]>.395)&(v[:,1]<.415);a=v[k];ax=np.array([np.sin(np.radians(26)),0,np.cos(np.radians(26))]);tip=a[(a@ax).argmax()];print('tip',tip)
s,g,_=zone(tip-.05,tip+.05);G=np.stack(g,-1);t=(G-tip)@ax;up=G[...,1]-tip[1];si=(G-tip)@np.array([ax[2],0,-ax[0]])
w=S((.018-np.abs(si))/.012)*S((up+.010)/.006)*S((.040-up)/.02)*S((t+.034)/.016)
Q=G+(ax*(.0062*w)[...,None]);F[s]=nd.map_coordinates(F,[(Q[...,i]-lo[i])/h for i in range(3)],order=1,mode='nearest')
for dy,sd in((-.030,-.014),(-.030,-.004),(-.031,.004)):soft(tip+[0,dy,0]-ax*.012+np.array([ax[2],0,-ax[0]])*sd,.015,2.2,2)
v,f=mesh(F,lo,h,'L7');np.savez('L7u.npz',v=v.astype('f4'),f=f,up=1)
