import * as T from 'three'
import { Part } from './blockShape.ts'
import { distantAir, pulseGLSL } from './haze.ts'

// Instance `lot`: bays, eaves in metres, seed, street faces. The bits of the
// last mark a street on the left (1), right (2) and rear (4).
const vertex = `
attribute vec3 lift; attribute vec2 part; attribute vec4 lot;
// Seeds must reach every pixel unchanged. Interpolation error alone would
// speckle the hashes drawn from them.
varying vec2 vFace; flat varying vec4 vLot; flat varying vec3 vPart;
flat varying float vWide;
`
const place = `
  float wide=length(instanceMatrix[0].xyz), deep=length(instanceMatrix[2].xyz);
  float floors=max(1.,floor((lot.y-4.4)/3.05));
  float storey=(lot.y-4.4)/floors;
  transformed.y+=lift.x==1. ? lot.y : lift.x>1. ? min(4.4+(lift.x-2.)*storey,lot.y-.5) : 0.;
  float bay=wide/lot.x;
  vec2 local=vec2(transformed.x*wide,transformed.z*deep)+lift.yz;
  if(part.y>=0.) {
    local.x+=(part.y+.5)*bay-.5*wide;
    // Retire surplus dormers, and all of them on the plainer houses.
    if(part.y>=lot.x || fract(lot.z*13.7)<.14) { local=vec2(0.); transformed.y=lot.y; }
  }
  transformed.xz=local/vec2(wide,deep);
  bool across=part.x==float(${Part.party}) && abs(normal.x)>.5;
  vFace=vec2(across ? local.y*sign(-normal.x)+.5*deep : local.x*(normal.z<-.5?-1.:1.)+.5*wide, transformed.y);
  if(part.x==float(${Part.dormer})) vFace.x=lift.y;
  if(part.x==float(${Part.stack})||part.x==float(${Part.pot})) vFace.x=local.x+local.y;
  float street=0.;
  if(part.x==float(${Part.front})) street=1.;
  if(part.x==float(${Part.rear})) street=lot.w>=4. ? 1. : .5;
  if(across) street=(normal.x<0. ? mod(lot.w,2.) : mod(floor(lot.w*.5),2.));
  vWide=across ? deep : wide;
  vLot=vec4(across ? max(2.,floor(deep/2.9)) : lot.x,lot.yz,storey);
  vPart=vec3(part.x,street,abs(normal.z)>.5||across?1.:0.);
`
const colour = `
  float seed=vLot.z, eaves=vLot.y, storey=vLot.w, kind=floor(vPart.x+.5);
  float u=vFace.x, y=vFace.y;
  float du=max(length(vec2(dFdx(u),dFdy(u))),.0005), dy=max(length(vec2(dFdx(y),dFdy(y))),.0005);
  float gloss=0.;
  // Limestone darkened by sixty years of coal smoke, cleaner on some fronts.
  // Postcard 696 prints the whole left bank well below the pavilions in tone.
  float soot=hash1(seed*91.7);
  vec3 lime=mix(vec3(.27,.24,.195),vec3(.46,.405,.32),soot)*mix(vec3(.96,1.,1.05),vec3(1.05,1.,.92),hash1(seed*37.));
  float grime=noise2(vec2(u*.35+seed*77.,y*.13))*.6+noise2(vec2(u*1.9,y*.7)+seed*31.)*.4;
  lime*=.80+.36*grime;
  vec3 tint=lime;
  if(kind<=float(${Part.party}) && vPart.y>0. && y<eaves+.01) {
    float bay=vWide/vLot.x, w=du/bay;
    float cell=u/bay, column=floor(cell);
    float level=(y-4.4)/storey, row=floor(level), wy=dy/storey;
    bool plain=vPart.y<.75;
    float id=hash2(vec2(column+seed*57.,row));
    if(level>=0.) {
      float up=fract(level);
      float tall=plain ? .56 : mix(.74,.62,clamp(row/5.,0.,1.));
      float half_=.5*(plain ? .92 : 1.16)/bay;
      float open=train(cell,.5-half_,.5+half_,w)*train(level,.05,.05+tall,wy);
      float frame=train(cell,.5-half_-.16/bay,.5+half_+.16/bay,w)*train(level,.02,.05+tall+.075,wy);
      float lintel=train(cell,.5-half_-.26/bay,.5+half_+.26/bay,w)*train(level,.05+tall+.075,.05+tall+.13,wy);
      // Bedding joints, string courses and the shade beneath each projection.
      float joint=train(y/.46,0.,.05,dy/.46);
      tint*=1.-.20*joint;
      if(!plain) {
        float course=train(level,.955,1.,wy);
        tint*=1.+.13*course+.10*lintel;
        tint*=1.-.32*train(level,.90,.955,wy);
        tint*=1.-.38*train(cell,.5-half_-.26/bay,.5+half_+.26/bay,w)*train(level,.05+tall+.045,.05+tall+.075,wy);
        tint=mix(tint,tint*1.10,frame-open*frame);
        // Paired pilasters at the ends of wider houses.
        float margin=pulse(u,.0,.55,du)+pulse(u,vWide-.55,vWide,du);
        tint*=1.+.08*margin;
      }
      // Rain washes soot down from the sills.
      tint*=1.-.17*(1.-open)*train(cell,.5-half_,.5+half_,w)*(1.-up)*step(.7,1.-up+.3*id);
      // Glass set back in the wall. Its head and one jamb stay in shadow.
      vec3 room=mix(vec3(.018,.021,.024),vec3(.05,.052,.05),hash1(id*9.));
      float lace=smoothstep(.35,.6,id)*(.35+.4*hash1(id*41.));
      room=mix(room,vec3(.40,.385,.34),lace*(.55+.45*smoothstep(.1,.6,abs(fract(cell)-.5)*bay)));
      float bars=train(cell,.5-.035/bay,.5+.035/bay,w)+train(cell,.5-half_,.5-half_+.07/bay,w)+train(cell,.5+half_-.07/bay,.5+half_,w);
      bars+=train((up-.05)/tall*3.,.0,.07,dy/storey/tall*3.);
      room=mix(room,vec3(.42,.41,.37),clamp(bars,0.,1.)*.85);
      float reveal=1.-.72*train(level,.05+tall-.075,.05+tall,wy)-.45*train(cell,.5-half_,.5-half_+.13/bay,w);
      room*=max(.12,reveal);
      tint=mix(tint,room,open);
      gloss=open*(1.-clamp(bars,0.,1.));
      // Louvred shutters folded against the wall, or half closed.
      if(hash1(seed*17.3)<.42) {
        float closed=step(.82,hash1(id*77.));
        float leaf=train(cell,.5-half_-.52/bay,.5-half_-.02/bay,w)+train(cell,.5+half_+.02/bay,.5+half_+.52/bay,w);
        leaf=mix(leaf,train(cell,.5-half_,.5+half_,w),closed)*train(level,.05,.05+tall,wy);
        vec3 paint=mix(vec3(.45,.44,.40),vec3(.30,.33,.31),hash1(seed*5.))*(.82+.18*train(y/.08,.3,1.,dy/.08));
        tint=mix(tint,paint,leaf);
        gloss*=1.-leaf;
      }
      // Cast iron guards. Continuous on the noble and top floors.
      if(!plain) {
        bool run=row==1. || row==4.;
        float along=run ? 1. : train(cell,.5-half_-.06/bay,.5+half_+.06/bay,w);
        float rail=train(level,.0,.30,wy)*along;
        float bars_=.34*train(y/storey,.0,1.,1.)+.5*train(u/.13,.0,.28,du/.13)+.8*train(level,.275,.30,wy);
        tint=mix(tint,vec3(.022,.023,.022),clamp(rail*min(bars_,1.),0.,1.));
        gloss*=1.-.6*rail;
      }
    } else {
      // Rusticated ground floor with shop fronts or carriage doors.
      float shop=step(.38,hash1(seed*23.1));
      float half_=.5*mix(1.7,bay*.86,shop)/bay;
      float head=mix(3.3,3.05,shop);
      float open=train(cell,.5-half_,.5+half_,w)*pulse(y,plain?.9:.12,head,dy);
      tint*=1.-.30*train(y/.5,0.,.09,dy/.5);
      vec3 wood=mix(vec3(.05,.035,.022),mix(vec3(.02,.05,.04),vec3(.09,.025,.018),hash1(seed*61.)),step(.45,hash1(seed*3.3)));
      float pane=train(cell,.5-half_*.86,.5+half_*.86,w)*pulse(y,.85,2.55,dy);
      vec3 front=mix(wood,vec3(.028,.03,.03),pane);
      front=mix(front,mix(wood*1.4,vec3(.38,.33,.22),.35),pulse(y,2.62,3.0,dy)*train(cell,.2,.8,w));
      tint=mix(tint,front,open);
      gloss=open*pane;
      // Street dirt and splash at the foot.
      tint*=1.-.35*(1.-smoothstep(.0,1.1,y));
    }
    // The cornice keeps rain off but holds a broad shadow.
    tint*=1.-.42*smoothstep(eaves-1.15,eaves-.5,y);
  } else if(kind==float(${Part.party})) {
    // Blind party wall in rendered rubble, with old flues showing through.
    tint=lime*vec3(.86,.84,.82)*(.75+.35*noise2(vec2(u*.8,y*.22)+seed*9.));
    tint*=1.-.22*train(u/1.7+hash1(seed),.0,.16,du/1.7);
  } else if(kind==float(${Part.slate})) {
    float course=train(y/.24,0.,.12,dy/.24);
    tint=mix(vec3(.060,.066,.078),vec3(.105,.112,.122),hash1(seed*7.7))*(.78+.4*grime)*(1.-.3*course);
    gloss=.22;
  } else if(kind==float(${Part.zinc})) {
    float seam=train(u/.66,0.,.07,du/.66);
    tint=mix(vec3(.16,.175,.19),vec3(.27,.285,.30),hash1(seed*19.))*(.75+.45*grime)*(1.-.28*seam);
    tint*=.93+.14*hash1(floor(u/.66)+seed*50.);
    gloss=.28;
  } else if(kind==float(${Part.stack})) {
    tint=mix(lime*.82,vec3(.27,.145,.095),step(.55,hash1(seed*29.)))*(.7+.4*grime);
    tint*=1.-.45*smoothstep(eaves+4.6,eaves+6.1,y);
  } else if(kind==float(${Part.pot})) {
    tint=vec3(.33,.15,.085)*(.6+.6*hash1(floor(vFace.x*3.)+seed*80.));
  } else if(kind==float(${Part.dormer})) {
    float pane=vPart.z*pulse(u,-.42,.42,du)*pulse(y-eaves,.55,2.1,dy);
    tint=mix(mix(vec3(.24,.25,.265),lime,step(.5,hash1(seed*43.))),vec3(.022,.026,.03),pane);
    tint=mix(tint,vec3(.4,.39,.36),pane*pulse(u,-.03,.03,du));
    gloss=pane;
  } else tint=lime*1.12;
  diffuseColor.rgb=tint;
`

export function houseMaterial() {
  const mat = new T.MeshStandardMaterial({ roughness: 0.92 })
  mat.name = 'Paris houses'
  mat.customProgramCacheKey = () => 'paris-houses'
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      vertex + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + place)
    s.fragmentShader =
      'varying vec2 vFace; flat varying vec4 vLot; flat varying vec3 vPart; flat varying float vWide;\n' +
      pulseGLSL +
      s.fragmentShader
        .replace('#include <color_fragment>', colour)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.93,.09,gloss);')
        .replace('#include <opaque_fragment>', distantAir())
  }
  return mat
}
