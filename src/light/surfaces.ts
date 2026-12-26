import type * as T from 'three'
import type { Coat, Run, Tile } from '../marquetry/coats.ts'
import type { joining } from '../marquetry/joined.ts'
import {
  perFlat,
  perPatch,
  samplesIn,
  type Bent,
  type Flats,
  type Places,
} from '../marquetry/samples.ts'
import { file } from '../loading/files.ts'
import { arrive } from '../loading/arrive.ts'
import { fineUniforms, fineUnit } from '../renderer/fine.ts'
import {
  opened,
  patchesOf,
  type Come,
  type Learnt,
  type Near,
  type Span,
  type Start,
  type Told,
} from './cells.ts'
import { placesFound } from './found.ts'
import { surfacesName, surfacesStart } from './name.ts'
import type { Answer, Ask } from './surfaces.worker.ts'

// The light of the walk, traced ahead and kept by the surfaces themselves (docs/light-on-surfaces.md).
// Every copy of every shape has its own: samples for its corners, and pictures for its large flat faces
// (src/marquetry/coats.ts). One number for each patch of some 80 cm comes for the whole fair, the nearest
// neighbourhoods first, and stays. Finer light comes in cells around the visitor, and goes again behind them.

// How near the visitor a cell of each level is needed, in metres: 5, 10, 20, 40, 80 and 160 cm a spot. It is fetched some way ahead of that,
// and stays until the visitor is well away.
const reach = [8, 18, 40, 100, 160, 700]
const ahead = 1.2,
  behind = 1.4
// Cells on their way at once, and how much goes to the card in a frame.
const atOnce = 8
const perFrame = 1.2e6
// Neighbourhoods on their way at once, how near those are that the first picture needs, and how many
// words of theirs go to the card together.
const nearAtOnce = 4,
  nearFirst = 150,
  nearWords = 32768

type Joined = ReturnType<typeof joining> extends Generator<unknown, infer R> ? R : never
type Shape = Told & { coat: Coat; first: number }
let start: Start | undefined
let shapes: Shape[] = []
let copyShapes = new Uint32Array(0)
// The number of each copy on the card, once it stands there.
const texelOf = new Map<number, number>()
// Copies that stand on the card, by shape and place, and those whose light has come.
const standing = placesFound(),
  lit = placesFound()
let meet: ((copy: number, texel: number) => void) | undefined

export async function loadSurfaces() {
  if (!surfacesName) return
  const answer = await arrive(surfacesStart.startsWith('.') ? file(surfacesStart) : surfacesStart)
  if (!answer.ok || !answer.body) throw Error('Cannot load the light of the surfaces')
  // Some servers unpack such files by themselves.
  const plain = answer.headers.get('content-encoding') === 'gzip'
  const body = plain ? answer.body : answer.body.pipeThrough(new DecompressionStream('gzip'))
  const all = opened<Start>(new Uint8Array(await new Response(body).arrayBuffer()))
  start = all.head
  let copies = 0
  shapes = start.shapes.map((told, i): Shape => {
    const first = copies
    copies += told.copies
    return { ...told, first, coat: coatFrom(told, i) }
  })
  copyShapes = new Uint32Array(copies)
  shapes.forEach(({ first, copies }, i) => copyShapes.fill(i, first, first + copies))
}
const patchesIn = ({ many }: Told) => Math.ceil(many / perPatch)
// A copy is known by where it has this place of its shape, which no two of them share.
const markIn = ({ low, high }: Told) =>
  [0.31, 0.47, 0.73].map((share, k) => low[k] + share * (high[k] - low[k]))
function coatFrom(told: Told, shape: number): Coat {
  const mark = markIn(told)
  return {
    many: told.many,
    size: told.size,
    faces: told.faces,
    placed(texel, m) {
      const [x, y, z] = [0, 1, 2].map(
        (k) => m[k] * mark[0] + m[4 + k] * mark[1] + m[8 + k] * mark[2] + m[12 + k],
      )
      standing.add(shape, x, y, z, texel)
      const copy = lit.find(shape, x, y, z)
      if (copy >= 0) meet?.(copy, texel)
    },
  }
}
/** Finds the light of a shape by what a library knows it by. */
export function coatFinder(where: (mark: Told['marks'][number]) => number[] | undefined) {
  const found = new Map<number, Coat>()
  for (const { marks, coat } of shapes)
    for (const mark of marks) {
      const at = where(mark)
      if (at) found.set(at[0], coat)
    }
  return (at?: number[]) => (at ? found.get(at[0]) : undefined)
}

type Held = {
  /** Its lists on the card. */
  laid?: number
  tiles: Tile[]
  pages: number[]
  masks: number[]
  learnt: Learnt[]
  shared: Come['shared']
  gone?: boolean
  /** The card had no room for all of its pictures. */
  short?: boolean
}
/** Brings light around the visitor to the card, a little in each frame. */
export function surfacesWalk(joined?: Joined) {
  if (!start || !joined) return
  const { sides, origin, cells, files, near } = start
  const coats = joined.coats()
  const worker = new Worker(new URL('./surfaces.worker.ts', import.meta.url), { type: 'module' })
  const post = (ask: Ask) => worker.postMessage(ask)
  const base = new URL(surfacesStart, location.href)
  post({
    shapes: start.shapes,
    copyShapes,
    files: files.map((name) => new URL(name, base).href),
  })
  const dressed = (copy: number) => texelOf.has(copy) && coats.dressed(texelOf.get(copy)!)
  // Only shapes that stand here can learn.
  const stands = (i: number) => joined.wears(shapes[i].coat)

  const held = new Map<number, Held>()
  const asked = new Set<number>()
  // What waits for its turn to go to the card.
  let jobs: { cell?: number; bytes: number; does: () => void }[] = []
  // The samples of shapes that stand more than once: all levels, and how many cells need each.
  type SharedShape = {
    levels: Promise<Places[][] | undefined>
    users: number[]
    known: (Promise<void> | undefined)[]
  }
  const sharing = new Map<number, SharedShape>()
  const waiting = new Map<number, (levels?: Places[][]) => void>()
  async function share(shape: number, level: number) {
    let one = sharing.get(shape)
    if (!one) {
      const levels = new Promise<Places[][] | undefined>((done) => waiting.set(shape, done))
      sharing.set(shape, (one = { levels, users: [0, 0, 0, 0], known: [] }))
      post({ shape, span: shapes[shape].shared! })
    }
    one.users[level]++
    one.known[level] ??= one.levels.then((levels) => {
      if (levels) return joined!.learn(shapes[shape].coat, levels[level], 'level ' + level)
    })
    await one.known[level]
  }
  function unshare(shape: number, level: number) {
    const one = sharing.get(shape)!
    if (--one.users[level]) return
    one.known[level] = undefined
    joined!.unlearn(shapes[shape].coat, 'level ' + level)
    if (one.users.every((many) => !many)) sharing.delete(shape)
  }
  // Tells the copies of their faces. Which corners lie on a face is the same for all copies, so a shape has
  // to learn each only once.
  const faced = new Map<number, Set<number>>()
  function facesOf(all: Come['faces']) {
    const fresh = new Map<number, { ids: number[]; numbers: number[] }>()
    for (const { copy, flats } of all) {
      const texel = texelOf.get(copy)
      if (texel === undefined) continue
      const shape = copyShapes[copy]
      coats.face(texel, shapes[shape].faces, flats)
      let known = faced.get(shape)
      if (!known) faced.set(shape, (known = new Set()))
      for (let i = 0; i < flats.ids.length; i++) {
        if (known.has(flats.ids[i])) continue
        known.add(flats.ids[i])
        let one = fresh.get(shape)
        if (!one) fresh.set(shape, (one = { ids: [], numbers: [] }))
        one.ids.push(flats.ids[i])
        one.numbers.push(...flats.numbers.subarray(perFlat * i, perFlat * (i + 1)))
      }
    }
    return [...fresh].map(([shape, { ids, numbers }]): [number, Flats] => [
      shape,
      { ids, numbers: Float32Array.from(numbers) },
    ])
  }
  // The corners of bent faces, told in parts when the first face of a part is needed.
  const bending = new Map<string, (corners?: Bent) => void>()
  const bends = new Map<string, Promise<void>>()
  function bend(shape: number, face: number) {
    const parts = shapes[shape].bent ?? []
    const part = parts.filter(([first]) => first <= face).length - 1
    if (part < 0) return
    const name = shape + ' ' + part
    let one = bends.get(name)
    if (!one) {
      const [first, ...span] = parts[part]
      const corners = new Promise<Bent | undefined>((done) => bending.set(name, done))
      post({ bent: name, first, span })
      one = corners.then((bent) => {
        const flats = { ids: [], numbers: new Float32Array(), bent }
        if (bent) return joined!.learn(shapes[shape].coat, undefined, 'bent', flats)
      })
      bends.set(name, one)
    }
    return one
  }
  // What the fair looks like from afar. Every neighbourhood comes once, and its copies get their coats.
  const nears = near.all.map(([x, z, ...span]) => {
    let done = () => {}
    const there = new Promise<void>((end) => (done = end))
    return { x, z, span, there, done, state: 'far' as 'far' | 'asked' | 'there' }
  })
  const words = new Map<number, Uint32Array>()
  const dress = (copy: number, texel: number) => {
    texelOf.set(copy, texel)
    return { copy: texel, words: words.get(copy)! }
  }
  // A copy may also come to stand there later than its light.
  meet = (copy, texel) => coats.dress(shapes[copyShapes[copy]].coat, [dress(copy, texel)])
  async function settle(i: number, those: Near) {
    // The places of shapes that several have came with the first.
    if (i) await nears[0].there
    const learning = those.places
      .filter(([shape]) => stands(shape))
      .map(([shape, places]) => joined!.learn(shapes[shape].coat, places, 'all'))
    let copy = 0,
      from = 0
    for (const [shape, many] of those.shapes) {
      const { coat, first } = shapes[shape]
      const long = 2 * patchesIn(shapes[shape])
      const abreast = Math.max(1, Math.floor(nearWords / long))
      for (let k = 0; k < many; k += abreast) {
        const [begin, at, some] = [copy + k, from + k * long, Math.min(abreast, many - k)]
        jobs.push({
          bytes: 8 * some * long,
          does() {
            const found = []
            for (let n = 0; n < some; n++) {
              const [x, y, z] = those.known.subarray(3 * (begin + n))
              const which = first + those.copies[begin + n]
              words.set(which, those.words.subarray(at + n * long, at + (n + 1) * long))
              lit.add(shape, x, y, z, which)
              const texel = standing.find(shape, x, y, z)
              if (texel >= 0) found.push(dress(which, texel))
            }
            coats.dress(coat, found)
          },
        })
      }
      copy += many
      from += many * long
    }
    jobs.push({ bytes: 0, does: () => void Promise.all(learning).then(nears[i].done) })
    void nears[i].there.then(() => {
      nears[i].state = 'there'
      window.dispatchEvent(new Event('picture'))
    })
    window.dispatchEvent(new Event('picture'))
  }
  function ask(i: number) {
    if (nears[i].state !== 'far') return
    nears[i].state = 'asked'
    post({ near: i, span: nears[i].span })
  }
  const farFrom = ({ x: left, z: top }: (typeof nears)[number], x: number, z: number) =>
    left === null || top === null
      ? 0
      : Math.hypot(
          Math.max(left * near.side - x, x - (left + 1) * near.side, 0),
          Math.max(top * near.side - z, z - (top + 1) * near.side, 0),
        )

  // Cells whose faces and corners are being told, before their pictures get in line.
  let telling = 0
  async function take(cell: number, come: Come) {
    const one: Held = { tiles: [], pages: [], masks: [], learnt: [], shared: [] }
    held.set(cell, one)
    // Its copies need their coats first.
    await Promise.all(near.needs[cells[cell][6]].map((i) => nears[i].there))
    if (one.gone) return
    // First the corners learn which samples are theirs. Until then they keep the coarser light.
    one.learnt = come.places.filter(({ shape }) => stands(shape))
    one.shared = come.shared.filter(([shape]) => stands(shape))
    const name = 'cell ' + cell
    await Promise.all([
      ...one.learnt.map(({ shape, places }) => joined!.learn(shapes[shape].coat, [places], name)),
      ...one.shared.map(([shape, level]) => share(shape, level)),
      ...come.faces.flatMap(({ copy, flats }) =>
        Array.from(flats.ids, (face, i) => {
          // The first three numbers of a flat face tell which way it looks.
          const flat = flats.numbers.subarray(perFlat * i, perFlat * i + 3).some((v) => v)
          if (!flat && texelOf.has(copy)) return bend(copyShapes[copy], face)
        }),
      ),
      ...facesOf(come.faces).map(([shape, flats]) =>
        joined!.learn(shapes[shape].coat, undefined, name, flats),
      ),
    ])
    if (one.gone) return
    const worn = come.worn.filter(({ copy }) => dressed(copy))
    const size = worn.reduce((sum, { words }) => sum + words.length, 0)
    if (size)
      jobs.push({
        cell,
        bytes: 4 * size,
        does() {
          const words = new Uint32Array(size)
          let to = 0
          for (const { words: some } of worn) {
            words.set(some, to)
            to += some.length
          }
          const runs = worn.map(({ copy, level, patches }): Run => ({
            copy: texelOf.get(copy)!,
            level,
            patches,
          }))
          one.laid = coats.lay(runs, words)
        },
      })
    const tiles = come.tiles.filter(({ copy }) => dressed(copy))
    if (tiles.length) {
      // Pages and masks first. Their tiles show once all of them are there.
      const [pages, masks]: (number | undefined)[][] = [[], []]
      for (const page of come.pages)
        jobs.push({
          cell,
          bytes: page.one.length + page.two.length,
          does() {
            const at = coats.page(page)
            pages.push(at)
            if (at !== undefined) one.pages.push(at)
            else one.short = true
          },
        })
      for (const mask of come.masks)
        jobs.push({
          cell,
          bytes: mask.length,
          does() {
            const at = coats.mask(mask)
            masks.push(at)
            if (at !== undefined) one.masks.push(at)
            else one.short = true
          },
        })
      jobs.push({
        cell,
        bytes: 16 * tiles.length,
        does() {
          for (const tile of tiles) {
            const page = pages[tile.page]
            // Without room for it the coarser light stays.
            if (page === undefined) continue
            const four = tile.mask === undefined ? undefined : masks[tile.mask >> 2]
            const mask = four === undefined ? undefined : 4 * four + (tile.mask! & 3)
            one.tiles.push({ ...tile, copy: texelOf.get(tile.copy)!, page, mask })
          }
          coats.turn(one.tiles)
        },
      })
    }
    window.dispatchEvent(new Event('picture'))
  }
  function leave(cell: number) {
    const one = held.get(cell)!
    held.delete(cell)
    one.gone = true
    jobs = jobs.filter((job) => job.cell !== cell)
    if (one.laid !== undefined) coats.lift(one.laid)
    coats.tear(one.tiles, one.pages, one.masks)
    for (const { shape } of one.learnt) joined!.unlearn(shapes[shape].coat, 'cell ' + cell)
    for (const [shape, level] of one.shared) unshare(shape, level)
  }
  worker.onmessage = ({ data }: MessageEvent<Answer>) => {
    if ('near' in data) {
      if (data.those) void settle(data.near, data.those)
      // Without it this neighbourhood keeps the light it has.
      else nears[data.near].done()
      return
    }
    if ('bent' in data) {
      bending.get(data.bent)?.(data.corners)
      return void bending.delete(data.bent)
    }
    if ('shape' in data) {
      waiting.get(data.shape)?.(data.levels)
      return void waiting.delete(data.shape)
    }
    asked.delete(data.cell)
    if (data.come) {
      telling++
      void take(data.cell, data.come).finally(() => telling--)
    }
    // It is not asked for again before the visitor has left and come back.
    else held.set(data.cell, { tiles: [], pages: [], masks: [], learnt: [], shared: [] })
  }
  const far = (cell: number, x: number, y: number, z: number) => {
    const [level, cx, cz] = cells[cell]
    const side = sides[level]
    const dx = Math.max(origin[0] + cx * side - x, x - origin[0] - (cx + 1) * side, 0)
    const dz = Math.max(origin[1] + cz * side - z, z - origin[1] - (cz + 1) * side, 0)
    // From high up all of it is far away.
    return Math.hypot(dx, dz, Math.max(0, y - 12)) / reach[level]
  }
  // Whether all of a cell lies behind the visitor.
  const behindThem = (cell: number, x: number, z: number, east: number, south: number) => {
    const [level, cx, cz] = cells[cell]
    const side = sides[level]
    const most = (from: number, way: number) => Math.max(from * way, (from + side) * way)
    return most(origin[0] + cx * side - x, east) + most(origin[1] + cz * side - z, south) < 0
  }
  let wanted = 0,
    nearby = near.all.length,
    missing = nearby
  return {
    /** Before each frame, with where the visitor stands and which way they look over the ground. Sends about a
     * megabyte, or all there is behind the poster. */
    follow([x, y, z]: number[], [east, south]: number[], all = false) {
      // If the card has no room for what is needed here, what is only near goes at once.
      const short = [...held].flatMap(([cell, one]) =>
        one.short && far(cell, x, y, z) < 1 ? [cell] : [],
      )
      let left = 0
      for (const cell of held.keys()) {
        if (far(cell, x, y, z) <= (short.length ? 1 : behind)) continue
        left += held.get(cell)!.pages.length + held.get(cell)!.masks.length
        leave(cell)
      }
      // And it is asked for again.
      if (left) short.forEach(leave)
      if (asked.size < atOnce) {
        const next: [cell: number, by: number][] = []
        cells.forEach(([level], cell) => {
          if (held.has(cell) || asked.has(cell)) return
          const by = far(cell, x, y, z)
          if (by >= (short.length ? 1 : ahead)) return
          // What is in the picture first, and of that the coarse ones: they answer for everything while the finer
          // ones come. What is only near comes last.
          const late = by >= 1 ? 10 : behindThem(cell, x, z, east, south) ? 5 : 0
          next.push([cell, by + late - level / 4])
        })
        next.sort((a, b) => a[1] - b[1])
        const now = next.slice(0, atOnce - asked.size)
        wanted = next.length - now.length
        for (const [cell] of now) {
          asked.add(cell)
          near.needs[cells[cell][6]].forEach(ask)
          post({ cell, span: cells[cell].slice(3, 6) as Span })
        }
      }
      // Then the rest of the fair, from near to far.
      const coming = nears.map((one, i) => ({ i, state: one.state, by: farFrom(one, x, z) }))
      const room = nearAtOnce - coming.filter(({ state }) => state === 'asked').length
      const next = coming.filter(({ state }) => state === 'far').sort((a, b) => a.by - b.by || a.i - b.i)
      for (const { i } of next.slice(0, Math.max(0, room))) ask(i)
      nearby = coming.filter(({ state, by }) => state !== 'there' && by < nearFirst).length
      missing = coming.filter(({ state }) => state !== 'there').length
      let sent = 0,
        some = 0
      while (some < jobs.length && (all || sent < perFrame)) {
        jobs[some].does()
        sent += jobs[some++].bytes
      }
      jobs.splice(0, some)
      if (jobs.length) window.dispatchEvent(new Event('picture'))
    },
    /** Whether something is still on its way. */
    waits: () => nearby + wanted + asked.size + telling + jobs.length,
    /** How many neighbourhoods are still to come. */
    missing: () => missing,
    held: () => [...held.keys()].map((cell) => cells[cell]),
    end: () => worker.terminate(),
  }
}
/** How many bytes one level of a shape takes on the card, for whoever plans a trace. */
export const bytesOf = (many: number, level: number) =>
  8 * patchesOf([0, Math.ceil(many / perPatch)]).reduce((sum, p) => sum + samplesIn(many, p, level), 0)

// How the numbers of a sample are packed. A page has its brightness in stops as well, but eight bits.
const low = -9,
  stops = 12
const f = (v: number) => v.toFixed(5)
const huesGLSL = `
  // Its colour is told by red and blue at a brightness of 1.
  vec3 litFrom(float bright,vec2 hue){
    hue*=2.5;
    return vec3(hue.r,(1.-dot(hue,vec2(.2126,.0722)))/.7152,hue.g)*exp2(bright*${f(stops)}+${f(low)});
  }`
/** For the vertex shader of a finish, and what its main has to do. */
export const surfacesVertex = {
  before: `
  #ifdef JOINED_SAMPLES
  varying vec4 vLit;
  varying vec4 vLitWay;
  varying vec4 vLitSpot;
  flat varying int vLitFace;
  ${huesGLSL}
  void addLit(uvec2 words,float share){
    vLit.rgb+=share*litFrom(float(words.x&4095u)/4095.,vec2((words.x>>12)&1023u,words.x>>22)/1023.);
    vec4 way=vec4(words.y&255u,(words.y>>8)&255u,(words.y>>16)&255u,words.y>>24)/255.;
    vLitWay+=share*vec4(way.xyz*2.008-1.008,way.w);
  }
  #endif
`,
  main: `
  #ifdef JOINED_SAMPLES
    vLit=vLitWay=vLitSpot=vec4(0.);
    vLitFace=-1;
    {
      uvec2 a,b,c;
      vec3 share;
      if(joinedSamples(a,b,c,share)){
        vLit.a=1.;
        addLit(a,share.x);
        addLit(b,share.y);
        addLit(c,share.z);
        vLitFace=joinedFace;
        // A triangle has a picture if its corners all name the same.
        vLitSpot=vec4(joinedSpot(position),(joinedFace*337)&8191);
      }
    }
  #endif
`,
}
/** For the fragment shader: the same functions as `fineGLSL` of src/renderer/fine.ts has. */
export const surfacesGLSL = `
  #define FINE
  #define FINE_SHARP
  uniform float fineOn;
  // The mean direction of the light along the face, and whether the edges of its sun are there.
  vec3 fineWay=vec3(0.);
  float fineSharp=0.;
  #ifdef JOINED_PAGES
  varying vec4 vLit;
  varying vec4 vLitWay;
  varying vec4 vLitSpot;
  flat varying int vLitFace;
  ${huesGLSL}
  #endif
  // How much more or less of it a grain or a joint gets that is turned away from its face.
  float fineRelief(vec3 grain,vec3 face){
    float ahead=dot(grain,face);
    return clamp(1.+2.667*dot(fineWay,grain-face*ahead)+.5*(ahead-1.),.2,2.);
  }
  float fineLight(vec3 p,vec3 n,out vec4 got){
    got=vec4(0.);
    #ifdef JOINED_PAGES
      if(fineOn<.5||vLit.a<.5) return 0.;
      got=vec4(vLit.rgb,vLitWay.a);
      fineWay=vLitWay.xyz;
      vec4 one,two;
      float mask,wide;
      if(vLitFace>=0&&abs(vLitSpot.w-float((vLitFace*337)&8191))<.02&&joinedPage(vLitFace,vLitSpot.xyz,one,two,mask,wide)){
        got=vec4(litFrom(one.r,one.gb),mask<0. ? two.a : mask);
        fineWay=two.xyz*2.008-1.008;
        // Without a mask no edge of the sun crosses here, or the finer picture that has one is still on its way.
        // One whose dots are wide on the screen was made for farther off, and its edges would be soft waves.
        fineSharp=mask<0. ? 0. : 1.-smoothstep(8.,14.,wide);
      }
      // From the unit of the open sky to the light that falls here.
      got.rgb*=${f(fineUnit)};
      return 1.;
    #endif
    return 0.;
  }
`
export const surfacesUniforms: Record<string, T.IUniform> = { fineOn: fineUniforms.fineOn }
