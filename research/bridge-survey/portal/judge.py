"""Frozen native 751 corner and intrados checks. python judge.py candidate.jpg"""
import argparse
from collections import defaultdict
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.signal import find_peaks

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / 'public/photos/full/751.jpg'
SIZE = (975, 1020)
# Each row gives the scan axis, fixed coordinate, approximate event(s).
# Valley = seam centre. Plus/minus = signed intensity edge.
PROBES = {
    "courses": [('y', x, rows, 'valley') for x, rows in [
        (145, [175,232,288,345,402,457,512,569,624,679,735]),
        (184, [176,233,292,349,406,462,518,575,632,686,743]),
        (242, [177,237,297,354,412,470,527,584,642,698,755]),
        (268, [179,238,299,356,414,473,531,589,646,703,761]),
        (351, [180,240,302,359,418,475,536,595,654,710,768])]],
    "fan grooves": [('x', y, cols, 'valley') for y, cols in [
        (178,[462,512,564,612,657,729,784,841]),
        (225,[476,523,575,621,660,728,784,832]),
        (270,[440,490,541,587,628,666,727,776,824]),
        (304,[460,508,551,587,634,670,726,773,817])]],
    "intrados": [('y', x, [y], 'minus') for x, y in [
        (468,454),(489,425),(515,403),(546,382),(575,366),
        (608,350),(643,341),(676,339),(718,345),(737,344),
        (772,354),(811,367),(852,391),(886,408)]] +
        [('x', y, [x], 'minus') for x,y in [(421,526),(443,487),(405,565)]],
    "arris": [('x', y, [x], 'minus') for x,y in [
        (294,200),(301,366),(305,483),(305,560),(308,619),(310,671),
        (310,707),(313,738),(314,792),(316,841),(319,889)]],
    "boundaries": [('x', y, [x], 'plus') for x,y in [
        (87,200),(88,255),(93,366),(96,483)]] +
        [('x', y, [x], 'minus') for x,y in [
        (548,619),(547,671),(544,707),(545,738),(554,792),(560,841),(558,889)]] +
        [('y', x, [y], 'plus') for x,y in [
        (143,133),(237,134),(364,137),(469,141),(521,141),(687,146)]],
    "base": [('y', x, [v], 'valley') for x,v in [
        (145,919),(184,925),(242,937),(268,943),
        (421,917),(441,909),(476,891),(515,869),
        (421,770),(476,759),(515,751)]] +
        [('x',y,[x],'minus') for x,y in [(395,792),(395,841),(397,889)]],
}
# Max RMS in crop pixels, for grades 4 through 1. Missing features cost
# the search radius each, in addition to an independent coverage floor.
LIMITS = {
    'courses': (2, 5, 10, 17),
    'fan grooves': (2, 5, 9, 13),
    'intrados': (3, 7, 14, 25),
    'arris': (3, 6, 12, 20),
    'boundaries': (3, 7, 14, 23),
    'base': (4, 8, 15, 22),
}


def read(path):
    im = Image.open(path).convert('RGB')
    if im.size == (8470,6167):
        im = im.crop((6520,2960,8470,5000))
    if im.size == (1950,2040):
        im = im.resize(SIZE,Image.Resampling.LANCZOS)
    if im.size != SIZE:
        raise ValueError(f'Expected {SIZE}, a 1950 by 2040 crop or full scan, got {im.size}')
    return gaussian_filter(np.asarray(im.convert('L'),float),1.25)


def line(im, axis, fixed):
    img = im if axis == 'y' else im.T
    return img[:,fixed-3:fixed+4].mean(1)


def features(signal, kind, distance):
    if kind == 'valley':
        ids, props = find_peaks(-signal, prominence=5, distance=distance, wlen=39)
        return ids,props['prominences']
    g = np.gradient(signal) * (1 if kind=='plus' else -1)
    ids,_ = find_peaks(g, height=1.3, distance=distance)
    return ids,g[ids]


def grade(err, limits, coverage=1):
    for level,limit,floor in zip([4,3,2,1],limits,[.95,.85,.65,.35]):
        if coverage>=floor and err<=limit:
            return level
    return 0


def measure(ref,im):
    scores = {}
    camera=defaultdict(list)
    for name,rows in PROBES.items():
        limit = LIMITS[name]
        radius = limit[-1] + 4
        delta, misses, strength = [],0,[]
        selected=[]
        for axis,fixed,expected,kind in rows:
            gap = 27 if name=='courses' else 9
            s,a = features(line(ref,axis,fixed),kind,gap)
            t,b = features(line(im,axis,fixed),kind,gap)
            for mark in expected:
                ok = np.where(abs(s-mark)<=9)[0]
                if len(ok)==0:
                    raise ValueError(f'Bad source probe {name} {fixed} {mark}')
                j = ok[a[ok].argmax()]
                valid = np.where((abs(t-s[j])<=radius)&(b>=.21*a[j]))[0]
                if not len(valid):
                    misses +=1
                    strength.append(0.)
                    selected.append(None)
                    continue
                # Prefer a prominent, close edge of comparable strength.
                quality = np.minimum(1,b[valid]/a[j]) - .6 * abs(t[valid]-s[j])/radius
                k = valid[quality.argmax()]
                selected.append(int(t[k]))
                delta.append(float(t[k]-s[j]))
                strength.append(b[k]/a[j])
                if name in ['boundaries','intrados','arris','courses']:
                    camera[axis].append(delta[-1])
        n=len(delta)+misses
        rms = np.sqrt((np.sum(np.square(delta))+misses*radius**2)/n)
        scores[name]=grade(rms,limit,len(delta)/n)
        if name == 'courses':
            # Count strong valleys independently of correspondence, so an
            # extra course cannot be hidden by matching the nearest eleven.
            counts=[]
            for axis,fixed,marks,_ in rows:
                profile=line(im,axis,fixed)
                ids,prom=features(profile,'valley',18)
                threshold=.21 * np.percentile(profile[150:780],85)
                counts.append(int(sum((ids>marks[0]-17)&(ids<marks[-1]+17)&(prom>threshold))))
            print('  course valleys by column',counts,'target 11 each')
            print('  x=184 probe positions',selected[11:22])
        med = np.median(delta) if delta else np.nan
        print(f'{name:13} {scores[name]}/4 found {len(delta):2}/{n}  RMS {rms:5.1f} px  signed median {med:+5.1f}  contrast ratio {np.median(strength):4.2f}')
    bias = [np.median(camera[k]) if camera[k] else np.inf for k in 'xy']
    scores['camera']=grade(np.linalg.norm(bias),(2,5,10,18),
                          min(len(camera['x'])/25,len(camera['y'])/75))
    print('camera proxy ',str(scores['camera'])+'/4  median image offsets',np.round(bias,1))
    return scores


PATCHES = {
    'lit face': (160,200,270,565), 'lamp ledge shadow': (340,114,445,133),
    'reveal top': (475,482,523,511), 'reveal transition': (451,571,521,601),
    'reveal sun': (451,608,526,744), 'vault interior': (603,430,695,721),
    'interior right': (819,490,876,766), 'foot': (426,793,505,851),
}


def tones(im):
    return np.array([np.median(im[y:v,x:u]) for x,y,u,v in PATCHES.values()])


def light(ref,im):
    a,b=tones(ref),tones(im)
    x,y=a/max(a[0],1),b/max(b[0],1)
    for name,actual,trial,expected,got in zip(PATCHES,a,b,x,y):
        print(f'  {name:19} {actual:5.1f} {trial:5.1f}  rel {expected:.2f} {got:.2f}')
    error=np.sqrt(np.mean(np.square(x[1:]-y[1:])))
    score=grade(error,(.04,.09,.17,.28))
    ratio = b[0]/max(a[0],1)
    print(f'light falloff {score}/4  relative RMS {error:.3f}, face exposure ratio {ratio:.2f}')
    return score


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('image',type=Path)
    parser.add_argument('--source',type=Path,default=SOURCE)
    args=parser.parse_args()
    ref,im=read(args.source),read(args.image)
    scores=measure(ref,im)
    scores['light']=light(ref,im)
    print('Lowest category',min(scores.values()),'of 4. Report categories separately.')


if __name__=='__main__':
    main()
