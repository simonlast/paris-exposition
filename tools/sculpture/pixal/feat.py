"""DINOv3 ViT-L/16 features plus the NAF upsampler, both from one safetensors file."""
import torch,torch.nn.functional as F,math
from safetensors.torch import load_file
from transformers import DINOv3ViTConfig,DINOv3ViTModel
W=load_file('/home/user/ckpt/dinonaf.safetensors')
def dino():
    c=DINOv3ViTConfig(patch_size=16,hidden_size=1024,intermediate_size=4096,num_hidden_layers=24,num_attention_heads=16,num_register_tokens=4,key_bias=False,query_bias=True,value_bias=True,proj_bias=True,mlp_bias=True,layerscale_value=1.0,use_gated_mlp=False,rope_theta=100.0,image_size=224,hidden_act='gelu')
    m=DINOv3ViTModel(c);sd=m.state_dict();w={k:v for k,v in W.items() if not k.startswith('naf')}
    if not any(k in sd for k in w): print(list(sd)[:12])
    pre='model.' if any(k.startswith('model.layer.') for k in sd) else ''
    w={(pre+k if pre and k.startswith('layer.') else k):v for k,v in w.items()}
    r=m.load_state_dict(w,strict=False);print('dino',r.missing_keys[:6],r.unexpected_keys[:6],flush=True);return m.eval()
def feats(m,im):
    """im 3,H,W in 0..1 -> global tokens, patch map C,h,w"""
    x=(im-torch.tensor([.485,.456,.406])[:,None,None])/torch.tensor([.229,.224,.225])[:,None,None]
    keep={};h=m.norm.register_forward_pre_hook(lambda _,a:keep.update(z=a[0]));m(x[None]);h.remove()
    z=F.layer_norm(keep['z'],(1024,))[0];n=im.shape[-1]//16
    return z[:5],z[5:].T.reshape(1024,n,n)
ACT=F.silu;PAD='reflect';PAIR='half'
def encoder(x,groups,order,pre):
    out=[]
    for b,p in (('encoder',0),('sem_encoder',1)):
        k=f'naf.image_encoder.{b}.';cv=lambda t,q:F.conv2d(F.pad(t,(p,)*4,**({} if PAD=='zeros' else dict(mode=PAD))) if p else t,W[q+'.weight'],W[q+'.bias']);gn=lambda t,q:F.group_norm(t,groups,W[q+'.weight'],W[q+'.bias'])
        h=cv(x,k+'0')
        for i in (1,2):
            r=h
            for j in (1,2):
                if order=='nac': r=cv(ACT(gn(r,f'{k}{i}.norm{j}')),f'{k}{i}.conv{j}')
                else: r=ACT(gn(cv(r,f'{k}{i}.conv{j}'),f'{k}{i}.norm{j}'))
            h=h+r if pre else r
        out.append(h)
    return torch.cat(out,1)
def rope(h,heads=4):
    P=W['naf.image_encoder.rope.periods'];B,C,H,Wd=h.shape;y=(torch.arange(H)+.5)/H*2-1;x=(torch.arange(Wd)+.5)/Wd*2-1
    c=torch.stack(torch.meshgrid(y,x,indexing='ij'),-1).reshape(-1,2);a=(2*math.pi*c[:,:,None]/P).flatten(1);t=h.reshape(heads,C//heads,-1).transpose(1,2)
    if PAIR=='half': a=torch.cat([a,a],-1);u,v=t.chunk(2,-1);w=torch.cat([-v,u],-1)
    else: a=a.repeat_interleave(2,-1);w=torch.stack([-t[...,1::2],t[...,::2]],-1).flatten(-2)
    return (t*a.cos()+w*a.sin()).transpose(1,2).reshape(B,C,H,Wd)
def naf(im,lr,size,groups=8,order='nac',pre=True,heads=4,win=9,norm=True,scale=None,split=True):
    """im 3,H,W 0..1, lr C,h,w -> C,size,size"""
    x=im[None];
    if norm: x=(x-torch.tensor([.485,.456,.406])[None,:,None,None])/torch.tensor([.229,.224,.225])[None,:,None,None]
    g=rope(F.adaptive_avg_pool2d(encoder(x,groups,order,pre),size),heads)[0];n=lr.shape[-1];s=size//n
    k=F.adaptive_avg_pool2d(g[None],n)[0];D=g.shape[0]//heads;r=win//2
    # window indices, clipped by masking
    out=torch.zeros(lr.shape[0],size,size);iy=torch.arange(-r,r+1)
    K=F.unfold(F.pad(k[None],(r,)*4),win).reshape(heads,D,win*win,n,n);M=F.unfold(F.pad(torch.ones(1,1,n,n),(r,)*4),win).reshape(win*win,n,n)>0;V=F.unfold(F.pad(lr[None],(r,)*4),win).reshape(lr.shape[0],win*win,n,n)
    G=g.reshape(heads,D,n,s,n,s)
    for a in range(n):
        q=G[:,:,a].permute(0,3,2,4,1).reshape(heads,n,s*s,D);kk=K[:,:,:,a].permute(0,3,2,1);A=(q@kk.transpose(-1,-2))/(scale or D**.5)
        A=A.masked_fill(~M[:,a].T[None,:,None],-1e9).softmax(-1)
        # heads split the values too
        if not split: A=A.mean(0,keepdim=True).expand(heads,-1,-1,-1)
        v=V[:,:,a].reshape(heads,-1,win*win,n).permute(0,3,2,1);o=(A@v).permute(0,3,1,2).reshape(-1,n,s,s)
        out[:,a*s:(a+1)*s]=o.permute(0,2,1,3).reshape(-1,s,n*s)
    return out
BEST=dict(groups=8,order='nac',pre=False,heads=4,win=9,norm=False)
