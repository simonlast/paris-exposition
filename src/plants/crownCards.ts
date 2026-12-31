import * as T from 'three'
import { directionOf, viewText, wayOf } from '../marquetry/storedViews.ts'
import { crownCellsGLSL } from '../light/crowns.ts'
import type { Shape } from './crownNumbers.ts'
import { letThroughGLSL } from './neighbours.ts'
import { usual } from './opening.ts'

// A tree so far off that no leaf can be told from the next is one card turned to the eye. It shows the
// crown as it was drawn once, on the visitor's own graphics card, from 64 directions
// (src/marquetry/storedViews.ts), and is lit live. This file makes those views; treeCrown.ts lights them.

const side = 8, // directions along an edge of the sheet
  dots = 96, // a view
  finer = 4 // so many points along each of its dots
const wide = side * dots
/** Forms that fewer trees have keep their leaves: the sheets of one form take 9 MB. */
export const enoughTrees = 60

const rows = 1612 // of dots in the window of the Mac mini
/**
 * From where on a tree of this reach is a card: a dot of its views is one and a half of the picture's
 * at most. The grain of conifers is finer, and with that they look like felt (blind judge, 31 December).
 */
export const cardFrom = (reach: number, conifer = false) =>
  ((2 * reach) / dots / (conifer ? 1.1 : 1.55)) * (rows / 2 / usual)
/**
 * How much smaller things look in this window than in that one. The window counts, and not how finely
 * a picture is drawn, as that changes when one stops.
 */
export const windowScale = () =>
  typeof innerHeight === 'number' ? rows / (innerHeight * Math.min(devicePixelRatio, 2) || rows) : 1

export type Views = { sheets: T.Texture[]; radius: number; low: number }

/** A net of so many squares along each edge, from -1 to 1. It bends with the crown. */
export function cardGeometry(net = 4) {
  const g = new T.PlaneGeometry(2, 2, net, net)
  g.deleteAttribute('uv')
  return g
}

// Every leaf of the crown, with what its finish needs to know of it.
const leafVertex = /* glsl */ `
precision highp float;
uniform highp sampler2D blades;
uniform mat4 view;
uniform float leafCount, droop;
in vec3 position, normal;
flat out vec4 beam;
out float outer, depth;
out vec3 facing;
void main() {
  int blade = gl_InstanceID;
  ivec2 cell = ivec2( ( blade & 255 ) * 3, blade >> 8 );
  vec4 b0 = texelFetch( blades, cell, 0 ), b1 = texelFetch( blades, cell + ivec2( 1, 0 ), 0 ), b2 = texelFetch( blades, cell + ivec2( 2, 0 ), 0 );
  vec3 along = normalize( b1.xyz ), sky = normalize( b2.xyz );
  float rank = ( float( blade ) + 0.5 ) / leafCount;
  int w1 = int( b1.w ), w2 = int( b2.w );
  beam = vec4( w1 >> 16, w2 & 63, ( w2 >> 6 ) & 63, w2 >> 12 ) / 63.0;
  outer = float( w1 & 255 ) / 255.0;
  mat3 frame = mat3( cross( along, sky ), along, sky );
  vec3 p = position * b0.w;
  float turn = 0.9 * ( fract( rank * 379.3 ) - 0.5 );
  p.z *= mix( 0.3, 1.2, fract( rank * 631.7 ) ) * droop;
  p.xz = mat2( cos( turn ), sin( turn ), - sin( turn ), cos( turn ) ) * p.xz;
  facing = frame * ( normal * vec3( droop, droop, 1.0 ) );
  gl_Position = view * vec4( b0.xyz + frame * p, 1.0 );
  depth = 0.5 - 0.5 * gl_Position.z;
}`
const leafFragment = /* glsl */ `
precision highp float;
flat in vec4 beam;
in float outer, depth;
in vec3 facing;
layout( location = 0 ) out vec4 a;
layout( location = 1 ) out vec4 b;
layout( location = 2 ) out vec4 c;
void main() {
  vec3 n = normalize( facing );
  a = vec4( outer, beam.xy, 1.0 );
  b = vec4( n.x * n.x, n.y * n.y, vec2( n.x * n.y, n.x * n.z ) + 0.501961 );
  c = vec4( n.y * n.z + 0.501961, beam.z, depth, beam.w );
}`
// The mean of what is covered in each dot. An empty one takes that of the nearest full ones, so
// that nothing dark comes in at the rim.
const meanFragment = /* glsl */ `
precision highp float;
uniform highp sampler2D fine0, fine1, fine2;
layout( location = 0 ) out vec4 a;
layout( location = 1 ) out vec4 b;
layout( location = 2 ) out vec4 c;
void main() {
  ivec2 at = ivec2( gl_FragCoord.xy ), low = at / ${dots} * ${dots}, high = low + ${dots - 1};
  a = b = c = vec4( 0.0 );
  float cover = 0.0;
  for ( int r = 0; r < 5; r ++ ) {
    for ( int y = - r; y <= r; y ++ ) for ( int x = - r; x <= r; x ++ ) {
      if ( max( abs( x ), abs( y ) ) != r ) continue;
      ivec2 cell = clamp( at + ivec2( x, y ), low, high ) * ${finer};
      for ( int j = 0; j < ${finer}; j ++ ) for ( int i = 0; i < ${finer}; i ++ ) {
        ivec2 p = cell + ivec2( i, j );
        vec4 one = texelFetch( fine0, p, 0 );
        if ( one.a < 0.5 ) continue;
        a += one; b += texelFetch( fine1, p, 0 ); c += texelFetch( fine2, p, 0 );
      }
    }
    if ( r == 0 ) cover = a.a / ${finer * finer}.0;
    if ( a.a > 0.0 ) break;
  }
  if ( a.a > 0.0 ) { b /= a.a; c /= a.a; a /= a.a; }
  // Farther out the search for the leaf that one sees goes on from the middle of the crown.
  else c.b = 0.5;
  a.a = cover;
}`

/** Draws the views of one form. Its leaves lie in `map` as the crown has them (crownNumbers.ts). */
export function crownViews(
  renderer: T.WebGLRenderer,
  map: T.Texture,
  leaves: number,
  leaf: Shape,
  droop: number,
  { base, top, radius }: { base: number; top: number; radius: number },
): Views {
  const low = 0.5 * (base + top)
  const reach = Math.hypot(radius, 0.5 * (top - base)) + 0.3
  const sheet = (size: number, mips: boolean) => {
    const target = new T.WebGLRenderTarget(size, size, {
      count: 3,
      depthBuffer: !mips,
      generateMipmaps: mips,
      minFilter: mips ? T.LinearMipmapLinearFilter : T.NearestFilter,
      magFilter: mips ? T.LinearFilter : T.NearestFilter,
    })
    return target
  }
  const fine = sheet(wide * finer, false),
    out = sheet(wide, true)
  const crown = new T.InstancedBufferGeometry()
  crown.setAttribute('position', new T.Float32BufferAttribute(leaf.position, 3))
  crown.setAttribute('normal', new T.Float32BufferAttribute(leaf.normal, 3))
  crown.setIndex(leaf.index)
  crown.instanceCount = leaves
  const plain = { glslVersion: T.GLSL3, side: T.DoubleSide, blending: T.NoBlending }
  const drawn = new T.RawShaderMaterial({
    ...plain,
    vertexShader: leafVertex,
    fragmentShader: leafFragment,
    uniforms: {
      blades: { value: map },
      view: { value: new T.Matrix4() },
      leafCount: { value: leaves },
      droop: { value: droop },
    },
  })
  const mean = new T.RawShaderMaterial({
    ...plain,
    depthTest: false,
    depthWrite: false,
    vertexShader: 'in vec3 position; void main() { gl_Position = vec4( position, 1.0 ); }',
    fragmentShader: meanFragment,
    uniforms: Object.fromEntries(fine.textures.map((value, i) => ['fine' + i, { value }])),
  })
  const quad = new T.PlaneGeometry(2, 2)
  const scene = new T.Scene(),
    camera = new T.Camera()
  const mesh = new T.Mesh<T.BufferGeometry, T.Material>(crown, drawn)
  mesh.frustumCulled = false
  scene.add(mesh)
  const bound = renderer.getRenderTarget(),
    clears = renderer.autoClear,
    colour = renderer.getClearColor(new T.Color()),
    alpha = renderer.getClearAlpha()
  renderer.autoClear = false
  renderer.setClearColor(0, 0)
  renderer.setRenderTarget(fine)
  renderer.clear()
  for (let v = 0; v < side * side; v++) {
    const { r, u, d } = wayOf(directionOf(v % side, Math.floor(v / side), side))
    const rows = [r, u, d.map((x) => -x)].map(([x, y, z]) => [x, y, z, -y * low].map((n) => n / reach))
    drawn.uniforms.view.value.set(...rows.flat(), 0, 0, 0, 1)
    drawn.uniformsNeedUpdate = true
    const size = dots * finer
    fine.viewport.set((v % side) * size, Math.floor(v / side) * size, size, size)
    renderer.setRenderTarget(fine)
    renderer.render(scene, camera)
  }
  mesh.geometry = quad
  mesh.material = mean
  renderer.setRenderTarget(out)
  renderer.render(scene, camera)
  renderer.setRenderTarget(bound)
  renderer.setClearColor(colour, alpha)
  renderer.autoClear = clears
  for (const one of [fine, crown, quad, drawn, mean]) one.dispose()
  return { sheets: out.textures, radius: reach, low }
}

/** Before the vertex of a card. */
export const cardHead = `
// How much the trees around leave of what one sees here, a gap here and a spray there. Through a gap
// one sees the next leaves in: of six layers from the front of the crown to its back, each hides half.
float cardGrows(vec3 from,vec3 d,float block){
  if(block<1.) return 1.;
  vec3 girth=vec3(crown.y,crown.z,crown.y);
  vec3 p=(from-vec3(0.,crown.x,0.))/girth, along=d/girth;
  float a=dot(along,along), b=dot(p,along), through=sqrt(max(.04*a,b*b-a*(dot(p,p)-1.))), open=1.;
  for(int i=0;i<6;i++){
    float grows=leafGrowth(from+d*(-b+(1.-(float(i)+.5)/3.)*through)/a,block,crown.y);
    open*=1.-.5*grows*grows;
  }
  return (1.-open)/.984;
}
`
/** In the vertex of a card: turns it to the eye. In place of the leaf's own words (treeCrown.ts). */
export const cardBegin = `
  mat3 place=mat3(instanceMatrix);
  vec3 stretch=vec3(dot(place[0],place[0]),dot(place[1],place[1]),dot(place[2],place[2]));
  vec3 heart=vec3(0.,cardMiddle,0.);
  // Straight lines stay straight when a tree is drawn out, so the views fit slender trees as well.
  vec3 towards=normalize((cameraPosition-instanceMatrix[3].xyz)*place/stretch-heart), rightward, upward;
  viewWay(towards,rightward,upward);
  // No wider and higher than the crown looks from here, as every dot around it costs as much as one of it.
  vec2 at2=position.xy*min(vec2(1.),(vec2(crown.y,crown.z*length(towards.xz)+crown.y*abs(towards.y))+.35)/cardRadius);
  viewsOf(towards,${side}.,vNodes,vLast);
  vec3 lies=heart+cardRadius*(at2.x*rightward+at2.y*upward);
  vec3 transformed=bent(lies);
  mat3 rigid=mat3(place[0]/sqrt(stretch.x),place[1]/sqrt(stretch.y),place[2]/sqrt(stretch.z));
  vCard=vec4(at2,stand.y,.5*fract(habit*17.3)-.25*step(.0001,habit));
  vTowards=towards;
  vSunward=normalize(solarDirection*rigid);
  vec3 round3=lies-vec3(0.,crown.x-.35*crown.y,0.);
  vCrown=normalMatrix*(place*(round3/stretch));
  vDeep=normalMatrix*(place*(cardRadius*towards/stretch));
  vec3 ray=solarDirection*place;
  // Where the crown bulges towards the eye.
  vec2 aside=at2*min(1.,1./max(.001,length(at2)));
  vGrows=cardGrows(lies,towards,stand.y);
  vec3 bulge=aside.x*rightward+aside.y*upward+sqrt(max(0.,1.-dot(aside,aside)))*towards;
  // The card stands before the wood it hides, out to the half of its crown. Moved along the line of
  // sight it looks as large as before.
  vec3 seen=(cameraPosition-instanceMatrix[3].xyz)*place/stretch-transformed;
  transformed+=normalize(seen)*.5*crown.y*sqrt(max(0.,1.-dot(aside,aside)));
  vec3 bud=vec3(0.,crown.x,0.)+.8*bulge*vec3(crown.y,crown.z,crown.y);
  vec3 girth3=vec3(1.2*crown.y,1.1*crown.z,1.2*crown.y);
  vec3 inside=(bud-vec3(0.,crown.x,0.))/girth3, onward=ray/stretch/girth3;
  float a3=dot(onward,onward), b3=dot(inside,onward);
  vExit=max(0.,(sqrt(max(0.,b3*b3-a3*(dot(inside,inside)-1.)))-b3)/a3)+1.5;
  #ifdef CROWN_LIT
    vec4 around=crownLit(bud,block);
    vAround=around.rgb;
    vOuter=around.a;
    vLitBlock=block;
  #endif
  vFar.y=habit>0.?fract(habit*41.7):.5;
  vFar.x=distance(cameraPosition,(instanceMatrix*vec4(0.,crown.x,0.,1.)).xyz)*clamp(OPENS,.12,1.4)-crown.y*length(place[0]);
`
export const cardVarying = `
varying vec4 vCard;
varying vec3 vDeep;
varying float vGrows;
flat varying vec3 vTowards,vSunward;
flat varying vec4 vNodes,vLast;
#ifdef CROWN_LIT
flat varying float vLitBlock;
#endif
`
/** Before the finish: what the views have for this dot, under the names a leaf has it. */
export const cardFragment = `
uniform highp sampler2D views0,views1,views2;
uniform float cardMiddle, cardRadius;
uniform vec2 cardTone;
uniform vec4 crown;
${letThroughGLSL}
${viewText}
#ifdef CROWN_LIT
${crownCellsGLSL}
vec3 cAround;
#endif
vec4 cLeaf; vec3 cCrown; float cBeam; vec2 cSun; float cSheen;
`
export const cardPaint = `
  {
    vec3 d=vTowards, r, u, found; float close;
    viewWay(d,r,u);
    if(!viewFind(views2,${side}.,${dots}.,vNodes,vLast,vCard.xy,r,u,d,found,close)) discard;
    vec4 a=textureLod(views0,found.xy,found.z);
    // Less than one of a dot's four samples.
    if(a.a<.125) discard;
    vec4 b=textureLod(views1,found.xy,found.z), c=textureLod(views2,found.xy,found.z);
    // A twig stays or goes as a whole. Which one is told by how its leaves lie, one in three facing any
    // way in the mean, so that a picture from afar keeps the mean as well.
    a.a*=clamp(vGrows+8.*vGrows*(1.-vGrows)*(b.x-.333),0.,1.);
    if(a.a<.125) discard;
    diffuseColor.a=a.a;
    vec3 sunward=vSunward;
    vec2 beside=normalize(sunward.xz);
    vec4 near4=max(vec4(0.),vec4(beside,-beside)); near4*=near4;
    cBeam=letThrough(dot(vec4(a.gb,c.g,c.a),near4),vCard.z);
    cLeaf=vec4(letThrough(a.r,vCard.z),0.,.5,cardTone.x+vCard.w);
    cCrown=normalize(vCrown+close*vDeep);
    #ifdef CROWN_LIT
      cAround=vAround;
      if(vOuter>-1.5) cAround=crownCellsAt(vec3(0.,cardMiddle,0.)+cardRadius*(vCard.x*r+vCard.y*u+close*d),vLitBlock).rgb*12.-9.;
    #endif
    mat3 facing=facingOf(b,c.r);
    cSun=lightOn(facing,sunward,d);
    cSheen=sheenOn(facing,sunward,d,.5);
  }
`
