"""mix.py woman.npz child.npz out.npz : her body from one shape, his from another, split by the nearest measured bone"""
import json,sys,numpy as np
J=json.load(open('/mnt/project-files/sculpture/guenot-evidence/cameras.json'))['joints'];J={k:np.array(v) for k,v in J.items()};print(sorted(J))
W='head-chin head-neck neck-waist neck-rsh neck-lsh rsh-rel rel-rwr rwr-rhand lsh-lel lel-lwr lwr-lhand waist-rhip waist-lhip rhip-lhip rhip-rkn rkn-rank rank-rheel rank-rtoe rheel-rtoe lhip-lkn lkn-lank lank-lheel lank-ltoe lheel-ltoe'.split()
K='khead-kwaist krsh-klsh krsh-krel krel-krwr klsh-klel klel-klwr kwaist-krhip kwaist-klhip krhip-krkn krkn-krank krank-krtoe klhip-klkn klkn-klank klank-kltoe'.split()
def d(q,B,rad=lambda n:0):
    o=np.full(len(q),9.)
    for s in B:
        a,b=(J[k] for k in s.split('-'));t=((q-a)@(b-a)/((b-a)@(b-a))).clip(0,1);r=.09 if 'khead' in s else .1 if s in('head-chin','head-neck') else .1 if 'hip' in s or s=='neck-waist' else .045 if 'wr' in s or 'el' in s else .05;o=np.minimum(o,np.linalg.norm(q-a-t[:,None]*(b-a),axis=1)-r)
    return o
def part(p,kid):
    z=np.load(p);v,f=z['v'].astype(float),z['f'];c=v[f].mean(1);w,k=d(c,W),d(c,K);g=k<w if kid else (w<k)&(w<(.12 if len(sys.argv)<5 else float(sys.argv[4])));f=f[g];u,i=np.unique(f,return_inverse=True);print(p,'kid' if kid else 'woman',len(f));return v[u],i.reshape(-1,3)
a,b=part(sys.argv[1],0),part(sys.argv[2],1);np.savez(sys.argv[3],v=np.r_[a[0],b[0]],f=np.r_[a[1],b[1]+len(a[0])])
