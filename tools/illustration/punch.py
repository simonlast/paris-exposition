# The pierced frieze of L'Illustration as punched holes. Scrolls follow lines marked by hand on the
# plate laid flat by flat.py; the small mesh between them stands where the plate is dark.
import json, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import splprep, splev
a=np.asarray(Image.open('frieze.png')).astype(float);H,W=a.shape[:2]
g=nd.gaussian_filter(a[...,1]*.7+a[...,0]*.3,1.5);m=g-nd.gaussian_filter(g,24)
holes=[]  # x,y,rx,ry,angle
ribs=[]   # raised edges on both sides of a line of holes
def run(pts,r,pitch,stretch=1.45):
    p=np.float64(pts)
    t,_=splprep(p.T,s=0,k=min(3,len(p)-1));u=np.linspace(0,1,600);q=np.array(splev(u,t)).T
    if r>=6:
        d=np.gradient(q,axis=0);d/=np.maximum(np.hypot(*d.T),1e-6)[:,None]
        for side in (-1,1): ribs.append((q+side*(r+5.5)*np.c_[-d[:,1],d[:,0]])[::25])
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];n=max(2,round(s[-1]/pitch))
    for v in np.linspace(0,s[-1],n+1):
        x,y=[np.interp(v,s,q[:,k]) for k in (0,1)];i=min(598,np.searchsorted(s,v));d=q[i+1]-q[i]
        holes.append((x,y,r*stretch,r,np.arctan2(d[1],d[0])))
def ring(cx,cy,rx,ry,r,pitch):
    t=np.linspace(0,2*np.pi,25)[:-1];run([(cx+rx*np.cos(k),cy+ry*np.sin(k)) for k in t]+[(cx+rx-.5,cy+1)],r,pitch)
# Outer edge of the first scroll, then its double line that rolls in.
run([(222,112),(165,150),(118,205),(88,280),(64,360),(58,440),(72,510),(104,572)],6.5,25)
run([(262,206),(228,188),(180,212),(140,268),(114,340),(107,420),(122,490),(152,524),(188,512),(206,468),(200,425),(182,392),(180,350),(200,325)],4.6,14.5)
run([(236,206),(196,226),(156,280),(131,350),(124,420),(137,480),(160,506),(180,494),(188,460),(172,412),(163,370),(172,328)],3.8,13.5)
run([(270,216),(290,250),(298,300),(284,340)],6,20)
run([(492,146),(436,148),(386,190),(360,250),(350,315),(362,368),(404,390)],8,25)
run([(470,176),(424,180),(394,216),(378,266),(376,322)],5,17)
run([(494,228),(486,285),(472,345)],8,26)
run([(626,186),(582,180),(543,218),(520,280),(514,345)],8,24)
run([(604,205),(570,214),(546,262),(540,318),(566,340),(600,334),(606,304)],5.5,18)
run([(716,184),(684,214),(664,280),(652,345),(676,384),(700,360)],8,24)
run([(700,214),(682,262),(676,316)],5.5,18)
run([(792,175),(824,190),(812,250)],7,24)
ring(948,292,44,108,8,25);run([(956,236),(962,280),(964,330),(944,358)],7,28)
ring(1126,300,56,118,7.5,27);holes.append((1127,300,48,22,np.pi/2))
run([(1318,170),(1278,212),(1252,268),(1240,330)],7.5,24);run([(1330,226),(1306,270),(1298,336)],6.5,21)
# The cut under the two smooth shields, and the pendant beneath it.
for x0,x1 in ((440,508),(520,580),(604,650),(662,708)): holes.append(((x0+x1)/2,444,(x1-x0)/2,8,0))
run([(486,474),(502,520),(532,566),(566,526),(592,474)],7,20);run([(512,488),(534,518),(558,490)],6,18)
run([(780,252),(766,290),(792,318),(822,300)],10,30)
run([(1072,424),(1088,456),(1112,482)],10,28)
n=len(holes)
def free(x,y,d):
    return all((x-h[0])**2+(y-h[1])**2>(d+max(h[2],h[3])*.8)**2 for h in holes[:n])
def dark(x,y,r=9,lev=-1.0):
    return m[max(0,int(y-r)):int(y+r),max(0,int(x-r)):int(x+r)].min()<lev-4
def field(x0,x1,y0,y1,px,py,rx,ry,ang=0,lev=-1.0):
    for j,y in enumerate(np.arange(y0,y1,py)):
        for x in np.arange(x0+(j%2)*px/2,x1,px):
            if free(x,y,8) and dark(x,y,9 if lev==-1 else 4,lev): holes.append((x,y,rx,ry,ang))
field(44,250,64,205,11.5,11.5,3.4,3.0,0)
field(278,1322,66,135,17,17,5.6,3.7,-1.0)
field(225,1330,486,584,17.5,16,6.2,3.5,0)
field(26,60,440,584,15,15,4,3.4,0)
field(255,1330,137,484,17,17,5.0,3.4,-.6,-4.5)
# Nothing may touch its neighbour.
keep=[]
for h in holes:
    if not(24<h[0]<W-24 and 58<h[1]<H-14): continue
    if any((h[0]-k[0])**2+(h[1]-k[1])**2<(min(h[2],h[3])+min(k[2],k[3])+2.5)**2 for k in keep): continue
    if any(np.hypot(h[0]-k[0],h[1]-k[1])<.86*(max(h[2],h[3])+min(k[2],k[3])) for k in keep): continue
    keep.append(h)
print(len(holes),len(keep))
S=2;im=Image.new('RGB',(W*S,H*S*2),(190,95,55));im.paste(Image.open('frieze.png').resize((W*S,H*S)),(0,H*S));d=ImageDraw.Draw(im)
for x,y,rx,ry,t in keep:
    k=np.linspace(0,2*np.pi,12,False);X=rx*np.cos(k);Y=ry*np.sin(k)
    d.polygon([((x+p*np.cos(t)-q*np.sin(t))*S,(y+p*np.sin(t)+q*np.cos(t))*S) for p,q in zip(X,Y)],fill=(70,15,15))

for l in ribs: d.line([(x*S,y*S) for x,y in l],fill=(240,170,110),width=4)
im.resize((1380,1200)).save('check.jpg')
# Metres on a side 4.6 long and 2 high: x from the corner, y up, half length, half width, turn.
u=4.6/W;v=2/H
holes=[[round(x*u,3),round(2-y*v,3),round(rx*u,4),round(ry*u,4),round(-t,2)] for x,y,rx,ry,t in keep]
ribs=[[round(float(c),3) for x,y in line for c in (x*u,2-y*v)] for line in ribs]
json.dump({'holes':holes,'ribs':ribs},open('frieze.json','w'),separators=(',',':'))
