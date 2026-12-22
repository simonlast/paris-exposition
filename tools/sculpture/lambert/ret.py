import cv2,numpy as np
b=cv2.imread('B.png',-1).astype('f4');g=b[...,0];a=b[...,3];G=lambda x,k:cv2.GaussianBlur(x,(0,0),k)
def spl(p,n=16):
    p=np.float32(p);q=np.vstack([p[0]*2-p[1],p,p[-1]*2-p[-2]]);o=[]
    for k in range(len(p)-1):
        A,B,C,D=q[k:k+4]
        for t in np.linspace(0,1,n,endpoint=False):o.append(.5*(2*B+(C-A)*t+(2*A-5*B+4*C-D)*t*t+(3*B-A-3*C+D)*t**3))
    return o+[p[-1]]
def pm(p,k=1.):
    m=np.zeros(g.shape,'u1');cv2.fillPoly(m,[np.int32((np.float32(p)/2+[560,740])*16)],255,cv2.LINE_AA,4);return G(m.astype('f4'),k)/255
front=spl([(222,100),(214,180),(208,260),(204,330),(206,400),(214,460),(221,530),(224,620),(219,720),(214,830),(208,940),(196,1030)])+spl([(330,1040),(330,980),(342,900),(358,820),(375,740),(388,660),(393,590),(392,520),(394,460),(412,390),(450,320),(500,275),(552,232),(568,185),(598,110)])+[(380,60),(370,106)]
back=spl([(574,150),(568,205),(575,290),(596,370),(604,440),(609,510),(628,560),(654,630),(676,700),(692,780),(702,860),(712,950),(724,1040),(738,1100)])+[(625,1130)]+spl([(622,1060),(604,950),(576,850),(540,750),(500,650),(460,560),(420,490),(394,440)])+[(420,380),(500,260)]
f=pm(front);k=pm(back);zone=pm([(150,108),(480,112),(500,178),(700,178),(790,240),(790,1040),(560,1060),(330,1040),(330,985),(150,1030)],.5)
al=a/255;leg=np.maximum(f,k)
# spread good skin outward so a widened edge carries skin, not ground
ok=((al>.98)&(G(al,3)>.97)).astype('f4');ok[pm([(556,170),(640,170),(640,400),(588,390)])>.3]=0
num=g*ok;den=ok.copy();fill=np.zeros_like(g);w=np.zeros_like(g)
for s in(3,6,12,25):
    d=G(ok,s);q=G(num,s)/np.maximum(d,1e-6);use=(w==0)&(d>.05);fill[use]=q[use];w[use]=1
g2=np.where(ok>0,g,fill)
g=g*(1-zone)+g2*zone;al=al*(1-zone)+leg*zone
# join under the hand and the wedge where thigh meets thigh: thigh in front, soft shade on the one behind
sh=pm([(552,232),(500,275),(450,320),(470,345),(530,300),(585,262)],5);g=g*(1-.16*sh*k*(1-f))
for p,s in(([(205,104),(375,104),(380,128),(205,140)],6),([(470,160),(570,170),(575,245),(540,250),(470,300),(440,300)],9)):
    m=pm(p,4)*f;rng=G(np.random.default_rng(2).normal(0,1,g.shape).astype('f4'),1.6);g=g*(1-m)+(G(g,s*1.6)+rng*9)*m
m=pm([(545,238),(590,225),(600,330),(578,335)],3)*k*(1-f);g=g*(1-m)+214*m
hand=pm([(215,0),(330,0),(372,60),(374,106),(270,106),(225,95)],.6);g=g*(1-hand)+b[...,0]*hand
s=pm([(330,1238),(560,1236),(530,1312),(390,1306)],2);g=g*(1-s)+209*s
o=np.clip(g,0,255);cv2.imwrite('Bf.png',np.dstack([o,o,o,np.clip(al*255,0,255)]).astype('u1'))
q=o*al+60*(1-al);cv2.imwrite('l.jpg',np.hstack([cv2.resize(q[700:1400,480:1010],None,fx=1.8,fy=1.8)]))
