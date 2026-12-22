"""norm.py out.npy in.png [out2 in2 ...]: camera normals (x right, y up, z to camera)"""

import sys, time, numpy as np, torch, cv2
from diffusers import MarigoldNormalsPipeline
from PIL import Image

p = MarigoldNormalsPipeline.from_pretrained(
    'prs-eth/marigold-normals-v1-1', variant='fp16', torch_dtype=torch.float32, use_safetensors=True
)
p.set_progress_bar_config(disable=True)
a = sys.argv[1:]
for o, i in zip(a[::2], a[1::2]):
    t = time.time()
    im = Image.open(i).convert('RGB')
    with torch.no_grad(), torch.autocast('cpu', torch.bfloat16):
        n = p(
            im,
            num_inference_steps=int(__import__('os').environ.get('ST', '4')),
            processing_resolution=0 if max(im.size) <= 1024 else 1024,
            generator=torch.Generator().manual_seed(0),
        ).prediction[0]
    np.save(o, n.astype('f2'))
    cv2.imwrite(o[:-4] + '.jpg', ((n[..., ::-1] * 0.5 + 0.5) * 255).astype('u1'))
    print(o, n.shape, round(time.time() - t), flush=True)
