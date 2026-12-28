import torch,numpy as np,cv2
from transformers import SamModel,SamProcessor
torch.set_num_threads(4);n='facebook/sam-vit-large';M=SamModel.from_pretrained(n,local_files_only=True);P=SamProcessor.from_pretrained(n,local_files_only=True)
# box, on, off
S={'s03':((120,105,550,640),[(270,180),(180,430),(400,390),(420,590),(250,560)],[(560,630),(330,660),(445,545),(560,300)]),
's04':((535,105,940,625),[(780,180),(870,430),(700,430),(620,570),(840,570)],[(700,625),(650,528),(560,300),(545,600)]),
's05':((570,120,850,560),[(690,190),(790,430),(690,420),(640,530),(800,500)],[(760,560),(600,590),(655,440)]),
's00':((280,110,600,595),[(370,190),(310,440),(420,440),(500,560),(340,540)],[(330,580),(560,590),(462,370)]),
's06':((145,230,430,765),[(240,320),(170,540),(260,560),(340,720),(200,660)],[(200,720),(420,760),(316,505)]),
'ag':((95,45,335,575),[(210,110),(200,260),(130,300),(300,300),(215,420),(215,545),(230,520)],[(100,520),(330,520),(40,300)]),
'a0073':((410,105,580,455),[(490,160),(490,270),(425,300),(560,300),(490,420)],[(400,440),(600,440),(490,480),(300,300)]),
'a1':((385,125,580,400),[(470,170),(420,300),(500,300),(550,380),(440,370)],[(450,420),(560,420),(600,300)]),
'a2':((415,120,640,400),[(510,170),(450,300),(550,310),(620,380),(480,370)],[(500,415),(640,415),(650,250)]),
'a0080':((385,150,590,410),[(500,190),(560,330),(480,330),(410,390),(550,390)],[(480,430),(380,430),(400,250)])}
for k,(b,on,off) in S.items():
    im=cv2.imread(f'dl/{k}.jpg')[...,::-1].copy();h,w=im.shape[:2]
    i=P(im,input_boxes=[[list(map(float,b))]],input_points=[[[list(map(float,p)) for p in on+off]]],input_labels=[[[1]*len(on)+[0]*len(off)]],return_tensors='pt')
    with torch.no_grad():o=M(**i,multimask_output=True)
    m=P.image_processor.post_process_masks(o.pred_masks,i['original_sizes'],i['reshaped_input_sizes'])[0][0].numpy();s=o.iou_scores[0,0].numpy();j=[sum(m[t][y,x] for x,y in on)-sum(m[t][y,x] for x,y in off)+s[t] for t in range(3)];t=int(np.argmax(j));cv2.imwrite(f'o/{k}-m.png',m[t].astype('u1')*255);print(k,(h,w),s.round(2),np.round(j,2),flush=True)
