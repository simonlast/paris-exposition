import numpy as np,io,contextlib
with contextlib.redirect_stdout(io.StringIO()): 
    exec(open('fit.py').read().split("if __name__")[0])
from PIL import Image
from scipy.ndimage import map_coordinates
im=np.asarray(Image.open('prints/cca361423.jpg').convert('L')).astype(float)
def rect(A,Bb,h0,h1,ppm=200):
    A=np.array(A,float);Bb=np.array(Bb,float);w=np.linalg.norm(Bb-A);nx=int(w*ppm);ny=int((h1-h0)*ppm)
    u=(np.arange(nx)+.5)/nx;hh=h1-(np.arange(ny)+.5)/ppm
    U,HH=np.meshgrid(u,hh)
    P=np.stack([A[0]+(Bb[0]-A[0])*U,HH,A[1]+(Bb[1]-A[1])*U],-1).reshape(-1,3)
    q=cam(p,P);return map_coordinates(im,[q[:,1],q[:,0]],order=3).reshape(ny,nx).clip(0,255).astype(np.uint8)
