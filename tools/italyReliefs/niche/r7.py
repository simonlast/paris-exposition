exec(open('r4.py').read().replace("x+.1335,y+.075+.8*(x+.15),z*0","x+.1335,y-.125,z*0").replace("S((Y+.235)/.05)","S((Y+.470)/.05)").replace("S((Y+.235)/.10)","S((Y+.480)/.10)"))
F,lo,h=field(v,f)
X=[lo[i]+h*np.arange(F.shape[i]) for i in range(3)]
def zone(a,b,soft=.012):
    s=tuple(slice(max(int((a[i]-lo[i])/h),0),min(int((b[i]-lo[i])/h),F.shape[i])) for i in range(3));g=np.meshgrid(*[X[i][s[i]] for i in range(3)],indexing='ij')
    e=np.minimum.reduce([np.minimum(g[i]-a[i],b[i]-g[i]) for i in range(3)]);return s,g,S(e/soft)
def close(a,b,r=3):
    s,g,w=zone(a,b);B=np.linalg.norm(np.mgrid[-r:r+1,-r:r+1,-r:r+1],axis=0)<=r+.3;q=nd.maximum_filter(nd.minimum_filter(F[s],footprint=B),footprint=B);q=nd.gaussian_filter(q,.8);F[s]=F[s]*(1-w)+np.minimum(F[s],q)*w
def soft(c,r,sg,n=3):
    c=np.array(c);s,g,_=zone(c-r,c+r);w=S((r-np.sqrt(sum((g[i]-c[i])**2 for i in range(3))))/(r*.6));q=F[s]
    for _ in range(n):q=q*(1-w)+nd.gaussian_filter(q,sg)*w
    F[s]=q
close((-.10,-.08,-.02),(.13,.30,.16))
k=(abs(v[:,0]+.034)<.004)&(abs(v[:,1]-.402)<.004);soft((-.034,.402,v[k,2].max()),.013,1.6,2)
k=(abs(v[:,0]-.05)<.004)&(abs(v[:,1]+.2)<.004);print(v[k,2].max());soft((.045,-.20,v[k,2].max()-.01),.055,5,4)
v,f=mesh(F,lo,h,'R7')
c=5e-6;v[:,0]=c+(v[:,0]-c)*(1-.075*S((.335-v[:,1])/.05));np.savez('R7u.npz',v=v.astype('f4'),f=f,up=1)
