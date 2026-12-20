"""Native Rol 751 intrados brightness along the SW reveal's local -Z, in metres."""
from pathlib import Path
import json
import numpy as np
from PIL import Image
folder = Path(__file__).resolve().parent
M = np.array(json.loads((folder.parent/'P.json').read_text())).reshape(4,4).T
A = [-5,1.9,9.3,16.2,23,30.2,37.1,43.8,49.5,55]
def point(k,t):
    # Same 14-segment profile as course() and linearly interpolate in the section.
    i = min(13,int(t*14))
    f = t * 14 - i
    def element(v):
        theta = np.radians(A[k] + v*(A[k+1]-A[k]))
        r = 2.875 - .069 * np.maximum(0,np.sin(v*np.pi))**.64
        u = -r * np.cos(max(0,theta))
        y = -4.816 + v*(.316 + 2.875*np.sin(np.radians(A[1]))) if k==0 else -4.5 + r*np.sin(theta)
        return np.array([u,y])
    return element(i/14)*(1-f) + element((i+1)/14)*f
def proj(k,t,d):
    a,y = point(k,t)
    q = (M @ np.array([a,y,0.,1.]))[:,None] - M[:,2,None]*np.atleast_1d(d)
    return q[:2]/q[3]
if __name__ == '__main__':
    for k in range(9):
        print(k,' '.join('%4d/%4d'%(u,v) for u,v in proj(k,.5,[0,.29,.61,.88,1.16,1.44]).T))
def sample(img,px):
    x,y=px
    i=x.astype(int);j=y.astype(int)
    return ((1-y+j)*((1-x+i)*img[j,i]+(x-i)*img[j,i+1])+
            (y-j)*((1-x+i)*img[j+1,i]+(x-i)*img[j+1,i+1]))
def line(k,t,im,d):
    return sample(im,proj(k,t,d))
def peaks(p,d):
    out=[]
    for i in range(13,len(d)-14):
        if max(p[i-3:i+4])>p[i]:continue
        off=np.linspace(np.mean(p[i-13:i-8]),np.mean(p[i+9:i+14]),21)
        c=p[i-10:i+11]-off
        if c[10] < 3: continue
        l=r=10
        while l and c[l-1]>.5*c[10]:l-=1
        while r<20 and c[r+1]>.5*c[10]:r+=1
        if l==0 or r==20: continue
        out.append((round(c[10],1),round(d[i],3),round((r-l+1)*(d[1]-d[0]),3)))
    return sorted(out,reverse=True)
def extract():
    f=Path.cwd()/'public/photos/full/751.jpg'
    im=np.array(Image.open(f).crop((7100,3300,7900,4660)).convert('L'),float)
    d=np.arange(0,1.45,.005)
    for k in range(7):
        lines=np.array([sample(im,proj(k,t,d)-np.array([7100.5,3300.5])[:,None]) for t in np.arange(.22,.8,.04)])
        for seg,part in enumerate([lines,lines[:5],lines[5:10],lines[10:]]):
            p=np.median(part-np.median(part,axis=1)[:,None],axis=0)
            print(k,seg,' '.join('%g@%g(%g)'%row for row in peaks(p,d)[:5]))
if __name__ == '__main__': extract()
