"""join.py out.npz : the carved marble's body with the vine, the bundle, the raised arm and hand, the head and the hanging arm that were already laid on her plates, joined as distances into one stone"""
import sys,re,numpy as np,trimesh,igl
from scipy import ndimage as nd
from skimage.measure import marching_cubes
from solid import fair
h=.003;lo=np.array([-.36,-.012,-.285]);n=np.ceil((np.array([.29,2.165,.275])-lo)/h).astype(int);X,Y,Z=np.meshgrid(*[(lo[i]+np.arange(n[i])*h).astype('f4') for i in range(3)],indexing='ij',sparse=True)
s_=open(__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../garland/join.py').read();exec(s_[s_.index('sm=lambda'):s_.index('def poly')])   # su, field, even: the same as for the woman with the garland
def rod(a,b,ra,rb):a,b=np.array(a),np.array(b);u=b-a;t=np.clip(((X-a[0])*u[0]+(Y-a[1])*u[1]+(Z-a[2])*u[2])/(u@u),0,1);return (np.sqrt((X-a[0]-t*u[0])**2+(Y-a[1]-t*u[1])**2+(Z-a[2]-t*u[2])**2)-ra-t*(rb-ra)).astype('f4')
wide=lambda D:np.where(D>.026,nd.distance_transform_edt(D>0).astype('f4')*h,D).astype('f4')
B=field('o/body.npz',sole=(.096,.118));np.savez('o/B.npz',d=B[::2,::2,::2],lo=lo,h=2*h)
K=field('o/k6.npz');C=field('o/sm.npz')
# what the marble's own hand and chain left on her lap and right hip gives way to the calm shape
w=(sm((-X-.045)/.05)*sm((Y-1.14)/.06)*sm((1.40-Y)/.05)*sm((Z+.12)/.04)).astype('f4');B=B*(1-w)+nd.gaussian_filter(B,5)*w

# shoulders close what the marble's arms left
AL=np.load('o/arm.npz')['v'];top=AL[AL[:,1]>AL[:,1].max()-.03].mean(0);S=np.array([.170,1.665,-.095]);A=field('o/arm.npz')-.004
for a in(rod([.135,1.655,-.10],S,.052,.050),rod([.09,1.70,-.115],[.165,1.685,-.105],.034,.040),rod([.125,1.60,-.075],[.115,1.52,-.07],.045,.032),rod([.125,1.62,-.13],[.11,1.42,-.13],.044,.020),rod([.045,1.655,-.035],[.165,1.640,-.070],.040,.050),rod([.155,1.60,-.062],[.145,1.45,-.075],.052,.034),rod([-.11,1.64,-.09],[-.135,1.665,-.09],.055,.055),rod([-.105,1.60,-.08],[-.095,1.50,-.08],.045,.032)):B=su(B,a,.032)
B=su(B,(np.sqrt((X-.112)**2+(Y-1.598)**2+(Z-.000)**2)-.047).astype('f4'),(.012+.032*sm((Y-1.588)/.05)).astype('f4'))
J=su(B,A,(.006+.030*sm((Y-1.44)/.1)).astype('f4'))
from scipy.spatial.transform import Rotation as Ro
R=Ro.from_rotvec(np.load('o/laid2.npz')['x'][:3]).as_matrix();x_=np.load('o/laid2.npz')['x']
# the marble's own head in the pose laid on the plates; the body stops at the root of the neck
H=field('o/head.npz');r=np.sqrt((X-.075)**2+((Z+.115)*.8)**2);cut=Y-(1.745+.075*np.exp(-(r/.095)**2));t=sm((Y-1.6)/.05);J=J*(1-t)-su(-J,-cut.astype('f4'),.05)*t
l=np.load('o/headl.npz');l=l['v'][np.unique(l['f'])];top=l[:,1].max();s1=l[abs(l[:,1]-top+.085)<.008];c=np.array([0,top-.095,(s1[:,2].min()+s1[:,2].max())/2]);r_=np.array([np.ptp(s1[:,0])/2,.095,np.ptp(s1[:,2])/2]);hw=((c-[0,.648,.08])*x_[6])@R.T+x_[3:6];r_=r_*x_[6];print('skull',hw.round(3),r_.round(3))
sw,up_,fw=[(X-hw[0])*R[0,i]+(Y-hw[1])*R[1,i]+(Z-hw[2])*R[2,i] for i in range(3)]
al=np.minimum(np.sqrt(sw**2+(fw+.034)**2)-.060,(-.112-.10*fw-.5*np.maximum(-fw,0)*0-up_)*.97).astype('f4');Hn=np.maximum(-su(-H,-al,.012),1.80-Y);J=su(J,Hn,.04);J=su(J,rod([.062,1.74,-.118],hw-R[:,1]*.09-R[:,2]*.036-R[:,0]*.008,.073,.064),.03)
# under the jaw: throat and chin grow out of one another, without the edge where the marble's neck was cut
J=su(J,rod([.062,1.74,-.100],hw-R[:,1]*.090+R[:,2]*.012,.050,.040),.025);t=(sm((-.092+.30*np.maximum(fw-.03,0)-up_)/.02)*sm((up_+.215)/.03)*sm((.075-fw)/.02)*sm((.11-np.abs(sw))/.03)).astype('f4');J=J*(1-t)+nd.gaussian_filter(J,5)*t
t=(sm((.085-np.abs(X-.005))/.04)*sm((Y-.86)/.06)*sm((1.12-Y)/.05)).astype('f4');J=J*(1-t)+(nd.gaussian_filter(J,6)+.002)*t
# from the shape that stands: vine and bundle on her right, the raised arm and its hand
low=sm((.42-Y)/.08);vine=-su(-nd.gaussian_filter(K,.8),-np.maximum(X+.150-.072*sm((Y-1.74)/.06),Z+.03-.5*low-.5*sm((Y-1.43)/.05)).astype('f4'),(.004+.055*sm((Y-1.70)/.05)).astype('f4'));J=su(J,vine,.010)
def cap(a,b,ra):return rod(a,b,ra,ra)
arm=-su(-K,-cap([-.185,1.50,.015],[-.175,1.86,.03],.082),.02);J=su(J,arm,.018);J=su(J,rod([-.125,1.655,-.09],[-.19,1.50,-.005],.052,.045),.03)
# hair: a short cap that ends below the ear, its axes are the head's own
hair=(np.sqrt(((fw-.004)/(r_[2]-.004))**2+(sw/(r_[0]+.004))**2+(up_/(r_[1]+.012))**2)-1)*r_[0];hair=su(hair.astype('f4'),((np.sqrt((sw/(r_[0]+.014))**2+((up_+.045)/.075)**2+((fw+.012)/(r_[2]*.72))**2)-1)*.07).astype('f4'),.03)
line=.060-.050*sm((np.abs(sw)-.02)/.05)*sm((.045-up_)/.05)+.55*np.maximum(up_-.030,0)-.30*np.maximum(-up_-.02,0);hair=-su(-hair,-(fw-line).astype('f4'),.008);hair=-su(-hair,-(-(up_+.105-.25*np.maximum(-fw-.03,0))).astype('f4'),.014)
np.savez('o/hair.npz',c=hw,R=R,r=r_);sv=lambda p,D:np.savez(p,d=np.ascontiguousarray(D)[::2,::2,::2].astype('f2'),lo=lo,h=2*h);sv('o/her.npz',J);sv('o/skin.npz',np.minimum(J,hair));J=su(J,hair,.010)
def close(J,r,w):
    o=J<0;q=np.where(w.max((0,2))>.01)[0];a,b=max(q[0]-14,0),q[-1]+15;s=np.s_[:,a:b];d=nd.distance_transform_edt(~o[s])*h;d=(r-nd.distance_transform_edt(d<r)*h).astype('f4');d=nd.gaussian_filter(d,1.6)+.0015
    K=J.copy();w_=w[s];K[s]=J[s]*(1-w_)+su(J[s],d,.012)*w_;return K
J=close(J,.020,(sm((1.75-Y)/.05)*sm((Y-.25)/.05)*np.ones_like(J)).astype('f4'))
# the slab behind the legs and the square base
sl=np.maximum.reduce(np.broadcast_arrays(np.abs(X-.02)-.185,-.2295-Z,Z+.150+.12*np.maximum(Y-.93,0),Y-1.12)).astype('f4');J=su(J,sl,(.02+.05*sm((Y-.80)/.15)).astype('f4'))
wb=np.maximum.reduce(np.broadcast_arrays(np.abs(X-.050)-.065,-.20-Z,(Z+.055-.85*np.clip(X-.0,0,.085)+.02*sm((.40-Y)/.25))*.8,Y-1.02)).astype('f4');J=su(J,wb,.022) # stone left standing between the legs: A47983 shows no light there
bx=np.maximum.reduce(np.broadcast_arrays(np.abs(X+.007)-.229,np.abs(Z-.0025)-.2295,Y-.114,-Y)).astype('f4');q=sm((.112-Y)/.006);J=np.minimum(J,bx);J=J*(1-q)+bx*q
J=nd.gaussian_filter(J,.7);a,_=nd.label(J>0);J=np.where((J>0)&(a!=a[0,-1,0]),-.003,J)
v,f,_,_=marching_cubes(np.pad(J,1,constant_values=.03),0);m=trimesh.Trimesh((v-1)*h+lo,f,process=False);m=max(m.split(only_watertight=False),key=lambda p:len(p.faces));m.invert() if m.volume<0 else None
f=np.array(m.faces);v=fair(np.array(m.vertices),f,.008)
from snap import snap
bz=np.load('o/body.npz');hz=np.load('o/head.npz');gh=lambda p:sm((nd.map_coordinates(hair,((p-lo)/h).T,order=1,mode='nearest')-.002)/.004)
v,f=snap(v,f,bz['v'],bz['f'],lambda p:(p[:,1]<.25)&(p[:,1]>.112)&(p[:,0]>-.12)&(p[:,2]>-.19),lambda p:sm((.245-p[:,1])/.03))
v,f=snap(v,f,hz['v'],hz['f'],lambda p:np.linalg.norm(p-hw,axis=1)<.17,lambda p:gh(p)*sm((.165-np.linalg.norm(p-hw,axis=1))/.03)*sm((.055-(p-hw)@R[:,1])/.02)*sm(((p-hw)@R[:,1]+.100-.25*np.maximum((p-hw)@R[:,2]-.03,0))/.015))
v=fair(v,f,.0015);np.savez(sys.argv[1],v=v,f=f);print(len(v),m.volume)
