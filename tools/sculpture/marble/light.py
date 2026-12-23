"""light of a photograph learnt from surface directions: least squares on second-order terms of the normal"""
import torch,numpy as np
def T(a):return torch.as_tensor(np.asarray(a)) if np.asarray(a).dtype==bool else torch.as_tensor(np.asarray(a),dtype=torch.float32)
def basis(N,uv,k):
    x,y,z=N.unbind(-1);o=torch.ones_like(x);return torch.stack([o,x,y,z,x*y,y*z,x*z,x*x-y*y,3*z*z-1],-1)
def solve(B,y,w):
    A=B*w[:,None];return torch.linalg.solve(A.T@B+1e-3*len(B)*torch.eye(B.shape[1])*.02,A.T@y)
