"""paint.py out.png "prompt" start.png [--mask mask.png] [--size W,H] [--seed n] -- FLUX.2-klein-4B on the CPU, about 3 minutes at 768.

KLEIN is the folder of its weights. STR sets how far it may leave the picture (0.55 changes nothing, 0.75 relights, 0.8 reshapes)."""
import argparse,torch,time,gc
from PIL import Image
from diffusers import Flux2KleinPipeline,Flux2KleinInpaintPipeline
p=argparse.ArgumentParser();p.add_argument('out');p.add_argument('prompt');p.add_argument('refs',nargs='*');p.add_argument('--size',default='768,1024');p.add_argument('--seed',type=int,default=0);p.add_argument('--mask');p.add_argument('--steps',type=int,default=4)
a=p.parse_args();t=time.time();D=__import__('os').environ['KLEIN'];B=torch.bfloat16
with torch.no_grad():
    q=Flux2KleinPipeline.from_pretrained(D,transformer=None,vae=None,torch_dtype=B)
    e=q.encode_prompt(prompt=a.prompt)[0];print('text',e.shape,round(time.time()-t),flush=True)
    del q;gc.collect()
    q=Flux2KleinPipeline.from_pretrained(D,text_encoder=None,tokenizer=None,torch_dtype=B);q.vae.to(torch.float32) if False else None
    w,h=map(int,a.size.split(','))
    r=[Image.open(f).convert('RGB') for f in a.refs]
    x=dict(image=r or None)
    if a.mask:
        q=Flux2KleinInpaintPipeline(**q.components);x=dict(guidance_scale=1.0,image=r[0],mask_image=Image.open(a.mask).convert('L'),strength=float(__import__('os').environ.get('STR','1')))
    im=q(prompt_embeds=e,**x,width=w,height=h,num_inference_steps=a.steps,generator=torch.Generator().manual_seed(a.seed)).images[0]
im.save(a.out);print('done',round(time.time()-t))
