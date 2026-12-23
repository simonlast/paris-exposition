import re
src=open('carve.py').read();exec(src[:src.index('\n# one sheet of newspaper')])
from PIL import Image,ImageDraw,ImageFont
src2=src[src.index('def comps'):src.index('def wall')];exec(src2)
exec(src[src.index('def view'):src.index('def corner')].split('if __name__')[0]);d=np.load('bands.npz');K=1.5   # 600 px a metre
rows={'b1':(88,398,140,265,46),'b2':(74,356,120,230,42),'b3':(66,305,97,202,40)}
at={'b1':[330,398,470,540,630,725,805,900,1035,1100,1195,1290,1400,1490,1590],'b2':[262,322,383,440,538,620,712,795,918,975,1052,1140,1215,1310,1400],'b3':[235,290,330,385,465,550,625,700,790,858,920,1000,1075,1140,1205]}
wide=dict(zip("L'INTRASGE",(66,18,20,72,72,70,80,70,76,62)))
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',200)
def letters(n,shape):
    m=np.zeros(shape,'f4');y0,y1,t,b,_=rows[n];s=(b-t)/125
    for ch,x in zip("L'INTRANSIGEANT",at[n]):
        i=Image.new('L',(400,400));D=ImageDraw.Draw(i);D.text((60,60),ch,255,font=F);i=i.crop(i.getbbox())
        w,h=int(wide[ch]*s*K),int((b-t)*K*(.38 if ch=="'" else 1));i=np.asarray(i.resize((w,h),1)).astype('f4')/255
        X=int(x*K-w/2);Y=int((t-y0)*K);m[Y:Y+h,X:X+w]=np.maximum(m[Y:Y+h,X:X+w],i[:, :m.shape[1]-X])
    return m
out=[]
for n,(y0,y1,t,b,_) in rows.items():
    im=d[n].astype('f4');l=g(im,14);z=im-l;z=z/(np.sqrt(g(z*z,40))+3)
    z=cv2.resize(z[y0:y1],None,fx=K,fy=K,interpolation=cv2.INTER_CUBIC)
    r=ridge(z,4.2);f=comps(np.clip((r-.45)/.7,0,1),420);dk=comps(np.clip((ridge(-z,4.2)-.6)/.8,0,1),500)
    m=letters(n,z.shape);near=np.clip(g(cv2.dilate((m>.3).astype('f4'),np.ones((15,15))),4)*1.6,0,1)
    f=f*(1-near);dk=dk*(1-near)
    rng=np.random.default_rng(3);grain=g(rng.standard_normal(z.shape),1.4)*.0010+g(rng.standard_normal(z.shape),9)*.003
    h=.020*g(f,1.2)-.008*g(dk,1.2)+.030*g(m,1.6)+grain
    out.append((n,h));np.save(n+'.npy',h)
W=max(h.shape[1] for _,h in out);v=[]
for n,h in out:
    view(h,n+'.png',600);v.append(cv2.copyMakeBorder(cv2.imread(n+'.png',0),0,10,0,W-h.shape[1],cv2.BORDER_CONSTANT))
cv2.imwrite('check.jpg',np.vstack(v));print([h.shape for _,h in out],d['c'])
