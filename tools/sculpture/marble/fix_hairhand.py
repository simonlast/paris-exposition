from fix_base import *
import scipy.ndimage as nd
z=np.load(W+'v6.npz');F=z['f'];k=np.load(W+'who.npz');U,who=k['U'],k['who']
def sub(on,name):
    f=F[on[F].all(1)];i=np.unique(f);nf=np.full(len(U),-1);nf[i]=np.arange(len(i));f=nf[f]
    ed=np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1);u,c=np.unique(ed[:,0]*len(i)+ed[:,1],return_counts=True);b=u[c==1];e=np.zeros(len(i),bool);e[b//len(i)]=e[b%len(i)]=True
    A=graph(f,len(i));b_=e.astype(float)
    for _ in range(14):b_=np.maximum(b_,(A@b_>0)*b_.max()*0+ (A@b_))
    return i,f,A,e
def smooth(P,A,w,n,back):
    w=w[:,None]
    for _ in range(n):P=P+(A@P-P)*w*.6;P=P-(A@P-P)*w*back
    return P
step=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1))
def hair():
    a=np.load('h/head.npz')['v'].astype('f8')*100;b=np.load('h/head-posed.npz')['v'].astype('f8');m_=(a[:,1]>-3)&(a[:,2]>-4);a,b=a[m_],b[m_];ca,cb=a.mean(0),b.mean(0);H=(a-ca).T@(b-cb);u_,s_,vt=np.linalg.svd(H);R=vt.T@np.diag([1,1,np.sign(np.linalg.det(vt.T@u_.T))])@u_.T;s=s_.sum()/((a-ca)**2).sum();q=(a-ca)@R.T*s+cb;print('head fit mm',np.abs(q-b).max()*1000,'scale',s,len(a),len(b))
    on=(who==10)&(U[:,1]>.55);i,f,A,e=sub(on,'head');P=U[i].copy();fade=1-e.astype(float)
    def canon(P):return ((P-cb)@R)/s+ca
    c=canon(P);X,Y,Z=c.T;ax=np.abs(X);print('canon range',c.min(0).round(1),c.max(0).round(1))
    ph=np.degrees(np.arctan2(ax,Z+1.0));line=np.interp(ph,[0,8,20,32,45,56,66,76,90,110,140,180],[9.35,9.15,8.5,7.5,5.7,3.5,1.0,-1.2,-2.6,-2.9,-3.4,-4.0])
    ab=Y-line   # cm above the hairline
    cy,cz=-.5,-7.4;th=np.degrees(np.arctan2(Y-cy,Z-cz));r_=np.hypot(Y-cy,Z-cz);wave=.9*np.sin(ax*.55+.5+X*.04)*step(.3,3,ax);wave2=2.6*np.sin(ax*.42+.9+th*.021)*step(.3,3.5,ax)
    u=(th+wave+wave2+.22*ax**1.45)/10.5+.30+.22*np.sin(th*.055+X*.09)+.10*np.sin(ax*.8+th*.05);amp=step(2.6,6.5,r_)*step(.15,1.3,ax)*step(-6.4,-5.0,Z)
    fr=lambda t:t-np.round(t)
    n=trimesh.Trimesh(P,f,process=False).vertex_normals
    crown=step(-.1,.9,ab)*step(-9,-6,Y)
    valley=np.exp(-(fr(u-.5)/.085)**2);u2=u*3+.35*np.sin(ax*.9+th*.03)+.2*np.sin(ax*2.1);fine=np.exp(-(fr(u2)/.16)**2);u3=u*7+.5*np.sin(ax*1.3+th*.05);hairs=np.cos(2*np.pi*u3)
    vary=.6+.4*np.sin(u*2.7+ax*.5)
    d=-(.085*valley*vary+.040*fine*(1.2-vary)+.007*hairs)*amp*crown
    # the hem: thinner, and each lock ends by itself, so the edge breaks where locks part
    hem=np.exp(-((ab-.35)/.75)**2)*step(-3,-1,Y+3)*step(-1,2,Z);lock=.5+.5*np.cos(2*np.pi*(u*2+.25*np.sin(ax*1.7)));d-=hem*(.05+.13*(1-lock))*step(.4,1.6,ax)
    # part: a clean narrow groove from the forehead to the crown
    d-=.030*np.exp(-((X-.10*np.sin(th*.09))/.17)**2)*step(98,70,th)*crown*step(-6,-4,Z)
    P=smooth(P,A,(.8*np.exp(-((ab-.05)/.45)**2)*step(-4,-2,Y)*step(0,2,Z))*fade,20,.45)
    P=P+n*(d*s*fade)[:,None];P=smooth(P,A,.5*fade*step(-1,.5,ab)*step(-9,-6,Y),4,.58)
    Q=px(P);L=np.array([(732,196),(742,207),(752,217),(762,227),(773,237),(785,247)],float);T=np.vstack([a+(b-a)*t for a,b in zip(L[:-1],L[1:]) for t in np.linspace(0,1,12)]);w=np.exp(-(KD(T).query(Q)[0]/13)**2*1.0)*fade*(Y<-3.5);P1=smooth(P,A,np.clip(w*1.3,0,1),260,.10);print('ridge moved mm',(np.linalg.norm(P1-P,axis=1).max()*1000).round(1));P=P1;return i,P,f
def nape(i,P,f):return P
def hand():
    Q=px(U);on=(who==10)&(Q[:,0]>860)&(Q[:,1]>640)&(U[:,2]>.2);i,f,A,e=sub(on,'hand');P=U[i].copy();q=Q[i];fd=1-e.astype(float)
    ys=np.arange(700,860,3);hi=np.array([np.r_[q[np.abs(q[:,1]-y)<2,0],0].max() for y in ys]);print('right edge',dict(zip(ys[::5],hi[::5].round(0))))
    T=np.interp(ys,[700,740,770,800,820,832,845],[997,1000,1008,1019,1018,1014,1004]);a=nd.gaussian_filter1d(np.where(hi>950,T-hi,0),2);a=np.clip(a,-3,10)*sm(735,765,ys)*sm(858,846,ys);d=np.interp(q[:,1],ys,a)*sm(975,1006,q[:,0])
    # the little finger's end tucked behind his fist
    d+=11*sm(956,938,q[:,0])*sm(806,816,q[:,1])
    P[:,0]+=d*fd*S/FP*(C[2]-P[:,2]);return i,P,f
def crown():
    # fingers of the hand on his head: bowed at the middle joint, tips pressed on
    Q=px(U);on=(who==10)&(Q[:,0]>655)&(Q[:,0]<765)&(Q[:,1]>715)&(Q[:,1]<812)&(U[:,2]>.26)&(U[:,1]<-.06);i,f,A,e=sub(on,'crown');P=U[i].copy();q=Q[i];fd=1-e.astype(float)
    v=C-P;v/=np.linalg.norm(v,axis=1,keepdims=True);b=np.exp(-((q[:,1]-764)/13)**2);P+=(v*.0042+np.array([0,.0010,0]))*(b*fd)[:,None];P[:,1]-=.0022*sm(782,797,q[:,1])*fd;return i,P,f
if __name__=='__main__':
    G=U.copy();i,P,f=hair();G[i]=P;np.savez(W+'hd.npz',v=slide.on(P).astype('f4'),f=f)
    j,P,f=hand();G[j]=P;m,P,f=crown();G[m]=P;l=np.load(W+'legv.npz')['v'];il=np.load(W+'legsub.npz')['i'];V=slide.on(G);V[il]=l;V=V.astype('f4');np.savez(W+'mine.npz',v=V,f=F);t=np.where(np.abs(V-z['v']).max(1)>1e-5)[0];np.savez_compressed(W+'moves-mine.npz',i=t.astype('u4'),p=V[t]);print('moved',len(t));tm=trimesh.Trimesh(V,F,process=False);print('closed',tm.is_watertight,'volume',tm.volume)
