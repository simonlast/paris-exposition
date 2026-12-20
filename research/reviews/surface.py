"""Compare local grain at fixed close cameras. Invoke with one or more western capture directories."""
from pathlib import Path
from sys import argv
from PIL import Image
import numpy as np

# Small patches on the same surfaces. Avoid direct boundaries where practical.
views = {
    'turn': [('inside', (32, 324, 265, 571)),('upper', (112, 31, 300, 112))],
    'pier': [('face', (651,483,735,530)),('lower', (704,658,806,706)),('base',(586,829,829,885))],
    'mouth':[('faces',(221,293,407,632)),('cheek',(443,381,618,512))],
}
print('view patch  mean   hRMS  hP95  hP99   |delta mean|   delta p95   delta max')
for key, patches in views.items():
    for patch,box in patches:
        base=None
        for d in map(Path,argv[1:]):
            with Image.open(d/f'{key}.jpg') as im:
                assert im.size==(1440,900)
                a=np.array(im.crop(box).convert('L'),float)
            if base is None: base=a
            # Horizontal first difference of the pixel intensities.
            h=np.abs(np.diff(a,axis=1))
            delta=np.abs(a-base)
            print(d.name,key,patch,*[round(float(x),2) for x in
                [a.mean(),np.mean(h**2)**.5,*np.percentile(h,[95,99]),delta.mean(),np.percentile(delta,95),delta.max()]])
