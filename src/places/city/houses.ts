import * as T from 'three'
import { Part } from './blockShape.ts'
import { distantAir, pulseGLSL } from './haze.ts'

// `face`: metres along the wall and the wall's length, in decimetres.
// `lot`: part, eaves in quarter metres, seed, marks. The marks hold twice the
// weight of a street front, then 8 for tiles and 16 for a merged far block.
const vertex = `
attribute vec2 face; attribute vec4 lot;
// Seeds must reach every pixel unchanged. Interpolation error alone would
// speckle the hashes drawn from them.
varying vec2 vFace, vPlan; varying float vRun; flat varying vec4 vLot; flat varying vec3 vPart;
flat varying float vWide, vMark;
`
const place = `
  float rise=position.y*.1, mark=lot.w;
  vWide=face.y*.1;
  float eavesAt=lot.y*.25;
  float floors=max(1.,floor((eavesAt-4.4)/3.05));
  vFace=vec2(face.x*.1,rise);
  if(lot.x==float(${Part.dormer})) vFace.x-=.5*vWide;
  vPlan=position.xz*.1;
  vRun=0.;
  // Roof slopes measure along the gutter and up from it.
  if(lot.x==float(${Part.slate})||lot.x==float(${Part.zinc})) {
    vec2 fall=length(normal.xz)>.05 ? normalize(normal.xz) : vec2(.6,-.8);
    vFace.x=dot(vPlan,vec2(-fall.y,fall.x));
    vRun=-dot(vPlan,fall);
  }
  vMark=floor(mark/8.);
  vLot=vec4(max(1.,floor(vWide/2.95+.5)),eavesAt,lot.z/255.,max(2.6,(eavesAt-4.4)/floors));
  vPart=vec3(lot.x,.5*mod(mark,8.),1.);
  if(lot.x==float(${Part.slate})||lot.x==float(${Part.zinc})) vPart.z=normal.y;
  if(lot.x==float(${Part.dormer})) vPart.z=mod(mark,8.)>0.?1.:0.;
`
const colour = `
  float seed=vLot.z, eaves=vLot.y, storey=vLot.w, kind=floor(vPart.x+.5);
  float u=vFace.x, y=vFace.y;
  float du=max(length(vec2(dFdx(u),dFdy(u))),.0005), dy=max(length(vec2(dFdx(y),dFdy(y))),.0005);
  float gloss=0.;
  // Limestone darkened by sixty years of coal smoke, cleaner on some fronts.
  // Postcard 696 prints the whole left bank well below the pavilions in tone.
  float soot=hash1(seed*91.7);
  vec3 tile=mix(vec3(.140,.078,.054),vec3(.205,.132,.095),hash1(seed*71.));
  vec3 lime=mix(vec3(.27,.24,.195),vec3(.46,.405,.32),soot)*mix(vec3(.96,1.,1.05),vec3(1.05,1.,.92),hash1(seed*37.));
  float grime=noise2(vec2(u*.35+seed*77.,y*.13))*.6+noise2(vec2(u*1.9,y*.7)+seed*31.)*.4;
  lime*=.80+.36*grime;
  vec3 tint=lime;
  // Courts are deep and narrow. Little sky reaches their lower floors.
  float court=kind==float(${Part.rear}) ? 1. : 0.;
  if(kind<=float(${Part.party}) && vPart.y>0. && y<eaves+.01 && vWide>1.9) {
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
      // Rusticated ground floor. One bay is the way into the house, and
      // each run of others is a shop, a cafe, or the windows of a flat.
      float place=floor(cell), pick=hash1(seed*91.+place*3.7);
      float gate=1.-step(.5,abs(place-floor(hash1(seed*37.)*max(1.,floor(vWide/bay)))));
      float trade=step(.55,hash1(seed*23.1))*(1.-gate);
      float half_=.5*mix(mix(1.25,2.5,gate),bay*.88,trade)/bay;
      float head=mix(mix(2.9,3.35,gate),3.12,trade);
      float foot=mix(mix(1.05,.02,gate),.02,trade);
      float across=(fract(cell)-.5)/half_;
      float open=train(cell,.5-half_,.5+half_,w)*pulse(y,foot,head,dy);
      tint*=1.-.30*train(y/.5,0.,.09,dy/.5);
      tint*=1.+.12*train(cell,.5-half_-.14/bay,.5+half_+.14/bay,w)*pulse(y,foot-.1,head+.18,dy)*(1.-open);
      // Painted joinery: near black, bottle green, oxblood, navy, or oak.
      float hue=hash1(seed*61.+floor(place*.5)*trade);
      vec3 wood=hue<.24 ? vec3(.018,.019,.018) : hue<.46 ? vec3(.018,.040,.029) : hue<.66 ? vec3(.062,.021,.016)
        : hue<.80 ? vec3(.020,.030,.062) : hue<.92 ? vec3(.105,.062,.030) : vec3(.33,.30,.23);
      wood*=.85+.3*grime;
      float wa=du/bay/half_;
      // Shops: panelled stall riser, plate glass, a glazed door, a name board.
      float door=train(across*.5+.5,.36,.64,wa*.5)*step(.45,pick);
      float glass=train(across*.5+.5,.05,.95,wa*.5)*pulse(y,mix(.72,.42,door),2.5,dy);
      glass*=1.-.9*(pulse(across,-.30,-.26,wa)+pulse(across,.26,.30,wa))*step(.45,pick);
      glass*=1.-.8*pulse(y,2.06,2.13,dy);
      float shelf=noise2(vec2(u*2.1+seed*50.,y*3.3));
      vec3 stock=mix(vec3(.020,.022,.023),mix(vec3(.17,.13,.085),vec3(.19,.19,.17),hash1(floor(u*1.7)+seed)),
        smoothstep(.45,.8,shelf)*(1.-smoothstep(1.2,2.,y))*.8);
      stock=mix(stock,vec3(.36,.34,.29),step(.72,hash1(seed*13.))*pulse(y,.7,1.35,dy)*.8);
      vec3 front=mix(wood,stock,glass);
      front*=1.-.35*(pulse(y,.60,.66,dy)+pulse(y,.16,.2,dy));
      // Gilt letters on the board stay a broken line at this distance.
      float word=train(u/.19,.18,.74,du/.19)*step(.16,hash1(floor(u/.19)+seed*9.))*pulse(abs(across),-1.,.62,wa)*(.6+.4*hash1(floor(u/.19)*3.1+floor(y/.08)));
      front=mix(front,mix(vec3(.42,.32,.15),vec3(.44,.42,.36),step(.5,pick)),word*pulse(y,2.74,2.93,dy)*.7);
      // Some roll their striped blind part of the way down.
      float blind=step(.70,hash1(seed*47.+place))*pulse(y,2.05,2.62,dy);
      vec3 cloth=mix(vec3(.33,.30,.235),hue<.5 ? vec3(.115,.050,.038) : vec3(.10,.125,.10),train(u/.42,0.,.5,du/.42)*step(.4,hash1(seed*29.)));
      front=mix(front,cloth*(.72+.28*smoothstep(2.05,2.6,y)),blind);
      // The house door: two leaves with raised panels under a fanlight.
      float leaf=abs(across);
      vec3 gates=wood*(1.-.45*(pulse(leaf,.0,.03,wa)+pulse(leaf,.16,.20,wa)+pulse(leaf,.80,.84,wa)))
        *(1.-.4*(pulse(y,1.02,1.08,dy)+pulse(y,2.36,2.44,dy)));
      gates=mix(gates,vec3(.03,.035,.037),pulse(y,2.52,3.2,dy)*(1.-.8*train(across*3.,.0,.10,wa*3.)));
      // Ground floor flats keep curtains and a barred window.
      float bars_=train(across*2.5+.5,.0,.1,wa*2.5)+pulse(y,1.85,1.92,dy);
      vec3 flat_=mix(mix(vec3(.03,.034,.036),vec3(.36,.34,.29),.75*step(.4,pick)),vec3(.40,.38,.33),min(1.,bars_));
      front=mix(mix(flat_,gates,gate),front,trade);
      if(plain) front=mix(wood,vec3(.03,.033,.035),train(across*.5+.5,.08,.92,wa*.5)*pulse(y,1.,2.7,dy));
      // The opening is set back, so its head lies in shadow.
      front*=1.-.55*pulse(y,head-.16,head,dy);
      tint=mix(tint,front,open);
      gloss=open*glass*trade*(1.-blind);
      // Street dirt and splash at the foot.
      tint*=1.-.35*(1.-smoothstep(.0,1.1,y));
    }
    // The cornice keeps rain off but holds a broad shadow.
    tint*=1.-.42*smoothstep(eaves-1.15,eaves-.5,y);
  } else if(kind==float(${Part.party})) {
    // Blind party wall in rendered rubble: plaster of two or three campaigns, runs of
    // rain from the top, and soot that comes through where the flues climb inside.
    float broad=noise2(vec2(u*.23,y*.16)+seed*9.), rough=noise2(vec2(u*1.6,y*1.1)+seed*5.), sand=noise2(vec2(u*7.,y*6.));
    float seen=1.-smoothstep(.04,.2,max(du,dy));
    tint=lime*vec3(.8,.775,.74)*(.66+.34*broad+.2*rough+.12*seen*(sand-.5));
    float coat=smoothstep(.56,.56+.06+dy*.3,broad+.16*rough);
    tint*=mix(vec3(1.),vec3(.84,.85,.87),coat);
    float sway=.35*(noise2(vec2(y*.17,seed*61.))-.5);
    for(float k=0.;k<2.;k++) {
      float lane=(u+sway)/1.9+.5*k+seed*13., own=hash2(vec2(floor(lane)+31.*k,seed*47.));
      float half_=.05+.07*fract(own*7.3), mid=.3+.4*fract(own*3.7);
      float line=smoothstep(half_+.05+du*.6,half_*.5,abs(fract(lane)-mid));
      tint*=1.-(.12+.34*fract(own*17.))*step(.52,own)*line*(.55+.45*smoothstep(eaves-9.,eaves+2.,y))*(.7+.5*rough);
    }
    tint*=1.-.3*smoothstep(.5,.8,noise2(vec2(u*2.3,y*.12)+seed*3.))*smoothstep(eaves-7.,eaves+1.,y);
    tint*=1.-.3*(1.-smoothstep(0.,2.4,y+1.5*rough));
  } else if(kind==float(${Part.slate})) {
    float course=train(y/.24,0.,.12,dy/.24);
    tint=mix(vec3(.060,.066,.078),vec3(.105,.112,.122),hash1(seed*7.7))*(.78+.4*grime)*(1.-.3*course);
    gloss=.22;
    // Half of the steep slopes are zinc like the rest of the roof.
    if(hash1(seed*63.)>.55) tint=mix(vec3(.156,.162,.168),vec3(.25,.26,.27),hash1(seed*19.))*(.7+.5*grime)*(1.-.3*train(u/.66,0.,.09,du/.66));
    if(mod(vMark,2.)>.5) { tint=tile*(.7+.5*grime)*(1.-.3*course); gloss=0.; }
    // Dormers too far off to be built.
    if(vPart.y>.5 && seed>.14) {
      float cell=u/2.95+seed*7., w=du/2.95;
      float cheek=train(cell,.27,.73,w)*pulse(y-eaves,.3,2.5,dy);
      float pane=train(cell,.36,.64,w)*pulse(y-eaves,.5,2.1,dy);
      tint=mix(tint,mix(vec3(.24,.25,.265),lime,step(.4,hash1(seed*43.))),cheek);
      tint=mix(tint,vec3(.022,.026,.03),pane);
    }
  } else if(kind==float(${Part.zinc})) {
    // Rolled zinc, patched and weathered sheet by sheet, with soot in the
    // gutters.
    float px=max(length(fwidth(vPlan)),.001);
    float stain=noise2(vPlan*.55+seed*40.)*.5+noise2(vPlan*2.3)*.3+noise2(vPlan*.12)*.2;
    stain=mix(stain,.5,smoothstep(1.,6.,px)*.7);
    vec3 dull=vec3(.156,.162,.168), bright=vec3(.32,.323,.322);
    if(vMark>=2.) {
      // Merged blocks show each surveyed roof, and the courts between them.
      vec3 wide=texture2D(outskirts,vPlan/6540.+.5).rgb;
      float own=clamp((wide.r-.55)/.4,0.,1.);
      tint=mix(dull*.8,bright*1.05,own)*(.75+.5*stain);
      tint=mix(tint,tile,.6*step(.80,hash1(floor(own*12.))));
      tint*=mix(.35,1.,smoothstep(.25,.55,wide.r));
    } else {
      float dv=max(length(vec2(dFdx(vRun),dFdy(vRun))),.0005);
      // Battens run up the slope, with a lap every two metres.
      float seam=train(u/.66,0.,.09,du/.66);
      float lap=train(vRun/2.+.5*mod(floor(u/.66),2.),0.,.03,dv/2.);
      tint=mix(dull,bright,hash1(seed*19.))*(.55+.85*stain)*(1.-.32*seam)*(1.-.25*lap);
      tint*=.86+.28*hash2(vec2(floor(u/.66),floor(vRun/2.+.5*mod(floor(u/.66),2.)))+seed*50.);
      // Rain leaves pale runs, and soot gathers under the ridge.
      tint*=.84+.32*noise2(vec2(u*1.3+seed*90.,vRun*.14));
      float cover=hash1(seed*63.);
      gloss=.22;
      bool tiled=cover>.95 || mod(vMark,2.)>.5;
      if(cover<.20) { tint=vec3(.082,.088,.100)*(.7+.6*stain)*(1.-.25*train(vRun/.24,0.,.12,dv/.24)); gloss=.05; }
      else if(tiled) { tint=tile*(.55+.9*stain)*(1.-.3*train(vRun/.3,0.,.2,dv/.3)); gloss=0.; }
      // Rooflights and hatches, lined up along the slope.
      vec2 cell=vec2(u/3.4+seed*31.,vRun/3.1+seed*17.), at=floor(cell);
      float pick=hash2(at+seed*70.);
      if(pick>.66 && vPart.z<.995) {
        float half_=mix(.10,.17,hash1(pick*53.)), top=.5+mix(.12,.24,hash1(pick*91.));
        float frame=train(cell.x,.5-half_-.03,.5+half_+.03,du/3.4)*train(cell.y,.30,top+.03,dv/3.1);
        float glass=train(cell.x,.5-half_,.5+half_,du/3.4)*train(cell.y,.33,top,dv/3.1);
        tint=mix(tint,vec3(.30,.31,.31),frame);
        tint=mix(tint,vec3(.035,.045,.055),glass);
        gloss=mix(gloss,1.,glass);
      }
      // Low wide roofs over yards and halls are glazed along the crown.
      if(vPart.z>.995 && eaves<14. && hash1(seed*83.)>.45) {
        float bars=train(u/.62,0.,.12,du/.62);
        tint=mix(vec3(.10,.12,.125),vec3(.22,.22,.21),bars)*(.8+.4*stain);
        gloss=.6*(1.-bars);
      } else if(vPart.z>.995) {
        // The middle of a deep plot: ranges of small roofs round light wells.
        vec2 bay=vPlan+2.5*(vec2(noise2(vPlan*.05+seed*30.),noise2(vPlan.yx*.05+seed*60.))-.5);
        vec2 plot=vec2(dot(bay,vec2(.93,.37)),dot(bay,vec2(-.37,.93)))/vec2(9.5,14.);
        vec2 id=floor(plot), in_=fract(plot);
        float one=hash2(id+seed*20.);
        float side_=one>.5 ? in_.x : in_.y;
        tint*=(.72+.5*one)*(1.+.30*(smoothstep(.5-px*.1,.5+px*.1,side_)-.5));
        tint*=1.-.45*max(train(plot.x,0.,.05,px/9.5),train(plot.y,0.,.035,px/14.));
        if(one>.72) tint*=1.-.8*pulse(in_.x,.30,.74,px/9.5)*pulse(in_.y,.32,.66,px/14.);
      }
    }
  } else if(kind==float(${Part.stack})) {
    // The plates of May 1925 show most stacks rendered as pale as the walls.
    tint=mix(lime*.82,vec3(.215,.140,.105),step(.82,hash1(seed*29.)))*(.7+.4*grime);
    tint*=1.-.3*smoothstep(eaves+5.4,eaves+7.4,y);
  } else if(kind==float(${Part.pot})) {
    tint=vec3(.225,.130,.090)*(.6+.6*hash1(floor(vFace.x*3.)+seed*80.));
  } else if(kind==float(${Part.dormer})) {
    float pane=vPart.z*pulse(u,-.42,.42,du)*pulse(y-eaves,.55,2.1,dy);
    tint=mix(mix(vec3(.24,.25,.265),lime,step(.5,hash1(seed*43.))),vec3(.022,.026,.03),pane);
    tint=mix(tint,vec3(.4,.39,.36),pane*pulse(u,-.03,.03,du));
    gloss=pane;
  } else tint=lime*1.12;
  tint*=1.-court*.62*(1.-smoothstep(2.,eaves+2.,y));
  tint*=1.-.25*(1.-smoothstep(0.,5.,y));
  diffuseColor.rgb=tint;
`

export function houseMaterial(outskirts: T.Texture) {
  const mat = new T.MeshStandardMaterial({ roughness: 0.92 })
  mat.name = 'Paris houses'
  mat.customProgramCacheKey = () => 'paris-houses'
  // Nothing is stored for the city, and close to the ground it took the light of what stands beside it.
  mat.defines = { ...mat.defines, FINE_NONE: '' }
  mat.onBeforeCompile = (s) => {
    s.uniforms.outskirts = { value: outskirts }
    s.vertexShader =
      vertex + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + place)
    s.fragmentShader =
      'uniform sampler2D outskirts; varying vec2 vFace, vPlan; varying float vRun; flat varying vec4 vLot; flat varying vec3 vPart; flat varying float vWide, vMark;\n' +
      pulseGLSL +
      s.fragmentShader
        .replace('#include <color_fragment>', colour)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.93,.09,gloss);')
        .replace('#include <opaque_fragment>', distantAir())
  }
  return mat
}
