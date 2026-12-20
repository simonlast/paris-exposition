from pathlib import Path
import numpy as np,json
from PIL import Image
d=Path(__file__).parent
im=np.asarray(Image.open('public/photos/full/751.jpg').crop((5300,4500,7000,5060)).convert('L'),float)
import subprocess
lines=np.array(json.loads(subprocess.check_output(["node", d/"lip.mjs"])))
xs=[5660,5740,5830,6070,6120,6180,6240,6340,6400,6510,6560]
rows=[]
for x in xs:
 u=x-5300
 p=np.median(im[:,u-6:u+7],axis=1)
 q=[]
 for trace in lines:
  q.append(np.interp(x,trace[:,0],trace[:,1]))
 i=round(q[0])-4500
 def edge(level):
  return np.interp(level,np.maximum.accumulate(p[i-13:i+22]),np.arange(i-13,i+22))+4500
 y=edge(120)
 rows.append([x,y,q[0],min(q[0],q[1]),min(q[0],q[2])])
print('native x, observed y, coping, stock, B3')
print(np.round(rows,1))
a=np.array(rows)
print('signed centroid, RMS and median abs errors',np.round(np.stack([fn(a[:,2:]-a[:,1:2],axis=0) for fn in (np.mean,lambda a,axis:np.sqrt(np.mean(a*a,axis)),lambda a,axis:np.median(abs(a),axis=axis))]),2))
