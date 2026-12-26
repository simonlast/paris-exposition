"""Pixal3D on a CPU: photographs with their cameras in, one closed shape out.
  pixal.py views.npz out.npz [--mv] [--seed 1] [--stage ss|512|1024]
views.npz: im (V,N,N,3 uint8, black outside the figure), ok (V,N,N bool, 0 where something hides the figure), P (V,3,4 world to pixel), centre, side, w (V, trust).
World axes as in cam.py: x right, y up, z towards the 1937 camera."""
import sys,argparse,os;sys.path[:0]=['/home/user/w/new/pixal','/home/user/paris-exposition/tools/sculpture']
import numpy as np,torch,torch.nn.functional as F
import trellis as T,feat
torch.set_grad_enabled(False)
class Flow(T.Flow):
    def __init__(s,n,proj):
        s.w=T.load('pixal/'+n);s.f={k:v.float() for k,v in s.w.items() if v.ndim<2 or 'gamma' in k or not k.startswith('blocks')};s.context={};s.proj=proj
        s.w={k.replace('cross_attn.cross_attn_block','cross_attn'):v for k,v in s.w.items()};s.f={k.replace('cross_attn.cross_attn_block','cross_attn'):v for k,v in s.f.items()}
        s.w={k:(v if v.dtype==T.BF else v.to(T.BF)) for k,v in s.w.items()}
    def __call__(s,x,t,cond,phase,key):
        f,H=s.f,s.heads;half=torch.exp(-np.log(10000)*torch.arange(128).float()/128)*t*1000
        e=s.full(torch.cat([half.cos(),half.sin()])[None],'t_embedder.mlp.0');e=s.full(F.silu(s.full(F.silu(e),'t_embedder.mlp.2')),'adaLN_modulation.1')[0]
        x=s.full(x,'input_layer');cond=cond.to(T.BF);none=key=='none'
        for i in range(30):
            b=f'blocks.{i}.';s1,c1,g1,s2,c2,g2=(f[b+'modulation']+e).chunk(6)
            h=F.layer_norm(x,x.shape[-1:],eps=1e-6)*(1+c1)+s1;q,k,v=s.lin(h.to(T.BF),b+'self_attn.to_qkv').reshape(len(x),3,H,-1).unbind(1)
            q=s.rotate(s.rms(q,f[b+'self_attn.q_rms_norm.gamma']),phase);k=s.rotate(s.rms(k,f[b+'self_attn.k_rms_norm.gamma']),phase)
            x=x+s.attend(q,k,v,b+'self_attn.to_out').float()*g1
            h=F.layer_norm(x,x.shape[-1:],f[b+'norm2.weight'],f[b+'norm2.bias'],1e-6);q=s.lin(h.to(T.BF),b+'cross_attn.to_q').reshape(len(x),H,-1)
            if (key,i) not in s.context:
                k,v=s.lin(cond,b+'cross_attn.to_kv').reshape(len(cond),2,H,-1).unbind(1);s.context[key,i]=s.rms(k,f[b+'cross_attn.k_rms_norm.gamma']).to(T.BF),v
            k,v=s.context[key,i];q=s.rms(q,f[b+'cross_attn.q_rms_norm.gamma']);x=x+s.attend(q,k,v,b+'cross_attn.to_out').float()
            x=x+(f[b+'cross_attn.proj_linear.bias'] if none else s.lin(s.proj,b+'cross_attn.proj_linear').float())
            h=F.layer_norm(x,x.shape[-1:],eps=1e-6)*(1+c2)+s2
            h=torch.cat([s.lin(F.gelu(s.lin(p.to(T.BF),b+'mlp.mlp.0'),approximate='tanh'),b+'mlp.mlp.2').float() for p in h.split(8192)]);x=x+h*g2
        return s.full(F.layer_norm(x,x.shape[-1:]),'out_layer')
class Views:
    def __init__(s,path):
        z=np.load(path);s.im,s.P,s.c,s.L=z['im'],torch.tensor(z['P']).float(),torch.tensor(z['centre']).float(),float(z['side']);s.ok=torch.tensor(z['ok']).float();s.guess=0;s.w=torch.tensor(z['w']).float();s.A=torch.tensor(z['A']).float();s.net=feat.dino();s.memo={}
    def maps(s,size,up):
        if (size,up) in s.memo: return s.memo[size,up]
        out=[]
        for a in s.im:
            t=F.interpolate(torch.tensor(a).float().permute(2,0,1)[None]/255,size=(size,size),mode='bicubic',antialias=True,align_corners=False).clamp(0,1)[0]
            g,l=feat.feats(s.net,t);out.append((g,l,(F.interpolate(l[None],size=512,mode='bilinear')[0] if os.environ.get('HR')=='bil' else feat.naf(t,l,512,**{**feat.BEST,**eval(os.environ.get('NAF','{}'))})) if up else None));T.log('features',size,up)
        s.memo={(size,up):out};return out
    def cond(s,coords,R,size,up):
        """coords N,3 in 0..R-1"""
        p=(coords.float()/(R-1)-.5)@s.A*s.L+s.c;N=s.im.shape[1];tot=0;W=0
        for i,(g,l,h) in enumerate(s.maps(size,up)):
            q=p@s.P[i,:,:3].T+s.P[i,:,3];uv=q[:,:2]/q[:,2:];n=(uv/N*size+.5)/size*2-1
            smp=lambda m:F.grid_sample(m[None].float(),n[None,:,None],mode='bilinear',align_corners=False,padding_mode='border')[0,:,:,0].T
            y=smp(l)
            if up: y=torch.cat([y,smp(h)],1)
            w=s.w[i]*smp(s.ok[i][None]).clamp(max(.02,s.guess if size==512 and not up else 0),1) if len(s.im)>1 else torch.ones(len(p),1);tot=tot+y*w;W=W+w
        return (tot/W).to(T.BF),sum(g*w for (g,_,_),w in zip(s.maps(size,up),s.w))/s.w.sum()
def go(a):
    V=Views(a.views);V.guess=a.guess;mv='_mv' if a.mv else '';out=a.out[:-4];mean,std=torch.tensor(T.MEAN),torch.tensor(T.STD)
    if a.lr:
        q=np.load(a.lr);return fine(a,V,mv,mean,std,out,torch.tensor(q['x']),torch.tensor(q['coords']),T.Decoder())
    if a.ss: coords=torch.tensor(np.load(a.ss)['coords'])
    else:
        box=torch.cartesian_prod(*[torch.arange(16)]*3);pr,gl=V.cond(box,16,512,False);z=T.sample(Flow('ss_flow_img_dit_1_3B_64_bf16'+mv,pr),box,8,[gl],5,.7,seed=a.seed)
        full=T.occupancy(z)>0;coords=torch.argwhere(F.max_pool3d(full[None].float(),2)[0]>.5);np.savez(out+'-ss.npz',coords=coords.numpy(),full=full.numpy(),centre=V.c,side=V.L);T.log('occupied',len(coords))
    if a.stage=='ss':return
    def save(n,v,f): np.savez(n,v=(v@V.A.numpy()*V.L+V.c.numpy()).astype('f4'),f=f);T.log(n,len(v),len(f))
    pr,gl=V.cond(coords,32,512,True);x=T.sample(Flow('slat_flow_img2shape_dit_1_3B_512_bf16'+mv,pr),coords,32,[gl],3,.5,seed=a.seed,strength=a.cfg)*std+mean
    np.savez(out+'-lr.npz',x=x.numpy(),coords=coords.numpy());D=T.Decoder();save(out+'-512.npz',*T.mesh(*D(x,coords),512))
    if a.stage=='512':return
    fine(a,V,mv,mean,std,out,x,coords,D)
def fine(a,V,mv,mean,std,out,x,coords,D):
    def save(n,v,f): np.savez(n,v=(v@V.A.numpy()*V.L+V.c.numpy()).astype('f4'),f=f);T.log(n,len(v),len(f))
    c=D(x,coords,4);R=a.res//16;c=((c+.5)/512*(R-1)).round().long().unique(dim=0);T.log('tokens',len(c));del D
    pr,gl=V.cond(c,R,1024,True);x=T.sample(Flow('slat_flow_img2shape_dit_1_3B_1024_bf16'+mv,pr),c,32,[gl],3,.5,seed=a.seed,strength=a.cfg)*std+mean
    np.savez(out+'-hr.npz',x=x.numpy(),coords=c.numpy());save(a.out,*T.mesh(*T.Decoder()(x,c),a.res))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('views');p.add_argument('out');p.add_argument('--mv',action='store_true');p.add_argument('--seed',type=int,default=1);p.add_argument('--stage',default='1024');p.add_argument('--res',type=int,default=1024);p.add_argument('--ss');p.add_argument('--lr');p.add_argument('--cfg',type=float,default=7.5);p.add_argument('--guess',type=float,default=0);go(p.parse_args())
