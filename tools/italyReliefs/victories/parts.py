"""Cut the redrawn Victories into wings, gown, limbs, hair, rods, axe and ribbon with SAM (Apache 2.0)."""
import sys,cv2,numpy as np,torch
from transformers import SamModel,SamProcessor
n=sys.argv[1];name='facebook/sam-vit-large';im=cv2.imread(n+'.png');S=SamModel.from_pretrained(name,use_safetensors=True).eval();Pz=SamProcessor.from_pretrained(name)
T={'vL':dict(w1=[(560,260),(330,330),(640,130)],w2=[(330,480),(130,450)],b=[(730,400),(600,560),(480,620)],l=[(250,700),(80,830)],h=[(890,190),(820,170)],a1=[(780,310),(930,370)],a2=[(930,290)],x=[(1150,270)],f=[(1055,520),(1060,400),(1055,740)],f2=[(1055,190)],r1=[(930,500),(800,560),(900,660),(740,700),(880,750)]),
'vR':dict(w1=[(850,280),(1050,340),(600,220)],w2=[(950,480),(1150,480)],b=[(500,420),(700,600),(900,680)],l=[(1100,740),(1180,820)],h=[(410,210),(470,160)],a1=[(330,320),(230,260)],a2=[(320,500),(470,370)],x=[(100,270)],f=[(195,500),(195,420),(195,740)],f2=[(195,200)],r1=[(340,585)],r2=[(400,630),(490,710)],r3=[(295,710),(285,775)])}[n[:2]]
i=Pz(im[...,::-1].copy(),input_points=[[[0,0]]],return_tensors='pt')
with torch.no_grad():
    e=S.get_image_embeddings(i['pixel_values']);out={}
    for k,p in T.items():
        off=[q for j,v in T.items() if j!=k for q in v[:1]] if k in('x','r1','r2','r3') else []
        q=Pz(im[...,::-1].copy(),input_points=[[*map(list,p+off)]],input_labels=[[1]*len(p)+[0]*len(off)],return_tensors='pt')
        o=S(image_embeddings=e,input_points=q['input_points'],input_labels=q['input_labels'],multimask_output=True)
        m=Pz.image_processor.post_process_masks(o.pred_masks,q['original_sizes'],q['reshaped_input_sizes'])[0][0].numpy();s=o.iou_scores[0,0].numpy();j=s.argmax();out[k]=m[j];print(k,s.round(2),m.reshape(3,-1).mean(1).round(3))
np.savez(n+'-parts.npz',**out);u=np.zeros(im.shape[:2]);v=im.copy()
C=np.random.default_rng(1).integers(40,255,(20,3))
for c,m in zip(C,out.values()):v[m]=v[m]*.5+c*.5
cv2.imwrite(n+'-p.jpg',v)
