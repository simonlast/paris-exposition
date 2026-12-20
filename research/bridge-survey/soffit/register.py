"""From the repo root run python3 research/bridge-survey/soffit/register.py DIR
DIR contains the two untouched painted-ceiling pairs made by npm run compare -- --details.
Uses the current street. No camera or post-registration fit.
"""
from pathlib import Path
import argparse, json, subprocess
import numpy as np
from PIL import Image
from check import corners, corr, warp

# Same visible bead centres as in tests/galleryRoof.mjs. Each list starts
# beside its aperture. The upper left Lina board has no legible upper right bead.
panels = [
    ('right', 1, -1, [(998,355),(1237,317),(1101,640),(1325,613)]),
    ('left', 1, 1, [(572,417),(778,383),(699,679),(892,660)]),
    ('foot', 6/7, 1, [(892,660),(1101,640),(973,852),(1173,837)]),
    ('upper', 1, 0, [(2296,212),(2145,469),(2311,500)]),
    ('foot', 13/14, -1, [(2311,500),(2473,526),(2197,679),(2371,706)]),
]
crop = {'A45530':(272,95,1300,1007),'A47154':(1810,50,725,856)}

def image(folder, code):
    x,y,w,h = crop[code]
    pair = Image.open(folder/(code+'-painted-ceiling.jpg'))
    height = round(h*900/w)
    assert pair.size == (1844, height+62), (code, pair.size)
    right = pair.crop((928,46,1828,46+height))
    return right, lambda q: (q-[x,y])*[900/w,height/h]

def samples(frame, plane, span, side):
    # Coordinates on visible face. Y in whole artwork fractions. Extend
    # the same projectivity sideways onto the rail and the plain red field.
    a,b=[],[]
    for (x,y),(u,v) in zip([(0,0),(1,0),(1,span),(0,span)],plane):
        a.extend([[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]])
        b.extend([u,v])
    H=np.append(np.linalg.solve(a,b),1).reshape(3,3)
    im=np.asarray(frame.convert('RGB'))
    def window(x,y,half,depth):
        X,Y=np.meshgrid(np.linspace(x-half,x+half,24), np.linspace(y-depth,y+depth,36))
        u,v,w=H@np.array([X.ravel(),Y.ravel(),np.ones(X.size)])
        i,j=np.floor(u/w).astype(int),np.floor(v/w).astype(int)
        ok=(i>=0)&(i<im.shape[1])&(j>=0)&(j<im.shape[0])
        if ok.mean()<.88: raise ValueError('patch falls outside the crop')
        c=im[j[ok],i[ok]].astype(float)
        return np.median(c @ [.299,.587,.114])
    rail=np.mean([window(x,.44,.026,.25) for x in [-.095,1.095]])
    # The plain panel to the right of the upper Lina panel is off frame.
    # Sample the solid panel immediately below in that instance only.
    red=window(.5+side*1.31/.9,.44,.15,.22) if side else window(.5,1.62,.15,.115)
    return np.array([rail,red, window(.5,.43,.45,.38), window(.15,.16,.113,.118),
                     window(.262,.64,.033,.082), window(.67,.618,.16,.135)])

def rms(delta):
    return np.mean(np.sum(delta**2,axis=-1))**.5

def bulb_check(img,uv):
    # Stale-render guard. Compare the projected centre to its own surround
    # in displayed pixels. Do not snap the projection to a local maximum.
    grey=np.asarray(img.convert('L'))
    shifts=[]
    for u,v in uv:
        if not (10<u<img.width-10 and 10<v<img.height-10): continue
        y,x=np.mgrid[int(v)-9:int(v)+10,int(u)-9:int(u)+10]
        d=np.hypot(x+.5-u,y+.5-v)
        a=grey[y,x]
        shifts.append(np.median(a[d<2])-np.median(a[d>7]))
    return round(min(shifts),1) if shifts else -1

def test(folder,data):
    print('Native corner dx,dy / rms / residual rms about mean / bead dx,dy / bead rms / rectified r')
    # Registration limits are rounded M39 residuals plus 6 or 12 px.
    bounds=[(46,11,37),(54,13,41),(38,14,30),(104,34,96),(64,25,57)]
    assert len(corners)==len(bounds)==len(panels)
    for (code,picks),(name,span,side,beads),limits in zip(corners,panels,bounds):
        raw=Image.open('public/photos/full/'+code+'.jpg')
        render,pixel=image(folder,code)
        ref=np.array(picks).reshape(4,2)
        faces=np.array(data[code]['faces'])
        ids=np.argsort([rms(f-ref) for f in faces])
        face=faces[ids[0]]
        assert rms(face-ref)+20 < rms(faces[ids[1]]-ref), 'ambiguous face'
        delta=face-ref
        marks=np.array(beads)
        lamps=np.array(data[code]['bulbs'])
        links=np.linalg.norm(lamps[:,None]-marks,axis=2).argmin(axis=0)
        assert len(set(links))==len(marks), 'ambiguous bulb'
        errors=lamps[links]-marks
        witness=bulb_check(render,pixel(lamps[links]))
        assert raw.size==(2560,1900)
        a,b=(warp(img,q.ravel()) for img,q in [(raw,ref),(render,pixel(face))])
        r=corr(a,b,4)
        print(code,name,*np.round([*delta.mean(0),rms(delta),rms(delta-delta.mean(0)),
                  *errors.mean(0),rms(errors)],1),round(r[0],3))
        m=np.array([samples(raw,ref,span,side),samples(render,pixel(face),span,side)])
        c=(m[:,2:]-m[:,0:1])/(m[:,2:]+m[:,0:1])
        print('  scan -> model, median Y rail/plain/panel/curl/turn/field',m.round().astype(int).tolist())
        print('  minimum bead excess',witness)
        print('  rail-relative contrast panel/curl/turn/field',c.round(3).tolist())
        assert witness>=25, 'registered image or bead check failed'
        assert rms(delta)<=limits[0] and rms(delta-delta.mean(0))<=limits[1], 'corner regression'
        assert rms(errors)<=limits[2], 'bead regression'
        assert np.all(abs(c[1]-c[0]) <= [.10,.15,.20,.15]), 'local contrast regression'
        assert r[0] > max(r[1:])+.1 and r[0]>.22, 'orientation or crop'
if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('pairs',type=Path)
    opts=cli.parse_args()
    data=json.loads(subprocess.check_output(['node',Path(__file__).with_name('board.mjs')]))
    test(opts.pairs,data)
