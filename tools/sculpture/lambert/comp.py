import cv2,numpy as np
i=cv2.imread('mref.png');s2=cv2.imread('s2.png');s=cv2.imread('s1.png');H,W=i.shape[:2]
def poly(p,b=1.):
    m=np.zeros((H,W),'u1');cv2.fillPoly(m,[np.int32(np.float32(p)*16)],255,cv2.LINE_AA,4);return cv2.GaussianBlur(m,(0,0),b)[...,None]/255.
def spl(p,n=12):
    p=np.float32(p);q=np.vstack([p[0]*2-p[1],p,p[-1]*2-p[-2]]);o=[]
    for k in range(len(p)-1):
        a,b,c,d=q[k:k+4]
        for t in np.linspace(0,1,n,endpoint=False):o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return o+[p[-1]]
kid=cv2.dilate(cv2.imread('kid-m.png',0),np.ones((3,3)))
# also rub out the metal prop and old heel; they are redrawn
cv2.fillPoly(kid,[np.int32([(426,840),(462,930),(460,962),(442,975),(425,990),(385,992),(368,975)])],255)
km=cv2.GaussianBlur(kid,(0,0),1)[...,None]/255.
out=i*(1-km)+60.*km
# clean slab top, taken from the visible top
top=np.full((H,W,3),212.);top+=cv2.GaussianBlur(np.random.default_rng(0).normal(0,14,(H,W)).astype('f4'),(0,0),2)[...,None]*3
sl=poly([(165,963),(446,963),(487,998),(177,992)]);sl=np.minimum(sl,km);out=out*(1-sl)+top*sl
# trailing leg, sheared so its heel lands on the photographed heel
yy,xx=np.mgrid[:H,:W].astype('f4');dx=np.clip((yy-640)/280,0,1)*15
def lit(img,p,th):return img
leg=s2.copy().astype('f4')
j=np.zeros((H,W),'u1');cv2.fillPoly(j,[np.int32([(324,690),(371,705),(371,822),(377,846),(345,760)])],255) # darker calf piece
j=cv2.GaussianBlur(j,(0,0),1.5)[...,None]/255.;leg=leg*(1+.13*j)
sm=np.zeros((H,W),'u1');cv2.polylines(sm,[np.int32([(371,695),(372,822),(380,855)])],False,255,11);bl=cv2.GaussianBlur(leg,(0,0),6);z=cv2.GaussianBlur(sm,(0,0),3)[...,None]/255.;leg=leg*(1-z)+bl*z
leg=cv2.remap(leg.astype('f4'),xx-dx,yy,1)
tp=spl([(330,590),(372,585),(394,618),(397,650),(396,690),(411,755),(422,805),(425,860),(428,905),(433,925),(434,945),(424,958),(420,972),(414,984),(396,989),(372,985),(368,975),(386,960),(390,930),(388,890),(379,845),(366,795),(345,740),(326,695)])
tm=cv2.remap(poly(tp).astype('f4'),xx-dx,yy,1)[...,None];out=out*(1-tm)+leg*tm
# front leg between the hand and the photographed shin
fr=s2.astype('f4');mk=np.zeros((H,W),'u1');cv2.fillPoly(mk,[np.int32([(258,566),(352,566),(384,606),(352,628),(332,660),(326,700),(327,740),(318,830),(312,800),(311,752),(290,684),(262,674),(256,640)])],255)
g=cv2.GaussianBlur(mk,(0,0),1.5)[...,None]/255.;fr=fr*(1-.24*g)
ed=cv2.GaussianBlur(cv2.morphologyEx(mk,cv2.MORPH_GRADIENT,np.ones((9,9))),(0,0),2.5)[...,None]/255.;fr=fr*(1-ed)+cv2.GaussianBlur(fr,(0,0),6)*ed
fp=spl([(260,558),(320,556),(352,572),(380,600),(352,628),(333,660),(326,695),(326,740),(321,790),(313,840),(303,885),(296,900),(262,880),(262,800),(262,700),(259,660),(262,620)])
fm=poly(fp);out=out*(1-fm)+fr*fm
# thigh edge down to the trailing knee, a shadow where one leg passes the other
# right hand: the complete hand from the painted mother, moved to the photographed wrist
Mh=np.float32([[1,0,14],[0,1,-8]]);sh=cv2.warpAffine(s,Mh,(W,H));hm=poly([(440,545),(512,545),(512,625),(440,625)])*(cv2.absdiff(sh,np.full_like(sh,60)).max(2)>30)[...,None]
hm=np.minimum(hm,km);out=out*(1-hm)+sh*.9*hm
h=poly([(250,470),(300,470),(318,520),(318,564),(300,566),(290,562),(272,562),(255,540)],1);out=out*(1-h)+i*h
np.save('legs.npy',np.maximum(tm[...,0],fm[...,0]).astype('f4'))
