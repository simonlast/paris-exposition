"""the two slides along the 1937 camera's rays: stand (weight over the feet) and hipin (hips over the thighs), and back again"""
import numpy as np
from scipy.interpolate import PchipInterpolator
from camx import C
G1=PchipInterpolator([-1.2,-1.0,-.9,.35,.55,.75,2],[0,0,.006,.142,.158,.163,.163])
G2=PchipInterpolator([-2,-.60,-.42,-.25,-.10,.02,.14,.30,.45,2],[0,0,.004,.014,.026,.030,.022,.008,0,0])
def go(v,G):q=v-C;return v+q*(G(v[:,1])/q[:,2])[:,None]
def back(v,G):
    p=v.copy()
    for _ in range(25):q=v-C;p=v-q*(G(p[:,1])/q[:,2])[:,None]
    return p
def on(v):return go(go(v,G1),G2)
def off(v):return back(back(v,G2),G1)
