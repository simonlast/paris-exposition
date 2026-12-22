"""The bare foot under the hem, toe by toe; the block is left to the scene. Toes from CNAM-II-23, where each is a few pixels wide."""
from hk import *
q=np.load(sys.argv[1]);M=man(q['v'],q['f']);Y0=-.4395
T=[(-.0185,.0062,.1125),(-.0286,.0047,.1130),(-.0368,.0044,.1090),(-.0440,.0041,.1035),(-.0503,.0038,.0970)]
def foot(P):
    f=smin(seg(P,(-.033,-.402,.050),(-.0245,-.4275,.0915),.0165,.0105),seg(P,(-.036,-.406,.048),(-.0425,-.4300,.0850),.0160,.0085),.010);t=None
    for x,r,z in T:
        b=np.array([x*.93-.002,Y0+.0118-r*.15,z-.0245]);m=np.array([x,Y0+r+.0030,z-.0115]);e=np.array([x,Y0+r*.92,z-r*.8])
        s=np.minimum(seg(P,b,m,r*1.02,r*.95),seg(P,m,e,r*.95,r*1.03));t=s if t is None else smin(t,s,.0010)
        n=np.linalg.norm((P-(e+np.array([0,r*1.12,.0008])))/np.array([.62,.35,.75]),axis=-1)-r;t=-smin(-t,n*.35,.0007)
    return smin(f,t,.0045)
bx=lambda a,b:m3.Manifold.cube([v-u for u,v in zip(a,b)]).translate(list(a))
pts=np.array([(-.052,-.436,.075),(-.014,-.405,.112)]);c=np.array([-.03,-.42,.09])
M=put(M,bx((-.075,-.46,.079),(-.002,-.400,.14)),foot,pts,(c,.001),k=.004,h=.0010,pad=.018,sig=1)
from soften import soften
for c_ in((-.058,-.432,.076),(-.058,-.415,.076)): M=soften(M,c_,.016,3.)
for c_,r_,g_ in(((-.0095,.333,0),.052,2.4),((.168,.066,.005),.03,3.),((-.178,.066,.0),.03,3.)): M=soften(M,c_,r_,g_)
M=M.trim_by_plane([0,1,0],Y0);M=max(M.decompose(),key=lambda k:k.volume());g=M.to_mesh();np.savez(sys.argv[2],v=np.asarray(g.vert_properties)[:,:3],f=np.asarray(g.tri_verts),up=1);print(M.status(),M.num_tri())
