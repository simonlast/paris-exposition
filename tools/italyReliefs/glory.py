"""The two flying Victories: outlines read from both plates, straightened at z .47."""
import sys,pathlib; sys.path[:0]=[str(pathlib.Path(__file__).parent),str(pathlib.Path(__file__).parent.parent/'sculpture')]
import numpy as np, cv2
from scipy import ndimage as N
from scipy.interpolate import splprep, splev
from compose import relit, show
C=.004; X0,Y0,X1,Y1=-1.72,15.1,1.72,16.08
W,H=round((X1-X0)/C),round((Y1-Y0)/C)
gx,gy=np.meshgrid(X0+(np.arange(W)+.5)*C,Y1-(np.arange(H)+.5)*C)
def curve(p,closed=True,k=3,n=240):
    p=np.array(p,float)
    if closed: p=np.vstack([p,p[:1]])
    t,_=splprep(p.T,s=0,per=closed,k=min(k,len(p)-1));return np.array(splev(np.linspace(0,1,n),t)).T
def mask(p,smooth=True):
    q=curve(p) if smooth else np.array(p,float);m=np.zeros((H*4,W*4),np.uint8)
    cv2.fillPoly(m,[np.int32(np.stack([(q[:,0]-X0)/C*4,(Y1-q[:,1])/C*4],1))],255)
    return cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA)/255.
def bulge(m,h,r):
    d=N.distance_transform_edt(m>.5)*C;t=np.clip(d/r,0,1);return m*h*np.sqrt(1-(1-t)**2)
def tube(p,r,h,n=200):
    """A rounded cord along a line. r and h may change from start to end."""
    q=curve(p,False,3,n);r=np.interp(np.linspace(0,1,n),np.linspace(0,1,len(np.atleast_1d(r))),np.atleast_1d(r))
    h=np.interp(np.linspace(0,1,n),np.linspace(0,1,len(np.atleast_1d(h))),np.atleast_1d(h));z=np.zeros((H,W))
    for (x,y),a,b in zip(q,r,h):
        i0,i1=int((x-a-X0)/C)-1,int((x+a-X0)/C)+2;j0,j1=int((Y1-y-a)/C)-1,int((Y1-y+a)/C)+2
        s=np.s_[max(j0,0):j1,max(i0,0):i1];u=((gx[s]-x)**2+(gy[s]-y)**2)/a/a
        z[s]=np.maximum(z[s],b*np.sqrt(np.clip(1-u,0,1)))
    return z
def feathers(root,edge,rows,h,m):
    """Overlapping quills that fan from the root to points along the edge."""
    z=np.zeros((H,W));e=curve(edge,False,3,rows*8)[4::8]
    for k,t in enumerate(e):
        a=np.array(root)+.18*(t-np.array(root))
        mid=(a+t)/2+np.array([0,.02])
        z=np.maximum(z,tube([a,mid,t],[.016,.034,.026,.008],h*(.75+.25*k/rows)))
    return z*(m>.5)
def soft(*z,k=.006):
    a=np.stack(z);return k*np.log(np.exp(np.clip(a/k,0,40)).sum(0)-len(z)+1)
def grooves(z,lines,w,d):
    for l in lines:
        z=z-tube(l,[w*.4,w,w*.4],[d*.3,d,d*.3])*(z>.006)
    return z
def left():
    wing_a=[(-.76,15.78),(-.80,15.98),(-.88,16.04),(-1.0,16.0),(-1.12,15.92),(-1.24,15.85),(-1.36,15.78),(-1.44,15.69),(-1.3,15.66),(-1.1,15.66),(-.92,15.66)]
    wing_b=[(-.86,15.66),(-1.05,15.67),(-1.25,15.66),(-1.45,15.67),(-1.6,15.62),(-1.5,15.57),(-1.36,15.53),(-1.24,15.48),(-1.08,15.48),(-.95,15.5)]
    a,b=mask(wing_a),mask(wing_b)
    z1=soft(bulge(a,.016,.03),feathers((-.78,15.8),[(-1.02,15.97),(-1.2,15.87),(-1.36,15.78),(-1.44,15.69),(-1.3,15.665),(-1.05,15.67)],10,.03,a),tube([(-.78,15.8),(-.82,15.96),(-.9,16.015),(-1.02,15.975),(-1.2,15.87)],[.03,.034,.034,.026,.01],[.03,.04,.038,.022]))
    z2=soft(bulge(b,.02,.03),feathers((-.84,15.62),[(-1.2,15.655),(-1.45,15.665),(-1.59,15.62),(-1.5,15.575),(-1.36,15.535),(-1.24,15.495)],7,.036,b))
    body=mask([(-.66,15.72),(-.72,15.80),(-.8,15.78),(-.87,15.68),(-.97,15.55),(-1.1,15.46),(-1.26,15.38),(-1.42,15.29),(-1.54,15.235),(-1.5,15.205),(-1.3,15.25),(-1.12,15.285),(-1.0,15.32),(-.9,15.395),(-.79,15.46),(-.70,15.58)])
    b1=bulge(body,.062,.085)
    b1=soft(b1,tube([(-.735,15.735),(-.77,15.65),(-.84,15.54),(-.93,15.46)],[.05,.085,.082,.08],[.07,.088,.078,.07]))
    legs=soft(tube([(-.88,15.52),(-1.05,15.38),(-1.3,15.275),(-1.52,15.2),(-1.61,15.125)],[.075,.07,.046,.03,.018],[.068,.062,.05,.04,.03]),tube([(-.92,15.56),(-1.1,15.43),(-1.32,15.33),(-1.52,15.245)],[.06,.056,.04,.018],[.052,.046,.036,.02]))
    b1=soft(b1,legs)
    b1=grooves(b1,[[(-.86,15.6),(-1.05,15.45),(-1.3,15.33),(-1.5,15.24)],[(-.82,15.52),(-1.0,15.38),(-1.25,15.3)],[(-.9,15.63),(-1.1,15.49),(-1.3,15.39)],[(-.8,15.58),(-.93,15.44),(-1.1,15.35),(-1.35,15.27)],[(-.78,15.7),(-.8,15.58),(-.86,15.48)],[(-.73,15.7),(-.75,15.6),(-.82,15.5)]],.009,.012)
    arm=soft(tube([(-.74,15.74),(-.6,15.72),(-.48,15.72),(-.36,15.765)],[.05,.04,.033,.026],[.082,.078,.07,.06]),tube([(-.37,15.76),(-.33,15.765)],[.03,.026],[.066,.06]),tube([(-.7,15.8),(-.56,15.79),(-.42,15.83),(-.35,15.86)],[.04,.032,.026,.02],[.05,.045,.045,.045]))
    neck=tube([(-.72,15.8),(-.64,15.86)],[.045,.036],[.06,.06])
    return dict(z1=z1,z2=z2,b=b1,arm=arm,neck=neck,head=head(-.575,15.905,1))
def head(x,y,s):
    skull=[(x-.075*s,y+.02),(x-.055*s,y+.085),(x+.005*s,y+.105),(x+.05*s,y+.08),(x+.068*s,y+.045),(x+.066*s,y+.022),(x+.092*s,y-.004),(x+.076*s,y-.014),(x+.08*s,y-.03),(x+.07*s,y-.042),(x+.07*s,y-.06),(x+.04*s,y-.08),(x-.0*s,y-.06),(x-.04*s,y-.05)]
    m=mask(skull if s>0 else skull[::-1]);z=bulge(m,.082,.07)
    # waved hair, tied behind, over a smooth cheek
    for k in range(5):
        t=-.2+k*.42;z=np.maximum(z,tube([(x+.045*s*np.cos(t+.5),y+.02+.07*np.sin(t+.5)),(x-.02*s*np.cos(t),y+.03+.045*np.sin(t)),(x-.07*s,y+.005+.012*k)],[.013,.016,.012],[.08,.092,.076])*(m>.2))
    z=np.maximum(z,tube([(x-.075*s,y+.02),(x-.1*s,y+.0),(x-.09*s,y-.02)],[.034,.034,.014],[.08,.07,.04]))
    return grooves(z,[[(x+.05*s,y+.018),(x+.066*s,y+.014)],[(x+.05*s,y-.036),(x+.074*s,y-.035)]],.007,.014)
def right():
    wing_a=[(.76,15.8),(.78,15.98),(.86,16.05),(.98,16.02),(1.12,15.95),(1.26,15.88),(1.4,15.79),(1.5,15.7),(1.36,15.66),(1.15,15.64),(.93,15.65)]
    wing_b=[(.88,15.64),(1.08,15.65),(1.3,15.64),(1.46,15.62),(1.56,15.57),(1.45,15.53),(1.32,15.49),(1.2,15.455),(1.05,15.45),(.93,15.47)]
    a,b=mask(wing_a),mask(wing_b)
    z1=soft(bulge(a,.016,.03),feathers((.78,15.8),[(1.02,15.99),(1.2,15.9),(1.38,15.79),(1.49,15.7),(1.34,15.665),(1.08,15.65)],10,.03,a),tube([(.76,15.8),(.79,15.96),(.87,16.02),(1.0,15.99),(1.2,15.9)],[.03,.034,.034,.026,.01],[.03,.04,.038,.022]))
    z2=soft(bulge(b,.02,.03),feathers((.86,15.6),[(1.2,15.635),(1.42,15.63),(1.55,15.57),(1.45,15.535),(1.32,15.495),(1.2,15.465)],7,.036,b))
    chest=mask([(.71,15.75),(.65,15.81),(.55,15.77),(.5,15.69),(.52,15.58),(.6,15.53),(.72,15.44),(.85,15.36),(1.0,15.3),(1.24,15.25),(1.46,15.22),(1.5,15.27),(1.32,15.34),(1.14,15.4),(.98,15.47),(.86,15.55),(.79,15.66)])
    b1=bulge(chest,.06,.085)
    b1=soft(b1,tube([(.62,15.73),(.62,15.66),(.68,15.55),(.78,15.47)],[.06,.085,.082,.08],[.07,.088,.078,.07]))
    legs=soft(tube([(.7,15.52),(.92,15.38),(1.2,15.285),(1.45,15.215),(1.55,15.125)],[.07,.07,.046,.03,.018],[.066,.062,.05,.04,.03]),tube([(.78,15.56),(1.0,15.44),(1.25,15.35),(1.48,15.26)],[.06,.056,.04,.018],[.05,.046,.036,.02]))
    b1=soft(b1,legs)
    b1=grooves(b1,[[(.74,15.57),(.95,15.44),(1.2,15.345),(1.44,15.255)],[(.7,15.52),(.9,15.39),(1.15,15.305)],[(.8,15.56),(1.0,15.47),(1.25,15.38)],[(.72,15.55),(.84,15.45),(1.05,15.35),(1.32,15.27)],[(.6,15.74),(.63,15.64),(.72,15.54)],[(.66,15.76),(.69,15.66),(.76,15.58)]],.009,.012)
    arm=soft(tube([(.64,15.74),(.54,15.6),(.44,15.555),(.3,15.53)],[.052,.045,.034,.026],[.082,.08,.07,.06]),tube([(.31,15.53),(.27,15.535)],[.03,.026],[.066,.06]),tube([(.66,15.76),(.52,15.76),(.4,15.8),(.31,15.84)],[.045,.036,.027,.022],[.056,.052,.05,.05]))
    neck=tube([(.7,15.79),(.63,15.85)],[.045,.036],[.06,.06])
    return dict(z1=z1,z2=z2,b=b1,arm=arm,neck=neck,head=head(.575,15.915,-1))
def fasces(x,s):
    z=np.zeros((H,W))
    for k in range(-1,2): z=np.maximum(z,tube([(x+k*.021,15.235),(x+k*.021,15.93)],.0135,.05-.008*abs(k)))
    for y in (15.3,15.45,15.6,15.72,15.86): z=np.maximum(z,tube([(x-.036,y),(x+.036,y)],.009,.058))
    z=np.maximum(z,tube([(x,15.92),(x,15.99)],[.02,.004],[.05,.03]))
    blade=mask([(x+.035*s,15.86),(x+.07*s,15.9),(x+.155*s,15.95),(x+.175*s,15.84),(x+.155*s,15.73),(x+.07*s,15.78),(x+.035*s,15.82)][::s],True)
    return z,bulge(blade,.034,.02)
def ribbon(pts): return tube(pts,[.018,.024,.026,.026,.024,.016],.034)
def build():
    ground=np.zeros((H,W));gilt=np.zeros((H,W));z=ground
    for side,x,s in ((left(),-.345,1),(right(),.265,-1)):
        staff,blade=fasces(x,s)
        fig=np.maximum.reduce([side['z1'],side['z2']]);fig=np.maximum(fig,side['b'])
        fig=np.maximum(fig,side['neck']);fig=np.maximum(fig,side['head']);fig=np.maximum(np.maximum(fig,staff),side['arm'])
        if s>0: r=[(-.42,15.63),(-.46,15.55),(-.66,15.50),(-.68,15.455),(-.5,15.46),(-.415,15.44),(-.44,15.375),(-.6,15.355),(-.73,15.32),(-.75,15.255),(-.66,15.235),(-.52,15.275),(-.42,15.255)]
        else: r=[(.33,15.47),(.36,15.44),(.5,15.445),(.57,15.47)],[(.33,15.36),(.42,15.36),(.55,15.375),(.61,15.33),(.655,15.26),(.6,15.215)],[(.35,15.27),(.42,15.26),(.4,15.21),(.36,15.225)]
        ribs=[r] if s>0 else r
        g=np.maximum.reduce([tube(q,[.018,.024,.024,.02],.034) for q in ribs]+[blade])
        if s>0: g=np.maximum(g,tube([(-.62,15.575),(-.52,15.545),(-.44,15.6)],[.014,.02,.014],.03))
        gilt=np.maximum(gilt,(g>fig)*(g>.004));z=np.maximum(z,np.maximum(fig,g))
    flat=np.minimum(z,.026);z=np.where(gilt>.5,flat+.15*(z-flat),z);return N.gaussian_filter(z,1.3),gilt
if __name__=='__main__':
    z,g=build();np.savez('glory-rel.npz',h=z,gilt=g,cell=C,box=(X0,Y0,X1,Y1))
    from ortho import ortho
    rows=[]
    for k,l in (('A47919S',(-.80,.27,.54)),('A45523S',(-.32,.81,.5))):
        p=cv2.resize(cv2.GaussianBlur(ortho(k,X0,Y0,X1,Y1,.47,500).astype(np.float32),(0,0),2).mean(2),(W,H));p=np.clip((p-60)/(np.percentile(p,97)-60),0,1)*245
        rows+=[np.uint8(p),show(relit(z,l,C),1.15)]
    cv2.imwrite('glory.png',cv2.resize(np.vstack(rows),None,fx=2,fy=2))
