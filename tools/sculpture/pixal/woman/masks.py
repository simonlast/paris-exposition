"""masks.py : the figure cut out of each photograph, enlarged crop"""
import torch,numpy as np,cv2
from transformers import SamModel,SamProcessor
torch.set_num_threads(4);n='facebook/sam-vit-large';M=SamModel.from_pretrained(n,local_files_only=True);P=SamProcessor.from_pretrained(n,local_files_only=True)
S={'A45591S':((1688,730,1862,1218),[(1745,770),(1740,850),(1790,860),(1750,960),(1800,960),(1760,1100),(1790,1180),(1820,1150),(1735,1195)],[(1730,1225),(1690,900),(1870,1000),(1700,1150),(1690,770),(1840,800)]),
'A46194S':((1351,844,1440,1112),[(1395,870),(1385,920),(1410,930),(1390,1000),(1420,1000),(1410,1060),(1425,1100),(1400,1100)],[(1390,1116),(1340,960),(1460,1000),(1375,1080),(1360,870)]),
'A46195S':((1338,844,1424,1112),[(1378,870),(1370,920),(1395,930),(1375,1000),(1405,1000),(1395,1060),(1410,1100),(1385,1098)],[(1370,1114),(1325,960),(1445,1000),(1355,1080),(1345,870)]),
'A46336S':((1088,866,1208,1250),[(1140,890),(1125,960),(1160,970),(1130,1060),(1170,1060),(1150,1160),(1180,1230),(1150,1225)],[(1130,1255),(1080,1000),(1225,1000),(1110,1190),(1100,890)])}
o_=[]
for k,(b,on,off) in S.items():
    im=cv2.imread(f'dl/{k}.jpg');m_=60;x0,y0,x1,y1=b[0]-m_,b[1]-m_,b[2]+m_,b[3]+m_;s=1024/(y1-y0);c=cv2.resize(im[y0:y1,x0:x1],None,fx=s,fy=s,interpolation=2);c=cv2.bilateralFilter(c,9,45,7)[...,::-1].copy();T=lambda p:[(p[0]-x0)*s,(p[1]-y0)*s]
    i=P(c,input_boxes=[[T(b[:2])+T(b[2:])]],input_points=[[[T(p) for p in on+off]]],input_labels=[[[1]*len(on)+[0]*len(off)]],return_tensors='pt')
    with torch.no_grad():o=M(**i,multimask_output=True)
    m=P.image_processor.post_process_masks(o.pred_masks,i['original_sizes'],i['reshaped_input_sizes'])[0][0].numpy();sc=o.iou_scores[0,0].numpy();at=lambda q,p:q[min(int(T(p)[1]),q.shape[0]-1),min(int(T(p)[0]),q.shape[1]-1)]
    j=[sum(at(m[t],p) for p in on)-sum(at(m[t],p) for p in off)+sc[t] for t in range(3)];t=int(np.argmax(j));q=m[t].astype('u1');nn,l,st,_=cv2.connectedComponentsWithStats(q);q=(l==1+np.argmax(st[1:,4])).astype('u1');q=cv2.morphologyEx(cv2.morphologyEx(q,cv2.MORPH_CLOSE,np.ones((9,9))),cv2.MORPH_OPEN,np.ones((5,5)))
    cv2.imwrite(f'o/{k}-big.png',q*255);np.save(f'o/{k}-box.npy',[x0,y0,s]);f=np.zeros(im.shape[:2],'u1');f[y0:y1,x0:x1]=(cv2.resize(q*255,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA)>127)*255;cv2.imwrite(f'o/{k}-m.png',f);print(k,np.round(j,2),flush=True)
    d=c[...,::-1].copy();cs,_=cv2.findContours(q,0,1);cv2.drawContours(d,cs,-1,(0,0,255),2);h=d.shape[1]//2;o_.append(d)
cv2.imwrite('/tmp/m.jpg',np.hstack(o_))
