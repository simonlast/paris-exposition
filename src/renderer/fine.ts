import { owned } from '../marquetry/handed.ts'
import * as T from 'three'
import { arrive } from '../loading/arrive.ts'
import bounceGrid from '../baked/bounceGrid.json' with { type: 'json' }
import type { FineSquare } from './fine.worker.ts'
import { file } from '../loading/files.ts'
import { loadCrowns } from './crownSun.ts'
import { abreast, rows, tracedCorners } from './rows.ts'
import { airAcross, airUp } from './shafts.ts'

// The light of the walk, traced ahead on the surfaces themselves. The walking sun never
// moves, so all that follows from it can be known beforehand: its shadows with their true
// soft edges, the light of the sky, and what the sunlit things around send back.
//
// Space is cut in cubes. Each holds, for each of the six ways a face can look, at most one
// tile of 8 x 8 spots. The outermost row of a tile lies on the first of the next, so the
// card blends within one tile and no shape needs texture coordinates. Three layers lie over
// each other, with a spot each 5, 10 and 20 cm. A finer tile is there only where it says
// something that the coarser one does not, so a face asks the finest layer first and goes
// down until one answers. tools/light/fine/layers.py writes them, a file for each square,
// and squares come and go as one walks.

// The list of all squares lies in public/light/fine/NAME, and ?fine=NAME in the address takes it.
// Nobody gets it without asking until its sharp dark patches on trunks and walls are gone.
export const fineName =
  typeof location === 'undefined' ? '' : (new URLSearchParams(location.search).get('fine') ?? '')

type Plan = {
  origin: number[]
  side: number
  low: number
  stops: number
  /** The places of 67 m that were traced: across and along. */
  traced: number[][]
  /** Layer, place across and along, tiles, tiles with an edge of the sun, bytes. */
  squares: number[][]
  /** Where the files are if not beside this list. There each is named by what is in it. */
  home?: string
  names?: string[]
  /** The sun on the leaves of every tree (crownSun.ts). */
  crowns?: string
}
let plan: Plan | undefined

// Blocks of 8 cubes, 12 to a square.
const block = 8
const wide = 12
// How near the eye each layer is asked for. It is fetched some way ahead of that.
// All of that finds room at every place of the walk (tools/light/fine/room.py).
const reach = [30, 70, 160, 45]
const ahead = 10
// The pictures. Index: a texel for each square and for each
// place that was traced, then rows that squares take. Light: 1,024 tiles
// a row. More: colour and direction of the same tiles, and below them the edges of the sun.
const indexSize = [2048, 512]
const lightSize = [8 * abreast, 8192]
const moreSize = [8 * abreast, 5120]
const squareRows = 6
const tracedRow = 4
const hueRows = lightSize[1] / 8 / 2
const edgeStart = hueRows * 4

const picture = (
  size: number[],
  format: T.PixelFormat,
  inside: T.PixelFormatGPU | null,
  whole = false,
) => {
  const map = new T.DataTexture(null, size[0], size[1], format, whole ? T.UnsignedIntType : undefined)
  if (inside) map.internalFormat = inside
  map.magFilter = map.minFilter = whole ? T.NearestFilter : T.LinearFilter
  map.unpackAlignment = 1
  // Only its room is wanted. Squares fill it.
  map.source.dataReady = false
  map.needsUpdate = true
  return map
}
export const fineUniforms = {
  fineIndex: { value: null as T.Texture | null },
  fineTiles: { value: null as T.Texture | null },
  fineMore: { value: null as T.Texture | null },
  /** Only the walk has the sun that this was traced with. A photograph has its own. */
  fineOn: { value: 1 },
}

// The unit of the store is the open clear sky: ground of paint 1 under it alone has the
// brightness 1. This is what such ground gets from the sky in the walk's own numbers.
const luma = [0.2126, 0.7152, 0.0722]
const skyNow = bounceGrid.sky.reduce((sum, v, i) => sum + v * luma[i], 0)
export const fineUnit = 1.23 * skyNow

// The sun in the air, kept only where something close by cuts it off: under a roof's edge,
// between leaves, beside a wall. Open air holds nothing here, so no veil lies over the view.
// Four by four squares lie around the eye. They repeat, so that a new one takes the place of
// the one that is farthest off. tools/light/fine/air.py makes them.
const airCell = 0.28
export const airSpan = [4 * airAcross * airCell, airUp * airCell, 4 * airAcross * airCell]
export let sunlitAir: { lo: number[]; size: number[]; map: T.Data3DTexture } | undefined

const home = () => './light/fine/' + fineName
// The home answers only to the site's own address. Elsewhere tools/lightHome.mjs hands it on.
const base = () => {
  const away = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)
  const from = plan?.home ? (away ? './light/home/' : plan.home) : home() + '/'
  return new URL(from, location.href).href
}
export async function loadFine() {
  if (!fineName) return
  const list = await arrive(file(home() + '/fine.json'))
  if (!list.ok) throw Error('Cannot load the fine light')
  plan = (await list.json()) as Plan
  fineUniforms.fineIndex.value = picture(indexSize, T.RGBAIntegerFormat, 'RGBA32UI', true)
  fineUniforms.fineTiles.value = picture(lightSize, T.RGFormat, 'RG8')
  fineUniforms.fineMore.value = picture(moreSize, T.RGBAFormat, 'RGBA8')
  if (plan.crowns)
    void loadCrowns(base() + plan.crowns + '.fine').catch((error) =>
      console.warn('The light of the trees is missing', error),
    )
  if (!plan.squares.some(([layer]) => layer === 3)) return
  const size = 4 * airAcross
  const map = new T.Data3DTexture(new Uint8Array(size * airUp * size), size, airUp, size)
  map.format = T.RedFormat
  map.magFilter = map.minFilter = T.LinearFilter
  map.wrapS = map.wrapR = T.RepeatWrapping
  map.unpackAlignment = 1
  map.needsUpdate = true
  sunlitAir = { lo: [plan.origin[0], -5.5, plan.origin[2]], size: airSpan, map }
}

type Held = {
  at: number[]
  /** Rows of the three pictures: where, and how many. */
  index: number[]
  light: number[]
  edge: number[]
  jobs: (() => void)[]
  shown?: boolean
}
const key = (at: number[]) => at.join()

/** Brings the squares around the visitor to the card, a little in each frame. */
export function fineWalk(renderer: T.WebGLRenderer) {
  if (!plan) return
  const { origin, side, squares } = plan
  const gl = renderer.getContext() as WebGL2RenderingContext
  const { state, properties } = renderer
  const { fineIndex, fineTiles, fineMore } = fineUniforms
  for (const { value } of [fineIndex, fineTiles, fineMore]) renderer.initTexture(value!)
  const send = (map: T.Texture, x: number, y: number, w: number, h: number, data: ArrayBufferView) => {
    const whole = map === fineIndex.value
    const card = (properties.get(map) as { __webglTexture: WebGLTexture }).__webglTexture
    state.bindTexture(gl.TEXTURE_2D, card)
    state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    state.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    const format = whole ? gl.RGBA_INTEGER : map === fineTiles.value ? gl.RG : gl.RGBA
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      x,
      y,
      w,
      h,
      format,
      whole ? gl.UNSIGNED_INT : gl.UNSIGNED_BYTE,
      data,
    )
  }
  const first = new Uint32Array(indexSize[0] * squareRows * 4)
  first.set(tracedCorners(plan.traced, across), indexSize[0] * tracedRow * 4)
  send(fineIndex.value!, 0, 0, indexSize[0], squareRows, first)
  const room = {
    index: rows(squareRows, indexSize[1]),
    light: rows(0, lightSize[1] / 8),
    edge: rows(0, (moreSize[1] - edgeStart) / 32),
  }
  const worker = new Worker(new URL('./fine.worker.ts', import.meta.url), { type: 'module' })
  const held = new Map<string, Held>()
  const asked = new Set<string>()
  // Squares that found no room, until the visitor has gone some steps.
  const refused = new Set<string>()
  let when = [1e9, 1e9]
  const wide_ = (layer: number) => side * 2 ** (layer % 3) * block * wide
  const far = ([layer, x, z]: number[], ex: number, ez: number) => {
    const w = wide_(layer)
    const dx = Math.max(origin[0] + x * w - ex, ex - origin[0] - (x + 1) * w, 0)
    const dz = Math.max(origin[2] + z * w - ez, ez - origin[2] - (z + 1) * w, 0)
    return Math.hypot(dx, dz)
  }
  const mark = ({ at, index, light, edge }: Held, told?: FineSquare) => {
    const place = squareAt(at)
    send(
      fineIndex.value!,
      place % indexSize[0],
      Math.floor(place / indexSize[0]),
      1,
      1,
      told
        ? new Uint32Array([
            index[0] * indexSize[0] + 1,
            light[0] * abreast,
            Math.max(0, edge[0]) * abreast,
            told.ground | (told.high << 12) | (edge[0] < 0 ? 1 << 24 : 0),
          ])
        : new Uint32Array(4),
    )
  }
  const leave = (one: Held) => {
    if (one.shown) mark(one)
    room.index.give(one.index[0], one.index[1])
    room.light.give(one.light[0], one.light[1])
    if (one.edge[0] >= 0) room.edge.give(one.edge[0], one.edge[1])
    held.delete(key(one.at))
  }
  // The square of air that stands at each of the sixteen places.
  const airs = new Map<number, string>()
  const slotOf = ([, x, z]: number[]) => (x % 4) + (z % 4) * 4
  const blow = (at: number[], data: Uint8Array) => {
    if (!sunlitAir) return
    renderer.initTexture(sunlitAir.map)
    const card = (properties.get(sunlitAir.map) as { __webglTexture: WebGLTexture }).__webglTexture
    state.bindTexture(gl.TEXTURE_3D, card)
    state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    state.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    const [x, z] = [(at[1] % 4) * airAcross, (at[2] % 4) * airAcross]
    gl.texSubImage3D(
      gl.TEXTURE_3D,
      0,
      x,
      0,
      z,
      airAcross,
      airUp,
      airAcross,
      gl.RED,
      gl.UNSIGNED_BYTE,
      data,
    )
    airs.set(slotOf(at), key(at))
    window.dispatchEvent(new Event('picture'))
  }
  const still = new Uint8Array(airAcross * airUp * airAcross)
  let eye = [0, 0],
    wanted = 0
  type Told = FineSquare & { failed?: string; air?: Uint8Array }
  worker.onmessage = ({ data: answer }: MessageEvent<Told>) => {
    const data = owned(answer)
    asked.delete(key(data.at))
    if (data.air) return blow(data.at, data.air)
    if (data.failed) {
      refused.add(key(data.at))
      return console.warn('Light of a place is missing', data.failed)
    }
    const counts = {
      index: data.index.length / 4 / indexSize[0],
      light: Math.ceil(data.tiles / abreast),
      edge: Math.ceil(data.edges / abreast),
    }
    const take = (part: keyof typeof room) => {
      if (!counts[part]) return [0, 0]
      for (;;) {
        const at = room[part].take(counts[part])
        if (at >= 0) return [at, counts[part]]
        // Whatever lies farther off than this makes room for it.
        const [last] = [...held.values()].sort((a, b) => gap(b) - gap(a))
        if (!last || gap(last) <= gap(data)) return [-1, 0]
        leave(last)
      }
    }
    const gap = ({ at }: { at: number[] }) => far(at, eye[0], eye[1]) / reach[at[0]]
    const index = take('index'),
      light = index[0] < 0 ? index : take('light')
    if (light[0] < 0) {
      if (index[0] >= 0) room.index.give(index[0], index[1])
      refused.add(key(data.at))
      return
    }
    window.dispatchEvent(new Event('picture'))
    // Without room for its sharp edges a square still has the sun at every spot.
    const one: Held = { at: data.at, index, light, edge: take('edge'), jobs: [] }
    one.jobs.push(() => send(fineIndex.value!, 0, index[0], indexSize[0], index[1], data.index))
    for (let row = 0; row < light[1]; row += 8) {
      const n = Math.min(8, light[1] - row)
      one.jobs.push(() => {
        const part = data.light.subarray(row * 128 * abreast, (row + n) * 128 * abreast)
        send(fineTiles.value!, 0, (light[0] + row) * 8, lightSize[0], n * 8, part)
        for (let i = row; i < row + n; i++) {
          const at = light[0] + i
          const hue = data.hue.subarray(i * 64 * abreast, (i + 1) * 64 * abreast)
          send(fineMore.value!, (at % 2) * 4 * abreast, (at >> 1) * 4, 4 * abreast, 4, hue)
        }
      })
    }
    for (let row = 0; row < one.edge[1]; row++) {
      one.jobs.push(() => {
        const part = data.edge.subarray(row * 1024 * abreast, (row + 1) * 1024 * abreast)
        send(fineMore.value!, 0, edgeStart + (one.edge[0] + row) * 32, moreSize[0], 32, part)
      })
    }
    one.jobs.push(() => {
      mark(one, data)
      one.shown = true
    })
    held.set(key(data.at), one)
  }
  const names = new Map(squares.map((s, i) => [key(s.slice(0, 3)), plan!.names?.[i]]))
  return {
    /** Before each frame. Sends at most about a megabyte, or all of it at once behind the poster. */
    follow(x: number, z: number, all = false) {
      eye = [x, z]
      if (Math.hypot(x - when[0], z - when[1]) > 6) {
        when = eye
        refused.clear()
      }
      for (const one of held.values()) if (far(one.at, x, z) > reach[one.at[0]] + ahead * 2.5) leave(one)
      // Air that is no longer near goes, or it would stand in the place of another.
      for (const [slot, name] of airs) {
        const at = name.split(',').map(Number)
        if (far(at, x, z) < reach[3]) continue
        blow(at, still)
        airs.delete(slot)
      }
      // The coarse layers first: they answer for everything while the finer ones come.
      if (asked.size < 4) {
        const next = squares
          .filter((s) => far(s, x, z) < reach[s[0]] + (s[0] < 3 ? ahead : 0))
          .map((s) => s.slice(0, 3))
          .filter(
            (s) =>
              !held.has(key(s)) &&
              !asked.has(key(s)) &&
              !refused.has(key(s)) &&
              airs.get(slotOf(s)) !== key(s),
          )
          .sort((a, b) => (b[0] % 3) - (a[0] % 3) || far(a, x, z) - far(b, x, z))
        const now = next.slice(0, 4 - asked.size)
        wanted = next.length - now.length
        for (const at of now) {
          asked.add(key(at))
          const name = names.get(key(at)) ?? at.join('-').replace(/^3-/, 'air-')
          worker.postMessage({ at, url: `${base()}${name}.fine`, row: indexSize[0] })
        }
      }
      for (const one of held.values())
        while (one.jobs.length) {
          one.jobs.shift()!()
          if (!all) return void (one.jobs.length && window.dispatchEvent(new Event('picture')))
        }
    },
    /** Whether something is still on its way. */
    waits: () => wanted + asked.size + [...held.values()].filter((one) => !one.shown).length,
    end: () => worker.terminate(),
  }
}

// Each layer has its own part of the first rows of the index: 64 x 64, 64 x 32 and 64 x 32 squares.
const across = 64
const firstSquare = [0, 4096, 6144]
const squareAt = ([layer, x, z]: number[]) => firstSquare[layer] + z * across + x

const f = (v: number) => v.toFixed(4)
export function fineGLSL() {
  if (!plan) return ''
  const { origin, side, low, stops } = plan
  return `
  #define FINE
  uniform highp usampler2D fineIndex;
  uniform highp sampler2D fineTiles;
  uniform highp sampler2D fineMore;
  uniform float fineOn;
  // The mean direction of the light along the face.
  vec3 fineWay=vec3(0.);
  int fineCount(uint v){
    v=v-((v>>1)&0x55555555u);
    v=(v&0x33333333u)+((v>>2)&0x33333333u);
    return int((((v+(v>>4))&0x0f0f0f0fu)*0x01010101u)>>24);
  }
  uvec4 fineTexel(int at){ return texelFetch(fineIndex,ivec2(at&${indexSize[0] - 1},at>>${Math.log2(indexSize[0])}),0); }
  bool fineTile(int layer,vec3 p,int axis,bool ahead,out vec4 got){
    got=vec4(0.);
    // A little behind the face, so that one on the border of two cubes has one home.
    vec3 q=p;
    q[axis]+=ahead ? -.012 : .012;
    vec3 r=(q-vec3(${origin.map(f)}))*(${f(1 / side)}/float(1<<layer));
    ivec3 c=ivec3(floor(r)),b=c>>3;
    int sx=b.x/${wide},sz=b.z/${wide};
    if(sx<0||sz<0||sx>=${across}||sz>=(layer==0 ? 64 : 32)) return false;
    uvec4 s=fineTexel((layer==0 ? 0 : ${firstSquare[1]}+(layer-1)*${firstSquare[2] - firstSquare[1]})+sz*${across}+sx);
    if(s.x==0u) return false;
    int y=b.y-int(s.w&4095u),high=int((s.w>>12)&4095u);
    if(y<0||y>=high) return false;
    int i=(((b.x-sx*${wide})*high+y)*${wide}+b.z-sz*${wide})*6+axis*2+int(ahead);
    int from=int(s.x)-1;
    int slot=int(fineTexel(from+(i>>2))[i&3]);
    if(slot==0) return false;
    int bit=((c.x&7)*8+(c.y&7))*8+(c.z&7);
    from+=${(wide * wide * 6) / 4}*high;
    // A block has one number for each quarter of its cubes, then 16 rows of flags and counts.
    uvec4 w=fineTexel(from+(slot-1)*17+1+(bit>>5));
    uint flag=1u<<uint(bit&31);
    if((w.x&flag)==0u) return false;
    // Where two faces lie one behind the other in a cube, the quarter knows the second.
    int second=int(fineTexel(from+(slot-1)*17)[int(min(3.,(r[axis]-float(c[axis]))*4.))]);
    if(second!=0){
      uvec4 own=fineTexel(from+(second-1)*17+1+(bit>>5));
      if((own.x&flag)!=0u) w=own;
    }
    int k=int(s.y+w.y)+fineCount(w.x&(flag-1u));
    r-=vec3(c);
    vec2 spot=axis==0 ? r.yz : axis==1 ? r.xz : r.xy;
    vec2 one=textureLod(fineTiles,(vec2(k&${abreast - 1},k>>${Math.log2(abreast)})*8.+.5+7.*spot)/vec2(${lightSize.map(f)}),0.).rg;
    vec4 more=textureLod(fineMore,(vec2(k&${2 * abreast - 1},k>>${Math.log2(2 * abreast)})*4.+.5+3.*spot)/vec2(${moreSize.map(f)}),0.);
    // Few rays bring the light of a dim room, too few to tell its colour for each tile alone. Tiles
    // there stood out from each other in brown and green, so most of that colour goes.
    vec2 hue=mix(vec2(.985,.905),more.rg*2.5,mix(.2,1.,smoothstep(.2,.5,one.r)));
    got=vec4(vec3(hue.r,(1.-dot(hue,vec2(${f(luma[0])},${f(luma[2])})))*${f(1 / luma[1])},hue.g)*exp2(one.r*${f(stops)}+${f(low)}),one.g);
    vec2 turn=more.ba*2.008-1.008;
    fineWay=axis==0 ? vec3(0.,turn) : axis==1 ? vec3(turn.x,0.,turn.y) : vec3(turn,0.);
    if((w.z&flag)!=0u&&(s.w>>24)==0u){
      int e=int(s.z+w.w)+fineCount(w.z&(flag-1u)),at=e>>2;
      got.a=textureLod(fineMore,(vec2(at&${abreast / 4 - 1},at>>${Math.log2(abreast / 4)})*32.+vec2(0.,${edgeStart}.)+.5+28.*spot)/vec2(${moreSize.map(f)}),0.)[e&3];
    }
    return true;
  }
  // How much more or less of it a grain or a joint gets that is turned away from its face.
  float fineRelief(vec3 grain,vec3 face){
    float ahead=dot(grain,face);
    return clamp(1.+2.667*dot(fineWay,grain-face*ahead)+.5*(ahead-1.),.2,2.);
  }
  // The light that falls on a face from all around, and the share of the sun it sees.
  // Returns how far that is known.
  float fineLit(vec3 p,vec3 n,out vec4 got){
    got=vec4(0.);
    if(fineOn<.5) return 0.;
    // Where nothing was traced beside a place, its light goes over to the live one within some metres.
    vec2 cell=(p.xz-vec2(${f(origin[0])},${f(origin[2])}))*${f(1 / (side * 2 * block * wide))},in_=fract(cell);
    ivec2 own=ivec2(floor(cell));
    if(own.x<0||own.y<0||own.x>=${across}||own.y>=${across}) return 0.;
    vec4 full=vec4(fineTexel(${indexSize[0] * tracedRow}+own.y*${across}+own.x));
    float rim=mix(mix(full.x,full.y,in_.x),mix(full.z,full.w,in_.x),in_.y);
    if(rim<=0.) return 0.;
    float known=smoothstep(0.,.1,rim),metres=distance(p,cameraPosition);
    int near=metres<${f(reach[0])} ? 0 : metres<${f(reach[1])} ? 1 : 2;
    vec3 a=abs(n),face=p;
    int one=a.x>a.y&&a.x>a.z ? 0 : a.y>a.z ? 1 : 2;
    // Trunks sway and shapes far off are simpler, so a face may stand up to a hand before or behind the one
    // that was traced. All layers have borders in common, and beyond one of those none of them knew it: a trunk
    // had a black patch there. So what finds nothing asks a little deeper, then a little further out.
    for(int again=0;again<5;again++){
      a=abs(n);
      p=face+n*(again==0 ? 0. : again==1 ? -.06 : again==2 ? .06 : again==3 ? -.16 : .16);
      for(int layer=near;layer<3;layer++) if(fineTile(layer,p,one,n[one]>0.,got)){
        // The next layer takes over little by little, or a line would run along with the visitor.
        float reached=near==0 ? ${f(reach[0])} : ${f(reach[1])},late=near==2||layer!=near ? 0. : smoothstep(.75*reached,reached,metres);
        if(late>0.){
          vec4 coarse;
          vec3 way=fineWay;
          for(int next=near+1;next<3;next++) if(fineTile(next,p,one,n[one]>0.,coarse)){
            got=mix(got,coarse,late);
            break;
          }
          fineWay=mix(way,fineWay,late);
        }
        return known;
      }
      // A small face, a dentil or a letter, may only be stored for the way it looks next to that. If it
      // isn't, the nearest thing in the same cube tells its light far better than the coarse light of the
      // air, which made dark and pale checks beside stored places.
      a[one]=-1.;
      int two=a.x>a.y&&a.x>a.z ? 0 : a.y>a.z ? 1 : 2;
      for(int layer=near;layer<3;layer++) if(fineTile(layer,p,two,n[two]>0.,got)) return known;
      int last=3-one-two;
      for(int layer=near;layer<3;layer++) if(fineTile(layer,p,last,n[last]>0.,got)) return known;
    }
    return 0.;
  }
  float fineLight(vec3 p,vec3 n,out vec4 got){
    float known=fineLit(p,n,got);
    // From the unit of the open sky to the light that falls here.
    got.rgb*=${f(fineUnit)};
    return known;
  }
`
}
