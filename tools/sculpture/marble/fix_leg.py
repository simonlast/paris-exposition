from fix_base import *
TOE=26
import scipy.ndimage as nd
def leg(U,F,who,A):
    m=np.where(who==11)[0];P=U[m].copy();N0=trimesh.Trimesh(U,F,process=False).vertex_normals[m]
    mm=1.43   # one photograph pixel at her leg, in mm
    def edges(P):
        Q=px(P);ys=np.arange(930,1372,3);lo=np.array([Q[np.abs(Q[:,1]-y)<2,0].min() for y in ys]);hi=np.array([Q[np.abs(Q[:,1]-y)<2,0].max() for y in ys]);return Q,ys,lo,hi
    # 1 ripples where the thigh was joined
    Q,ys,lo,hi=edges(P)
    # 2 the front outline as in the photograph: kneecap, step under it, shin, slimmer instep
    T=np.array([(930,664),(961,667),(982,664),(1002,667),(1016,672),(1030,675.5),(1045,674.5),(1072,671.5),(1129,667),(1186,663),(1227,659.5),(1256,654),(1274,646.5),(1290,637),(1305,628),(1320,617),(1333,607),(1347,590),(1356,578)])
    a=np.interp(ys,T[:,0],T[:,1])-lo;print('front outline off, px',a[::8].round(1));a=nd.gaussian_filter1d(a,1.2)*sm(930,962,ys)*sm(1330,1296,ys)
    y=Q[:,1];l,h=np.interp(y,ys,nd.gaussian_filter1d(lo,1)),np.interp(y,ys,nd.gaussian_filter1d(hi,2));t=np.clip((Q[:,0]-l)/(h-l),0,1);d=np.interp(y,ys,a)*(1-sm(0,.75+.15*sm(1190,1290,y),t))
    P[:,0]+=d*S/FP*(C[2]-P[:,2])
    # the back of the foot lowered onto the photograph's line, column by column
    Q=px(P);foot=Q[:,1]>1270;xs=np.arange(548,662,3);top=np.array([Q[foot&(np.abs(Q[:,0]-x)<2),1].min() for x in xs]);bot=np.array([Q[foot&(np.abs(Q[:,0]-x)<2),1].max() for x in xs])
    B=np.array([(545,1375),(556,1369),(570,1361),(583,1353),(596,1343),(608,1332),(618,1319),(628,1305),(640,1287),(660,1270)]);r=np.interp(xs,B[:,0],B[:,1])-top;print('back of the foot off, px',r[::4].round(1));r=nd.gaussian_filter1d(np.minimum(np.clip(r,-6,22),np.interp(xs,[548,575,606],[6,7,22])),3)*sm(650,622,xs)
    l,h=np.interp(Q[:,0],xs,nd.gaussian_filter1d(top,1.5)),np.interp(Q[:,0],xs,nd.gaussian_filter1d(bot,1.5));t=np.clip((Q[:,1]-l)/(h-l),0,1);P[:,1]-=foot*np.interp(Q[:,0],xs,r)*(1-t)*S/FP*(C[2]-P[:,2])
    # 3 bone under the skin: (row, col) in the photograph, height mm, radius mm across and down
    Q=px(P);vw=C-P;vw/=np.linalg.norm(vw,axis=1,keepdims=True);face=sm(-.35,.35,(N0*vw).sum(1));g=lambda c,r,sx,sy,rot=0:(lambda dx,dy:np.exp(-((dx*np.cos(rot)+dy*np.sin(rot))/sx)**2/2-((-dx*np.sin(rot)+dy*np.cos(rot))/sy)**2/2))((Q[:,0]-c)*mm,(Q[:,1]-r)*mm)
    b=np.zeros(len(P))
    for c,r,h_,sx,sy,rot in((672,983,3.5,14,19,0),(690,1010,-2.2,9,14,.5),(684,1026,1.2,7,12,0),   # kneecap, hollow beside it, the tendon's end
        (711,1277,5.0,9,10,.3),(724,1268,-3.0,5,16,.1),(697,1290,-2.5,8,9,.6),(679,1301,2.2,10,8,.6),(680,1330,-2.5,20,7,-.45)):   # ankle bone, groove before the tendon, hollow, high point of the arch, arch
        b+=h_*1e-3*g(c,r,sx,sy,rot)
    P+=N0*(b*face)[:,None]
    # 4 an edge along the shin
    sh=np.array([(690,1050),(684,1100),(679,1150),(675,1195)]);cx=np.interp(Q[:,1],sh[:,1],sh[:,0]);P+=N0*(.0016*np.exp(-((Q[:,0]-cx)*mm/5.5)**2/2)*face*sm(1035,1065,Q[:,1])*sm(1215,1180,Q[:,1]))[:,None]
    out=U.copy();out[m]=P;return out
if __name__=='__main__':
    if not os.path.exists(W+'legsub.npz'):
        z=np.load(W+'v6.npz');F=z['f'];k=np.load(W+'who.npz');U,who=k['U'],k['who'];on=who==11;f=F[on[F].all(1)];i=np.unique(f);nf=np.full(len(U),-1);nf[i]=np.arange(len(i));np.savez(W+'legsub.npz',i=i,U=U[i],f=nf[f])
    z=np.load(W+'legsub.npz');U,F=z['U'],z['f'];who=np.full(len(U),11);A=graph(F,len(U));Q=px(U)
    e=np.zeros(len(U),bool);ed=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1);u,c=np.unique(ed[:,0]*len(U)+ed[:,1],return_counts=True);b=u[c==1];e[b//len(U)]=e[b%len(U)]=True
    def smooth(U,w,n,back):
        w=(w*~e)[:,None]
        for _ in range(n):U=U+(A@U-U)*w*.6;U=U-(A@U-U)*w*back
        return U
    U=smooth(U,np.exp(-(((Q[:,0]-672)/14)**2+((Q[:,1]-1062)/45)**2)**2),120,.61)
    U0=U.copy();U=smooth(U,(sm(588,560,Q[:,0])*sm(1300,1330,Q[:,1])+sm(640,610,Q[:,0])*sm(1352,1364,Q[:,1])).clip(0,1),TOE,.56)   # worn nails become plain toes
    G=leg(U,F,who,A);Q=px(G);G=smooth(G,.75*np.ones(len(G))*sm(1372,1352,Q[:,1])*sm(925,950,Q[:,1]),45,.585);np.savez(W+'legv.npz',v=slide.on(G).astype('f4'),f=F)
