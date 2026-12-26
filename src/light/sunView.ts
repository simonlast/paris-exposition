import * as T from 'three'
import { arrive } from '../loading/arrive.ts'
import { file } from '../loading/files.ts'
import { owned } from '../marquetry/handed.ts'
import { fineUniforms } from '../renderer/fine.ts'
import { along, side } from './sunPages.ts'
import type { Answer, Ask } from './sunView.worker.ts'

// The shade of the walk's sun, seen from the sun itself. That sun never moves, so whether a dot is lit
// follows from one number for each spot of a picture taken from the sun: how high the topmost thing stands
// there. One picture serves the ground, walls, fences and all that stands on them, with 1 cm spots around
// the visitor and twice as coarse with each level. How wide the edge of a shadow is follows from how high
// above the dot the thing stands that throws it. tools/light/sunview/pages.py makes the files, and
// docs/light.md, "The sun in a view of its own", says why it is done this way.

// ?sun=NAME takes the files in public/light/sun/NAME.
export const sunName =
  typeof location === 'undefined' ? '' : (new URLSearchParams(location.search).get('sun') ?? '')

type Plan = {
  /** Metres of the finest spot, and of one step of height in each level. */
  fine: number
  steps: number[]
  /** Across the sun's view, up in it, and towards the sun. */
  u: number[]
  v: number[]
  sun: number[]
  /** For each level: column, row and name of each file. */
  files: [column: number, row: number, name: string][][]
  /** Where the files are if not beside this list. */
  home?: string
}
let plan: Plan | undefined
export const sunPlan = () => plan
let base: URL

// How far off a dot may be that the finest level serves. Each further level serves twice that.
export const reach = 10
// A page comes some way ahead of that, and goes once it is well behind.
const ahead = 1.25,
  behind = 1.6
// The card holds this many pages, 32 KB each, and an index of 64 x 64 pages for each level. Those
// repeat: what a level serves is never as wide as that.
const across = 64,
  down = 40,
  wide = 64
export { across as pagesAcross, wide as pagesWide }
const filesAtOnce = 6,
  pagesInFrame = 24

const picture = (
  w: number,
  h: number,
  format: T.PixelFormat,
  type: T.TextureDataType,
  inside: string,
) => {
  const map = new T.DataTexture(null, w, h, format, type)
  map.internalFormat = inside as T.PixelFormatGPU
  map.magFilter = map.minFilter = T.NearestFilter
  map.unpackAlignment = 1
  // Only its room is wanted. Pages fill it.
  map.source.dataReady = false
  map.needsUpdate = true
  return map
}
export const sunUniforms = {
  sunHeights: { value: null as T.Texture | null },
  sunIndex: { value: null as T.Texture | null },
  // Only the walk has this sun. A photograph has its own.
  sunViewOn: fineUniforms.fineOn,
}

export async function loadSunView() {
  if (!sunName) return
  const at = file(`./light/sun/${sunName}/sun.json`)
  const answer = await arrive(at)
  if (!answer.ok) throw Error('Cannot load the shade of the sun')
  plan = (await answer.json()) as Plan
  base = new URL(plan.home ?? '.', new URL(at, location.href))
  sunUniforms.sunHeights.value = picture(
    across * side,
    down * side,
    T.RedIntegerFormat,
    T.UnsignedShortType,
    'R16UI',
  )
  sunUniforms.sunIndex.value = picture(
    wide * plan.files.length,
    wide,
    T.RGIntegerFormat,
    T.IntType,
    'RG32I',
  )
}

type Held = { slot: number; level: number; x: number; y: number }

/** Brings the pages around the visitor to the card, some in each frame. */
export function sunWalk(renderer: T.WebGLRenderer) {
  if (!plan) return
  const { fine, files, u, v, sun } = plan
  const gl = renderer.getContext() as WebGL2RenderingContext
  const { state, properties } = renderer
  const { sunHeights, sunIndex } = sunUniforms
  for (const { value } of [sunHeights, sunIndex]) renderer.initTexture(value!)
  const send = (map: T.Texture, x: number, y: number, w: number, h: number, data: ArrayBufferView) => {
    state.bindTexture(
      gl.TEXTURE_2D,
      (properties.get(map) as { __webglTexture: WebGLTexture }).__webglTexture,
    )
    state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    state.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    const [format, type] =
      map === sunIndex.value ? [gl.RG_INTEGER, gl.INT] : [gl.RED_INTEGER, gl.UNSIGNED_SHORT]
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, format, type, data)
  }
  send(sunIndex.value!, 0, 0, wide * files.length, wide, new Int32Array(2 * wide * wide * files.length))
  const worker = new Worker(new URL('./sunView.worker.ts', import.meta.url), { type: 'module' })
  const all = files.flatMap((those, level) => those.map(([x, y, name]) => ({ level, x, y, name })))
  const free = Array.from({ length: across * down }, (_, i) => across * down - 1 - i)
  const held = new Map<string, Held>()
  // Pages that a file doesn't have, as nobody comes near them.
  const lacking = new Set<string>()
  const asked = new Set<number>()
  const ordered = new Map<number, number[]>()
  let jobs: (() => void)[] = []
  let eye = [0, 0, 0],
    wanted = 0
  const nameOf = (level: number, x: number, y: number) => `${level},${x},${y}`
  const inView = (a: number[], x: number, y: number, z: number) => a[0] * x + a[1] * y + a[2] * z
  // How far a square of the sun's view lies from the visitor's way of the light, in reaches of its level.
  const far = (level: number, x: number, y: number, size: number) => {
    const dx = Math.max(x * size - eye[0], eye[0] - (x + 1) * size, 0)
    const dy = Math.max(y * size - eye[1], eye[1] - (y + 1) * size, 0)
    return Math.hypot(dx, dy) / (reach * 2 ** level)
  }
  const pageSide = (level: number) => side * fine * 2 ** level
  const mark = ({ level, x, y }: Held, told: number[]) =>
    send(sunIndex.value!, wide * level + (x & (wide - 1)), y & (wide - 1), 1, 1, new Int32Array(told))
  const leave = (name: string, one: Held) => {
    held.delete(name)
    mark(one, [0, 0])
    free.push(one.slot)
  }
  const farthest = () => {
    let last = '',
      most = 0
    for (const [name, one] of held) {
      const off = far(one.level, one.x, one.y, pageSide(one.level))
      if (off > most) [last, most] = [name, off]
    }
    return [last, most] as const
  }
  worker.onmessage = ({ data }: MessageEvent<Answer>) => {
    const { file, pages, low, heights } = owned(data)
    asked.delete(file)
    window.dispatchEvent(new Event('picture'))
    if (!pages || !low || !heights) return
    const { level, x, y } = all[file]
    const there = new Set(pages)
    for (let i = 0; i < along * along; i++)
      if (!there.has(i) && ordered.get(file)?.includes(i))
        lacking.add(nameOf(level, x * along + (i % along), y * along + Math.floor(i / along)))
    ordered.delete(file)
    pages.forEach((page, k) =>
      jobs.push(() => {
        const one = {
          level,
          x: x * along + (page % along),
          y: y * along + Math.floor(page / along),
          slot: 0,
        }
        const name = nameOf(one.level, one.x, one.y)
        const off = far(level, one.x, one.y, pageSide(level))
        if (held.has(name) || off > behind) return
        if (!free.length) {
          // Whatever lies farther off than this makes room for it.
          const [last, most] = farthest()
          if (!last || most <= off) return
          leave(last, held.get(last)!)
        }
        one.slot = free.pop()!
        const spots = heights.subarray(side * side * k, side * side * (k + 1))
        send(
          sunHeights.value!,
          (one.slot % across) * side,
          Math.floor(one.slot / across) * side,
          side,
          side,
          spots,
        )
        mark(one, [one.slot + 1, low[k]])
        held.set(name, one)
      }),
    )
  }
  let looked = [1e9, 1e9, 1e9]
  return {
    /** Before each frame, or behind the poster all there is at once. */
    follow(x: number, y: number, z: number, now = false) {
      eye = [inView(u, x, y, z), inView(v, x, y, z), inView(sun, x, y, z)]
      const some = now ? jobs : jobs.slice(0, pagesInFrame)
      for (const job of some) job()
      jobs = jobs.slice(some.length)
      if (jobs.length) window.dispatchEvent(new Event('picture'))
      const still = Math.hypot(...eye.map((e, i) => e - looked[i])) < 0.5
      if (still && !wanted) return
      const most = now ? all.length : filesAtOnce
      if (asked.size >= most) return
      looked = eye
      for (const [name, one] of held)
        if (far(one.level, one.x, one.y, pageSide(one.level)) > behind) leave(name, one)
      const next: { file: number; pages: number[]; by: number }[] = []
      all.forEach(({ level, x, y }, file) => {
        if (asked.has(file) || far(level, x, y, pageSide(level) * along) > ahead) return
        const pages: number[] = []
        let by = 1e9
        for (let i = 0; i < along * along; i++) {
          const [px, py] = [x * along + (i % along), y * along + Math.floor(i / along)]
          const off = far(level, px, py, pageSide(level)),
            name = nameOf(level, px, py)
          if (off > ahead || held.has(name) || lacking.has(name)) continue
          pages.push(i)
          by = Math.min(by, off)
        }
        // The coarse ones first: they answer for everything while the finer ones come.
        if (pages.length) next.push({ file, pages, by: by - level / 4 })
      })
      next.sort((a, b) => a.by - b.by)
      const go = next.slice(0, most - asked.size)
      wanted = next.length - go.length
      for (const { file, pages } of go) {
        asked.add(file)
        ordered.set(file, pages)
        worker.postMessage({
          file,
          url: new URL(all[file].name + '.bin', base).href,
          pages,
        } satisfies Ask)
      }
    },
    /** Whether something is still on its way. */
    waits: () => wanted + asked.size + jobs.length,
    /** How many files the worker is at. */
    asked: () => asked.size,
    held: () => held.size,
    end: () => worker.terminate(),
  }
}

const f = (n: number) => n.toFixed(7)
const vec = (a: number[]) => `vec3(${a.map(f).join()})`
/** `sunSeen` gives the share of the sun that a dot sees, or less than nought where that is not known yet. */
export function sunGLSL() {
  if (!plan) return ''
  const { fine, steps, u, v, sun, files } = plan
  return `
  #define SUN_VIEW
  uniform highp usampler2D sunHeights;
  uniform highp isampler2D sunIndex;
  uniform float sunViewOn;
  const float sunSteps[${steps.length}]=float[](${steps.map(f).join()});
  // How far what the sun sees there stands above the plane of the face, along the light. x and y are the
  // spot in the sun's view.
  float sunAbove(int level,float spot,vec3 at,vec2 slope,vec2 off){
    ivec2 cell=ivec2(floor((at.xy+off)/spot)),page=(cell>>${Math.log2(side)})&${wide - 1};
    ivec2 told=texelFetch(sunIndex,ivec2(level*${wide}+page.x,page.y),0).rg;
    if(told.x==0) return -1e3;
    ivec2 slot=ivec2((told.x-1)%${across},(told.x-1)/${across})*${side}+(cell&${side - 1});
    float height=float(told.y+int(texelFetch(sunHeights,slot,0).r))*sunSteps[level];
    return height-at.z-dot(slope,(vec2(cell)+.5)*spot-at.xy);
  }
  // \`n\` is the face itself, without the grain of its finish, and \`far\` how far off the dot is.
  float sunSeen(vec3 p,vec3 n,float far){
    if(sunViewOn<.5) return -1.;
    const vec3 across_=${vec(u)},up_=${vec(v)},sun_=${vec(sun)};
    float ahead=max(dot(n,sun_),.05);
    vec3 at=vec3(dot(p,across_),dot(p,up_),dot(p,sun_));
    // The finest level that is there.
    int level=clamp(int(ceil(log2(max(far,.1)*${f(1 / reach)}))),0,${files.length - 1});
    float spot=0.;
    for(;level<${files.length};level++){
      spot=${f(fine)}*exp2(float(level));
      ivec2 page=(ivec2(floor(at.xy/spot))>>${Math.log2(side)})&${wide - 1};
      if(texelFetch(sunIndex,ivec2(level*${wide}+page.x,page.y),0).r!=0) break;
    }
    if(level>=${files.length}) return -1.;
    vec2 slope=clamp(-vec2(dot(n,across_),dot(n,up_))/ahead,-8.,8.);
    // Pavements lie in two skins, up to 7 mm apart.
    float bias=.009+.12*spot*(1.+min(sqrt(max(0.,1.-ahead*ahead))/ahead,8.));
    const float disc=.0046531;
    // All dots ask at the same places, or an edge would be a line of grains. A little chance, a
    // thirtieth of the soft edge, hides that 32 rays give only 33 greys.
    float chance=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
    // What may throw the shade: all that stands above within this spot and out to where the disc of the
    // sun widens over 25 m. What the sun's disc can hide behind counts most.
    float sum=0.,hits=0.,above=0.;
    for(int k=0;k<16;k++){
      float r=k<4 ? spot*sqrt((float(k)+.5)/4.) : .12*sqrt((float(k)-3.5)/12.),a=float(k)*2.39996;
      float h=sunAbove(level,spot,at,slope,r*vec2(cos(a),sin(a)));
      if(h>bias){ float share=r<=1.2*max(h*disc,spot) ? 1. : .05;sum+=share*h;hits+=share;above+=1.; }
    }
    if(hits==0.) return 1.;
    // Rays over the disc, each through another part of the spot, so that spots have no corners. Six at
    // the rim and two in the middle go first: where they agree the others would say the same. But leaves
    // are full of holes, so it only counts as shade if nothing around lets the sun through either.
    float mean=sum/hits,lit=0.;
    for(int k=0;k<32;k++){
      if(k==8&&(lit==0.&&above==16.||lit==8.&&hits<1.)) return lit*.125;
      vec2 shift=(fract(.5+float(k)*vec2(.7548777,.5698403))-.5)*spot*1.5;
      int place=(k&3)==3 ? 31-(k>>2) : k-(k>>2);
      float a=float(place)*2.39996;
      vec2 ray=(sqrt(1.-(float(place)+.5)/32.)*vec2(cos(a),sin(a))+.06*chance)*disc;
      float h=sunAbove(level,spot,at,slope,mean*ray+shift);
      if(h<=bias){ lit+=1.;continue; }
      float g=sunAbove(level,spot,at,slope,h*ray+shift);
      if(g<=.5*h||g<=bias) lit+=1.;
    }
    return lit/32.;
  }
`
}
