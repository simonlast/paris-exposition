"""Dark points along the bed on the southwest plinth. Run on 751-stone.png."""
from PIL import Image
import numpy as np
import sys

for file in ['public/photos/full/751.jpg', *sys.argv[1:]]:
    im = Image.open(file)
    if im.size == (8470,6167):
        im = im.crop((6520,2960,8470,5000)).resize((975,1020),Image.Resampling.LANCZOS)
    assert im.size == (975,1020)
    gray = np.asarray(im.convert('L'),float)
    x = np.arange(124,298)
    y = np.floor(804.039+(x+.5-122.962)*85.617/351.468).astype(int)
    bed = gray[y+np.arange(-2,3)[:,None],x].min(axis=0)
    drop = .5*(gray[y-6,x]+gray[y+6,x])-bed
    print(file,'median and p95',np.percentile(drop,[50,95]).round(1),
          'mean adjacent change',np.round(np.abs(np.diff(drop)).mean(),2),
          'columns above 15',np.sum(drop>15),'of',len(x))
