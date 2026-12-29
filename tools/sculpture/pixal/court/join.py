"""join.py out.npz [head.npz] : body from the calm coarse shape, feet, vine and basket from the fine one, the head from its own, larger reading, her left arm. All joined as distances"""
import sys,numpy as np,trimesh,igl
from scipy import ndimage as nd
from skimage.measure import marching_cubes
from solid import fair
h=.003;lo=np.array([-.36,-.012,-.285]);n=np.ceil((np.array([.275,2.165,.255])-lo)/h).astype(int);X,Y,Z=np.meshgrid(*[(lo[i]+np.arange(n[i])*h).astype('f4') for i in range(3)],indexing='ij');BW=.024
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
def su(a,b,k):t=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-t)+a*t-k*t*(1-t)
def field(p,BW=BW):
    z=np.load(p);v,f=np.asfortranarray(z['v'].astype(float)),np.asfortranarray(z['f'].astype('i4'));near=np.zeros(tuple(n),bool);i=np.round((v-lo)/h).astype(int);i=i[((i>=0)&(i<n)).all(1)];near[tuple(i.T)]=1;near=nd.binary_dilation(near,np.ones((3,3,3)),iterations=int(BW/h));q=np.argwhere(near);g=np.asfortranarray(lo+q*h);k=np.abs(igl.fast_winding_number(v,f,g))>.5;d=np.sqrt(igl.point_mesh_squared_distance(g,v,f.astype('i8'))[0]);D=np.full(tuple(n),BW,'f4');D[near]=np.where(k,-d,d).clip(-BW,BW)
    a,_=nd.label(~near);D[(~near)&(a!=a[0,-1,0])]=-BW;return D
A=field('o/sm.npz');B=field('o/b3.npz')
wf=1-sm((Y-.13)/.1);wv=sm((-X-.15)/.03)*sm((-Z-.03)/.04)*sm((1.72-Y)/.06+1)
def ball(c,r,s):return (np.sqrt(((X-c[0])/s[0])**2+((Y-c[1])/s[1])**2+((Z-c[2])/s[2])**2)-r).astype('f4')
for c in([.089,1.630,.001],[-.034,1.630,.003]):A=su(A,ball(c,.049,(1.06,1,1)),.010+.030*sm((Y-1.600)/.05)) # round, with a clear lower edge: A47966S shows it on her left, the other is inferred alike
Bs=nd.gaussian_filter(np.where(nd.grey_opening(-B,(7,7,7))*-1-B>.0025,nd.grey_opening(-B,(7,7,7))*-1,B),2.);pl=.55*sm((1.54-Y)/.07)*sm((Y-.1)/.05)*(1-.7*sm((.10-np.abs(Y-1.15))/.05)*sm((-X-.02)/.05));A=A*(1-pl)+Bs*pl # firm planes on the limbs, from the fine shape
B2=nd.gaussian_filter(nd.grey_closing(-B,(9,9,9))*-1,4);B2=np.where(X<-.1,B2,B);D=A*(1-wf)+B*wf;D=D*(1-wv)+(B2*(1-wf)+B*wf)*wv # the vine's leaves come from the photograph, so its holes are stopped first
q=np.load('o/laid.npz')['x'];from scipy.spatial.transform import Rotation as Ro
R=Ro.from_rotvec(q[:3]).as_matrix();L=[((X-q[3])*R[0,i]+(Y-q[4])*R[1,i]+(Z-q[5])*R[2,i])/q[6]+[0,.648,.08][i] for i in range(3)] # her head's own measures: left, up, forward
H=field('o/laid.npz',.06);x,y,z=L
wb=sm((-X-.05)/.025)*sm((Y-1.70)/.05)
# the body stops at the root of the neck
r=np.sqrt((X-.075)**2+((Z+.115)*.8)**2);cut=Y-(1.745+.075*np.exp(-(r/.095)**2));A2=-su(-D,-cut,.05);D=D*(1-sm((Y-1.6)/.05))+A2*sm((Y-1.6)/.05)
neck=su(H,(1.80-Y).astype('f4'),1e-6);neck=np.maximum(H,r-.072-.3*sm((Y-1.825)/.025));neck=np.maximum(neck,1.80-Y);J=su(D,neck,.05)
# a short cap of hair: ends below the ear, as the front photograph shows; its strands are inferred
line=.082+.80*np.maximum(y-.70,-.03)+2.2*np.maximum(y-.752,0)+.004*np.sin(x*70+.6)+.002*np.sin(x*190);low=.628-.035*sm((.02-z)/.05);e=np.minimum(np.minimum(line-z,(y-low)*1.1),.1)
side=sm((.80-y)/.13);T=(.001+.024*side)*np.sqrt(np.clip(e/.04,0,1))
az=np.arctan2(z-.045,np.abs(x)+.004);lat=np.arctan2(y-.72,np.hypot(x,z-.05));wav=az*23+1.1*np.sin(lat*5+az*2)+np.sign(x)*.7;T=T+(.0019*np.sin(wav)+.0011*np.sin(wav*2.3+1.7*lat)+.0016*np.sin(lat*13+5*az+2*np.sin(az*7))+.0011*np.sin(lat*29-9*az))*sm(e/.02)
K=np.where(e>0,nd.gaussian_filter(H,2.2)*(1-side)+(nd.gaussian_filter(H,6)-.003)*side-T,.06).astype('f4');J=su(J,K,.003)
S=nd.gaussian_filter(J,4);q=sm((.10-np.abs(Y-1.765))/.05)*sm((r-.085)/.04);J=J*(1-q)+S*q;B=np.where(X<0,nd.gaussian_filter(B,1.6),B);D=J*(1-wb)+np.minimum(B,J)*wb
U=field('o/hand.npz')-.002;t=sm((.075-np.sqrt((X+.19)**2+(Y-1.735)**2+(Z-.015)**2))/.05);p=-.62*X+.18*(Y-1.80)+.76*Z;lat_=.775*X+.63*Z+.128;q=sm((.062-np.abs(lat_))/.018)*sm((Y-1.75)/.03)*sm((1.925-Y)/.045)*sm((p-.10)/.02);D=D*(1-q)+np.maximum(D,p-.156)*q;U=U-.004*t;D=su(D,U,.004+.035*t);t=t*sm((1.77-Y)/.03);D=D*(1-t)+nd.gaussian_filter(D,4)*t
G=field('o/arm.npz')-.0085*sm((Y-1.02)/.1)-.003;D=su(D,G,.022*sm((Y-1.35)/.2)+.007)
# the square base and the plain block behind her, with straight faces
bx=np.maximum.reduce([np.abs(X+.007)-.229,np.abs(Z-.0025)-.2295,Y-.114,-Y]);q=sm((.112-Y)/.006);D=np.minimum(D,bx);D=D*(1-q)+bx*q
q=sm((-Z-.12)/.03)*sm((X+.13)/.03)*sm((.93-Y)/.05)*sm((Y-.13)/.02);D=D*(1-q)+np.maximum(nd.gaussian_filter(D,(6,6,6)),-1)*q
D=nd.gaussian_filter(D,.8);v,f,_,_=marching_cubes(np.pad(D,1,constant_values=BW),0);m=trimesh.Trimesh((v-1)*h+lo,f,process=False);m=max(m.split(only_watertight=False),key=lambda p:len(p.faces));m.invert() if m.volume<0 else None
v=fair(np.array(m.vertices),np.array(m.faces),.008);np.savez(sys.argv[1],v=v,f=np.array(m.faces));print(len(v),m.volume)
