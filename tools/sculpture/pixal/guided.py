"""guided.py views.npz start.npz out-ss.npz t0 [seed] [guess]: the coarse stage, begun from a shape that already stands right (its surface encoded, noised to t0), so nothing can go missing."""
import sys;sys.path[:0]=['/home/user/w/new/pixal','/home/user/paris-exposition/tools/sculpture']
import numpy as np,torch,torch.nn.functional as F,trimesh,trellis as T,pixal as X
torch.set_grad_enabled(False)
def encode(occ):
    w=T.load('ssenc',torch.float32);norm=lambda x,k:F.layer_norm(x.movedim(1,-1),x.shape[1:2],w[k+'.weight'],w[k+'.bias']).movedim(-1,1);conv=lambda x,k:F.conv3d(x,w[k+'.weight'],w[k+'.bias'],padding=1)
    def res(x,k): h=conv(F.silu(norm(x,k+'.norm1')),k+'.conv1');return x+conv(F.silu(norm(h,k+'.norm2')),k+'.conv2')
    down=lambda x,k:F.conv3d(x,w[k+'.conv.weight'],w[k+'.conv.bias'],stride=2)
    x=conv(occ[None,None].float(),'input_layer');x=res(res(x,'blocks.0'),'blocks.1');x=down(x,'blocks.2');x=res(res(x,'blocks.3'),'blocks.4');x=down(x,'blocks.5');x=res(res(x,'blocks.6'),'blocks.7');x=res(res(x,'middle_block.0'),'middle_block.1')
    x=conv(F.silu(norm(x,'out_layer.0')),'out_layer.2')[0];return x[:8].reshape(8,-1).T
def surface(path,V):
    z=np.load(path);m=trimesh.Trimesh(z['v'],z['f'],process=False);p,_=trimesh.sample.sample_surface(m,3000000,seed=1);q=((p-V.c.numpy())@V.A.numpy().T/V.L+.5)*64;o=torch.zeros(64,64,64,dtype=torch.bool);i=torch.tensor(np.floor(q)).long().clamp(0,63);o[i[:,0],i[:,1],i[:,2]]=1;return o
if __name__=='__main__':
    V=X.Views(sys.argv[1]);t0=float(sys.argv[4]);seed=int(sys.argv[5]) if len(sys.argv)>5 else 1;V.guess=float(sys.argv[6]) if len(sys.argv)>6 else .5
    o=surface(sys.argv[2],V);z0=encode(o);b=T.occupancy(z0)>0;print('given',o.sum().item(),'comes back',b.sum().item(),'shared',(b&o).sum().item(),'spread',z0.std().item(),flush=True)
    box=torch.cartesian_prod(*[torch.arange(16)]*3);pr,gl=V.cond(box,16,512,False);M=X.Flow('ss_flow_img_dit_1_3B_64_bf16_mv',pr);ph=M.phases(box);none=torch.zeros_like(gl)
    s=np.linspace(1,0,13);ts=5*s/(1+4*s);ts=np.r_[t0,ts[ts<t0-.01]];x=(1-t0)*z0+t0*torch.randn(z0.shape,generator=torch.Generator().manual_seed(seed))
    for t,u in zip(ts[:-1],ts[1:]):
        v=M(x,t,gl,ph,'image')
        if t>=.6:
            w=7.5*v-6.5*M(x,t,none,ph,'none');a,b=x-t*v,x-t*w;b=.7*b*(a.std()/b.std())+.3*b;v=(x-b)/t
        x=x-(t-u)*v;T.log(f't {t:.3f}')
    full=T.occupancy(x)>0;c=torch.argwhere(F.max_pool3d(full[None].float(),2)[0]>.5);np.savez(sys.argv[3],coords=c.numpy(),full=full.numpy());T.log('occupied',len(c),'of 64:',full.sum().item(),'shared with the start',(full&o).sum().item())
