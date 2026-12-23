import type { HallFinish } from './mould.ts'
import { bearing, front, vestibule as V } from './plan.ts'

// Finishes and light of the entrance hall. No sun map or sky volume reaches in
// here. Each surface adds up the light of the two arched windows, the three
// leaded lights and the street door, then the light the white walls return.
// Sun through a window is traced to the pane it crossed.
const n = (v: number) => (v < 0 ? `(${v.toFixed(4)})` : v.toFixed(4))
const a = (bearing * Math.PI) / 180
const window = V.half + V.side.deep + 0.46
const middle = (V.back + V.front) / 2
export const hallPars = `
uniform sampler2D painted;uniform float ajar;
float gloss,metal;vec3 emitted;
vec3 indoors(vec3 v){return vec3(v.x*${n(Math.cos(a))}+v.z*${n(Math.sin(a))},v.y,v.z*${n(Math.cos(a))}-v.x*${n(Math.sin(a))});}
// Light from one opening: centre, direction into the hall, area and strength.
float opening(vec3 p,vec3 n,vec3 c,vec3 inward,float area){
  vec3 d=c-p;float r=dot(d,d);d*=inversesqrt(r);
  return area*max(0.,-dot(d,inward))*max(0.,(dot(n,d)+.18)/1.18)/(PI*r+area);
}
// The arched light in the plane x=${n(window)} on either side.
float arched(vec2 q,float soft){
  float top=${n(V.glass.spring)}+sqrt(max(0.,${n(V.glass.half ** 2)}-min(q.x*q.x,${n(V.glass.half ** 2)})));
  return smoothstep(-soft,soft,${n(V.glass.half)}-abs(q.x))*smoothstep(-soft,soft,q.y-${n(V.glass.sill)})*smoothstep(-soft,soft,top-q.y);
}
vec3 hallShade(vec3 albedo,vec3 p,vec3 n,vec3 eye){
  const vec3 sky=vec3(1.,.985,.95),amber=vec3(1.,.86,.62);
  vec3 e=vec3(0.);
  for(float s=-1.;s<2.;s+=2.)e+=2.15*sky*opening(p,n,vec3(s*${n(window - 0.3)},3.9,${n(middle)}),vec3(-s,0.,0.),6.);
  e+=.5*mix(sky,amber,.35)*opening(p,n,vec3(0.,8.6,${n(V.back + 0.1)}),vec3(0.,0.,1.),8.);
  e+=1.5*ajar*sky*opening(p,n,vec3(0.,2.2,${n(V.door.back)}),vec3(0.,0.,-1.),6.);
  // The walls send back a soft, slightly warm light, weaker down in the niches. The
  // openings let in 39 units over about 650 m2 of surface, or .06 each. Walls that
  // return half of it, again and again, add as much once more.
  float deep=smoothstep(.1,1.6,${n(V.back)}-p.z)+smoothstep(.1,1.6,p.z-${n(V.front)});
  e+=vec3(.06,.06,.059)*(.8+.2*n.y)*mix(1.,.62,min(1.,deep));
  // Corners see less of the room.
  vec3 w=1.-abs(n),gap=vec3(${n(V.half)}-abs(p.x),p.y,min(abs(p.z-(${n(V.back)})),abs(${n(V.front)}-p.z)));
  vec3 nook=1.-vec3(.5,.34,.5)*w*exp(-1.*max(gap,vec3(0.)));
  e*=nook.x*nook.y*nook.z;
  // Little daylight finds its way through the two arches at the end.
  float hidden=smoothstep(0.,.9,${n(V.back - 0.05)}-p.z)*step(3.,abs(p.x));
  e*=mix(1.,.2,hidden);
  vec3 beam=vec3(0.);
  #if NUM_DIR_LIGHTS > 0
    vec3 sun=indoors(directionalLights[0].direction*mat3(viewMatrix));
    float side=sign(sun.x),reach=(side*${n(window)}-p.x)/(abs(sun.x)<1e-3?1e-3:sun.x);
    vec3 q=p+sun*reach;
    float through=arched(vec2(q.z-${n(middle)},q.y),.012+.0045*reach)*step(0.,reach);
    // The brick reveal round the light cuts off the widest rays.
    vec3 o=p+sun*max(0.,(side*${n(V.half + V.side.deep)}-p.x)/(abs(sun.x)<1e-3?1e-3:sun.x));
    float across0=abs(o.z-${n(middle)});
    through*=step(across0,${n(V.light.r)})*step(o.y,${n(V.light.spring)}+sqrt(max(0.,${n(V.light.r ** 2)}-across0*across0)));
    vec2 lead=abs(fract(vec2(q.z-${n(middle)},q.y)/vec2(.27,.37)+vec2(.5,.2))-.5)*vec2(.27,.37);
    float soft=.004+.0045*reach;
    through*=.55+.45*smoothstep(-soft,soft,min(lead.x,lead.y)-.012);
    // The two middle columns and the bowl stand in its way.
    vec2 flat2=normalize(sun.xz+vec2(1e-5));
    for(float k=-1.;k<2.;k+=2.){
      vec2 c=vec2(k*${n(V.axis.inner)},${n(V.back + V.axis.out)})-p.xz;float along=dot(c,flat2),off=abs(c.x*flat2.y-c.y*flat2.x);
      through*=1.-step(.35,along)*step(p.y+along*sun.y/max(length(sun.xz),1e-3),4.6)*smoothstep(.25+.01+.006*along,.25-.01-.006*along,off);
    }
    vec3 size=vec3(${n(V.bowl.a)},.7,${n(V.bowl.b)}),o2=(p-vec3(0.,1.32,${n(V.bowl.z)}))/size,d2=sun/size;
    float close=max(0.,-dot(o2,d2)/dot(d2,d2));vec3 near=o2+d2*close;
    // Only the lower half of the ellipsoid is glass, the rest is open air.
    float rim=o2.y<0.&&d2.y>0.?-o2.y/d2.y:0.;vec3 lip=o2+d2*rim;
    float under=min(length(near)+step(0.,near.y)*9.,length(lip.xz));
    through*=1.-step(.3,max(close,rim))*step(o2.y,-.02)*smoothstep(1.03,.95,under)*.85;
    beam=through*vec3(1.,.91,.76)*max(0.,dot(n,sun))*2.5;
    // Afternoon sun comes over the wing and through the leaded lights.
    float high=(${n(V.back - 0.22)}-p.z)/min(sun.z,-1e-3);
    vec3 h=p+sun*high;float dim=.01+.0045*high;
    float across=abs(abs(h.x)-${n(V.clere.pitch)}*step(${n(V.clere.pitch / 2)},abs(h.x)));
    float upper=step(sun.z,-1e-3)*step(0.,high)*smoothstep(-dim,dim,${n(V.clere.half)}-across)*smoothstep(-dim,dim,h.y-${n(V.clere.sill)})*smoothstep(-dim,dim,${n(V.clere.head)}-h.y);
    beam+=upper*vec3(1.,.8,.5)*max(0.,dot(n,sun))*2.3;
    // The patch of sun warms the room around it, by its own small share of the
    // daylight. When it falls before the steps it lights what stands near.
    vec3 patch0=vec3(-.6,.3,-10.6),pool=patch0-p;float away=dot(pool,pool);
    vec3 pane=patch0+sun*max(0.,(side*${n(window)}-patch0.x)/(abs(sun.x)<1e-3?1e-3:sun.x));
    float lands=step(.03,sun.y)*arched(vec2(pane.z-${n(middle)},pane.y),.3);
    e+=vec3(.01,.009,.007)+lands*vec3(.62,.55,.43)*max(0.,(dot(n,pool)*inversesqrt(away+.01)+.25)/1.25)/(1.6+away);
  #endif
  // Reflections: each opening is traced along the mirrored ray.
  vec3 r=reflect(-eye,n);
  float shine=0.,blur=.04+gloss*1.25;
  if(abs(r.x)>1e-3){
    float t=(sign(r.x)*${n(window)}-p.x)/r.x;vec3 q=p+r*t;
    shine+=1.9*arched(vec2(q.z-${n(middle)},q.y),blur*max(.25,t*.45))/(1.+gloss*gloss*9.);
  }
  if(r.z<-1e-3){
    float t=(${n(V.back)}-p.z)/r.z;vec3 q=p+r*t;float b=blur*max(.25,t*.45);
    vec2 w=vec2(abs(abs(q.x)-${n(V.clere.pitch)}*step(${n(V.clere.pitch / 2)},abs(q.x))),q.y);
    shine+=1.3*smoothstep(-b,b,${n(V.clere.half)}-w.x)*smoothstep(-b,b,w.y-${n(V.clere.sill)})*smoothstep(-b,b,${n(V.clere.head)}-w.y)/(1.+gloss*gloss*9.);
  }
  if(r.z>1e-3){
    float t=(${n(V.door.back)}-p.z)/r.z;vec3 q=p+r*t;float b=blur*max(.25,t*.45);
    shine+=1.6*ajar*smoothstep(-b,b,${n(V.door.half)}-abs(q.x))*smoothstep(-b,b,${n(V.door.top)}-q.y)*smoothstep(-b,b,q.y)/(1.+gloss*gloss*9.);
  }
  shine*=1.-hidden;
  float room=(.06+.02*r.y)*(1.-.8*hidden);
  float edge=pow(1.-max(0.,dot(eye,n)),5.);
  vec3 f0=mix(vec3(.04),albedo,metal);
  vec3 f=f0+(max(vec3(1.-gloss),f0)-f0)*edge;
  return albedo*(1.-metal)*(e+beam)+f*(shine*sky+vec3(room)*vec3(1.,.96,.9)+beam*.35*metal)+emitted;
}
`
type Patch = { map: string; pars?: string }
export const hallPatches: Record<HallFinish, Patch> = {
  plaster: {
    map: `
    float broad=texture2D(weather,vPlan*.17).r-.35;
    diffuseColor.rgb*=1.-.2*broad+.5*(texture2D(grain,vPlan*.37).g-.245)+.28*(texture2D(grain,vPlan*1.9).g-.245);gloss=.85;`,
  },
  // Costantini's branches, beaten in silver over white. Below 36 the chart is
  // the place on the sheet, above it repeats the open foliage.
  frieze: {
    map: `
    // The sheet is a square of charts above an endless piece of open foliage.
    const vec2 sheet=vec2(1.,2./3.);
    vec2 q=1.-(1.-vPlan/32.)*sheet;
    vec2 gx=dFdx(q),gy=dFdy(q);
    if(vPlan.y>36.){
      vec2 m=vec2(vPlan.x,vPlan.y-42.)/vec2(7.5,3.75);
      q=vec2(fract(m.x),mix(.0005,.3328,fract(m.y)));
      gx=dFdx(m)*vec2(1.,1./3.);gy=dFdy(m)*vec2(1.,1./3.);
    }
    vec3 leaf=textureGrad(painted,q,gx,gy).rgb;
    float light=dot(leaf,vec3(.3,.6,.1)),chroma=max(leaf.r,max(leaf.g,leaf.b))-min(leaf.r,min(leaf.g,leaf.b));
    float foil=smoothstep(.5,.85,light)*(1.-smoothstep(.08,.2,chroma));
    leaf=mix(vec3(light)*vec3(1.,.995,.97),leaf,smoothstep(.1,.28,chroma/(light+.06)));
    diffuseColor.rgb*=pow(leaf*1.2,vec3(.92))*vec3(1.01,1.,.975);
    gloss=mix(.8,.42,foil);metal=.15*foil;
    raise=light;`,
  },
  carrara: {
    map: `
    vec2 q=vPlan+.35*vec2(texture2D(weather,vPlan*.21).r,texture2D(weather,vPlan*.19+.4).r);
    float vein=abs(texture2D(weather,q*vec2(.31,.47)).r-.42);
    float cloud=texture2D(weather,q*.13+.2).r-.35;
    diffuseColor.rgb*=1.-.2*smoothstep(.05,0.,vein)-.13*cloud;gloss=.34;`,
  },
  // Yellow marble of Siena with violet brown veins.
  sienna: {
    map: `
    vec2 q=vPlan+.5*vec2(texture2D(weather,vPlan*.33).r,texture2D(weather,vPlan*.29+.3).r);
    float vein=abs(texture2D(weather,q*vec2(.63,.81)).r-.4),fine=abs(texture2D(weather,q*vec2(1.7,2.3)).r-.45);
    float cloud=texture2D(weather,q*.4+.6).r;
    diffuseColor.rgb*=mix(vec3(1.04,1.02,.98),vec3(.84,.74,.6),smoothstep(.25,.65,cloud));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.15,.12),.62*smoothstep(.055,0.,vein)+.3*smoothstep(.03,0.,fine));gloss=.2;`,
  },
  inlay: {
    map: `
    float cloud=texture2D(weather,vPlan*2.3).r-.35;
    diffuseColor.rgb*=1.+.5*cloud;gloss=.22;`,
  },
  // Thin Roman bricks under gold leaf.
  gilded: {
    map: `
    vec2 bed=vPlan/vec2(.34,.048);float row=floor(bed.y);bed.x+=.5*mod(row,2.)+.3*hash21(vec2(row,2.));
    vec2 cell=vec2(floor(bed.x),row),part=fract(bed),fw=max(fwidth(vPlan/vec2(.34,.048)),vec2(1e-5));
    float far=smoothstep(.3,.9,max(fw.x,fw.y));
    vec2 near=min(part,1.-part)*vec2(.34,.048),fm=fw*vec2(.34,.048);
    vec2 cut=smoothstep(vec2(.003)-fm*.5,vec2(.003)+fm*.5,near);
    float face=mix(cut.x*cut.y,.85,far),tone=mix(hash21(cell+9.),.5,far);
    diffuseColor.rgb*=mix(vec3(.12,.09,.06),mix(vec3(.34,.29,.225),vec3(.55,.475,.375),tone),face);
    gloss=.42;metal=.35*face;`,
  },
  voussoir: {
    map: `
    diffuseColor.rgb*=vec3(.86,.82,.73)*(1.+1.2*(texture2D(grain,vPlan*3.).g-.245));gloss=.45;metal=.08;`,
  },
  // Small glazed tiles by Chini, laid on the diagonal in four quiet tones.
  tiles: {
    map: `
    vec2 q=vec2(vPlan.x+vPlan.y,vPlan.x-vPlan.y)*.7071/.084,cell=floor(q),part=fract(q),fw=max(fwidth(q),vec2(1e-5));
    float far=smoothstep(.35,1.1,max(fw.x,fw.y));
    vec2 near=min(part,1.-part);
    vec2 cut=smoothstep(vec2(.018)-fw*.5,vec2(.018)+fw*.5,near);
    float pick=hash21(cell);
    vec3 c=mod(cell.x+cell.y,2.)<.5?mix(vec3(.27,.255,.22),vec3(.35,.325,.275),pick):mix(vec3(.13,.137,.13),vec3(.2,.19,.165),pick);
    c=mix(c*(.92+.16*hash21(cell+5.)),vec3(.25,.24,.21),far);
    diffuseColor.rgb=c*mix(1.,mix(1.35,1.,cut.x*cut.y),1.-far)*(1.+.7*(texture2D(grain,vPlan*1.4).g-.245));
    gloss=.46+.1*hash21(cell+3.)*(1.-far);`,
  },
  // Milky painted glass, lit from inside.
  bowl: {
    map: `
    vec3 leaf=texture2D(painted,1.-(1.-vPlan/32.)*vec2(1.,2./3.)).rgb;
    leaf=mix(leaf,vec3(.92,.89,.8),.42);diffuseColor.rgb=leaf;emitted=leaf*leaf*vec3(1.,.93,.8)*.16;gloss=.12;`,
  },
  pool: {
    map: `
    float ripple=texture2D(weather,vPlan*.06).r-.35;
    diffuseColor.rgb*=.3+.2*ripple;gloss=.03;emitted=vec3(.055,.062,.05)*(1.+.8*ripple);`,
  },
  glaze: { map: 'gloss=.1;' },
  // Leaded glass. Pale quarries between dark cames, with a coloured border.
  glow: {
    map: `
    if(vPlan.y>18.){
      vec2 m=vec2(vPlan.x,vPlan.y-20.),size=vec2(.155,.235),bed=m/size;
      float row=floor(bed.y);bed.x+=.5*mod(row,2.);
      vec2 part=fract(bed),fw=max(fwidth(m),vec2(1e-5)),near=min(part,1.-part)*size;
      vec2 cut=smoothstep(vec2(.005)-fw*.6,vec2(.005)+fw*.6,near);
      float far=smoothstep(.02,.09,max(fw.x,fw.y)),tone=hash21(vec2(floor(bed.x),row));
      vec3 glass=tone<.55?vec3(.96,.93,.8):tone<.8?vec3(.93,.82,.55):tone<.93?vec3(.72,.84,.74):vec3(.86,.6,.38);
      glass=mix(glass,vec3(.92,.86,.7),far);
      emitted=diffuseColor.rgb*glass*mix(cut.x*cut.y,.88,far)*(1.15+.3*texture2D(weather,m*.4).r);
      diffuseColor.rgb=vec3(.05);gloss=.15;
    }else emitted=diffuseColor.rgb*1.6;`,
  },
  olive: {
    map: `
    float ring=texture2D(weather,vec2(vPlan.x*2.7,vPlan.y*.35)).r;
    diffuseColor.rgb*=.72+.75*ring;gloss=.3;`,
  },
  velvet: { map: 'gloss=.95;diffuseColor.rgb*=.8+.5*texture2D(weather,vPlan*.8).r;' },
  patina: { map: 'gloss=.4;metal=.55;diffuseColor.rgb*=.75+.6*texture2D(weather,vPlan*2.1).r;' },
  silver: { map: 'gloss=.5;metal=.5;' },
  gold: { map: 'gloss=.28;metal=.9;diffuseColor.rgb*=vec3(.86,.62,.28);' },
}
