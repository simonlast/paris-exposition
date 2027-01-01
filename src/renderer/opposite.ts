import * as T from 'three'
import { calm } from './calm.ts'
import { fetchPictures, filesOf } from './mirrorFiles.ts'
import { renderStatic } from './staticBatches.ts'
import { viewTarget } from './viewTarget.ts'

// What stands opposite the shop windows, for all those that are not large enough in the picture
// to be worth a mirror of their own. From every bay the street is
// taken once, half to the left and half to the right, into two pictures that also hold how far
// away each thing is. Any window there follows its mirrored ray through them, from wherever it
// is seen. The pictures are taken when the site is built (tools/makeMirrors.mjs). Only a front
// without them has the street drawn once somebody comes by.

// How many metres from the seat a window may be that looks into its picture. What the seat can't see
// but the window mirrors is missing, so a seat stands in every bay. With one for twelve metres a post
// or a neighbour across the way broke into stripes, and stood in the wrong place for whoever walked by.
const apart = 2
// Dots of one half, and how many halves there is room for: up to 256 are in view at once on a
// walk through the whole fair. The longest unseen gives way.
export const wide = 384,
  high = 240
const across = 16,
  down = 16
// Half the width of the picture at a distance of one. A little more than an eighth of a turn
// to each side, so that the two halves overlap.
const open = 1.07,
  rise = (open * high) / wide
const near = 0.1,
  far = 3000
// Metres from the glass to where it is drawn from.
const out = 0.4
// How much of its light a new one gains with each frame.
const fade = 0.08
// Metres from which the pictures that were taken ahead are fetched, before a window is in view.
const call = 20
// Files under way at once.
const together = 6

/** A spot whose two halves were taken ahead: x, y, z and angle of its seat, and their files. */
export type TakenStreet = { seat: number[]; light: string; sides: string[] }
type Half = {
  tile: number
  light: string
  shown: number
  stale: boolean
  wanted: number
  /** Where its picture lies, if it was taken ahead, and in which daylight. */
  file?: { url: string; light: string }
  under?: boolean
}
type Spot = { at: T.Vector3; normal: T.Vector3; halves: [Half, Half] }
type Place = { middle: T.Vector3; normal: T.Vector3 }

// Light from 0 to 400 in 256 steps, about 2 % apart where most of it lies, and distances in 254
// steps of 3 %, with 0 for the sky.
const least = 0.3,
  octaves = 11
const f = (x: number) => x.toFixed(4)
export const streetCode = `
  vec4 streetDot(vec3 light,float away){
    vec3 l=max(light,vec3(0.));
    float n=away>${f(least * 2 ** octaves)}?0.:1.+floor(clamp(log2(max(away,${f(least)})/${f(least)})/${f(octaves)},0.,1.)*254.+.5);
    return vec4(pow(l/(l+2.),vec3(${f(1 / 2.2)})),n/255.);
  }`

/** To the very thing that a ray meets in the picture, by how far away each dot of it is. */
const fullWay = `    // The first steps from the glass, where only its own frame stands, would take most of them.
    vec3 from=at-seat.xyz+.6*ray;
    float off=max(.02,length(from)),b=dot(from,ray); bool inside;
    // Even steps as seen from the seat, a few dots each, until the ray is behind something.
    float sweep=acos(clamp(b/off,-1.,1.)),steps=clamp(ceil(sweep*${f(wide / 1.64 / 2.5)}),4.,40.);
    float before=0.,met=-1.,beside=0.; bool hidden=false;
    for(int i=1;i<40;i++){
      if(float(i)>=steps) break;
      float turned=sweep*float(i)/steps,t=off*sin(turned)/max(1e-4,sin(sweep-turned));
      vec3 q=from+ray*t;
      p=oppositePlace(q,aside,inside);
      // What the picture doesn't reach is taken as empty.
      if(!inside||length(q)<oppositeAway(p,corner)){ hidden=false; before=t; continue; }
      if(!hidden){
        for(int j=0;j<5;j++){
          float m=.5*(before+t); q=from+ray*m;
          if(length(q)<oppositeAway(oppositePlace(q,aside,inside),corner)) before=m; else t=m;
        }
        q=from+ray*t; float l=length(q);
        if(l-oppositeAway(oppositePlace(q,aside,inside),corner)<.05+.06*l){ met=t; break; }
        // It passes behind something that stands in front.
        beside=before;
      }
      hidden=true; before=t;
    }
    // Farther off than the last step it turns so little that it closes in by itself.
    vec3 way=ray;
    if(met>=0.) way=from+ray*met;
    else if(hidden) way=from+ray*beside;
    else for(int k=0;k<3;k++){
      float s=max(oppositeAway(oppositePlace(way,aside,inside),corner),off+.01);
      way=from+ray*(sqrt(max(0.,b*b-off*off+s*s))-b);
    }`
/**
 * The calm fair takes all that stands opposite as if it were equally far away: as the mean of 24 places all over the
 * picture. What is close then lies a little beside its true place, but nothing ever tears.
 */
const plainWay = `    vec3 from=at-seat.xyz+.6*ray;
    float off=length(from),b=dot(from,ray),close=0.; bool inside;
    // Both halves count for either, or a seam would show where they meet.
    vec2 other=right?halves.xy:halves.zw,beside=other.y>0.?oppositeCorner(other.x):corner;
    for(int i=0;i<12;i++){
      vec2 at=(vec2(i%4,i/4)+.5)/vec2(4.,3.)*vec2(${wide}.,${high}.);
      close+=1./oppositeAway(at,corner)+1./oppositeAway(at,beside);
    }
    float s=max(24./close,1.5*off+.01);
    vec3 way=from+ray*(sqrt(max(0.,b*b-off*off+s*s))-b);
    // What lies above and below the picture isn't known. Its last row would be drawn out into upright bars.
    float along=dot(way.xz,vec2(aside.y,-aside.x));
    known*=1.-smoothstep(.8,1.,abs(way.y)/(max(1e-4,along)*${f(rise)}));`

export const oppositeGLSL = `uniform sampler2D opposite;uniform highp sampler2D oppositeSpots;
  // Where a point seen from the seat lies in the picture, in dots, and whether it does.
  vec2 oppositePlace(vec3 q,vec2 right,out bool inside){
    float along=dot(q.xz,vec2(right.y,-right.x));
    vec2 p=vec2(dot(q.xz,right),q.y)/(max(1e-4,along)*vec2(${f(open)},${f(rise)}));
    inside=along>0.&&max(abs(p.x),abs(p.y))<1.;
    return clamp((p*.5+.5)*vec2(${wide}.,${high}.),vec2(.5),vec2(${wide - 0.5},${high - 0.5}));
  }
  vec2 oppositeCorner(float tile){ return vec2(mod(tile,${across}.),floor(tile/${across}.))*vec2(${wide}.,${high}.); }
  // How far away the thing is that stands there.
  float oppositeAway(vec2 p,vec2 corner){
    float n=floor(texelFetch(opposite,ivec2(corner+p),0).a*255.+.5);
    return n<.5?1e5:${f(least)}*exp2((n-1.)*${f(octaves / 254)});
  }
  vec3 oppositeSight(vec2 p,vec2 corner){
    vec3 v=pow(textureLod(opposite,(corner+p)/vec2(${wide * across}.,${high * down}.),0.).rgb,vec3(2.2));
    return 2.*v/(1.005-min(v,vec3(1.)));
  }
  // The light that comes back along a ray from a window, and in \`known\` how far its picture
  // has faded in.
  vec3 oppositeLight(vec3 at,vec3 ray,int spot,out float known){
    vec4 seat=texelFetch(oppositeSpots,ivec2(spot,0),0),halves=texelFetch(oppositeSpots,ivec2(spot,1),0);
    vec2 normal=vec2(cos(seat.w),sin(seat.w)),side=vec2(-normal.y,normal.x);
    bool right=dot(ray.xz,side)>0.;
    vec2 tile=right?halves.zw:halves.xy;
    known=tile.y;
    if(known<=0.) return vec3(0.);
    // The way that half looks lies between the two, and this is what is to its right.
    vec2 aside=(right?side-normal:side+normal)*.70711,corner=oppositeCorner(tile.x),p;
${calm ? plainWay : fullWay}
    return oppositeSight(oppositePlace(way,aside,inside),corner);
  }`

const copy = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    name: 'street opposite the windows',
    depthTest: false,
    depthWrite: false,
    uniforms: { picture: { value: null }, depth: { value: null }, corner: { value: new T.Vector2() } },
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D picture;uniform highp sampler2D depth;uniform vec2 corner;${streetCode}
    void main(){
      vec2 p=gl_FragCoord.xy-corner,d=(p/vec2(${wide}.,${high}.)*2.-1.)*vec2(${f(open)},${f(rise)});
      float z=texelFetch(depth,ivec2(p),0).r;
      float close=(${far}.-z*${(far - near).toFixed(2)})/${(near * far).toFixed(2)};
      gl_FragColor=streetDot(texelFetch(picture,ivec2(p),0).rgb,z>.999999?1e5:length(vec3(d,1.))/max(close,1e-6));
    }`,
    blending: T.NoBlending,
  }),
)
// Copies a picture that came from its file.
const kept = new T.ShaderMaterial({
  name: 'street opposite the windows from a file',
  depthTest: false,
  depthWrite: false,
  blending: T.NoBlending,
  uniforms: { picture: { value: null }, corner: { value: new T.Vector2() } },
  vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `uniform sampler2D picture;uniform vec2 corner;
    void main(){ gl_FragColor=texelFetch(picture,ivec2(gl_FragCoord.xy-corner),0); }`,
})
const drawn = copy.material
copy.frustumCulled = false

const flatAngle = (n: T.Vector3) => Math.atan2(n.z, n.x)

export function oppositePictures(taken: TakenStreet[] = []) {
  const spots: Spot[] = []
  const uniforms = {
    opposite: { value: null as T.Texture | null },
    oppositeSpots: { value: null as T.DataTexture | null },
  }
  let atlas: T.WebGLRenderTarget | undefined,
    sheet: T.WebGLRenderTarget | undefined,
    flat: T.WebGLRenderTarget | undefined
  const fetched: { half: Half; picture: ImageBitmap }[] = []
  let under = 0,
    now = 0
  const owners: (Half | undefined)[] = Array(across * down).fill(undefined)
  let numbers = new Float32Array(0)
  const offset = new T.Vector3()

  /** The spot whose picture serves a window, which may be a new one. */
  function spotFor({ middle, normal }: Place) {
    const found = spots.findIndex((s) => {
      if (s.normal.dot(normal) < 0.97) return false
      offset.subVectors(middle, s.at)
      return offset.length() < apart
    })
    if (found >= 0) return found
    const half = (): Half => ({ tile: -1, light: '', shown: 0, stale: false, wanted: -1 })
    const at = middle.clone().addScaledVector(normal, out)
    return spots.push({ at, normal: normal.clone(), halves: [half(), half()] }) - 1
  }
  /** Call once every window has its spot. */
  function ready() {
    if (!spots.length) return
    // Fronts that have moved since their pictures were taken go without.
    for (const { at, normal, halves } of spots) {
      const one = taken.find(
        ({ seat: [x, y, z, angle] }) =>
          Math.hypot(at.x - x, at.y - y, at.z - z) < 0.05 &&
          Math.cos(angle - flatAngle(normal)) > 0.9999,
      )
      one?.sides.forEach((name, k) => (halves[k].file = { url: filesOf(name), light: one.light }))
    }
    numbers = new Float32Array(spots.length * 8)
    spots.forEach(({ at, normal }, i) => numbers.set([...at.toArray(), flatAngle(normal)], i * 4))
    const map = new T.DataTexture(numbers, spots.length, 2, T.RGBAFormat, T.FloatType)
    map.needsUpdate = true
    uniforms.oppositeSpots.value = map
  }

  const wanted = new Set<number>()
  const sight = new T.Vector3()
  /** A window by this spot is in view and asks for its half of the street. */
  function want(spot: number, middle: T.Vector3, eye: T.Vector3, frame: number) {
    const { normal, halves } = spots[spot]
    sight.subVectors(middle, eye).normalize()
    // To the right of someone who looks out of the window, or to the left. Straight ahead, both.
    const side = sight.z * normal.x - sight.x * normal.z
    for (const k of [0, 1]) {
      if (k ? side < -0.06 : side > 0.06) continue
      halves[k].wanted = frame
      wanted.add(spot * 2 + k)
    }
  }
  /** The most wanted half that has no picture, or none in this light. */
  function due(light: string, eye: T.Vector3) {
    let best: number | undefined,
      least = Infinity
    for (const id of wanted) {
      const half = spots[id >> 1].halves[id & 1]
      const missing = half.light !== light
      if (!missing && !half.stale) continue
      if (half.file?.light === light) continue
      const away = spots[id >> 1].at.distanceTo(eye) + (missing ? 0 : 1e4)
      if (away < least) [best, least] = [id, away]
    }
    return best
  }
  /** Fetches the pictures taken ahead: those of windows in view first, then those close by. */
  function ask(light: string, eye: T.Vector3, frame: number) {
    if (!taken.length) return
    now = frame
    const next: { half: Half; away: number }[] = []
    for (const { at, halves } of spots) {
      const away = at.distanceTo(eye)
      for (const half of halves) {
        const seen = half.wanted === frame
        if (!seen && away > call) continue
        // Those close by keep their place, but never at the cost of one in view.
        half.wanted = Math.max(half.wanted, frame - 1)
        if (half.file?.light === light && half.light !== light && !half.under)
          next.push({ half, away: away + (seen ? 0 : 1e4) })
      }
    }
    next.sort((a, b) => a.away - b.away)
    for (const { half } of next) {
      if (under >= together || !roomFor(half)) return
      half.under = true
      under++
      fetchPictures([half.file!.url], high)
        .then(([[picture]]) => void fetched.push({ half, picture }))
        .catch(() => {
          // The street is drawn instead.
          half.file = undefined
          half.under = false
        })
        .finally(() => under--)
    }
  }
  /** Lets go of what was asked for, and fades in what is new. Returns whether that goes on. */
  function settle(light: string) {
    let changed = false
    for (const id of wanted) {
      const half = spots[id >> 1].halves[id & 1]
      const { shown } = half
      half.shown = half.light === light && half.tile >= 0 ? Math.min(1, shown + fade) : 0
      if (shown === half.shown) continue
      write(id)
      changed = true
    }
    wanted.clear()
    return changed
  }
  function write(id: number) {
    const { tile, shown } = spots[id >> 1].halves[id & 1]
    numbers.set([tile, shown], (spots.length + (id >> 1)) * 4 + (id & 1) * 2)
    uniforms.oppositeSpots.value!.needsUpdate = true
  }
  const right = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    back = new T.Vector3()
  /** Turns a camera to where a half is drawn from. */
  function aim(id: number, lens: T.PerspectiveCamera) {
    const { at, normal } = spots[id >> 1]
    const angle = flatAngle(normal) + (id & 1 ? Math.PI / 4 : -Math.PI / 4)
    back.set(-Math.cos(angle), 0, -Math.sin(angle))
    right.crossVectors(up, back)
    lens.near = near
    lens.far = far
    lens.matrixWorld.makeBasis(right, up, back).setPosition(at)
    lens.matrixWorld.decompose(lens.position, lens.quaternion, lens.scale)
    lens.matrixWorldInverse.copy(lens.matrixWorld).invert()
    lens.projectionMatrix.makePerspective(
      -open * near,
      open * near,
      rise * near,
      -rise * near,
      near,
      far,
      lens.coordinateSystem,
    )
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert()
  }
  /** Room that is free, or that of the half longest unseen. */
  function oldest() {
    const free = owners.indexOf(undefined)
    if (free >= 0) return free
    return owners.reduce((best, o, i) => (o!.wanted < owners[best]!.wanted ? i : best), 0)
  }
  // Nothing gives way to what is no more in view than itself, or two would take turns.
  const roomFor = (half: Half) => {
    const owner = half.tile < 0 && owners[oldest()]
    return !owner || owner.wanted < half.wanted
  }
  /** Finds room for a picture. */
  function seatOf(half: Half) {
    if (half.tile >= 0) return
    const tile = oldest()
    const old = owners[tile]
    if (old) {
      Object.assign(old, { tile: -1, light: '', shown: 0 })
      write(idOf(old))
    }
    owners[tile] = half
    half.tile = tile
  }
  const idOf = (half: Half) => {
    const spot = spots.findIndex((s) => s.halves.includes(half))
    return spot * 2 + spots[spot].halves.indexOf(half)
  }
  function put(renderer: T.WebGLRenderer, half: Half, lens: T.Camera, light: string) {
    seatOf(half)
    atlas ??= new T.WebGLRenderTarget(wide * across, high * down, {
      depthBuffer: false,
      generateMipmaps: false,
    })
    renderer.initRenderTarget(atlas)
    // Drawn on a sheet of its own and laid into the large one. Drawn right into that, the card fetched
    // and stored all 23 million dots of it for these 92,000, 3 to 6 ms for every picture that came.
    sheet ??= new T.WebGLRenderTarget(wide, high, { depthBuffer: false, generateMipmaps: false })
    renderer.setRenderTarget(sheet)
    renderer.render(copy, lens)
    const gl = renderer.getContext() as WebGL2RenderingContext,
      { state, properties } = renderer
    const { __webglTexture: into } = properties.get(atlas.texture) as { __webglTexture: WebGLTexture }
    state.bindTexture(gl.TEXTURE_2D, into)
    const x = (half.tile % across) * wide,
      y = Math.floor(half.tile / across) * high
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, x, y, 0, 0, wide, high)
    state.unbindTexture()
    renderer.setRenderTarget(null)
    uniforms.opposite.value = atlas.texture
    half.light = light
    half.stale = false
    write(idOf(half))
  }
  // Keeps its room on the card from one picture to the next.
  const sent = new T.Texture()
  sent.colorSpace = T.NoColorSpace
  sent.generateMipmaps = sent.flipY = false
  sent.minFilter = sent.magFilter = T.NearestFilter
  /** Puts one picture that has come on the card. */
  function takeIn(renderer: T.WebGLRenderer, lens: T.Camera) {
    const next = fetched.shift()
    if (!next) return
    const { half, picture } = next
    half.under = false
    if (!roomFor(half)) return picture.close()
    sent.image = picture
    sent.needsUpdate = true
    kept.uniforms.picture.value = sent
    copy.material = kept
    // It fades in, unless no window has shown it yet.
    half.shown = half.wanted === now ? 0 : 1
    put(renderer, half, lens, half.file!.light)
    picture.close()
  }
  function draw(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    lens: T.PerspectiveCamera,
    id: number,
    light: string,
  ) {
    const half = spots[id >> 1].halves[id & 1]
    flat ??= new T.WebGLRenderTarget(wide, high, {
      ...viewTarget,
      depthTexture: new T.DepthTexture(wide, high, T.FloatType),
      resolveDepthBuffer: true,
    })
    aim(id, lens)
    renderer.setRenderTarget(flat)
    renderStatic(renderer, scene, lens)
    drawn.uniforms.picture.value = flat.texture
    drawn.uniforms.depth.value = flat.depthTexture
    copy.material = drawn
    put(renderer, half, lens, light)
  }
  /** Something new stands in the fair. The old pictures stay until each is drawn again. */
  function renew() {
    for (const { halves } of spots)
      for (const half of halves) half.stale = half.tile >= 0 && half.light !== half.file?.light
  }
  /** The picture of a half, as a file has it, for tools/makeMirrors.mjs. */
  const place = (id: number) => {
    const { tile } = spots[id >> 1].halves[id & 1]
    return { atlas: atlas!, x: (tile % across) * wide, y: Math.floor(tile / across) * high }
  }
  /** Whether pictures are on their way. */
  const coming = () => under > 0 || fetched.length > 0
  return {
    uniforms,
    spots,
    spotFor,
    ready,
    want,
    ask,
    due,
    settle,
    aim,
    draw,
    takeIn,
    coming,
    place,
    renew,
  }
}
