"""Heights of the walls of L'Intransigeant's tower, traced over the maker's print. 500 px a metre."""
import numpy as np,cv2
d=np.load('lat.npz');N=d['N'];C=d['C'];off=d['off'];P=500
g=lambda x,s:cv2.GaussianBlur(x.astype('f4'),(0,0),s)
def ridge(img,s):      # bright raised lines, any direction
    b=g(img,s);yy=cv2.Sobel(b,cv2.CV_32F,0,2);xx=cv2.Sobel(b,cv2.CV_32F,2,0);xy=cv2.Sobel(b,cv2.CV_32F,1,1)
    e=(xx+yy)/2-np.sqrt(((xx-yy)/2)**2+xy**2)
    return np.clip(-e,0,None)*s*s
SS=2
class Map:
    def __init__(s,w,h): s.w,s.h=w,h;s.line=np.zeros((h*SS,w*SS),'f4');s.lift=np.zeros((h*SS,w*SS),'f4')
    def stroke(s,pts,w,h=1.):
        m=np.zeros_like(s.line);p=(np.array(pts,float)*SS*16).round().astype(np.int32)
        cv2.polylines(m,[p.reshape(-1,1,2)],False,1.,max(1,int(round(w*SS))),cv2.LINE_AA,4);s.line=np.maximum(s.line,m*h)
    def poly(s,pts,h):
        p=(np.array(pts,float)*SS*16).round().astype(np.int32);m=np.zeros_like(s.lift);cv2.fillPoly(m,[p.reshape(-1,1,2)],1.,cv2.LINE_AA,4);s.lift=s.lift*(1-m)+m*h
    def swell(s,pts,h):
        z=(np.array(pts)*SS*16).round().astype(np.int32);k=np.zeros_like(s.lift);cv2.fillPoly(k,[z.reshape(-1,1,2)],1.,cv2.LINE_AA,4)
        if h>=.009:      # bodies and thick folds swell, sheets stay flat
            d=cv2.distanceTransform((k>.5).astype('u1'),cv2.DIST_L2,5);h=h*(.45+.75*g(np.sqrt(np.clip(d/44,0,1)),4))
        s.lift=s.lift*(1-k)+k*h
    def out(s):
        f=lambda a:cv2.resize(a,(s.w,s.h),interpolation=cv2.INTER_AREA);return f(s.line),f(s.lift)
# one sheet of newspaper with its bars, in pixels of the averaged tile, from its tip
T=np.array([430,175.]);k=P/320/1.5
A=lambda *q:[((np.array(p)-T)*k) for p in q]
sheet=[ (A((205,372),(430,175),(545,312)),11,1),(A((545,312),(580,440),(602,548)),11,1),
 (A((208,368),(186,548)),7,.7),
 (A((332,457),(536,322)),7,1),(A((346,474),(548,362)),6,.9),(A((362,496),(553,392)),7,1),
 (A((330,455),(333,575),(322,885)),13,1),(A((345,470),(368,600),(385,735)),11,1),
 (A((512,572),(708,645)),6,1),(A((515,592),(694,664)),7,1),(A((614,645),(607,770)),10,.9),
 (A((395,640),(515,575)),6,.7),
 (A((30,548),(322,592)),10,1),(A((588,450),(742,502)),9,1),(A((742,502),(712,560)),7,.8)]
upper=A((208,368),(430,175),(545,312),(330,457),(330,590),(186,565));lower=A((330,457),(545,312),(580,440),(602,548),(515,575),(390,640),(368,600))
def finish(line,lift,fine,gain,seed):
    # square fillets with a small round, planes a finger apart, the finer drawing half as high
    ln=g(np.clip(line,0,1),1.1)
    r=np.random.default_rng(seed);H,W=line.shape
    grain=g(r.standard_normal((H,W)),1.4)*.0011+g(r.standard_normal((H,W)),9)*.004
    return .020*ln+g(lift,.9)+gain*np.clip(fine,0,1)*(1-ln)+grain
def fine(img,scale,s,lo,hi,ay=0):
    b=cv2.resize(img,None,fx=scale,fy=scale,interpolation=cv2.INTER_CUBIC);b=cv2.GaussianBlur(b,(0,0),sigmaX=.01+1,sigmaY=ay) if ay else b;r=ridge(b,s);return np.clip((r-lo)/(hi-lo),0,1)
from PIL import Image,ImageDraw,ImageFont
def title(shape,a,b,_):
    """The end of the paper's name, along the upper edge of a sheet: the averaged sheets read NTRA, cut by the fold."""
    f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',100)
    u=(b-a);L=np.hypot(*u);u=u/L;v=np.array([-u[1],u[0]])
    word='INTRA';im=Image.new('L',(560,104));x=0;D=ImageDraw.Draw(im);box=D.textbbox((0,0),word,font=f)
    im=im.resize((box[2]-box[0]+4,box[3]-box[1]+4));im=Image.new('L',im.size);ImageDraw.Draw(im).text((2-box[0],2-box[1]),word,255,font=f)
    m=np.asarray(im).astype('f4')/255;h,w=m.shape
    tall=.155*P;pitch=.103*P*5;pitch=min(pitch,L*.93)
    o=b-u*(pitch+.03*P)+v*.05*P
    M=np.column_stack((u*pitch/w,v*tall/h,o)).astype('f4')
    return cv2.warpAffine(m,M,(shape[1],shape[0]),flags=cv2.INTER_AREA)
def comps(f,n):
    k,l,st,_=cv2.connectedComponentsWithStats((f>.12).astype('u1'));keep=st[:,4]>=n;keep[0]=False
    return f*g(keep[l].astype('f4'),1.5)
def wall(more=lambda base:()):
    W,H=int(N.shape[1]*P/320),int(N.shape[0]*P/320);m=Map(W,H);s=P/320
    base=off*s;row=(base[3]-base[2]+base[4]-base[3])/2;down=(base[5]-base[3]+base[7]-base[5]+base[3]-base[0])/3-0
    figs=[];tips=[*base];tips+=[base[0]-row,base[7]-row if 0 else base[2]-row,base[5]-row,base[10]-row,base[1]+row,base[6]+row,base[11]+row,base[4]+row]
    dd=base[7]-base[2];tips+=[base[i]-dd for i in(5,6,2,3,4)]+[base[5]-dd-row,base[2]-dd-row]+[base[i]+dd for i in(5,6,7,8,9)]
    keep=[]
    for t in tips:
        if all(np.hypot(*(t-q))>150 for q in keep): keep.append(t)
    tips=keep
    F=lambda i,*q:[(np.array(p,float)-(285*(i%7),430*(i//7)))*300/282*s+np.array([-130,210])*s for p in q]
    mast=[(F(4,(1283,55),(1278,190),(1283,330)),12,1),(F(4,(1303,60),(1318,200),(1330,335)),12,1),(F(4,(1238,112),(1276,56),(1302,48)),8,.9),
     *[(F(4,a,b),7,.8) for a,b in(((1236,120),(1272,130)),((1236,150),(1270,160)),((1232,215),(1270,217)),((1240,237),(1275,246)),((1312,92),(1360,90)),((1314,128),(1356,146)),((1316,158),(1360,180)))],
     (F(4,(1222,80),(1228,150)),7,.8)]
    roll=[(F(9,(742,480),(750,600),(766,702)),12,1),(F(9,(708,640),(742,704)),8,.9),(F(9,(696,655),(718,712)),7,.8),(F(9,(668,520),(724,486)),7,.8),(F(9,(690,505),(684,690)),8,.7),(F(9,(716,505),(722,600)),7,.6),(F(9,(752,548),(798,556)),7,.8),(F(9,(764,572),(778,622)),7,.8)]
    seated=[(F(0,(160,178),(102,232),(112,288),(128,340)),10,1),(F(0,(178,222),(130,246),(162,292)),9,1),(F(0,(178,222),(212,240)),9,1),(F(0,(140,130),(172,180),(232,205)),9,.9),(F(0,(98,106),(190,66)),8,.8),(F(0,(170,118),(232,150)),6,.7),(F(0,(165,135),(230,172)),6,.7)]
    for i in(2,4,8): figs.append((mast,base[i]))
    figs.append((mast,base[3]-dd))
    for i in(7,9): figs.append((roll,base[i]))
    figs.append((roll,base[4]-dd));figs.append((roll,base[2]-dd));
    for t in tips:
        m.poly(np.array(upper)+t,.007)
        m.poly(np.array(lower)+t,.013)
    for t in tips:
        for q,w,h in sheet: m.stroke(np.array(q)+t,w,h)
    for q,t in figs:
        for p,w,h in q: m.stroke(np.array(p)+t,w,h)
    for kind,w,h,p in more(base): m.stroke(p,w,h) if kind=='s' else m.swell(p,h)
    ln,lf=m.out();f=np.zeros_like(ln)      # what the averaged print adds between them is crumbs
    lf=np.maximum(lf,0)
    tx=np.zeros_like(lf)
    for t in tips: tx=np.maximum(tx,title(lf.shape,*(np.array(p)+t for p in A((205,372),(430,175))),150/480*P))
    return finish(ln,lf+tx*.007*(1-ln),f,.015,1)
def view(h,f,ppm=P,gold=0):
    dy,dx=np.gradient(h*ppm);n=np.dstack([-dx,dy,np.ones_like(h)]);n/=np.linalg.norm(n,axis=2,keepdims=True)
    l=np.array([-.5,.55,.66]);l/=np.linalg.norm(l);v=np.clip(n@l,0,1)**.6*235
    cv2.imwrite(f,v.astype('u1'));return n
