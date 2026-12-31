import * as T from 'three'
import type { Planting } from './foliage.ts'
import { softUnit } from '../light/air.ts'
import { crownLightGLSL, crownUniforms, litBlock, whenCrownsLit } from '../light/crowns.ts'
import { lightKept } from '../light/name.ts'
import { onlyOnCard } from '../renderer/pictures.ts'
import { staysIn } from '../renderer/joined.ts'
import { ballPages } from '../marquetry/balls.ts'
import { piecesOf } from '../marquetry/grown.ts'
import { standIn } from '../marquetry/ready.ts'
import type { Everywhere } from '../marquetry/store.ts'
import { dapple, roundWood, treeHabit } from './treeMaterial.ts'
import { armLeaves, reacher, swings, type Stand } from './armReach.ts'
import { opening, opensGLSL } from './opening.ts'
import { crownGrowth, growthGLSL, type Growth } from './neighbours.ts'
import { limbs as limbsFrom } from './limbs.ts'
import type { Limb } from './treeMesh.ts'
import type { Tree } from './treeMesh.ts'
import {
  crownGeometry,
  crownLevels,
  crownLists,
  crownNumbers,
  leafRows,
  leafShape,
  leafWriter,
  speciesOf,
  type CrownLevel,
  offAt,
} from './crownNumbers.ts'

export { crownGeometry, crownShare, leafShape, speciesOf } from './crownNumbers.ts'

// Crowns with every leaf modelled, grown by tools/plants/grow.mjs. Leaves are
// opaque, so the front of a crown hides the rest at no cost, and no cutout or
// coverage mask is involved. Distance is stochastic simplification (Cook et
// al. 2007): leaves come in an order whose every prefix covers the crown. Far off
// a tree draws the first share and enlarges it to keep the area of the whole.
// Leaves hidden inside the crown come last, so the rest grow a little less.
//
// A crown is one shape in pieces with levels of its own (crownNumbers.ts), so Marquetry chooses for
// the visitor, each mirror and the sun, a branch at a time. A corner says which leaf it belongs to
// and where on that leaf it is. The leaf itself is in a picture, so all trees of a form share it.

function leafTexture(data: Float32Array<ArrayBuffer>) {
  const wide = 256 * 3
  const map = new T.DataTexture(data, wide, data.length / (4 * wide), T.RGBAFormat, T.FloatType)
  map.needsUpdate = true
  return onlyOnCard(map)
}

// What a corner of a crown in pieces is, for the picture and for the sun's map.
const leaves = `
${opensGLSL}uniform float summerTime;
uniform vec4 crown;
uniform float droop;
uniform highp sampler2D blades;
// Of each tree which block of light it has, and how near the eye a leaf of it is drawn by itself.
uniform highp sampler2D sites;
uniform vec3 armEye;
uniform float leafCount;
uniform float swells[16];
uniform vec3 stalkFoot;
attribute vec2 seat;
// Habit, what its neighbours leave of it, which tree, and for a single leaf which one.
attribute vec4 standing;
${growthGLSL}
vec3 stand;
${treeHabit.replace('attribute vec3 stand;', '')}
`
const leafAt = `
  stand=vec3(standing.xy,crown.y);
  // As leafRows (crownNumbers.ts) writes it.
  float lastBit=step(32768.,seat.x), levelAt=floor(seat.y/8192.)+8.*lastBit, told=mod(seat.y,8192.);
  float ribAt=floor(told/64.);
  #ifdef SINGLE
    int blade=int(standing.w+.5);
  #else
    int blade=int(seat.x-32768.*lastBit+.5);
  #endif
  ivec2 cellAt=ivec2((blade&255)*3,blade>>8);
  vec4 b0=texelFetch(blades,cellAt,0), b1=texelFetch(blades,cellAt+ivec2(1,0),0), b2=texelFetch(blades,cellAt+ivec2(2,0),0);
  vec3 along=normalize(b1.xyz), sky=normalize(b2.xyz);
  float rank=(float(blade)+.5)/leafCount;
  int w1=int(b1.w), w2=int(b2.w);
  vec4 beam=vec4(w1>>16,w2&63,(w2>>6)&63,w2>>12)/63.;
  vec4 leaf=vec4(float(w1&255)/255.,ribAt>126.5?2.:ribAt/63.-1.,rank,float((w1>>8)&255)/255.);
  mat3 frame=mat3(cross(along,sky),along,sky);
  // A slender tree has the same leaves as a broad one. Undo its proportions for
  // each blade, or the leaves of a narrow crown hang like those of a willow.
  vec3 girths=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  vec3 even=pow(girths.x*girths.y*girths.z,1./3.)/girths;
`
const leafBegin = `
  int siteNo=int(standing.z+.5);
  vec2 site=texelFetch(sites,ivec2(siteNo&255,siteNo>>8),0).xy;
  // What its neighbours leave of it.
  float size=b0.w*leafGrowth(b0.xyz,stand.y,stand.z)*swells[int(levelAt)];
  vec3 bud=b0.xyz, twig=bent(bud);
  // Leaves within reach of the eye have a mesh of their own.
  bool within=site.y>0.&&distance((instanceMatrix*vec4(twig,1.)).xyz,armEye)<site.y;
  #ifdef SINGLE
    within=!within;
  #endif
  if(within) size=0.;
  vec3 blade3=position*size;
  // Some leaves are spread almost flat, others hang half closed, and each is
  // turned a little on its stalk.
  float poise=fract(rank*631.7), turn3=.9*(fract(rank*379.3)-.5);
  if(leaf.y<1.5) {
    blade3.z*=mix(.3,1.2,poise)*droop;
    blade3.xz=mat2(cos(turn3),sin(turn3),-sin(turn3),cos(turn3))*blade3.xz;
  }
`
const nodding = `
  if(summerTime>0.){
    // Each blade nods on its own stalk, barely: it is a still summer day.
    float own=rank*811.;
    float quick=smoothstep(0.,.7,summerTime);
    vec3 where=(instanceMatrix*vec4(bud,1.)).xyz;
    float gust=.25+.75*smoothstep(-.2,1.2,sin(dot(where.xz,vec2(-.16,.07))+.74*summerTime));
    float nod=quick*gust*.08*sin(2.6*summerTime+own), roll=quick*gust*.075*sin(3.3*summerTime+own*1.7);
    blade3+=vec3(0.,-blade3.z*nod,blade3.y*nod+blade3.x*roll);
  }
`
const leafEnd = `
  // A leaf that swells for its neighbours grows from the foot of its stalk,
  // which stays on the twig.
  blade3+=stalkFoot*clamp(b0.w-size,-b0.w,b0.w);
  vec3 transformed=twig+even*(frame*blade3);
`
// What a leaf tells its finish.
const varyings = `
uniform vec3 solarDirection;
varying vec4 vLeaf;
varying vec3 vCrown;
varying float vBeam;
varying vec2 vFar;
varying float vExit;
#ifdef CROWN_SUN
// The sun that gets past everything but this crown, known beforehand, or below nought (crowns.ts).
varying float vOuter;
#endif
#ifdef CROWN_LIT
// All other light on a leaf there, as logarithms.
varying vec3 vAround;
${crownLightGLSL}
#endif
`
// For trees nobody comes near, whose leaves are told corner by corner.
const plainLeaves = `
${opensGLSL}uniform float summerTime;
uniform vec4 crown;
attribute vec4 leaf;
attribute vec4 beam;
${growthGLSL}${treeHabit}`
const begin = `
  mat3 place=mat3(instanceMatrix);
  vec3 stretch=vec3(dot(place[0],place[0]),dot(place[1],place[1]),dot(place[2],place[2]));
  vLeaf=leaf;
  #ifdef PIECES
    vLeaf.z=mod(seat.y,64.)/63.;
  #endif
  vLeaf.x=letThrough(vLeaf.x,stand.y);
  // Trees differ in vigour.
  vLeaf.w+=.5*fract(habit*17.3)-.25*step(.0001,habit);
  // Even steps, which the finish finds again exactly: chance taken from a number that is a hair
  // off at every dot strews black dots over the leaf.
  vLeaf.w=floor(512.*vLeaf.w)/512.;
  vec3 fromCentre=transformed-vec3(0.,crown.x-.35*crown.y,0.);
  vCrown=normalize(normalMatrix*(place*(fromCentre/stretch)));
  // The crown was lit from four sides when it was baked. Blend the two
  // that enclose the sun in the frame of this tree.
  vec3 ray=solarDirection*place;
  vec2 side=normalize(ray.xz);
  vec4 near4=max(vec4(0.),vec4(side.x,side.y,-side.x,-side.y));
  near4*=near4;
  vBeam=letThrough(dot(beam,near4),stand.y);
  // The way out of the crown towards the sun.
  vec3 girth3=vec3(1.2*crown.y,1.1*crown.z,1.2*crown.y);
  vec3 inside=(transformed-vec3(0.,crown.x,0.))/girth3, onward=ray/stretch/girth3;
  float a3=dot(onward,onward), b3=dot(inside,onward);
  vExit=max(0.,(sqrt(max(0.,b3*b3-a3*(dot(inside,inside)-1.)))-b3)/a3)+1.5;
  #ifdef CROWN_LIT
    // The block knows the leaf by where it hangs before this tree is bent.
    vec4 around=crownLit(bud,site.x);
    vAround=around.rgb;
    vOuter=around.a;
  #endif
  // How far the tree is, for a finish that changes without steps. The lens
  // counts as it does when a level is chosen.
  vFar.y=habit>0.?fract(habit*41.7):.5;
  vFar.x=distance(cameraPosition,(instanceMatrix*vec4(0.,crown.x,0.,1.)).xyz)*clamp(OPENS,.12,1.4)-crown.y*length(place[0]);
  // Farther off that is less than half a dot.
  float still=smoothstep(50.,80.,distance(cameraPosition,instanceMatrix[3].xyz)*OPENS);
  if(summerTime>0. && still<1.){
    // Boughs swing slowly, further towards their ends.
    vec3 world=(instanceMatrix*vec4(transformed,1.)).xyz;
    float phase=dot(world.xz,vec2(-.16,.07))+.74*summerTime;
    float gust=.16+.84*smoothstep(.35,1.45,sin(phase)+.52*sin(phase*1.43+world.z*.08));
    float limb=.2+.8*smoothstep(1.,4.5,length(transformed.xz));
    vec3 drift=(1.-still)*smoothstep(0.,.7,summerTime)*limb*gust*vec3(.93,.2*sin(phase*2.1),-.36)*(.018+.008*sin(phase*2.7+world.y*.6));
    transformed+=(drift*place)/stretch;
  }
`
const paint = `
  float leafNo=floor(512.*vLeaf.w+.5)/512.;
  // Veins are never evenly spaced, and the two sides of a midrib do not meet.
  float order=17.*(vLeaf.z-.12*abs(vLeaf.y)-.05*vLeaf.y*vLeaf.y);
  order+=.42*step(0.,vLeaf.y)+.4*sin(8.7*vLeaf.z+41.*leafNo+1.3*sign(vLeaf.y))+.16*sin(29.*vLeaf.z+97.*leafNo);
  // Leaves too small to see blend into the round of the crown.
  roundness=fixedRoundness>0.?fixedRoundness:clamp(.04+.13*log2(max(1.,vFar.x/12.)),.04,.6);
  near=fixedRoundness>0.?0.:1.-smoothstep(12.,30.,vFar.x);
  // A dusty, slightly olive upper face. Young leaves at the tips are lighter and
  // the rib is pale. Leaves of chestnut, lime and plane in August send back 1.1
  // to 1.5 times as much green as red, 1.0 to 1.3 under city dust (PROSPECT-D).
  // Fourteen plates give 1.0, and blue at 0.8 of green, where ours had 0.9 and 0.5. Their pale paths
  // and walls keep their colour, so it is not the plates' veil, but they do mute green. We go half way.
  float age=vLeaf.w-.5;
  float outer=smoothstep(.3,.95,vLeaf.x);
  vec3 old=vec3(.082,.088,.048), young=vec3(.138,.149,.079);
  diffuseColor.rgb=mix(old,young,clamp(.14+.75*age+.17*outer,0.,1.));
  // Evergreens are nearly black inside and grey-green outside, never turquoise:
  // in A45522S green is no stronger than red, measured against white stone.
  diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.34,.35,.35),vec3(.86,.91,.73),smoothstep(.35,1.,vLeaf.w)),evergreen);
  // Some trees are bluer and darker, others already yellowing.
  diffuseColor.rgb*=mix(vec3(.84,.88,.92),vec3(1.08,1.04,.94),vFar.y);
  // Each half of a leaflet slopes away from the midrib and takes the light
  // its own way.
  float half1=clamp(vLeaf.y/max(.12,fwidth(vLeaf.y)),-1.,1.);
  diffuseColor.rgb*=1.+(.2*half1+.35*smoothstep(.16,0.,abs(vLeaf.y)))*near;
  if(veins>0.){
    // Side veins leave the midrib in pairs, bend towards the tip and lie
    // sunken, so the lamina swells a little between them.
    if(vLeaf.y<1.5){
      float rib=abs(vLeaf.y);
      float vein=order;
      float sharp=1.-smoothstep(.2,.6,fwidth(vein));
      float f=fract(vein), line=max(.8*smoothstep(.035,.0,abs(f-.5)),1.5*smoothstep(.034,.016,rib));
      diffuseColor.rgb*=1.+sharp*(.42*line+.1*(f-.5)*sign(f-.5)-.03);
      // No two leaves are of one green, and some are blotched with brown.
      float self=fract(sin(leafNo*911.7)*437.5);
      diffuseColor.rgb*=1.+near*(self-.5)*vec3(.34,.16,.3);
      float blot=sin(5.1*vLeaf.z+3.*vLeaf.y+60.*self)+sin(9.7*vLeaf.z-7.*vLeaf.y+90.*self)+.5*sin(23.*vLeaf.z+17.*vLeaf.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.075,.03),.75*sharp*step(.8,self)*smoothstep(1.55,1.8,blot));
      // The rim is a little worn and dry by June.
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.095,.035),.3*sharp*smoothstep(.93,1.,rib));
    } else diffuseColor.rgb=vec3(.108,.118,.06);
  }
  if(!gl_FrontFacing) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.099,.112,.075),.55);
`
const bend = `
  // A mass of leaves too small to see reflects like the crown they form.
  if(veins>0. && vLeaf.y<1.5){
    // Between side veins the lamina swells a little. Any steeper and a leaf in the sun shows
    // stripes of black and white.
    vec3 px=dFdx(-vViewPosition), py=dFdy(-vViewPosition);
    vec3 over=(dFdx(order)*cross(py,normal)+dFdy(order)*cross(normal,px))*sign(dot(px,cross(py,normal)));
    float steep=length(over);
    if(steep>1e-12) normal=normalize(normal-over/steep*.13*cos(6.283*order)*smoothstep(.02,.3,abs(vLeaf.y))*(1.-smoothstep(.15,.5,fwidth(order))));
  }
  if(near>0. && evergreen<.5 && vLeaf.y<1.5){
    // The blade is folded in its corners. A real one rises from its sunken midrib, levels out
    // and droops at the rim, so it has no crease and no half of one tone (A48013).
    vec3 px=dFdx(-vViewPosition), py=dFdy(-vViewPosition);
    vec3 over=(dFdx(vLeaf.y)*cross(py,normal)+dFdy(vLeaf.y)*cross(normal,px))*sign(dot(px,cross(py,normal)));
    float steep=length(over);
    if(steep>1e-12) normal=normalize(normal+over/steep*vLeaf.y*.95*near);
  }
  normal=normalize(mix(normal,normalize(vCrown),roundness));
`
const light = `
  #include <lights_fragment_end>
  // Deep inside, light still arrives through the leaves above, greener at
  // every pass, and from the pale ground below.
  float open=mix(mix(.32,.62,near),2.8,vLeaf.x);
  // Far off, the shade between the leaves is finer than the few that are drawn.
  float shaded=mix(1.,.5,smoothstep(20.,130.,vFar.x));
  open*=shaded;
  // Where the light was traced ahead, a leaf is what it is in the trace: matt paint that lets through as
  // much as it sends back, and greener (bedding.ts).
  float kept=0.;
  #ifdef CROWN_LIT
    kept=1.;
  #endif
  #if NUM_DIR_LIGHTS > 0
    // The baked depth is the chance that the sun reaches a leaf. Up close each
    // leaf is lit or not, which leaves flecks of sun beside deep shade. Far off
    // the few that are drawn stand for many.
    // Half of what was asked for would do before the light was traced. The trace takes it at its word.
    float chance=.04+mix(.46,.92,kept)*fract(sin(leafNo*733.1)*917.3)+.07*sin(11.*vLeaf.z+5.*vLeaf.y+90.*leafNo);
    // What the crowns around take of the sun they take in whole leaves too. As a share of the light it
    // left a faint glow on every leaf of a grove and none of them bright.
    float past=1.;
    #ifdef CROWN_LIT
      past=vOuter<0.?1.:clamp(vOuter,.02,1.);
    #endif
    float fleck=mix(.03*(1.-kept),1.,smoothstep(chance-.17,chance+.17,vBeam*past))/past;
    float beamed=mix(fleck,mix(.03,1.,mix(smoothstep(0.,.42,vBeam),vBeam,kept)),smoothstep(35.,110.,vFar.x));
    float pixel=length(fwidth(vViewPosition));
    // Not worth working out in the shade or far off.
    if(near>.02 && vLeaf.y<1.5 && beamed*directLight.color.g>.02) beamed*=mix(1.,1.9*dapple(vViewPosition,directLight.direction,vBeam,pixel),near);
    // Leaves lie every way, and take half of the sun in the mean. The round of a crown that stands
    // for them far off would take it all on its bright side.
    beamed*=1.-.6*roundness*kept;
    vec3 sunlight=directLight.color*beamed;
    float behind=max(0.,-dot(normal,directLight.direction));
    float glow=pow(max(0.,-dot(geometryViewDir,directLight.direction)),3.);
    sunlight*=mix(1.,shaded,.6);
    reflectedLight.directDiffuse*=beamed*mix(1.,shaded,.6);
    reflectedLight.directSpecular*=beamed*mix(1.3,.5,kept);
    // The wax on a leaf scatters some of the sun before it meets any green, which
    // is why sunlit boughs look pale beside the shade under them.
    reflectedLight.directDiffuse+=(1.-kept)*sunlight*RECIPROCAL_PI*(gl_FrontFacing?.075:.035)*vec3(1.,1.,.88)*max(0.,dot(normal,directLight.direction));
    // Only a leaf the sun strikes directly passes light on.
    vec3 passing=diffuseColor.rgb*vec3(1.2,1.35,.42)*(.55+.6*fract(sin(leafNo*577.3)*311.7));
    // The trace lets the sun through without this second look at how deep the leaf hangs.
    passing=mix(passing*beamed*(behind*.5+.05+.2*glow*behind),diffuseColor.rgb*vec3(1.12,1.26,.72)*behind,kept);
    reflectedLight.directDiffuse+=passing*RECIPROCAL_PI*sunlight;
  #endif
  vec3 green=mix(vec3(.95,1.,.78),vec3(1.),smoothstep(0.,.7,open));
  // In the shade a leaf takes its light from the gap it faces, and its foot
  // lies under the next leaf, so that no two layers are of one green.
  float upward=(vec4(normal,0.)*viewMatrix).y;
  // How much light the place itself gets, about 1.5 and more beside a street and
  // half that in the middle of a grove. There the leaves have more leaves behind
  // them and no sky, so little comes through and the shade is deep.
  float place=dot(reflectedLight.indirectDiffuse,vec3(PI))/max(.003,diffuseColor.r+diffuseColor.g+diffuseColor.b);
  float clearing=smoothstep(.2,1.5,place);
  open*=.6+.4*clearing;
  // In traced light it is as bright from below as from above, for what falls on one side comes through
  // on the other. Without that a grove is black over one's head. Its leaves differ less, too: where some
  // were left darker than any in the trace, a crown against the light was black between its bright rims.
  float apart=mix(mix(.5,1.45,smoothstep(-.5,.9,upward)),mix(.9,1.1,smoothstep(-.5,.9,upward)),kept)*mix(1.,.62+.76*fract(sin(leafNo*431.3)*613.1),1.-.6*kept)*mix(mix(.72,.9,kept),mix(1.2,1.1,kept),vLeaf.z);
  // A leaf lets through nearly as much of the sky behind it as it sends back.
  reflectedLight.indirectDiffuse*=1.9*open*green*mix(1.,apart,near*step(vLeaf.y,1.5));
  #ifdef USE_ENVMAP
    // The light of a photograph is filled up for its stone in the shade. Leaves need
    // no more of it: before Monaco (A45403) they are the darkest thing in the plate.
    reflectedLight.indirectDiffuse*=mix(1.,.2,smoothstep(.6,2.4,envMapIntensity));
    // From below, a leaf shows the sky it lets through.
    // Single leaves glow yellow against it, and layers of them close up dark.
    // Across a street no single leaf stands out from its cluster.
    float layer=smoothstep(.06,.75,vLeaf.x)*mix(1.,.6+.75*min(vLeaf.w,1.),.35+.65*near);
    vec3 through=mix(vec3(1.,1.19,.51),mix(vec3(2.65,3.1,1.38),vec3(4.55,5.2,2.05),near),min(1.,layer*layer))*(1.-.3*near*smoothstep(.12,.0,abs(vLeaf.y)));
    float beneath=-(vec4(normal,0.)*viewMatrix).y;
    float seen=.25+.75*clearing;
    #ifdef BOUNCE
      // Under a grove there is hardly any sky to let through.
      seen*=.12+.88*smoothstep(.05,.6,crownSky);
    #endif
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.2,.19,.115)*min(envMapIntensity,1.2)*smoothstep(.1,1.,beneath)*through*seen;
  #endif
  #ifdef CROWN_LIT
    // Where the light was traced, it knows the crowns, the street and the leaves above. One
    // leaf takes more of it than the next by the gap it faces. The cells of a dense yew hold more of
    // its dark inside than anyone sees: beside the sunlit path A45406S gives .077, the trace .025 to
    // .085, and the cells gave .011 when doubled, .022 at five times.
    {
      // A tree that has moved since the trace, or whose light is still on its way, has what a
      // crown in the same kind of place has, less towards its inside. With the look of leaves
      // without traced light it shone pale beside its neighbours (A46192S).
      vec3 around=vOuter<-1.5?vec3(.92,1.,1.04)*mix(.1,.62,smoothstep(0.,.8,vLeaf.x))*mix(.35,1.,clearing):exp2(vAround);
      // Held against light traced for every dot, the darker the place the more its cells fell short: they
      // take the mean of all leaves, and one sees the outer ones. In a grove it was half. What comes
      // through many leaves is greener too, but needles let nothing through.
      around*=min(2.2,pow(.5/max(.01,around.g),.45))*mix(vec3(.92,1.1,.62),vec3(1.12,1.02,.85),evergreen);
      reflectedLight.indirectDiffuse=diffuseColor.rgb*RECIPROCAL_PI*${softUnit.toFixed(5)}*softTone*around*mix(1.,apart,(1.-smoothstep(35.,110.,vFar.x))*step(vLeaf.y,1.5))*mix(mix(.95,1.3,smoothstep(0.,.6,vLeaf.x)),vOuter<-1.5?2.2:11.,evergreen);
      open=min(open,2.*around.g);
    }
  #endif
  // Waxy upper faces mirror a pale sky, which greys the lit boughs.
  reflectedLight.indirectSpecular*=min(open*open,1.8)*(gl_FrontFacing?mix(.8,1.25,near):.4)*(1.-.85*kept);
`
type Pull = {
  form: number
  /** Whether it is a list of single leaves. */
  single?: boolean
  veins: boolean
  map: T.DataTexture
  sites: T.DataTexture
  eye: T.Vector3
  leaves: number
  levels: CrownLevel[]
  foot: T.Vector3
}
/** The finish of a crown: in pieces with `pull`, or of a plain mesh for trees nobody comes near. */
function crownMaterial(clock: { value: number }, crown: T.Vector4, round: number, pull?: Pull) {
  const material = new T.MeshStandardMaterial({ roughness: 0.5, side: T.DoubleSide })
  material.defines = {
    ...material.defines,
    // Veins and folds are finer than a dot on a leaf of a few dots.
    SMALL_AT_CORNERS: '',
    SUN_TAPS: 5,
    CROWN_LIGHT: '.38',
    SUN_CLEAR: 'vExit',
    ...(pull && {
      PIECES: '',
      ...(pull.single && { SINGLE: '' }),
      ...(lightKept && { CROWN_SUN: 'vOuter', CROWN_LIT: '' }),
    }),
  }
  material.onBeforeCompile = (shader) => {
    if (pull) pulls(shader, clock, crown, pull)
    else
      Object.assign(shader.uniforms, {
        summerTime: clock,
        opening,
        crownGrowth,
        crown: { value: crown },
      })
    shader.uniforms.fixedRoundness = { value: round }
    shader.uniforms.evergreen = { value: Math.max(0, crown.w) }
    shader.uniforms.veins = { value: Number(pull?.veins ?? false) }
    if (pull && lightKept) Object.assign(shader.uniforms, crownUniforms(pull.form))
    shader.vertexShader =
      (pull ? leaves : plainLeaves) +
      varyings +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          pull
            ? leafAt + 'vec3 objectNormal=frame*(normal*vec3(droop,droop,1.))/even;'
            : 'vec3 objectNormal=normal;',
        )
        .replace(
          '#include <begin_vertex>',
          (pull ? leafBegin + nodding + leafEnd : 'vec3 transformed=bent(position);') + begin,
        )
    shader.fragmentShader =
      'uniform float fixedRoundness, veins, evergreen; float roundness, near; varying vec4 vLeaf; varying vec3 vCrown; varying float vBeam; varying vec2 vFar;\n#ifdef CROWN_LIT\nvarying vec3 vAround;\n#endif\n' +
      dapple +
      shader.fragmentShader
        .replace('#include <map_fragment>', paint)
        .replace('#include <normal_fragment_maps>', bend)
        .replace('#include <lights_fragment_end>', light)
  }
  material.customProgramCacheKey = () => 'tree-leaf' + (pull ? '-pieces' : '')
  return material
}
function pulls(
  shader: { uniforms: Record<string, T.IUniform> },
  clock: { value: number },
  crown: T.Vector4,
  { map, sites, eye, leaves, levels, foot }: Pull,
) {
  Object.assign(shader.uniforms, {
    summerTime: clock,
    opening,
    crownGrowth,
    crown: { value: crown },
    droop: { value: crown.w < 0 ? 1 + crown.w : 1 },
    blades: { value: map },
    sites: { value: sites },
    armEye: { value: eye },
    leafCount: { value: leaves },
    swells: { value: Float32Array.from({ length: 16 }, (_, i) => levels[i]?.swell ?? 1) },
    stalkFoot: { value: foot },
  })
}
/** The sun sees the same leaves, but for the wind. */
function crownShade(clock: { value: number }, crown: T.Vector4, pull: Pull) {
  const material = new T.MeshDepthMaterial({ side: T.DoubleSide })
  material.onBeforeCompile = (shader) => {
    pulls(shader, clock, crown, pull)
    shader.vertexShader =
      leaves + shader.vertexShader.replace('#include <begin_vertex>', leafAt + leafBegin + leafEnd)
  }
  material.customProgramCacheKey = () => 'tree-depth'
  return material
}

// The forms in src/plants/trees.bin: two chestnuts, an elm, a clipped chestnut, a
// locust, a cedar, a yew, a young fir, a young poplar, the club's forked chestnut, a round
// chestnut, the five that were traced from plates, the last of them an elm, and a tufted chestnut.
/** The wood of a form with every twig. How much of it shows from afar the pieces tell. */
// The finest wood that is drawn from so many metres on. Twigs show through a thin crown.
const woods: [from: number, ...Limb][] = [
  [0, 0, false, 1],
  [7, 0.0066, false, 1],
  [12, 0.0085, false, 2],
  [20, 0.009, true, 2],
  [32, 0.02, true, 2],
  [50, 0.055, true, 3],
  [85, 0.1, true, 4],
  [250, 0.1, true, 12],
]
export const limbsOf = (form: number) =>
  woods.map(([, least, coarse, skip]): Limb =>
    sparse(form) ? [0.25 * least, coarse, 1] : [least, coarse, skip],
  )
const sparse = (form: number) => speciesOf(form) === 2
const woodOff = woods.map(([from]) => offAt(from))
// Conifers are fully dark, and the locust at the gate nearly so (A46137S).
const darkness = [0, 0, 0.8, 1, 0]
const clippedCone = 6
// Below nought: how much flatter than usual the leaves of a form spread. The level tiers of the
// tufted chestnut (A45409S), and the open hands of the young ones before Provence (A46192S).
const flatter: Record<number, number> = { 16: -0.45, 17: -0.45, 18: -0.45, 19: -0.45 }
const leafy = (form: number) => speciesOf(form) < 2 || speciesOf(form) === 4
const crownOf = (tree: Tree, form: number) =>
  new T.Vector4(
    0.5 * (tree.top + tree.base),
    tree.radius,
    0.5 * (tree.top - tree.base),
    // The clipped cones are evergreens with broad leaves.
    form === clippedCone ? 1 : (flatter[form] ?? darkness[speciesOf(form)]),
  )

// The trees of the whole fair are a few shapes, so they come early and stay, and whoever jumps anywhere
// finds them there. In metres of error.
const crownStays: Everywhere = { outline: 0.3, later: 0.15 }
const woodStays: Everywhere = { outline: 0.5, later: 0.05 }

// For belts of trees nobody walks up to: crown only, and no wind. Scale an
// instance by treeScale(height). Instance matrices must be in world space,
// because the sun's path reads them directly.
export function distantCrown(tree: Tree, form: number, leaves = 240) {
  return {
    geometry: crownGeometry(tree, leaves, leafShape('plate', speciesOf(form)), 0.9),
    material: crownMaterial({ value: 0 }, crownOf(tree, form), 0.55),
  }
}

// Trees whose outline was fitted to a photograph keep the form as grown.
export const habitOf = ({ x, z, exact, garden, lean, wall, clipped }: Planting) =>
  exact || garden || lean || wall || clipped
    ? 0
    : 0.05 + 0.95 * T.MathUtils.euclideanModulo(x * 0.3183 + z * 0.1171, 1)
const woodDepth = new T.MeshDepthMaterial({ side: T.DoubleSide })
woodDepth.onBeforeCompile = (shader) => {
  shader.uniforms.crownGrowth = crownGrowth
  shader.vertexShader =
    treeHabit +
    'attribute vec4 leaf;\n' +
    shader.vertexShader
      .replace('void main() {', roundWood + 'void main() {')
      .replace('#include <begin_vertex>', 'vec3 transformed=bent(rounded(position,leaf.y));')
}
woodDepth.customProgramCacheKey = () => 'wood-depth'

/**
 * The farthest that any habit bends what lies in this ball, with a little more for the wind and for
 * limbs kept round (roundWood).
 */
export function bendsAtMost(x: number, y: number, z: number, radius: number) {
  const out = Math.hypot(x, z) + radius
  const aside =
    0.4 * Math.SQRT2 * T.MathUtils.smoothstep(y + radius, 1.5, 6) +
    0.32 * out * T.MathUtils.smoothstep(out, 0.3, 2.6)
  return Math.hypot(aside, T.MathUtils.smoothstep(out, 0.8, 4.5)) + swings
}
// Where the stalk of a leaf of unit size begins, by species.
const feet = [
  [0, -0.8, -0.33],
  [0, -0.55, 0.13],
]
const footOf = (species: number) =>
  new T.Vector3(...((feet[species === 4 ? 1 : species] ?? [0, 0, 0]) as [number, number, number]))

type Left = { blocks: Growth['blocks']; of: Map<Planting, number> }
/**
 * Plants all grown trees. Gives what lists the leaves within reach of the visitor anew once they have
 * moved. Everything else about the trees stays as it is.
 */
export function plantCrowns(
  scene: T.Scene,
  grown: Tree[],
  rows: Planting[][],
  bark: T.Material,
  clock: { value: number },
  matrixOf: (site: Planting) => T.Matrix4,
  /** What its neighbours leave of each tree. */
  { blocks, of: blockOf }: Left = { blocks: new Uint8Array(0), of: new Map() },
) {
  const visitor = new T.Vector3(Infinity, 0, 0)
  const forms = grown.flatMap((tree, form) => {
    if (!rows[form].length) return []
    const crown = crownOf(tree, form)
    const reach = new T.Box3(
      new T.Vector3(-tree.radius - 1.6, 0, -tree.radius - 1.6),
      new T.Vector3(tree.radius + 1.6, tree.top + 0.5, tree.radius + 1.6),
    )
    const stands: Stand[] = rows[form].map((t) => {
      const matrix = matrixOf(t)
      return {
        matrix,
        box: reach.clone().applyMatrix4(matrix),
        habit: habitOf(t),
        block: blockOf.get(t) ?? 0,
        // The same leaves on a small plant are small, so judge it as if near.
        size: t.clipped || t.fir ? matrix.elements[5] : 1,
      }
    })
    const { texels, grown: pieces } = crownNumbers(tree, form)
    const levels = crownLevels(form, tree.count)
    // For each tree its block of light and how near its leaves are drawn one by one.
    const sites = new T.DataTexture(
      new Float32Array(2 * 256 * Math.ceil(stands.length / 256)),
      256,
      Math.ceil(stands.length / 256),
      T.RGFormat,
      T.FloatType,
    )
    const told = sites.image.data as Float32Array
    whenCrownsLit(() => {
      stands.forEach(({ matrix: { elements: m } }, i) => (told[2 * i] = litBlock(m[12], m[14])))
      sites.needsUpdate = true
    })
    sites.needsUpdate = true
    const pull: Pull = {
      form,
      map: leafTexture(texels),
      sites,
      eye: new T.Vector3(),
      leaves: tree.count,
      levels,
      foot: footOf(speciesOf(form)),
      veins: leafy(form),
    }
    const write = leafWriter(levels)
    const source = Object.assign(() => new Uint8Array(0), {
      steps: async (step: number) => piecesOf(pieces, step, write),
      top: () => piecesOf(pieces, -1, write),
    })
    const box = reach.clone()
    const shape = standIn(
      {
        lists: crownLists.map((list) => ({ ...list })),
        box: [...box.min.toArray(), ...box.max.toArray()],
        triangles: levels[0].corners * (tree.count / 3),
      },
      { head: pieces.head, source },
    )
    shape.userData.everywhere = crownStays
    const wood = limbsFrom(tree, limbsOf(form), woodOff)
    wood.userData.everywhere = woodStays
    const place = (g: T.BufferGeometry, material: T.Material, shade: T.Material, name: string) => {
      const mesh = new T.InstancedMesh(g, material, stands.length)
      stands.forEach(({ matrix }, i) => mesh.setMatrixAt(i, matrix))
      mesh.customDepthMaterial = shade
      mesh.computeBoundingSphere()
      g.userData.bends = bendsAtMost
      mesh.castShadow = mesh.receiveShadow = true
      mesh.userData.customFinish = true
      mesh.name = `Trees ${form} · ${name}`
      scene.add(mesh)
      return mesh
    }
    wood.setAttribute(
      'stand',
      new T.InstancedBufferAttribute(
        new Float32Array(stands.flatMap(({ habit, block }) => [habit, block, tree.radius])),
        3,
      ),
    )
    place(wood, bark, woodDepth, 'wood')
    shape.setAttribute(
      'standing',
      new T.InstancedBufferAttribute(
        new Float32Array(stands.flatMap(({ habit, block }, i) => [habit, block, i, 0])),
        4,
      ),
    )
    const whole = place(
      shape,
      crownMaterial(clock, crown, 0, pull),
      crownShade(clock, crown, pull),
      'leaves',
    )
    // For the tools that trace the light (tools/exportFair.js, tools/exportBounce.js).
    Object.assign(whole.userData, { crown })

    const fine = leafShape('fine', speciesOf(form))
    const single = singleLeaf(fine)
    const balls = ballPages(1, 'ballAt', 11)
    balls.take(0, armLeaves)
    const near = new T.InstancedMesh(
      single,
      crownMaterial(clock, crown, 0, { ...pull, single: true }),
      armLeaves,
    )
    near.instanceMatrix.setUsage(T.DynamicDrawUsage)
    near.frustumCulled = false
    near.count = 0
    near.visible = false
    near.receiveShadow = true
    near.userData.customFinish = true
    near.name = `Trees ${form} · within reach`
    staysIn(near, balls.own)
    scene.add(near)
    // The finish folds a leaf by up to 1.2.
    const widest =
      1.3 *
      Math.max(
        ...fine.rib.map((_, i) => Math.hypot(...(fine.position.slice(3 * i, 3 * i + 3) as number[]))),
      )
    const pick = reacher(tree, pieces, stands, blocks, widest)
    let held: number[] = []
    const list = (eye: T.Vector3) => {
      const { close, long, tree: which, leaves, balls: round } = pick(eye)
      if (!close.length && !held.length) return
      for (const row of held) told[2 * row + 1] = 0
      close.forEach((row, k) => (told[2 * row + 1] = long[k]))
      held = close
      sites.needsUpdate = true
      pull.eye.copy(eye)
      const standing = single.getAttribute('standing') as T.InstancedBufferAttribute
      leaves.forEach((leaf, i) => {
        const row = close[which[i]],
          { matrix, habit, block } = stands[row]
        near.setMatrixAt(i, matrix)
        standing.setXYZW(i, habit, block, row, leaf)
      })
      near.count = leaves.length
      near.visible = leaves.length > 0
      near.instanceMatrix.needsUpdate = standing.needsUpdate = true
      const from = balls.begins(0)
      balls.own.at.set(round, 4 * from)
      balls.touch(from, from + leaves.length)
    }
    return [list]
  })
  return (eye: T.Vector3) => {
    // Also passes over a picture whose camera is not yet a number.
    if (!(visitor.distanceTo(eye) > 0.12)) return
    visitor.copy(eye)
    for (const list of forms) list(eye)
  }
}

/** A single leaf in every detail, with room for as many as are within reach. */
function singleLeaf(shape: ReturnType<typeof leafShape>) {
  const g = new T.BufferGeometry()
  const rows = leafRows(shape),
    n = shape.rib.length
  const some = (from: number, to: number) =>
    Uint16Array.from(
      { length: n * (to - from) },
      (_, i) => rows[8 * Math.floor(i / (to - from)) + from + (i % (to - from))],
    )
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(shape.position), 3))
  g.setAttribute('normal', new T.BufferAttribute(new Int8Array(some(4, 6).buffer), 4, true))
  g.setAttribute('seat', new T.BufferAttribute(some(6, 8), 2))
  g.setIndex(shape.index)
  const standing = new T.InstancedBufferAttribute(new Float32Array(4 * armLeaves), 4)
  g.setAttribute('standing', standing.setUsage(T.DynamicDrawUsage))
  g.setAttribute(
    'ballAt',
    new T.InstancedBufferAttribute(
      Float32Array.from({ length: armLeaves }, (_, i) => i),
      1,
    ),
  )
  return g
}
