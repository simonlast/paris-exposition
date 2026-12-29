"""tone.py in out : hollows darker, crests paler, in the paleness `t`; more on the vine and bundle than on her skin"""
import sys,numpy as np,trimesh,scipy.sparse as ss
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
z=np.load(sys.argv[1]);v,f=z['v'].astype(float),z['f'];m=trimesh.Trimesh(v,f,process=False);n=np.array(m.vertex_normals);N=len(v);E=m.edges_unique;A=ss.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(N,)*2).tocsr();A=ss.diags(1/np.asarray(A.sum(1)).ravel())@A
G=sm((-v[:,0]-.15)/.03)*sm((-v[:,2]-.0)/.03);u=v.copy();c=0
for i in range(1,321):
    u=A@u
    if i in(10,70,320):q=((v-u)*n).sum(1);c=c+np.where(G>.5,np.tanh(q/(2*np.std(q[G>.5]))),np.tanh(q/(2.2*np.std(q[G<.5]))))*{10:.4,70:.35,320:.25}[i]
np.savez(sys.argv[2],v=v,f=f,t=(1-.08*G+c*(.12+.10*G)).clip(.5,1.12).astype('f4'))
