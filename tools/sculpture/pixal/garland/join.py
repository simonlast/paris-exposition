"""join.py out.npz : the carved woman, her arms, short hair and the garlands behind her, joined as distances into one stone"""
import sys,numpy as np,trimesh,igl
from scipy import ndimage as nd
from skimage.measure import marching_cubes
from solid import fair
h=.003;lo=np.array([-2.02,-.112,10.74]);n=np.ceil((np.array([-1.36,1.80,11.58])-lo)/h).astype(int);X,Y,Z=np.meshgrid(*[(lo[i]+np.arange(n[i])*h).astype('f4') for i in range(3)],indexing='ij',sparse=True)
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
def su(a,b,k):t=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-t)+a*t-k*t*(1-t)
def field(p,BW=.03,at=.5,sole=None):
    z=np.load(p);v,f=np.asfortranarray(z['v'].astype(float)),np.asfortranarray(z['f'].astype('i4'));near=np.zeros(tuple(n),bool);s=trimesh.sample.sample_surface(trimesh.Trimesh(v,f,process=False),400000,seed=1)[0];i=np.round((np.vstack([v,s])-lo)/h).astype(int);i=i[((i>=0)&(i<n)).all(1)];near[tuple(i.T)]=1
    near=nd.binary_dilation(near,iterations=int(BW/h));k=np.zeros(tuple(n),bool)
    # inside or outside by winding on a grid four times coarser, exact beside the skin: holes close by themselves
    g=np.stack(np.meshgrid(*[lo[i]+np.arange(0,n[i],3)*h for i in range(3)],indexing='ij'),-1);c=igl.fast_winding_number(v,f,np.asfortranarray(g.reshape(-1,3))).reshape(g.shape[:3]).astype('f4');W=nd.zoom(c,[n[i]/c.shape[i] for i in range(3)],order=1)[:n[0],:n[1],:n[2]] if False else nd.map_coordinates(c,np.stack(np.meshgrid(*[np.arange(n[i])/3 for i in range(3)],indexing='ij')).astype('f4'),order=1,mode='nearest')
    q=np.argwhere(near);p_=np.asfortranarray(lo+q*h);w=igl.fast_winding_number(v,f,p_);W[near]=w;ins=np.abs(W)>(at if sole is None else np.where(Y<.085,.36,at))
    if sole is not None: # the marble's feet are open below: each toe goes straight down from where it is whole
        a,b=[int(round((y-lo[1])/h)) for y in sole];ins[:,a:b]|=ins[:,b:b+1]
    d=np.sqrt(igl.point_mesh_squared_distance(p_,v,f.astype('i8'))[0]);D=np.full(tuple(n),BW,'f4');D[near]=d.clip(0,BW);D=np.where(ins,-D,D)
    # where the skin has a hole the distance jumps; even it out from both sides
    e=ins!=nd.binary_erosion(ins);e|=~ins&nd.binary_dilation(ins);far=e&(np.abs(D)>2.2*h)
    if far.any():
        z_=nd.binary_dilation(far,iterations=5);D2=nd.gaussian_filter((nd.distance_transform_edt(~ins)-nd.distance_transform_edt(ins)).astype('f4')*h,2.5).clip(-BW,BW);t=nd.gaussian_filter(z_.astype('f4'),2);D=D*(1-t)+D2*t
    return D
def even(v,f,rim,r=.026):
    import scipy.sparse as ss;from scipy.sparse.linalg import spsolve;from scipy.spatial import cKDTree as KD
    # the band round each rim becomes the calmest surface that meets the rest without a crease
    v=v.copy();a=KD(rim).query(v)[0]<r;N=len(v);e=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);e=np.unique(np.sort(e,1),axis=0);A=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(N,N)).tocsr();L=ss.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A-ss.eye(N);Q=(L.T@L).tocsr();u,k=np.where(a)[0],np.where(~a)[0]
    x=spsolve((Q[u][:,u]+1e-7*ss.eye(len(u))).tocsc(),-(Q[u][:,k]@v[k])+1e-7*v[u]);v[u]=x;print('evened',len(u));return v
def poly(p):p=np.array(p,float);return lambda y:np.interp(y,p[:,1],p[:,0])
# her body seen from the front (west): z of its two edges by height
zl=poly([(11.03,-.2),(11.03,.0),(11.09,.12),(11.075,.4),(11.0,.62),(10.97,.8),(10.965,1.0),(10.965,1.15),(11.0,1.28),(10.92,1.42),(10.95,1.6),(10.9,2)]);zr=poly([(11.34,-.2),(11.34,.0),(11.33,.12),(11.355,.4),(11.36,.52),(11.385,.7),(11.38,.9),(11.335,1.05),(11.33,1.09),(11.33,1.135),(11.325,1.3),(11.325,1.5),(11.34,1.62),(11.3,2)])
if __name__=='__main__':
    from fig import world,R0,O
    from fig import at;HY=at([(600,1345)])[0,1];print('fork',HY)
    M=dict(np.load('o/marks.npz'));from fig import at;from scipy.spatial.transform import Rotation as Ro;M['Rh']=M['Rh']@Ro.from_euler('y',-24,degrees=True).as_matrix();W=lambda p:world(np.asarray(p))
    wide=lambda D:np.where(D>.026,nd.distance_transform_edt(D>0).astype('f4')*h,D).astype('f4')
    # the marble's own hair stands 36 mm further back than the plate's: the back of the head is drawn in
    z=np.load('o/body.npz');l=(z['v']-M['hc'])@M['Rh'];top=l[:,1].max();s_=l[(abs(l[:,1]-top+.085)<.008)];c=np.array([(s_[:,0].min()+s_[:,0].max())/2,top-.095,(s_[:,2].min()+s_[:,2].max())/2]);r_=np.array([np.ptp(s_[:,0])/2,.095,np.ptp(s_[:,2])/2]);print('skull',c.round(3),r_.round(3))
    Rw=R0@M['Rh'];hw=W(M['hc']+M['Rh']@c);kb=1-.060/r_[2];print('kept',kb)
    z=dict(np.load('o/bodyw.npz'));l=(z['v']-hw)@Rw;q=sm((l[:,1]+.115)/.05)*sm(-l[:,2]/.03+.2);l[:,2]*=1-(1-kb)*q;l[:,0]*=1-.09*q;p_=l@Rw.T;q=sm((l[:,1]+.135)/.07)[:,None];hs,hd=.975,np.array([0,-.010,0]);z['v']=p_*(1+(hs-1)*q)+hw+hd*q;hw=hw+hd;r_=r_*hs;np.savez('o/bodyh.npz',**z) # and the whole head a trifle smaller and lower
    B=field('o/bodyh.npz',sole=(.018,.039));hp=np.load('o/hip.npz')
    def rod(a,b,ra,rb):a,b=np.array(a),np.array(b);u=b-a;t=np.clip(((X-a[0])*u[0]+(Y-a[1])*u[1]+(Z-a[2])*u[2])/(u@u),0,1);return (np.sqrt((X-a[0]-t*u[0])**2+(Y-a[1]-t*u[1])**2+(Z-a[2]-t*u[2])**2)-ra-t*(rb-ra)).astype('f4')
    neck=W(M['neck']);
    # shoulders close what the marble's arms left
    U=field('o/arm.npz');V_=field('o/handR.npz');aR=su(np.maximum(U,.880-Y),np.maximum(V_,Y-.905),.024);aL=field('o/armLw.npz')-.003
    q=np.load('o/armLm.npz');SL,EL=q['S'],q['E'];WL=W(np.r_[at([(728,565)],.25)[0],.25]);g_=np.load('o/armLf-grip.npz');KL=W(g_['base'].mean(0))
    aL=su(aL,su(rod(EL+[0,.012,0],EL+(WL-EL)*.45,.037,.031),rod(EL+(WL-EL)*.45,WL,.031,.027),.02),.025);aL=su(aL,rod(WL,WL+(KL-WL)*.6,.027,.024),.03)
    A_=[]
    for a,S,E,side in((aR,[-1.672,1.385,10.985],[-1.712,1.120,10.903],-1),(aL,SL,EL,1)):
        S,E=np.array(S),np.array(E);i_=(neck-S)*[1,0,1];i_/=np.linalg.norm(i_);f_=np.array([-1.,0,0]);b=a
        b=su(b,rod(S,S+(E-S)*.55,.050,.042),.03);b=su(b,rod(S+i_*.02,S+i_*.03+[0,-.03,0],.052,.050),.03);b=su(b,rod(neck+[.012,-.02,0]-i_*.045,S+i_*.015+[0,.016,0],.030,.042),.05)
        b=su(b,su(rod(S+i_*.03+f_*.022+[0,-.02,0],S+i_*.055+f_*.03+[0,-.05,0],.030,.022),rod(S+i_*.03-f_*.02+[0,-.06,0],S+i_*.05-f_*.02+[0,-.24,0],.036,.010),.03),.035);A_.append(b)
    J=B
    for b in A_:J=su(J,b,(.008+.030*sm((Y-1.28)/.08)).astype('f4'))
    # the near breast, lost with the arm of the marble, on its place in the plate
    zs=np.arange(.32,0,-.003);p_=np.array([np.r_[at([(612,712)],z)[0],z] for z in zs]);q=(W(p_)-lo)/h;k=np.argmax(nd.map_coordinates(J,q.T,order=1,mode='nearest')<0);c_=W(p_[k])+[.004,0,-.004];print('breast',p_[k]);J=su(J,(np.sqrt((X-c_[0])**2+(Y-c_[1])**2+(Z-c_[2])**2)-.046).astype('f4'),(.014+.030*sm((Y-c_[1]+.01)/.05)).astype('f4'))
    J=su(J,rod(neck+[0,-.02,0],W(M['hc']+M['Rh']@np.array([0,-.16,-.035])),.058,.054),.02)
    t=(sm((Y-1.345)/.04)*sm((1.475-Y)/.03)*sm((11.30-Z)/.03)).astype('f4');J=J*(1-t)+nd.gaussian_filter(J,4)*t
    # hair: a short bob, parted from the face; its axes are the bowed head's own
    L=[(X-hw[0])*Rw[0,i]+(Y-hw[1])*Rw[1,i]+(Z-hw[2])*Rw[2,i] for i in range(3)]
    sw,up_,fw=L;fw=np.where(fw<0,fw/kb,fw);hair=(np.sqrt(((fw-.012)/(r_[2]-.030))**2+(sw/(r_[0]-.007))**2+(up_/(r_[1]+.012))**2)-1)*r_[0];hair=su(hair.astype('f4'),((np.sqrt((sw/(r_[0]-.002))**2+((up_+.055)/.075)**2+((fw-.004)/(r_[2]*.66))**2)-1)*.07).astype('f4'),.03)
    e_=np.sqrt(((np.abs(sw)-.071)/.045)**2+((up_+.045)/.062)**2+((fw-.040)/.060)**2);hair=su(hair,((e_-1)*.036).astype('f4'),.014) # a full lock over each ear, as in the plate
    line=np.interp(up_,[-.100,-.078,-.049,-.019,.0,.03,.10],[.030,.056,.076,.091,.097,.100,.140])*(.45+.55*sm(np.abs(sw)/.045))-.055*sm(-sw/.03);hair=-su(-hair,-(fw-line).astype('f4'),.008);hair=-su(-hair,(up_+.103+.014*sm((.02-fw)/.05)-.25*np.maximum(-fw-.03,0)).astype('f4'),.014)
    np.savez('o/hair.npz',c=hw,R=Rw,r=r_)
    np.savez('o/her.npz',d=J[::2,::2,::2].astype('f2'),lo=lo,h=2*h);HR=su(J,hair,.010);np.savez('o/skin.npz',d=np.minimum(J,hair)[::2,::2,::2].astype('f2'),lo=lo,h=2*h)
    # the garlands: the calm mass of the computed shape, with room for her
    G=nd.gaussian_filter(field('o/s1.npz'),7)-.004;oc=np.array([-1.715,1.60,11.19]);rem=np.maximum(np.maximum(np.sqrt((X-oc[0])**2+(Y-oc[1])**2+(Z-oc[2])**2)-.150,1.462-Y),np.minimum(X-(neck[0]+.035),1.575-Y)).astype('f4');G=-su(-G,rem,.045)
    ib=(B<0).any(2);bk=np.where(ib.any(0),X.ravel()[len(ib)-1-ib[::-1].argmax(0)],np.nan);ok=np.isfinite(bk);bk=np.interp(Y.ravel(),Y.ravel()[ok],bk[ok]);Xb=nd.gaussian_filter1d(nd.minimum_filter1d(bk,31),14)-.055;print('back',Xb[::60].round(3))
    zl_,zr_=zl(Y).astype('f4'),zr(Y).astype('f4');cv=np.maximum(np.maximum(X-Xb[None,:,None],zl_-.01-Z),Z-zr_+.012).astype('f4');cv=np.maximum(cv,Y-1.50);G=-su(-G,cv,.030)
    G=-su(-G,-np.maximum(X+1.497,10.775-Z).astype('f4'),.02)
    G=np.maximum(G,.004-aL)
    # the computed mass still holds her forearm: there the garland keeps the front it has lower down
    j=int((.86-lo[1])/h);in_=(G[:,j-6:j+7]<0).any(1);fr=np.where(in_.any(0),X.ravel()[in_.argmax(0)],np.nan);zz=Z.ravel();k=(zz>11.33)&np.isfinite(fr);fr=nd.gaussian_filter1d(np.interp(zz,zz[k],fr[k]),5);print('front',fr[::30].round(3));t=(sm((Y-1.0)/.05)*sm((Z-11.27)/.03)).astype('f4');G=G*(1-t)-su(-G,-(fr[None,None]+.006-X).astype('f4'),.02)*t
    # room for both feet on the block, and a calm top without a peak
    rm=np.maximum.reduce(np.broadcast_arrays(X+1.665+.0*Y,Y-.225,10.985-Z,Z-11.320)).astype('f4');G=-su(-G,rm,.025)
    t=(sm((Y-1.44)/.05)*sm((X+1.62)/.05)).astype('f4');G=G*(1-t)+(nd.gaussian_filter(G,(10,12,10))+.012*sm((Y-1.50)/.08))*t
    g_=np.load('o/armLf-grip.npz');c=W((g_['tips'].mean(0)+g_['base'].mean(0)+g_['thumb'])/3);ax=W(g_['base'][0])-W(g_['base'][3]);ax/=np.linalg.norm(ax);e=c-ax*.055+np.array([.05,.0,.02]);print('grip',c.round(3),ax.round(2));G=su(G,su(rod(c+ax*.036,c,.012,.013),rod(c,e,.013,.028),.01),.02);G=su(G,rod(e,e+np.array([.05,-.05,.0]),.030,.04),.03);G=su(G,rod(c+[.055,-.055,.035],[c[0]+.090,1.07,c[2]+.025],.050,.046),.07);b_=neck+[.075,.045,.0];e2=np.array([-1.665,1.485,11.285]);G=su(G,su(rod(b_,e2,.040,.045),rod(e2,c+[.030,-.010,.0],.045,.030),.03),.03);G=np.maximum(G,.0025-aL) # the roll in her grip
    # through the plate's camera: beside her near foot the garland's foot begins where the plate shows its edge
    from fig import P0,C0,K;w_=P0[2,0]*X+P0[2,1]*Y+P0[2,2]*Z+P0[2,3];qx=((P0[0,0]*X+P0[0,1]*Y+P0[0,2]*Z+P0[0,3])/w_-C0[0])*K;qy=((P0[1,0]*X+P0[1,1]*Y+P0[1,2]*Z+P0[1,3])/w_-C0[1])*K;zf=(X-O[0])*R0[0,2]+(Z-O[2])*R0[2,2]
    ct=np.maximum((qx-np.interp(qy,[2140,2200,2240,2273,2300,2353,2460],[703,714,714,706,687,679,676]))*.00076,-.02-zf);ct=np.maximum(ct,Y-.20).astype('f4');G=-su(-G,ct,.012)
    def close(J,r,w):
        o=J<0;q=np.where(w.max((0,2))>.01)[0];a,b=max(q[0]-14,0),q[-1]+15;s=np.s_[:,a:b];d=nd.distance_transform_edt(~o[s])*h;d=(r-nd.distance_transform_edt(d<r)*h).astype('f4');d=nd.gaussian_filter(d,1.6)+.0015
        K=J.copy();w_=w[s];K[s]=J[s]*(1-w_)+su(J[s],d,.012)*w_;return K
    J=su(HR,G,.008)
    J=close(J,.022,(sm((.92-Y)/.12)*sm((Y-.16)/.06)*np.ones_like(J)).astype('f4'))
    bx=np.maximum.reduce(np.broadcast_arrays(-1.882-X,X+1.55,10.99-Z,Z-11.305,Y-.022,-.0835-Y)).astype('f4');t=sm((.03-Y)/.008)*sm((-1.76-X)/.02);J=J*(1-t)+np.maximum(J,-1.882-X)*t;J=np.where((X<-1.80)&(Y<.022)&(Z>10.99)&(Z<11.305),bx,np.minimum(J,bx))
    J=np.maximum(J,-.0835-Y);J=nd.gaussian_filter(J,.7);a,_=nd.label(J>0);J=np.where((J>0)&(a!=a[0,-1,0]),-.003,J)
    v,f,_,_=marching_cubes(np.pad(J,1,constant_values=.03),0);m=trimesh.Trimesh((v-1)*h+lo,f,process=False);m=max(m.split(only_watertight=False),key=lambda p:len(p.faces));m.invert() if m.volume<0 else None
    v=np.array(m.vertices);f=np.array(m.faces);z=np.load('o/bodyw.npz');F=z['f'];e=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1);o,c=np.unique(e,axis=0,return_counts=True);rim=z['v'][np.unique(o[c==1])];rim=rim[(rim[:,1]>.12)&(rim[:,1]<1.45)]
    v=even(v,f,rim[rim[:,1]>1.15],.025);v=even(v,f,rim[rim[:,1]<=1.15],.022);v=fair(v,f,.008)
    # what the 3 mm grid took from the marble comes back: face, ears, toes lie on the carved skin again
    from snap import snap
    z=np.load('o/bodyh.npz');lh=lambda p:(p-hw)@Rw;mo=np.array([0, -0.085, 0.102])
    v,f=snap(v,f,z['v'],z['f'],lambda p:(p[:,1]<.155)&(p[:,1]>.024)&(p[:,0]<-1.60)&(p[:,2]>10.98)&(p[:,2]<11.36)|(np.linalg.norm(p-hw,axis=1)<.17),
        lambda p:sm((nd.map_coordinates(np.minimum(hair,G),((p-lo)/h).T,order=1,mode='nearest')-.002)/.004)*np.where(p[:,1]>1,sm((.160-np.linalg.norm(p-hw,axis=1))/.03)*sm((.045-lh(p)[:,1])/.02)*(1-.85*np.exp(-(np.linalg.norm((lh(p)-mo)*[.6,1.3,1],axis=1)/.014)**2)),sm((.150-p[:,1])/.03)))   # lips stay as the grid has them: their cleft is too fine
    v=fair(v,f,.0015)
    np.savez(sys.argv[1],v=v,f=f);print(len(v),m.volume)
    np.savez('o/jf.npz',v=(v-O)@R0,f=f)
