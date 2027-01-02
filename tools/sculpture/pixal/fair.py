"""fair.py in.npz out.npz her|him : makes the skin one calm surface, as a founder's file and the sculptor's thumb leave it. Bumps and dents shorter than a chosen length (joins, scan lumps, grain of the grid) are taken out by bending the surface as little as it can while it stays where it was; true creases, breasts, face, hair, hands and feet keep their own shape"""
import sys;IN,OUT,WHO=sys.argv[1:4];sys.argv=['x','','','/tmp/x.npz'];exec(open('mix.py').read().split('def part')[0])
import numpy as np,trimesh,scipy.sparse as ss
from scipy.sparse.linalg import cg,LinearOperator
from scipy.spatial import cKDTree
seg=lambda a,b:np.linalg.norm(Y-a-(((Y-a)@(b-a)/((b-a)@(b-a))).clip(0,1))[:,None]*(b-a),axis=1);sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1));z=np.load(IN);y0=z['v'].astype(float);F=z['f'];Y=y0.copy();N=len(Y)
def lap(v):
    a=v[F];o=[];r=[];c=[]
    for i in range(3):
        p,q,s=a[:,i],a[:,(i+1)%3],a[:,(i+2)%3];w=((q-p)*(s-p)).sum(1)/np.maximum(np.linalg.norm(np.cross(q-p,s-p),axis=1),1e-12);w=np.clip(w,.02,8)/2;j,k=F[:,(i+1)%3],F[:,(i+2)%3];r+=[j,k];c+=[k,j];o+=[w,w]
    W=ss.coo_matrix((np.concatenate(o),(np.concatenate(r),np.concatenate(c))),shape=(N,N)).tocsr();A=np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1)/6;m=np.bincount(F.ravel(),np.repeat(A,3),N);m=np.maximum(m,np.median(m)*.05);return ss.diags(np.asarray(W.sum(1)).ravel())-W,m
def fair(v,l): # l: the length of wave, metres, that is halved
    L,m=lap(v);s=(l/(2*np.pi))**2;B=ss.diags(s/np.sqrt(m))@L;K=(B.T@B+ss.diags(m)).tocsr();d=1/K.diagonal();M=LinearOperator((N,N),lambda x:x*d);o=[]
    for i in range(3):
        x,i_=cg(K,m*v[:,i],x0=v[:,i],rtol=1e-7,maxiter=4000,M=M);o.append(x)
    return np.stack(o,1)
s0=fair(Y,np.full(N,.016));L,m=lap(s0);H=np.linalg.norm(L@s0,axis=1)/m/2;H=np.minimum(H,400);e=trimesh.Trimesh(Y,F,process=False).edges_unique
A=ss.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(N,N)).tocsr();A=ss.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
for _ in range(6):H=A@H
hard=H>75
from scipy.sparse.csgraph import connected_components as cc_
i=np.where(hard)[0];lb=cc_(A[i][:,i])[1];ar=np.bincount(lb,m[i]);i=i[ar[lb]>2.2e-4];hard=np.zeros(N,bool);hard[i]=1 # single specks are grain, a real crease is long
t=cKDTree(Y[hard]);d,_=t.query(Y,workers=-1);keep=1-sm((d-.003)/.022) # by a crease the skin stays
near=lambda p,r,s:1-sm((np.linalg.norm(Y-np.asarray(p),axis=1)-r)/s)
if WHO=='her':
    l=np.full(N,.075);yy=Y[:,1];l+=.055*sm((yy-.10)/.08)*sm((.60-yy)/.04) # belly, chest and back: broad planes
    pr=[near(J['head'],.135,.06),near(J['chin'],.04,.05),near(J['rhand'],.06,.06),near(J['lhand'],.07,.06),sm((-.89-yy)/.08)]
    B=np.load('/tmp/breast.npz');wb=0
    for c,a in zip(B['c'],B['a']):
        r=Y-c;q=np.linalg.norm(r,axis=1);u=(r@B['up'])/B['r'];wb=np.maximum(wb,(1-sm((q-B['r']*1.08)/.022))*(1-sm((u-.15)/.95))*sm((r@a+.03)/.02))
        tip=np.linalg.norm(r-a*B['r']*1.055,axis=1);pr.append(1-sm((tip-.012)/.008))
    l=np.exp(np.log(l)*(1-wb)+np.log(.030)*wb);keep=keep*(1-wb)
    import fitmask as FM;P=FM.Z['P_m1937'];q=np.c_[Y,np.ones(N)]@P.T;q=q[:,:2]/q[:,2:];C=-np.linalg.inv(P[:,:3])@P[:,3];n_=trimesh.Trimesh(Y,F,process=False).vertex_normals;fl=np.array([[797,498],[806,495],[822,480],[838,464.]]);df=np.full(N,99.)
    for a,b in zip(fl[:-1],fl[1:]):t_=(((q-a)@(b-a))/((b-a)@(b-a))).clip(0,1);df=np.minimum(df,np.linalg.norm(q-a-t_[:,None]*(b-a),axis=1))
    df=df*.00143*(1/((((C-Y)*n_).sum(1)>0)&(np.linalg.norm(Y-(J['neck']+J['waist'])/2,axis=1)<.3)&(seg(J['lsh'],J['lel'])>.07)&(seg(J['lel'],J['lwr'])>.07)).clip(1e-3)) # the fold over her hip, metres from it
else:
    KL=np.load('/tmp/kidlaid.npz')['v'];KL=KL[KL[:,1]>np.percentile(KL[:,1],12)];dh=cKDTree(KL).query(Y,workers=-1)[0];l=np.full(N,.060);yy=Y[:,1];pr=[1-sm((dh-.004)/.03),near(J['krwr'],.05,.02),near(J['klwr'],.05,.02),sm((-.95-yy)/.03)]
k=np.max([keep]+pr,0)
for _ in range(12):k=A@k;g_=np.log(l)*(1-k)+np.log(.007)*k;D_=ss.diags(m)
for t_ in(.022,.022,.010): # the change from calm to kept is slow, so that no line shows where it happens
    K=(D_+t_**2*L).tocsr();x,_=cg(K,m*g_,x0=g_,rtol=1e-6,maxiter=800,M=ss.diags(1/K.diagonal()));g_=np.minimum(g_,x) if t_>.015 else x
l=np.exp(g_)
if WHO=='him':l=np.minimum(l,.0025+.0575*sm((dh-.004)/.05)) # his face and hair stay as cut
Y=fair(Y,l)
if WHO=='her':n_=trimesh.Trimesh(Y,F,process=False).vertex_normals;Y=Y-n_*((.0050*np.exp(-df/.0045)-.0012*np.exp(-((df-.014)/.007)**2))*sm((q[:,0]-787)/26)*sm(((n_*(C-Y)).sum(1)/np.linalg.norm(C-Y,axis=1)-.02)/.42))[:,None] # it dies away where her side turns from the camera; cut in as the print shows it, its lips a little full
def blunt(Y,c,R,r,h=.0007): # what is thinner than a wire of radius r, such as a drip at a fingertip, goes
    from scipy import ndimage as nd;c=np.asarray(c);n=int(2*R/h);ax=[c[i]-R+np.arange(n)*h for i in range(3)];o=np.stack(np.meshgrid(ax[0],ax[1],indexing='ij'),-1).reshape(-1,2);o=np.c_[o+1e-6,np.full(len(o),-3.)];M=trimesh.Trimesh(Y,F,process=False);q,j,_=trimesh.ray.ray_pyembree.RayMeshIntersector(M,scale_to_box=False).intersects_location(o,np.tile([0,0,1.],(len(o),1)),multiple_hits=True);V=np.zeros((len(o),n+1),'i4');np.add.at(V,(j,np.clip(np.ceil((q[:,2]-ax[2][0])/h).astype(int),0,n)),1);b=(np.cumsum(V,1)[:,:n]%2).astype(bool).reshape(n,n,n)
    E=nd.distance_transform_edt;core=E(b)*h>r;out=(E(~core)*h-r).astype('f4');out=nd.gaussian_filter(out,1.);i=np.where(np.linalg.norm(Y-c,axis=1)<R-.012)[0]
    G=np.stack(np.gradient(out,h));Z=Y.copy()
    for _ in range(12):
        u=((Z[i]-(c-R))/h).T;d=nd.map_coordinates(out,u,order=1);g=np.stack([nd.map_coordinates(a,u,order=1) for a in G],1);g/=np.linalg.norm(g,axis=1)[:,None]+1e-9;ex=np.maximum(d-.0007,0);Z[i]-=g*(ex*.7)[:,None]
    print('blunted',(np.linalg.norm(Z[i]-Y[i],axis=1)>.0004).sum(),'points, most mm',(np.linalg.norm(Z-Y,axis=1).max()*1000).round(1));return Z
if WHO=='her': # the lower edge of her ribs stands over the belly: one level line in the 1925 photograph, dark above and light below, that runs into the fold at her hip
    P5=np.load(__import__('os').environ.get('P25','/tmp/P25.npy'));q5=np.c_[Y,np.ones(N)]@P5.T;q5=q5[:,:2]/q5[:,2:];C5=-np.linalg.inv(P5[:,:3])@P5[:,3];n_=trimesh.Trimesh(Y,F,process=False).vertex_normals;e5=C5-Y;e5/=np.linalg.norm(e5,axis=1)[:,None]
    dn=(q5[:,1]-np.interp(q5[:,0],[1836,1852,1867,1880,1892],[1117,1115,1112,1107,1100]))*.0034;m5=sm((q5[:,0]-1828)/16)*sm((1900-q5[:,0])/14)*sm(((n_*e5).sum(1)-.05)/.35)*sm((seg(J['rsh'],J['rel'])-.055)/.02)*sm((seg(J['rel'],J['rwr'])-.055)/.02)*sm((seg(J['lsh'],J['lel'])-.055)/.02)*sm((seg(J['lel'],J['lwr'])-.055)/.02)*(np.abs(Y[:,1]-.16)<.2)
    Y=Y+n_*((.0032*np.exp(-((dn+.020)/.023)**2)-.0032*np.exp(-((dn-.014)/.019)**2))*m5)[:,None];print('rib edge on',(m5>.5).sum(),'points')
for c_ in ((J['rhand'],J['lhand']) if WHO=='her' else (np.load('/tmp/himaxis.npz')['p'][2],)):Y=blunt(Y,c_,.13,.0036,.0009)
d=np.linalg.norm(Y-y0,axis=1)*1000;print('kept',(k>.5).mean().round(2),'moved mm',np.percentile(d,[50,90,99,100]).round(2));np.savez('/tmp/fairkeep.npz',k=k,H=H)
np.savez(OUT,**{q:z[q] for q in z.files if q!='v'},v=Y)
