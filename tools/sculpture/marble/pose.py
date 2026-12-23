"""the Slave's body bent into the 1937 photograph through its real camera (full frame 960x715, f 600 px, horizon y 440)"""
import sys,math,json,numpy as np,torch,cv2
sys.path.insert(0,'/home/user/paris-exposition/tools/sculpture/body')
from person import *
torch.set_num_threads(4)
FP,HX,HY=600.,480.,440.
S,OX,OY=json.load(open('crop.json'))   # raw px -> full px
def full(p):return np.array([OX+p[0]*S,OY+p[1]*S])
who=Person('woman');R0=torch.load('reg.pt')
pts=json.load(open('marks.json'))
par={'pose':torch.zeros(len(BENDS),3),'head':T([0.]),'turn':T([0,math.radians(pts['turn']),0]),'dist':T([math.log(7.8)]),'place':T(full((740,690))),'build':R0['build'].clone(),'yaw2':T([.25]),'dist2':T([math.log(10.5)]),'place2':T([1462.,935.])}
B=lambda n:BENDS.index(n)
rest=torch.zeros(len(BENDS),3)
for n,a in pts['bend'].items():rest[B(n)]=T(a)
par['pose']=rest.clone()
for v in par.values():v.requires_grad_(True)
above=torch.sigmoid((T(who.rest[:,1])-float(who.rest[who.point['chin'],1]))/.02);ofh=above*T(np.isin(np.arange(len(who.rest)),who.part('head','eye','neck03')))
size=torch.exp(R0['scale'])
def body(p,extra=None):
    r=turn(p['pose']);v,b=who.pose({bone[n]:r[i] for i,n in enumerate(BENDS)},p['build'].clamp(0,1))
    c=b[bone['neck03']];v=v+(v-c)*ofh[:,None]*(torch.exp(p['head'])-1);m=b[bone['root']];y=turn(p['turn'][None])[0]*size
    return (v-m)@y.T,(b-m)@y.T
def see(v,p):
    d=torch.exp(p['dist'])[0];o=torch.stack([(p['place'][0]-HX)/FP*d,-(p['place'][1]-HY)/FP*d,-d]);q=v+o
    return torch.stack([HX+q[:,0]/-q[:,2]*FP,HY-q[:,1]/-q[:,2]*FP],-1)
def raw(uv):return (uv-T([OX,OY]))/S
def see2(v,p):
    d=torch.exp(p['dist2'])[0];z=torch.zeros(1);y=turn(torch.stack([z[0],p['yaw2'][0],z[0]])[None])[0];v=v@y.T
    o=torch.stack([(p['place2'][0]-1000)/2400*d,-(p['place2'][1]-1095)/2400*d,-d]);q=v+o
    return torch.stack([1000+q[:,0]/-q[:,2]*2400,1095-q[:,1]/-q[:,2]*2400],-1)
WAYS={'left':[-1,0],'right':[1,0],'top':[0,-1],'bottom':[0,1]}
part={k:torch.tensor(v) for k,v in who.edge.items()}
ay=(who.rest[:,1]-who.ground)/who.tall
for s,g in(('L',1),('R',-1)):
    part['arm.'+s]=torch.tensor(who.part('upperarm01.'+s,'upperarm02.'+s,'lowerarm01.'+s,'lowerarm02.'+s));part['hip.'+s]=torch.tensor(who.level(['upperleg','root','pelvis','spine'],.44,.54,g));part['waist.'+s]=torch.tensor(who.level(['spine'],.58,.68,g))
part['torso']=torch.tensor(who.part('spine','breast','clavicle','shoulder','root','pelvis'));part['hipL']=torch.tensor(who.part('spine','root','pelvis','upperleg01.L','upperleg02.L'))
part['leg.R']=torch.tensor(who.part('lowerleg01.R','lowerleg02.R'));part['shoulders']=torch.tensor(who.part('clavicle','shoulder','upperarm01','spine01','spine02','neck01'))
_f=who.faces;_E=np.unique(np.sort(np.vstack([_f[:,[i,(i+1)%_f.shape[1]]] for i in range(_f.shape[1])]),1),axis=0)
edge={}
for k,ix in part.items():
    g=np.isin(_E,ix.numpy()).all(1);edge[k]=torch.tensor(_E[g].astype('i8'))
def tip(p,way,k=4.):
    s=p@T(way);return (torch.softmax(s/k,0)*s).sum()
def view(pts,pv,pb,tag):
    m=[]
    for n,(x,y,w) in pts['points'].items():
        g=pv[who.point[n]] if n in who.point else pb[bone[who.joint[n]]]
        for k,q in((0,x),(1,y)):
            if q is not None:m.append((tag+n+' xy'[k+1],(g[k]-q)/w))
    for n,sd in pts['edges'].items():
        for side,(x,w) in sd.items():
            sg=-1 if side in('left','top') else 1;m.append((tag+n+' '+side,(tip(pv[part[n]],WAYS[side],1.+3*(tag==''))-sg*x)/w))
    for n,side,w,L in pts.get('lines',[]):
        sg=-1 if side in('left','top') else 1;a=1 if side in('top','bottom') else 0;q=pv
        e=edge[n];A,B_=pv[e[:,0]],pv[e[:,1]]
        for xy in L:
            t0,t1=A[:,1-a]-xy[1-a],B_[:,1-a]-xy[1-a];c=(t0*t1<0).detach()
            if not c.any():continue
            t0,t1=t0[c],t1[c];u=A[c][:,a]+(B_[c][:,a]-A[c][:,a])*t0/(t0-t1);x=(sg*u).max()
            m.append((f'{tag}{n} {side} {xy}',(x-sg*xy[a])/w))
    return m
def misses(p):
    v,b=body(p);return view(pts,raw(see(v,p)),raw(see(b,p)),'')+view(pts['two'],see2(v,p),see2(b,p),'2:'),v,b
LW=0.
def loss(p):
    m,v,b=misses(p);l=sum(9*torch.log1p(e**2/9)*(LW if '[' in n else 1) for n,e in m)+.5*(((p['pose']-rest)/STIFF[:,None])**2).sum()
    l=l+(((p['build']-R0['build'])/.15)**2).sum()+((p['head']/.12)**2).sum()+((p['turn'][[0,2]]/.05)**2).sum()
    J=lambda n:b[bone[who.joint[n]]]
    tl,tr=v[who.point['toe.L']],v[who.point['toe.R']];l=l+((tl[1]-tr[1])/.02)**2
    knee=p['pose'][[B('lowerleg01.L'),B('lowerleg01.R')]];l=l+((torch.relu(-knee[:,0])*20)**2).sum()+((knee[:,1:]/.12)**2).sum()
    feet=(J('ankle.L')+J('ankle.R'))/2;l=l+(((J('pelvis')-feet)[[0,2]]/.12)**2).sum()
    for a,c,z,w in pts.get('depth',[]):   # a stands nearer the camera than c by z metres
        A=J(a) if a in who.joint else v[who.point[a]];C=J(c) if c in who.joint else v[who.point[c]];l=l+((A[2]-C[2]-z)/w)**2
    return l
if __name__=='__main__':
    opt=torch.optim.Adam([{'params':[par['pose'],par['turn'],par['head']],'lr':.03},{'params':[par['build'],par['dist'],par['dist2'],par['yaw2']],'lr':.01},{'params':[par['place'],par['place2']],'lr':.1}])
    N=800
    for k in range(N):
        LW=0 if k<250 else .5*min(1,(k-250)/150)
        if k in(600,730):
            for g in opt.param_groups:g['lr']*=.3
        opt.zero_grad();l=loss(par);l.backward();opt.step()
        if k%200==0:print(k,round(l.item(),1),flush=True)
    m,v,b=misses(par);print(sorted([(round(abs(e.item()),1),n) for n,e in m],reverse=True)[:12])
    print('yaw2',par['yaw2'].item()*57.3,'d2',math.exp(par['dist2'].item()),par['place2'].detach().numpy())
    print('turn',par['turn'].detach().numpy().round(3)*57.3,'dist',math.exp(par['dist']),'head',par['head'].item(),par['build'].detach().numpy().round(2))
    f=who.faces;f=np.vstack([f[:,[0,1,2]],f[:,[0,2,3]]]) if f.shape[1]==4 else f
    pv=raw(see(v,par)).detach().numpy();v,b=v.detach().numpy(),b.detach().numpy()
    torch.save({k:x.detach() for k,x in par.items()},'pose.pt');np.savez('pose.npz',v=v,b=b,f=f)
    a=cv2.imread('/home/user/w/m/raw.png');mk=np.zeros(a.shape[:2],'u1')
    for t in pv[f].astype('i4'):cv2.fillConvexPoly(mk,t,255)
    c,_=cv2.findContours(mk,0,2);o=a.copy();cv2.drawContours(o,c,-1,(0,0,255),2)
    for n,(x,y,w) in pts['points'].items():
        if x and y:
            cv2.circle(o,(int(x),int(y)),6,(0,220,255),2)
            g=pv[who.point[n]] if n in who.point else raw(see(T(b[bone[who.joint[n]]])[None],par)).detach().numpy()[0]
            cv2.line(o,(int(x),int(y)),tuple(int(q) for q in g),(0,255,0),2)
    L=np.array([-.45,.5,.74]);row=[cv2.resize(o[10:1430,480:1080],(507,1200))]
    for deg in(0,60,-60,180):
        c_,s_=math.cos(math.radians(-deg)),math.sin(math.radians(-deg));u=v@np.array([[c_,0,s_],[0,1,0],[-s_,0,c_]]).T;g=1120/np.ptp(u[:,1]);P=np.c_[230+(u[:,0]-u[:,0].mean())*g*1,1160-(u[:,1]-u[:,1].min())*g]
        n=np.cross(u[f[:,1]]-u[f[:,0]],u[f[:,2]]-u[f[:,0]]);n=n/np.linalg.norm(n,axis=1)[:,None]@L;im=np.full((1200,460,3),40,'u1')
        for i in np.argsort(u[:,2][f].mean(1)):
            q=60+180*max(0,float(n[i]));cv2.fillConvexPoly(im,(P[f[i]]*16).astype('i4'),(q,q,q),cv2.LINE_AA,4)
        row.append(im)
    for n,side,w,L in pts['lines']:
        for x,y in L:cv2.circle(row[0],(int((x-480)*507/600),int((y-10)*1200/1420)),3,(255,200,0),-1)
    a2=cv2.imread('/home/user/w/l/big/A73232XS.jpg')[735:1155,1360:1570];a2=cv2.resize(a2,None,fx=1200/420,fy=1200/420,interpolation=2);k2=1200/420
    p2=((see2(T(v),par)-T([1360,735]))*k2).detach().numpy();mk=np.zeros(a2.shape[:2],'u1')
    for t in p2[f].astype('i4'):cv2.fillConvexPoly(mk,t,255)
    c,_=cv2.findContours(mk,0,2);cv2.drawContours(a2,c,-1,(0,0,255),2)
    for n,(x,y,w) in pts['two']['points'].items():
        g=p2[who.point[n]] if n in who.point else ((see2(T(b[bone[who.joint[n]]])[None],par)-T([1360,735]))*k2).detach().numpy()[0]
        cv2.circle(a2,(int((x-1360)*k2),int((y-735)*k2)),5,(0,220,255),2);cv2.line(a2,(int((x-1360)*k2),int((y-735)*k2)),tuple(int(q) for q in g),(0,255,0),2)
    row.insert(1,a2)
    cv2.imwrite('/tmp/p.jpg',np.hstack(row))
