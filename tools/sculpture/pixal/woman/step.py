"""step.py in.npz out.npz : the straight step across the cloth under her fist, left by the box in which the hand was joined, evened out up and down along the folds"""
import sys,numpy as np,scipy.sparse as ss,trimesh
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1));z=np.load(sys.argv[1]);V=z['v'].copy();F=z['f'];e=trimesh.Trimesh(V,F,process=False).edges_unique;i,j=np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]];d=V[j]-V[i];g=.06+(d[:,1]/(np.linalg.norm(d,axis=1)+1e-9))**2
A=ss.csr_matrix((g,(i,j)),shape=(len(V),)*2);A=ss.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1e-9))@A
w=sm((V[:,1]-.80)/.05)*sm((.945-V[:,1])/.03)*sm((-.20-V[:,2])/.05)*sm((.0-V[:,0])/.03);w=w[:,None]
u=V.copy()
for k in range(500):u+=(A@u-u)*w*.7
u=V+(u-V)*w;print('moved mm',(np.percentile(np.linalg.norm(u-V,axis=1)[w[:,0]>.5],[50,95,100])*1e3).round(1));np.savez(sys.argv[2],v=u,f=F)
