"""Gilded lion mask of the attic: brow, muzzle and open jaw placed from A47919S and italie-5, mane inferred."""
import sys,pathlib; sys.path[:0]=[str(pathlib.Path(__file__).parent),str(pathlib.Path(__file__).parent.parent/'sculpture')]
import numpy as np, cv2
from scipy import ndimage as N
import glory as G
from compose import relit, show
S=260;C=.5/S
def build():
    G.C=C;G.W=G.H=S;G.X0,G.Y1=-.25,.25
    G.gx,G.gy=np.meshgrid(G.X0+(np.arange(S)+.5)*C,G.Y1-(np.arange(S)+.5)*C);X,Y=G.gx,G.gy
    K=.23
    def T(p,r,h): return G.tube([(a*K,b*K) for a,b in p],np.array(np.atleast_1d(r))*K,np.array(np.atleast_1d(h))*K)
    def E(x,y,a,b,h,p=.5): return h*K*np.clip(1-((X/K-x)/a)**2-((Y/K-y)/b)**2,0,1)**p
    z=E(0,-.02,.93,1.0,.42)
    # two rings of mane locks, each curling at its tip
    for ring,(rad,n,l,h) in enumerate(((.62,21,.40,.50),(.44,16,.34,.66))):
        for k in range(n):
            t=np.pi/2+(k-(n-1)/2)*(1.72*np.pi/n)
            if ring==1 and abs(np.sin(t))<.2 and False: continue
            c,s=np.cos(t),np.sin(t);w=.10 if k%2 else -.10
            z=np.maximum(z,T([(rad*c,rad*s),((rad+l*.5)*c-w*s,(rad+l*.5)*s+w*c),((rad+l)*c+w*.8*s,(rad+l)*s-w*.8*c)],[.10,.105,.03],[h,h*.92,h*.55]))
    face=np.maximum.reduce([E(0,.12,.52,.62,.74),E(0,.42,.40,.26,.80)])
    z=np.maximum(z,face)
    for s in (-1,1):
        z=np.maximum(z,T([(.08*s,.30),(.24*s,.36),(.42*s,.25)],[.10,.12,.07],[.98,.95,.74]))      # brows
        z=np.maximum(z,E(.40*s,-.10,.22,.26,.80))                                                  # cheeks
        z=np.maximum(z,E(.60*s,.46,.15,.15,.80)-E(.60*s,.45,.075,.08,.26))                          # ears
        z=np.maximum(z,E(.17*s,-.19,.21,.17,1.18))                                                 # muzzle pads
    z=np.maximum(z,T([(0,.40),(0,.16),(0,-.04)],[.09,.115,.155],[.90,1.08,1.24]))                    # nose bridge
    z=np.maximum(z,E(0,-.05,.17,.10,1.32))
    z=np.maximum(z,E(0,-.62,.24,.17,.92))                                                          # jaw
    for k in range(-2,3): z=np.maximum(z,T([(.09*k,-.70),(.11*k,-.88),(.09*k,-.99)],[.06,.06,.02],[.74,.66,.42]))
    mouth=G.mask([(x*K,y*K) for x,y in [(-.28,-.31),(-.13,-.38),(0,-.34),(.13,-.38),(.28,-.31),(.22,-.49),(0,-.54),(-.22,-.49)]])
    z=z*(1-mouth)+mouth*.45*K
    for s in (-1,1):
        z=z-T([(.13*s,.20),(.23*s,.22),(.32*s,.17)],[.05,.075,.045],[.20,.26,.16]);z=np.maximum(z,E(.225*s,.195,.06,.045,.86))
        z=z-T([(.07*s,-.07),(.12*s,-.045)],[.03,.035],.18)
        z=np.maximum(z,T([(.17*s,-.33),(.17*s,-.41)],[.035,.012],[1.0,.95]))
    return N.gaussian_filter(np.clip(z,0,None),1.3)
if __name__=='__main__':
    z=build();np.savez('lion-rel.npz',h=z,cell=C)
    r=[show(relit(z,l,C),1.2) for l in ((-.80,.27,.54),(-.32,.81,.5),(.75,.35,.56))]
    cv2.imwrite('lionm.png',cv2.resize(np.hstack(r),None,fx=2,fy=2)); s=cv2.resize(r[0],(46,46),interpolation=cv2.INTER_AREA);cv2.imwrite('lions.png',cv2.resize(s,(300,300)))
