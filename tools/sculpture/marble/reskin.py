"""reskin.py: the last skin over the joined mother. Belly and thigh are filled to one plane, the side of the neck is added, then every join is
drawn onto the half-level of a softened solid, with a mask that fades out, so nothing outside the joins moves."""
import numpy as np,trimesh,scipy.ndimage as nd
from manifold3d import Manifold,Mesh
from scipy.spatial import cKDTree as KD
from cam import C,FP,HX,HY,S,OX,OY
fade=lambda d,a,b:(lambda t:t*t*(3-2*t))(np.clip((b-d)/(b-a),0,1))
def rays(u,r):q=np.stack([(OX+u*S-HX)/FP,-(OY+r*S-HY)/FP,-np.ones_like(u,float)],-1);return q
def arr(G):m=G.to_mesh();return np.array(m.vert_properties)[:,:3].astype('f8'),np.array(m.tri_verts).astype('i8')
def ball(p,r):return trimesh.creation.icosphere(subdivisions=4,radius=r).vertices+p
def solid(V,F):
    # 3 softened solid
    st=.002;lo=np.array([-.47,-.66,-.17]);hi=np.array([.25,.70,.43]);N=np.round((hi-lo)/st).astype(int);I=trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(V,F,process=False),scale_to_box=False)
    X,Y=np.meshgrid(lo[0]+(np.arange(N[0])+.5)*st+1.3e-6,lo[1]+(np.arange(N[1])+.5)*st+1.7e-6,indexing='ij');o=np.c_[X.ravel(),Y.ravel(),np.full(X.size,1.)];d=np.tile([0,0,-1.],(len(o),1))
    loc,ir,it=I.intersects_location(o,d,multiple_hits=True);sg=np.sign((np.cross(V[F[it,1]]-V[F[it,0]],V[F[it,2]]-V[F[it,0]]))[:,2])
    # a ray that misses a face along its way is found by its count and taken from its neighbours
    tot=np.bincount(ir,sg,len(o));dup=np.zeros(len(o),bool);od=np.lexsort((loc[:,2],ir));a_,s_o=ir[od],sg[od];cs=np.cumsum(s_o);st0=np.r_[0,np.flatnonzero(np.diff(a_))+1];first=np.repeat(cs[st0]-s_o[st0],np.diff(np.r_[st0,len(a_)]));lv=-(cs-first);dup[a_[(lv<-.5)|(lv>1.5)]]=True;bad=(dup|(np.abs(tot)>.5)).reshape(N[0],N[1]);print('rays taken from neighbours',bad.sum(),'of',bad.size)
    # +1 where the solid ends going up in z: running sum of partial cells
    occ=np.zeros(tuple(N),'f4').reshape(-1,N[2]);zc=(loc[:,2]-lo[2])/st;zc=np.clip(zc,0,N[2]-1e-3);c=zc.astype(int);fr=zc-c
    df=np.zeros((len(o),N[2]+1),'f4');np.add.at(df,(ir,c),-sg*(1-fr));np.add.at(df,(ir,c+1),-sg*fr);occ=np.cumsum(df[:,:-1],1).reshape(tuple(N));del df
    ii=nd.distance_transform_edt(bad,return_distances=False,return_indices=True);occ=occ[ii[0],ii[1]]
    occ=np.clip(occ,0,1)
    print('solid',occ.min().round(2),occ.max().round(2),flush=True)
    return occ,lo,st
def draw(V,F,occ,lo,st,todo):
    V0=V.copy()
    import scipy.sparse as sp
    E=trimesh.Trimesh(V,F,process=False).edges_unique
    for w,s_ in todo:
        f_=nd.gaussian_filter(occ,s_/st);w=w.copy();w[w<.002]=0;j=np.where(w>0)[0];P_=V[j].copy();gr=lambda P_:nd.map_coordinates(f_,((P_-lo)/st-.5).T,order=1,mode='nearest')
        def toskin(P_,n):
            for _ in range(n):
                e=.002;v_=gr(P_)-.5;g=np.stack([(gr(P_+e*a)-gr(P_-e*a))/(2*e) for a in np.eye(3)],1);g2=(g**2).sum(1);stp=-v_[:,None]*g/np.maximum(g2,900.)[:,None];l=np.linalg.norm(stp,axis=1,keepdims=True);P_=P_+stp*np.minimum(1,.0025/np.maximum(l,1e-9))
            return P_
        P_=toskin(P_,8);k=np.full(len(V),-1);k[j]=np.arange(len(j));e=k[E];e=e[(e>=0).all(1)];A_=sp.coo_matrix((np.ones(2*len(e)),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(len(j),len(j))).tocsr();dg=np.asarray(A_.sum(1)).ravel();A_=sp.diags(1/np.maximum(dg,1))@A_;mv=(np.clip((w[j]-.25)/.4,0,1)*(dg>2))[:,None]
        for _ in range(7):   # folds left by the joins open along the skin
            for _ in range(4):P_=P_+(A_@P_-P_)*.7*mv
            P_=toskin(P_,2)
        P_=toskin(P_,3);V[j]+=(P_-V[j])*w[j,None];print('moved mm',np.percentile(np.linalg.norm(V[j]-V0[j],axis=1)*1000,[50,95,99.9]).round(2),flush=True)
    return V
def run(G,TB,WEB,w0,AL,AR,px,CUT):
    V,F=arr(G);armv=KD(w0[AL|AR]).query(V,distance_upper_bound=.012)[0]>.011;F0=F;F=F[armv[F].all(1)];I=trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(V,F,process=False),scale_to_box=False)   # without the arm and hand in front
    # 1 belly and thigh: along every column of the photograph the hollow at the groin is bridged
    us=np.arange(700,916,2.);rs=np.arange(520,872,2.);U,R=np.meshgrid(us,rs);q=rays(U,R).reshape(-1,3)
    t=I.intersects_first(np.tile(C,(len(q),1)),q);n=np.cross(V[F[t,1]]-V[F[t,0]],V[F[t,2]]-V[F[t,0]]);k=((V[F[t,0]]-C)*n).sum(1)/(q*n).sum(1);k[t<0]=np.nan;D=-k.reshape(U.shape)   # bigger is nearer
    line=np.interp(R,[520,600,667,719,760,872],[790,768,749,724,712,706]);m=np.clip((U-line+np.interp(R,[600,665],[45,3]))/np.interp(R,[600,672],[130,22]),0,1);m=m*m*(3-2*m)*fade(U,868,906)
    ref=np.nanmedian(D[:,(us>770)&(us<830)]);print('depth',np.nanpercentile(D,[0,5,50,95,100]).round(3),'ref',round(ref,3));D[np.abs(D-ref)>.16]=np.nan
    T=D.copy()
    for j in range(len(us)):
        c=D[:,j];ok=np.isfinite(c)&(U[:,j]>line[:,j]-2)
        if ok.sum()<20:continue
        x,y=rs[ok],nd.gaussian_filter1d(c[ok],2);h=[]
        for p in zip(x,y):
            while len(h)>1 and (h[-1][1]-h[-2][1])*(p[0]-h[-2][0])<=(p[1]-h[-2][1])*(h[-1][0]-h[-2][0]):h.pop()
            h.append(p)
        h=np.array(h);T[ok,j]=np.maximum(np.interp(x,h[:,0],h[:,1]),c[ok])
    # the hollow is filled by moving her own skin towards the camera, so no new edges appear
    ok_=np.isfinite(T);ii=nd.distance_transform_edt(~ok_,return_distances=False,return_indices=True);T=nd.gaussian_filter(T[tuple(ii)],(7,5));add=np.where(ok_,T-D,np.nan);miss=~np.isfinite(add);ii=nd.distance_transform_edt(miss,return_distances=False,return_indices=True);add=add[tuple(ii)]
    m=nd.gaussian_filter(m*fade(-R,-548,-524)*fade(R,790,866),2);print('hollow cm, rows 600 to 760, at x 740 780 820 860\n',(add[40:121:8,[20,40,60,80]]*100).round(1));add=np.clip(add,-.01,.09)*m;print('filled at the groin, cm: most',round(add.max()*100,1),'| slope down x=800, degrees',np.degrees(np.arctan(np.diff(nd.gaussian_filter1d(D[:,50]+add[:,50],3)[::12])/(24*S/FP*C[2]))).round())
    F=F0;p_=px(V);n_=trimesh.Trimesh(V,F,process=False).vertex_normals;d_=-(V[:,2]-C[2])
    in_=(p_[:,0]>us[0])&(p_[:,0]<us[-1])&(p_[:,1]>rs[0])&(p_[:,1]<rs[-1])&armv;co=np.stack([(p_[:,1]-rs[0])/2,(p_[:,0]-us[0])/2]);Df=D.copy();b_=~np.isfinite(Df);ii=nd.distance_transform_edt(b_,return_distances=False,return_indices=True);Df=Df[tuple(ii)]
    gap_=d_+nd.map_coordinates(Df,co,order=1,mode='nearest');w_=in_*fade(gap_,.01,.15)*nd.map_coordinates(add,co,order=1,mode='nearest');V=V+(C-V)/d_[:,None]*w_[:,None];fillpts=V[w_>.003][::20]
    G=Manifold(Mesh(vert_properties=V.astype('f4'),tri_verts=F.astype('u4')));print('after fill',G.status(),G.num_tri())
    # 2 the side of the neck, from behind the jaw down to the collar bone
    # moved out of her own skin, so that nothing is stuck on
    at=lambda u,r,d:(lambda q:C+q/np.linalg.norm(q)*d)(rays(np.array([float(u)]),np.array([float(r)]))[0])
    V,F=arr(G);dc=np.linalg.norm(V-C,axis=1);n0_=[at(706,205,10.100),at(694,226,10.092),at(676,256,10.090)];neck=np.array([a+(b-a)*t_ for a,b in zip(n0_[:-1],n0_[1:]) for t_ in np.linspace(0,1,60)])
    w_=np.exp(-(KD(neck).query(V)[0]/.024)**2/1.6)*fade(-dc,-10.085,-10.045)*fade(dc,10.13,10.17);V=V+(C-V)/dc[:,None]*(w_*.021)[:,None];G=Manifold(Mesh(vert_properties=V.astype('f4'),tri_verts=F.astype('u4')))
    n9=G.num_tri();G=G.simplify(.000012);V,F=arr(G);print('slivers gone',n9,'->',G.num_tri());I=trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(V,F,process=False),scale_to_box=False)
    # 4 what is drawn anew, and how softly
    fk=np.array([I.intersects_location(C[None],rays(np.array([u]),np.array([r])),multiple_hits=False)[0][0] for u,r in((744.,660.),(748.,668.),(742.,680.),(738.,694.),(734.,708.))])
    lz=I.intersects_location(np.array([[.074,yb,-1.] for yb in(.02,.05,.08,.11)]),np.tile([0,0,1.],(4,1)),multiple_hits=False)[0]
    gp=np.vstack([TB['gR'],TB['gL']]);gp=gp[(gp[:,1]<-.125)&(gp[:,1]>-.57)];arm_=w0[AL|AR]
    np.savez('h/vol-in.npz',v=V,f=F,fk=fk,lz=lz,gp=gp,arm=arm_,web=WEB,fill=fillpts,cut=CUT)
    import skinvol;V,F=skinvol.run()
    return Manifold(Mesh(vert_properties=V.astype('f4'),tri_verts=F.astype('u4')))
