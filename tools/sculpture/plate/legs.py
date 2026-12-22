"""Closes her legs behind and gives her feet: legs(V,F) -> body faces to keep, list of closed solids."""
import sys;sys.path.insert(0,'/home/user/py')
import numpy as np,trimesh
from rl import Scan
from skimage.measure import marching_cubes
from lfeet import cap,smin,grown
BASE=.505
def legs(V,F,hi=1.36):
    top_=1.40
    ys=np.arange(.60,1.401,.02);xs=np.arange(-.34,.14,.003);gx,gy=np.meshgrid(xs,ys);t,_,q=Scan(V,F).cast(np.c_[gx.ravel(),gy.ravel(),np.full(gx.size,2.)],np.tile([0,0,-1.],(gx.size,1)))
    H=np.where(t>=0,q[:,2],-1).reshape(gx.shape);L=[]
    guess=[-.21,-.055];rows=[]
    for y,h in zip(ys,H):
        r=[]
        for k in(0,1):
            c=guess[k];w=(abs(xs-c)<.05);top=np.percentile(h[w],80);a=.05
            for _ in range(12):
                cz=top-a;ok=h>cz;i=np.argmin(abs(xs-c));l=i
                while l>0 and ok[l-1]: l-=1
                m=i
                while m<len(xs)-1 and ok[m+1]: m+=1
                r0,r1=xs[l],xs[m]
                if k==0: r1=min(r1,(guess[0]+guess[1])/2+.02)
                else: r0=max(r0,(guess[0]+guess[1])/2-.0)
                a=np.clip((r1-r0)/2,.036,.095)
            c=(r0+r1)/2;guess[k]=guess[k]*.5+c*.5;r.append((c,top-a,a,top))
        rows.append(r)
    R=np.array(rows)     # y, leg, (x, z, a, front)
    P=[[np.poly1d(np.polyfit(ys,R[:,k,j],5)) for j in range(4)] for k in(0,1)]
    for y,r in list(zip(ys,R))[::5]: print(round(y,2),r.round(3).tolist())
    S=[];sc=Scan(V,F);from scipy import ndimage as nd
    n=96;th=np.linspace(0,2*np.pi,n,endpoint=False);c,s_=np.cos(th),np.sin(th);yy=np.arange(BASE+.056,1.485,.004)
    X=[];A=[]
    for k in(0,1):
        yc=np.clip(yy,.60,top_);e=np.clip((.78-yy)/.14,0,1);cx=P[k][0](yc)*(1-e)+e*(-.203,-.036)[k];cz=P[k][1](yc);a=P[k][2](yc)*(1-e)+e*(.0355,.0335)[k];fr=np.maximum(P[k][3](yc)-cz,a*.8);X.append(cx);A.append((cx,cz,a,fr))
    split=(A[0][0]+A[1][0])/2
    for k in(0,1):
        cx,cz,a,fr=A[k];base=1/np.sqrt((c/a[:,None])**2+(s_/np.where(s_>0,fr[:,None],np.minimum(a,.085)[:,None]))**2)
        o=np.stack([np.repeat(cx,n),np.repeat(yy,n),np.repeat(cz,n)],1);d=np.stack([np.tile(c,len(yy)),np.zeros(n*len(yy)),np.tile(s_,len(yy))],1)
        # the last skin the ray leaves within reach, looked at from outside
        far=(base*1.75).ravel();t,_,q=sc.cast(o+d*far[:,None],-d);rr=np.where(t>=0,((q-o)*d).sum(1),np.nan).reshape(base.shape)
        rr=np.where(np.abs(rr/base-1)<np.where(yy>1.18,.62,.30)[:,None],rr,np.nan);bad=np.isnan(rr);rr=np.where(bad,base,rr)
        w=np.clip((np.sin(th)+.05)/.40,0,1);w=w*w*(3-2*w);w=nd.gaussian_filter(np.where(bad,0.,1.),(2,2),mode=('nearest','wrap'))*w
        rr=nd.median_filter(np.hstack([rr[:,-6:],rr,rr[:,:6]]),(7,5),mode='nearest')[:,6:-6];r=base*(1-w)+rr*w;r=nd.gaussian_filter(r,(2,1.2),mode=('nearest','wrap'))
        side=(1 if k==0 else -1);room=np.where(c*side>.05,np.abs(split-cx)[:,None]/np.maximum(c*side,.05),9.)-.0005;r=np.minimum(r,room) 
        r=r-np.clip((yy[:,None]-np.where(s_<-.2,1.38,1.42))/.06,0,1)*.028-np.clip((BASE+.084-yy)/.03,0,1)[:,None]*.012;rr0=0;print('leg',k,'seen',round(1-bad.mean(),2),(rr/base)[~bad].mean().round(3))
        pts=np.stack([cx[:,None]+r*c,np.repeat(yy[:,None],n,1),cz[:,None]+r*s_],-1).reshape(-1,3);N=len(yy)
        i=np.arange(N-1)[:,None]*n+np.arange(n);j=np.arange(N-1)[:,None]*n+(np.arange(n)+1)%n;f=np.vstack([np.c_[i.ravel(),(i+n).ravel(),j.ravel()],np.c_[j.ravel(),(i+n).ravel(),(j+n).ravel()]])
        q0=len(pts);pts=np.vstack([pts,pts[:n].mean(0),pts[-n:].mean(0)]);u=np.arange(n);v=(u+1)%n;f=np.vstack([f,np.c_[u,v,np.full(n,q0)],np.c_[v+(N-1)*n,u+(N-1)*n,np.full(n,q0+1)]]);m=trimesh.Trimesh(pts,f,process=False)
        if m.volume<0: m.invert()
        S.append((m.vertices,m.faces))
    # the seat, closed behind down to the fold over each thigh
    print('ankles',R[:4].round(3).tolist())
    # feet, 23 cm, flat on the base; toes a little outward
    for k,(d,side) in enumerate((((-.10,1.),1),((.26,1.),-1))):
        ax,az,ra=((-.203,P[0][1](.60),.036),(-.036,P[1][1](.60),.034))[k];s=1.58;d=np.array(d);d/=np.linalg.norm(d);mid=np.array([d[1],-d[0]])*side;h=.0022
        g=[np.arange(-.10,.25,h),np.arange(-.012,.20,h),np.arange(-.085,.085,h)];X=np.stack(np.meshgrid(*g,indexing='ij'),-1)
        K=grown(X/s,0.)*s
        # the ankle rises into her own shin
        K=smin(K,np.maximum(np.hypot((X[...,0]+.0),X[...,2])-np.interp(X[...,1],[.05,.075,.092,.115,.13],[.031,ra*.88,ra*.86,.020,.012]),np.maximum(.045-X[...,1],X[...,1]-.13)),.035);K=np.maximum(K,-.008-X[...,1])
        v,f,_,_=marching_cubes(K,0.);v=v*h+[g[0][0],g[1][0],g[2][0]]
        W=np.stack([ax+v[:,0]*d[0]+v[:,2]*mid[0],BASE+v[:,1]-.001,az+v[:,0]*d[1]+v[:,2]*mid[1]],1);m=trimesh.Trimesh(W,f,process=False);m.fix_normals()
        if m.volume<0: m.invert()
        S.append((m.vertices,m.faces));print('foot',k,W.min(0).round(3),W.max(0).round(3),m.is_watertight)
    c=V[F].mean(1);y=c[:,1];yc=np.clip(y,.6,hi);mid=(P[0][0](yc)+P[0][2](yc)+P[1][0](yc)-P[1][2](yc))/2;cz=np.where(c[:,0]<mid,P[0][1](yc),P[1][1](yc))
    keep=(y>1.305)&~((y<1.47)&(c[:,2]<cz+.004-np.clip((y-1.29)/.17,0,1)*.13))
    return keep,S
