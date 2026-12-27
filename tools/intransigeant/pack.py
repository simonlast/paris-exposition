import numpy as np,subprocess,sys,os
# Say where the repository is: REPO=~/paris-exposition python3 pack.py
R=os.path.expanduser(os.environ['REPO'])+'/tools/sculpture/';HERE=os.getcwd()
d=np.load('bands.npz');only=sys.argv[1:]
def nrm(h,ppm):
    dy,dx=np.gradient(h*ppm);n=np.dstack([-dx,dy,np.ones_like(h)]).astype('f4');return n/np.linalg.norm(n,axis=2,keepdims=True)
jobs={}
def put(name,h,w,args):
    h=h.astype('f4');np.savez(name+'.npz',h=h,n=nrm(h,h.shape[1]/w),metres=w);print(name,h.shape,'w %.3f h %.3f'%(w,h.shape[0]*w/h.shape[1]));jobs[name]=args if not only or name.split('-')[0] in only else None
w=np.load('wall.npy');put('wall',w,3.71,'--faces 46000 --far 5000 --map 2048')
c=np.load('corner.npy')[:2550];put('corner',c,c.shape[1]/500,'--faces 14000 --far 2000 --map 2048')
for i,n in enumerate(('b1','b2','b3')):
    h=np.load(n+'.npy');k=int(round(d['c'][i]*600))
    put('band-%d'%(i+1),h[:,k:],(h.shape[1]-k)/600,'--faces 16000 --far 2500 --map 1536');put('cant-%d'%(i+1),h[:,:k],k/600,'--faces 4000 --far 800 --map 512')
m=np.load('men.npy');put('men',m,1.86,'--faces 40000 --far 4500 --map 1720 --whole')
ps=[(n,subprocess.Popen(f'cd {R} && python3 panel.py {HERE}/{n}.npz {HERE}/out/intransigeant-{n} {a} --back .006',shell=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)) for n,a in jobs.items() if a]
for n,p in ps: print(n,p.communicate()[0].decode()[-250:])
