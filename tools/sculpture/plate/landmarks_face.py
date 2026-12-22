"""Moves the face onto the plate's landmarks, seen from the plate's own camera, then gives her the large lowered lids of A45678S."""
import sys
from hands import put,at,man,m3,Scan,seg,smin,np,O,Fw,ray
from rays import *
from place import pj
from scipy.interpolate import RBFInterpolator
import trimesh
ss=lambda a,b,x:(lambda k:k*k*(3-2*k))(np.clip((x-a)/(b-a),0,1))
q=np.load(sys.argv[1]);v,f=trimesh.remesh.subdivide_to_size(q['v'].astype(float),q['f'],.2,max_iter=1);m=trimesh.Trimesh(v,f);v,f=np.asarray(m.vertices),np.asarray(m.faces)
fix=[(560,848),(575,846),(590,850),(620,862),(636,875),(556,870),(557,885),(558,900),(562,914),(560,940),(585,945),(615,940),(645,920),(650,895),(600,835),(640,850)]
mv=[((616,877),(615,878)),((589,903),(601,902)),((583,898),(594,895)),((573,901),(583,900)),((586,909),(598,910)),((587,874),(598,872)),((609.5,888),(619,889)),((571,919),(582,921)),((600,907),(614,905))]
a=np.array(fix+[x for x,_ in mv],float);b=np.array(fix+[y for _,y in mv],float)-a
u=pj(world(s,v));d=(v-O)@Fw;w=ss(2.045,1.995,d)*ss(562,570,u[:,0])*(u[:,0]<655)*(u[:,1]>835)*(u[:,1]<950)*(d<2.05)
k=w>0;g=RBFInterpolator(a,b,smoothing=.5)(u[k])*w[k,None];R_=ray(700,900)-ray(600,900)*((ray(700,900)@Fw)/(ray(600,900)@Fw));p=v[k]
p2=np.array([0.])
n0=np.stack([ray(x,y)/(ray(x,y)@Fw) for x,y in((600,900),(700,900),(600,1000))]);du,dv=(n0[1]-n0[0])/100,(n0[2]-n0[0])/100
v[k]=p+(du*g[:,:1]+dv*g[:,1:])*d[k,None]
M=man(v,f);print('warped',M.status(),k.sum(),np.abs(g).max(0))
S=Scan(v,f)
def on(x,y,o=0): t,B,p=S.cast(O[None],ray(x,y)[None]);return p[0]+Fw*o
LID=[((598.5,870),(591,864.5),(606,880),.0078,.0052),((621,887.5),(616,884),(625,893),.0050,.0045)]
FR=[]
for (c,e0,e1,ry,rz) in LID:
    o=on(*c,.0015);X=on(*e1)-on(*e0);L=np.linalg.norm(X)/2;X/=2*L;Z=-Fw-X*(-Fw@X);Z/=np.linalg.norm(Z);FR.append((o,X,np.cross(Z,X),Z,L,ry,rz))
def lids(P):
    F=None
    for o,X,Y,Z,L,ry,rz in FR: q=P-o;r=np.sqrt(((q@X)/(L*1.02))**2+((q@Y)/ry)**2+((q@Z)/rz)**2);h=(r-1)*rz;F=h if F is None else np.minimum(F,h)
    return F
E_=m3.Manifold();pts=np.array([on(588,862),on(606,884),on(618,882),on(624,892)])
def tubes(L):
    def fn(P):
        F=None
        for c,r in L:
            for i in range(len(c)-1): h=seg(P,c[i],c[i+1],r*(.3 if i==0 else 1),r*(.3 if i==len(c)-2 else 1));F=h if F is None else np.minimum(F,h)
        return F
    return fn
scan=lambda:Scan(*(lambda g:(np.asarray(g.vert_properties)[:,:3].astype(float),np.asarray(g.tri_verts)))(M.to_mesh()))
M=put(M,E_,lids,pts,(on(600,875),.001),k=.0045,h=.0009,pad=.016,sig=1);S=scan()
C_=lambda ps,o:[on(*p_,o) for p_ in ps]
M=put(M,E_,None,pts,(on(600,875),.001),h=.0008,pad=.012,sig=1,groove=tubes([(C_([(590.5,864.5),(593.5,870),(597,875),(601,879),(606,882)],.0001),.0010),(C_([(615.5,885.5),(618,889),(621,891.5),(624,893)],.0001),.0009)]))
mp=np.array([on(582,896),on(598,910),on(580,905),on(592,915)]);jc=on(591,905)
M=put(M,E_,None,mp,(jc,.022),h=.0008,pad=.0225,sig=4);S=scan()
lip=tubes([(C_([(586,901.5),(590,905.5),(594,908)],.0022),.0042),(C_([(582.5,904),(586.5,909),(591,911.5)],.0024),.0040)])
M=put(M,E_,lip,mp,(jc,.001),k=.004,h=.0008,pad=.021,sig=1);S=scan()
M=put(M,E_,None,mp,(jc,.001),h=.0008,pad=.024,sig=1,groove=tubes([(C_([(582.5,900.5),(586,904.5),(590,908),(594.5,910),(597,910)],.0002),.0011)]))
top=at(571,846,2.004);ends=[(at(538,908,2.056),.0050),(at(543,904,2.036),.0080),(at(554,898,2.030),.0090)]
def hair(P):
    F=None
    for e,r in ends: h=seg(P,top,e,.0155,r);F=h if F is None else smin(F,h,.008)
    return F
hk=np.array([top]+[e for e,_ in ends]);M=put(M,E_,hair,hk,(at(548,878,2.03),.042),k=.010,h=.0011,pad=.030,sig=2.5)
g=M.to_mesh();np.savez(sys.argv[2],v=np.asarray(g.vert_properties)[:,:3],f=np.asarray(g.tri_verts));print(M.status(),M.num_tri(),len(M.decompose()))
