"""join.py out.npz : calm body and garland masses from the coarse shape, measured head. All joined as distances. Also o/wrap.npz: which skin is garland"""
import sys,numpy as np,trimesh,igl
from scipy import ndimage as nd
from skimage.measure import marching_cubes
from solid import fair
h=.003;lo=np.array([-1.96,-.112,10.74]);n=np.ceil((np.array([-1.36,1.80,11.58])-lo)/h).astype(int);X,Y,Z=np.meshgrid(*[(lo[i]+np.arange(n[i])*h).astype('f4') for i in range(3)],indexing='ij',sparse=True)
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
def su(a,b,k):t=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-t)+a*t-k*t*(1-t)
def field(p,BW=.03):
    z=np.load(p);v,f=np.asfortranarray(z['v'].astype(float)),np.asfortranarray(z['f'].astype('i4'));near=np.zeros(tuple(n),bool);i=np.round((v-lo)/h).astype(int);i=i[((i>=0)&(i<n)).all(1)];near[tuple(i.T)]=1;near=nd.binary_dilation(near,np.ones((3,3,3)),iterations=int(BW/h));q=np.argwhere(near);g=np.asfortranarray(lo+q*h);k=np.abs(igl.fast_winding_number(v,f,g))>.5;d=np.sqrt(igl.point_mesh_squared_distance(g,v,f.astype('i8'))[0]);D=np.full(tuple(n),BW,'f4');D[near]=np.where(k,-d,d).clip(-BW,BW)
    a,_=nd.label(~near);D[(~near)&(a!=a[0,-1,0])]=-BW;return D
def poly(p):p=np.array(p,float);return lambda y:np.interp(y,p[:,1],p[:,0])
# her body seen from the front (west): z of its two edges by height
zl=poly([(11.03,-.2),(11.03,.0),(11.09,.12),(11.075,.4),(11.0,.62),(10.97,.8),(10.965,1.0),(10.965,1.15),(11.0,1.28),(10.92,1.42),(10.95,1.6),(10.9,2)]);zr=poly([(11.34,-.2),(11.34,.0),(11.33,.12),(11.355,.4),(11.36,.52),(11.385,.7),(11.38,.9),(11.335,1.05),(11.33,1.09),(11.38,1.135),(11.41,1.3),(11.41,1.5),(11.34,1.62),(11.3,2)])
HAIR=1;EY=np.load('o/rest.npz')['eyeL']
if __name__=='__main__':
    A=field('o/s1.npz')
    zl_,zr_=zl(Y).astype('f4'),zr(Y).astype('f4');arm=sm((Z-10.80)/.01)*sm((10.965-Z)/.015)*sm((Y-.66)/.05)*sm((1.40-Y)/.05)*sm((-1.70-X)/.02)
    body=np.maximum(sm((Z-zl_)/.02+.5)*sm((zr_-Z)/.02+.5)*sm((-1.66-X)/.05),0*arm)
    body=nd.gaussian_filter(np.broadcast_to(body,A.shape).astype('f4'),4);S=nd.gaussian_filter(A,7);S=S*sm((.115-np.abs(0*Y))/.1) if 0 else S
    C=nd.gaussian_filter(A,1.7);C=C+.9*(1-sm((Y-1.20)/.04)*sm((1.43-Y)/.04))*(nd.gaussian_filter(A,3)-nd.gaussian_filter(A,11));D=C*body+(S-.004)*(1-body)
    D=nd.gaussian_filter(D,1.2)
    # her head, neck led into the body
    H=field('o/laid.npz',.06);q=np.load('o/laid.npz')['x'];from scipy.spatial.transform import Rotation as Ro
    R=Ro.from_rotvec(q[:3]).as_matrix();L=[((X-q[3])*R[0,i]+(Y-q[4])*R[1,i]+(Z-q[5])*R[2,i])/q[6]+[0,.66,.08][i] for i in range(3)]
    # her face from a really carved marble (carved.py), under her own hair
    x,y,z=L;C_=field('o/carved.npz',.06);t=sm((z-.040-.25*np.abs(y-.67))/.035)*sm((y-.575-.45*np.clip(.115-z,0,.1))/.05)*sm((.80-y)/.03);H0=H;H=H*(1-t)+C_*t
    x,y,z=L;headzone=sm((y-.585+.25*np.clip(z-.05,0,.1))/.03)*sm((.17-np.sqrt(x**2+(y-.70)**2+(z-.05)**2))/.02)
    r=np.sqrt(x**2+(z-.02)**2);neck=np.maximum(H,r-.062-.4*sm((y-.560)/.03));neck=np.maximum(neck,.46-y)
    D=np.maximum(D,-(.0+.0)+0*D) if 0 else D
    rem=np.maximum(np.maximum((.572+.22*np.clip(z-.05,0,.1)-y)*q[6],(np.sqrt(x**2+(y-.70)**2+(z-.05)**2)-.165)*q[6]),X+1.60);D=-su(-D,rem.astype('f4'),.028)
    # stone behind the knee where the coarse shape had a hole; flat back; foot of the garland inside its plinth
    q_=np.sqrt(((X+1.685)/.075)**2+((Y-.52)/.17)**2+((Z-11.335)/.06)**2);D=su(D,((q_-1)*.05).astype('f4'),.03)
    # her left leg, as broad as both plates show it: the thigh lies against the garland, no gap
    lg=np.array([(.20,-1.795,11.285,.040),(.34,-1.80,11.285,.055),(.50,-1.838,11.283,.068),(.70,-1.79,11.285,.084),(.90,-1.745,11.272,.088),(1.02,-1.71,11.24,.080)])
    cx,cz,cr=[np.interp(Y,lg[:,0],lg[:,i]) for i in(1,2,3)];cx,cz,cr=[nd.gaussian_filter1d(c,14,axis=1) for c in(cx,cz,cr)]
    q_=np.sqrt((X-cx)**2+(Z-cz)**2)-cr+.6*np.maximum(np.maximum(.24-Y,Y-.98),0);D=su(D,q_.astype('f4'),.035)
    D=-su(-D,-np.maximum(X+1.497,10.775-Z).astype('f4'),.02)
    J=su(D,neck.astype('f4'),.004+.040*(1-sm((y-.57)/.05)))
    # her hair: a smooth cap parted from the face, full over the ear, ending in a lock at the jaw, as the sunlit side shows
    for s_ in():J=np.minimum(J,((np.sqrt((x-s_*EY[0])**2+(y-EY[1])**2+(z-EY[2]-.0012)**2)-.0122)*q[6]).astype('f4'))
    if HAIR:
        t=sm((z-.06)/.05)*sm((.80-y)/.05);HS=nd.gaussian_filter(H0*(1-.7*t)+H*.7*t,4);line=.134-.42*np.maximum(.73-y,0)+.12*sm((y-.733+.25*np.abs(x))/.012);e=np.minimum(line-z,(y-(.596+.3*np.maximum(.02-z,0)))*1.1);e=np.minimum(e,.1)
        side=sm((.79-y)/.12);T=(.009-.0045*sm((z-.09)/.03)+.013*side)*np.clip(e/.045,0,1)**.7;az=np.arctan2(z-.045,np.abs(x)+.004);T=T+(.0005*np.sin(az*30+3*np.sin(y*22))+.0004*np.sin(az*71+4*np.sin(y*31+1)))*sm(e/.02)
        J=su(J,np.where(e>0,HS-T,.06).astype('f4'),.003)
    t=sm((.105-np.sqrt((X+1.72)**2+((Y-1.49)*.9)**2+(Z-11.385)**2))/.04)*sm((Y-1.44)/.02);J=J*(1-t)+np.maximum(J,-(X+1.735)-(Y-1.5)*.35)*t # the model's mitten goes
    for c_,r_ in(((-1.753,1.335,11.082),.046),((-1.754,1.303,11.230),.047)): # round and distinct, the right one stands out from her outline in both plates
        q_=np.sqrt((X-c_[0])**2+(Y-c_[1])**2+(Z-c_[2])**2)-r_;J=su(J,q_.astype('f4'),.018+.034*sm((Y-c_[1]+.01)/.05))
    U=field('o/arm.npz');V_=field('o/handR.npz');U=su(np.maximum(U,.880-Y),np.maximum(V_,Y-.905),.024);J=su(J,U,.008+.045*sm((Y-1.22)/.12)) # her right hand is a carved one
    for a,b,k in((np.array([-1.715,1.515,11.395]),np.array([-1.665,1.38,11.425]),.021),): # the roll of leaves in her grip
        u=((X-a[0])*(b-a)[0]+(Y-a[1])*(b-a)[1]+(Z-a[2])*(b-a)[2])/((b-a)@(b-a));u=np.clip(u,0,1);J=su(J,(np.sqrt((X-a[0]-u*(b-a)[0])**2+(Y-a[1]-u*(b-a)[1])**2+(Z-a[2]-u*(b-a)[2])**2)-k).astype('f4'),.03)
    t=sm((.17-Y)/.09);J=J*(1-t)-su(-J,(-(-1.785-X)).astype('f4')*np.ones_like(J),.02)*t*1.0
    J=J+.010*sm((.21-Y)/.09)*sm((-1.73-X)/.02)*sm((Z-11.055)/.015)*sm((11.325-Z)/.01)
    t=sm((.110-Y)/.03)*sm((-1.715-X)/.02)*sm((Z-11.055)/.015)*sm((11.325-Z)/.01);J=J*(1-t)+.03*t
    for p,k in(('hand',.010),('footL',.022),('footR',.022)):
        U=field(f'o/{p}.npz')
        if p!='hand':U=U+np.maximum(Y-.15,0)*.12
        J=su(J,U,k*(1+2*sm((1.475-Y)/.03) if p=='hand' else 1.4*sm((Y-.055)/.05))+.002)
    S=nd.gaussian_filter(J,5);t=np.maximum(sm((Y-.085)/.02)*sm((.17-Y)/.03)*sm((-1.72-X)/.02)*sm((Z-11.055)/.015)*sm((11.325-Z)/.01),sm((.055-np.abs(Y-1.43))/.035)*sm((.06-np.sqrt((X+1.76)**2+(Z-11.365)**2))/.02));J=J*(1-t)+S*t
    bx=np.maximum.reduce(np.broadcast_arrays(-1.882-X,X+1.55,10.99-Z,Z-11.305,Y-.022,-.0835-Y)).astype('f4');t=sm((.03-Y)/.008)*sm((-1.76-X)/.02);J=J*(1-t)+np.maximum(J,-1.882-X)*t;J=np.where((X<-1.80)&(Y<.022)&(Z>10.99)&(Z<11.305),bx,np.minimum(J,bx))
    J=np.maximum(J,-.0835-Y);J=nd.gaussian_filter(J,.7)
    a,_=nd.label(J>0);J=np.where((J>0)&(a!=a[0,-1,0]),-.003,J)
    v,f,_,_=marching_cubes(np.pad(J,1,constant_values=.03),0);m=trimesh.Trimesh((v-1)*h+lo,f,process=False);m=max(m.split(only_watertight=False),key=lambda p:len(p.faces));m.invert() if m.volume<0 else None
    v=fair(np.array(m.vertices),np.array(m.faces),.010);np.savez(sys.argv[1],v=v,f=np.array(m.faces));print(len(v),m.volume)
