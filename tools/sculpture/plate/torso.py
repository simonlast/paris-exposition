"""Thighs and torso as closed solids: rays from an axis read the scan in front, a plain back closes them against the stone."""
import sys;sys.path.insert(0,'/home/user/py')
import numpy as np,trimesh
from scipy import ndimage as nd
from rl import Scan
N=160;TH=np.linspace(0,2*np.pi,N,endpoint=False);C,S=np.cos(TH),np.sin(TH)
def tube(yy,cx,cz,r):
    n=N;pts=np.stack([cx[:,None]+r*C,np.repeat(yy[:,None],n,1),cz[:,None]+r*S],-1).reshape(-1,3);M=len(yy);i=np.arange(M-1)[:,None]*n+np.arange(n);j=np.arange(M-1)[:,None]*n+(np.arange(n)+1)%n
    f=np.vstack([np.c_[i.ravel(),(i+n).ravel(),j.ravel()],np.c_[j.ravel(),(i+n).ravel(),(j+n).ravel()]]);q=len(pts);pts=np.vstack([pts,pts[:n].mean(0),pts[-n:].mean(0)]);u=np.arange(n);v=(u+1)%n
    f=np.vstack([f,np.c_[u,v,np.full(n,q)],np.c_[v+(M-1)*n,u+(M-1)*n,np.full(n,q+1)]]);m=trimesh.Trimesh(pts,f,process=False)
    if m.volume<0: m.invert()
    return m.vertices,m.faces
def read(sc,yy,cx,cz,a,fr,bk,soft=(2,1.6),tol=.35,back=-.05):
    """radius over height and angle"""
    base=1/np.sqrt((C/a[:,None])**2+(S/np.where(S>0,fr[:,None],bk[:,None]))**2);o=np.stack([np.repeat(cx,N),np.repeat(yy,N),np.repeat(cz,N)],1);d=np.stack([np.tile(C,len(yy)),np.zeros(N*len(yy)),np.tile(S,len(yy))],1)
    far=(base*1.5).ravel();t,_,q=sc.cast(o+d*far[:,None],-d);rr=np.where(t>=0,((q-o)*d).sum(1),np.nan).reshape(base.shape);rr=np.where(abs(rr/base-1)<tol,rr,np.nan);bad=np.isnan(rr)
    # holes take the nearest reading at the same angle
    i=nd.distance_transform_edt(np.hstack([bad]*3),return_distances=False,return_indices=True);R3=np.hstack([rr]*3)[tuple(i)][:,N:2*N];rr=np.where(bad&(S>.1),R3,np.where(bad,base,rr))
    pad=lambda q:np.hstack([q[:,-8:],q,q[:,:8]]);rr=nd.median_filter(pad(rr),(9,9),mode='nearest')[:,8:-8]
    w=np.clip((S-back)/.35,0,1);w=w*w*(3-2*w);r=base*(1-w)+rr*w;print('seen',round(1-bad[:,S>.2].mean(),3));return nd.gaussian_filter(r,soft,mode=('nearest','wrap'))
def torso(V,F,lo=1.35,hi=1.98):
    sc=Scan(V,F);yy=np.arange(lo,hi+.001,.0025);ys=np.arange(1.40,1.93,.02);xs=np.arange(-.36,.25,.003);gx,gy=np.meshgrid(xs,ys);t,_,q=sc.cast(np.c_[gx.ravel(),gy.ravel(),np.full(gx.size,2.)],np.tile([0,0,-1.],(gx.size,1)));H=np.where(t>=0,q[:,2],-1).reshape(gx.shape);rows=[]
    for y,h in zip(ys,H):
        k=np.where(h>-.045)[0];m=np.where(np.diff(k)>4)[0];k=max(np.split(k,m+1),key=len);x0,x1=xs[k[0]],xs[k[-1]];top=np.percentile(h[k],97);rows.append((x0,x1,top))
    R=np.array(rows);print('torso',[(round(y,2),*r.round(3)) for y,r in list(zip(ys,R))[::4]]);x0,x1,top=[np.poly1d(np.polyfit(ys,R[:,j],6))(np.clip(yy,1.40,1.915)) for j in range(3)]
    cx=(x0+x1)/2;a=(x1-x0)/2;cz=np.full(len(yy),-.03);fr=top-cz;bk=np.full(len(yy),.068)
    r=read(sc,yy,cx,cz,a,fr,bk,back=-.12);s=lambda t:np.clip(t,0,1)**1.5
    ins=0;r=r-s((lo+.075-yy)/.075)[:,None]*.030-s((yy-1.925)/.05)[:,None]*.022;r=nd.gaussian_filter(r,(1,3),mode=('nearest','wrap'));return tube(yy,cx,cz,r)
def hips(V,F,y0=1.225,y1=1.945,h=.0025):
    """the hips just as the scan has them in front, sloping back to the stone"""
    X=np.arange(-.32,.17,h);Y=np.arange(y0,y1,h);gx,gy=np.meshgrid(X,Y);t,_,q=Scan(V,F).cast(np.c_[gx.ravel(),gy.ravel(),np.full(gx.size,2.)],np.tile([0,0,-1.],(gx.size,1)));z=np.where(t>=0,q[:,2],-1).reshape(gx.shape)
    back=-.080+np.clip((1.43-gy)/.185,0,1)**1.3*.085+np.clip((gy-1.47)/.26,0,1)*.11;z=nd.median_filter(z,5);thr=back+.012+np.clip((gy-1.42)/.10,0,1)*.012;m=(z>thr);m=nd.gaussian_filter(m.astype(float),2.5)>.5;m=nd.binary_opening(m,iterations=2);m[[0,-1]]=0;m[:,[0,-1]]=0
    fill=nd.distance_transform_edt(~(m&(z>thr)),return_distances=False,return_indices=True);z=nd.gaussian_filter(z[tuple(fill)],1.2)-.0004-np.clip((1.30-gy)/.075,0,1)*.012-np.clip((gy-1.47)/.05,0,1)*.0022*np.clip((1-abs(gx+.05)/.4),0,1)-np.clip((gy-1.62)/.1,0,1)*.012;z=np.maximum(z,back+.004)
    n=m.size;I=np.arange(n).reshape(m.shape);c=m[:-1,:-1]&m[1:,:-1]&m[:-1,1:]&m[1:,1:];a,b,d,e=I[:-1,:-1][c],I[:-1,1:][c],I[1:,1:][c],I[1:,:-1][c];T=np.vstack([np.c_[a,b,d],np.c_[a,d,e]])
    E=np.vstack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]);_,ix,ct=np.unique(np.sort(E,1),axis=0,return_index=True,return_counts=True);E=E[ix[ct==1]]
    f=np.vstack([T,T[:,::-1]+n,np.c_[E[:,0],E[:,0]+n,E[:,1]+n],np.c_[E[:,0],E[:,1]+n,E[:,1]]]);v=np.vstack([np.c_[gx.ravel(),gy.ravel(),z.ravel()],np.c_[gx.ravel(),gy.ravel(),back.ravel()]]);u,inv=np.unique(f,return_inverse=True);k=trimesh.Trimesh(v[u],inv.reshape(f.shape),process=False)
    if k.volume<0: k.invert()
    print('hips',k.is_watertight,k.volume);return k.vertices,k.faces
if __name__=='__main__':
    import pickle
    P=pickle.load(open('parts.pkl','rb'));V,F=[(np.asarray(V),np.asarray(F)) for n,V,F in P if n=='body'][0];v,f=torso(V,F);np.savez('T.npz',v=v,f=f,up=1)
