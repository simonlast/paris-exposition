"""Relief shared by several photographs, each with its own light."""
import sys,time,pathlib; sys.path[:0]=[str(pathlib.Path(__file__).parent),str(pathlib.Path(__file__).parent.parent/'sculpture')]
import numpy as np, cv2, torch, torch.nn.functional as F
from relief import Light,blur,wide,slopes,prior
from ortho import quad
def solve(photos,weights,normal,mask,steps,smooth,broad,metres,keys=None,flat=None):
    H,W=photos[0].shape
    t=lambda a:torch.tensor(a)[None,None].float()
    I=[t(p) for p in photos];M=t(mask);P=torch.tensor(normal).permute(2,0,1)[None].float()
    gx,gy=-P[:,:1]/P[:,2:].clamp(min=.3),-P[:,1:2]/P[:,2:].clamp(min=.3)
    gx,gy=gx-wide(gx*M,120)/wide(M,120).clamp(min=.05),gy-wide(gy*M,120)/wide(M,120).clamp(min=.05)
    L=[Light() for _ in I];h=None
    if keys:
        for l,k in zip(L,keys): l.key=torch.nn.Parameter(torch.tensor(k),requires_grad=False)
    Z=torch.zeros_like(M) if flat is None else t(flat)
    for level,n in zip((8,4,2,1),steps):
        size=(H//level,W//level);area=lambda q:F.interpolate(q,size=size,mode='area')
        i=[area(x) for x in I];m,px,py,fl=area(M),area(gx),area(gy),area(Z)
        h=torch.zeros(1,1,*size) if h is None else 2*F.interpolate(h.detach(),size=size,mode='bicubic',align_corners=False)
        h.requires_grad_()
        opt=torch.optim.Adam([{'params':[h],'lr':.12 if level>2 else .05},{'params':[p for l in L for p in l.parameters() if p.requires_grad],'lr':.01}])
        base=[(wide(x*m,60/level)/wide(m,60/level).clamp(min=.05)).clamp(min=.004) for x in i]
        for k in range(n):
            for g in opt.param_groups: g['lr']=g['lr'] if k<n*.7 else g['lr']*.985
            data=0;R=[]
            for x,b,l,w in zip(i,base,L,weights):
                r=l(h);tone=(wide(r*m,60/level)/wide(m,60/level).clamp(min=.05)).clamp(min=.02);R.append(r/tone*b)
                data=data+w*((r/tone-x/b).abs()*m).mean()
            sx,sy=slopes(h);s=5/level
            near=((blur(sx,s)-blur(px,s)).abs()+(blur(sy,s)-blur(py,s)).abs()).mean()
            xx=h[...,:,2:]+h[...,:,:-2]-2*h[...,:,1:-1];yy=h[...,2:,:]+h[...,:-2,:]-2*h[...,1:-1,:]
            facet=torch.sqrt(xx**2+1e-4).mean()+torch.sqrt(yy**2+1e-4).mean()
            out=(wide(h,90/level)*level/90).abs().mean()
            loss=data+broad*near+smooth*facet+.05*out+(.6*((h*fl).abs()).sum()*level/(fl.sum()+1)/12)
            opt.zero_grad();loss.backward();opt.step()
        print(level,round(data.item(),4),round(near.item(),3),[F.normalize(l.key,dim=0).detach().numpy().round(2).tolist() for l in L],flush=True)
    return h.detach()[0,0].numpy(),[r.detach()[0,0].numpy() for r in R]
def view(k,box,z,W,H,grain=5):
    im,q=quad(k,*box,z);s=2
    x0,y0=np.maximum(q.min(0)-30,0).astype(int);x1,y1=(q.max(0)+30).astype(int)
    c=cv2.fastNlMeansDenoisingColored(im[y0:y1,x0:x1],None,grain,14,5,15)
    return cv2.warpPerspective(c,cv2.getPerspectiveTransform(np.float32(q-[x0,y0]),np.float32([[0,0],[W,0],[W,H],[0,H]])),(W,H),flags=cv2.INTER_CUBIC)
def job(name,views,W,H,metres,weights,broad=.25,smooth=.16,steps=(200,150,60,30),mask=None,keys=None,flat=None):
    v=[view(*a,W,H) for a in views];cv2.imwrite(name+'-flat.png',np.hstack(v))
    try: n=[np.load(f'{name}-n{i}.npy') for i in range(len(v))]
    except OSError:
        n=[prior(x[...,::-1].copy()) for x in v]
        for i,a in enumerate(n): np.save(f'{name}-n{i}.npy',a)
    w=np.array(weights)/sum(weights);N=sum(a*b for a,b in zip(n,w));N/=np.linalg.norm(N,axis=2,keepdims=True)
    g=[(cv2.cvtColor(x,cv2.COLOR_BGR2GRAY).astype(np.float32)/255)**2.2 for x in v]
    h,r=solve(g,w,N,np.ones((H,W),np.float32) if mask is None else mask,steps,smooth,broad,metres,keys,flat)
    np.savez(name+'.npz',h=h*metres/W,metres=metres)
    gy,gx=np.gradient(h);q=np.dstack([-gx,gy,np.ones_like(h)]);q/=np.linalg.norm(q,axis=2,keepdims=True)
    sh=lambda z:(np.clip(z,0,1)**(1/2.2)*255).astype(np.uint8)
    lights=[(-.6,.5,.62),(.75,.35,.56),(0,.8,.6)]
    top=np.hstack([cv2.cvtColor(x,cv2.COLOR_BGR2GRAY) for x in v]+[sh(N[...,1]*.5+.5)][:max(0,3-len(v))]+[sh(x) for x in r])
    bot=np.hstack([sh(np.clip(q@np.array(l),0,1)*.8) for l in lights]+[np.uint8(np.clip((h-h.min())/(np.ptp(h)),0,1)*255)])
    w0=max(top.shape[1],bot.shape[1]);pad=lambda a:np.pad(a,((0,0),(0,w0-a.shape[1])))
    cv2.imwrite(name+'-check.png',np.vstack([pad(top),pad(bot)]))
