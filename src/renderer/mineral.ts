import * as T from 'three'
import { groundPars, hexTiling, layer } from '../ground/tiling.ts'
import { flagCourt, gravelCourt, sandCourt, slabCourt, villageCourt } from '../ground/layout.ts'
import { walks } from '../outer/clubPlan.ts'
import type { GroundTextures } from '../ground/textures.ts'

// Flagstones in uneven courses, laid by hand: no two of a length, each with
// its own tone, worn edges and dirt packed in the joints (A47096S).
const flags = `
            float row=floor(p.y/.56+.06*sin(p.x*.9)),up=fract(p.y/.56+.06*sin(p.x*.9));
            float slip=fract(sin(row*127.1)*437.58);
            // Neighbouring joints move apart, so the lengths vary.
            float slot=p.x/.84+slip*3.;
            float n0=floor(slot),part=slot-n0;
            #define JOINT(n) (.34*fract(sin(dot(vec2(n,row),vec2(12.99,78.23)))*437.58))
            float left=JOINT(n0);
            if(part<left){ n0-=1.; part+=1.; left=JOINT(n0); }
            float right=1.+JOINT(n0+1.);
            vec2 gap=vec2(min(part-left,right-part)*.84,min(up,1.-up)*.56);
            float which=fract(sin(dot(vec2(n0,row),vec2(39.35,11.13)))*753.55);
            float px=length(fwidth(p)),near_=min(gap.x,gap.y)+.012*(midWear.b-.5)+.009*(texture2D(wearMap,p*1.7).g-.5);
            float joint=(1.-smoothstep(.005,.013+px,near_))*min(1.,.02/px);
            // The stone was cut from different beds, so shift the scan for each.
            g=hexGround(p+which*7.,dx,dy,GRANITE);
            g.colour=mix(vec3(.4,.382,.34),g.colour,.55)*(.72+.42*which);
            float rub=texture2D(wearMap,p*.47+which).b;
            g.colour*=(.8+.4*rub)*(1.-.22*(1.-smoothstep(.0,.1,near_)));
            g.colour=mix(g.colour,vec3(.13,.12,.095),.8*joint);
            g.tilt=g.tilt*.7+(vec2(which,fract(which*17.))-.5)*.05;
            g.height=mix(g.height,0.,joint);
            groundRough=.84;`

// Open ground beside the roads, shared by the bank and the kerb verge.
const soil = `
          if(all(greaterThan(surfacePoint.xz,vec2(${flagCourt[0].toFixed(2)},${flagCourt[2].toFixed(2)})))&&all(lessThan(surfacePoint.xz,vec2(${flagCourt[1].toFixed(2)},${flagCourt[3].toFixed(2)})))){
${flags}
          } else {
            float smoothed=footway(surfacePoint.xz,zone.x,midWear.b);
            vec2 yard=mat2(.995,.0995,-.0995,.995)*(surfacePoint.xz-vec2(${gravelCourt.x.toFixed(2)},${gravelCourt.z.toFixed(2)}));
            bool raked=all(lessThan(abs(yard),vec2(${gravelCourt.long.toFixed(2)},${gravelCourt.wide.toFixed(2)})));
            ${walks('surfacePoint.xz')}
            if(clubWalk>.5) raked=true;
            if(raked) smoothed=0.;
            float patio=${sandCourt.reach.toFixed(2)}-distance(surfacePoint.xz,vec2(${sandCourt.x.toFixed(2)},clamp(surfacePoint.z,${sandCourt.from.toFixed(2)},${sandCourt.to.toFixed(2)})))+.3*(midWear.b-.5);
            patio=smoothstep(-.12,.12,patio);
            smoothed*=1.-patio;
            Ground cement,earth;
            float fine_=texture2D(wearMap,p*1.3).g;
            if(smoothed>0.){
            // Cement and fine sand, trodden, patched and cracked.
            g=hexGround(p*1.4,dx*1.4,dy*1.4,GRANITE);
            Ground fine=plainGround(p,dx,dy,ASPHALT);
            float grain=dot(fine.colour,vec3(.33))*20.;
            float speck=dot(g.colour,vec3(.33))/.36;
            g.colour=vec3(.4,.372,.318)*(.74+.26*min(grain,2.))*mix(1.,clamp(speck,.6,1.5),.5)*(.84+.3*drift);
            // Bays were laid one after another, each a little different.
            vec2 bay=vec2(p.x,p.y/3.4+.012*(midWear.b-.5)),tile=vec2(floor(p.x/60.),floor(bay.y));
            float seam=min(fract(bay.y),1.-fract(bay.y))*3.4,fw=length(fwidth(p));
            g.colour*=.93+.14*fract(sin(dot(tile,vec2(12.99,78.23)))*437.58);
            vec4 quakes=texture2D(wearMap,p*.17);
            // A few long cracks wander along level lines of the blurred wear.
            float vein=textureLod(wearMap,p*.021+.2+.02*(quakes.rg-.5)+.005*(texture2D(wearMap,p*.9).rg-.5),3.5).b;
            float line=abs(vein-.5)/max(length(vec2(dFdx(vein),dFdy(vein))),1e-5)*fw;
            float crack=(1.-smoothstep(.002,.005+fw,line+.012*(midWear.b-.5)))*smoothstep(.45,.6,slowWear.g)*min(1.,.01/fw);
            float mark=max(crack,step(0.,p.y)*(1.-smoothstep(.003,.007+fw,seam))*min(1.,.012/fw)*.7);
            g.colour*=1.-.45*mark;
            // Drips and trodden dirt.
            g.colour*=1.07-.16*smoothstep(.3,.9,texture2D(wearMap,p*.31+.6).b);
            g.tilt=g.tilt*.4+fine.tilt*.4; g.height=mix(1.,.3,mark);
            cement=g;
            }
            if(smoothed<1.){
            // Stabilised sand where people walk, loose gravel at the margins.
            float loose=smoothstep(.4,1.,drift+.22*smoothstep(3.,8.,zone.x)-.06);
            if(raked) loose=1.;
            loose*=1.-patio;
            int depthLayer=loose>.5?GRAVEL:SAND;
            float depth=(loose>.5?.013:.006)*close;
            vec2 q=p;
            // Packed sand is too flat for its depth to show.
            bool deep=close>0.&&loose>.3;
            if(deep){
              q=p+lean*(1.-hexHeight(p,dx,dy,depthLayer))*depth;
            }
            if(loose<.02) g=hexGround(q,dx,dy,SAND);
            else if(loose>.98) g=hexGround(q,dx,dy,GRAVEL);
            else{
              Ground a=hexGround(q,dx,dy,SAND),b=hexGround(q,dx,dy,GRAVEL);
              // Stones stand out of the sand before they cover it.
              float t=smoothstep(-.3,.3,b.height-(1.-loose)*1.1+.05);
              g.colour=mix(a.colour,b.colour,t);
              g.tilt=mix(a.tilt,b.tilt,t);
              g.height=mix(a.height,b.height,t);
            }
            if(deep)
              groundSun=1.-.8*close*smoothstep(.1,.45,hexHeight(q+sunLean*.004,dx,dy,depthLayer)-g.height-.1);
            // Feet and rakes darken and level the sand unevenly.
            g.colour*=.86+.28*drift;
            g.colour*=mix(.8,1.,smoothstep(0.,.9,zone.z+.3*midWear.g));
            // One dust lies over all of it, so only the grain changes.
            g.colour=mix(g.colour,vec3(.4,.366,.306)*dot(g.colour,vec3(.33))/.375,.75)*.93;
            if(raked){
              float speck=dot(g.colour,vec3(.33))/.35;
              g.colour=vec3(.5,.455,.385)*clamp(1.+1.7*(speck-1.),.3,1.7);
              // The walk before the club lay in fine gravel, and city.ts carries it on.
              if(clubWalk>.5){
                // Same stones, same tones, so that the two grounds meet without a seam.
                g=hexGround(p,dx,dy,GRAVEL);
                g.colour*=vec3(.5,.44,.35)*(1.04+.12*drift)/vec3(.385,.347,.285);
              }
            }
            g.colour*=mix(vec3(1.),vec3(.93,.76,.6),patio);
            if(!raked){
              // Trodden gravel is a mid grey, darker than the paving beside it, and
              // pitted by heels (A45594S, A45595S, A45557S).
              float trodden=(1.-patio)*(1.-smoothstep(0.,.3,smoothed)), px=length(fwidth(p));
              g.colour*=mix(vec3(1.),vec3(.76,.78,.82),trodden);
              // The walk before the French gallery lay darkest.
              g.colour*=1.-.16*smoothstep(24.,29.,p.x)*smoothstep(244.,256.,p.y);
              // Each size is left out where it has faded from sight.
              if(px<.11&&trodden>0.){
                vec3 pits=heelMarks(p)*vec3(1.15,1.15,.5)*(1.-smoothstep(.03,.11,px))*(.4+.8*midWear.g);
                // Clods and toe marks, under half the size, in drifts.
                if(px<.05) pits+=heelMarks(p.yx*2.7+9.4).yxz*(1.-smoothstep(.014,.05,px))*(.35+1.1*midWear.b);
                pits*=trodden;
                g.tilt+=pits.xy;
                g.colour*=1.-.42*clamp(pits.z,-.5,1.);
                if(px<.03) g.colour=mix(g.colour,vec3(.56,.53,.47),.85*paleStone(p,px)*trodden*(1.-smoothstep(.006,.03,px)));
              }
            }
            earth=g;
            }
            if(smoothed<=0.) g=earth;
            else if(smoothed>=1.) g=cement;
            else {
              // Stray grains lie on the smooth ground before they cover it.
              // Feet carry the dirt over the edge, so the two tones meet halfway.
              float t=smoothstep(-.42,.42,earth.height*.9-smoothed*1.4+.35+.35*(fine_-.5));
              float meet=1.-smoothstep(.35,1.,smoothed);
              cement.colour=mix(cement.colour,earth.colour*dot(cement.colour,vec3(.33))/max(dot(earth.colour,vec3(.33)),.05),.6*meet)*(.96-.16*meet);
              g.colour=mix(cement.colour,earth.colour,t); g.tilt=mix(cement.tilt,earth.tilt,t); g.height=mix(cement.height,earth.height,t);
            }
            groundRough=.94;
          }`

// The village lies off the chart: open ground, a few metres from any road.
const [cosine, sine] = [Math.cos, Math.sin].map((f) =>
  f((villageCourt.bearing * Math.PI) / 180).toFixed(5),
)
const village = `
        float village=0.;
        if(surfacePoint.x<-288.){
          vec2 from=surfacePoint.xz-vec2(${villageCourt.x.toFixed(2)},${villageCourt.z.toFixed(2)});
          vec2 plan=vec2(dot(from,vec2(${cosine},${sine})),dot(from,vec2(${(-Number(sine)).toFixed(5)},${cosine})));
          if(all(greaterThan(plan,vec2(${villageCourt.from.map((v) => v.toFixed(1))})))&&all(lessThan(plan,vec2(${villageCourt.to.map((v) => v.toFixed(1))})))) { zone=vec3(3.2,8.,3.); village=1.; }
        }`

// Tiles of 21 cm in the Clichy court, measured on A45499S, A45568S and A45572S
// laid flat. The joints that run north to south are long and crisp. Those across
// are faint, and dark only where dirt has gathered. A strip of smooth cement
// lies between the lawns and the first row, and rough stones lie by the bank.
const slabs = `
            g=hexGround(p,dx,dy,GRANITE);
            vec4 near_=texture2D(wearMap,p*.31+.17), far_=texture2D(wearMap,p.yx*.093+.53), fleck=texture2D(wearMap,p*1.7);
            float dust=smoothstep(.42,.68,far_.b*.6+near_.g*.3+fleck.b*.12);
            // The first row is not quite straight: cement was smeared over it.
            float tiled=smoothstep(-.012,.012,p.x-38.58-.05*(near_.r-.5)-.02*(fleck.r-.5));
            vec2 cell=(p-vec2(38.58,0.))/.21,part=fract(cell),fw=max(fwidth(cell),vec2(1e-4));
            vec2 gap=min(part,1.-part), row=floor(cell);
            vec2 open=(1.-smoothstep(vec2(.008),.02+.8*fw,gap))*min(vec2(1.),.034/fw);
            vec4 lot=textureLod(wearMap,floor(cell+.5)*.21*.27+.4,1.);
            float grime=smoothstep(.58,.7,lot.b*.7+lot.g*.3);
            float joint=max(open.x*mix(.62,1.,lot.r)*(1.-.55*dust),open.y*mix(.16,.95,grime)*(1.-.7*dust))*tiled;
            float tint=fract(sin(dot(row,vec2(12.99,78.23)))*437.58), seen=1.-smoothstep(.2,.8,max(fw.x,fw.y));
            vec3 cement=mix(vec3(.55,.52,.455),g.colour,.2)*(.93+.12*near_.g);
            vec3 tile=mix(vec3(.475,.455,.41),g.colour,.33)*(.94+.1*tint*seen);
            // Dirt lies along the joints it has filled, in soft halos.
            tile*=1.-.16*grime*seen*(1.-smoothstep(.02,.32,min(gap.x,gap.y)));
            tile=mix(tile,vec3(.56,.525,.455)*(.95+.1*fleck.g),.75*dust);
            g.colour=mix(cement,tile,tiled)*(1.-.55*joint);
            g.tilt*=mix(.22,.35,tiled);
            g.height=mix(g.height,0.,joint);
            groundRough=.84;
            // Loose stones trodden into dust before the southern half of the stair.
            float stones=smoothstep(-.35,.35,p.y-206.5+1.5*(near_.b-.5))*(1.-smoothstep(-.3,.3,p.y-209.4+(near_.r-.5)))*smoothstep(-.2,.2,p.x-38.3)*step(p.x,45.);
            if(stones>0.){
              Ground rubble=hexGround(p*.42,dx*.42,dy*.42,GRAVEL);
              float up=dot(rubble.colour,vec3(.33))/.385;
              float bare=smoothstep(.35,.65,stones+.6*(rubble.height-.5));
              g.colour=mix(g.colour,vec3(.47,.44,.38)*clamp(1.+2.2*(up-1.),.25,1.6),bare);
              g.tilt=mix(g.tilt,rubble.tilt*.8,bare); g.height=mix(g.height,rubble.height,bare); groundRough=mix(groundRough,.94,bare);
            }`

// Dents and small heaps about the size of a heel, one to a cell of 17 cm, each
// with its own place, size and depth. Slope in xy, depth in z. And pale stones
// of one to two centimetres, scattered few and far between.
const trampled = `
vec3 dice3(vec2 c){
  vec3 q=fract(c.xyx*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33);
  return fract((q.xxy+q.yzz)*q.zyx);
}
vec3 heelMarks(vec2 at){
  vec2 p=at/.17, base=floor(p-.5); vec3 sum=vec3(0.);
  for(int i=0;i<4;i++){
    vec2 cell=base+vec2(i&1,i>>1);
    vec3 roll=dice3(cell), more=dice3(cell+71.7);
    vec2 d=p-cell-.5-.7*(roll.xy-.5);
    float turn=6.283*more.x, c=cos(turn), s=sin(turn);
    vec2 long_=vec2(c,s); d-=long_*dot(d,long_)*mix(.05,.55,more.y);
    float r=mix(.16,.42,roll.z*roll.z), q=dot(d,d)/(r*r), e=exp(-q*q);
    float deep=(more.z>.3?1.:-.6)*mix(.3,1.,more.y);
    sum+=deep*e*vec3(-.8*q*d/r,1.);
  }
  return sum;
}
float paleStone(vec2 at,float px){
  vec2 p=at/.21, cell=floor(p); vec3 roll=dice3(cell+13.3);
  if(roll.z>.34) return 0.;
  float r=mix(.022,.055,fract(roll.z*17.)); vec2 d=p-cell-.15-.7*roll.xy; d.x*=1.35;
  return 1.-smoothstep(.8*r,r+px*2.4,length(d));
}
// Pale lines left by tyres on dry dust, about 10 cm wide and in pairs. Measured
// on A45486 and A45522S laid flat: they run nearly along the road, wander, and
// cross at a few degrees. 'at' is metres across and along, dx and dy its slopes
// on the screen. Lines finer than a pixel keep their mean shade.
float tyreTracks(vec2 at,vec2 dx,vec2 dy){
  const vec4 lean_=vec4(-.075,.031,.108,-.013), wide=vec4(2.9,3.7,4.7,5.9), wave=vec4(.071,.047,.033,.093);
  float sum=0.;
  for(int k=0;k<4;k++){
    float phase=at.y*wave[k]+float(k)*2.1;
    float q=at.x+lean_[k]*at.y+.6*sin(phase), slope=lean_[k]+.6*wave[k]*cos(phase);
    float w=abs(dx.x+slope*dx.y)+abs(dy.x+slope*dy.y);
    float cell=floor(q/wide[k]); vec3 roll=dice3(vec2(cell,float(k)*17.3+5.));
    float r=.022+.028*roll.y, e=abs(abs(q-(cell+.5+.45*(roll.x-.5))*wide[k])-.7);
    float line=(1.-smoothstep(r,r+.03+w,e))*min(1.,(2.*r+.03)/max(w,2.*r+.03));
    float seen=smoothstep(-.4,.6,sin(at.y*(.05+.07*roll.z)+40.*roll.x));
    sum+=line*seen*mix(.3,1.,roll.z)*(roll.y>.8?-.8:1.);
  }
  return sum;
}
`

type Kind = 'road' | 'walk' | 'edge' | 'bank' | 'border'

// Every mineral surface reads the same scans in world metres, so the deck,
// the banks and the kerbs agree where they meet. The main variants:
// road and walk   bridge deck, with ambient visibility in the vertex colour
// edge            separate bridge kerbstones
// bank            open ground on both banks, zoned by the baked road plan
// border          kerb and verge swept along the roads
export function mineral(maps: GroundTextures, gutterX: number, kind: Kind) {
  const bank = kind === 'bank',
    border = kind === 'border',
    edge = kind === 'edge',
    deck = kind === 'road' || kind === 'walk',
    instanced = bank || edge
  const mat = new T.MeshStandardMaterial({ roughness: 1 })
  // The shader sets the colour. The light bake reads this mean instead.
  mat.userData.albedo =
    edge || border ? [0.36, 0.345, 0.31] : bank ? [0.36, 0.325, 0.265] : [0.37, 0.345, 0.303]
  mat.vertexColors = deck
  mat.customProgramCacheKey = () => 'ground-' + (deck ? 'deck' : kind)
  mat.onBeforeCompile = (s) => {
    for (const [name, value] of Object.entries(maps)) s.uniforms[name] = { value }
    s.uniforms.walk = { value: kind === 'walk' }
    s.vertexShader =
      `varying vec3 surfacePoint;
      ${border ? 'attribute vec4 strip; varying vec4 course;' : ''}\n` +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        surfacePoint=(modelMatrix*${instanced ? 'instanceMatrix*' : ''}vec4(position,1.)).xyz;
        ${edge ? 'surfacePoint.y=position.y;' : ''}
        ${border ? 'course=strip*vec4(1.,.001,1./16384.,1./16384.);' : ''}`,
      )
    s.fragmentShader =
      `varying vec3 surfacePoint;
      ${border ? 'varying vec4 course;float kerbDice(float n){return fract(sin(n*78.233)*437.58);}' : ''}
      ${deck ? 'uniform bool walk;' : ''}
      ${groundPars}${hexTiling}${trampled}
      // Filled before the material stages below read it.
      vec3 groundTilt; float groundRough, groundSun, groundCavity;
      const int ASPHALT=${layer('asphalt')},GRAVEL=${layer('gravel')},SAND=${layer('sand')},SETTS=${layer('setts')},GRANITE=${layer('granite')};
      ` +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        vec3 toEye=(vec4(vViewPosition,0.)*viewMatrix).xyz;
        float range=length(toEye);
        vec3 facing=normalize((vec4(vNormal,0.)*viewMatrix).xyz);
        vec2 p=surfacePoint.xz;
        // Kerbs unfold their profile, so the face and the top share a grain.
        ${edge ? 'p=vec2(surfacePoint.z,surfacePoint.x+surfacePoint.y);' : ''}
        bool upright=${bank ? 'facing.y<.5' : 'false'};
        if(upright) p=vec2(surfacePoint.x+surfacePoint.z,surfacePoint.y);
        vec2 dx=dFdx(p),dy=dFdy(p);
        vec3 zone=zoneAt(surfacePoint.xz);
${village}
        // Far off, one round footprint costs less than a long one.
        // Setts keep theirs, or their courses blur away.
        if(range>12.&&zone.y>.1){
          float reach=.6*max(length(dx),length(dy));
          dx=vec2(reach,0.); dy=vec2(0.,reach);
        }
        groundSun=1.; groundCavity=1.;
        float close=1.-smoothstep(3.5,6.,range);
        // Eye ray across a one-metre drop, limited at grazing angles.
        vec2 lean=-toEye.xz/max(toEye.y,.24*range);
        vec2 sunLean=vec2(0.);
        #if NUM_DIR_LIGHTS > 0
          vec3 toSun=(vec4(directionalLights[0].direction,0.)*viewMatrix).xyz;
          sunLean=toSun.xz/max(toSun.y,.2);
        #endif

        vec4 slowWear=texture2D(wearMap,surfacePoint.xz*.0171+.37);
        vec4 midWear=texture2D(wearMap,surfacePoint.zx*.083);
        float drift=slowWear.b*.6+midWear.b*.4;
        // Traffic runs along the avenue, and along the river on the quay road.
        bool quayside=${bank ? 'abs(surfacePoint.x)>14.' : 'false'};
        vec2 lane=quayside
          ? vec2(surfacePoint.z+.1*surfacePoint.x,surfacePoint.x)
          : surfacePoint.xz;
        // Two layers of unlike length, so that no stain comes round again.
        vec4 traffic=mix(texture2D(wearMap,lane*vec2(.0625,.0218)),texture2D(wearMap,lane.yx*vec2(.0137,.0531)+.43).grba,.5*smoothstep(.3,.7,slowWear.r));
        Ground g;
        float paved=0.;

        ${
          edge
            ? `
          g=hexGround(p,dx,dy,GRANITE);
          float foot=smoothstep(.0,.13,surfacePoint.y);
          g.colour*=mix(vec3(.46,.43,.39),vec3(1.),foot)*(.9+.2*midWear.b);
          groundRough=.8;`
            : border
              ? `
          // course: metres along, metres out from the road edge, direction.
          float out_=course.y;
          if(out_<.30){
            vec2 q=vec2(course.x,out_+surfacePoint.y);
            g=hexGround(q,dFdx(q),dFdy(q),GRANITE);
            // Stones of 0.9 to 2.1 m, as the uneven joints in A45551 show.
            float cell=floor(course.x/1.5),at=course.x-1.5*(cell+.3+.4*kerbDice(cell));
            float stone=cell-step(at,0.),fw=fwidth(course.x);
            // Joints are hairlines. At one in three a corner is knocked off.
            float edgeNear=1.-smoothstep(.0,.035,abs(out_-.03));
            float chip=.02*edgeNear*step(.66,kerbDice(cell+31.))*(.4+midWear.r);
            float gap=abs(at)-chip;
            float joint=(1.-smoothstep(.0015,.004+fw,gap))*min(1.,.005/max(fw,.005));
            float tone=.94+.1*kerbDice(stone);
            // Dressed stone is far smoother than the walk behind it. Sand
            // packs into the back joint.
            g.colour=mix(vec3(.45,.436,.402),g.colour,.42);
            g.tilt*=.5;
            float back=smoothstep(.262,.292,out_+.012*(midWear.g-.5));
            // Hubs and boots rub the edge pale. Dirt stays on the face.
            float face=1.-smoothstep(.095,.112,surfacePoint.y);
            g.colour*=tone*(1.-.62*joint)*(1.-.42*back)*(1.+.1*edgeNear)*(1.-face*(.1+.22*midWear.b));
            // Road sand lies against the foot in low drifts, with a dark crack
            // where it has fallen away (A45551).
            float drift=.05*smoothstep(.35,.8,midWear.g)+.018*midWear.r;
            float sand=1.-smoothstep(drift,drift+.012,surfacePoint.y);
            float crack=(1.-smoothstep(.012,.035,surfacePoint.y))*(1.-smoothstep(.42,.62,midWear.g));
            g.colour=mix(g.colour,vec3(.47,.44,.385)*(.85+.3*midWear.b),sand*face);
            g.colour*=1.-.62*crack;
            g.tilt=course.zw*g.tilt.x*.6;
            groundRough=.8;
          } else {
${soil}
          }`
              : `
          ${
            bank
              ? `
          float sett=smoothstep(.05,-.05,zone.y+(midWear.b-.5)*.12);
          paved=smoothstep(.06,-.06,zone.x);
          if(upright){
            g=hexGround(p,dx,dy,GRANITE);
            groundRough=.92; paved=0.;
          } else if(all(greaterThan(p,vec2(${slabCourt[0].toFixed(2)},${slabCourt[2].toFixed(2)})))&&all(lessThan(p,vec2(${slabCourt[1].toFixed(2)},${slabCourt[3].toFixed(2)})))){
${slabs}
          } else if(sett>.5){`
              : `paved=1.;
          if(false){`
          }
            // Courses run across the traffic.
            // The scan has long blocks. These are close to 14 cm.
            p*=1.8; dx*=1.8; dy*=1.8;
            float base=plainHeight(p,dx,dy,SETTS);
            vec2 q=p+lean*(1.-base)*.016*close;
            base=plainHeight(q,dx,dy,SETTS);
            q=p+lean*(1.-base)*.016*close;
            g=plainGround(q,dx,dy,SETTS);
            if(close>0.)groundSun=1.-close*smoothstep(.12,.4,plainHeight(q+sunLean*.006,dx,dy,SETTS)-g.height-.12);
            // Dry setts are pale, with dark joints (A45561S).
            g.colour=mix(vec3(dot(g.colour,vec3(.33)))*vec3(1.07,1.01,.9),g.colour,.4);
            g.colour*=1.65*mix(.45,1.,smoothstep(.15,.5,g.height));
            // The avenue by the Pont des Invalides was a dark town street, trodden
            // paler beside the kerbs (air photographs of 24 May 1925).
            if(surfacePoint.x<-200.&&surfacePoint.z<0.)
              g.colour*=vec3(.35,.375,.41)*(.86+.3*midWear.g+.25*smoothstep(-2.5,-.2,zone.x));
            groundRough=.78; paved=1.;
            ${
              bank
                ? `// Before the main gate and the Porte d'Orsay the stones were mid grey with
            // single pale ones (A45523S, A45525, A46338S, A47920, A45693S).
            if((abs(surfacePoint.x-5.)<31.&&abs(surfacePoint.z+137.)<25.)||(surfacePoint.x>104.&&abs(surfacePoint.z-75.)<20.)){
              // At the Porte d'Orsay the road runs east, so its courses run north, with
              // long dark streaks and less contrast between stones (A45693S).
              float quay=step(104.,surfacePoint.x);
              vec2 at=mix(surfacePoint.xz,surfacePoint.zx,quay);
              vec3 way=crossing(at,length(fwidth(at)),texture2D(wearMap,at*vec2(.061,.083)+.3),texture2D(wearMap,at*vec2(.31,.43)));
              way.z=mix(way.z,.2+.34*way.z+.13*smoothstep(.35,.7,texture2D(wearMap,at*vec2(.09,.47)).g),quay);
              g.colour*=way.z;
              g.colour=mix(g.colour,vec3(.38,.372,.355),way.x);
              g.colour=mix(g.colour,vec3(.05,.048,.045),way.y);
              g.tilt*=1.-way.x; groundRough=mix(groundRough,.42,way.x);
            }`
                : ''
            }
          } else if(paved>.5){
            ${deck ? 'if(walk) g=hexGround(p,dx,dy,ASPHALT); else ' : ''}g=plainGround(p,dx,dy,ASPHALT);
                        float track=traffic.r-.5;
            ${
              deck
                ? `if(walk){
            g.colour=mix(vec3(.335,.316,.284),g.colour,.55)*1.12; g.tilt*=.6;
            g.colour=mix(g.colour,vec3(.36,.327,.276),.34*smoothstep(.45,.95,drift));
            groundRough=.86;
            } else {`
                : '{'
            }
            // Dry roads were as pale as the pavements (A45486, A47154, A47967S).
            // Packed dust covers the asphalt and thins in streaks along the
            // traffic. Wheels leave faint pale and dark lines.
            float grain=dot(g.colour,vec3(.33))*20.;
            vec3 dust=vec3(.33,.3,.253)*(.62+.38*min(grain,2.));
            float cover=clamp(.6+.5*traffic.g+.3*(midWear.b-.5)+.25*track,0.,1.);
            g.colour=mix(g.colour*1.5,dust,cover*.94);
            // The dust itself is even. Tone varies slowly and little.
            g.colour*=(1.+.12*track)*(.87+.1*traffic.g+.07*midWear.g+.1*slowWear.g);
            // Asphalt shows faintly where the dust is thin (A45486).
            // The north square was rolled gravel, pale and speckled (A45534).
            ${
              bank
                ? `float rolled=(1.-smoothstep(-92.,-74.,surfacePoint.z+7.*(midWear.b-.5)))*smoothstep(-163.,-149.,surfacePoint.z+7.*(midWear.b-.5));
            if(rolled>0.){
              Ground stones=plainGround(p*1.3,dx*1.3,dy*1.3,GRAVEL);
              // Pale limestone. Stretch the contrast between stones.
              vec3 lime=vec3(.53,.48,.4);
              float speck=dot(stones.colour,vec3(.33))/.385;
              g.colour=mix(g.colour,lime*clamp(1.+1.5*(speck-1.),.35,1.5)*(.96+.16*(traffic.g-.5)),rolled);
              g.tilt=mix(g.tilt,stones.tilt*.45,rolled); g.height=mix(g.height,.6,rolled);
            }`
                : ''
            }
            ${
              bank
                ? `// Only roads have them, not the promenades south of the basin.
            // The noise is as long as it is wide: stretched north to south, it cut
            // the lines round the basin into short combs. They wander in long
            // waves: fine noise made them wriggle like the veins of marble.
            vec4 along=texture2D(wearMap,mat2(.82,.57,-.57,.82)*surfacePoint.xz*.021+.17);
            along.rb=.5+.5*sin(surfacePoint.xz*mat2(.113,.071,-.093,.157)+.8*sin(surfacePoint.zx*.049));
            float wheels=wheelLines(-zone.x,along,length(fwidth(surfacePoint.xz)));
            g.colour*=1.-.2*wheels;
            // Round the southern garden traffic runs north to south on every side.
            bool east=abs(surfacePoint.x)>14.&&surfacePoint.z<200.;
            float turn_=surfacePoint.z<200.?smoothstep(.3,2.5,abs(abs(surfacePoint.x)-14.)):1.;
            vec2 sx=dFdx(surfacePoint.xz), sy=dFdy(surfacePoint.xz);
            if(east){ sx=vec2(sx.y+.1*sx.x,sx.x); sy=vec2(sy.y+.1*sy.x,sy.x); }
            g.colour*=1.+.12*turn_*tyreTracks(east?vec2(surfacePoint.z+.1*surfacePoint.x,surfacePoint.x):surfacePoint.xz,sx,sy);`
                : ''
            }
            // Dust lies thicker here and thinner there, without an edge. Close by there
            // are shallow scuffs and small pale stones (753, A45520S). The crisp dark
            // patches in A45486 are damp left by the hose, and this road is dry.
            float px=length(fwidth(surfacePoint.xz));
            float thin=texture2D(wearMap,lane*vec2(.047,.0113)+.71).b*.6+slowWear.r*.25+midWear.b*.15;
            g.colour*=1.03-.1*smoothstep(.35,.8,thin);
            if(px<.05){
              vec3 pits=heelMarks(surfacePoint.zx*4.3)*(1.-smoothstep(.008,.03,px))*smoothstep(.3,.7,midWear.g);
              g.tilt+=.5*pits.yx; g.colour*=1.-.13*clamp(pits.z,-.5,1.);
              float stones=max(paleStone(surfacePoint.xz*.62,px*.62),paleStone(surfacePoint.zx*1.1+3.7,px*1.1));
              g.colour*=1.+.5*stones*(1.-smoothstep(.015,.05,px))*smoothstep(.2,.6,midWear.b);
            }
            float torn=traffic.g*.6+midWear.g*.34+.12*g.height;
            g.colour*=mix(.92,1.,smoothstep(.2,.44,torn));
            g.tilt*=.75;
            groundRough=.93-.12*abs(track);
            }
          } else {
${soil}
          }`
        }
        ${
          bank || deck
            ? `
          float kerbside=${bank ? 'zone.x' : `abs(surfacePoint.x)-${gutterX.toFixed(4)}`};
          float channel=paved*smoothstep(-.75,-.1,kerbside);
          ${deck ? 'if(walk) channel=0.;' : ''}
          // Dust and dirt gather against the kerb, in a line of uneven width with
          // loose grit in it.
          if(channel>0.){
            vec4 swept=texture2D(wearMap,surfacePoint.xz*.43+.31), grit=texture2D(wearMap,surfacePoint.xz*3.7);
            float wide=.1+.42*swept.b;
            float dirt=1.-smoothstep(.3*wide,wide,-kerbside+.12*(grit.b-.5));
            g.colour*=1.-.12*channel;
            g.colour=mix(g.colour,vec3(.2,.172,.132)*(.7+.6*grit.g),dirt*(.45+.4*swept.g)*paved);
          }`
            : ''
        }
        // It has not rained for days (Simon, 22 December), so nothing is damp.
        // Fine relief fades with the filtered normal. Retain its mean shade.
        groundCavity=mix(1.,.62+.38*smoothstep(0.,.5,g.height),${edge || border ? '.4' : 'close'});
        // Tyre-width variation is lost far away. Broad tone holds the ground together.
        g.colour*=.9+.2*slowWear.b;
        groundTilt=vec3(g.tilt.x,0.,g.tilt.y);
        if(upright) groundTilt=vec3(g.tilt.x*.7,g.tilt.y,g.tilt.x*.7);
        diffuseColor.rgb=g.colour;
        // No light is baked this far west, so the warmth that the pale walls throw back is in the paint.
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.12,.98,.8),village);
        ${bank ? 'if(upright) diffuseColor.rgb*=vec3(1.25,1.2,1.1);' : ''}
      `,
        )
        .replace('#include <color_fragment>', bank ? '' : '#include <color_fragment>')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(groundRough,.05,1.);')
        .replace(
          '#include <normal_fragment_maps>',
          `
        {
          vec3 up=normalize((vec4(normal,0.)*viewMatrix).xyz);
          normal=normalize((viewMatrix*vec4(up+groundTilt*${edge ? '.7' : '.95'},0.)).xyz);
        }`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `
        #include <lights_fragment_end>
        reflectedLight.directDiffuse*=groundSun;
        reflectedLight.directSpecular*=groundSun;
        reflectedLight.indirectDiffuse*=groundCavity;
        reflectedLight.indirectSpecular*=groundCavity;`,
        )
  }
  return mat
}
