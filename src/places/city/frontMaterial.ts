import * as T from 'three'
import { distantAir, pulseGLSL } from './haze.ts'
import { Skin } from './streetFront.ts'
import { siteOf } from '../../renderer/site.ts'

// Paints the fronts of streetFront.ts. Every point knows how deep it stands in
// its opening and how far below which ledge, so sun and sky are worked out for
// it exactly, finer than any shadow map at this distance.
const vertex = `
attribute vec2 run; attribute vec4 cell, lid, kind;
varying vec2 vRun, vLid; varying vec4 vCell; varying vec3 vPlace; varying vec2 vGrain; flat varying vec4 vKind; flat varying vec2 vAlong;
`
const place = `
  vRun=run*.01; vLid=lid.xy*.01; vCell=cell*.01; vKind=kind; ${siteOf('vPlace')}
  float turnedBy=lid.z/5000.;
  vAlong=vec2(cos(turnedBy),sin(turnedBy));
  // Stone runs along each face, round corners and over the tops of ledges.
  vec2 faceway=abs(dot(normal.xz,vAlong))>.7 ? vec2(-vAlong.y,vAlong.x) : vAlong;
  vGrain=vec2(dot(vPlace.xz,faceway),abs(normal.y)>.7 ? dot(vPlace.xz,vec2(-vAlong.y,vAlong.x)) : vPlace.y);
`
const pars = `
varying vec2 vRun, vLid; varying vec4 vCell; varying vec3 vPlace; varying vec2 vGrain; flat varying vec4 vKind; flat varying vec2 vAlong;
float sunOpen=1., skyOpen=1., gloss=0.; vec3 tiltBy=vec3(0.);
`
const is = (skin: number) => `skin==${skin}`
const colour = `
  int skin=int(vKind.x+.5);
  float id=vKind.z/255., flag=vKind.w;
  float plaster=step(127.5,vKind.y), tone=(vKind.y-128.*plaster)/100.;
  float u=vRun.x, y=vRun.y;
  float du=max(length(vec2(dFdx(u),dFdy(u))),.0004), dy=max(length(vec2(dFdx(y),dFdy(y))),.0004);
  vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz), along=normalize((viewMatrix*vec4(vAlong.x,0.,vAlong.y,0.)).xyz), outward=cross(along,up);
  // Where a ray to the sun leaves the opening, and whether a ledge meets it.
  #if NUM_DIR_LIGHTS>0
  vec3 toSun=directionalLights[0].direction;
  #else
  vec3 toSun=outward;
  #endif
  vec3 ray=vec3(dot(toSun,along),dot(toSun,up),dot(toSun,outward));
  float soften=.02;
  if(vCell.w>.005) {
    if(ray.z<=.02) sunOpen=0.;
    else {
      vec2 go=ray.xy/ray.z*vCell.w;
      vec3 left=vec3(vCell.x+go.x,vCell.y-go.x,vCell.z-go.y);
      sunOpen=smoothstep(-soften,soften,min(left.x,min(left.y,left.z)));
    }
    float close=min(vCell.x,vCell.y), deep=vCell.w;
    if(${is(Skin.glass)}||${is(Skin.wood)}) skyOpen*=mix(.42,1.,smoothstep(0.,1.6*deep,close))*mix(.40,1.,smoothstep(0.,2.4*deep,vCell.z));
    else skyOpen*=mix(1.,.5,min(deep*3.,1.));
  }
  if(vLid.y>.005) {
    float below=vLid.x/vLid.y;
    if(ray.z>.02) sunOpen*=smoothstep(-soften,soften,vLid.x-vLid.y*ray.y/ray.z);
    skyOpen*=1.-.62*exp(-1.15*max(below,0.));
  }
  // The street itself hides part of the sky from the lower floors.
  float height=max(vPlace.y,0.);
  skyOpen*=.78+.22*smoothstep(0.,14.,height);

  float grime=noise2(vPlace.xz*.35+vec2(vPlace.y*.13,id*70.))*.6+noise2(vGrain*vec2(1.9,.7))*.4;
  float streak=noise2(vGrain*vec2(3.1,.16))*.6+noise2(vGrain*vec2(9.,.35))*.4;
  // Limestone darkened by coal smoke, washed pale where the rain runs.
  vec3 lime=mix(vec3(.395,.362,.302),vec3(.365,.348,.308),hash1(id*37.))*tone;
  vec3 lit=mix(lime,vec3(.53,.51,.465)*tone,plaster);
  vec3 tint=lit;
  float near=1.-smoothstep(6.,34.,length(vViewPosition));
  if(${is(Skin.wall)}||${is(Skin.trim)}) {
    float s=vGrain.x, t=vGrain.y;
    float ds=max(length(vec2(dFdx(s),dFdy(s))),.0004), dt=max(length(vec2(dFdx(t),dFdy(t))),.0004);
    float under=exp(-max(vLid.x,0.)*1.1)*step(.005,vLid.y);
    tint*=.80+.34*grime;
    tint*=mix(vec3(1.),vec3(.60,.61,.64),smoothstep(.40,.85,streak)*(.35+.65*under)*(1.-.6*plaster));
    tint*=1.-.24*under*(1.-plaster);
    if(${is(Skin.wall)} && flag>1.5) {
      // Brick, 22 cm long in courses of 7 cm, with pale joints that melt into it far off.
      float row=floor(t/.07), shift=.5*mod(row,2.);
      vec3 clay=mix(vec3(.29,.125,.078),vec3(.38,.18,.112),hash2(vec2(floor(s/.22+shift),row)))*(.80+.30*grime);
      float seam=max(train(t/.07,0.,.13,dt/.07),train(s/.22+shift,0.,.045,ds/.22));
      tint=mix(clay,vec3(.36,.33,.28),.62*seam)*mix(1.,.72,smoothstep(.40,.85,streak)*(.35+.65*under))*(1.-.24*under);
    } else if(${is(Skin.wall)} && plaster<.5) {
      // Coursed blocks, or deep channels on the lower wall.
      bool channelled=flag>.5;
      float rise=channelled ? .46 : .40, length_=channelled ? 1.15 : .92, joint=channelled ? .034 : .008;
      float row=floor(t/rise), shift=.5*mod(row,2.);
      vec2 block=vec2(floor(s/length_+shift),row);
      tint*=.935+.13*hash2(block+id*31.);
      tint*=mix(vec3(1.),vec3(1.03,1.,.95),hash2(block*1.7+3.));
      float line=train(t/rise,0.,joint/rise,dt/rise), cross_=train(s/length_+shift,0.,joint/length_,ds/length_);
      // The level channels are cut deep, the upright joints only scored.
      if(channelled) {
        cross_*=.3;
        tint*=mix(vec3(1.),vec3(.40,.40,.41),max(line,cross_));
        tint*=1.+.22*train(t/rise,-.02/rise+1.,1.,dt/rise);
        skyOpen*=1.-.4*max(line,cross_);
      } else tint*=1.-.38*max(line,.7*cross_);
    }
    // Grain and pits, only where someone can stand near enough.
    if(near>0.) {
      float g=noise2(vec2(s,t)*31.)*.5+noise2(vec2(s,t)*83.)*.5;
      tint*=mix(1.,.86+.28*g,near);
      tint*=1.-near*.30*smoothstep(.86,.97,noise2(mat2(.8,.6,-.6,.8)*vec2(s,t)*19.)*.6+.4*noise2(mat2(.6,-.8,.8,.6)*vec2(s,t)*43.));
    }
    // Splash and dust at the foot.
    tint*=1.-.38*(1.-smoothstep(.05,1.2,t))*(1.-.4*grime);
  } else if(${is(Skin.glass)}) {
    float W=vCell.x+vCell.y, H=y+vCell.z;
    float arch=step(.5,flag);
    // Behind the glass: a dim room, with curtains a hand's breadth from it.
    vec3 look=normalize(vViewPosition);
    vec2 slide=vec2(dot(look,along),dot(look,up))/max(dot(look,outward),.15)*.14;
    vec2 q=vec2(u,y)-slide;
    float pick=hash1(id*91.7), half_=abs(q.x/W-.5)*2.;
    vec3 room=mix(vec3(.013,.014,.015),vec3(.034,.032,.028),hash1(id*9.));
    room*=.6+.8*smoothstep(H,.2*H,q.y);
    // Net over the whole window, looped drapes at the sides, or bare glass.
    float folds=.86+.14*sin(q.x*71.+5.*noise2(vec2(q.x*5.,q.y*.5+id*50.)));
    float net=step(.38,pick)*(.55+.35*hash1(id*17.));
    float drape=smoothstep(0.,.06,half_-mix(.42,.86,smoothstep(0.,1.,abs(q.y/H-.35)*1.6))-.12*hash1(id*5.))*step(.2,hash1(id*41.));
    room=mix(room,vec3(.25,.245,.225)*folds,net);
    room=mix(room,vec3(.27,.26,.23)*folds,drape);
    // Two leaves with their bars, all filtered to the size of a pixel.
    float edge=.055, mid=.5*W;
    float bars=0.;
    bars=max(bars,1.-pulse(u,edge,W-edge,du)*pulse(y,edge,H-edge*.9,dy));
    bars=max(bars,pulse(u,mid-.05,mid+.05,du));
    float light=H>2.9 ? H-.78 : H;
    if(H>2.9) bars=max(bars,pulse(y,light-.05,light+.05,dy));
    float panes=H>1.9 ? 4. : H>1.2 ? 3. : 2.;
    float each=light/panes;
    if(W>.7) bars=max(bars,train(y/each,-.016/each+1.,1.,dy/each)+train(y/each,0.,.016/each,dy/each));
    float solid=H>2.5 ? pulse(y,0.,.42,dy) : 0.;
    bars=min(1.,max(bars,solid));
    vec3 paint=mix(vec3(.36,.345,.30),vec3(.25,.235,.205),hash1(floor(id*7.)*3.1))*(.85+.2*grime);
    // The bars stand proud of the glass, so each has a dark side.
    paint*=1.-.35*(pulse(u,mid-.006,mid+.006,du)+solid*(pulse(y,.09,.12,dy)+pulse(y,.34,.37,dy)));
    tint=mix(room,paint,bars);
    gloss=1.-bars;
    // Old panes are never quite flat, and no two hang alike.
    vec2 pane=vec2(step(mid,u),floor(y/each));
    vec2 wave=vec2(hash2(pane+id*63.),hash2(pane+id*29.+7.))-.5;
    wave=wave*.030+.020*(vec2(noise2(vec2(u,y)*3.+id*40.),noise2(vec2(y,u)*3.+id*20.))-.5);
    tiltBy=(along*wave.x+up*wave.y)*gloss;
  } else if(${is(Skin.wood)}) {
    // A carriage door of two leaves with raised panels.
    float W=vCell.x+vCell.y, H=y+vCell.z, half_=abs(u-.5*W);
    float hue=hash1(id*61.);
    vec3 wood=hue<.4 ? vec3(.018,.036,.026) : hue<.7 ? vec3(.052,.026,.016) : vec3(.020,.022,.024);
    float leaf=.5*W, a=.13;
    float panel=pulse(half_,a,leaf-a,du)*(pulse(y,.25,.95,dy)+pulse(y,1.12,2.3,dy));
    float rim=pulse(half_,a-.02,a+.02,du)+pulse(half_,leaf-a-.02,leaf-a+.02,du);
    tint=wood*(.8+.35*grime)*(1.+.35*panel)*(1.-.5*clamp(rim,0.,1.)*step(.2,y)*step(y,2.35));
    tint*=1.-.6*pulse(half_,0.,.008,du)-.4*(pulse(y,.23,.27,dy)+pulse(y,.93,.97,dy)+pulse(y,1.1,1.14,dy)+pulse(y,2.28,2.32,dy));
    float fan=pulse(y,2.5,H-.08,dy)*pulse(half_,0.,leaf-.08,du);
    float ribs=train(u/.32,0.,.08,du/.32);
    tint=mix(tint,vec3(.016,.018,.02),fan*(1.-ribs));
    gloss=mix(.35,1.,fan*(1.-ribs));
  } else if(${is(Skin.louvre)}) {
    vec3 paint=mix(vec3(.42,.41,.37),vec3(.27,.30,.28),hash1(id*5.));
    float slat=train(y/.055,0.,.42,dy/.055);
    tint=paint*(.8+.3*grime)*(1.-.45*slat);
  } else if(${is(Skin.cloth)}) {
    // Unbleached canvas, sunlit from the street and glowing on its back.
    float hang=noise2(vec2(u*2.3+id*40.,y*.5))*.6+noise2(vec2(u*7.,y*.9+id*9.))*.4;
    tint=mix(vec3(.50,.485,.44),vec3(.53,.505,.44),hash1(id*13.))*(.86+.2*hang);
    tint*=1.-.12*pulse(fract(u/.62)*.62,0.,.012,du);
    // It hangs in soft upright folds, in the shade of the lintel at its head.
    tint*=.80+.30*noise2(vec2(u*4.+id*70.,y*.35))+.06*sin(u*23.+3.*noise2(vec2(u,y)+id*9.));
    tint*=.62+.38*smoothstep(0.,.45,y);
    tint*=1.-.10*grime;
    if(flag>.5) tint*=.62;
  } else if(${is(Skin.zinc)}) {
    tint=mix(vec3(.150,.156,.162),vec3(.225,.23,.235),hash1(id*19.))*(.75+.45*grime);
    gloss=.15;
  } else if(${is(Skin.slate)}) {
    tint=vec3(.075,.082,.094)*(.75+.5*grime)*(1.-.3*train(y/.22,0.,.1,dy/.22));
    gloss=.2;
  } else if(${is(Skin.canopy)}) {
    float ribs=max(train(u/.55,0.,.07,du/.55),train(y/.9,0.,.05,dy/.9));
    tint=mix(vec3(.085,.10,.10)*(.7+.6*grime),vec3(.022,.026,.025),ribs);
    gloss=.75*(1.-ribs);
  } else tint=vec3(.03,.031,.03);
  diffuseColor.rgb=tint;
`

function outfit(name: string, body: string) {
  const mat = new T.MeshStandardMaterial({ roughness: 0.92 })
  mat.name = name
  mat.customProgramCacheKey = () => name
  // As in houses.ts: nothing is stored for the city.
  mat.defines = { ...mat.defines, FINE_NONE: '' }
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      vertex + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + place)
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', pars + pulseGLSL + 'void main() {')
      .replace('#include <color_fragment>', body)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.93,.06,gloss);')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+tiltBy);')
      .replace(
        '#include <lights_fragment_end>',
        '#include <lights_fragment_end>\n reflectedLight.directDiffuse*=sunOpen; reflectedLight.directSpecular*=sunOpen;',
      )
      .replace(
        '#include <aomap_fragment>',
        '#include <aomap_fragment>\n reflectedLight.indirectDiffuse*=skyOpen; reflectedLight.indirectSpecular*=mix(skyOpen,1.,.6*gloss);',
      )
      .replace('#include <opaque_fragment>', distantAir())
  }
  return mat
}
export const frontMaterial = () => outfit('House fronts', colour)

// Wrought iron as one flat sheet. The share of each pixel that the bars fill
// goes to the samples of the pixel, so thin bars neither crawl nor vanish.
const bars = `
  float u=vRun.x, y=vRun.y, W=vCell.x, H=vCell.y, style=vKind.w;
  float du=max(length(vec2(dFdx(u),dFdy(u))),.0004), dy=max(length(vec2(dFdx(y),dFdy(y))),.0004);
  // The points of a fence stand above its upper bar.
  float top_=H-.2*step(3.5,style);
  float full=max(pulse(y,top_-.055,top_,dy),pulse(y,.05,.085,dy));
  full=max(full,pulse(y,top_-.20,top_-.175,dy));
  full=max(full,max(pulse(u,0.,.035,du),pulse(u,W-.035,W,du))*step(y,top_));
  if(style>2.5 && style<3.5) full=max(full,train(y/.85,.0,.03/.85,dy/.85));
  float n=max(1.,floor(W/.13+.5)), step_=W/n;
  full=max(full,train(u/step_+.5,.5-.014/step_,.5+.014/step_,du/step_)*pulse(y,.05,H,dy));
  if(style<1.5) {
    // Rings in the upper band and scrolls between the bars below it.
    vec2 c=vec2((fract(u/step_)-.5)*step_,y-(H-.11));
    float w=max(du,dy);
    float ring=clamp((.015+.5*w-abs(length(c)-.045))/w,0.,1.)*min(1.,.030/w);
    full=max(full,ring);
    float two=2.*step_;
    vec2 e=vec2((fract(u/two)-.5)*two,y-.34);
    float scroll=clamp((.018+.5*w-abs(length(e*vec2(1.,.62))-.085))/w,0.,1.)*min(1.,.036/w);
    e.y-=.27;
    float small=clamp((.016+.5*w-abs(length(e)-.055))/w,0.,1.)*min(1.,.032/w);
    full=max(full,max(scroll,small)*(style>.5 ? 1. : .8));
  }
  diffuseColor=vec4(vec3(.024,.026,.025),clamp(full,0.,1.));
`
export function railMaterial() {
  const mat = outfit('House balconies', bars)
  mat.side = T.DoubleSide
  mat.alphaToCoverage = true
  return mat
}
