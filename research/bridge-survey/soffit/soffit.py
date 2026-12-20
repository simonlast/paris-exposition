"""Reproject underside features on two 2560 x 1900 colour plates and A73764X. Python 3."""
from math import hypot,sin,cos,tan,radians
from statistics import mean

def project(c,xyz):
    X,Y,Z,a,b,f,s,r = c
    x,y,z = xyz[0]-X,xyz[1]-Y,xyz[2]-Z
    a,b,r = map(radians,(a,b,r))
    du = x*cos(a)+z*sin(a)
    d = x*sin(a)-z*cos(a)
    up = y*cos(b)-d*sin(b)
    scale = 950/tan(radians(f/2))/(d*cos(b)+y*sin(b))
    return 1280+scale*(du*cos(r)+up*sin(r)),1900*(.5+s)+scale*(du*sin(r)-up*cos(r))

controls=[
 ('A45530', [18.58577694,2.56470313,8.55266177,-21.48683042,.77162308,37.43524855,.25819103,-.02960828],
  1,0,.981,
  [[(784,865),(973,852),(1173,837),(1387,822)],
   [(699,679),(892,660),(1101,640),(1325,613)],
   [(572,417),(778,383),(998,355),(1237,317)]],
  [(705,926),(294,102)]),
 ('A47154', [2.9465,1.3254+.981-.011115+.044,-3.705,209.5758,-1.6945,36.1936,.2396,0],
  -1,2.27,.97419,
  [[(2037,654),(2197,679),(2371,706)],
   [(2145,469),(2311,500),(2473,526)],
   [(2296,212)]],
  [(1908,689),(2271,43)])]

def report(name,flat,high,pitch=1.31,centres=(.36,1.70,3.35),offset=.08):
    print(name)
    for code,cam,h,z0,deck,lamps,edge in controls:
        length=hypot(6.75-flat,high-5.112)
        sn=(high-5.112)/length
        cs=(6.75-flat)/length
        def point(w,u,d):
            return (h*(11.25+w),deck+5.112+u*sn-d*cs,z0+h*(-6.75+u*cs+d*sn))
        err=[]
        for i,row in enumerate(lamps):
            y=centres[i] if centres else i*length/3
            for k,(x,v) in enumerate(row):
                a,b=project(cam,point((k-1.5)*pitch,y,offset))
                err.append((round(a-x,1),round(b-v,1)))
        print(code,'lamps',round(mean(x*x+y*y for x,y in err)**.5,2),'residuals',err)
        p0=project(cam,point(-2.75,0,0))
        p1=project(cam,point(-2.75,length,0))
        for u,v in edge:
            print('outer at',v,'horizontal error',round(p0[0]+(p1[0]-p0[0])*(v-p0[1])/(p1[1]-p0[1])-u,1))
    # 2560 x 1899, width through the western face, in pixels.
    far = (-225,1.72,38.436247,90.278225,-.041453,22.279545,-.006836,.302262)
    ends = [project(far,(-14,.97419+high,2.27+d))[0] for d in (-flat,flat)]
    print('A73764X flat vs 106 observed',round(abs(ends[1]-ends[0])*1899/1900,1))
for args in [('base',2.12,8.24,1.412,None,.101),('S2',3.33,8.24,1.298,(.42,1.77,3.419)),('S3',2.73,8.45),('S5',2.82,8.45,1.31,(.375,1.72,3.405)),('S6',2.82,8.45,1.31,(.35,1.68,3.34))]:
    report(*args)
report('Shared rise',2.82,8.60,1.31,(.35,1.68,3.34))
