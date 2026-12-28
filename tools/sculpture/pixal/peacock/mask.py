"""mask.py : peacock, shell basin and rock cut out of A47896S"""
import torch,numpy as np,cv2
from transformers import SamModel,SamProcessor
torch.set_num_threads(2);n='facebook/sam-vit-large';M=SamModel.from_pretrained(n,local_files_only=True);P=SamProcessor.from_pretrained(n,local_files_only=True)
im=cv2.imread('dl/raw.jpg');im=cv2.fastNlMeansDenoisingColored(im[560:1110,60:440],None,4,12,5,15);x0,y0=60,560;s=2;c=cv2.resize(im,None,fx=s,fy=s,interpolation=2)[...,::-1].copy()
# parts: (box, on, off) in pixels of the plate
S={'bird':((160,612,352,902),[(300,680),(250,740),(240,800),(210,860),(255,850),(325,625),(345,650)],[(200,740),(320,800),(230,920),(370,700),(300,790)]),
'post':((278,728,345,905),[(312,760),(312,830),(318,870)],[(340,810),(250,800),(365,760)]),
'bowl':((108,892,340,1035),[(180,910),(240,905),(300,960),(320,920),(230,960),(280,1010)],[(130,960),(120,1040),(360,1000),(200,850)])}
A=0
for k,(b,on,off) in S.items():
    T=lambda p:[(p[0]-x0)*s,(p[1]-y0)*s];i=P(c,input_boxes=[[T(b[:2])+T(b[2:])]],input_points=[[[T(p) for p in on+off]]],input_labels=[[[1]*len(on)+[0]*len(off)]],return_tensors='pt')
    with torch.no_grad():o=M(**i,multimask_output=True)
    m=P.image_processor.post_process_masks(o.pred_masks,i['original_sizes'],i['reshaped_input_sizes'])[0][0].numpy();sc=o.iou_scores[0,0].numpy();j=[sum(m[t][T(p)[1],T(p)[0]] for p in on)-sum(m[t][T(p)[1],T(p)[0]] for p in off)+sc[t] for t in range(3)];t=int(np.argmax(j));q=m[t].astype('u1');np.save(f'o/{k}.npy',q);print(k,np.round(j,2));A=A|(q<<list(S).index(k))
d=c[...,::-1].copy()
for t,col in((0,(0,0,255)),(1,(0,255,0)),(2,(255,120,0))):cs,_=cv2.findContours(((A>>t)&1).astype('u1'),0,1);cv2.drawContours(d,cs,-1,col,1)
cv2.imwrite('/tmp/pm.jpg',cv2.resize(d,None,fx=1.4,fy=1.4))
