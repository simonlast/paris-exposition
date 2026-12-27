"""hair.py her.npz out.npz : the waves of her hair. Their relief is read from the tones of the 1937 photograph, light ridges and dark hollows, evened for the light, and laid on the hair the photograph shows; the far half, which it does not show, takes the same relief mirrored on the middle of her head"""
import sys;HER,OUT=sys.argv[1:3];AMP=float(sys.argv[3]) if len(sys.argv)>3 else .0022;sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
import numpy as np,trimesh,cv2,fitmask as FM;from scipy import ndimage as nd
P=FM.Z['P_m1937'];C=-np.linalg.inv(P[:,:3])@P[:,3];nn=lambda x:x/np.linalg.norm(x)
im=cv2.imread('/mnt/project-files/sculpture/mother-work/marseille-crop-1536.png',0);x0,y0,x1,y1=590,30,770,190;S=4
a=cv2.resize(im[y0:y1,x0:x1],None,fx=S,fy=S,interpolation=cv2.INTER_CUBIC).astype('f4');a=np.log(a+12);g=lambda b,s:cv2.GaussianBlur(b,(0,0),s*S)
k=3.03;pg=np.array([(8,110),(60,50),(130,15),(250,5),(340,15),(410,60),(450,130),(478,205),(462,262),(400,222),(340,240),(300,290),(240,300),(130,315),(60,325),(45,335),(38,392),(2,385),(0,180)],float)/k+[600,40]
m=np.zeros(a.shape,'u1');cv2.fillPoly(m,[np.round((pg-[x0,y0])*S).astype('i4')],1);mf=m.astype('f4')
no=lambda b,s:g(b*mf,s)/np.maximum(g(mf,s),.02) # only hair is counted, so the wall behind leaves no mark
an=lambda b,sx,sy:cv2.GaussianBlur(b,(0,0),sigmaX=sx*S,sigmaY=sy*S)
# strands: they lie round the head like hoops, so the tones are followed along those hoops and grain across them is left out
H_,W__=a.shape;yy,xx=np.mgrid[0:H_,0:W__].astype('f4');cx,rx=(672-x0)*S,95*S;arch=lambda x:(1-np.sqrt(np.clip(1-((x-cx)/rx)**2,.05,1)))*26*S;wp=lambda b:cv2.remap(b,xx,yy+arch(xx),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);un=lambda b:cv2.remap(b,xx,yy-arch(xx),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
aw,mw=wp(a),wp(mf);no2=lambda b,sx,sy:an(b*mw,sx,sy)/np.maximum(an(mw,sx,sy),.02);b=un(no2(aw,6,.8)-no2(aw,8,3.6));b/=np.sqrt(no(b*b,7)+.03**2);b=np.tanh(b*.8);b*=np.clip(cv2.distanceTransform(m,cv2.DIST_L2,5)/(5*S),0,1);cv2.imwrite('/tmp/relief.png',np.hstack([(b*110+128),((a-a.min())/np.ptp(a)*255)]).astype('u1'))
z=np.load(HER);v=z['v'].astype(float);f=z['f'];M=trimesh.Trimesh(v,f,process=False);n=M.vertex_normals
fw=nn(J['nose']-J['head']);up=nn(J['head']-J['neck']);up=nn(up-fw*(up@fw));sd=np.cross(up,fw);mid=J['head']+0;print('head',J['head'].round(3),'nose',J['nose'].round(3),'knot',J['knot'].round(3),'knot off the middle',(J['knot']-mid)@sd)
i=np.where((np.linalg.norm(v-J['head'],axis=1)<.2)&((v-J['neck'])@up>.03))[0]
def look(p,q,A=b):
    e=C-p;e/=np.linalg.norm(e,axis=1)[:,None];c=(q*e).sum(1);h=np.c_[p,np.ones(len(p))]@P.T;h=(h[:,:2]/h[:,2:]-[x0,y0])*S;return nd.map_coordinates(A,h[:,::-1].T,order=1,cval=0),np.clip((c-.12)/.25,0,1)
mi=lambda x:x-2*(x@sd)[:,None]*sd;sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1));p,q=v[i],n[i];ms=cv2.GaussianBlur(mf,(0,0),2.5*S)
r1,w1=look(p,q);m1,_=look(p,q,ms);m2,w2=look(mi(p-mid)+mid,mi(q),ms)
# every strand lies in a plane through the knot: its angle there is its number, so what the front shows leads round both sides to the knot
kn=np.array([-.238,.755,.170]);k_=p-kn;th=np.arctan2(k_@up,k_@fw);s_=(p-mid)@sd;NT,NS=420,80;tb=np.clip(((th+1.6)/3.2*NT).astype(int),0,NT-1);sb=np.clip(((s_+.16)/.32*NS).astype(int),0,NS-1);ok=w1*m1;num=np.zeros((NT,NS));den=num.copy();np.add.at(num,(tb,sb),r1*ok);np.add.at(den,(tb,sb),ok)
G1=lambda x,a,c:nd.gaussian_filter(x,(a,c));R=sum(G1(num,1.2,c)*e for c,e in((3,1),(12,.02),(50,.0004)));Dn=sum(G1(den,1.2,c)*e for c,e in((3,1),(12,.02),(50,.0004)));row=den.sum(1);tr=np.where(row>row.max()*.12)[0];lo_,hi_=tr.min(),tr.max();print('strand angles seen',lo_,hi_,'of',NT);R=R/(Dn+1e-6)
# past the last strand seen the same rhythm goes on, turned back on itself
t=(th+1.6)/3.2*NT-.5;per=hi_-lo_;u=np.mod(t-lo_,2*per);u=lo_+np.where(u>per,2*per-u,u);r=nd.map_coordinates(R,[u,(s_+.16)/.32*NS-.5],order=1,mode='nearest');r/=np.sqrt((r**2).mean())+1e-6;r=np.tanh(r*.7);uu=np.mod((t-lo_)*3.1+7*np.sin(s_*9),2*per);uu=lo_+np.where(uu>per,2*per-uu,uu);r2=nd.map_coordinates(R,[uu,(s_+.16)/.32*NS-.5],order=1,mode='nearest');r=r+.42*np.tanh(.7*r2/(np.sqrt((r2**2).mean())+1e-6)) # finer strands between the broad ones, in the same rhythm (inferred: the photograph is too coarse for them)
back=sm((p[:,1]-.70)/.02);front=np.where(w1>.05,m1,0);side=np.where(w2>.05,m2,0);mask=np.where(w1>.3,front,np.where(w2>.3,side,back*np.where((q@fw)<.55,1,0)))
from scipy.spatial import cKDTree
j=cKDTree(p).query(p,k=40,workers=-1)[1]
for _ in range(6):mask=mask[j].mean(1)
import os
if os.path.exists('/tmp/facefit.npz'): # with the new face in place its own hairline says where hair is
    from scipy.spatial.transform import Rotation as Ro
    xf=np.load('/tmp/facefit.npz')['x'];q0=Ro.from_rotvec(xf[:3]).inv().apply(p-xf[3:6])/xf[6]+np.array([0,.66,.08]);X_,Y_,Z_=q0.T;hl=.7435-7.5*X_**2;hl=np.where(Z_>.075,hl,np.maximum(hl-(.075-Z_)*2.2,.652))-np.maximum(.03-Z_,0)*1.6;mask=sm((Y_-hl-.001)/.024)*np.where(Z_>.0,1,back)
near=sm((np.linalg.norm(k_,axis=1)-.062)/.03)*np.clip(np.hypot(k_@up,k_@fw)/.16,.25,1) # the knot keeps its own shape
ro=np.hypot(k_@up,k_@fw)[:,None]+1e-6;tq=(np.outer(k_@fw,up)-np.outer(k_@up,fw))/ro;lie=sm((1-(q*tq).sum(1)**2-.10)/.35) # where the head lies flat along a strand's plane there is no groove
d=r*mask*lie*near*AMP*.6;d=.5*d+.5*d[j[:,:9]].mean(1) # no saw edge on the coarser far side
v2=v.copy();v2[i]+=q*d[:,None];np.savez(OUT,**{k_2:z[k_2] for k_2 in z.files if k_2!='v'},v=v2);print('relief mm',np.percentile(np.abs(d)*1000,[50,90,99]).round(2))
