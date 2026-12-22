"""Her face, read as a height above a plane: made even left to right, then given lids and lips.
The plate shows brow, nose, lips and chin in profile only, so the front is inferred."""
import numpy as np,trimesh
from scipy import ndimage as nd
C=np.array([-.03,2.52,-.1]);e=np.radians(50);UP=np.array([0,np.cos(e),-np.sin(e)]);TO=np.array([0,np.sin(e),np.cos(e)]);X0=-.034
def ss(t,a,b): k=np.clip((t-a)/(b-a),0,1);return k*k*(3-2*k)
def face(W,f,fc,lift):
    off=np.array([-fc[0],lift,-fc[2]]);P=W+off-C;h=.0012;A=np.arange(-.10,.1001,h);B=np.arange(-.19,.09,h);a,b=np.meshgrid(A,B,indexing='ij')
    m=trimesh.Trimesh(P,f,process=False);I=trimesh.ray.ray_pyembree.RayMeshIntersector(m,scale_to_box=False);x0=X0-C[0]
    o=np.outer(a.ravel()+x0,[1,0,0])+np.outer(b.ravel(),UP)+TO*.35;q,r,_=I.intersects_location(o,np.tile(-TO,(len(o),1)),multiple_hits=False);H=np.full(a.size,-.3);H[r]=q@TO;H=H.reshape(a.shape)
    M=.5*(H+H[::-1]);both=(np.abs(H-H[::-1])<.03);S=H+np.clip(M-H,-.006,.006)*(1-ss(np.abs(a),.030,.062))*(1-ss(np.abs(H-H[::-1]),.012,.03))
    g=lambda u,v,su,sv:np.exp(-(u/su)**2-(v/sv)**2)
    # smooth the mouth and eye regions, then carve them
    soft=nd.gaussian_filter(S,7);wm=np.clip(1.3*g(a,b+.121,.036,.021),0,1);S=S+(soft-S)*wm
    we=np.clip(1.3*(g(a-.048,b+.036,.026,.014)+g(a+.048,b+.036,.026,.014)),0,1);S=S+(nd.gaussian_filter(S,5)-S)*we
    au=np.abs(a);lipw=np.sqrt(np.clip(1-(au/.031)**2,0,1))
    y=b+.121
    S+=lipw*(.0052*g(0*a,y-.0065-.0016*g(au-.007,0,.006,1)+.002*g(a,0,.004,1),1,.0062)+.0058*g(0*a,y+.0078,1,.0068)-.0046*g(0*a,y+.0002*0-.0012*np.cos(au/.031*np.pi)*.5,1,.0022))
    S-=.0028*(g(au-.0325,y,.005,.005))+.002*g(a,y+.0185,.018,.0045)
    u=au-.048;v=b+.037+.06*u*0
    lid=np.clip(1-(u/.0215)**2-(v/.0105)**2,0,1)
    S+=.0066*np.sqrt(lid)*ss(lid,0,.12)
    edge=np.clip(1-(u/.0235)**2,0,1);S-=.0024*edge*g(0*u,v-.0125*np.sqrt(edge),1,.0021)+.0020*edge*g(0*u,v+.0040+.0045*np.sqrt(edge),1,.0016)
    S+=.0022*np.clip(1-(u/.034)**2,0,1)*g(0*u,v-.026-.004*np.sqrt(np.clip(1-(u/.034)**2,0,1)),1,.0055)
    S=nd.gaussian_filter(S,.8);D=S-H
    slope=np.hypot(*np.gradient(nd.gaussian_filter(H,2),h));w=(1-ss(slope,1.3,2.2))*(1-ss(au,.056,.078))*ss(b,-.165,-.145)*(1-ss(b,.012,.035));D=nd.gaussian_filter(np.clip(D,-.02,.02)*w,.8)
    pa,pb,pd=P[:,0]-x0,P@UP,P@TO;ci=[(pa+.10)/h,(pb+.19)/h];surf=nd.map_coordinates(H,ci,order=1,mode='constant',cval=-9);near=1-ss(np.abs(pd-surf),.004,.010)
    d=nd.map_coordinates(D,ci,order=1,mode='constant',cval=0)*near;print('face moved',np.abs(d).max().round(4));return W+d[:,None]*TO
