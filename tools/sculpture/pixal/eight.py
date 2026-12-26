import sys;OUT_,p=sys.argv[1:3];sys.argv=['x','/tmp/_.jpg']
exec(open('compare.py').read().split("rows=[]")[0]);H=900
z=np.load(p);v,f=z['v'].astype(float),z['f']
def free(v,f,a,W=400):
    a=np.radians(a);d=np.array([np.sin(a),0,np.cos(a)]);r=np.array([np.cos(a),0,-np.sin(a)]);s=2.12/H;X,Y=np.meshgrid((np.arange(W)-W/2)*s,(H/2-np.arange(H))*s);o=np.array([-.135,-.13,.27])+X.ravel()[:,None]*r+Y.ravel()[:,None]*np.array([0,1,0])+3*d;return shade(v,f,o,np.tile(-d,(len(o),1)),d).reshape(H,W)
A=[-25+45*i for i in range(8)];im=[free(v,f,a) for a in A];cv2.imwrite(OUT_,np.vstack([np.hstack(im[:4]),np.hstack(im[4:])]),[1,92])
