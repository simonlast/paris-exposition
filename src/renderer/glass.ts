import * as T from 'three'
import { leavesInGlass, reflectedCity } from '../kit/kit.ts'
import { reflectedGround } from '../ground/ground.ts'
import { freely, type Allowance } from '../marquetry/allowance.ts'
import { softer } from './joined.ts'
import type { PlantsFor } from './around.ts'
import { reflectedRow } from './detail.ts'
import { oppositeGLSL, oppositePictures, type TakenStreet } from './opposite.ts'
import { paneMasks } from './paneMask.ts'
import { takePanes } from './panes.ts'
import { renderStatic } from './staticBatches.ts'
import { viewTarget } from './viewTarget.ts'

// The one glass of every flat shop window. A pane mirrors what really stands
// opposite, drawn from the eye's own mirror image, so the reflection is as
// sharp as the view and moves as it should. Panes in one plane share a mirror.
// Each mirror covers only the part of the picture its panes fill, at one texel
// a pixel. Small windows far away share a picture of the street opposite instead.

type Pane = { mesh: T.InstancedMesh; index: number; corners: T.Vector3[]; box: T.Box3; spot: number }
type Sheet = {
  normal: T.Vector3
  // Distance of the foremost pane along the normal. Nothing behind it shows.
  offset: number
  panes: Pane[]
  mesh: T.Group
  material: T.ShaderMaterial
  // The picture held, and the part of the mirror it covers.
  target?: T.WebGLRenderTarget
  held: T.Matrix4
  /** The last frame that looked into it. */
  looked: number
  light: string
  /** Something new stands in what it mirrors. */
  stale: boolean
  /** Whether any of its glass is silvered. */
  coat: boolean
  /** How much of what it shows is its own mirror. The rest is the picture of the street. */
  trust: number
  // How the eye stood then, and which panes were in view. Between two of them nothing
  // is drawn.
  eye: T.Matrix4
  // Pixels for each unit of height, at a distance of one.
  lens: number
  shows: Set<Pane>
  // All its panes, and how far across the widest is.
  box: T.Box3
  widest: number
}
/**
 * How glass that is silvered on its back mirrors. True silver has none of the first three.
 */
export type Silver = {
  /** Bright and dark come nearer to each other: 0 as they are, 1 all alike. */
  gentle?: number
  /** What stays as bright as it is then, as a share of plain daylight. */
  middle?: number
  /** How much of the colour goes. */
  grey?: number
  /** Old silver is never quite even. By how many metres an edge is blurred on the glass. */
  blur?: number
}
/** Has a pane mirror as silvered glass does. */
export function silver(
  pane: T.BufferGeometry,
  { gentle = 0, middle = 1, grey = 0, blur = 0 }: Silver = {},
) {
  const { count } = pane.attributes.position
  const each = Float32Array.from({ length: 4 * count }, (_, i) => [middle, grey, gentle, blur][i % 4])
  return pane.setAttribute('silver', new T.BufferAttribute(each, 4))
}
// Panes set a little in front of or behind each other still share a mirror.
const stepped = 0.6
// How large a window looks is counted for a picture this high, whatever the screen has. Fewer
// dots are drawn while one moves than at rest. Counted in those, a whole row of windows went
// over to a mirror of its own at the moment one stopped, and from bright to dark.
const counted = 1000
// Thousandths of that height, below which a window across is a glint of plain daylight.
const least = 2.5
// From here on it shows what stands opposite and nothing of the plain daylight.
const full = 2.4 * least
// From here on it asks for the picture of the street. Smaller ones show a plain sheen.
const glimpse = 20
// How much of a picture as wide as it is high all panes in the plane of a window fill together, from which it begins to show a
// mirror of its own, and from which it shows nothing else. Before that it keeps to the picture of the
// street taken from its bay, which moves rightly with whoever walks by. Each fold of a bay window
// stands in a plane of its own. When they took turns for a mirror, each had an old one, and what was
// missing in it came from the street: smudges at L'Acropole that changed at every turn.
const own = [0.07 * counted ** 2, 0.12 * counted ** 2]
// How wide of the same, from which a clear pane that keeps to the picture of its bay gets a true mirror once
// the visitor stands still. It fades in over what is there already, softer, in the same place, and
// out again at the next step.
const atRest = 120
// The same for silvered glass, by how wide its widest pane is. It shines too strongly
// for the picture of the street.
const ownCoat = [18, 36]
// From here on silvered glass gets its first one as soon as a large window does.
const plain = 80
/** How many pixels all panes of a sheet fill, seen from `eye`, wherever that looks. */
export function fills(
  s: { normal: T.Vector3; offset: number; panes: Pane[] },
  eye: T.Vector3,
  size: number,
) {
  const ahead = eye.dot(s.normal) - s.offset
  let sum = 0
  for (const { corners, box } of s.panes) {
    const area = corners[0].distanceTo(corners[1]) * corners[1].distanceTo(corners[2])
    const away = Math.max(ahead, box.getCenter(paneAt).distanceTo(eye))
    sum += (area * ahead) / away ** 3
  }
  return Math.max(0, sum) * size * size
}
// How far the eye may have gone since a small sign's picture was taken, for each metre to
// the glass, before the picture of the street comes nearer the truth. A limit of a few pixels
// let each mirror fade away between its turns, and all of them came back when one stopped.
const outlived = 0.5
// Frames from one small sign to the next while the eye moves, and to the next picture of
// the street, both longer while large windows are drawn too. Each costs a pass through
// the fair, however small it is.
const pace = { mirror: 4, street: 2, crowded: 8, landing: 6, silver: 2 }
// Large windows that may be drawn in one frame, those first whose picture is farthest off. The
// others keep what they have until it is their turn.
const atOnce = 3
// Pictures with the same eye until it counts as at rest. Between two moves of a hand on the mouse there often
// is one more picture, and each of those had every window in view drawn as sharp as it gets.
const settles = 8
// How sharp a picture has to be still for an eye that turns, against one that is drawn now.
const enough = { small: 0.7, large: 0.85 }
// Bent glass that still waits for its picture mirrors dim surroundings instead, as under trees or
// between houses. Plain daylight made it shine like a lamp.
const dim = 0.12
// Twice the most that a pane leans, in radians. See `tilt` in the shader.
const astray = 0.0135
const samples = { ...viewTarget, resolveDepthBuffer: false }
// A window keeps its picture together with how far away everything in it is. Whoever walks on
// sees each thing in it where it belongs from the new place, so it need not be drawn again.
// Only what one thing hides behind another is missing then, and the grain grows coarser. This
// is how many pixels may be missing beside an edge, and how far the eye may have gone for each
// metre to the glass. A true mirror drawn in turn with 19 others was farther off than this.
const lag = {
  small: { missing: 12, gone: 0.12 },
  large: { missing: 6, gone: 0.18 },
  // Silvered glass that looks large sends back all of the light, so there every missing dot shows. It
  // is drawn anew at nearly every step, but only for whoever stands right before it.
  silver: { missing: 1, gone: 0.02 },
}
// That is for silvered glass. Clear glass seen head-on sends back a sixteenth of the light, and
// what is wrong in it is as faint. So there a window may lag by up to these times as much.
const faint = { missing: 4, gone: 2 }
// What stands opposite is taken to be between this far from the glass and that.
const opposite = [3, 60]
// Pixels that a picture reaches past its panes, for what comes into them on the way.
const spareEdge = 40
// Pixels of the pictures that windows out of sight may keep, for when the eye turns back.
// A pixel takes about 36 bytes on the card.
const remembered = 4e6

const vertexShader = `#ifdef OPPOSITE
attribute float opposed;flat varying float spot;
#endif
#ifdef FADES
attribute float fades;flat varying float faded;
#endif
attribute vec4 silver;flat varying vec4 silvered;varying vec3 at;varying vec3 flatN;varying vec2 st;flat varying vec4 own;
void main(){
  mat4 m=modelMatrix*instanceMatrix;
  at=(m*vec4(position,1.)).xyz;
  // Some bays are squeezed to fit between their piers. A slanted pane then turns,
  // and its normal does not follow the matrix that places it.
  flatN=mat3(cross(m[1].xyz,m[2].xyz),cross(m[2].xyz,m[0].xyz),cross(m[0].xyz,m[1].xyz))*normal*sign(determinant(mat3(m)));
  st=uv;
  // Silvered glass carries a 1 at each corner. Clear panes leave it out.
  silvered=silver;
  #ifdef OPPOSITE
    spot=opposed;
  #endif
  #ifdef FADES
    faded=fades;
  #endif
  // No two panes hang quite alike.
  own=fract(sin(m[3].x*vec4(12.99,78.23,37.72,9.15)+m[3].z*vec4(39.35,11.14,83.16,51.71)+m[3].y*7.31)*43758.5453);
  gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
}`
// What flat and bent panes have in common. `ray` is where the glass looks and
// `mirrored` what it finds there.
const varyings = `flat varying vec4 silvered;varying vec3 at;varying vec3 flatN;varying vec2 st;flat varying vec4 own;
uniform sampler2D surface;uniform vec3 daylight;uniform float shown;`
const bend = `
  vec3 n=normalize(flatN);
  vec3 side=normalize(vec3(n.z,0.,-n.x)+vec3(1e-5,0.,0.));
  vec3 rise=cross(n,side);
  vec2 s=vec2(dot(at,side),at.y);
  // Polished plate of the time. It hangs a hair out of true, bows slowly and
  // carries faint waves from the rollers, which bend straight lines a little.
  vec2 tilt=(own.xy-.5)*.006;
  tilt+=vec2(sin(s.x*1.9+own.z*17.+.8*sin(s.y*1.3+own.w*6.)),sin(s.y*2.3+own.w*23.+.7*sin(s.x*1.7)))*.0011;
  tilt+=vec2(sin(s.x*9.7+s.y*2.1+own.x*31.),.6*sin(s.y*7.9-s.x*1.4+own.y*29.))*.00042;
  // Polishing by hand leaves shallow hollows, a palm to a forearm wide. No two are alike,
  // and a lamp post seen in them has soft kinks.
  vec2 hollow=s*vec2(2.7,1.9)+own.zw*13.;
  tilt+=vec2(cos(hollow.x*2.+3.1*sin(hollow.y*1.3))+.6*cos(hollow.x*4.7-2.3*sin(hollow.y*2.9)),
             .7*cos(hollow.y*2.6+2.7*sin(hollow.x*1.1)))*.0006;
  vec3 sight=normalize(at-cameraPosition);
  vec3 ray=reflect(sight,normalize(n-side*tilt.x-rise*tilt.y));`
const pane = `
  float coat=silvered.x>0.?1.:0.;
  mirrored=min(mirrored,vec3(24.));
  // Open sky in glass is a pale grey veil that never tints what stands behind. In the plate
  // of MAX it is nearly white in the upper panes, with the towers opposite dark against it,
  // and the figures below stand clear.
  float bright=dot(mirrored,vec3(.2126,.7152,.0722)),open=smoothstep(.08,.26,ray.y)*smoothstep(.1,.32,bright);
  // Blue sky comes back nearly as pale as cloud, so its edges never cut through the goods.
  vec3 veiled=mix(mirrored,3.*pow(bright,.55)*vec3(.97,1.,1.04),.8*open);
  // Silver sends back nearly all, as softly as \`Silver\` says.
  float middle=max(silvered.x,1e-4)*dot(daylight,vec3(.2126,.7152,.0722));
  vec3 calm=mix(mirrored,vec3(bright),silvered.y)*pow(max(bright,1e-4)/middle,-silvered.z);
  mirrored=mix(veiled,calm,coat);
  // Both faces of the sheet reflect, and again inside it: 4 percent each by the book, seen
  // head-on. We take 3. The shops here get less light than real ones, where the street
  // shines in and is thrown about, so at full strength the sunlit side of the bridge stands
  // before the figures. At 2 the pillar and street that show in the plate of Batik are lost.
  float face=.03+.97*pow(1.-min(1.,abs(dot(sight,n))),5.);
  float sheet=mix(2.*face/(1.+face),.84,coat);
  // A film of dust that shows where light falls on it, thicker at the edges.
  vec2 near=min(st,1.-st);
  float film=texture2D(surface,s*.63).r;
  float dust=(.004+.03*film*film)*(1.+1.2*exp(-max(0.,min(near.x,near.y))*28.));
  // The cloth never gets into the corners, least of all the lower ones.
  float corner=length(max(vec2(0.),near)/vec2(.11,.09));
  dust+=(.035+.09*film)*exp(-corner*corner*1.6)*(st.y<.5?1.:.45);
  // Plate glass of the time holds iron. What shows through it is a little darker and
  // greener, and the last finger's breadth at the rim is clearly green.
  float iron=(.022+.05*exp(-max(0.,min(near.x,near.y))*160.))*(1.-coat);
  vec3 light=mirrored*vec3(.95,.99,1.)*sheet+daylight*(.5*dust+iron*vec3(.02,.075,.05));
  float cover=1.-(1.-sheet)*(1.-dust)*(1.-iron);
  gl_FragColor=vec4(light/cover,cover);
  #include <colorspace_fragment>`
// Follows the ray through the picture until it goes behind something. Between where it leaves
// the glass and where it is lost in the distance it runs along a straight line in the picture,
// and its depth changes evenly on the way.
const fragmentShader = `${varyings}uniform sampler2D reflection,depths;uniform mat4 project;uniform vec4 plane;uniform vec4 part;uniform float trust;flat varying float spot;
#ifdef FADES
flat varying float faded;
#endif
${oppositeGLSL}
float deep(vec2 p){ return textureLod(depths,clamp(p*part.xy,part.zw,part.xy-part.zw),0.).r; }
vec3 light(vec2 p){ return textureLod(reflection,clamp(p*part.xy,part.zw,part.xy-part.zw),0.).rgb; }
// What the window's own mirror shows, and in \`has\` whether that place is in it.
vec3 mirror(vec3 sight,vec3 n,vec3 ray,out float has){
  // A pane set back from the shared plane keeps the direction of its ray.
  vec3 from=at-2.*(dot(at,plane.xyz)-plane.w)*plane.xyz;
  // It is followed as flat glass would send it. What the glass bends it by comes on top.
  vec3 straight=reflect(sight,n);
  vec4 a=project*vec4(from,1.),b=project*vec4(straight,0.),flat14=a+14.*b,bent=project*vec4(from+ray*14.,1.);
  vec3 first=a.xyz/max(a.w,1e-4)*.5+.5,last=b.xyz/max(b.w,1e-4)*.5+.5;
  // Half dots between the two.
  float apart=length((last.xy-first.xy)*part.xy/part.zw),many=clamp(ceil(apart*.4),1.,32.);
  float stride=abs(last.z-first.z)/many,before=0.,beside=1.,met=-1.;
  bool hidden=false;
  for(int i=1;i<=32;i++){
    if(float(i)>many) break;
    float k=float(i)/many,far=k;
    vec3 p=mix(first,last,k);
    if(p.z<deep(p.xy)){ hidden=false; before=k; continue; }
    // Where between the two it went in, or it only passes behind the edge of something.
    if(!hidden) for(int j=0;j<5;j++){
      float m=.5*(before+far); p=mix(first,last,m);
      if(p.z<deep(p.xy)) before=m; else far=m;
    }
    p=mix(first,last,far);
    // A ray that meets something comes upon it gently. Far behind it at once, it has passed its edge.
    // With a whole stride allowed, houses grew over the sky beside them until the next picture.
    if(p.z-deep(p.xy)<.04*stride+.03*abs(last.z-p.z)){ met=far; break; }
    // The last dots before the edge already hold some of the thing itself. Taken from there, a
    // dark house grew over the sky with every step.
    if(!hidden) beside=max(0.,before-5./max(apart,1e-3));
    hidden=true; before=k;
  }
  // What stands behind that edge isn't in the picture. What shows next to it is the best guess.
  if(met<0.) met=hidden?beside:1.;
  // An edge of something nearer that ends right here has mixed its colour in, and would be left as a
  // hair where that thing stood.
  float off=min(3.,.5*apart)/max(apart,1e-3),here=deep(mix(first,last,met).xy),slack=.03*abs(1.-here)+1e-5;
  if(here-deep(mix(first,last,met+off).xy)>slack) met-=off;
  else if(here-deep(mix(first,last,met-off).xy)>slack) met+=off;
  vec2 seen=mix(first.xy,last.xy,met)+.5*(bent.xy/bent.w-flat14.xy/flat14.w);
  vec2 rim=min(seen,1.-seen)*part.xy/part.zw;
  has=smoothstep(-6.,0.,min(rim.x,rim.y));
  if(silvered.x<=0.||silvered.w<=0.) return light(seen);
  vec3 side=normalize(vec3(n.z,0.,-n.x)+vec3(1e-5,0.,0.));
  vec4 c=project*vec4(straight+silvered.w*side,0.),d=project*vec4(straight+silvered.w*cross(n,side),0.);
  vec2 u=.5*(c.xy/c.w-b.xy/b.w),v=.5*(d.xy/d.w-b.xy/b.w);
  vec3 sum=vec3(0.);
  // By their roots, or the sky would grow over every dark edge.
  for(int i=0;i<8;i++){ float turn=.7854*float(i),far=i%2==0?1.:.5; sum+=sqrt(light(seen+far*(cos(turn)*u+sin(turn)*v))); }
  return sum*sum/64.;
}
// A window whose picture has not come yet shows none taken elsewhere, only how the light falls off from
// the open sky down to the shade opposite. That is the same from everywhere.
vec3 sheen(vec3 ray){ return daylight*mix(.17,.85,smoothstep(.1,.62,ray.y)); }
void main(){${bend}
  vec3 mirrored=daylight;
  float shows=shown;
  #ifdef FADES
    shows*=faded;
  #endif
  if(shows>0.){
    float has=0.,known=0.;
    vec3 seen=trust>0.?mirror(sight,n,ray,has):vec3(0.);
    has=trust>1.?1.:has*trust;
    if(has<1.){
      vec3 street=oppositeLight(at,ray,int(spot+.5),known);
      seen=mix(mix(sheen(ray),street,known),seen,has);
    }
    mirrored=mix(daylight,seen,shows);
  }${pane}
}`

const v = new T.Vector3(),
  m = new T.Matrix4()
function describe(mesh: T.InstancedMesh, index: number) {
  const g = mesh.geometry
  mesh.getMatrixAt(index, m)
  m.premultiply(mesh.matrixWorld)
  const normals = new T.Matrix3().getNormalMatrix(m)
  const facing = new T.Vector3()
  const one = new T.Vector3()
    .fromBufferAttribute(g.attributes.normal, 0)
    .applyMatrix3(normals)
    .normalize()
  for (let i = 0; i < g.attributes.normal.count; i++) {
    v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(normals).normalize()
    if (v.dot(one) < 0.9995) throw Error('Bent glass needs a mirror of its own: ' + (g.name || g.type))
    facing.add(v)
  }
  facing.normalize()
  g.computeBoundingBox()
  const { min, max } = g.boundingBox!
  // Corners in order round the pane, in its own frame.
  const flat = max.z - min.z < 1e-4
  const corners = (
    flat
      ? [
          [min.x, min.y, min.z],
          [max.x, min.y, min.z],
          [max.x, max.y, min.z],
          [min.x, max.y, min.z],
        ]
      : [
          [min.x, min.y, min.z],
          [max.x, min.y, max.z],
          [max.x, max.y, max.z],
          [min.x, max.y, min.z],
        ]
  ).map(([x, y, z]) => new T.Vector3(x, y, z).applyMatrix4(m))
  return { facing, pane: { mesh, index, corners, box: new T.Box3().setFromPoints(corners), spot: 0 } }
}

const flatGlass = (surface: T.Texture, daylight: T.Color, street: Street['uniforms']) =>
  new T.ShaderMaterial({
    name: 'shop window',
    defines: { OPPOSITE: 1 },
    transparent: true,
    depthWrite: false,
    vertexShader,
    fragmentShader,
    uniforms: {
      reflection: { value: null },
      depths: { value: null },
      surface: { value: surface },
      project: { value: new T.Matrix4() },
      plane: { value: new T.Vector4() },
      part: { value: new T.Vector4() },
      shown: { value: 0 },
      trust: { value: 0 },
      daylight: { value: daylight },
      ...street,
    },
  })

type Street = ReturnType<typeof oppositePictures>
// The panes of a shape, each of which knows the spot whose picture it shares.
function withSpots(shape: T.BufferGeometry, panes: Pane[]) {
  const g = new T.BufferGeometry()
  g.name = shape.name
  g.index = shape.index
  Object.assign(g.attributes, shape.attributes)
  g.boundingBox = shape.boundingBox
  g.setAttribute(
    'opposed',
    new T.InstancedBufferAttribute(new Float32Array(panes.map((p) => p.spot)), 1),
  )
  return g
}

// Sort every pane of a scene into planes, once it is built. `glass` is the
// material that shops give their panes. A mesh marked `shopGlass` joins them,
// whether it holds one pane an instance or many sheets in one shape.
export function shopWindows(
  scene: T.Scene,
  glass: T.Material,
  surface: T.Texture,
  daylight: T.Color,
  streets: TakenStreet[] = [],
) {
  const sheets: Sheet[] = []
  const street = oppositePictures(streets)
  const taken = scene.children.flatMap((o) =>
    o instanceof T.Mesh && !(o instanceof T.InstancedMesh) && o.userData.shopGlass ? takePanes(o) : [],
  )
  const loose = new T.InstancedMesh(new T.PlaneGeometry(), glass, taken.length)
  taken.forEach((place, i) => loose.setMatrixAt(i, place))
  for (const mesh of [...scene.children, loose]) {
    if (!(mesh instanceof T.InstancedMesh)) continue
    if (mesh.material !== glass && !mesh.userData.shopGlass) continue
    for (let i = 0; i < mesh.count; i++) {
      const { facing, pane } = describe(mesh, i)
      const offset = pane.corners[0].dot(facing)
      let sheet = sheets.find(
        (s) => s.normal.dot(facing) > 0.99995 && Math.abs(s.offset - offset) < stepped,
      )
      if (!sheet) {
        const material = flatGlass(surface, daylight, street.uniforms)
        sheet = {
          normal: facing,
          offset,
          panes: [],
          mesh: new T.Group(),
          material,
          held: new T.Matrix4(),
          looked: 0,
          light: '',
          stale: false,
          coat: false,
          trust: 0,
          eye: new T.Matrix4(),
          lens: 0,
          shows: new Set(),
          box: new T.Box3(),
          widest: 0,
        }
        sheets.push(sheet)
      }
      sheet.coat ||= mesh.geometry.hasAttribute('silver')
      sheet.offset = Math.max(sheet.offset, offset)
      sheet.panes.push(pane)
      sheet.box.union(pane.box)
      sheet.widest = Math.max(sheet.widest, pane.box.min.distanceTo(pane.box.max))
    }
    scene.remove(mesh)
  }
  // The street is taken from low in a pane, as high as somebody's eyes. The middle of a tall one
  // stands among the leaves of the trees before it. The lowest choose their spots first, so that
  // no shop looks out from the floor above.
  const seats = sheets.flatMap(({ normal, panes }) =>
    panes.map((pane) => {
      const middle = pane.box.getCenter(new T.Vector3())
      middle.y = Math.min(middle.y, pane.box.min.y + 1.5)
      return { pane, middle, normal }
    }),
  )
  seats.sort((a, b) => a.middle.y - b.middle.y)
  for (const { pane, ...place } of seats) pane.spot = street.spotFor(place)
  street.ready()
  for (const s of sheets) {
    s.material.uniforms.plane.value.set(...s.normal.toArray(), s.offset)
    const shapes = new Map<T.BufferGeometry, Pane[]>()
    for (const p of s.panes) shapes.set(p.mesh.geometry, [...(shapes.get(p.mesh.geometry) ?? []), p])
    for (const [shape, panes] of shapes) {
      const mesh = new T.InstancedMesh(withSpots(shape, panes), s.material, panes.length)
      mesh.name = 'shop window'
      panes.forEach((p, i) => {
        p.mesh.getMatrixAt(p.index, m)
        mesh.setMatrixAt(i, m)
      })
      mesh.layers.set(3)
      // Stay at the top level, where fixed things are looked for.
      scene.add(mesh)
    }
  }
  return Object.assign(sheets, { street })
}
type Sheets = Sheet[] & { street: Street }

// Windows so far away that they are a glint of plain daylight, whatever stands opposite. From
// the air that is nearly every one, so all of one shape are drawn at once. Only where the
// visitor stands decides which they are, so nothing changes when the eye turns.
export const glints = (scene: T.Scene, sheets: Sheets) =>
  together(scene, sheets, 'shop windows far away', (s, size, away) =>
    s.widest * size < least * away ? 1 : undefined,
  )

// Windows large enough to show something of the street, and too small for a mirror of their own.
// They differ only in the spot whose picture they look into and in how much they show of it, so
// they are drawn at once as well.
function streetOnly(scene: T.Scene, sheets: Sheets) {
  const { street } = sheets
  return together(
    scene,
    sheets,
    'shop windows with the street',
    (s, size, away, eye) => {
      const across = (s.widest * size) / Math.max(away, 1e-3)
      if (
        across < least ||
        across > (s.coat ? ownCoat[0] : atRest) ||
        (!s.coat && fills(s, eye, size) > own[0])
      )
        return
      return T.MathUtils.smoothstep(across, least, full)
    },
    street,
  )
}

// Most shops made a plain sheet of their own. Whatever holds the same numbers counts as one shape.
function sameShapes() {
  const found = new Map<string, T.BufferGeometry>(),
    known = new Map<T.BufferGeometry, T.BufferGeometry>()
  return (g: T.BufferGeometry) => {
    let same = known.get(g)
    if (!same) {
      const parts = Object.entries({ ...g.attributes, index: g.index })
      const numbers = parts
        .map(([name, a]) =>
          a instanceof T.BufferAttribute
            ? `${name} ${a.itemSize} ${a.normalized} ${a.array.constructor.name} ${a.array}`
            : `${name} ${a ? g.uuid : 'none'}`,
        )
        .sort()
        .join('|')
      same = found.get(numbers) ?? g
      found.set(numbers, same)
      known.set(g, same)
    }
    return same
  }
}

// Draws the windows at once for which `shows` tells how much they show of what lies opposite, where
// `away` is how far off the nearest of a plane is. With `street` each pane knows its spot, and
// shows as much of that. Without it they all show plain daylight.
function together(
  scene: T.Scene,
  sheets: Sheets,
  name: string,
  shows: (s: Sheet, size: number, away: number, eye: T.Vector3) => number | undefined,
  street?: Street,
) {
  const chosen = new Map<Sheet, number>()
  const shapes = new Map<T.BufferGeometry, { s: Sheet; p: Pane }[]>()
  const shapeOf = sameShapes()
  for (const s of sheets)
    for (const p of s.panes) {
      const shape = shapeOf(p.mesh.geometry)
      const alike = shapes.get(shape)
      if (alike) alike.push({ s, p })
      else shapes.set(shape, [{ s, p }])
    }
  const [first] = sheets
  const material =
    first &&
    flatGlass(
      first.material.uniforms.surface.value,
      first.material.uniforms.daylight.value,
      sheets.street.uniforms,
    )
  if (street && material) {
    material.uniforms.shown.value = 1
    material.defines.FADES = 1
  }
  const sets = [...shapes].map(([shape, panes]) => {
    const own = street
      ? withSpots(
          shape,
          panes.map(({ p }) => p),
        )
      : shape
    const fades = new T.InstancedBufferAttribute(new Float32Array(panes.length), 1)
    if (street) own.setAttribute('fades', fades.setUsage(T.DynamicDrawUsage))
    const mesh = new T.InstancedMesh(own, material, panes.length)
    mesh.name = name
    // Before the nearer windows, which may stand in front of these.
    if (street) mesh.renderOrder = -1
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.layers.set(3)
    mesh.frustumCulled = false
    mesh.visible = false
    scene.add(mesh)
    return { mesh, panes, fades }
  })
  const from = new T.Vector3(Infinity, 0, 0)
  let tall = 0
  /** `size` is how many pixels a metre fills at a distance of one. */
  return (eye: T.Vector3, size: number) => {
    if (from.equals(eye) && tall === size) return chosen
    from.copy(eye)
    tall = size
    let changed = false,
      fading = false
    for (const s of sheets) {
      const now = shows(s, size, s.box.distanceToPoint(eye), eye),
        had = chosen.get(s)
      if (now === had) continue
      if (now === undefined || had === undefined) changed = true
      else fading = true
      if (now === undefined) chosen.delete(s)
      else chosen.set(s, now)
    }
    if (street && (changed || fading))
      for (const { panes, fades } of sets) {
        let n = 0,
          other = false
        for (const { s } of panes) {
          const now = chosen.get(s)
          if (now === undefined) continue
          const fade = Math.fround(now)
          other ||= fades.array[n] !== fade
          fades.array[n++] = fade
        }
        if (other) fades.needsUpdate = true
      }
    if (!changed) return chosen
    for (const { mesh, panes } of sets) {
      let n = 0
      for (const { s, p } of panes) {
        if (!chosen.has(s)) continue
        p.mesh.getMatrixAt(p.index, m)
        if (street) mesh.geometry.attributes.opposed.setX(n, p.spot)
        mesh.setMatrixAt(n++, m)
      }
      if (street) mesh.geometry.attributes.opposed.needsUpdate = true
      mesh.count = n
      mesh.visible = n > 0
      mesh.instanceMatrix.needsUpdate = true
    }
    return chosen
  }
}

const near = new T.Vector4(),
  far = new T.Vector4()
// The part of the picture that a pane fills, in clip units, grown into `box`.
// Edges that run behind the eye are cut at the near plane.
export function spread(
  corners: T.Vector3[],
  fold: (p: T.Vector3) => T.Vector3,
  clip: T.Matrix4,
  box: T.Box2,
) {
  const least = 0.02
  for (let i = 0; i < 4; i++) {
    // Every pane in the fair may come by here in a picture, so nothing is made anew.
    const a = fold(corners[i])
    near.set(a.x, a.y, a.z, 1).applyMatrix4(clip)
    const b = fold(corners[(i + 1) % 4])
    far.set(b.x, b.y, b.z, 1).applyMatrix4(clip)
    if (near.w < least && far.w < least) continue
    if (near.w < least) near.lerp(far, (least - near.w) / (far.w - near.w))
    else if (far.w < least) far.lerp(near, (least - far.w) / (near.w - far.w))
    box.expandByPoint(point.set(near.x / near.w, near.y / near.w))
    box.expandByPoint(point.set(far.x / far.w, far.y / far.w))
  }
}
const point = new T.Vector2()

// The part of a pane that the screen shows, as this eye has its corners and as a picture taken with `held`
// does: at the glass, and in the far distance behind it.
type Corner = { now: T.Vector4; then: T.Vector4; away: T.Vector4 }
function inSight(
  corners: T.Vector3[],
  fold: (p: T.Vector3) => T.Vector3,
  clip: T.Matrix4,
  held: T.Matrix4,
  { x, y }: T.Vector2,
  image: T.Vector3,
): Corner[] {
  let rest: Corner[] = corners.map((c) => {
    const now = new T.Vector4(...fold(c).toArray(), 1),
      then = now.clone().applyMatrix4(held),
      away = new T.Vector4(now.x - image.x, now.y - image.y, now.z - image.z, 0).applyMatrix4(held)
    return { now: now.applyMatrix4(clip), then, away }
  })
  for (const inside of [
    ({ now }: Corner) => now.w - 0.02,
    ({ now }: Corner) => x * now.w - now.x,
    ({ now }: Corner) => x * now.w + now.x,
    ({ now }: Corner) => y * now.w - now.y,
    ({ now }: Corner) => y * now.w + now.y,
  ]) {
    const next: Corner[] = []
    rest.forEach((a, i) => {
      const b = rest[(i + 1) % rest.length],
        [p, q] = [inside(a), inside(b)]
      if (p >= 0) next.push(a)
      if (p >= 0 !== q >= 0) {
        const t = p / (p - q)
        next.push({
          now: a.now.clone().lerp(b.now, t),
          then: a.then.clone().lerp(b.then, t),
          away: a.away.clone().lerp(b.away, t),
        })
      }
    })
    rest = next
  }
  return rest
}
type Looked = Parameters<typeof inSight>
// Whether that picture has all of it. What is seen in a pane lies between its glass and the far distance, so
// both are looked for.
export function covers(...pane: Looked) {
  const holds = ({ x, y, w }: T.Vector4) => w > 0 && Math.max(Math.abs(x), Math.abs(y)) < w
  return inSight(...pane).every(({ then, away }) => holds(then) && holds(away))
}
/**
 * How sharp a picture taken with `held` still is in a pane, for an eye that has only turned since: 1 as one
 * drawn now, and less where the pane has come nearer to the edge of the screen, which has more dots for the
 * same angle. Nothing else in a mirror changes while one turns.
 */
export function sharpIn(...pane: Looked) {
  return Math.min(1, ...inSight(...pane).map(({ now, then }) => (now.w / Math.max(1e-6, then.w)) ** 1.5))
}

// Turn `mirror` into the eye's image behind a sheet, looking out through the
// part of the picture in `box`, with everything behind the glass cut away.
const plane = new T.Plane(),
  cut = new T.Vector4(),
  corner = new T.Vector4(),
  [right, up, back] = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
export function behind(
  eye: T.PerspectiveCamera,
  normal: T.Vector3,
  offset: number,
  mirror: T.PerspectiveCamera,
) {
  eye.matrixWorld.extractBasis(right, up, back)
  for (const axis of [right, up, back]) axis.reflect(normal)
  mirror.matrixWorld.makeBasis(right.negate(), up, back)
  const p = v.setFromMatrixPosition(eye.matrixWorld)
  p.addScaledVector(normal, -2 * (p.dot(normal) - offset))
  mirror.matrixWorld.setPosition(p)
  mirror.matrixWorld.decompose(mirror.position, mirror.quaternion, mirror.scale)
  mirror.matrixWorldInverse.copy(mirror.matrixWorld).invert()
  mirror.near = eye.near
  mirror.far = eye.far
  mirror.projectionMatrix.copy(eye.projectionMatrix)
  // Left and right change places in a mirror, for a shifted lens too.
  mirror.projectionMatrix.elements[8] *= -1
}
/**
 * How many times coarser what a window mirrors may be. Glass gives back a thirteenth of the light
 * straight on and nearly all of it at a glancing view, so an error there is that much harder to
 * see. Schlick's approximation for both faces of the sheet, at the pane that is nearest.
 */
export function coarserIn(panes: { box: T.Box3 }[], normal: T.Vector3, offset: number, eye: T.Vector3) {
  let near = Infinity,
    straight = 0
  for (const { box } of panes) {
    const far = box.getCenter(paneAt).distanceTo(eye)
    if (far >= near) continue
    near = far
    straight = Math.min(1, Math.abs(eye.dot(normal) - offset) / Math.max(far, 1e-3))
  }
  const face = 0.04 + 0.96 * (1 - straight) ** 5
  return Math.min(4, (1 + face) / (2 * face))
}
const paneAt = new T.Vector3()
export function narrow(mirror: T.PerspectiveCamera, box: T.Box2, normal: T.Vector3, offset: number) {
  const x = 2 / (box.max.x - box.min.x),
    y = 2 / (box.max.y - box.min.y)
  const proj = mirror.projectionMatrix
  proj.premultiply(
    m
      .makeScale(x, y, 1)
      .setPosition((-(box.max.x + box.min.x) * x) / 2, (-(box.max.y + box.min.y) * y) / 2, 0),
  )
  const e = proj.elements,
    inverse = mirror.projectionMatrixInverse.copy(proj).invert()
  plane.setComponents(...normal.toArray(), -offset - 0.002).applyMatrix4(mirror.matrixWorldInverse)
  cut.set(...plane.normal.toArray(), plane.constant)
  corner.set(Math.sign(cut.x), Math.sign(cut.y), 1, 1).applyMatrix4(inverse)
  cut.multiplyScalar(2 / cut.dot(corner))
  e[2] = cut.x
  e[6] = cut.y
  e[10] = cut.z + 1
  e[14] = cut.w
  inverse.copy(proj).invert()
}

// How far an eye has turned, in radians, and moved.
function wentFrom({ elements: a }: T.Matrix4, { elements: b }: T.Matrix4) {
  const moved = Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14])
  if (a.every((n, i) => i > 11 || n === b[i])) return { turned: 0, moved }
  const trace = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + (a[4] * b[4] + a[5] * b[5] + a[6] * b[6])
  const cos = (trace + a[8] * b[8] + a[9] * b[9] + a[10] * b[10] - 1) / 2
  return { turned: Math.max(1e-6, Math.acos(Math.min(1, Math.max(-1, cos)))), moved }
}

const round = (n: number) => {
  for (const size of [64, 128, 256, 384, 512, 768, 1024, 1280, 1600]) if (n <= size) return size
  return 2048
}
export type WindowUpdate = {
  renderer: T.WebGLRenderer
  scene: T.Scene
  eye: T.PerspectiveCamera
  frustum: T.Frustum
  /** Changes with the sun. A reflection never outlives its light. */
  light: string
  /** Draw every reflection afresh, as for a photograph. */
  still: boolean
  /** Finer shapes have come for what the windows show. */
  anew?: boolean
  /** The scene has just opened. Reflections in small, distant windows can wait. */
  opening?: boolean
  /** The eye has leapt and its picture is still rough. Only windows without a mirror get one. */
  landing?: boolean
  hidden?: (box: T.Box3) => boolean
  /** Puts out the leaves that a mirror shows from its place, before each of its pictures. */
  plant: (eye: T.Vector3, frustum: T.Frustum, mirror: PlantsFor) => void
  /** Asked before a picture is drawn that would only be a better one. Without it, all may come. */
  allowance?: Allowance
}
const clipped = new T.Matrix4(),
  sight = new T.Frustum()
/** What a mirror's camera takes in. The next call changes it. */
const seenBy = ({ projectionMatrix, matrixWorldInverse }: T.Camera) =>
  sight.setFromProjectionMatrix(clipped.multiplyMatrices(projectionMatrix, matrixWorldInverse))
// Beside what is on every layer. Plants are the same as the visitor sees, not a rough stand-in.
export const seenInGlass = () => [
  reflectedGround,
  reflectedCity,
  leavesInGlass,
  reflectedRow(1),
  reflectedRow(2),
]
export function windowMirrors(scene: T.Scene, sheets: Sheets) {
  const { street } = sheets
  const farOnes = glints(scene, sheets),
    middling = streetOnly(scene, sheets)
  const mirror = new T.PerspectiveCamera()
  mirror.matrixAutoUpdate = mirror.matrixWorldAutoUpdate = false
  for (const layer of seenInGlass()) mirror.layers.enable(layer)
  const spare: T.WebGLRenderTarget[] = []
  const box = new T.Box2(),
    clip = new T.Matrix4(),
    look = new T.Matrix4()
  const views: T.Frustum[] = []
  const last = new T.Matrix4()
  function target(s: Sheet, width: number, height: number) {
    const [w, h] = [round(width), round(height)]
    if (s.target?.width === w && s.target.height === h) return s.target
    if (s.target) spare.push(s.target)
    const i = spare.findIndex((t) => t.width === w && t.height === h)
    s.target =
      i < 0
        ? new T.WebGLRenderTarget(w, h, {
            ...samples,
            depthTexture: new T.DepthTexture(w, h, T.FloatType),
            resolveDepthBuffer: true,
          })
        : spare.splice(i, 1)[0]
    s.target.scissorTest = true
    // A few of each size come and go on a walk. Let older ones be freed.
    while (spare.length > 6) spare.shift()!.dispose()
    return s.target
  }
  let frame = 0
  // Windows long out of sight give their pictures back, the longest first. Otherwise
  // each shop front that was ever looked at would stay on the card.
  function forget() {
    let pixels = 0
    for (const s of sheets
      .filter((s) => s.target && s.looked < frame)
      .sort((a, b) => b.looked - a.looked)) {
      pixels += s.target!.width * s.target!.height
      if (pixels <= remembered) continue
      s.target!.dispose()
      s.target = undefined
      s.material.uniforms.reflection.value = s.material.uniforms.depths.value = null
      s.light = ''
    }
  }
  // Where the panes of a sheet lie in its mirror's picture, no farther out than `low` and `high`.
  // A hidden pane counts for nothing. Leaves `mirror` behind the sheet.
  function find(s: Sheet, eye: T.PerspectiveCamera, panes: Pane[], fold: (p: T.Vector3) => T.Vector3) {
    behind(eye, s.normal, s.offset, mirror)
    clip.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
    const drawn: Pane[] = []
    const part = new T.Box2(),
      parts: T.Box2[] = []
    for (const p of panes) {
      const one = new T.Box2()
      spread(p.corners, fold, clip, one)
      one.min.sub(reach).sub(edge).max(low)
      one.max.add(reach).add(edge).min(high)
      if (one.isEmpty() || one.max.x - one.min.x < 1e-6 || one.max.y - one.min.y < 1e-6) continue
      parts.push(one)
      drawn.push(p)
      part.union(one)
    }
    return { drawn, part, parts }
  }
  // Waves and tilts turn a ray by up to `astray`, so it looks a little past
  // the edge of its pane, and past the edge of the screen.
  function pastScreen({ projectionMatrix: { elements: lens } }: T.PerspectiveCamera) {
    reach.set(astray * (lens[0] + 1 / lens[0]), astray * (lens[5] + 1 / lens[5]))
    screen.set(1, 1).add(reach)
    low.copy(screen).negate()
    high.copy(screen)
  }
  // How large the largest pane looks, as metres across by metres away.
  const span = (panes: Pane[], from: T.Vector3) =>
    Math.max(...panes.map((p) => p.box.min.distanceTo(p.box.max) / p.box.distanceToPoint(from)))
  // What the nearest of what stands opposite may have shifted against the farthest, in pixels, which
  // the depth of the picture can't make good. `tall` is what the eye's way takes up a metre off.
  const apart = (tall: number, near: number) =>
    tall * (1 / (near + opposite[0]) - 1 / (near + opposite[1]))
  // How far a window lags behind the eye, against what it may (`lag`). Each pane counts by
  // the share of the light that its glass sends back: the slanted look into a far pane gets the
  // most of it, but a step also shifts less there.
  function lags(
    s: Sheet,
    panes: Pane[],
    from: T.Vector3,
    moved: number,
    lens: number,
    { missing, gone }: { missing: number; gone: number },
  ) {
    let most = 0
    for (const { box } of panes) {
      const near = box.distanceToPoint(from)
      const straight = Math.abs(box.getCenter(middle).sub(from).normalize().dot(s.normal))
      const face = 0.03 + 0.97 * (1 - Math.min(1, straight)) ** 5
      const strong = s.coat ? 1 : (2 * face) / (1 + face)
      const more = (limit: number) => T.MathUtils.clamp(0.5 / strong, 1, limit)
      most = Math.max(
        most,
        apart((moved * lens * counted) / 2, near) / (missing * more(faint.missing)),
        moved / (gone * more(faint.gone) * near),
      )
    }
    return most
  }
  const foldOver = (s: Sheet) => (p: T.Vector3) =>
    corner3.copy(p).addScaledVector(s.normal, -2 * (p.dot(s.normal) - s.offset))
  type Job = {
    s: Sheet
    small: boolean
    box: T.Box2
    pixels: number
    must: boolean
    /** It is large and silvered, and what it holds only lags behind the eye. */
    turn: boolean
    /** How far its picture is off, in pixels or so. */
    wrong: number
    parts: T.Box2[]
    panes: Pane[]
  }
  let due: Job[] = [],
    // The half of a picture of the street that is drawn in this frame.
    half: number | undefined,
    // Frames since the last small mirror, and since the last picture of the street.
    since = { mirror: 0, street: 0, landing: 0, silver: 0 },
    left = false,
    // How many pictures the eye has been where it is.
    stands = 0
  // Chooses the windows that are drawn anew in this frame. If there are any, it returns a test
  // of what shows in them, for whatever puts out the trees behind the visitor's back.
  function plan(update: WindowUpdate) {
    const { renderer, eye, frustum, light, still, anew, opening, landing, hidden } = update
    const { allowance = freely } = update
    frame++
    stands = last.equals(eye.matrixWorld) ? stands + 1 : 0
    const rests = stands >= settles
    last.copy(eye.matrixWorld)
    let dull = false
    half = undefined
    since.mirror++
    since.street++
    since.silver++
    const { width, height } = renderer.domElement
    const from = place.setFromMatrixPosition(eye.matrixWorld).clone(),
      lens = eye.projectionMatrix.elements
    const jobs: Job[] = []
    const ask = (panes: Pane[]) => {
      for (const p of panes)
        if (span([p], from) * size > glimpse) street.want(p.spot, p.box.getCenter(middle), from, frame)
    }
    // A still picture shows even these with what they mirror.
    // What a picture takes in beyond the window's edges makes no window look smaller (src/app/moved.ts).
    const size = (eye.projectionMatrix.elements[5] * counted * 0.5) / (softer.get(eye) ?? 1)
    const glint = farOnes(from, still ? Infinity : size)
    const shared = middling(from, still ? Infinity : size)
    for (const s of sheets) {
      s.material.visible = false
      if (glint.has(s)) continue
      if (from.dot(s.normal) - s.offset < 0.01) continue
      const panes = s.panes.filter((p) => frustum.intersectsBox(p.box) && !hidden?.(p.box))
      if (!panes.length) continue
      if (shared.has(s)) {
        s.material.uniforms.trust.value = s.trust = 0
        ask(panes)
        continue
      }
      const fold = foldOver(s)
      pastScreen(eye)
      // While the eye turns, a little of what comes into view next, or a pane at the edge
      // of the screen had to be drawn again in every frame.
      const { turned, moved } = wentFrom(s.eye, eye.matrixWorld)
      const turns = !rests && !still && !moved
      edge.set(0, 0)
      if (!still) {
        edge.set((2 * spareEdge) / width, (2 * spareEdge) / height)
        const more = turns ? ahead : edge
        low.sub(more)
        high.add(more)
      }
      const looked = turns ? s.panes.filter((p) => !hidden?.(p.box)) : panes
      const { drawn, part, parts } = find(s, eye, looked, fold)
      if (!parts.length) continue
      const across = span(panes, from) * size
      s.material.visible = true
      const w = ((part.max.x - part.min.x) * width) / 2,
        h = ((part.max.y - part.min.y) * height) / 2
      const { shown, trust } = s.material.uniforms
      shown.value = still ? 1 : T.MathUtils.smoothstep(across, least, full)
      if (across < least && !still) continue
      const most = still
        ? 1
        : s.coat
          ? T.MathUtils.smoothstep(across, ownCoat[0], ownCoat[1])
          : T.MathUtils.smoothstep(fills(s, from, size), own[0], own[1])
      if (most < 1) ask(panes)
      // Such a pane shows its own mirror only from the very place where it was drawn.
      const resting = !s.coat && !most && across > atRest
      // So there is something left to do for when the visitor stops.
      if (resting && !rests) dull = true
      if (!most && !(resting && (rests || s.trust))) {
        trust.value = s.trust = 0
        continue
      }
      s.looked = frame
      const fresh = s.light === light
      image.setFromMatrixPosition(mirror.matrixWorld)
      const whole = fresh && panes.every((p) => covers(p.corners, fold, clip, s.held, screen, image))
      // An eye that only turns sees the same picture behind the glass. It is not as sharp
      // where a pane has come nearer to the edge, so it is drawn again once that shows, or
      // the eye rests. The dots of the moment count the same way.
      const silver = s.coat && across > plain
      const small =
        resting ||
        (s.coat && !silver && (w - edge.x * width) * (h - edge.y * height) < 0.06 * width * height)
      // How far what stands opposite may have shifted behind the glass since, in pixels. Panes
      // far away see hardly anything of a step.
      const near = Math.min(...panes.map((p) => p.box.distanceToPoint(from)))
      const tall = (moved * lens[5] * height) / 2
      const shift = tall / Math.max(near, 1e-3)
      // And how far the nearest of it against the farthest, which its depth can't make good.
      const parted = apart(tall, near)
      const lagging = lags(
        s,
        panes,
        from,
        moved,
        lens[5],
        lag[small ? 'small' : silver ? 'silver' : 'large'],
      )
      if (anew) s.stale = true
      const kept = whole && !s.stale && !still
      const dots = lens[5] * height
      const sharp = () =>
        (s.lens / dots) *
        Math.min(...panes.map((p) => sharpIn(p.corners, fold, clip, s.held, screen, image)))
      // A large one is drawn at once. A small one fades in, and out if its picture outlives.
      const holds =
        fresh &&
        (resting ? kept && rests && !moved && !turned && s.lens === dots : moved < outlived * near)
      s.trust = small ? T.MathUtils.clamp(s.trust + (holds ? 0.1 : -0.1), 0, 1) : 1
      if (!fresh) s.trust = 0
      // Above 1 it never asks for the street, not even where its picture ends.
      trust.value = !small && whole && most === 1 ? 2 : Math.min(resting ? 1 : most, s.trust)
      if (small && s.trust < 1) {
        dull = true
        if (most === 1) ask(panes)
      }
      if (resting && !rests) continue
      if (kept && (small || panes.every((p) => s.shows.has(p)))) {
        if (!turned && !moved && s.lens === dots) continue
        if (small && !resting && shift < 0.25 && turned < 0.12 && s.lens === dots) continue
        if (!rests && lagging < 1 && sharp() > enough[small ? 'small' : 'large']) {
          dull = true
          continue
        }
      }
      // Large windows are drawn at each step. Small ones wait for their turn, and show the
      // street meanwhile wherever their picture has nothing.
      jobs.push({
        s,
        small,
        box: part,
        pixels: w * h,
        // Its picture only lags. Drawn all at every step, two signs took 1.9 ms of each frame.
        turn: !rests && !still && silver && kept && panes.every((p) => s.shows.has(p)),
        must: still || !small || (!fresh && across > plain),
        wrong: fresh ? parted + 20 * turned + (s.stale ? 1 : 0) + (whole ? 0 : 100) : 1e3,
        parts,
        panes: drawn,
      })
    }
    const byNeed = (a: Job, b: Job) => b.wrong * b.pixels ** 0.5 - a.wrong * a.pixels ** 0.5
    const waiting = jobs.filter((j) => !j.must).sort(byNeed)
    // Silvered ones take turns, the one that is furthest off first.
    const [worst] = jobs.filter((j) => j.turn).sort(byNeed)
    const silver = since.silver >= pace.silver ? worst : undefined
    if (silver) since.silver = 0
    const large = jobs.filter((j) => j.must && (!j.turn || j === silver)).sort(byNeed)
    const must = large.slice(0, still ? Infinity : atOnce)
    // Until its turn comes a large one shows the street where it has nothing of its own.
    for (const { s, panes } of large.slice(must.length))
      if (s.material.uniforms.trust.value < 2) ask(panes)
    // One small thing at a time, unless the eye rests.
    let room = opening || still ? 0 : rests ? 2 : 1
    const crowded = must.length > 0 && !rests
    if (!still) street.ask(light, from, frame)
    const next = still ? undefined : street.due(light, from)
    if (
      next !== undefined &&
      room &&
      (rests || since.street >= (crowded ? pace.crowded : pace.street))
    ) {
      half = next
      since.street = 0
      room--
    }
    if (rests || since.mirror >= (crowded ? pace.crowded : pace.mirror))
      due = [...must, ...waiting.slice(0, room)]
    else due = must
    // What would only be better waits for a picture that has less to do.
    const waits = (due.length > must.length || half !== undefined) && !still && !allowance.may()
    if (waits) {
      due = must
      if (half !== undefined) since.street = pace.crowded
      half = undefined
    }
    if (due.length > must.length) since.mirror = 0
    const fading = street.settle(light)
    left = waits || dull || fading || next !== undefined || street.coming() || due.length < jobs.length
    // One picture now and then, and none that would only be a better one.
    if (landing && !still) {
      const first = due.find(({ s }) => s.light !== light)
      const now = ++since.landing >= pace.landing && (first || half !== undefined)
      if (now) since.landing = 0
      due = now && first ? [first] : []
      if (!now || first) half = undefined
      left = true
    }
    return due.length > 0 || half !== undefined
  }
  // Draws them, and tells whether another frame would still sharpen something.
  function reflect({ renderer, scene, eye, frustum, light, still, plant }: WindowUpdate) {
    const { width, height } = renderer.domElement
    for (const { s, small, box, pixels, parts, panes } of due) {
      behind(eye, s.normal, s.offset, mirror)
      // Between two windows of a row stands a wall. Skip what only it could show. A small one
      // is drawn whole, so that a window which comes from behind something finds its part.
      if (!small)
        parts.forEach((part, i) => {
          narrow(mirror, part, s.normal, s.offset)
          clip.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
          ;(views[i] ??= new T.Frustum()).setFromProjectionMatrix(clip)
          behind(eye, s.normal, s.offset, mirror)
        })
      const looks = views.slice(0, parts.length)
      if (small) paneMasks.delete(mirror)
      else paneMasks.set(mirror, (b) => looks.some((f) => f.intersectsBox(b)))
      narrow(mirror, box, s.normal, s.offset)
      const scale = Math.min(1, Math.sqrt(1.9e6 / pixels))
      const w = Math.max(8, Math.min(2048, Math.ceil(((box.max.x - box.min.x) * width * scale) / 2))),
        h = Math.max(8, Math.min(2048, Math.ceil(((box.max.y - box.min.y) * height * scale) / 2)))
      const t = target(s, w, h)
      t.viewport.set(0, 0, w, h)
      t.scissor.set(0, 0, w, h)
      renderer.setRenderTarget(t)
      const from = image.setFromMatrixPosition(eye.matrixWorld)
      const coarser = still ? 1 : coarserIn(panes, s.normal, s.offset, from)
      softer.set(mirror, coarser)
      plant(mirror.position, seenBy(mirror), {
        of: s,
        coarser,
        viewer: { place: eye.position, view: frustum },
      })
      renderStatic(renderer, scene, mirror)
      s.held.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
      const u = s.material.uniforms
      u.project.value.copy(s.held)
      u.reflection.value = t.texture
      u.depths.value = t.depthTexture
      u.part.value.set(w / t.width, h / t.height, 0.5 / t.width, 0.5 / t.height)
      if (!small || still) u.trust.value = 2
      s.light = light
      s.stale = false
      s.eye.copy(eye.matrixWorld)
      s.lens = eye.projectionMatrix.elements[5] * height
      s.shows = new Set(panes)
    }
    if (due.length) {
      renderer.setRenderTarget(null)
      forget()
    }
    if (half !== undefined) {
      paneMasks.delete(mirror)
      softer.delete(mirror)
      street.aim(half, mirror)
      plant(mirror.position, seenBy(mirror), { of: street, coarser: 1 })
      street.draw(renderer, scene, mirror, half, light)
    }
    street.takeIn(renderer, mirror)
    half = undefined
    due = []
    return left
  }
  // Something new stands in the fair. Look again in every window, even from the same spot.
  const renew = () => {
    for (const s of sheets) s.stale = true
    street.renew()
  }
  /** The street of one half as its file has it, for tools/makeMirrors.mjs. */
  const take = (renderer: T.WebGLRenderer, plant: WindowUpdate['plant'], id: number) => {
    street.aim(id, mirror)
    plant(mirror.position, seenBy(mirror), { of: street, coarser: 1 })
    paneMasks.delete(mirror)
    street.draw(renderer, scene, mirror, id, 'walk')
    return street.place(id)
  }
  return Object.assign(reflect, { plan, renew, take, spots: street.spots })
}
// How far past the screen a mirror is drawn, in halves of the screen.
const ahead = new T.Vector2(0.3, 0.12),
  edge = new T.Vector2(),
  image = new T.Vector3(),
  middle = new T.Vector3()
const corner3 = new T.Vector3(),
  place = new T.Vector3(),
  low = new T.Vector2(),
  high = new T.Vector2(),
  reach = new T.Vector2(),
  screen = new T.Vector2()

const copy = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { picture: { value: null } },
    vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:
      'uniform sampler2D picture;varying vec2 st;void main(){vec4 c=texture2D(picture,st);gl_FragColor=vec4(c.r>=0.?c.r:0.,c.g>=0.?c.g:0.,c.b>=0.?c.b:0.,1.);}',
  }),
)
copy.frustumCulled = false

// Bent glass looks in every direction at once, so it cannot share a flat mirror.
// It looks things up in a sharp picture of its surroundings, taken once from the
// middle of the window, at the place where the ray meets the street or the shop
// across the passage. `opposite` is the z of that shop.
export function bentGlass(
  { x, z, ground, opposite }: { x: number; z: number; ground: number; opposite: number },
  surface: T.Texture,
  daylight: T.Color,
  size = 1536,
) {
  // three cannot smooth edges on the side of a cube. Draw each side on a flat
  // target like any other view, then copy it across.
  const target = new T.WebGLCubeRenderTarget(size, {
    format: viewTarget.format,
    type: viewTarget.type,
    depthBuffer: false,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const camera = new T.CubeCamera(0.1, 2500, target)
  camera.position.set(x, ground + 1.62, z)
  for (const layer of seenInGlass()) camera.layers.enable(layer)
  const material = new T.ShaderMaterial({
    name: 'bent shop window',
    transparent: true,
    depthWrite: false,
    vertexShader,
    fragmentShader: `${varyings}uniform samplerCube around;uniform vec3 centre;uniform vec2 meets;
void main(){${bend}
  float across=(meets.x-at.z)/(abs(ray.z)<1e-3?1e-3:ray.z);
  float below=(at.y-meets.y)/max(1e-3,-ray.y);
  float d=min(across>0.?across:40.,min(below,40.));
  vec3 mirrored=mix(daylight*${dim.toFixed(3)},textureCube(around,at+ray*d-centre).rgb,shown);${pane}
}`,
    uniforms: {
      around: { value: target.texture },
      surface: { value: surface },
      daylight: { value: daylight },
      centre: { value: camera.position },
      meets: { value: new T.Vector2(opposite, ground) },
      shown: { value: 0 },
    },
  })
  const bounds = new T.Sphere(camera.position, 3),
    extent = bounds.getBoundingBox(new T.Box3())
  let light = '',
    face = 6,
    frame = 0,
    near = false,
    stale = false,
    whole = false
  function prepare({ renderer, scene, eye, frustum, light: now, still, hidden, plant }: WindowUpdate) {
    near = eye.position.distanceTo(camera.position) < 40
    const seen = (material.visible = frustum.intersectsSphere(bounds) && !hidden?.(extent))
    // Each side is a drawing of the whole fair. A still view, or the first one,
    // needs all six at once, but only if this window is in it.
    still &&= seen
    if (light !== now) {
      if (!near && !still) return
      light = now
      face = 0
      whole = stale = false
    }
    // The old picture stays while the sides are drawn over, one after the other.
    if (stale && (near || still)) {
      stale = false
      face = 0
    }
    if (camera.coordinateSystem !== renderer.coordinateSystem) {
      camera.coordinateSystem = renderer.coordinateSystem
      camera.updateCoordinateSystem()
    }
    if (!camera.parent) camera.updateMatrixWorld()
    // A side every few frames on the way there, so that nobody waits for it. The
    // first picture of all is drawn while the page loads, so take all six.
    const first = !frame++ && seen
    if (face < 6 && (still || first || (near && frame % 3 === 0))) {
      const flat = new T.WebGLRenderTarget(size, size, samples)
      for (const last = still || first ? 6 : face + 1; face < last; face++) {
        renderer.setRenderTarget(flat)
        const side = camera.children[face] as T.PerspectiveCamera
        plant(camera.position, seenBy(side), { of: camera, coarser: 1 })
        renderStatic(renderer, scene, side)
        target.texture.generateMipmaps = face === 5
        copy.material.uniforms.picture.value = flat.texture
        renderer.setRenderTarget(target, face)
        renderer.render(copy, camera.children[face] as T.PerspectiveCamera)
        renderer.setRenderTarget(null)
      }
      flat.dispose()
    }
    whole ||= face === 6
    material.uniforms.shown.value = whole ? 1 : 0
  }
  // Something new stands in the fair.
  const renew = () => void (stale = true)
  return { material, prepare, renew, unfinished: () => near && (stale || face < 6) }
}
