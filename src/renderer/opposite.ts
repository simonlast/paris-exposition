import * as T from 'three'
import { renderStatic } from './staticBatches.ts'
import { viewTarget } from './viewTarget.ts'

// What stands opposite the shop windows, for all those too small in the picture to be worth a
// mirror of their own. From the middle of every few metres of front the street is drawn once,
// half to the left and half to the right, into two small pictures that also hold how far away
// each thing is. Any window there follows its mirrored ray into them, from wherever it is seen.

// Metres of a front that share a picture, and how far apart in depth they may stand.
const apart = 12,
  deep = 4
// Dots of one half, and how many halves there is room for. The longest unseen gives way.
const wide = 128,
  high = 80,
  across = 16,
  down = 32
// Each is drawn at twice that size, then taken together.
const finer = 2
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

type Half = { tile: number; light: string; shown: number; stale: boolean; wanted: number }
type Spot = { at: T.Vector3; normal: T.Vector3; halves: [Half, Half] }
type Place = { middle: T.Vector3; normal: T.Vector3 }

export const oppositeGLSL = `uniform sampler2D opposite;uniform highp sampler2D oppositeSpots;
  vec3 oppositeAt(vec3 from,vec3 way,vec2 right,float tile,out float away){
    vec2 ahead=vec2(right.y,-right.x);
    float along=max(1e-3,dot(way.xz,ahead));
    vec2 p=vec2(dot(way.xz,right),way.y)/(along*vec2(${open.toFixed(4)},${rise.toFixed(4)}))*.5+.5;
    p=clamp(p*vec2(${wide}.,${high}.),vec2(.5),vec2(${wide - 0.5},${high - 0.5}));
    vec2 corner=vec2(mod(tile,${across}.),floor(tile/${across}.))*vec2(${wide}.,${high}.);
    vec4 c=textureLod(opposite,(corner+p)/vec2(${wide * across}.,${high * down}.),0.);
    away=c.a; return c.rgb;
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
    vec2 beside=(right?side-normal:side+normal)*.70711;
    vec3 from=at-seat.xyz,way=ray,light=vec3(0.);
    float b=dot(from,ray),c=dot(from,from),away;
    for(int i=0;i<4;i++){
      light=oppositeAt(from,way,beside,tile.x,away);
      if(i<3) way=normalize(from+ray*max(.1,sqrt(max(0.,b*b-c+away*away))-b));
    }
    return light;
  }`

const copy = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    name: 'street opposite the windows',
    depthTest: false,
    depthWrite: false,
    uniforms: { picture: { value: null }, depth: { value: null }, corner: { value: new T.Vector2() } },
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D picture;uniform highp sampler2D depth;uniform vec2 corner;
    void main(){
      vec2 p=gl_FragCoord.xy-corner,d=(p/vec2(${wide}.,${high}.)*2.-1.)*vec2(${open.toFixed(4)},${rise.toFixed(4)});
      ivec2 first=ivec2(p)*${finer};
      vec3 sum=vec3(0.); float close=0.;
      for(int i=0;i<${finer * finer};i++){
        ivec2 k=first+ivec2(i%${finer},i/${finer});
        sum+=clamp(texelFetch(picture,k,0).rgb,0.,400.);
        float z=texelFetch(depth,k,0).r;
        close+=(${far}.-z*${(far - near).toFixed(2)})/${(near * far).toFixed(2)};
      }
      gl_FragColor=vec4(sum,min(60000.,${finer * finer}.*length(vec3(d,1.))/max(close,1e-6)));
      gl_FragColor.rgb/=${finer * finer}.;
    }`,
  }),
)
copy.frustumCulled = false

const flatAngle = (n: T.Vector3) => Math.atan2(n.z, n.x)

export function oppositePictures() {
  const spots: Spot[] = []
  const uniforms = {
    opposite: { value: null as T.Texture | null },
    oppositeSpots: { value: null as T.DataTexture | null },
  }
  let atlas: T.WebGLRenderTarget | undefined, flat: T.WebGLRenderTarget | undefined
  const owners: (Half | undefined)[] = Array(across * down).fill(undefined)
  let numbers = new Float32Array(0)
  const offset = new T.Vector3()

  /** The spot whose picture serves a window, which may be a new one. */
  function spotFor({ middle, normal }: Place) {
    const found = spots.findIndex((s) => {
      if (s.normal.dot(normal) < 0.97) return false
      offset.subVectors(middle, s.at)
      return (
        offset.length() < apart &&
        Math.abs(offset.y) < apart / 2 &&
        Math.abs(offset.dot(normal) + out) < deep
      )
    })
    if (found >= 0) return found
    const half = (): Half => ({ tile: -1, light: '', shown: 0, stale: false, wanted: -1 })
    const at = middle.clone().addScaledVector(normal, out)
    return spots.push({ at, normal: normal.clone(), halves: [half(), half()] }) - 1
  }
  /** Call once every window has its spot. */
  function ready() {
    if (!spots.length) return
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
      const away = spots[id >> 1].at.distanceTo(eye) + (missing ? 0 : 1e4)
      if (away < least) [best, least] = [id, away]
    }
    return best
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
  function draw(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    lens: T.PerspectiveCamera,
    id: number,
    light: string,
  ) {
    const half = spots[id >> 1].halves[id & 1]
    if (half.tile < 0) {
      let tile = owners.indexOf(undefined)
      if (tile < 0)
        tile = owners.reduce((best, o, i) => (o!.wanted < owners[best]!.wanted ? i : best), 0)
      const old = owners[tile]
      if (old) {
        Object.assign(old, { tile: -1, light: '', shown: 0 })
        write(spots.findIndex((s) => s.halves.includes(old)) * 2 + 0)
        write(spots.findIndex((s) => s.halves.includes(old)) * 2 + 1)
      }
      owners[tile] = half
      half.tile = tile
    }
    atlas ??= new T.WebGLRenderTarget(wide * across, high * down, {
      type: T.HalfFloatType,
      depthBuffer: false,
      generateMipmaps: false,
    })
    flat ??= new T.WebGLRenderTarget(wide * finer, high * finer, {
      ...viewTarget,
      depthTexture: new T.DepthTexture(wide * finer, high * finer, T.FloatType),
      resolveDepthBuffer: true,
    })
    aim(id, lens)
    renderer.setRenderTarget(flat)
    renderStatic(renderer, scene, lens)
    const { uniforms: u } = copy.material
    u.picture.value = flat.texture
    u.depth.value = flat.depthTexture
    u.corner.value.set((half.tile % across) * wide, Math.floor(half.tile / across) * high)
    atlas.viewport.set(u.corner.value.x, u.corner.value.y, wide, high)
    atlas.scissor.copy(atlas.viewport)
    atlas.scissorTest = true
    const clears = renderer.autoClear
    renderer.autoClear = false
    uniforms.opposite.value = null
    renderer.setRenderTarget(atlas)
    renderer.render(copy, lens)
    renderer.setRenderTarget(null)
    renderer.autoClear = clears
    uniforms.opposite.value = atlas.texture
    half.light = light
    half.stale = false
    write(id)
  }
  /** Something new stands in the fair. The old pictures stay until each is drawn again. */
  function renew() {
    for (const { halves } of spots) for (const half of halves) half.stale = half.tile >= 0
  }
  return { uniforms, spots, spotFor, ready, want, due, settle, aim, draw, renew }
}
