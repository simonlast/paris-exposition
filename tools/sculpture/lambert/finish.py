# the last two steps of asm2.py on its saved fields, then the stretch above the base
import numpy as np,trimesh
from scipy import ndimage as nd
from skimage.measure import marching_cubes
from feet import feet,raised
from headset import mv,low
HD=lambda p:np.where(np.asarray(p,float)[...,1:2]>.40,mv(p),low(p))   # strokes on the head move with it
Q=np.load('fields.npz');lo,h,top=Q['lo'],float(Q['h']),float(Q['top']);K,M,B=[np.load(q) for q in('fK0.npy','fM0.npy','fB.npy')];g=[lo[i]+np.arange(K.shape[i])*h for i in range(3)]
# the child's back keeps the folds the photograph shows; only his nape is cleaned, where the hair's edge was scratched
j0,j1=int((-.375-lo[1])/h),int((-.13-lo[1])/h);K[:,j0:j1]=nd.gaussian_filter(K[:,j0-9:j1+9],.0026/h)[:,9:-9]
hc_=np.array([-.040,-.067,.137]);i0=((hc_-.075-lo)/h).astype(int);i1=((hc_+.075-lo)/h).astype(int);sl=tuple(slice(p,q) for p,q in zip(i0,i1));gg=np.stack(np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij'),-1);S=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1))
ear=np.minimum(*[np.linalg.norm((gg-e)*[1,.8,1],axis=-1) for e in([-.0055,-.066,.163],[-.075,-.068,.110])]);bk=(gg-hc_)@np.array([-.6,0,.79]);nw=(S((bk+.010)/.012)*S((gg[...,1]+.116)/.014)*S((-.022-gg[...,1])/.050)*S((ear-.0125)/.006)).astype('f4');Fc=K[sl]
for _ in range(7):Fc=Fc*(1-nw)+nd.gaussian_filter(Fc,.0050/h)*nw
K[sl]=Fc
from hands import fit_hands
from hold import her_hand,his_arm,SHO,ELB,MID,A as ARM
from hand import her_right,smin as sm_
from fist import fist
M=fit_hands(M,g,lo,Q['n'],h,bare=True)
def put(F,c_,r_,fn,k_):
    i0=np.maximum(((np.array(c_)-r_-lo)/h).astype(int),0);i1=((np.array(c_)+r_-lo)/h).astype(int);sl=tuple(slice(p,q) for p,q in zip(i0,i1));P_=np.stack(np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij'),-1);F[sl]=np.clip(sm_(F[sl],fn(P_)/h,k_/h),-5,5);return F
# her left forearm stays whole down to the wrist: no ring where the hand begins
M0_=np.load('fM0.npy',mmap_mode='r');i0=((np.array([.080,-.03,.045])-lo)/h).astype(int);i1=((np.array([.175,.13,.140])-lo)/h).astype(int);sl=tuple(slice(p,q) for p,q in zip(i0,i1));xx,yy,zz=np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij')
ax=np.interp(yy,[.02,.05,.08,.10,.13],[.1267,.1233,.1190,.1155,.1105]);az=np.interp(yy,[.02,.05,.08,.10,.13],[.0931,.0920,.0892,.0875,.0850]);M[sl]=np.where(np.hypot(xx-ax,zz-az)<.034,np.maximum(M0_[sl],(.020-yy)/h),M[sl])
M=put(M,(.133,-.005,.09),.075,her_hand,.0065);M=put(M,(-.055,.025,.07),.075,lambda P:her_right(P+[0,.0130,0]),.010)
K=put(K,(-.066,.006,.053),.045,lambda P:fist(P,np.array([-.0655,.0085,.0535]),np.array([-.02,1.,.12]),np.array([.25,0,1.])),.006)
# his left arm, from the elbow on, and his fist in her palm
i0=((np.array([-.02,-.18,.05])-lo)/h).astype(int);i1=np.minimum(((np.array([.18,.02,.18])-lo)/h).astype(int),K.shape);sl=tuple(slice(p,q) for p,q in zip(i0,i1));P_=np.stack(np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij'),-1)
stub=np.maximum(K[sl],((P_-(SHO+.15*(ELB-SHO)))@ARM)/h)<0;stub=nd.distance_transform_edt(~stub)-nd.distance_transform_edt(stub);stub=nd.gaussian_filter(stub.astype('f4'),.0030/h)   # whole distances: the join is wide
K[sl]=np.where((P_-SHO)@ARM>-.012,np.clip(sm_(stub,his_arm(P_)/h,.022/h),-5,5),K[sl])
np.save('fM2.npy',M)
hisL,hisR=np.array([.006,.064]),np.array([.027,.124]);K=feet(K,g,lo,h,top,[(hisR,(.92,-.30),1),(hisL,(-.80,-.55),-1)],hisL-hisR)
M[:,:int((top+.022-lo[1])/h)]=5;M=raised(M,g,lo,h,top,(.108,0.),(-.68,.73),-1,np.radians(18),peg=False);M=raised(M,g,lo,h,top,(-.045,-.026),(-.95,.31),1,np.radians(21),peg=False)
# the edge of the hollow at her throat was a crest, like a collar: soften it to a collarbone, and leave the chin alone
ln=low([[-.040,.338,.080],[-.012,.349,.079],[.001,.356,.076],[.011,.362,.066],[.024,.362,.050],[.036,.358,.030]]);i0=((ln.min(0)-.04-lo)/h).astype(int);i1=((ln.max(0)+.04-lo)/h).astype(int);sl=tuple(slice(p,q) for p,q in zip(i0,i1));gg=np.stack(np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij'),-1);dl=np.full(gg.shape[:3],9.)
for p,q in zip(ln[:-1],ln[1:]):t_=np.clip((gg-p)@(q-p)/((q-p)@(q-p)),0,1);dl=np.minimum(dl,np.linalg.norm(gg-p-t_[...,None]*(q-p),axis=-1))
CHIN=mv(np.array([-.048,.386,.090]));S=lambda x:(lambda t:t*t*(3-2*t))(np.clip(x,0,1));wl=(S((.028-dl)/.018)*S((np.linalg.norm(gg-CHIN,axis=-1)-.020)/.010)).astype('f4');Fc=M[sl]
for _ in range(7):Fc=Fc*(1-wl)+nd.gaussian_filter(Fc,.0055/h)*wl
M[sl]=Fc
# the fold at the side of her throat, a stray nub of hair, and a nape: a shallow furrow down to the last bone of the neck
def along(ln,pad):
    ln=HD(np.array(ln));i0=((ln.min(0)-pad-lo)/h).astype(int);i1=((ln.max(0)+pad-lo)/h).astype(int);sl=tuple(slice(p,q) for p,q in zip(i0,i1));G_=np.stack(np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij'),-1);d_=np.full(G_.shape[:3],9.)
    for p,q in zip(ln[:-1],ln[1:]):t_=np.clip((G_-p)@(q-p)/((q-p)@(q-p)),0,1);d_=np.minimum(d_,np.linalg.norm(G_-p-t_[...,None]*(q-p),axis=-1))
    return sl,d_,G_
def ease(sl,w_,s_,n_):
    q_=M[sl];w_=w_.astype('f4')
    for _ in range(n_):q_=q_*(1-w_)+nd.gaussian_filter(q_,s_/h)*w_
    M[sl]=q_
sl,d_,G_=along([[-.0988,.3699,.0267],[-.0896,.3553,.0400],[-.0657,.3518,.0445],[-.0447,.3418,.0503],[-.0249,.3406,.0510]],.04);ease(sl,S((.027-d_)/.017)*S((np.linalg.norm(G_-CHIN,axis=-1)-.022)/.010),.0055,8)
sl,d_,G_=along([[-.1075,.4480,.0030],[-.1090,.4500,.0060]],.03);ease(sl,S((.015-d_)/.009),.0032,6)
sl,d_,G_=along([[-.0773,.4440,-.0130],[-.0773,.4107,-.0313],[-.0765,.3860,-.0430]],.03);M[sl]=np.clip(M[sl]+(.0008/h*np.exp(-(d_/.0105)**2)).astype('f4'),-5,5)
sl,d_,G_=along([[-.0750,.3660,-.0520],[-.0745,.3640,-.0530]],.03);M[sl]=np.clip(M[sl]-(.0011/h*np.exp(-(d_/.0140)**2)).astype('f4'),-5,5)
sl,d_,G_=along([[.1255,.034,.0929],[.1268,.012,.0940]],.05);ease(sl,S((.034-d_)/.010)*S((G_[...,1]+.004)/.014)*S((.074-G_[...,1])/.014),.0030,4)
sl,d_,G_=along([[-.0660,.070,.0230],[-.0600,.046,.0410]],.05);q_=(G_-[-.0592,.0435,.0440])@np.array([.07,-.55,.83]);ease(sl,S((.024-d_)/.006)*S((.004-q_)/.010)*S((q_+.045)/.02),.0026,3)
# after two critics: smaller, firmer breasts that grow out of the chest, no pit beside the arm; a softer waist; a clean hand on the thigh
def swell(F,pts,r_,k_):
    ln=HD(np.array(pts,float));i0=((ln.min(0)-.03-lo)/h).astype(int);i1=((ln.max(0)+.03-lo)/h).astype(int);sl=tuple(slice(p,q) for p,q in zip(i0,i1));G_=np.stack(np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij'),-1);d_=np.full(G_.shape[:3],9.)
    for p,q in zip(ln[:-1],ln[1:]):t_=np.clip((G_-p)@(q-p)/((q-p)@(q-p)),0,1);d_=np.minimum(d_,np.linalg.norm(G_-p-t_[...,None]*(q-p),axis=-1))
    F[sl]=np.clip(sm_(F[sl],(d_-r_)/h,k_/h),-5,5)
swell(M,[[-.0070,.3060,.0800],[-.0010,.2960,.0800]],.0085,.016)
sl,d_,G_=along([[-.0100,.3130,.0820],[-.0010,.3000,.0880],[-.0010,.2890,.0870]],.04);ease(sl,S((.022-d_)/.013),.0045,6)
sl,d_,G_=along([[-.0170,.3260,.0740],[-.0350,.3280,.0800]],.04);ease(sl,S((.020-d_)/.012),.0050,5)
swell(M,[[-.0350,.0660,.0290],[-.0320,.0540,.0340],[-.0320,.0420,.0420],[-.0285,.0320,.0520]],.0060,.008)
sl,d_,G_=along([[-.0350,.0660,.0290],[-.0320,.0540,.0340],[-.0320,.0420,.0420],[-.0285,.0320,.0520],[-.0263,.0265,.0590]],.03);ease(sl,S((.013-d_)/.007),.0026,6)
sl,d_,G_=along([[-.0464,.3115,.0643],[-.0395,.3180,.0660],[-.0392,.3240,.0640]],.04);ease(sl,S((.018-d_)/.012),.0045,6)
# the parting: a soft line, not a trench
sl,d_,G_=along([[-.0832,.5071,.0481],[-.0820,.5000,.0790],[-.0816,.4880,.0979],[-.0816,.4652,.1131],[-.0832,.4461,.1190],[-.0847,.4340,.1168]],.03);ease(sl,.85*S((.0095-d_)/.007),.0024,5)
# the pit in the hair behind her ear, filled and drawn into the roll
swell(M,[[-.1050,.4590,.0270],[-.1065,.4540,.0205],[-.1070,.4490,.0125]],.0062,.008)
sl,d_,G_=along([[-.1080,.4590,.0270],[-.1090,.4550,.0210],[-.1105,.4490,.0110]],.03);ease(sl,S((.0140-d_)/.009),.0030,6)
# hair that ended in torn points: rounded off into the head
for c_,r_ in(([-.0445,.4525,.0140],.016),([-.1206,.4558,.0330],.013),([-.1079,.4476,.0062],.012)):
    sl,d_,G_=along([c_,np.array(c_)+[0,1e-4,0]],.03);ease(sl,S((r_-d_)/.008),.0030,5)
def easeK(ln,r0,r1,s_,n_):
    sl,d_,G_=along(ln,.03);w_=S((r1-d_)/(r1-r0)).astype('f4');q_=K[sl]
    for _ in range(n_):q_=q_*(1-w_)+nd.gaussian_filter(q_,s_/h)*w_
    K[sl]=q_
# torn strips below his ears, and the swellings of his seat and thighs a little calmer
easeK([[-.0672,-.0847,.1144],[-.0609,-.0928,.1131],[-.0710,-.1024,.1042],[-.0800,-.1080,.1000]],.006,.014,.0030,7)
easeK([[-.0119,-.0820,.1535],[-.0137,-.0890,.1505],[-.0140,-.0976,.1485],[-.0101,-.1034,.1488]],.006,.014,.0030,7)
np.save('fK1_.npy',K)
# his ears: old ones smoothed into the skull, plain new ones set on
n_=np.array([.795,.02,.606]);n_/=np.linalg.norm(n_);bk_=np.array([-.606,0,.795])
def ear_(E,side):
    o=n_*side;u=bk_*np.cos(.50)+o*np.sin(.50);v_=np.array([0,1.,0])+bk_*.18;v_/=np.linalg.norm(v_);w_=np.cross(u,v_);w_*=np.sign(w_@o)
    def fn(P_):
        q=P_-(E+o*.0006);a,b,c=q@u,q@v_,q@w_;d=np.full(a.shape,9.);T=np.radians(np.arange(-150,136,15));X=.0074*np.cos(T)*(1+.12*np.sin(T));Y_=.0112*np.sin(T)+.0008
        from hand import seg
        R_=np.stack([a,b,c],-1)
        for i in range(len(T)-1):d=np.minimum(d,seg(R_,[X[i],Y_[i],.0012],[X[i+1],Y_[i+1],.0012],.0022,.0022))
        lobe=np.linalg.norm(R_-[-.0030,-.0106,.0006],axis=-1)-.0032;d=sm_(d,lobe,.003)
        disc=np.maximum(np.hypot(a/.0074,(b-.0008)/.0112)-1,0)*.0080;disc=np.hypot(disc,np.maximum(abs(c+.0022)-.0010,0))-.0012;d=sm_(d,disc,.0028)
        return sm_(d,seg(R_,[-.0062,-.0010,.0005],[-.0058,-.0036,.0008],.0019,.0017),.002)
    return fn
from headturn import turn
EARS=((np.array([-.0055,-.066,.163]),1),(np.array([-.0750,-.068,.110]),-1))
for ln_ in([[-.105,-.115,.115],[-.112,-.07,.095],[-.100,-.03,.075]],[[.020,-.115,.140],[.055,-.085,.120],[.095,-.060,.105]]):easeK(ln_,.016,.026,.0030,5)
K,at_,A_=turn(K,g,lo,h,'am6.npz',sm_,[e for e,_ in EARS])
easeK([[-.052,-.115,.168],[-.034,-.115,.163],[-.018,-.115,.152]],.007,.015,.0040,12);easeK([[-.092,-.105,.128],[-.088,-.125,.128],[-.084,-.140,.120]],.012,.024,.0040,8)
n0_,b0_=n_,bk_;n_=A_@n0_;n_/=np.linalg.norm(n_);bk_=A_@b0_;bk_/=np.linalg.norm(bk_)
for E,side in EARS:
    E=at_(E+[0,-.006,0]);ray=E+np.outer(np.linspace(.02,-.03,200),n_*side);kv=nd.map_coordinates(K,((ray-lo)/h).T,order=1);s_=ray[np.argmax(kv<0)];print('ear on skull',s_.round(4));K=put(K,s_,.03,ear_(s_,side),.0032)
j0,j1=int((-.36-lo[1])/h),int((-.19-lo[1])/h);yk=g[1][j0:j1][None,:,None];wb=(.75*S((yk+.36)/.05)*S((-.19-yk)/.04)).astype('f4');K[:,j0:j1]=K[:,j0:j1]*(1-wb)+nd.gaussian_filter(K[:,j0:j1],.0050/h)*wb
# a roll of flesh under her right breast that the bronze does not have: taken down, then smoothed into the ribs
rb=np.array([[-.108,.2600,.006],[-.106,.2625,.022],[-.101,.2665,.033],[-.092,.2715,.037]]);i0=((rb.min(0)-.04-lo)/h).astype(int);i1=((rb.max(0)+.04-lo)/h).astype(int);sl=tuple(slice(p,q) for p,q in zip(i0,i1));gg=np.stack(np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij'),-1);dl=np.full(gg.shape[:3],9.)
for p,q in zip(rb[:-1],rb[1:]):t_=np.clip((gg-p)@(q-p)/((q-p)@(q-p)),0,1);dl=np.minimum(dl,np.linalg.norm(gg-p-t_[...,None]*(q-p),axis=-1))
lk=np.interp(gg[...,2],rb[:,2],rb[:,1]);arm_=S((gg[...,0]+.119)/.008);wl=(S((.032-dl)/.022)*arm_*S((lk+.016-gg[...,1])/.026)).astype('f4');Fc=M[sl]
Fc=np.clip(Fc+.0050/h*np.exp(-(dl/.014)**2)*arm_*S((lk+.012-gg[...,1])/.022),-5,5).astype('f4')
for _ in range(5):Fc=Fc*(1-wl)+nd.gaussian_filter(Fc,.0055/h)*wl
M[sl]=Fc
sl,d_,G_=along([[-.0740,.3500,-.0520],[-.0765,.3860,-.0430],[-.0770,.4050,-.0340]],.06);ease(sl,S((.040-d_)/.016)*S((-.004-G_[...,2])/.012)*S((.392-G_[...,1])/.012),.0050,6)
sl,d_,G_=along([[.030,.285,-.045],[-.030,.330,-.050],[-.0600,.3550,-.0450],[-.070,.385,-.030]],.12);ease(sl,S((.100-d_)/.060)*S((-G_[...,2]-.004)/.020)*S((.400-G_[...,1])/.034),.0060,5)
q0=np.array([-.1125,.3680,.0560]);HD_k=HD;HD=lambda p:np.asarray(p,float);sl,d_,G_=along([q0,q0+[0,1e-4,0]],.03);HD=HD_k;ease(sl,S((.013-d_)/.007),.0030,5)   # a pock on her jaw
# her hair: the fine strands of the cap calmed, the wide gutter of the parting closed to a line, and a few broad bands as in 1937
from headset import D as HD_
dd_=HD_-np.array([0,-.0150,.0035]);PART=np.array([[-.0796,.4876,.0743],[-.0840,.4700,.1050],[-.0827,.4480,.1182],[-.0816,.4261,.1233],[-.0795,.4174,.1221]])+dd_
c_=np.array([-.077,.452,.092])+dd_;pad=.075;i0=((c_-pad-lo)/h).astype(int);i1=((c_+pad-lo)/h).astype(int);sl=tuple(slice(p,q) for p,q in zip(i0,i1));G_=np.stack(np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij'),-1)
d_=np.full(G_.shape[:3],9.)
for p,q in zip(PART[:-1],PART[1:]):t_=np.clip((G_-p)@(q-p)/((q-p)@(q-p)),0,1);d_=np.minimum(d_,np.linalg.norm(G_-p-t_[...,None]*(q-p),axis=-1))
G_=G_-dd_;a_=np.radians(-20);u_=(G_[...,0]+.0800)*np.cos(a_)-(G_[...,2]-.105)*np.sin(a_);w_=S((G_[...,1]-.4165)/.008)*S((G_[...,2]-.050)/.016)
M[sl]=np.clip(M[sl]-.0013*np.exp(-(d_/.0105)**2)*S((G_[...,1]-.414)/.008)/h,-5,5).astype('f4')
ease(sl,w_,.0042,9)
# three broad waves that run right across, each with a soft crest and a step under it; a faint line for the parting
fw_=(G_[...,0]+.075)*np.sin(a_)+(G_[...,2]-.050)*np.cos(a_);ph_=np.degrees(np.arctan2(G_[...,1]-.432,fw_))+9*(u_/.045)**2
t_=((ph_+16)/26.)%1.;wv_=np.where(t_<.22,S(t_/.22),1-S((t_-.22)/.78)*.999)-.5
M[sl]=np.clip(M[sl]-(nd.gaussian_filter(wv_*.0010*S((np.where(u_>0,.046,.054)-np.abs(u_))/.034)*w_,1.3)+nd.gaussian_filter(-np.abs(np.sin(np.pi*(ph_+16+1.5*np.sin(ph_*.19+u_*40)+.9*np.sin(ph_*.47+2))/6.4))**.8*(.00026+.00016*np.sin(ph_*.13+1))*S((.056-np.abs(u_))/.026)*S((np.abs(u_)-.002)/.010)*w_,.5)-.0004*np.exp(-(d_/.0040)**2)*w_)/h,-5,5).astype('f4')
# seam where her left arm met the shoulder, front and back; and the shelf at her waist
HD=lambda p:np.asarray(p,float)
sl,d_,G_=along([[.028,.335,.075],[.045,.350,.050],[.055,.345,.020],[.060,.330,-.010]],.06);ease(sl,S((.040-d_)/.022),.0050,7)
wst=[np.load('am6.npz')['p'][y,x].astype(float) for x,y in((345,261),(358,261),(374,261),(388,259))];wst=[p-[0,(p[1]-top)*(1-1/1.025),0] for p in wst]
sl,d_,G_=along(wst,.05);ease(sl,S((.024-d_)/.014),.0060,6)
# the folds and planes of the photograph
from planes import press,MOTHER,CHILD
M=press(M,MOTHER,g,lo,h,'am6.npz',top);K=press(K,CHILD,g,lo,h,'am6.npz',top)
# her finger ends thicker and rounder; and where hand meets hand, a small fillet as in a cast, not a ragged slit
def ball(c_,r0,r1):
    i0=np.maximum(((np.array(c_)-r1-lo)/h).astype(int),0);i1=((np.array(c_)+r1-lo)/h).astype(int);sl=tuple(slice(p,q) for p,q in zip(i0,i1));d_=np.sqrt(sum((np.meshgrid(*[g[j][sl[j]] for j in range(3)],indexing='ij')[j]-c_[j])**2 for j in range(3)));return sl,S((r1-d_)/(r1-r0)).astype('f4')
def fillet(F,M,K):
    for c_,r0,r1 in(((.135,-.045,.085),.030,.045),((-.085,.0,.075),.040,.055)):
        sl,w_=ball(c_,r0,r1);k_=.0016/h;q_=np.clip(k_-abs(M[sl]-K[sl]),0,None)/k_;F[sl]=F[sl]-q_*q_*k_*.25*w_;F[sl]=F[sl]*(1-w_)+nd.gaussian_filter(F[sl],.0006/h)*w_
    return F
np.save('fK2.npy',K);np.save('fM3.npy',M)
B=np.load('base.npy');B=np.pad(B,[(0,K.shape[i]-B.shape[i]) for i in range(3)],mode='edge')
F=nd.gaussian_filter(np.minimum(fillet(np.minimum(M,K),M,K),B),.6);p,q,_,_=marching_cubes(F,0);mm=trimesh.Trimesh(p*h+lo,q[:,::-1],process=False);sp_=mm.split(only_watertight=False);mm=max(sp_,key=lambda e:e.area)
if mm.volume<0:mm.invert()
print(mm.is_watertight,len(mm.faces),len(sp_));v=np.array(mm.vertices);v[:,1]=np.where(v[:,1]>top,top+(v[:,1]-top)*1.025,v[:,1]);np.savez('T9.npz',v=v.astype('f4'),f=mm.faces.astype('i4'),up=1)
