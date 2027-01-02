"""v6 with fixed faces: who is who, and helpers. Everything here is moved points only."""
import sys,os;sys.path.insert(0,'/home/user/w/f');os.chdir('/home/user/w/f')
import numpy as np,trimesh,slide
from scipy.spatial import cKDTree as KD
from cam import C,FP,HX,HY,S,OX,OY
W='/home/user/w/v6/'
def px(p):q=p-C;return np.c_[((HX+q[:,0]/-q[:,2]*FP)-OX)/S,((HY-q[:,1]/-q[:,2]*FP)-OY)/S]
sm=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1))
def graph(F,n):
    import scipy.sparse as sp
    E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);A=sp.coo_matrix((np.ones(len(E),'f4'),(E[:,0],E[:,1])),(n,n)).tocsr();d=np.asarray(A.sum(1)).ravel();return sp.diags((1/np.maximum(d,1)).astype('f4'))@A
if __name__=='__main__':
    z=np.load(W+'v6.npz');V,F=z['v'].astype('f8'),z['f'];U=slide.off(V);d=np.load('h/vol-in.npz');I,J=d['v'],d['f']
    k=(I[:,1]<-.25);f=J[k[J].all(1)];cc=trimesh.graph.connected_components(trimesh.Trimesh(I,J,process=False).face_adjacency if 0 else np.vstack([f[:,[0,1]],f[:,[1,2]]]),min_len=20000);print([ (len(c),I[c].mean(0).round(2)) for c in cc])
    lab=np.zeros(len(I),int);cc=sorted(cc,key=lambda c:-len(c))[:2]
    for c in cc:lab[c]=1 if px(I[c])[:,0].min()<620 else 2
    dd,j=KD(I).query(U,workers=4);mom=dd<.004;who=np.where(mom,lab[j]+10,0);print(np.unique(who,return_counts=True))
    hands=np.load('h/hands.npz');nb=len(np.load('h/body.npz')['v']);n0=len(hands['v'])-nb
    np.savez(W+'who.npz',who=who,U=U)
