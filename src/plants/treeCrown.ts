import * as T from 'three'
import type { Planting } from './foliage.ts'
import { sides, type Openness } from './hiddenBoughs.ts'
import { closeCity, leavesInGlass, roughPlants } from '../kit/kit.ts'
import type { PlantsFor } from '../renderer/around.ts'
import { between, cutsOf } from '../renderer/windows.ts'
import { lampShadow } from '../places/bridge/bridgeLights.ts'
import { softUnit } from '../light/air.ts'
import { crownLightGLSL, crownUniforms, litBlock, whenCrownsLit } from '../light/crowns.ts'
import { lightKept } from '../light/name.ts'
import { onlyOnCard } from '../renderer/pictures.ts'
import { staysIn } from '../renderer/joined.ts'
import { formFor, forms as standIns } from '../renderer/standIns.ts'
import { staticBatches } from '../renderer/staticBatches.ts'
import {
  cardBegin,
  cardFrom,
  cardFragment,
  cardGeometry,
  cardPaint,
  cardVarying,
  crownViews,
  enoughTrees,
  windowScale,
  type Views,
} from './crownCards.ts'
import { viewsText } from '../marquetry/storedViews.ts'
import { dapple, roundWood, treeHabit } from './treeMaterial.ts'
import {
  armLength,
  armLeaves,
  armTrees,
  bender,
  crownWork,
  siteLong,
  swings,
  type CrownAnswer,
  type CrownAsk,
  type Fit,
  type FormFacts,
  type Picked,
  type Sorted,
} from './crownWork.ts'
import { crownsBeside } from './crownsBeside.ts'
import { ballPages } from '../marquetry/balls.ts'
import type { Everywhere } from '../marquetry/store.ts'
import { opening, opensGLSL } from './opening.ts'
import { crownGrowth, growthGLSL, type Growth } from './neighbours.ts'
import { limbs as limbsFrom } from './limbs.ts'
import type { Limb } from './limbs.worker.ts'
import type { Tree } from './treeMesh.ts'
import {
  bunch,
  rowsOf,
  crownGeometry,
  crownNumbers,
  leafShape,
  speciesOf,
  type Blade,
  type Shape,
} from './crownNumbers.ts'

export { crownGeometry, leafShape, speciesOf }

// Crowns with every leaf modelled, grown by tools/plants/grow.mjs. Leaves are
// opaque, so the front of a crown hides the rest at no cost, and no cutout or
// coverage mask is involved. Distance is stochastic simplification (Cook et
// al. 2007): leaves come in an order whose every prefix covers the crown. A
// tree draws the first share and enlarges it to keep the area of the whole.
// Leaves hidden inside the crown come last, so the rest grow a little less.

// One instance draws this many leaves. A handful of vertices per instance
// would leave the vertex stage half empty.
function bunchGeometry(shape: Shape, bunch: number) {
  const g = new T.BufferGeometry()
  const n = shape.rib.length
  const position = new Float32Array(3 * n * bunch),
    data = new Int8Array(4 * n * bunch),
    seat = new Uint8Array(4 * n * bunch)
  const index = new Uint16Array(shape.index.length * bunch)
  for (let k = 0; k < bunch; k++) {
    position.set(shape.position, 3 * n * k)
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < 3; c++) data[4 * (n * k + i) + c] = Math.round(127 * shape.normal[3 * i + c])
      seat[4 * (n * k + i)] = k
      seat[4 * (n * k + i) + 1] = 64 + 60 * shape.rib[i]
      seat[4 * (n * k + i) + 2] = 255 * shape.along[i]
    }
    shape.index.forEach((v, i) => (index[shape.index.length * k + i] = v + n * k))
  }
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setAttribute('normal', new T.BufferAttribute(data, 4, true))
  g.setAttribute('seat', new T.BufferAttribute(seat, 4))
  g.setIndex(new T.BufferAttribute(index, 1))
  return g
}

function leafTexture(data: Float32Array<ArrayBuffer>) {
  const wide = 256 * 3
  const map = new T.DataTexture(data, wide, data.length / (4 * wide), T.RGBAFormat, T.FloatType)
  map.needsUpdate = true
  return onlyOnCard(map)
}

const head = `
${opensGLSL}uniform float summerTime;
uniform vec3 solarDirection;
uniform vec4 crown;
uniform float droop;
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
#ifdef PULL
  uniform highp sampler2D blades;
  uniform highp sampler2D trees;
  uniform int orderFrom, farFrom, picked;
  uniform float leafCount;
  uniform vec3 stalkFoot;
  attribute vec4 seat;
  // Tree, whether the bunch is a cluster of all leaves or one of those shown far off, and which.
  attribute float bunchAt;
#else
  attribute vec4 leaf;
  attribute vec4 beam;
#endif
${growthGLSL}`
// Bunches of one tree share its matrix, share of leaves and habit, one row of a
// texture for each tree of a form. An instance only says which bunch it is.
const treeAt = `
mat4 treeMatrix;
float share,block;
int blade;
#define instanceMatrix treeMatrix
`
const treeStart = `
  int tree;
  #ifdef CARD
    tree=int(bunchAt);
  #else
  if(picked>0){
    // A list of single leaves, each with its tree.
    int at=int(texelFetch(trees,ivec2((gl_InstanceID>>2)%6,picked+gl_InstanceID/24),0)[gl_InstanceID&3]);
    tree=at>>15;blade=at&32767;
  } else {
    // A whole number already. From tree 2048 on a half more no longer fits a float, and
    // rounds up to the next bunch: past the last leaf, that is one as large as a street.
    int at=int(bunchAt);
    tree=at>>12;
    blade=(at&2047)*16+int(seat.x+.5);
    blade=int(texelFetch(blades,ivec2((blade>>2)%768,((at&2048)!=0?orderFrom:farFrom)+(blade>>2)/768),0)[blade&3]);
  }
  #endif
  treeMatrix=mat4(texelFetch(trees,ivec2(0,tree),0),texelFetch(trees,ivec2(1,tree),0),texelFetch(trees,ivec2(2,tree),0),texelFetch(trees,ivec2(3,tree),0));
  vec4 traits=texelFetch(trees,ivec2(4,tree),0);
  share=traits.x;block=traits.z;
  stand=vec3(traits.yw,crown.y);
`
const startNormal = `
  #ifdef CARD
    vec3 objectNormal=vec3(0.,1.,0.);
  #elif defined(PULL)
    ivec2 cellAt=ivec2((blade&255)*3,blade>>8);
    vec4 b0=texelFetch(blades,cellAt,0), b1=texelFetch(blades,cellAt+ivec2(1,0),0), b2=texelFetch(blades,cellAt+ivec2(2,0),0);
    vec3 along=normalize(b1.xyz), sky=normalize(b2.xyz);
    float rank=(float(blade)+.5)/leafCount;
    int w1=int(b1.w), w2=int(b2.w);
    vec4 beam=vec4(w1>>16,w2&63,(w2>>6)&63,w2>>12)/63.;
    vec4 leaf=vec4(float(w1&255)/255.,(seat.y-64.)/60.,rank,float((w1>>8)&255)/255.);
    mat3 frame=mat3(cross(along,sky),along,sky);
    // A slender tree has the same leaves as a broad one. Undo its proportions for
    // each blade, or the leaves of a narrow crown hang like those of a willow.
    vec3 girths=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vec3 even=pow(girths.x*girths.y*girths.z,1./3.)/girths;
    vec3 objectNormal=frame*(normal*vec3(droop,droop,1.))/even;
  #else
    vec3 objectNormal=normal;
  #endif
`
const begin = `
  mat3 place=mat3(instanceMatrix);
  vec3 stretch=vec3(dot(place[0],place[0]),dot(place[1],place[1]),dot(place[2],place[2]));
  vLeaf=leaf;
  #ifdef PULL
    // The last leaves of the share close one by one while the rest swell.
    float present=1.-smoothstep(share*.88,share,rank);
    if(share>=1.) present=1.;
    // What its neighbours leave of it.
    if(present>0.) present*=leafGrowth(b0.xyz,stand.y,stand.z);
    float size=b0.w*present*pow(min(1.,share*.95+.05*step(1.,share)),-.46);
    vec3 bud=b0.xyz;
    // Leaves within reach of the eye have a mesh of their own.
    vec4 arm=texelFetch(trees,ivec2(5,tree),0);
    if(arm.w>0. && (distance((instanceMatrix*vec4(bent(bud),1.)).xyz,arm.xyz)<arm.w)!=(picked>0)) size=0.;
    vec3 blade3=position*size;
    // Some leaves are spread almost flat, others hang half closed, and each is
    // turned a little on its stalk.
    float poise=fract(rank*631.7), turn3=.9*(fract(rank*379.3)-.5);
    if(leaf.y<1.5) {
      blade3.z*=mix(.3,1.2,poise)*droop;
      blade3.xz=mat2(cos(turn3),sin(turn3),-sin(turn3),cos(turn3))*blade3.xz;
    }
    if(summerTime>0.){
      // Each blade nods on its own stalk, barely: it is a still summer day.
      float own=rank*811.;
      float quick=smoothstep(0.,.7,summerTime);
      vec3 where=(instanceMatrix*vec4(bud,1.)).xyz;
      float gust=.25+.75*smoothstep(-.2,1.2,sin(dot(where.xz,vec2(-.16,.07))+.74*summerTime));
      float nod=quick*gust*.08*sin(2.6*summerTime+own), roll=quick*gust*.075*sin(3.3*summerTime+own*1.7);
      blade3+=vec3(0.,-blade3.z*nod,blade3.y*nod+blade3.x*roll);
    }
    // A leaf that swells for its neighbours grows from the foot of its stalk,
    // which stays on the twig.
    blade3+=stalkFoot*clamp(b0.w-size,-b0.w,b0.w);
    vec3 transformed=bent(bud)+even*(frame*blade3);
    vLeaf.z=seat.z/255.;
  #else
    vec3 transformed=bent(leftOf(position));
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
    vec4 around=crownLit(bud,block);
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
  #ifndef CARD
  if(!gl_FrontFacing) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.099,.112,.075),.55);
  #endif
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
    #ifdef CARD
      // Many leaves in one dot: what those facing either way send back and let through.
      vec2 leaves2=mix(cSun,max(vec2(0.),vec2(1.,-1.)*dot(cCrown,directLight.direction)),roundness);
      reflectedLight.directDiffuse=directLight.color*RECIPROCAL_PI*diffuseColor.rgb*leaves2.x;
      behind=leaves2.y;
      reflectedLight.directSpecular=directLight.color*cSheen;
    #endif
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
  picked?: number
  veins: boolean
  map: T.DataTexture
  trees: T.DataTexture
  leaves: number
  /** How long the list of its clusters is. */
  listed: number
  foot: T.Vector3
  /** One card stands for the whole tree. */
  card?: boolean
  /** What it is drawn from. */
  views?: Record<'views0' | 'views1' | 'views2' | 'cardMiddle' | 'cardRadius', { value: unknown }>
}
// A crown drawn as one mesh: a leaf without room is drawn in to where it begins.
const leavesLeft = `
#ifdef BUDS
  attribute vec3 bud;
  vec3 leftOf(vec3 p){ return mix(bud,p,leafGrowth(bud,stand.y,stand.z)); }
#else
  #define leftOf(p) p
#endif
`
function crownMaterial(
  clock: { value: number },
  crown: T.Vector4,
  round: number,
  pull?: Pull,
  buds = false,
) {
  const material = new T.MeshStandardMaterial({ roughness: 0.5, side: T.DoubleSide })
  material.defines = {
    ...material.defines,
    SUN_TAPS: 5,
    CROWN_LIGHT: '.38',
    SUN_CLEAR: 'vExit',
    ...(buds && { BUDS: '' }),
    ...(pull && {
      PULL: '',
      ...(pull.card && { CARD: '' }),
      ...(lightKept && { CROWN_SUN: 'vOuter', CROWN_LIT: '' }),
    }),
  }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.summerTime = clock
    shader.uniforms.opening = opening
    shader.uniforms.crown = { value: crown }
    shader.uniforms.fixedRoundness = { value: round }
    shader.uniforms.evergreen = { value: Math.max(0, crown.w) }
    shader.uniforms.droop = { value: crown.w < 0 ? 1 + crown.w : 1 }
    shader.uniforms.veins = { value: Number(pull?.veins ?? false) }
    let parts = { paint, bend, light }
    if (pull) {
      shader.uniforms.blades = { value: pull.map }
      shader.uniforms.trees = { value: pull.trees }
      const orderFrom = Math.ceil(pull.leaves / 256)
      shader.uniforms.orderFrom = { value: orderFrom }
      shader.uniforms.farFrom = { value: orderFrom + rowsOf(pull.listed) }
      shader.uniforms.picked = { value: pull.picked ?? 0 }
      shader.uniforms.leafCount = { value: pull.leaves }
      if (lightKept) Object.assign(shader.uniforms, crownUniforms(pull.form))
      shader.uniforms.stalkFoot = { value: pull.foot }
    }
    shader.uniforms.crownGrowth = crownGrowth
    shader.vertexShader =
      head +
      (pull ? treeHabit.replace('attribute vec3', 'vec3') : treeHabit + leavesLeft) +
      shader.vertexShader
        .replace('#include <beginnormal_vertex>', startNormal)
        .replace('#include <begin_vertex>', begin)
    if (pull?.card) {
      Object.assign(shader.uniforms, pull.views)
      shader.vertexShader = shader.vertexShader
        .replace(begin, cardBegin)
        .replace(
          '#include <common>',
          'uniform float cardMiddle, cardRadius;\n' + cardVarying + viewsText + '#include <common>',
        )
      const own = (text: string) =>
        text
          .replace(/\bvLeaf\b/g, 'cLeaf')
          .replace(/\bvBeam\b/g, 'cBeam')
          .replace(/\bvCrown\b/g, 'cCrown')
      parts = { paint: cardPaint + own(paint), bend: own(bend), light: own(light) }
    }
    if (pull)
      shader.vertexShader = shader.vertexShader.replace(
        'void main() {',
        treeAt + 'void main() {\n' + treeStart,
      )
    // Shadow passes have no normals to begin with.
    if (!shader.vertexShader.includes('vec3 objectNormal'))
      shader.vertexShader = shader.vertexShader.replace('mat3 place=', startNormal + 'mat3 place=')
    shader.fragmentShader =
      'uniform float fixedRoundness, veins, evergreen; float roundness, near; varying vec4 vLeaf; varying vec3 vCrown; varying float vBeam; varying vec2 vFar;\n#ifdef CROWN_LIT\nvarying vec3 vAround;\n#endif\n' +
      dapple +
      (pull?.card ? cardVarying + cardFragment : '') +
      shader.fragmentShader
        .replace('#include <map_fragment>', parts.paint)
        .replace('#include <normal_fragment_maps>', parts.bend)
        .replace('#include <lights_fragment_end>', parts.light)
  }
  material.customProgramCacheKey = () =>
    'tree-leaf' + (pull ? '-pull' : '') + (pull?.card ? '-card' : '')
  return material
}

// Eye distances at the walking field of view, the shape a leaf takes and the
// finest wood drawn. Wood goes by the distance of the tree. Leaves go in clusters,
// each by its own, so the far side of a crown is not drawn as finely as the near.
export const crownLevels = [
  { to: 1.2, blade: 'star', wood: 0, coarse: false, skip: 1 },
  { to: 7, blade: 'star', wood: 0, coarse: false, skip: 1 },
  { to: 12, blade: 'star', wood: 0.0066, coarse: false, skip: 1 },
  { to: 20, blade: 'fan', whole: true, wood: 0.0085, coarse: false, skip: 2 },
  { to: 32, blade: 'fan', wood: 0.009, coarse: true, skip: 2 },
  { to: 50, blade: 'hand', wood: 0.02, coarse: true, skip: 2 },
  { to: 85, blade: 'chip', wood: 0.055, coarse: true, skip: 3 },
  { to: Infinity, blade: 'pair', wood: 0.1, coarse: true, skip: 4 },
  // No tree is this far off. It is for the bunches that hide behind others (hiddenBoughs.ts).
  { to: Infinity, blade: 'one', wood: 0.1, coarse: true, skip: 4 },
] as const
// Share of the leaves drawn at each distance. The rest of the area goes into
// larger leaves, so this sets how large a leaf looks: about 17 thousandths of
// the distance at 30 m, 10 at 50 m, 6 at 100 m and 4.5 from 200 m on. Leaves
// any larger make a far crown look like a heap of plates.
const shares = [
  [70, 1],
  [110, 0.21],
  [150, 0.125],
  [210, 0.073],
  [300, 0.038],
  [600, 0.0095],
]
export const crownShare = (distance: number) => {
  // Asked for every tree of the fair in every picture, so nothing is made anew here.
  let i = 0
  while (i < shares.length && shares[i][0] <= distance) i++
  if (i < 1 || i === shares.length) return i ? 0.0095 : 1
  const from = shares[i - 1],
    to = shares[i]
  const a = from[0],
    p = from[1],
    b = to[0],
    q = to[1]
  return p * (q / p) ** (Math.log(distance / a) / Math.log(b / a))
}

// The forms in src/plants/trees.bin: two chestnuts, an elm, a clipped chestnut, a
// locust, a cedar, a yew, a young fir, a young poplar, the club's forked chestnut, a round
// chestnut, the five that were traced from plates, the last of them an elm, and a tufted chestnut.
// The wood that a form shows at each level. Twigs show through a thin crown.
const limbOf = (form: number, { wood, coarse, skip }: (typeof crownLevels)[number]): Limb =>
  speciesOf(form) === 2 ? [0.25 * wood, coarse, 1] : [wood, coarse, skip]
/** Each thickness once, as the first level has it. */
export const limbsOf = (form: number) => [
  ...new Map(
    crownLevels
      .map((level) => limbOf(form, level))
      .reverse()
      .map((limb) => [limb[0], limb]),
  ).values(),
]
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
// finds them there. In metres of error. From 0.75 on a crown throws the shadow of a block, twice as
// large as its own. At 0.5 it is as large and in three quarters of it right, for 40 kB a shape.
const shadowsStay: Everywhere = { outline: 0.3, later: 0.15 }
const woodStays: Everywhere = { later: 0.5 }
// The simplest ones stand in for all others that have not come (standIns.ts), so they are there as a whole.
const stoutStays: Everywhere = { later: 0.05 }
const stout = 0.05
// The same buffers with room for attributes of another set of instances.
function shell(whole: T.BufferGeometry, everywhere: Everywhere) {
  const g = new T.BufferGeometry()
  g.userData.everywhere = everywhere
  for (const [name, attribute] of Object.entries(whole.attributes)) g.setAttribute(name, attribute)
  g.setIndex(whole.index)
  g.boundingBox = whole.boundingBox
  g.boundingSphere = whole.boundingSphere
  return g
}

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
// The sun must see the same bent tree.
const crownDepth = new T.MeshDepthMaterial({ side: T.DoubleSide })
crownDepth.defines = { BUDS: '' }
crownDepth.onBeforeCompile = (shader) => {
  shader.uniforms.crownGrowth = crownGrowth
  shader.vertexShader =
    treeHabit +
    growthGLSL +
    leavesLeft +
    shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=bent(leftOf(position));')
}
crownDepth.customProgramCacheKey = () => 'tree-depth'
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

// The way treeHabit bends a tree, for a single point.
export const bentPoint = (p: T.Vector3, habit: number) => bender(habit)(p)
/**
 * The farthest that any habit bends what lies in this ball, with a little more for the wind and for
 * limbs kept round (roundWood).
 */
export function bendsAtMost(x: number, y: number, z: number, radius: number) {
  const out = Math.hypot(x, z) + radius
  const aside =
    0.4 * Math.SQRT2 * T.MathUtils.smoothstep(y + radius, 1.5, 6) +
    0.32 * out * T.MathUtils.smoothstep(out, 0.3, 2.6)
  return Math.hypot(aside, T.MathUtils.smoothstep(out, 0.8, 4.5)) + 0.1
}
export { armLength }
export const treesPerForm = 4096
// Every leaf of a tree in full detail would be seven million triangles, but an
// eye among the boughs is close to a few hundred. Those are listed again when
// the eye has moved a hand's breadth, and the crown leaves them out.
type Arm = {
  /** Where the leaves were picked for. */
  eye: T.Vector3
  /** The message that asked for new ones, until they are there. */
  waits?: Wish
  reach: Map<Site, number>
  picked?: Picked
}
/** Takes over the leaves that were picked for an eye there. */
function reachOut(arm: Arm, sites: Site[], picked: Picked, eye: T.Vector3, list: T.DataTexture) {
  arm.eye.copy(eye)
  arm.reach.clear()
  arm.picked = picked
  if (!picked.leaves.length) return
  const row = list.image.data as Float32Array
  picked.close.forEach((n, k) => {
    const site = sites[n],
      long = picked.long[k]
    arm.reach.set(site, long)
    site.matrix.toArray(row, 24 * k)
    row.set(
      [
        1,
        site.habit,
        litBlock(site.matrix.elements[12], site.matrix.elements[14]),
        site.block,
        eye.x,
        eye.y,
        eye.z,
        long,
      ],
      24 * k + 16,
    )
  })
}
/** Most of them are overhead or behind the visitor. Lists those that the picture can show. */
function showArm({ picked }: Arm, planes: T.Plane[], mesh: T.InstancedMesh, list: T.DataTexture) {
  const row = list.image.data as Float32Array
  let count = 0
  if (picked) {
    const { leaves, balls } = picked
    for (let i = 0; i < leaves.length; i++) {
      const x = balls[4 * i],
        y = balls[4 * i + 1],
        z = balls[4 * i + 2],
        r = -balls[4 * i + 3]
      if (planes.every(({ normal: n, constant }) => n.x * x + n.y * y + n.z * z + constant > r))
        row[24 * armTrees + count++] = leaves[i]
    }
  }
  mesh.count = count
  mesh.visible = count > 0
  if (count) list.needsUpdate = true
}

/**
 * From this high up, where no wall hides a tree any more (cover.ts), and with no tree nearer than `from`, a form's lists serve the next picture too, as
 * long as the eye went no farther than this share of the way to its nearest tree. Each picture makes
 * one half of them. What is about to come into view is listed ahead: the sides of the view count as
 * farther out by a share of the eye's height, and the eye may go no farther than that.
 */
export const served = { up: 40, from: 14, share: 0.08, wider: 0.05 }

// Trees inside a grove stand behind their neighbours on every side.
type Site = {
  matrix: T.Matrix4
  box: T.Box3
  centre: T.Vector3
  reach: number
  low: number
  hidden: number
  habit: number
  /** The block that says what its neighbours leave of it, with the share (blockWithShare), or 0. */
  block: number
  size: number
  shown: number
  /** The level whose wood was shown last, or -1. */
  wood: number
  /** How far away it is if it stands close by, out of the picture. */
  beside: number
  /** A ball that holds all of it, however it bends. */
  ball: number[]
  /** The balls of its clusters and of its bunches shown far off. */
  clusters: Page
  far: Page
}
/**
 * A page of balls: for how many bunches it is as small as it can be, and when it was last used.
 * `held` counts how often it got room, so that an answer finds out whether it is still meant.
 * `rough` tells that the ball of the whole tree stands for each of its bunches so far.
 */
type Page = { ready: number; used: number; held: number; rough?: boolean }
// A bend moves two leaves of a crown apart by at most this much (measured over all habits), and
// in the wind they go a little further. That holds at once. Hardly any bend is that strong, so
// the balls are then made as small as the bent leaves allow, some clusters in each picture.
const bendsBy = 1.7,
  measuredAtOnce = 400,
  // The same for trees further off, of all together.
  placedAtOnce = 400,
  // After a leap a grove of them wants its clusters' balls in one picture. So many trees get them in each.
  ballsAtOnce = 6,
  // Balls that nobody asked for while the lists were made so often give back their room.
  keptFor = 90,
  // Mirrors that keep the order of their leaves from one picture to the next.
  keptOrders = 4
// The clusters of a tree close by, for the place the eye was at.
// Its bunches lie one level after the other, ready to be copied.
type Near = Sorted & {
  eye: T.Vector3
  zoom: number
  /** The message that asked to sort it anew, until that is done. */
  waits?: Wish
}
/** Bunches of a tree, `from` one `to` another: of those shown far off, or of `bunches` close by. */
type Part = {
  row: number
  from: number
  to: number
  /** For those far off, how many balls fit already and in which room. */
  ready?: number
  held?: number
  bunches?: Float32Array
  /** Which of those far off, all up to `to` if it is not said. */
  some?: Uint16Array
  /** The sides of the picture that cut through it. They leave out other bunches in every picture. */
  cut?: T.Plane[][]
  /** Where its bunches begin in the list. */
  at?: number
}
const alike = (a: Part, b: Part) =>
  a.row === b.row &&
  a.from === b.from &&
  a.to === b.to &&
  a.ready === b.ready &&
  a.held === b.held &&
  a.bunches === b.bunches &&
  a.some === b.some &&
  !a.cut?.length &&
  !b.cut?.length
/** What a picture asks of the worker, and what the answers are for. */
type Wish = { ask: CrownAsk; nears: Near[]; held: number[] }
// Lists are made for one place of the eye and hold a little way around it. While somebody walks, a
// worker makes the next ones, and those at hand serve a picture or two longer. Who is further off
// than this has leapt. The page then sorts the crowns itself, in haste. The leaves within reach come a
// few pictures later, and until then the crown still has them all.
const leap = 3,
  // From so many times the distance at which it is due, the next finer wood is asked for.
  soon = 1.5,
  // Trees that come so close are sorted before they are shown by clusters, from 70 m on.
  sortedFrom = 80
type Left = { blocks: Growth['blocks']; of: Map<Planting, number> }
export function plantCrowns(
  scene: T.Scene,
  grown: Tree[],
  rows: Planting[][],
  bark: T.Material,
  clock: { value: number },
  matrixOf: (site: Planting) => T.Matrix4,
  /** What its neighbours leave of each tree. */
  { blocks, of: blockOf }: Left = { blocks: new Uint8Array(0), of: new Map() },
  /** Draws the views that stand for trees far off. Without it they keep their leaves. */
  renderer?: T.WebGLRenderer,
) {
  const all = rows.flat().filter((t) => !t.clipped && !t.fir)
  // Only a tree with others as tall on every side is out of sight. One that
  // stands over them shows its head above the grove (A46334S).
  const wide = 13
  const squareOf = (x: number, z: number) => [Math.floor(x / wide), Math.floor(z / wide)].join()
  const squares = new Map<string, Planting[]>()
  for (const t of all) {
    const own = squareOf(t.x, t.z)
    squares.set(own, [...(squares.get(own) ?? []), t])
  }
  // All trees that may stand so near, and some more.
  const around = ({ x, z }: Planting) =>
    [-wide, 0, wide].flatMap((i) =>
      [-wide, 0, wide].flatMap((k) => squares.get(squareOf(x + i, z + k)) ?? []),
    )
  const closed = (t: Planting, near: Planting[]) => {
    const sides = new Set<number>()
    for (const o of near) {
      if (o === t || o.height < t.height - 0.3 || Math.hypot(o.x - t.x, o.z - t.z) > wide) continue
      const a = Math.atan2(o.z - t.z, o.x - t.x)
      for (const spread of [-0.45, 0, 0.45]) sides.add(Math.floor((a + spread + 7) / (Math.PI / 3)) % 6)
    }
    return sides.size === 6
  }
  const deep = (t: Planting) => {
    const near = around(t)
    let beside = 0
    for (const o of near) {
      const x = o.x - t.x,
        z = o.z - t.z
      if (Math.abs(x) < 9 && Math.hypot(x, z) < 10 && ++beside > 7) return closed(t, near)
    }
    return false
  }
  const forms = grown.flatMap((tree, form) => {
    if (!rows[form].length) return []
    const { count } = tree
    const shape = (kind: Blade) => leafShape(kind, speciesOf(form))
    const crown = crownOf(tree, form)
    const reach = new T.Box3(
      new T.Vector3(-tree.radius - 1.6, 0, -tree.radius - 1.6),
      new T.Vector3(tree.radius + 1.6, tree.top + 0.5, tree.radius + 1.6),
    )
    const sites: Site[] = rows[form].map((t) => {
      const matrix = matrixOf(t)
      const box = reach.clone().applyMatrix4(matrix)
      const whole = box.getBoundingSphere(new T.Sphere())
      return {
        matrix,
        // Its box leaves room for most of the bend, which is at most 3.3.
        ball: [...whole.center.toArray(), whole.radius + 1.7 * matrix.getMaxScaleOnAxis() + swings],
        clusters: { ready: 0, used: 0, held: 0 },
        far: { ready: 0, used: 0, held: 0 },
        box,
        centre: new T.Vector3(t.x, t.height * 0.55, t.z),
        reach: tree.radius * matrix.getMaxScaleOnAxis(),
        low: tree.base * matrix.elements[5],
        hidden: deep(t) ? 5 : t.within === true ? 2.6 : t.within || 1,
        habit: habitOf(t),
        block: blockOf.get(t) ?? 0,
        // The same leaves on a small plant are small, so judge it as if near.
        size: t.clipped || t.fir ? matrix.elements[5] : 1,
        shown: -1,
        wood: -1,
        beside: -1,
      }
    })
    // The number of a bunch is sent as a float, which is whole up to 16.7 million.
    if (sites.length > treesPerForm || tree.count > 2048 * bunch)
      throw new Error(
        `Tree form ${form}: ${sites.length} trees of ${tree.count} leaves are too many to number`,
      )
    const bunches = crownNumbers(tree, form)
    const { order, balls, many, texels, mirrored, flecks, layers, far } = bunches
    const map = leafTexture(texels)
    // The balls of each tree lie on the card in two pages, one for its bunches far off and one for
    // its clusters.
    const pages = ballPages(2 * sites.length, 'bunchAt', 11)
    // For each tree its matrix in four texels, the share of leaves and the habit,
    // and the eye with the reach of the leaves that are drawn one by one.
    const trees = new T.DataTexture(
      new Float32Array(sites.length * 24),
      6,
      sites.length,
      T.RGBAFormat,
      T.FloatType,
    )
    sites.forEach(({ matrix, habit, block }, i) => {
      const row = trees.image.data as Float32Array
      matrix.toArray(row, 24 * i)
      row.set([1, habit, 0, block], 24 * i + 16)
    })
    trees.needsUpdate = true
    whenCrownsLit(() => {
      const row = trees.image.data as Float32Array
      sites.forEach(({ matrix: { elements: m } }, i) => (row[24 * i + 18] = litBlock(m[12], m[14])))
      trees.needsUpdate = true
    })
    // Where the stalk of a leaf of unit size begins.
    const foot = new T.Vector3(
      ...([
        [0, -0.8, -0.33],
        [0, -0.55, 0.13],
      ][speciesOf(form) === 4 ? 1 : speciesOf(form)] ?? [0, 0, 0]),
    )
    const limbs = new Map<number, T.BufferGeometry>()
    const extent = new T.Box3()
    for (const site of sites) extent.union(site.box)
    const airy = speciesOf(form) === 2
    const batches = crownLevels.map((level) => {
      const { blade } = level
      const limb = limbOf(form, level),
        [wood] = limb
      const geometry = bunchGeometry(leafShape(blade, speciesOf(form), 'whole' in level), bunch)
      const list = new T.InstancedBufferAttribute(new Float32Array(1024), 1)
      list.setUsage(T.DynamicDrawUsage)
      geometry.setAttribute('bunchAt', list)
      const leaves = new T.InstancedMesh(
        geometry,
        crownMaterial(clock, crown, 0, {
          form,
          map,
          trees,
          leaves: count,
          listed: order.length,
          foot,
          veins: blade === 'star' && leafy(form),
        }),
        sites.length,
      )
      if (!limbs.has(wood)) limbs.set(wood, limbsFrom(tree, limb))
      const stems = new T.InstancedMesh(
        shell(limbs.get(wood)!, level.wood >= stout ? stoutStays : woodStays),
        bark,
        sites.length,
      )
      const stands = new T.InstancedBufferAttribute(new Float32Array(3 * sites.length), 3)
      stands.setUsage(T.DynamicDrawUsage)
      stems.geometry.setAttribute('stand', stands)
      // Not read by the leaves, which find their tree in the texture.
      leaves.instanceMatrix.meshPerAttribute = 1 << 22
      stems.instanceMatrix.array = leaves.instanceMatrix.array
      for (const mesh of [stems, leaves]) {
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
        mesh.layers.set(closeCity)
        mesh.layers.enable(leavesInGlass)
        mesh.userData.customFinish = true
        mesh.receiveShadow = true
        mesh.frustumCulled = false
        mesh.renderOrder = 1
        mesh.count = 0
        mesh.boundingSphere = extent.getBoundingSphere(new T.Sphere())
        scene.add(mesh)
      }
      Object.assign(leaves.userData, { trees, crown })
      leaves.name = `Trees ${form} · ${blade}`
      stems.name = `Trees ${form} · wood`
      staysIn(leaves, pages.own)
      return {
        leaves,
        stems,
        stands,
        sent: 0,
        parts: [] as Part[],
        drawn: [] as Part[],
        slots: new Array<T.Matrix4 | undefined>(sites.length),
      }
    })
    // Leaves within arm's length, picked one by one, in every detail.
    const list = new T.DataTexture(
      new Float32Array(24 * (armTrees + Math.ceil(armLeaves / 24))),
      6,
      armTrees + Math.ceil(armLeaves / 24),
      T.RGBAFormat,
      T.FloatType,
    )
    const single = bunchGeometry(shape('fine'), 1)
    single.setAttribute(
      'bunchAt',
      new T.InstancedBufferAttribute(new Float32Array(1), 1, false, armLeaves),
    )
    const fine = new T.InstancedMesh(
      single,
      crownMaterial(clock, crown, 0, {
        form,
        map,
        trees: list,
        leaves: count,
        listed: order.length,
        foot,
        veins: leafy(form),
        picked: armTrees,
      }),
      1,
    )
    fine.instanceMatrix.meshPerAttribute = armLeaves
    fine.layers.set(closeCity)
    fine.layers.enable(leavesInGlass)
    fine.userData.customFinish = true
    fine.receiveShadow = true
    fine.frustumCulled = false
    fine.renderOrder = 1
    fine.count = 0
    fine.visible = false
    fine.boundingSphere = extent.getBoundingSphere(new T.Sphere())
    fine.name = `Trees ${form} · fine`
    scene.add(fine)
    // Far off, one card for each tree.
    const views = (['views0', 'views1', 'views2'] as const).map(() => ({ value: null as unknown }))
    const [views0, views1, views2] = views
    const cardMiddle = { value: 0 },
      cardRadius = { value: 0 }
    const card = new T.InstancedMesh(
      cardGeometry(),
      crownMaterial(clock, crown, 0, {
        ...{ form, map, trees, leaves: count, listed: order.length, foot, veins: false, card: true },
        views: { views0, views1, views2, cardMiddle, cardRadius },
      }),
      1,
    )
    card.material.alphaToCoverage = true
    const cards = new T.InstancedBufferAttribute(new Float32Array(sites.length), 1)
    cards.setUsage(T.DynamicDrawUsage)
    card.geometry.setAttribute('bunchAt', cards)
    card.instanceMatrix.meshPerAttribute = 1 << 22
    card.layers.set(closeCity)
    card.layers.enable(leavesInGlass)
    card.userData.customFinish = true
    card.receiveShadow = true
    card.frustumCulled = false
    card.count = 0
    card.visible = false
    card.boundingSphere = extent.getBoundingSphere(new T.Sphere())
    card.name = `Trees ${form} · card`
    const draw = (renderer: T.WebGLRenderer) => {
      const droop = crown.w < 0 ? 1 + crown.w : 1
      const made: Views = crownViews(renderer, map, count, shape('chip'), droop, tree)
      made.sheets.forEach((sheet, i) => (views[i].value = sheet))
      cardMiddle.value = made.low
      cardRadius.value = made.radius
    }
    const onCards = sites.length >= enoughTrees && !!renderer
    if (onCards) {
      draw(renderer)
      scene.add(card)
    }
    const blocks = new Map<string, Site[]>()
    for (const site of sites) {
      const key = Math.floor(site.centre.x / 96) + ',' + Math.floor(site.centre.z / 96)
      if (!blocks.has(key)) blocks.set(key, [])
      blocks.get(key)!.push(site)
    }
    const bounds = staticBatches()
    const plain = crownMaterial(clock, crown, 0.5, undefined, true)
    for (const group of blocks.values())
      for (const [g, m, layers] of [
        [limbs.get(airy ? 0.25 * 0.055 : 0.055)!, bark, [roughPlants, lampShadow]],
        [mirrored, plain, [roughPlants]],
        [flecks, plain, [lampShadow]],
      ] as const) {
        const shown = g === mirrored ? group.filter((site) => site.hidden < 5) : group
        if (!shown.length) continue
        const mesh = new T.InstancedMesh(shell(g, shadowsStay), m, shown.length)
        mesh.geometry.setAttribute(
          'stand',
          new T.InstancedBufferAttribute(
            new Float32Array(shown.flatMap(({ habit, block }) => [habit, block, tree.radius])),
            3,
          ),
        )
        mesh.geometry.userData.massed = g !== limbs.get(airy ? 0.25 * 0.055 : 0.055)
        mesh.customDepthMaterial = m === bark ? woodDepth : crownDepth
        shown.forEach((site, i) => mesh.setMatrixAt(i, site.matrix))
        mesh.layers.disableAll()
        for (const layer of layers) mesh.layers.enable(layer)
        mesh.userData.customFinish = true
        mesh.castShadow = mesh.layers.isEnabled(lampShadow)
        mesh.receiveShadow = true
        mesh.renderOrder = 1
        mesh.name = 'Trees · mirror and shadow'
        bounds(mesh)
        scene.add(mesh)
      }
    // A thin crown hides little of what is behind it.
    const thick = airy ? 0.05 : 0.18
    return [
      {
        // For trees far off, if this form has the views.
        ...{ card: onCards ? card : undefined, cards, cardAt: cardFrom(cardRadius.value) },
        sites,
        batches,
        fine,
        list,
        arm: { eye: new T.Vector3(Infinity, 0, 0), reach: new Map() } as Arm,
        /** Whether other leaves were picked than those that are listed. */
        picked: false,
        trees,
        tree,
        order,
        balls,
        many,
        layers,
        far,
        pages,
        thick,
        /** Its number in trees.bin. */
        form,
        /** What hides in it, once the worker has looked. */
        open: undefined as Openness | undefined,
        sides: undefined as ReturnType<typeof sides> | undefined,
        near: new Map<Site, Near>(),
        /** The same for pools and windows that take their pictures, each from a place of its own. */
        mirrors: new Map<object | string, Map<Site, Near>>(),
        rough: false,
        /** How often its lists were made. */
        turn: 0,
        /** For which view that was, and how far off its nearest tree stood. */
        last: { eye: new T.Vector3(Infinity, 0, 0), sides: new Float64Array(18), nearest: 0 },
        /** Whether they are of the picture before. */
        behind: false,
        /** In which of two pictures its turn comes, seen from high up. */
        half: 0,
      },
    ]
  })

  // Two halves with about as many trees in each.
  const halves = [0, 0]
  for (const form of [...forms].sort((a, b) => b.sites.length - a.sites.length)) {
    form.half = halves[0] <= halves[1] ? 0 : 1
    halves[form.half] += form.sites.length
  }
  let pictures = 0
  /** Whether the eye only went a little farther since a form's lists were made, and no tree is near. */
  function serves(
    { last, behind, half }: (typeof forms)[number],
    eye: T.Vector3,
    { planes }: T.Frustum,
  ) {
    if (behind || pictures % 2 === half || eye.y < served.up || last.nearest < served.from) return false
    const moved = last.eye.distanceTo(eye)
    if (moved > served.share * last.nearest || moved > served.wider * eye.y) return false
    return planes.every(({ normal: { x, y, z } }, k) => {
      const [a, b, c] = [last.sides[3 * k], last.sides[3 * k + 1], last.sides[3 * k + 2]]
      return Math.abs(x - a) + Math.abs(y - b) + Math.abs(z - c) < 1e-5
    })
  }

  const visitor = new T.Vector3(Infinity, 0, 0)
  const seen = {
    by: undefined as PlantsFor | undefined,
    eye: new T.Vector3(Infinity, 0, 0),
    planes: new Float64Array(24),
  }
  const from = new T.Vector3(),
    back = new T.Matrix4()
  const facts = forms.map((one): FormFacts => {
    const { form, sites, tree, order, far, balls, many, thick, layers, fine } = one
    const { leaves, count, radius, top, base } = tree
    const list = new Float64Array(siteLong * sites.length)
    sites.forEach(({ matrix, habit, size, reach, box, block }, n) =>
      list.set(
        [
          ...matrix.elements,
          habit,
          size,
          reach,
          ...box.min.toArray(),
          ...box.max.toArray(),
          Math.floor(block),
        ],
        siteLong * n,
      ),
    )
    const { position } = fine.geometry.attributes
    return {
      ...{ form, leaves, count, radius, top, base, order, far, balls, many, thick },
      // Fewer leaves are larger ones, as the finish has it, and most so when a layer is new. So
      // its balls fit however near the tree comes.
      swells: Array.from(layers, (until, k): [number, number] => {
        const least = k ? (layers[k - 1] * bunch) / count : crownShare(Infinity)
        return [until, (0.95 * least) ** -0.46]
      }),
      levels: crownLevels.map(({ to }) => to),
      sites: list,
      blocks,
      // The finish folds a leaf by up to 1.2.
      widest:
        1.3 *
        Math.max(
          ...Array.from({ length: position.count }, (_, i) =>
            Math.hypot(position.getX(i), position.getY(i), position.getZ(i)),
          ),
        ),
    }
  })
  const here = crownWork(facts)
  // One message is under way at a time, so that nothing piles up behind a slow answer.
  let wish: Wish | undefined, waiting: Wish | undefined, come: CrownAnswer | undefined
  let there = crownsBeside(
    facts,
    (answer) => (come = answer),
    ({ form, open }) => {
      const one = forms[form]
      facts[form].open = one.open = open
      one.sides = sides(open, one.many)
      // Those that nobody walks past change as well.
      for (const lists of [one.near, ...one.mirrors.values()])
        for (const near of lists.values()) Object.assign(near, { hasty: true, waits: undefined })
      one.rough = true
      globalThis.dispatchEvent?.(new Event('picture'))
    },
    () => {
      // What was asked for is worked out here instead.
      there = waiting = come = undefined
      for (const { arm, near, mirrors } of forms)
        for (const one of [arm, ...[near, ...mirrors.values()].flatMap((m) => [...m.values()])])
          one.waits = undefined
    },
  )
  /** What this picture asks for, if the worker is free. All its parts go in one message. */
  function wishes() {
    if (!there || waiting) return
    if (!wish) {
      wish = { ask: { picks: [], sorts: [], fits: [] }, nears: [], held: [] }
      queueMicrotask(() => {
        waiting = wish
        wish = undefined
        there?.(waiting!.ask)
      })
    }
    return wish
  }
  /** Takes over what was worked out beside the page. */
  function takeIn() {
    if (!come || !waiting) return
    const { ask, nears, held } = waiting
    ask.picks.forEach(({ form, eye }, i) => {
      const { arm, sites, list } = forms[form]
      // Whoever has leapt meanwhile has newer ones.
      if (arm.waits !== waiting) return
      reachOut(arm, sites, come!.picks[i], from.fromArray(eye), list)
      forms[form].picked = forms[form].rough = true
    })
    ask.sorts.forEach(({ form, eye, zoom }, i) => {
      const near = nears[i]
      if (near.waits !== waiting) return
      Object.assign(near, { hasty: false }, come!.sorts[i], { zoom, waits: undefined })
      near.eye.fromArray(eye)
      forms[form].rough = true
    })
    ask.fits.forEach((one, i) => fitted(one, held[i], come!.fits[i]))
    waiting = come = undefined
  }
  /** The balls that the clusters of a tree stay in. Tells where they begin. */
  function ballsOf(site: Site, row: number, { balls, many, pages }: (typeof forms)[number]) {
    const start = pages.room(2 * row + 1) ? pages.begins(2 * row + 1) : pages.take(2 * row + 1, many)
    const all = pages.own.at
    const scale = site.matrix.getMaxScaleOnAxis(),
      m = site.matrix.elements,
      bend = bender(site.habit)
    for (let b = 0; b < many; b++) {
      const o = 4 * (start + b)
      const { x, y, z } = bend(from.fromArray(balls, 4 * b))
      all[o] = m[0] * x + m[4] * y + m[8] * z + m[12]
      all[o + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]
      all[o + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]
      all[o + 3] = scale * bendsBy * balls[4 * b + 3] + swings
    }
    pages.touch(start, start + many)
    site.clusters.ready = 0
    site.clusters.held++
    site.clusters.rough = false
  }
  /** Until then the ball of all of it stands for each, so less of what is out of sight is left out. */
  function roomNear(site: Site, row: number, { many, pages }: (typeof forms)[number]) {
    const start = pages.take(2 * row + 1, many)
    pages.fill(site.ball, start, start + many)
    site.clusters.ready = 0
    site.clusters.held++
    site.clusters.rough = true
  }
  /** Room for the first bunches of a tree far off. Until they fit, the ball of all of it stands for each. */
  function roomFar(site: Site, row: number, { pages }: (typeof forms)[number], some: number) {
    const had = pages.room(2 * row)
    if (!had) {
      site.far.ready = 0
      site.far.held++
    }
    if (had >= some) return
    const start = pages.take(2 * row, some),
      room = pages.room(2 * row)
    pages.fill(site.ball, start + had, start + room)
  }
  const pageOf = ({ form, row, far }: Fit) => forms[form].sites[row][far ? 'far' : 'clusters']
  /** Takes over balls that fit, if their page still has the room they were made for. */
  function fitted(one: Fit, held: number, balls: Float32Array) {
    const { pages } = forms[one.form],
      page = pageOf(one),
      number = 2 * one.row + (one.far ? 0 : 1)
    if (page.held !== held || page.ready !== one.begin || !pages.room(number)) return
    const start = pages.begins(number)
    pages.own.at.set(balls, 4 * (start + one.begin))
    pages.touch(start + one.begin, start + one.end)
    page.ready = one.end
  }
  /** Has such balls made, here or beside the page. */
  function fit(one: Fit) {
    const { held } = pageOf(one)
    if (!there) return fitted(one, held, here.fit(one))
    const mine = wishes()
    if (
      !mine ||
      mine.ask.fits.some((o) => o.form === one.form && o.row === one.row && o.far === one.far)
    )
      return
    mine.ask.fits.push(one)
    mine.held.push(held)
  }
  // Whether leaves are listed for a place that the eye has left.
  let late = false
  /** Has the leaves within reach picked anew if the eye has moved. */
  function armReach(form: number, eye: T.Vector3) {
    const { arm, sites, list } = forms[form]
    const away = arm.eye.distanceTo(eye)
    if (away <= 0.12) return
    // Before the first ones there is no place that the crowns leave out.
    if (there && away < Infinity) {
      late = true
      const mine = wishes()
      if (!mine || arm.waits === mine) return
      arm.waits = mine
      mine.ask.picks.push({ form, eye: eye.toArray() })
      return
    }
    arm.waits = undefined
    reachOut(arm, sites, here.pick(form, eye), eye, list)
    forms[form].picked = true
  }
  /**
   * The clusters of a tree by level, for about this place. Tells whether newer ones are to come.
   * There is no hurry for a tree that is not shown by clusters yet.
   */
  function sorted(
    near: Near,
    form: number,
    row: number,
    eye: T.Vector3,
    zoom: number,
    distance: number,
    hurry: boolean,
  ) {
    const away = near.eye.distanceTo(eye),
      zoomed = Math.abs(zoom / near.zoom - 1)
    if (!near.hasty && away <= 0.1 + 0.01 * distance && zoomed <= 0.01) return false
    if (there && (!hurry || (away < leap + 0.05 * distance && zoomed < 0.1))) {
      const mine = wishes()
      if (mine && near.waits !== mine) {
        near.waits = mine
        mine.nears.push(near)
        mine.ask.sorts.push({ form, row, eye: eye.toArray(), zoom })
      }
      return true
    }
    near.waits = undefined
    near.eye.copy(eye)
    near.zoom = zoom
    Object.assign(near, here.sort(form, row, eye, zoom, !!there))
    return !!near.hasty
  }

  /** The order of clusters as a mirror last had it. Those of the mirrors longest unseen go. */
  function orderOf(mirrors: (typeof forms)[number]['mirrors'], mirror: object | string) {
    const had = mirrors.get(mirror) ?? new Map<Site, Near>()
    mirrors.delete(mirror)
    mirrors.set(mirror, had)
    if (mirrors.size > keptOrders) mirrors.delete(mirrors.keys().next().value!)
    return had
  }

  const show = (
    distanceTo: (box: T.Box3, centre: T.Vector3, reach: number, low: number) => number,
    /** The same for trees close by that are out of the picture, or less than nothing for others. */
    besideAt: (box: T.Box3, centre: T.Vector3, reach: number) => number,
    eye: T.Vector3,
    frustum: T.Frustum,
    zoom: number,
    /**
     * The mirror that takes its picture from here, or nothing for the visitor. The visitor's order
     * stays as it is meanwhile, and so do the leaves picked one by one, which are right from anywhere.
     */
    mirror?: PlantsFor,
  ) => {
    const alone = !mirror
    const smaller = windowScale()
    const windows = typeof mirror === 'object' ? mirror.windows : undefined
    if (alone) {
      visitor.copy(eye)
      pictures++
    }
    late = false
    takeIn()
    let still = !windows && seen.eye.equals(eye)
    const other = seen.by !== mirror
    seen.by = mirror
    seen.eye.copy(eye)
    frustum.planes.forEach(({ normal, constant }, k) => {
      const at = 4 * k,
        had = seen.planes
      if (
        had[at] === normal.x &&
        had[at + 1] === normal.y &&
        had[at + 2] === normal.z &&
        had[at + 3] === constant
      )
        return
      normal.toArray(had, at)
      had[at + 3] = constant
      still = false
    })
    let placing = placedAtOnce,
      balling = ballsAtOnce
    // One tree at a time, so that no picture waits for a whole avenue.
    let measuring = true
    for (const [f, form] of forms.entries()) {
      const { sites, batches, arm, trees, many, tree, pages } = form
      const near = mirror
        ? orderOf(form.mirrors, typeof mirror === 'object' ? mirror.of : mirror)
        : form.near
      const row = trees.image.data as Float32Array
      // High above all of them no leaf comes within reach, and those of the last place stay right.
      if (!alone || eye.y < served.up || form.last.nearest < served.from) armReach(f, visitor)
      if (!still || other || form.picked) showArm(arm, frustum.planes, form.fine, form.list)
      if (alone && !still && !other && serves(form, eye, frustum)) {
        late = form.behind = true
        continue
      }
      form.picked = false
      // What stands before the camera changes with the camera or the walls.
      const held = still && !form.behind
      let same = held,
        nearest = Infinity
      for (const site of sites) {
        const actual = distanceTo(site.box, site.centre, site.reach, site.low) / site.size
        // Also skips a frame whose camera is not yet a number.
        const shown = actual >= 0 ? actual : -1
        const beside = held ? site.beside : besideAt(site.box, site.centre, site.reach) / site.size
        if (site.shown !== shown || site.beside !== beside) same = false
        site.shown = shown
        site.beside = beside
        if (shown >= 0) nearest = Math.min(nearest, shown * site.size)
      }
      form.behind = false
      form.last.eye.copy(eye)
      form.last.nearest = alone ? nearest : 0
      frustum.planes.forEach(({ normal }, k) => normal.toArray(form.last.sides, 3 * k))
      if (same && !form.rough) continue
      form.rough = false
      // Pictures that need nothing new don't count, or one who rests would lose what is in use.
      const turn = ++form.turn
      const counts = batches.map(() => 0),
        moved = batches.map(() => false)
      for (const batch of batches) batch.parts = []
      const far: number[] = []
      // How rough the wood of each level is now, and the nearest tree for which finer wood is due or soon
      // will be. That is the same for all trees of a picture, so nobody asks for each of them.
      const lacks = batches.map(({ stems }) => standIns.off(stems)),
        due = batches.map(() => Infinity),
        nears = batches.map(() => Infinity)
      let away = 1
      const off = (i: number) => lacks[i] / away
      const room = (batch: (typeof batches)[number], some: number) => {
        const list = batch.leaves.geometry.getAttribute('bunchAt') as T.InstancedBufferAttribute
        if (some <= list.count) return list.array as Float32Array
        const longer = new Float32Array(2 * some)
        longer.set(list.array)
        const next = new T.InstancedBufferAttribute(longer, 1)
        next.setUsage(T.DynamicDrawUsage)
        // Frees the shorter list on the card. The leaf itself is sent again.
        batch.leaves.geometry.dispose()
        batch.leaves.geometry.setAttribute('bunchAt', next)
        return longer
      }
      for (const [n, site] of sites.entries()) {
        const { matrix, hidden, habit, block, box, shown: actual, beside } = site
        // All lists are made anew here, so nothing names these pages any more.
        if (turn - site.far.used > keptFor) pages.drop(2 * n)
        if (turn - site.clusters.used > keptFor) pages.drop(2 * n + 1)
        // Its wood is asked for before a turn of the head shows it. The card leaves it out until
        // then. Otherwise a tree close by stood without its trunk for a second.
        const stem = (level: number, distance: number) => {
          const { elements: m } = matrix
          away =
            Math.max(1, Math.hypot(eye.x - m[12], eye.z - m[14], Math.max(0, eye.y - box.max.y))) / m[5]
          const i = formFor(level, mirror ? -1 : site.wood, batches.length, off)
          if (alone) site.wood = i
          // The wood of another level stays until that of this one is there.
          if (i !== level) {
            due[level] = Math.min(due[level], away)
            late = form.rough = true
          }
          // Whoever comes closer finds the next one there.
          if (level && distance < soon * crownLevels[level - 1].to)
            nears[level - 1] = Math.min(nears[level - 1], away)
          const { stems, stands, slots } = batches[i]
          const slot = counts[i]++
          if (slots[slot] === matrix) return
          slots[slot] = matrix
          stems.setMatrixAt(slot, matrix)
          stands.setXYZ(slot, habit, block, tree.radius)
          moved[i] = true
        }
        if (beside >= 0)
          stem(
            crownLevels.findIndex(({ to }) => beside <= to),
            beside,
          )
        if (actual < 0) continue
        // From the ground, the edge of a grove hides most of what is behind.
        const veiled =
          hidden > 1 && eye.y < 8
            ? T.MathUtils.lerp(1, hidden, T.MathUtils.smoothstep(actual, 25, 60))
            : 1
        const distance = actual * veiled
        const i = crownLevels.findIndex(({ to }) => distance <= to)
        if (beside < 0) stem(i, distance)
        const share = Math.fround(crownShare(distance))
        if (form.card && actual * smaller > form.cardAt) {
          near.delete(site)
          far.push(n)
          continue
        }
        if (row[n * 24 + 16] !== share) {
          row[n * 24 + 16] = share
          trees.needsUpdate = true
        }
        // Of a crown close by, a part lies outside the picture. A mirror is often so narrow that it shows
        // only a few branches of a tree far off as well.
        const cut = actual > 12 && !windows ? [] : cutsOf(box, windows ?? [frustum])
        const own = n * 24 + 20,
          long = arm.reach.get(site) ?? 0
        if (
          row[own + 3] !== long ||
          (long &&
            (row[own] !== Math.fround(arm.eye.x) ||
              row[own + 1] !== Math.fround(arm.eye.y) ||
              row[own + 2] !== Math.fround(arm.eye.z)))
        ) {
          row.set([arm.eye.x, arm.eye.y, arm.eye.z, long], own)
          trees.needsUpdate = true
        }
        let kept = near.get(site)
        if (!kept && (share === 1 || (there && distance < sortedFrom))) {
          kept = {
            eye: new T.Vector3(Infinity, 0, 0),
            zoom: 0,
            bunches: new Float32Array(0),
            from: new Uint16Array(crownLevels.length + 1),
          }
          near.set(site, kept)
        }
        if (share < 1) {
          // Too far to tell its leaves apart: as many as its distance needs.
          if (kept && there && distance < sortedFrom)
            sorted(kept, f, n, eye, zoom * veiled, distance, false)
          else near.delete(site)
          const { layers } = form
          const need = (share * tree.count) / bunch
          const some = layers.find((end) => end >= need) ?? layers[layers.length - 1]
          site.far.used = turn
          roomFar(site, n, form, some)
          const begin = site.far.ready
          if (begin < some) {
            const end = Math.min(some, begin + placing)
            if (end > begin) fit({ form: f, row: n, far: true, begin, end })
            placing -= end - begin
            if (site.far.ready < some) form.rough = true
          }
          const { ready, held } = site.far
          if (!cut) continue
          const part = { row: n, from: 0, to: some, ready, held, cut }
          if (!form.sides) batches[i].parts.push(part)
          else {
            from.copy(eye).applyMatrix4(back.copy(matrix).invert())
            // Fewer leaves are larger ones, so they look as if they were nearer.
            const [shows, hides] = form.sides(
              from.x,
              from.y - form.open!.low,
              from.z,
              actual * zoom * share ** 0.46,
            )
            batches[i].parts.push({ ...part, some: shows })
            batches[batches.length - 1].parts.push({ ...part, some: hides })
          }
          continue
        }
        site.clusters.used = turn
        const roomy = pages.room(2 * n + 1) > 0
        if (!roomy || site.clusters.rough) {
          if (balling-- > 0) ballsOf(site, n, form)
          else {
            if (!roomy) roomNear(site, n, form)
            late = form.rough = true
          }
        }
        if (sorted(kept!, f, n, eye, zoom * veiled, actual, true)) late = form.rough = true
        const begin = site.clusters.ready
        if (begin < many && !site.clusters.rough) {
          const end = Math.min(many, begin + measuredAtOnce)
          if (measuring) fit({ form: f, row: n, far: false, begin, end })
          measuring = false
          form.rough = true
        }
        const { bunches, from: starts } = kept!
        for (let i = 0; i < batches.length; i++) {
          const [a, z] = [starts[i], starts[i + 1]]
          if (cut && a < z) batches[i].parts.push({ row: n, from: a, to: z, bunches, cut })
        }
      }
      if (form.card) {
        const { cards, card } = form
        const list = cards.array as Float32Array
        if (far.length !== card.count || far.some((n, i) => list[i] !== n)) {
          list.set(far)
          cards.needsUpdate = true
        }
        card.count = far.length
        card.visible = far.length > 0
      }
      for (const [i, { stems }] of batches.entries()) {
        if (due[i] < Infinity) standIns.wish(stems, due[i], 1)
        if (nears[i] < Infinity) standIns.wish(stems, nears[i], 1 / 4)
      }
      // From one step to the next most trees need the same leaves as before. A list is written and
      // sent only from where it differs, so trees that the edge of the picture cuts come last.
      const stay = pages.own.at
      const since = batches.map((batch) => {
        const { drawn } = batch
        const parts = [
          ...batch.parts.filter(({ cut }) => !cut?.length),
          ...batch.parts.filter(({ cut }) => cut?.length),
        ]
        batch.drawn = parts
        let same = 0
        while (same < parts.length && same < drawn.length && alike(parts[same], drawn[same]))
          parts[same].at = drawn[same++].at
        if (same === parts.length && same === drawn.length) return batch.sent
        const list = room(
          batch,
          parts.reduce((n, { from, to }) => n + to - from, 0),
        )
        const begin = same < drawn.length ? drawn[same].at! : batch.sent
        let sent = begin
        for (const part of parts.slice(same)) {
          const { row, from, to, bunches, some, cut } = part
          part.at = sent
          const start = pages.begins(bunches ? 2 * row + 1 : 2 * row)
          if (!bunches) {
            // A ball of no size has no leaves in it.
            for (let k = 0; k < (some?.length ?? to); k++) {
              const b = some ? some[k] : k
              if (b >= to) break
              const at = 4 * (start + b)
              if (stay[at + 3] && (!cut?.length || between(stay, at, cut))) list[sent++] = 4096 * row + b
            }
            continue
          }
          if (!cut?.length) {
            list.set(bunches.subarray(from, to), sent)
            sent += to - from
            continue
          }
          for (let k = from; k < to; k++) {
            const b = 4 * (start + (bunches[k] & 2047))
            if (between(stay, b, cut)) list[sent++] = bunches[k]
          }
        }
        batch.sent = sent
        return begin
      })
      for (const [i, { leaves, stems, stands, sent }] of batches.entries()) {
        stems.count = counts[i]
        stems.visible = counts[i] > 0
        leaves.count = sent
        leaves.visible = sent > 0
        if (sent > since[i]) {
          const list = leaves.geometry.getAttribute('bunchAt') as T.InstancedBufferAttribute
          // What an earlier call wrote may still wait for the card, as when a pool takes its picture.
          const begin = Math.min(since[i], ...list.updateRanges.map(({ start }) => start))
          list.clearUpdateRanges()
          list.addUpdateRange(begin, sent - begin)
          list.needsUpdate = true
        }
        if (moved[i]) for (const a of [stems.instanceMatrix, stands]) a.needsUpdate = true
      }
    }
  }
  return Object.assign(show, {
    /** Whether something is still to change though nothing moves. */
    late: () => late,
  })
}
