"""Trace the four visible pale bands down the inner wall and test model depth."""
from pathlib import Path
from read import Image, folder, np, proj, sample
source = Path.cwd() / 'public/photos/full/751.jpg'
box = 7100,3300,7900,4660
crop = np.asarray(Image.open(source).crop(box).convert('L'),float)

def inspect(k, guess):
    # Native scan. Centre at .5 inside each pixel. One interpolated sample per ~0.45px.
    d = guess + np.arange(-80,81) * .002
    bands = []
    for t in np.arange(.2,.801,.04):
        luma = sample(crop,proj(k,t,d) - np.array([7100.5,3300.5])[:,None])
        best = 58 + luma[58:103].argmax()
        # Subtract a sloped local baseline at +/- 45...65mm from the local peak.
        l = np.median(luma[best-32:best-22])
        r = np.median(luma[best+23:best+33])
        contrast = luma - np.interp(np.arange(len(luma)),[best-27.5,best+27.5],[l,r])
        high = contrast[best]
        i=j=best
        while i>0 and contrast[i-1] >= high*.5: i-=1
        while j<len(luma)-1 and contrast[j+1] >= high*.5: j+=1
        width = (j-i+1)*.002
        if high<6 or width>.080 or width<.01 or abs(best-80)>=22: continue
        u,v = proj(k,t,d[best]).ravel()
        bands.append([d[best],width,high,t,u,v])
    return np.array(bands)
if __name__ == '__main__':
    for k,guess in enumerate([.75,.53,.76,.53,.735,.53,.75]):
        x=inspect(k,guess)
        print(k,len(x))
        if len(x)==0: continue
        print('  depth, apparent fwhm, local levels, t, u, v')
        print(np.round(np.percentile(x,[25,50,75],axis=0),3))
        print('  model middle',np.round(proj(k,.5,np.median(x[:,0])).ravel(),1))
