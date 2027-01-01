// Draws with WebGPU what was written for WebGL 2. A scene moves over whole and looks
// the same on its first day, then its costly parts can go straight to the card one by one.
// It keeps the state that WebGL keeps and hands over a pass when something is drawn.
import { stockOf, type Stock } from './stock.ts'
import { patient, type Patient } from './patient.ts'
import { cornered, dull, probe } from './switches.ts'
import { againOn, type Drawn, type Repeats } from './again'
import { blockPacker, fewerBlocks, layBlocks, type Loose, type Off, type Packing } from './blocks.ts'
import { bench, isComing, type Code, type Coming, type Ways, type WayToDraw } from './ahead.ts'
import { programsOn } from './programs.ts'
import {
  mostAlone,
  mostTheirs,
  namesOn,
  partsOf,
  showsOf,
  type Alone,
  type Names,
  type Shows,
} from './shows.ts'
import { noCard, noWebGPU } from './support.ts'
import { KeepsDots, mostReads, toVulkan, type Reflection, type Taken } from './glsl.ts'
import { nameOf } from './kept.ts'
import { noughted } from './noughts.ts'
import { partIn, sharedCorners } from './shared.ts'
import { asked as answersAsked, isTold, once as answered } from './told.ts'
import { shelfOfTexts, type Text } from './texts.ts'

/** Turns one stage, as `toVulkan` writes it, into WGSL. */
/** Gives the WGSL of a stage, at once if it is known already. */
export type Compile = {
  (text: string, stage: 'vertex' | 'fragment'): string
  /** What is known already, by the name that `nameOf` gives it. */
  recall?(name: string): string | undefined
}
/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any

type Room = {
  id: number
  gpu?: GPUBuffer
  size: number
  used: number
  version: number
  bytes?: Uint8Array
  /** What a short list of corners holds, and its triangles made to share them (shared.ts). */
  list?: { bytes: Uint8Array<ArrayBuffer>; shared: Map<string, Alone['shared']> }
}
type Kind = '2d' | '2d-array' | 'cube' | '3d'
type Picture = {
  id: number
  kind: Kind
  gpu?: GPUTexture
  format: GPUTextureFormat
  w: number
  h: number
  d: number
  levels: number
  samples: number
  used: number
  set: Record<number, number>
  views: Map<string, GPUTextureView>
  /** How it was last read, by a usual sampler and by one that compares. */
  reads: (Read | undefined)[]
  /** All ways it was read in since it is what it is, so that each keeps its number. */
  known: Read[]
  /** Whether a list may hold it, and has to hear when it changes. */
  listed?: boolean
  /** Holds depth with near at 1 and far at 0, see `hold`. */
  turned?: boolean
  /** Programs draw into it, so it is never packed. */
  target?: boolean
  /** Where the mean of its samples went last, dot for dot. */
  mean?: Side
  /** The picture whose samples it holds the mean of. */
  meanOf?: Picture
  /** What is drawn into its samples reads the mean of the last ones, so that is made afterwards. */
  apart?: boolean
  /** Came from the stock, and still holds what somebody else drew. */
  stale?: boolean
  /** Goes up when its dots change, and when that was last. */
  told: number
  wrote: number
  /** What `told` was when it was tried to pack it, and how often it was tried. */
  tried?: number
  tries?: number
}
/** A picture as a program sees it. Each has a number of its own. */
type Read = { id: number; view: GPUTextureView; sampler: GPUSampler; type: string }
/** What a program has bound for one choice of pictures. */
type Bound = { how: string; howId: number; group: GPUBindGroup; used: number }
/** Choices that begin with the same pictures share the way to them. */
type Way = { next: Map<number, Way>; bound?: Bound }
/** How often groups that nobody needs are looked for, and when one counts as such, in epochs. */
const groupRound = 1200,
  groupRest = 6000
/**
 * Told of a picture and its size, and how to have its blocks if they will do. Ask for them at
 * once or not at all.
 */
export type KeepsBlocks = (
  picture: WebGLTexture,
  w: number,
  h: number,
  blocks?: () => Promise<Uint8Array<ArrayBuffer>>,
) => void
/** Kept blocks on their way to the card. */
export type Lay = {
  step(count: number): boolean
  place(picture: WebGLTexture): void
  end(): void
}
/** A way to the card itself, past WebGL. */
export type Card = {
  device: GPUDevice
  epoch(): number
  submit(): void
  encoder(reads?: boolean): GPUCommandEncoder
  after(then: () => void): void
  /** Bytes handed over that the card has not worked through yet. */
  behind(): number
  /** Has that go down without a picture, for whoever hands things over before there is one. */
  weigh(): void
  /** So many more bytes went to it past this layer. */
  hands(bytes: number): void
  /** Hands out again what was given back. */
  stock: Stock
  textureOf(picture: WebGLTexture): GPUTexture
  pictureFrom(gpu: GPUTexture, was?: WebGLTexture): WebGLTexture
  blocks?: {
    kept(by: KeepsBlocks, slopes: (picture: WebGLTexture) => boolean): void
    lay(bytes: Uint8Array<ArrayBuffer>, w: number, h: number, colour: boolean, skip?: number): Lay
    never(picture: WebGLTexture): void
    take(picture: WebGLTexture, from: WebGLTexture): void
    shrink(picture: WebGLTexture, sizes: number): boolean
  }
  drawIndirect(
    index: GPUBuffer,
    args: GPUBuffer,
    offset: number,
    kept?: { by: Repeats; as: number; shows?: Shows },
    /** Its corners are listed in blocks (`blockOf` in shows.ts). */
    inBlocks?: boolean,
    /** How many triangles it had when that was last told. */
    triangles?: number,
    // Whether only what shows of it could be drawn, or nothing while its program is made.
  ): boolean | undefined
  repeats(likely?: string[], shows?: Shows): Repeats
  /** Finds out what shows of one list of corners. */
  shows(): Shows
  /** Forget what can no longer be drawn. To be called before asking what it needs. */
  fresh(list: Repeats): void
  /** Whether a list was written down for the kind of picture that is drawn into now. */
  fits(list: Repeats): boolean
  repeat(list: Repeats, shows?: Shows): void
  /** From now on draws that cost much wait for the next `repeat`, which draws what shows. */
  catches(shows: Shows): void
  /** The next draw stays in these balls, one for each copy. */
  stays(balls: Balls): void
  /**
   * With true, whatever is drawn to the page goes right onto it, and not into a picture that is copied
   * there once all is done. The page has its highest row first, unlike all other pictures, so who draws
   * turns it over. That has to be all that is drawn to the page then, and nothing tells its depth. False
   * if somebody wants to read it afterwards.
   */
  straight(on: boolean): boolean
  /** The way to it, which can be held (patient.ts). */
  way: Patient
  /** What is drawn in here goes to it behind the next that `first` brings, or before anything else does. */
  trails(go: () => void): void
  first(go: () => void): void
  /** For what nobody waits for: it goes to the card whenever that is done with what is behind. */
  whenever(go: () => void): void
  /** What is behind goes now, before something that it reads is another. */
  settle(): void
  /** With true, what comes before a list of draws, to find out what shows of it, is a part of its own there. */
  apart(on: boolean): void
  /**
   * With true, what is drawn to the page stays in a picture that `sheet` returns, its lowest row first, and
   * somebody else shows it (between.ts).
   */
  withholds(on: boolean): void
  sheet(): GPUTexture
  /** The page itself, for whoever shows it. */
  page?: { next(): GPUTexture; format: GPUTextureFormat }
}
/** Four numbers for each copy: a centre in the world, and how far from it the copy reaches. */
/** Four numbers a copy. Of `at` only the first `used` numbers count, or all. */
export type Balls = {
  at: Float32Array<ArrayBuffer>
  version: number
  used?: number
  /** Starts and ends of what changed since the last draw, one after the other. Without it, all did. */
  changed?: number[]
  /** For balls in pages (balls.ts): the attribute that says which ball a copy has. */
  by?: { name: string; bits: number }
}
type Side = { picture: Picture; level: number; layer: number }
type Frame = {
  color: (Side | undefined)[]
  depth?: Side
  draws: boolean[]
  read: number
  clear?: { color: (number[] | undefined)[]; depth?: number; stencil?: number }
}
type Attribute = {
  on: boolean
  buffer?: Room
  size: number
  type: number
  normal: boolean
  whole: boolean
  stride: number
  offset: number
  divisor: number
}
type Vertices = {
  id: number
  at: Attribute[]
  index?: Room
  version: number
  /** What an attribute without a buffer is worth for every point. */
  fixed: Map<number, readonly number[]>
  /** What each program reads of it, by the program's number. */
  feeds: Map<number, Feed>
}
type Feed = {
  id: number
  layout: (GPUVertexBufferLayout & { attributes: GPUVertexAttribute[] })[]
  from: { gpu: GPUBuffer; offset: number; room?: Room; plain?: boolean }[]
  cast: string[]
  version: number
  rooms: [Room, number][]
  /** So many copies can share a number, and no more. */
  shared: number
  woven?: GPUBuffer
}
type Place = {
  stage: number
  offset: number
  stride: number
  count: number
  rows: number
  columns: number
}
type Location = { program: Program; places: Place[]; picture?: string; whole: boolean }
/** A picture that a program reads: its name there, and what kind it has to be. */
type Wanted = {
  name: string
  binding: number
  type: string
  kind: Kind
  shadow: boolean
  unsigned: boolean
}
type Program = {
  id: number
  shaders: Shader[]
  asked: Map<string, number>
  about?: Reflection
  /** What it was written as: corners, then dots. */
  sources: Text[]
  /** Which pictures its dots write to. */
  writes: Set<number>
  stages: Map<string, Code>
  data: { f: Float32Array; i: Int32Array; b: Uint8Array; dirty: boolean }[]
  /** Where its numbers are in the ring, and how much room they may take. */
  at: Uint32Array
  need: number
  /** It may leave dots out by itself, or say how deep they are. */
  holes?: boolean
  /** Whether its small triangles may be finished at their corners. */
  parts?: boolean
  /** Whether its first stage sees all that the second does, for that. */
  wide?: boolean
  /** Where a dot lies in the picture, if its dots ask, and for which part it was said. */
  dots?: Location
  view?: unknown
  pictures?: Wanted[]
  units: Map<string, number>
  active: { name: string; size: number; type: number }[]
  locations: Map<string, Location>
  points: number[]
  ways: Way
  bounds: number
  numbers?: GPUBindGroupLayout
  failed?: string
}
type Shader = { type: number; text: Text }
const noText: Text = { read: () => '' }

const C: Any = {}
if (typeof WebGL2RenderingContext !== 'undefined')
  for (const k in WebGL2RenderingContext)
    if (typeof (WebGL2RenderingContext as Any)[k] === 'number') C[k] = (WebGL2RenderingContext as Any)[k]

const formats: Record<string, GPUTextureFormat> = {
  R8: 'r8unorm',
  RG8: 'rg8unorm',
  RGB8: 'rgba8unorm',
  RGBA8: 'rgba8unorm',
  RGB: 'rgba8unorm',
  RGBA: 'rgba8unorm',
  RED: 'r8unorm',
  RG: 'rg8unorm',
  SRGB8: 'rgba8unorm-srgb',
  SRGB8_ALPHA8: 'rgba8unorm-srgb',
  R16F: 'r16float',
  RG16F: 'rg16float',
  RGB16F: 'rgba16float',
  RGBA16F: 'rgba16float',
  R32F: 'r32float',
  RG32F: 'rg32float',
  RGB32F: 'rgba32float',
  RGBA32F: 'rgba32float',
  R11F_G11F_B10F: 'rg11b10ufloat',
  RGB9_E5: 'rgb9e5ufloat',
  RGB10_A2: 'rgb10a2unorm',
  R8UI: 'r8uint',
  RG8UI: 'rg8uint',
  RGBA8UI: 'rgba8uint',
  R16UI: 'r16uint',
  RG16UI: 'rg16uint',
  RGBA16UI: 'rgba16uint',
  R32UI: 'r32uint',
  RG32UI: 'rg32uint',
  RGBA32UI: 'rgba32uint',
  R32I: 'r32sint',
  RGBA32I: 'rgba32sint',
  DEPTH_COMPONENT: 'depth32float',
  DEPTH_COMPONENT16: 'depth16unorm',
  DEPTH_COMPONENT24: 'depth32float',
  DEPTH_COMPONENT32F: 'depth32float',
  DEPTH24_STENCIL8: 'depth24plus-stencil8',
  DEPTH32F_STENCIL8: 'depth24plus-stencil8',
  DEPTH_STENCIL: 'depth24plus-stencil8',
}
const channels = (format: GPUTextureFormat) =>
  /^(rgba|bgra)/.test(format) ? 4 : /^rg\d+[a-z]/.test(format) && !/^rg11/.test(format) ? 2 : 1
// Asked for every picture of every draw, so each kind is looked at once.
const kinds = new Map<GPUTextureFormat, { depth: boolean; unsigned: boolean }>()
function made(format: GPUTextureFormat) {
  let kind = kinds.get(format)
  if (!kind)
    kinds.set(format, (kind = { depth: format.startsWith('depth'), unsigned: /uint/.test(format) }))
  return kind
}
const isDepth = (format: GPUTextureFormat) => made(format).depth
/** A picture of whole numbers is only ever fetched dot by dot, so it needs no sampler, and there are few. */
const wholeNumbers = (type: string) => /^[iu]sampler/.test(type)
const texelBytes = (format: GPUTextureFormat) =>
  /^(rg11|rgb)/.test(format) && !/^rgba/.test(format)
    ? 4
    : (channels(format) * +(format.match(/\d+/)?.[0] ?? 32)) / 8

/** Lays attributes side by side, see `weave`. */
export const weaving = {
  code: /* wgsl */ `struct U{offset:u32,stride:u32,bytes:u32,wide:u32,to:u32,at:u32,count:u32,none:u32};
  @group(0) @binding(0) var<storage,read> a:array<u32>;@group(0) @binding(1) var<storage,read_write> b:array<u32>;@group(0) @binding(2) var<uniform> u:U;
  fn at(i:u32)->u32{return (a[i/4u]>>(8u*(i%4u)))&255u;}
  @compute @workgroup_size(64) fn main(@builtin(global_invocation_id) g:vec3u){let k=g.x+g.y*4194240u;let w=u.wide/4u;let v=k/w;if(v>=u.count){return;}let c=k%w;let o=u.offset+v*u.stride+4u*c;var r=0u;for(var i=0u;i<4u;i++){if(4u*c+i<u.bytes){r|=at(o+i)<<(8u*i);}}b[(v*u.to+u.at)/4u+c]=r;}`,
}

export async function glOver(
  canvas: HTMLCanvasElement,
  compile: Compile,
  {
    say = console.warn,
    show = true,
    known,
    worthCorners = 25000,
    small = true,
  }: {
    say?: (text: string) => void
    show?: boolean
    /** What the card can make already, with the text of a shader by its name (ahead.ts). */
    known?: { ways: Ways; text: (name: string) => string | undefined }
    /** From how many triangles on a finish gets a second program for its small ones (corners.ts). */
    worthCorners?: number
    /**
     * Whether finishes get such second programs at all. Where the light is cheap at a dot they save nothing:
     * each is one way more to make, and one draw more for every group of its finish, which is mostly empty.
     */
    small?: boolean
  } = {},
) {
  // Lists of numbers lie in a block as src/marquetry/glsl.ts counts on.
  if (!navigator.gpu?.wgslLanguageFeatures.has('uniform_buffer_standard_layout')) throw Error(noWebGPU)
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })
  if (!adapter) throw Error(noCard)
  const features = (
    [
      'float32-filterable',
      'float32-blendable',
      'rg11b10ufloat-renderable',
      'texture-compression-bc',
      'primitive-index',
    ] as GPUFeatureName[]
  ).filter((f) => adapter.features.has(f))
  const limits: Record<string, number> = {}
  for (const k of [
    'maxTextureDimension2D',
    'maxTextureArrayLayers',
    'maxBufferSize',
    'maxStorageBufferBindingSize',
    'maxSampledTexturesPerShaderStage',
    'maxSamplersPerShaderStage',
    'maxVertexBuffers',
    'maxVertexAttributes',
    'maxInterStageShaderVariables',
    'maxUniformBufferBindingSize',
    'maxStorageBuffersPerShaderStage',
  ] as const)
    limits[k] = adapter.limits[k]
  // A Mac has no more. Machines that have would draw what is refused there.
  limits.maxSamplersPerShaderStage = 16
  const device = await adapter
    .requestDevice({ requiredFeatures: features, requiredLimits: limits })
    .catch((cause) => {
      throw Error(noCard, { cause })
    })
  const way = patient(device)
  const { queue } = device
  const told = new Set<string>()
  const once = (text: string) => {
    if (!told.has(text) && told.add(text).size < 60) say(text)
  }
  void device.lost.then((e) => {
    say('The card was lost: ' + e.message)
    if (e.reason !== 'destroyed') canvas.dispatchEvent(new Event('webglcontextlost'))
  })
  device.addEventListener('uncapturederror', (e) => once((e as GPUUncapturedErrorEvent).error.message))
  const makes = bench(device, once)
  const texts = shelfOfTexts()
  const { shader, group: groupLayout, layout: pipelineLayout } = makes
  const prepared = known ? makes.ahead(known.ways, known.text) : Promise.resolve()
  const has = (f: string) => device.features.has(f as GPUFeatureName)
  // Software cannot always put its picture on the page. `read` works without.
  const shows = show ? canvas.getContext('webgpu')! : undefined
  const shown = navigator.gpu.getPreferredCanvasFormat()
  shows?.configure({ device, format: shown, alphaMode: 'opaque' })

  let ids = 0,
    epoch = 1,
    encoder: GPUCommandEncoder | undefined,
    pass: GPURenderPassEncoder | undefined,
    passOf: Frame | undefined,
    passMean: Side | undefined
  const doomed: { destroy(): void }[] = []
  const later: (() => void)[] = []
  // What the card has to do before the present work, and whether that is a part of its own (patient.ts).
  const ahead: GPUCommandBuffer[] = []
  let apart = false
  // Whether the page itself is shown what was drawn for it.
  let withheld = false
  const count = {
    draws: 0,
    passes: 0,
    submits: 0,
    pipelines: 0,
    groups: 0,
    waited: 0,
    /** Groups of pictures that are kept for the next time. */
    kept: () => [...programs].reduce((sum, { bounds }) => sum + bounds, 0),
  }

  // Numbers for the programs, one after another in one buffer. The card can't write into a buffer
  // while dots are still finished with what it holds, and all that comes after waits as well. With
  // one buffer no picture could begin before the last one was through. So each goes into a buffer
  // that the card is done with.
  const ringSize = 8 << 20,
    ring = new Uint8Array(ringSize)
  type Ring = { gpu: GPUBuffer; free: boolean; groups: WeakMap<Program, GPUBindGroup> }
  const rings: Ring[] = []
  const mostRings = 8
  let ringAt = 0,
    // How much of it is on the card already.
    ringSent = 0,
    ringNow: Ring | undefined
  /** The buffer that this work's numbers go into. */
  function ringOf() {
    if (ringNow) return ringNow
    let at = probe?.waits ? rings.length - 1 : rings.findIndex(({ free }) => free)
    if (at < 0 && rings.length < mostRings)
      at =
        rings.push({
          gpu: device.createBuffer({
            size: ringSize,
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
          }),
          free: true,
          groups: new WeakMap(),
        }) - 1
    // The first in the row has waited longest.
    const [one] = rings.splice(Math.max(0, at), 1)
    rings.push(one)
    return (ringNow = one)
  }
  /** Goes up when something that was drawn with may be gone. */
  let renewed = 0
  const programs = new Set<Program>()

  const questions = 1024
  const asks = device.createQuerySet({ type: 'occlusion', count: questions })
  const answers = device.createBuffer({
    size: questions * 8,
    usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC,
  })
  // A question can be open while its pass has to end, for a picture that loads meanwhile.
  // It then goes on in the next pass, and the answer is yes if any part says yes.
  type Question = { ready: boolean; result: boolean; ended: boolean; parts: number }
  let asked: Question[] = [],
    asking: Question | undefined,
    // Whether the open pass is counting for it.
    counting = false
  const ask = (pass: GPURenderPassEncoder) => {
    if (!asking || counting) return
    pass.beginOcclusionQuery(asked.length)
    asked.push(asking)
    asking.parts++
    counting = true
  }
  const settle = (q: Question) => {
    if (q.ended && !q.parts) q.ready = true
  }

  const begin = () => {
    if (!encoder) {
      encoder = device.createCommandEncoder()
      void Promise.resolve().then(present)
    }
    return encoder
  }
  const endPass = () => {
    if (!pass) return
    if (counting) pass.endOcclusionQuery()
    counting = false
    pass.end()
    pass = passOf = passMean = undefined
  }
  /** Something drawn into `f` reads this picture. */
  function readsInto(f: Frame, p: Picture) {
    const { meanOf } = p
    if (!meanOf || meanOf.apart || !f.color.some((c) => c?.picture === meanOf)) return
    if (passMean?.picture === p) endPass()
    meanOf.apart = true
  }
  /** The numbers that were written for draws since this was last asked. */
  function sendRing() {
    if (ringNow && ringAt > ringSent)
      queue.writeBuffer(ringNow.gpu, ringSent, ring, ringSent, ringAt - ringSent)
    ringSent = ringAt
  }
  /**
   * What is ahead goes off now, each by itself. The browser turns all that it is handed into the card's own
   * commands first, which takes it milliseconds for the many draws of a picture, and the card had nothing to do
   * meanwhile. Now it has: a picture's first steps are its longest and have the fewest commands.
   */
  function sendAhead() {
    if (apart || probe?.together) return
    sendRing()
    for (const one of ahead.splice(0)) queue.submit([one])
  }
  function submit() {
    settleClears()
    endPass()
    if (!encoder) return
    if (asked.length) {
      const list = asked
      asked = []
      encoder.resolveQuerySet(asks, 0, list.length, answers, 0)
      const back = stock.buffer(list.length * 8, GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ)
      encoder.copyBufferToBuffer(answers, 0, back, 0, list.length * 8)
      later.push(() =>
        back.mapAsync(GPUMapMode.READ).then(() => {
          const got = new BigUint64Array(back.getMappedRange())
          list.forEach((q, i) => {
            if (got[i] > 0n) q.result = true
            q.parts--
            settle(q)
          })
          back.unmap()
          stock.give(back)
        }),
      )
    }
    const from = ringNow
    sendRing()
    if (apart && ahead.length) {
      queue.submit(ahead.splice(0))
      way.part()
    }
    queue.submit([...ahead.splice(0), encoder.finish()])
    if (from) {
      from.free = false
      void queue.onSubmittedWorkDone().then(() => (from.free = true))
    }
    ringNow = undefined
    count.submits++
    encoder = undefined
    ringAt = ringSent = 0
    epoch++
    for (const p of programs) for (const d of p.data) d.dirty = true
    for (const d of doomed.splice(0)) d.destroy()
    for (const f of later.splice(0)) f()
    if (outgoing.length && epoch - outgoing[0].since > lingers) letGo()
  }
  // Since when something has been behind, and whether what is done now goes past it.
  let trailing = 0,
    early = false
  /** What is drawn in here goes behind the next that `first` brings, as only the end of the picture needs it. */
  function trails(go: () => void) {
    if (apart) return go()
    if (probe?.inRow) {
      go()
      // Otherwise it stays here until the view has been chosen for.
      return probe.inRow === 'sooner' ? submit() : undefined
    }
    submit()
    trailing = epoch
    way.behind(() => {
      go()
      submit()
    })
  }
  /** What is asked of the card in here goes past all that is behind, if anything is. */
  function first(go: () => void) {
    if (early || !way.overtakes()) return go()
    way.behind(submit)
    early = true
    try {
      way.first(() => {
        go()
        submit()
      })
    } finally {
      early = false
    }
  }
  /** What is written and asked in here can wait for what is behind, and lets nothing go before its time. */
  const whenever = (go: () => void) => (early || !way.overtakes() ? go() : way.behind(go))
  const drop = (thing?: { destroy(): void }) =>
    void (thing && (encoder || ahead.length ? doomed.push(thing) : thing.destroy()))
  const stock = stockOf(device, drop)

  // ---------------------------------------------------------------- pictures
  const pictureOf = (kind: Kind): Picture => ({
    id: ++ids,
    kind,
    format: 'rgba8unorm',
    w: 0,
    h: 0,
    d: 1,
    levels: 1,
    samples: 1,
    used: 0,
    told: 0,
    wrote: 0,
    set: {
      [C.TEXTURE_MIN_FILTER]: C.NEAREST_MIPMAP_LINEAR,
      [C.TEXTURE_MAG_FILTER]: C.LINEAR,
      [C.TEXTURE_WRAP_S]: C.REPEAT,
      [C.TEXTURE_WRAP_T]: C.REPEAT,
      [C.TEXTURE_WRAP_R]: C.REPEAT,
      [C.TEXTURE_COMPARE_MODE]: C.NONE,
      [C.TEXTURE_COMPARE_FUNC]: C.LEQUAL,
      [C.TEXTURE_BASE_LEVEL]: 0,
      [C.TEXTURE_MAX_LEVEL]: 1000,
      [C.TEXTURE_MIN_LOD]: -1000,
      [C.TEXTURE_MAX_LOD]: 1000,
    },
    views: new Map(),
    reads: [],
    known: [],
  })
  // Numbers of reads that are no more. Programs keep a group of pictures for each choice they
  // met, and those with such a picture are let go (`forget`).
  let gone = new Set<number>()
  // Old storage of pictures that written-down draws may still read, the oldest first, and the numbers of those
  // reads. It stays for so many turns of the card: a frame has a few, and every draw has its own turn within 72
  // frames (`parts` in again.ts).
  const outgoing: { p: Picture; gpu: GPUTexture; since: number; reads: number[] }[] = []
  const staying = new Set<number>()
  const lingers = 600
  function letGo() {
    while (outgoing.length && epoch - outgoing[0].since > lingers) {
      const { gpu, reads } = outgoing.shift()!
      for (const id of reads) staying.delete(id)
      drop(gpu)
      packs.old--
    }
    // Whoever still has one of them finds out before the next play.
    renewed++
  }
  // What is on the card for a picture is another thing from now on.
  function renew(p: Picture) {
    // What is written into it shows at once, also where its old storage is still read.
    for (const one of outgoing) if (one.p === p) for (const id of one.reads) staying.delete(id)
    for (const { id } of p.known) gone.add(id)
    p.views.clear()
    p.reads = []
    p.known = []
    if (p.listed) renewed++
    p.id = ++ids
  }
  const renderable = (f: GPUTextureFormat) =>
    !/snorm|rgb9|^bc/.test(f) && (f !== 'rg11b10ufloat' || has('rg11b10ufloat-renderable'))
  function allot(
    p: Picture,
    format: GPUTextureFormat,
    w: number,
    h: number,
    d: number,
    levels: number,
    samples = 1,
    /** Whether programs draw into it, so that one from the stock will do. */
    drawn = false,
  ) {
    // WebGL lets a count be a fraction.
    levels = Math.floor(levels)
    leave(p)
    Object.assign(p, { format, w, h, d, levels, samples })
    wrote(p)
    if (/^rgba8unorm/.test(format)) loose.add(p)
    renew(p)
    const usage =
      GPUTextureUsage.TEXTURE_BINDING |
      (samples === 1 ? GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC : 0) |
      (renderable(format) ? GPUTextureUsage.RENDER_ATTACHMENT : 0) |
      // The card lays shapes out in it by itself (packed.ts).
      (format === 'rgba32uint' && samples === 1 && p.kind === '2d' ? GPUTextureUsage.STORAGE_BINDING : 0)
    p.stale = false
    if (drawn && p.kind === '2d' && d === 1 && levels === 1 && renderable(format)) {
      const { thing, used } = stock.texture(format, Math.max(1, w), Math.max(1, h), samples, usage)
      p.gpu = thing
      // A new picture is empty, and so has this one to be. Nothing reads one of several samples
      // before it is drawn into, so that can wait until then.
      if (used && samples > 1) p.stale = true
      else if (used) empty(p)
      return
    }
    p.gpu = device.createTexture({
      size: [Math.max(1, w), Math.max(1, h), Math.max(1, d)],
      format,
      mipLevelCount: levels,
      sampleCount: samples,
      dimension: p.kind === '3d' ? '3d' : '2d',
      usage,
    })
  }
  /** The picture lets go of what it is on the card. Another one may have it at once. */
  function leave(p: Picture) {
    if (p.gpu) stock.give(p.gpu)
    p.gpu = undefined
  }
  function empty(p: Picture) {
    endPass()
    const view = p.gpu!.createView()
    const flat = isDepth(p.format)
    begin()
      .beginRenderPass({
        colorAttachments: flat ? [] : [{ view, loadOp: 'clear', storeOp: 'store' }],
        ...(flat
          ? {
              depthStencilAttachment: {
                view,
                depthLoadOp: 'clear',
                depthClearValue: 0,
                depthStoreOp: 'store',
                ...(p.format.includes('stencil')
                  ? { stencilLoadOp: 'clear', stencilStoreOp: 'store' }
                  : {}),
              },
            }
          : {}),
      } as GPURenderPassDescriptor)
      .end()
  }
  const formatOf = (name: number, type?: number): GPUTextureFormat => {
    if (type === C.FLOAT) {
      if (name === C.RGBA) return 'rgba32float'
      if (name === C.RED) return 'r32float'
    }
    if (type === C.HALF_FLOAT && name === C.RGBA) return 'rgba16float'
    for (const k in formats) if (C[k] === name) return formats[k]
    throw Error('No WebGPU format for ' + name)
  }
  const sideView = ({ picture: p, level, layer }: Side) => {
    if (level >= p.levels)
      once(`Step ${level} of ${p.levels}, ${p.w} by ${p.h} ${p.format} ${new Error().stack}`)
    const key = `side ${level} ${layer}`
    let v = p.views.get(key)
    if (!v)
      p.views.set(
        key,
        (v = p.gpu!.createView({
          dimension: '2d',
          baseMipLevel: level,
          mipLevelCount: 1,
          baseArrayLayer: layer,
          arrayLayerCount: 1,
        })),
      )
    return v
  }
  const wrap = (n: number): GPUAddressMode =>
    n === C.REPEAT ? 'repeat' : n === C.MIRRORED_REPEAT ? 'mirror-repeat' : 'clamp-to-edge'
  const mipped = (n: number) => n !== C.NEAREST && n !== C.LINEAR
  // Depth that no program reads is kept the other way round, near at 1 and far at 0. A
  // fraction is finest near 0, which makes up for how a camera crowds what is far away: with
  // the nearest thing at 12 cm, steps are 2 cm at 200 m in WebGL and far below 1 mm here.
  // So a pane just before a wall stays there. The stages do it themselves, see `turned` in
  // glsl.ts, and a copy that a program may read is turned back.
  function hold(p: Picture, format: GPUTextureFormat, w: number, h: number, samples = 1) {
    p.target = true
    allot(p, format, w, h, 1, 1, samples, true)
    p.turned = format === 'depth32float'
  }
  const turned = (f: Frame) => !!f.depth?.picture.turned
  const around: Partial<Record<GPUCompareFunction, GPUCompareFunction>> = {
    less: 'greater',
    'less-equal': 'greater-equal',
    greater: 'less',
    'greater-equal': 'less-equal',
  }
  const compares = (n: number): GPUCompareFunction =>
    (
      [
        'never',
        'less',
        'equal',
        'less-equal',
        'greater',
        'not-equal',
        'greater-equal',
        'always',
      ] as const
    )[n - C.NEVER]
  const samplers = new Map<string, { id: number; gpu: GPUSampler }>()
  function samplerOf(p: Picture, compare: boolean, rough: boolean) {
    const s = p.set,
      min = s[C.TEXTURE_MIN_FILTER],
      soft =
        !rough &&
        (min === C.LINEAR || min === C.LINEAR_MIPMAP_LINEAR || min === C.LINEAR_MIPMAP_NEAREST),
      mag = !rough && s[C.TEXTURE_MAG_FILTER] === C.LINEAR,
      between = !rough && (min === C.LINEAR_MIPMAP_LINEAR || min === C.NEAREST_MIPMAP_LINEAR),
      most = soft && mag && between && !compare ? Math.max(1, s[0x84fe] ?? 1) : 1,
      low = mipped(min) ? Math.max(0, s[C.TEXTURE_MIN_LOD]) : 0,
      // A view without steps still tells nearer from farther, for the two filters.
      high = mipped(min) ? Math.max(low, Math.min(32, s[C.TEXTURE_MAX_LOD])) : 0.25
    const sides = [s[C.TEXTURE_WRAP_S], s[C.TEXTURE_WRAP_T], s[C.TEXTURE_WRAP_R]]
    const key = [soft, mag, between, most, low, high, sides, compare && s[C.TEXTURE_COMPARE_FUNC]].join()
    let found = samplers.get(key)
    if (!found) {
      const gpu = device.createSampler({
        minFilter: soft ? 'linear' : 'nearest',
        magFilter: mag ? 'linear' : 'nearest',
        mipmapFilter: between ? 'linear' : 'nearest',
        addressModeU: wrap(sides[0]),
        addressModeV: wrap(sides[1]),
        addressModeW: wrap(sides[2]),
        maxAnisotropy: most,
        lodMinClamp: low,
        lodMaxClamp: high,
        ...(compare ? { compare: compares(s[C.TEXTURE_COMPARE_FUNC]) } : {}),
      })
      samplers.set(key, (found = { id: ++ids, gpu }))
    }
    return found
  }

  // The squares of how far a sample reaches when a picture is laid out larger, in its own dots, and
  // how much more along a clean edge. Few samples make a dot sharp and rough. Pictures before this one
  // smooth it (renderer/steady.ts), so they may be few.
  const samplesReach = 0.3,
    alongEdges = 0.5
  // Small programs of our own: copying, halving, resolving and clearing.
  const helpers = new Map<string, GPURenderPipeline>()
  const whole = `struct V{@builtin(position) p:vec4f,@location(0) uv:vec2f};
    @vertex fn v(@builtin(vertex_index) i:u32)->V{let q=vec2f(f32((i<<1u)&2u),f32(i&2u));return V(vec4f(q*2.-1.,0.,1.),vec2f(q.x,1.-q.y));}`
  const helper = (key: string, fragment: string, more: Partial<GPURenderPipelineDescriptor>) => {
    let made = helpers.get(key)
    if (!made) {
      const module = device.createShaderModule({ code: whole + fragment })
      const { targets } = more.fragment as { targets?: GPUColorTargetState[] } & GPUFragmentState
      made = device.createRenderPipeline({
        layout: 'auto',
        ...more,
        vertex: { module },
        fragment: { module, targets: targets ?? [] },
      })
      helpers.set(key, made)
    }
    return made
  }
  const smooth = device.createSampler({ minFilter: 'linear', magFilter: 'linear' }),
    sharp = device.createSampler()
  // Draws one picture into a rectangle of another; `from` and `to` are x, y, w, h.
  function paint(from: Side, a: number[], to: Side, b: number[], soft: boolean) {
    const format = to.picture.format
    const kind =
      /float32|32float/.test(from.picture.format) && !has('float32-filterable') ? 'load' : 'soft'
    const pipeline = helper(
      `paint ${format} ${kind}`,
      `@group(0) @binding(0) var t:texture_2d<f32>;@group(0) @binding(1) var s:sampler;@group(0) @binding(2) var<uniform> r:vec4f;
      @fragment fn f(i:V)->@location(0) vec4f{let uv=vec2f(i.uv.x,i.uv.y)*r.zw+r.xy;return ${kind === 'soft' ? 'textureSampleLevel(t,s,uv,0.)' : 'textureLoad(t,vec2i(uv*vec2f(textureDimensions(t))),0)'};}`,
      { fragment: { targets: [{ format }] } as Any },
    )
    const w = Math.max(1, from.picture.w >> from.level),
      h = Math.max(1, from.picture.h >> from.level)
    const uniform = device.createBuffer({
      size: 16,
      usage: GPUBufferUsage.UNIFORM,
      mappedAtCreation: true,
    })
    new Float32Array(uniform.getMappedRange()).set([a[0] / w, a[1] / h, a[2] / w, a[3] / h])
    uniform.unmap()
    // What is covered whole need not be fetched first.
    const whole =
      !b[0] &&
      !b[1] &&
      b[2] >= Math.max(1, to.picture.w >> to.level) &&
      b[3] >= Math.max(1, to.picture.h >> to.level)
    const p = begin().beginRenderPass({
      colorAttachments: [{ view: sideView(to), loadOp: whole ? 'clear' : 'load', storeOp: 'store' }],
    })
    p.setPipeline(pipeline)
    p.setBindGroup(
      0,
      device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: sideView(from) },
          ...(kind === 'soft' ? [{ binding: 1, resource: soft ? smooth : sharp }] : []),
          { binding: 2, resource: { buffer: uniform } },
        ],
      }),
    )
    p.setViewport(b[0], b[1], b[2], b[3], 0, 1)
    p.draw(3)
    p.end()
    doomed.push(uniform)
    from.picture.used = to.picture.used = epoch
  }
  /**
   * Lays a picture of several samples a dot out over a larger one, which WebGL can't. The samples
   * lie closer together than the dots they belong to, so what they saw apart stays apart: an edge
   * is as fine as in a picture that was drawn that large. The samples never lie evenly round a place, so
   * along a clean edge those farther off count too, or it would be dotted. Which way an edge runs is
   * told by the mean of each dot, which has to be there already. The last channel tells how near the
   * nearest sample lies, from 1 down.
   *
   * A picture of ten bits holds the root of each colour, pressed below 1 by its brightness (`squeeze` in
   * renderer/steady.ts), and rounds how near by chance, so that it is right on the whole.
   */
  function stretch(from: Side, mean: Side, to: Side, size: number[]) {
    const format = to.picture.format
    const lean = format === 'rgb10a2unorm'
    const told = lean
      ? `vec4f(sqrt(c/(1.+dot(c,vec3f(.2126,.7152,.0722)))),floor(a*3.+fract(52.9829189*fract(dot(i.p.xy,vec2f(.06711056,.00583715)))))/3.)`
      : 'vec4f(c,a)'
    const pipeline = helper(
      `stretch ${format}`,
      `@group(0) @binding(0) var t:texture_multisampled_2d<f32>;@group(0) @binding(1) var<uniform> r:vec4f;@group(0) @binding(2) var means:texture_2d<f32>;
      // Where the four samples of a dot lie, as WebGPU has it.
      const places=array(vec2f(.375,.125),vec2f(.875,.375),vec2f(.125,.625),vec2f(.625,.875));
      fn tell(i:V,c:vec3f,a:f32)->vec4f{return ${told};}
      @fragment fn f(i:V)->@location(0) vec4f{
        let size=vec2f(textureDimensions(t));let p=i.p.xy*size/r.xy;
        // The slope of the light over five dots, and how much they differ.
        let last=vec2i(size)-1;let own=vec2i(p);
        var lean=vec2f(0.);var sum=0.;var square=0.;
        let ways=array(vec2i(0),vec2i(1,0),vec2i(-1,0),vec2i(0,1),vec2i(0,-1));
        for(var k=0;k<5;k++){
          let l=dot(textureLoad(means,clamp(own+ways[k],vec2i(0),last),0).rgb,vec3f(.2126,.7152,.0722));
          let light=l/(1.+l);
          lean+=light*vec2f(ways[k]);sum+=light;square+=light*light;
        }
        let differ=square-sum*sum/5.;
        // Plain sky or wall: the samples have nothing to add.
        if(differ<1e-7){return tell(i,textureLoad(means,clamp(own,vec2i(0),last),0).rgb,1.);}
        // On a clean edge the slope tells most of it, among leaves next to nothing.
        let clean=smoothstep(.5,.75,dot(lean,lean)/(2.*max(differ,1e-6)));
        let across=lean/max(length(lean),1e-6);
        // How much less a sample counts for each way it is off.
        let along=1./(${samplesReach}+${alongEdges}*clean);
        let more=1./${samplesReach}-along;
        let first=vec2i(floor(p-.5));
        var all=vec4f(0.);var best=9.;let scale=r.x/size.x;
        for(var y=0;y<2;y++){for(var x=0;x<2;x++){
          let one=first+vec2i(x,y);let from_=vec2f(one)-p;let at=clamp(one,vec2i(0),last);
          for(var k=0;k<4;k++){
            let off=from_+places[k];let far=dot(off,across);
            let near=1.-dot(off,off)*along-far*far*more;best=min(best,dot(off,off));
            if(near>0.){all+=vec4f(textureLoad(t,at,k).rgb,1.)*near*near;}
          }
        }}
        return tell(i,all.rgb/max(all.a,1e-6),exp(-2.*best*scale*scale));
      }`,
      { fragment: { targets: [{ format }] } as Any },
    )
    const uniform = device.createBuffer({
      size: 16,
      usage: GPUBufferUsage.UNIFORM,
      mappedAtCreation: true,
    })
    new Float32Array(uniform.getMappedRange()).set(size)
    uniform.unmap()
    const p = begin().beginRenderPass({
      colorAttachments: [{ view: sideView(to), loadOp: 'clear', storeOp: 'store' }],
    })
    p.setPipeline(pipeline)
    p.setBindGroup(
      0,
      device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: sideView(from) },
          { binding: 1, resource: { buffer: uniform } },
          { binding: 2, resource: sideView(mean) },
        ],
      }),
    )
    p.draw(3)
    p.end()
    doomed.push(uniform)
    from.picture.used = to.picture.used = epoch
  }
  // Pictures of four bytes a dot, which may be packed once nobody changes them any more.
  const loose = new Set<Picture>()
  const wrote = (p: Picture) => {
    p.told++
    p.wrote = epoch
  }
  /** Before a picture is written: unpack it if it was packed. */
  function open(p: Picture) {
    wrote(p)
    if (!p.format.startsWith('bc')) return
    rest()
    const packed = { ...p, views: new Map(), reads: [], known: [] }
    p.gpu = undefined
    const format = p.format.endsWith('srgb') ? 'rgba8unorm-srgb' : 'rgba8unorm'
    allot(p, format, p.w, p.h, p.d, p.levels)
    for (let layer = 0; layer < p.d; layer++)
      for (let level = 0; level < p.levels; level++) {
        const box = [0, 0, Math.max(1, p.w >> level), Math.max(1, p.h >> level)]
        paint({ picture: packed, level, layer }, box, { picture: p, level, layer }, box, false)
      }
    doomed.push(packed.gpu!)
  }
  const pack = has('texture-compression-bc') ? blockPacker(device) : undefined
  const packs = {
    pictures: 0,
    bytes: 0,
    saved: 0,
    left: 0,
    tried: 0,
    old: 0,
    refused: [] as (Off & Size)[],
  }
  type Size = { w: number; h: number; d: number }
  // Off by one step of 255 on average, in one of the three colours: 46 dB.
  // Slopes for the light may be off by more. Blocks of them are only far off where the slope
  // changes from dot to dot, and there nobody sees it: reliefs with a mean of 45 looked the same
  // under raking light, three times enlarged. Where a slope is smooth it stays within half a step.
  const fine = ({ mean, far }: Off, slopes: boolean) =>
    slopes ? mean <= 30 && far <= 0.12 : mean <= 5 && far <= 0.005
  // A sample of a picture says no only where the whole hardly could say yes.
  const hopeless = ({ mean, far }: Off, slopes: boolean) =>
    slopes ? mean > 40 || far > 0.16 : mean > 8 || far > 0.01
  // Who keeps packed pictures for the next visit.
  let keepsBlocks: KeepsBlocks | undefined
  let isSlopes: ((picture: WebGLTexture) => boolean) | undefined
  const slopes = (p: Picture) => !!isSlopes?.(p as WebGLTexture)
  let packing: { p: Picture; told: number; work: Packing; judged?: boolean } | undefined
  const weight = ({ w, h, d }: Size) => (w * h * d * 16) / 3
  const mayPack = (p: Picture, rested: number) =>
    p.gpu &&
    !p.target &&
    p.samples === 1 &&
    p.kind !== '3d' &&
    p.tried !== p.told &&
    (p.tries ?? 0) < 3 &&
    // What is written now will soon be written again.
    epoch - p.wrote > rested &&
    !(p.w % 4 || p.h % 4) &&
    p.w * p.h >= 128 * 128 &&
    p.levels === 1 + Math.floor(Math.log2(Math.max(p.w, p.h)))
  /**
   * The picture lies on the card in other storage from now on and looks the same. Draws that are written down
   * with the old one go on with it until their turn comes, or all groups with a picture that hangs in many
   * places would be written anew in one frame. Then it goes, also for whoever had no turn.
   */
  function swap(p: Picture, gpu: GPUTexture) {
    const before = renewed,
      old = p.gpu,
      reads = p.known.map(({ id }) => id)
    Object.assign(p, { gpu, format: gpu.format, w: gpu.width, h: gpu.height, levels: gpu.mipLevelCount })
    loose.delete(p)
    renew(p)
    if (!p.listed || !old) return drop(old)
    renewed = before
    for (const id of reads) staying.add(id)
    outgoing.push({ p, gpu: old, since: epoch, reads })
    packs.old++
  }
  /**
   * Pack about so many dots of pictures at rest, the largest first. They then take a quarter
   * of the room and look the same, or else they stay as they are. At rest is what nobody has
   * changed for `rested` turns of the card. True while some are left.
   */
  function packSome(dots: number, rested = 30) {
    if (!pack) return false
    if (!packing) {
      let best: Picture | undefined
      packs.left = 0
      for (const p of loose) {
        if (!p.gpu || !p.format.startsWith('rgba8unorm')) loose.delete(p)
        else if (mayPack(p, rested)) {
          packs.left++
          if (!best || weight(p) > weight(best)) best = p
        }
      }
      if (!best) {
        pack.rest()
        return false
      }
      best.tried = best.told
      best.tries = (best.tries ?? 0) + 1
      packing = { p: best, told: best.told, work: pack.start(best as Picture & { gpu: GPUTexture }) }
    }
    const { p, told, work } = packing
    const same = () => p.gpu && p.told === told
    if (!same()) {
      doomed.push({ destroy: work.end })
      begin()
      packing = undefined
      return true
    }
    rest()
    const all = work.step(begin(), dots, doomed)
    p.used = epoch
    if (!all) {
      if (!packing.judged && work.sampled()) {
        packing.judged = true
        const now = packing
        const off = work.judge(begin())
        later.push(
          () =>
            void off().then((off) => {
              if (packing !== now || !hopeless(off, slopes(p))) return
              packing = undefined
              packs.tried++
              packs.refused.push({ ...off, w: p.w, h: p.h, d: p.d })
              if (same()) keepsBlocks?.(p as WebGLTexture, p.w, p.h)
              drop({ destroy: work.end })
            }),
        )
      }
      return true
    }
    packing = undefined
    const off = work.judge(begin())
    later.push(
      () =>
        void off().then((off) => {
          packs.tried++
          if (!same()) return work.end()
          if (!fine(off, slopes(p))) {
            packs.refused.push({ ...off, w: p.w, h: p.h, d: p.d })
            if (same()) keepsBlocks?.(p as WebGLTexture, p.w, p.h)
            return work.end()
          }
          rest()
          if (p.kind === '2d' && p.d === 1)
            keepsBlocks?.(p as WebGLTexture, p.w, p.h, () => {
              const back = work.read(begin())
              return new Promise((done) => void later.push(() => done(back())))
            })
          const made = work.place(begin())
          packs.pictures++
          packs.bytes += weight(p) / 4
          packs.saved += (weight(p) * 3) / 4
          swap(p, made)
          doomed.push({ destroy: work.end })
        }),
    )
    return true
  }
  function copy(
    from: Side,
    x: number,
    y: number,
    to: Side,
    tx: number,
    ty: number,
    w: number,
    h: number,
  ) {
    const base = (f: string) => f.replace('-srgb', '')
    open(to.picture)
    if (base(from.picture.format) === base(to.picture.format) && from.picture !== to.picture) {
      begin().copyTextureToTexture(
        { texture: from.picture.gpu!, mipLevel: from.level, origin: [x, y, from.layer] },
        { texture: to.picture.gpu!, mipLevel: to.level, origin: [tx, ty, to.layer] },
        [w, h, 1],
      )
      from.picture.used = to.picture.used = epoch
    } else paint(from, [x, y, w, h], to, [tx, ty, w, h], false)
  }
  /** Makes room for the smaller steps of a picture that was made without. */
  function deepen(p: Picture) {
    const most = 1 + Math.floor(Math.log2(Math.max(p.w, p.h, 1)))
    if (p.levels > 1 || most === 1) return
    const old = p.gpu!
    rest()
    p.gpu = undefined
    allot(p, p.format, p.w, p.h, p.d, most)
    begin().copyTextureToTexture({ texture: old }, { texture: p.gpu! }, [p.w, p.h, p.d])
    p.used = epoch
    stock.give(old)
  }
  function halve(p: Picture) {
    if (!p.gpu) return
    open(p)
    deepen(p)
    if (p.kind === '3d' || !renderable(p.format) || /uint|sint/.test(p.format))
      return once('No smaller steps for ' + p.kind + ' ' + p.format)
    for (let layer = 0; layer < p.d; layer++)
      for (let level = 1; level < p.levels; level++) {
        const w = Math.max(1, p.w >> level),
          h = Math.max(1, p.h >> level)
        paint(
          { picture: p, level: level - 1, layer },
          [0, 0, Math.max(1, p.w >> (level - 1)), Math.max(1, p.h >> (level - 1))],
          { picture: p, level, layer },
          [0, 0, w, h],
          true,
        )
      }
  }

  // ---------------------------------------------------------------- state
  const ground: Frame = { color: [], draws: [true], read: C.COLOR_ATTACHMENT0 }
  const makeGround = () => {
    const w = canvas.width,
      h = canvas.height
    if (ground.color[0]?.picture.w === w && ground.color[0].picture.h === h) return
    const color = ground.color[0]?.picture ?? pictureOf('2d'),
      depth = ground.depth?.picture ?? pictureOf('2d')
    allot(color, 'rgba8unorm', w, h, 1, 1, 1, true)
    hold(depth, 'depth32float', w, h)
    ground.color = [{ picture: color, level: 0, layer: 0 }]
    ground.depth = { picture: depth, level: 0, layer: 0 }
  }
  // The page itself, for what is drawn right onto it.
  const sheet: Frame = {
    color: [{ picture: { ...pictureOf('2d'), format: shown }, level: 0, layer: 0 }],
    draws: [true],
    read: C.COLOR_ATTACHMENT0,
  }
  let keeps = false
  const sizeSheet = () => {
    const { picture } = sheet.color[0]!
    picture.w = canvas.width
    picture.h = canvas.height
    return picture
  }
  /** It is another one for each picture. */
  const takeSheet = () => {
    const p = sizeSheet()
    if (p.used === epoch) return
    p.views.clear()
    p.gpu = shows!.getCurrentTexture()
  }
  const newVertices = (): Vertices => ({
    id: ++ids,
    version: ++ids,
    fixed: new Map(),
    feeds: new Map(),
    at: Array.from({ length: 16 }, () => ({
      on: false,
      size: 4,
      type: C.FLOAT,
      normal: false,
      whole: false,
      stride: 0,
      offset: 0,
      divisor: 0,
    })),
  })
  const on = new Set<number>([C.DITHER])
  const s = {
    viewport: [0, 0, canvas.width, canvas.height],
    scissor: [0, 0, canvas.width, canvas.height],
    color: [0, 0, 0, 0],
    depth: 1,
    stencil: 0,
    mask: [true, true, true, true],
    depthMask: true,
    depthFunc: C.LESS as number,
    cull: C.BACK as number,
    front: C.CCW as number,
    blend: [C.ONE, C.ZERO, C.ONE, C.ZERO] as number[],
    equation: [C.FUNC_ADD, C.FUNC_ADD] as number[],
    constant: [0, 0, 0, 0],
    offset: [0, 0],
    stencilFunc: [C.ALWAYS, 0, 0xffffffff] as number[],
    stencilOp: [C.KEEP, C.KEEP, C.KEEP] as number[],
    stencilMask: 0xffffffff,
    draw: ground,
    read: ground,
    unit: 0,
    program: undefined as Program | undefined,
    vertices: newVertices(),
    store: {} as Record<number, Any>,
    buffers: new Map<number, Room>(),
    points: [] as ({ room: Room; offset: number; size?: number } | undefined)[],
    renderbuffer: undefined as Picture | undefined,
  }
  const plainVertices = s.vertices
  let changed = true
  const units: Record<string, Picture | undefined>[] = Array.from({ length: 64 }, () => ({}))
  const kinds: Record<number, Kind> = {
    [C.TEXTURE_2D]: '2d',
    [C.TEXTURE_2D_ARRAY]: '2d-array',
    [C.TEXTURE_CUBE_MAP]: 'cube',
    [C.TEXTURE_3D]: '3d',
  }
  const targetOf = (t: number): [Kind, number] =>
    t >= C.TEXTURE_CUBE_MAP_POSITIVE_X && t < C.TEXTURE_CUBE_MAP_POSITIVE_X + 6
      ? ['cube', t - C.TEXTURE_CUBE_MAP_POSITIVE_X]
      : [kinds[t], 0]
  const boundTo = (t: number) => units[s.unit][targetOf(t)[0]]

  const targetsOf = (f: Frame) => f.color.map((c, i) => (c && f.draws[i] !== false ? c : undefined))
  /**
   * Where the mean of the samples goes as soon as a pass is over. Whoever draws with several samples
   * asks for it right after (`blitFramebuffer`), and a pass of its own would take all of them up
   * and put them away once more. It is taken to be where it was last time, and only a flat picture
   * that has nothing else in it.
   */
  function meanFor(colors: (Side | undefined)[]) {
    const [from] = colors
    if (colors.length !== 1 || !from || from.picture.samples < 2 || from.picture.apart) return
    const { mean } = from.picture
    if (!mean || mean.level || mean.picture.kind !== '2d' || mean.picture.d > 1) return
    const { gpu, format, w, h } = mean.picture
    if (gpu && format === from.picture.format && w === from.picture.w && h === from.picture.h)
      return mean
  }
  function openPass(f: Frame) {
    if (pass && passOf === f && !f.clear) return pass
    endPass()
    if (f === ground) makeGround()
    if (f === sheet) takeSheet()
    const { clear } = f
    f.clear = undefined
    const colors = targetsOf(f)
    while (colors.length && !colors[colors.length - 1]) colors.pop()
    for (const c of [...colors, f.depth]) if (c) c.picture.used = epoch
    count.passes++
    const { depth } = f
    const mean = meanFor(colors)
    if (mean) mean.picture.used = epoch
    pass = begin().beginRenderPass({
      colorAttachments: colors.map((c, i) => {
        if (!c) return null
        const value = clear?.color[i]
        return {
          view: sideView(c),
          resolveTarget: mean && sideView(mean),
          loadOp: value || c.picture.stale ? 'clear' : 'load',
          clearValue: value,
          storeOp: 'store',
        }
      }),
      occlusionQuerySet: asks,
      ...(depth
        ? {
            depthStencilAttachment: {
              view: sideView(depth),
              depthLoadOp: clear?.depth !== undefined || depth.picture.stale ? 'clear' : 'load',
              // Empty is nought, whichever way round.
              depthClearValue:
                clear?.depth === undefined ? 0 : turned(f) ? 1 - clear.depth : clear.depth,
              depthStoreOp: 'store',
              ...(depth.picture.format.includes('stencil')
                ? {
                    stencilLoadOp: clear?.stencil !== undefined ? 'clear' : 'load',
                    stencilClearValue: clear?.stencil ?? 0,
                    stencilStoreOp: 'store',
                  }
                : {}),
            },
          }
        : {}),
    } as GPURenderPassDescriptor)
    for (const c of [...colors, depth]) if (c) c.picture.stale = false
    passOf = f
    passMean = mean
    set = {}
    return pass
  }
  // What the open pass was last told. Lists are compared as such: they are always
  // replaced and never changed.
  let set: {
    target?: number
    pipeline?: GPURenderPipeline
    view?: number[]
    scissor?: number[]
    index?: string
    vertex?: GPUBuffer[]
    offsets?: number[]
    numbers?: Program
    pictures?: GPUBindGroup
    constant?: number[]
    stencil?: number
    listed?: boolean
  } = {}
  const cleared = new Set<Frame>()
  function settleClears() {
    for (const f of cleared) if (f.clear) openPass(f)
    cleared.clear()
  }
  // Before a picture is read, written or let go, what was asked for so far must be in it.
  const rest = () => {
    settleClears()
    endPass()
  }
  const sizeOf = (f: Frame) => {
    if (f === ground) makeGround()
    if (f === sheet) sizeSheet()
    const side = f.color.find((c) => c) ?? f.depth
    return side
      ? [Math.max(1, side.picture.w >> side.level), Math.max(1, side.picture.h >> side.level)]
      : [1, 1]
  }
  const boxIn = ([x, y, w, h]: number[], [W, H]: number[]) => {
    const a = Math.min(W, Math.max(0, x)),
      b = Math.min(H, Math.max(0, y))
    return [a, b, Math.max(0, Math.min(W, x + w) - a), Math.max(0, Math.min(H, y + h) - b)]
  }

  /** Clears what may be written inside the scissor. With `only`, one of several pictures. */
  function clear(mask: number, value?: number[], only?: number, far = s.depth) {
    const f = s.draw,
      size = sizeOf(f),
      box = on.has(C.SCISSOR_TEST) ? boxIn(s.scissor, size) : [0, 0, ...size]
    const all = box[0] === 0 && box[1] === 0 && box[2] === size[0] && box[3] === size[1]
    const paints = !!(mask & C.COLOR_BUFFER_BIT) && s.mask.some((m) => m),
      deep = !!(mask & C.DEPTH_BUFFER_BIT) && s.depthMask && !!f.depth
    const stencil = !!(mask & C.STENCIL_BUFFER_BIT) && !!f.depth?.picture.format.includes('stencil')
    if (all && s.mask.every((m) => m)) {
      if (!paints && !deep && !stencil) return
      const c = f.clear ?? { color: [] }
      if (paints)
        f.color.forEach(
          (side, i) =>
            side &&
            f.draws[i] !== false &&
            (only === undefined || only === i) &&
            (c.color[i] = value ?? [...s.color]),
        )
      if (deep) c.depth = Math.min(1, Math.max(0, far))
      if (stencil) c.stencil = s.stencil
      if (pass && passOf === f) endPass()
      f.clear = c
      cleared.add(f)
      return
    }
    if (!box[2] || !box[3]) return
    const colors = targetsOf(f)
    const p = openPass(f)
    const samples = (f.color.find((c) => c) ?? f.depth)!.picture.samples
    const names = colors.map((c) => c?.picture.format)
    const writes = s.mask.reduce((n, m, i) => n + (m ? 1 << i : 0), 0)
    const written = (i: number) =>
      paints && f.draws[i] !== false && (only === undefined || only === i) ? writes : 0
    const kind = (n: string) => (/uint/.test(n) ? 'u32' : /sint/.test(n) ? 'i32' : 'f32')
    const outs = names.map((n, i) => (n ? `@location(${i}) c${i}:vec4<${kind(n)}>,` : '')).join('')
    const pipeline = helper(
      ['clear', names, f.depth?.picture.format, samples, names.map((_, i) => written(i)), deep].join(),
      `struct O{${outs}${f.depth ? '@builtin(frag_depth) d:f32' : ''}};@group(0) @binding(0) var<uniform> u:array<vec4f,2>;
      @fragment fn f(i:V)->O{var o:O;${names.map((n, i) => (n ? `o.c${i}=vec4<${kind(n)}>(u[0]);` : '')).join('')}${f.depth ? 'o.d=u[1].x;' : ''}return o;}`,
      {
        fragment: {
          targets: names.map((n, i) => (n ? { format: n, writeMask: written(i) } : null)),
        } as Any,
        multisample: { count: samples },
        depthStencil: f.depth
          ? { format: f.depth.picture.format, depthWriteEnabled: deep, depthCompare: 'always' }
          : undefined,
      },
    )
    const at = room(32)
    new Float32Array(ring.buffer, at, 8).set([...(value ?? s.color), turned(f) ? 1 - far : far, 0, 0, 0])
    p.setPipeline(pipeline)
    p.setBindGroup(
      0,
      device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: ringOf().gpu, offset: at, size: 32 } }],
      }),
    )
    p.setViewport(0, 0, size[0], size[1], 0, 1)
    p.setScissorRect(box[0], box[1], box[2], box[3])
    p.draw(3)
    set = {}
  }
  function room(size: number) {
    const at = ringAt
    if (at + size > ringSize) return -1
    ringAt = Math.ceil((at + size) / 256) * 256
    return at
  }

  // ---------------------------------------------------------------- programs
  const typeNames: Record<string, number> = {
    float: C.FLOAT,
    vec2: C.FLOAT_VEC2,
    vec3: C.FLOAT_VEC3,
    vec4: C.FLOAT_VEC4,
    int: C.INT,
    ivec2: C.INT_VEC2,
    ivec3: C.INT_VEC3,
    ivec4: C.INT_VEC4,
    uint: C.UNSIGNED_INT,
    uvec2: C.UNSIGNED_INT_VEC2,
    uvec3: C.UNSIGNED_INT_VEC3,
    uvec4: C.UNSIGNED_INT_VEC4,
    bool: C.BOOL,
    mat2: C.FLOAT_MAT2,
    mat3: C.FLOAT_MAT3,
    mat4: C.FLOAT_MAT4,
    sampler2D: C.SAMPLER_2D,
    sampler3D: C.SAMPLER_3D,
    samplerCube: C.SAMPLER_CUBE,
    sampler2DShadow: C.SAMPLER_2D_SHADOW,
    sampler2DArray: C.SAMPLER_2D_ARRAY,
    sampler2DArrayShadow: C.SAMPLER_2D_ARRAY_SHADOW,
    samplerCubeShadow: C.SAMPLER_CUBE_SHADOW,
    isampler2D: C.INT_SAMPLER_2D,
    usampler2D: C.UNSIGNED_INT_SAMPLER_2D,
    isampler2DArray: C.INT_SAMPLER_2D_ARRAY,
    usampler2DArray: C.UNSIGNED_INT_SAMPLER_2D_ARRAY,
    isampler3D: C.INT_SAMPLER_3D,
    usampler3D: C.UNSIGNED_INT_SAMPLER_3D,
  }
  const kindOfSampler = (t: string): Kind =>
    t.includes('Cube') ? 'cube' : t.includes('3D') ? '3d' : t.includes('Array') ? '2d-array' : '2d'
  // Whether what a stage does ever comes to this name.
  function reached(text: string) {
    const parts = new Map<string, string>()
    for (const part of text.split(/\n(?=(?:@\w+(?:\([^)]*\))?\s*)*fn )/).slice(1)) {
      const name = part.match(/fn (\w+)/)?.[1]
      if (name) parts.set(name, part)
    }
    const seen = new Set<string>(),
      next = ['main']
    while (next.length)
      for (const [word] of parts.get(next.pop()!)!.matchAll(/[A-Za-z_]\w*/g))
        if (!seen.has(word)) {
          seen.add(word)
          if (parts.has(word)) next.push(word)
        }
    return seen
  }
  // At its corners the first stage reads all of its pictures. A card takes 48 of them there or fewer, and
  // samplers for 16. What is only fetched dot by dot, as our own lists are, needs none.
  const canBeSmall = ({ small, pictures }: Reflection) =>
    small &&
    pictures.length <= limits.maxSampledTexturesPerShaderStage &&
    pictures.filter((x) => x.samples).length <= limits.maxSamplersPerShaderStage
  type Translated = { wgsl: string[]; reflection: Reflection; holes: boolean }
  function translate(vertex: string, fragment: string): Translated & { names: string[] } {
    const { stages, reflection } = toVulkan(vertex, fragment)
    // glslang tells only what is really used, as WebGL does.
    const wgsl = stages.map((text, i) => compile(text, stageNames[i]))
    const seen = wgsl.map(reached)
    for (const x of reflection.pictures) {
      const usedBy = (binding: number) =>
        wgsl.reduce((stages, text, i) => {
          const v = text.match(RegExp(`@group\\(1\\)\\s*@binding\\(${binding}\\)\\s*var\\s+(\\w+)`))?.[1]
          return v && seen[i].has(v) ? stages | (1 << i) : stages
        }, 0)
      x.stages = usedBy(x.binding)
      x.samples = wholeNumbers(x.type) ? 0 : usedBy(x.binding + 1)
    }
    reflection.pictures = reflection.pictures.filter((x) => x.stages)
    const holes = /\b(discard|gl_FragDepth)\b/.test(stages[1])
    return { wgsl, reflection, holes, names: stages.map((text, i) => nameOf(text, stageNames[i])) }
  }
  const stageNames = ['vertex', 'fragment'] as const
  function translated(vertex: string, fragment: string): Translated {
    let made: Translated | undefined
    const [about, ...names] = answered(`${vertex}\n// and\n${fragment}`, () => {
      const { wgsl, reflection, holes, names } = translate(vertex, fragment)
      made = { wgsl, reflection, holes }
      return [JSON.stringify({ reflection, holes }), ...names]
    })
    if (made) return made
    const wgsl = names.map((name) => compile.recall?.(name))
    // An answer without its shaders is of no use.
    if (wgsl.includes(undefined)) return translate(vertex, fragment)
    return { ...JSON.parse(about), wgsl }
  }
  function link(p: Program) {
    const kept = [C.VERTEX_SHADER, C.FRAGMENT_SHADER].map(
      (t) => p.shaders.find((x) => x.type === t)!.text,
    )
    const [vertex, fragment] = kept.map((text) => text.read())
    p.sources = kept
    p.writes = new Set(
      [...fragment.matchAll(/layout\s*\(\s*location\s*=\s*(\d+)\s*\)\s*out/g)].map((m) => +m[1]),
    )
    if (!p.writes.size) p.writes.add(0)
    const { wgsl, reflection, holes } = translated(vertex, fragment)
    p.about = reflection
    p.holes = holes
    p.wide = p.parts = small && !probe?.atDots && !reflection.blocks.length && canBeSmall(reflection)
    p.stages.set('fragment', shader(wgsl[1]))
    p.stages.set('', shader(wgsl[0]))
    p.data = reflection.loose.map(({ size }) => {
      const f = new Float32Array(size / 4)
      return { f, i: new Int32Array(f.buffer), b: new Uint8Array(f.buffer), dirty: true }
    })
    p.at = new Uint32Array(p.data.length)
    p.need = p.data.reduce((n, d) => n + d.b.length + 256, 0)
    reflection.loose.forEach(({ list }, stage) => {
      for (const l of list) {
        let known = p.locations.get(l.name)
        if (!known) {
          p.active.push({ name: l.name, size: l.count, type: typeNames[l.type] })
          p.locations.set(
            l.name,
            (known = { program: p, places: [], whole: !/^(float|vec|mat)/.test(l.type) }),
          )
          if (l.name.endsWith('[0]')) p.locations.set(l.name.slice(0, -3), known)
        }
        const columns = l.type.startsWith('mat') ? +l.type[3] : 1
        known.places.push({
          stage,
          ...l,
          columns,
          rows: columns > 1 ? columns : +(l.type.match(/\d/)?.[0] ?? 1),
        })
      }
    })
    p.dots = p.locations.get('dotView')
    p.view = undefined
    for (const x of reflection.pictures) {
      const called = x.name + (x.list ? '[0]' : '')
      p.active.push({ name: called, size: 1, type: typeNames[x.type] })
      const at = { program: p, places: [], picture: x.name, whole: true }
      p.locations.set(x.name, at).set(called, at)
      p.units.set(x.name, 0)
    }
    p.numbers = groupLayout({
      entries: [
        ...reflection.loose.map((_, i) => ({
          binding: i,
          visibility: p.wide ? 3 : 1 << i,
          buffer: { hasDynamicOffset: true },
        })),
        ...reflection.blocks.map((b) => ({ binding: b.binding, visibility: b.stages, buffer: {} })),
      ],
    })
  }
  const textsOf = (p: Program) => p.sources.map((text) => text.read()) as [string, string]
  // A stage that is only needed for some draws.
  // `text` hangs on the sources, on the key and on `also`.
  const wordsOf = (p: Program, key: string, also = '') => [key, also, ...textsOf(p)].join('\n// and\n')
  function extra(p: Program, key: string, text: () => string, turn = (wgsl: string) => wgsl, also = '') {
    const found = p.stages.get(key)
    if (found) return found
    const stage = key === 'cover' || key === 'small dots' ? 'fragment' : 'vertex'
    let wgsl: string | undefined
    const [name] = answered(wordsOf(p, key, also), () => {
      const written = text()
      wgsl = compile(written, stage)
      return [nameOf(written, stage)]
    })
    const made = shader(turn(wgsl ?? compile.recall?.(name) ?? compile(text(), stage)))
    p.stages.set(key, made)
    return made
  }
  const coverStage = (p: Program) =>
    extra(
      p,
      'cover',
      () => toVulkan(...textsOf(p), new Set(), true).stages[1],
      (wgsl) => wgsl.replace(/@location\(15\)( @interpolate\([^)]*\))?/, '@builtin(sample_mask)'),
    )
  let forNames: Names | undefined
  const names = () => (forNames ??= namesOn(device, shader, groupLayout))
  const bareStage = (p: Program, cast: string[]) =>
    extra(
      p,
      'bare ' + cast,
      () =>
        toVulkan(...textsOf(p), new Set(cast), false, names().counts ? 'counted' : 'pulled').stages[0],
      undefined,
      String(names().counts),
    )
  const numberedStage = (p: Program, cast: string[]) =>
    extra(
      p,
      'numbered ' + cast,
      () => toVulkan(...textsOf(p), new Set(cast), false, 'numbered').stages[0],
    )
  // For corners that the card has picked from a draw with copies (shows.ts).
  const readsFrom = ({ layout, from }: Feed, picked: boolean): Taken['reads'] =>
    new Map(
      layout.flatMap(({ arrayStride: stride, stepMode, attributes }, buffer) =>
        attributes.map(({ shaderLocation, offset, format }) => [
          shaderLocation,
          {
            buffer,
            // Read from `readsOf` by the finish, so its text is the same for every size.
            offset: picked ? 0 : from[buffer].offset + offset,
            stride: picked ? 0 : stride,
            copies: stepMode === 'instance',
            format,
          },
        ]),
      ),
    )
  const takenStage = (p: Program, feed: Feed, picked = false) => {
    const reads = readsFrom(feed, picked)
    return extra(
      p,
      'taken ' + picked + JSON.stringify([...reads]),
      () => toVulkan(...textsOf(p), new Set(), false, undefined, true, { picked, reads }).stages[0],
    )
  }
  // Its small triangles, finished at their corners (corners.ts).
  // `reads` for corners that the card has picked from a draw with copies.
  type Kind_ = { cast: string[]; reads?: Taken['reads'] }
  const smallNames = ({ cast, reads }: Kind_) =>
    ['small ' + (reads ? 'taken ' + JSON.stringify([...reads]) : cast), 'small dots'] as const
  const smallStage = (p: Program, how: Kind_, stage: 0 | 1) =>
    extra(
      p,
      smallNames(how)[stage],
      () =>
        toVulkan(
          ...textsOf(p),
          new Set(how.reads ? [] : how.cast),
          false,
          'small',
          true,
          how.reads && { picked: true, reads: how.reads },
        ).stages[stage],
    )
  /**
   * A finish for the small triangles that some groups draw with one way of drawing. It is a program more
   * for the card, so it is only made where it finishes many, and behind all that a picture needs.
   */
  type Small = {
    made?: GPURenderPipeline
    /** How many triangles each group had when it was last drawn, until there are enough. */
    many: Map<number | Feed, number>
    how: Kind_
    texts: () => Code[] | undefined
    /** Has it made, once its words are known. */
    make?: () => void
    /** How many files of answers there were when it was asked for. The next may have what it lacked. */
    asked: number
  }
  const smalls = new Map<string, Small>()
  /** Both stages, or nothing for a finish that needs its dots. */
  function smallTexts(p: Program, how: Kind_) {
    if (!p.parts) return
    try {
      return ([0, 1] as const).map((stage) => smallStage(p, how, stage))
    } catch (e) {
      // It goes on at the dots, but words that nobody can translate are a fault.
      if (!(e instanceof KeepsDots)) once('A finish at the corners: ' + (e as Error).message)
      p.parts = false
    }
  }
  /** That of what was last made ready, for a group `as` of so many triangles. */
  function smallOf(as: number | Feed, triangles: number, picked = false): Small | undefined {
    const p = s.program!
    if (!p.parts) return
    const key = (picked ? 'taken ' : '') + pipelineOfWhat.join(' ')
    let one = smalls.get(key)
    if (one && one.asked >= answersAsked.files) return one
    if (!one) {
      const how = { cast: feed.cast, reads: picked ? readsFrom(feed, true) : undefined }
      smalls.set(key, (one = { many: new Map(), how, texts: () => smallTexts(p, how), asked: -1 }))
    }
    one.many.set(as, triangles)
    if ([...one.many.values()].reduce((sum, n) => sum + n, 0) < worthCorners) return one
    one.asked = answersAsked.files
    // All as the usual one has it, so that both take the same numbers and pictures.
    const f = s.draw,
      as_ = picked ? ('taken' as const) : undefined,
      way = pipelineOf(p, C.TRIANGLES, boundOf(p).how, colorsOf(f), f, samplesOf(f), as_)
    if (!way?.fragment) return one
    const { vertex, fragment } = way,
      it = one,
      { texts } = one
    one.make = () => {
      it.make = undefined
      it.asked = Infinity
      it.many.clear()
      makes.extra(
        () => {
          const both = texts()
          if (!both) return
          return {
            ...way,
            vertex: { ...vertex, module: both[0] },
            fragment: { ...fragment, module: both[1], constants: {} },
          }
        },
        (made) => {
          it.made = made
        },
      )
    }
    // To work the words out takes a tenth of a second. The site has a file with those of all finishes, and
    // whoever writes that file has them worked out at the end (`writeSmall`).
    if (!known || p.stages.has('small dots') || smallNames(one.how).every((n) => isTold(wordsOf(p, n))))
      one.make()
    return one
  }
  const vertexStage = (p: Program, cast: string[]) =>
    extra(p, cast.join(), () => toVulkan(...textsOf(p), new Set(cast)).stages[0])

  // ---------------------------------------------------------------- attributes
  const card = GPUBufferUsage
  const fixed = new Map<string, GPUBuffer>()
  const unsaid = [0, 0, 0, 1] as const
  const fixedAt = (value: readonly number[]) => {
    const key = value.join()
    let gpu = fixed.get(key)
    if (!gpu) {
      gpu = device.createBuffer({
        size: 16,
        usage: card.VERTEX | card.STORAGE,
        mappedAtCreation: true,
      })
      new Float32Array(gpu.getMappedRange()).set(value)
      gpu.unmap()
      fixed.set(key, gpu)
    }
    return gpu
  }
  const bytesOf = (type: number) =>
    type === C.FLOAT || type === C.INT || type === C.UNSIGNED_INT
      ? 4
      : type === C.BYTE || type === C.UNSIGNED_BYTE
        ? 1
        : 2
  const vertexFormat = (a: Attribute): GPUVertexFormat => {
    if (a.type === C.FLOAT) return (a.size > 1 ? 'float32x' + a.size : 'float32') as GPUVertexFormat
    const wide = bytesOf(a.type) === 4 ? a.size : a.size === 3 ? 4 : a.size
    const tail = wide > 1 ? 'x' + wide : ''
    if (a.type === C.HALF_FLOAT) return ('float16' + tail) as GPUVertexFormat
    const signed = a.type === C.BYTE || a.type === C.SHORT || a.type === C.INT,
      bits = 8 * bytesOf(a.type)
    const start =
      a.normal && !a.whole ? (signed ? 'snorm' : 'unorm') : a.whole && !signed ? 'uint' : 'sint'
    // Whole numbers that the program wants as fractions come as signed ones, so
    // unsigned ones are told apart here.
    return ((start === 'sint' && !signed ? 'uint' : start) + bits + tail) as GPUVertexFormat
  }
  let packer: GPUComputePipeline | undefined
  /** One attribute as it lies in a buffer: from where, how far apart and how long. */
  type Strand = { gpu: GPUBuffer; offset: number; stride: number; bytes: number }
  /** Lays attributes from several buffers side by side in one, point by point. */
  function weave(strands: Strand[]) {
    const wide = strands.map((x) => Math.ceil(x.bytes / 4) * 4),
      stride = wide.reduce((a, b) => a + b, 0)
    const counts = strands.map((x) => Math.floor((x.gpu.size - x.offset - x.bytes) / x.stride) + 1),
      most = Math.max(...counts)
    packer ??= programsOn(device).of(weaving)
    rest()
    const gpu = device.createBuffer({
      size: Math.max(16, most * stride),
      usage: card.VERTEX | card.STORAGE,
    })
    const p = begin().beginComputePass()
    p.setPipeline(packer)
    strands.forEach((x, i) => {
      const about = device.createBuffer({ size: 32, usage: card.UNIFORM, mappedAtCreation: true })
      const at = wide.slice(0, i).reduce((a, b) => a + b, 0)
      new Uint32Array(about.getMappedRange()).set([
        x.offset,
        x.stride,
        x.bytes,
        wide[i],
        stride,
        at,
        counts[i],
        0,
      ])
      about.unmap()
      p.setBindGroup(
        0,
        device.createBindGroup({
          layout: packer!.getBindGroupLayout(0),
          entries: [x.gpu, gpu, about].map((buffer, binding) => ({ binding, resource: { buffer } })),
        }),
      )
      const groups = Math.ceil((counts[i] * wide[i]) / 4 / 64)
      p.dispatchWorkgroups(Math.min(65535, groups), Math.ceil(groups / 65535))
      doomed.push(about)
    })
    p.end()
    return gpu
  }
  const packed = new Map<string, { version: number; gpu: GPUBuffer }>()
  // WebGPU wants every step between points to be four bytes long, WebGL does not.
  function repack(b: Room, a: Attribute, stride: number, bytes: number) {
    const key = [b.id, a.offset, stride, bytes].join()
    const known = packed.get(key)
    if (known?.version === b.version) return known.gpu
    drop(known?.gpu)
    const gpu = weave([{ gpu: b.gpu!, offset: a.offset, stride, bytes }])
    b.used = epoch
    packed.set(key, { version: b.version, gpu })
    return gpu
  }
  const lengthOf = (format: GPUVertexFormat) =>
    (+format.match(/\d+/)![0] / 8) * +(format.match(/x(\d)/)?.[1] ?? 1)
  // A draw may read from few buffers only, mostly eight, where WebGL allows sixteen.
  // What is over is laid together, longest unchanged first.
  function gather(feed: Feed) {
    const over = feed.layout.length - device.limits.maxVertexBuffers
    if (over <= 0) return
    const which = feed.layout
      .map((_, i) => i)
      .filter((i) => feed.layout[i].stepMode === 'vertex' && feed.layout[i].arrayStride)
      .sort((a, b) => (feed.from[a].room?.version ?? 0) - (feed.from[b].room?.version ?? 0))
      .slice(0, over + 1)
    if (which.length <= over) return
    const strands = which.flatMap((i) =>
      [...feed.layout[i].attributes].map(({ offset, format }) => ({
        gpu: feed.from[i].gpu,
        offset: feed.from[i].offset + offset,
        stride: feed.layout[i].arrayStride,
        bytes: lengthOf(format),
      })),
    )
    let at = 0
    const attributes = which.flatMap((i) =>
      feed.layout[i].attributes.map((a) => {
        const offset = at
        at += Math.ceil(lengthOf(a.format) / 4) * 4
        return { ...a, offset }
      }),
    )
    for (const i of which) if (feed.from[i].room) feed.from[i].room!.used = epoch
    const gpu = weave(strands)
    feed.woven = gpu
    const stays = (_: unknown, i: number) => !which.includes(i)
    feed.layout = [
      ...feed.layout.filter(stays),
      { arrayStride: at, stepMode: 'vertex' as const, attributes },
    ]
    feed.from = [...feed.from.filter(stays), { gpu, offset: 0 }]
  }
  function feedOf(p: Program, v: Vertices): Feed {
    const known = v.feeds.get(p.id)
    if (known?.version === v.version) {
      let same = true
      for (const [r, n] of known.rooms) same &&= r.version === n
      if (same) return known
    }
    drop(known?.woven)
    const feed: Feed = {
      id: 0,
      layout: [],
      from: [],
      cast: [],
      version: v.version,
      rooms: [],
      shared: Infinity,
    }
    const groups = new Map<string, number>()
    const blanks = new Map<GPUBuffer, number>()
    const add = (
      attribute: GPUVertexAttribute,
      gpu: GPUBuffer,
      stride: number,
      step: GPUVertexStepMode,
      base: number,
      r?: Room,
    ) => {
      const key = [r?.id ?? 'made' + feed.from.length, stride, step, base].join()
      let at = groups.get(key)
      if (at === undefined) {
        groups.set(key, (at = feed.layout.length))
        feed.layout.push({ arrayStride: stride, stepMode: step, attributes: [] })
        feed.from.push({ gpu, offset: base, room: r })
      }
      feed.layout[at].attributes.push(attribute)
    }
    for (const { name: n, type, location } of p.about!.attributes) {
      const columns = type.startsWith('mat') ? +type[3] : 1
      for (let k = 0; k < columns; k++) {
        const shaderLocation = location + k,
          a = v.at[shaderLocation]
        if (!a.on || !a.buffer?.gpu) {
          const gpu = fixedAt(v.fixed.get(shaderLocation) ?? unsaid)
          let at = blanks.get(gpu)
          if (at === undefined) {
            blanks.set(gpu, (at = feed.layout.length))
            feed.layout.push({ arrayStride: 0, stepMode: 'vertex', attributes: [] })
            feed.from.push({ gpu, offset: 0, plain: true })
          }
          const format = /^u/.test(type) ? 'uint32x4' : /^i/.test(type) ? 'sint32x4' : 'float32x4'
          feed.layout[at].attributes.push({ shaderLocation, offset: 0, format })
          continue
        }
        const each = bytesOf(a.type) * a.size,
          stride = a.stride || each,
          step = a.divisor ? 'instance' : 'vertex'
        if (!a.whole && !a.normal && a.type !== C.FLOAT && a.type !== C.HALF_FLOAT) {
          feed.cast.push(
            n +
              (a.type === C.UNSIGNED_BYTE || a.type === C.UNSIGNED_SHORT || a.type === C.UNSIGNED_INT
                ? '+'
                : ''),
          )
        }
        const format = vertexFormat(a)
        feed.rooms.push([a.buffer, a.buffer.version])
        // A card has no numbers that change with every so many copies. Where all copies share
        // one, it stands still.
        const still = a.divisor > 1
        if (still) feed.shared = Math.min(feed.shared, a.divisor)
        const taken = bytesOf(a.type) * (bytesOf(a.type) < 4 && a.size === 3 ? 4 : a.size)
        if (stride % 4 || a.offset % 4 || (a.offset % stride) + taken > stride)
          add(
            { shaderLocation, offset: 0, format },
            repack(a.buffer, a, stride, each),
            still ? 0 : Math.ceil(each / 4) * 4,
            step,
            0,
          )
        else {
          const offset = a.offset % stride
          add(
            { shaderLocation, offset, format },
            a.buffer.gpu,
            still ? 0 : stride,
            step,
            a.offset - offset,
            a.buffer,
          )
        }
      }
    }
    gather(feed)
    // Copies made by us depend on what is in the buffer, the rest only on the buffer.
    const own = feed.from.some((f) => !f.room && !f.plain)
    if (!own) feed.rooms = feed.rooms.map(([r]) => [r, r.version])
    feed.id = numberOf(JSON.stringify([feed.layout, feed.cast]))
    v.feeds.set(p.id, feed)
    return feed
  }

  // ---------------------------------------------------------------- drawing
  const factor = (n: number): GPUBlendFactor =>
    (
      ({
        [C.ZERO]: 'zero',
        [C.ONE]: 'one',
        [C.SRC_COLOR]: 'src',
        [C.ONE_MINUS_SRC_COLOR]: 'one-minus-src',
        [C.SRC_ALPHA]: 'src-alpha',
        [C.ONE_MINUS_SRC_ALPHA]: 'one-minus-src-alpha',
        [C.DST_COLOR]: 'dst',
        [C.ONE_MINUS_DST_COLOR]: 'one-minus-dst',
        [C.DST_ALPHA]: 'dst-alpha',
        [C.ONE_MINUS_DST_ALPHA]: 'one-minus-dst-alpha',
        [C.CONSTANT_COLOR]: 'constant',
        [C.SRC_ALPHA_SATURATE]: 'src-alpha-saturated',
      }) as Record<number, GPUBlendFactor>
    )[n]
  const operation = (n: number): GPUBlendOperation =>
    n === C.FUNC_SUBTRACT
      ? 'subtract'
      : n === C.FUNC_REVERSE_SUBTRACT
        ? 'reverse-subtract'
        : n === C.MIN
          ? 'min'
          : n === C.MAX
            ? 'max'
            : 'add'
  const stencilOperation = (n: number): GPUStencilOperation =>
    (
      ({
        [C.KEEP]: 'keep',
        [C.ZERO]: 'zero',
        [C.REPLACE]: 'replace',
        [C.INVERT]: 'invert',
        [C.INCR]: 'increment-clamp',
        [C.DECR]: 'decrement-clamp',
        [C.INCR_WRAP]: 'increment-wrap',
        [C.DECR_WRAP]: 'decrement-wrap',
      }) as Record<number, GPUStencilOperation>
    )[n]
  // Long names are compared as numbers.
  const named = new Map<string, number>()
  const numberOf = (text: string) => {
    let n = named.get(text)
    if (!n) named.set(text, (n = named.size + 1))
    return n
  }
  let stateId = 0
  const everything: number[] = []
  const colorsOf = (f: Frame) => {
    const colors = targetsOf(f)
    while (colors.length && !colors[colors.length - 1]) colors.pop()
    return colors
  }
  const samplesOf = (f: Frame) => (f.color.find((c) => c) ?? f.depth)!.picture.samples
  const pipelines = new Map<string, GPURenderPipeline | Coming>()
  /**
   * The one of this name, which `make` makes if there is none. Where the draw may be left out for
   * now, it may still be on its way. The sooner, the more triangles of it would show.
   */
  function pipelineBy(key: string, waits: boolean, make: () => WayToDraw | undefined, shows = Infinity) {
    let made = pipelines.get(key)
    if (!made || (isComing(made) && (made.over || !waits))) {
      const way = make()
      made = way && makes.pipeline(way, waits)
      if (made) pipelines.set(key, made)
    }
    if (made && isComing(made)) makes.leave(made, shows)
    return made
  }
  const layouts = new Map<
    string,
    { group: GPUBindGroupLayout; whole: GPUPipelineLayout; bare?: GPUPipelineLayout }
  >()
  const blanks = new Map<string, Picture>()
  const blankOf = (kind: Kind, type: string) => {
    const format: GPUTextureFormat = type.endsWith('Shadow')
      ? 'depth32float'
      : type.startsWith('u')
        ? 'rgba32uint'
        : type.startsWith('i')
          ? 'rgba32sint'
          : 'rgba8unorm'
    let p = blanks.get(kind + format)
    if (!p) {
      blanks.set(kind + format, (p = pictureOf(kind)))
      allot(p, format, 1, 1, kind === 'cube' ? 6 : 1, 1)
      if (format === 'rgba8unorm')
        for (let i = 0; i < p.d; i++)
          queue.writeTexture(
            { texture: p.gpu!, origin: [0, 0, i] },
            new Uint8Array([0, 0, 0, 255]),
            {},
            [1, 1],
          )
    }
    return p
  }
  const typeOf = (format: GPUTextureFormat, shadow: boolean) =>
    shadow
      ? 'depth'
      : /uint/.test(format)
        ? 'uint'
        : /sint/.test(format)
          ? 'sint'
          : isDepth(format) || (/32float/.test(format) && !has('float32-filterable'))
            ? 'unfilterable-float'
            : 'float'
  function readOf(p: Picture, shadow: boolean): Read {
    const known = p.reads[+shadow]
    if (known) return known
    const base = Math.min(p.set[C.TEXTURE_BASE_LEVEL], p.levels - 1),
      last = Math.min(p.set[C.TEXTURE_MAX_LEVEL], p.levels - 1)
    const key = `${base} ${last}`
    let view = p.views.get(key)
    if (!view) {
      view = p.gpu!.createView({
        dimension: p.kind,
        baseMipLevel: base,
        mipLevelCount: Math.max(1, last - base + 1),
        aspect: isDepth(p.format) ? 'depth-only' : 'all',
      })
      p.views.set(key, view)
    }
    const type = typeOf(p.format, shadow)
    const { gpu: sampler } = samplerOf(p, shadow, type !== 'float' && type !== 'depth')
    let read = p.known.find((r) => r.view === view && r.sampler === sampler)
    if (!read) p.known.push((read = { id: ++ids, view, sampler, type }))
    return (p.reads[+shadow] = read)
  }
  // While somebody walks, pictures come and go all the time, and some thirty groups a frame are
  // made for them. Each takes room on the card until it is let go. So now and then all programs
  // are gone through, a few in each frame: groups with a picture that is no more go, and those
  // that were not asked for in a long time. Lists that repeat draws hold their own.
  let round: { ids: Set<number>; left: Program[]; each: number } | undefined
  let nextRound = 0
  function forget() {
    if (!round) {
      if (epoch < nextRound) return
      nextRound = epoch + (probe?.groups ?? groupRound)
      const left = [...programs].filter(({ bounds }) => bounds)
      round = { ids: gone, left, each: Math.ceil(left.length / 100) }
      gone = new Set()
    }
    const { ids: dead, left, each } = round
    for (const p of left.splice(-each)) p.bounds = prune(p.ways, dead)
    if (!left.length) round = undefined
  }
  /** Returns how many are left. */
  function prune(way: Way, dead: Set<number>): number {
    if (way.bound && epoch - way.bound.used > groupRest) way.bound = undefined
    let left = way.bound ? 1 : 0
    for (const [id, next] of way.next) {
      const some = dead.has(id) ? 0 : prune(next, dead)
      if (some) left += some
      else way.next.delete(id)
    }
    return left
  }
  // The pictures of a program that are bound at present.
  /** The picture that is there for one that a program reads, or a blank one if it can't be read. */
  function fitting(p: Program, { name, type, kind, shadow, unsigned }: Wanted) {
    const t = units[p.units.get(name)!][kind]
    if (!t?.gpu) return blankOf(kind, type)
    const is = made(t.format)
    return (shadow && !is.depth) || unsigned !== is.unsigned ? blankOf(kind, type) : t
  }
  function boundOf(p: Program): Bound {
    p.pictures ??= p.about!.pictures.map(({ name, binding, type }) => ({
      name,
      binding,
      type,
      kind: kindOfSampler(type),
      shadow: type.endsWith('Shadow'),
      unsigned: type.startsWith('u'),
    }))
    let way = p.ways
    for (const wants of p.pictures) {
      const t = fitting(p, wants)
      t.used = epoch
      if (t.meanOf) readsInto(s.draw, t)
      for (const w of cleared)
        if (w.clear && (w.depth?.picture === t || w.color.some((c) => c?.picture === t))) openPass(w)
      const { id } = readOf(t, wants.shadow)
      let next = way.next.get(id)
      if (!next) way.next.set(id, (next = { next: new Map() }))
      way = next
    }
    if (way.bound) {
      way.bound.used = epoch
      return way.bound
    }
    return boundBy(
      p,
      p.pictures.map((wants) => readOf(fitting(p, wants), wants.shadow)),
    )
  }
  /** The one group of a program for these pictures, also for draws that repeat. */
  function boundBy(p: Program, reads: Read[]): Bound {
    let way = p.ways
    for (const { id } of reads) {
      let next = way.next.get(id)
      if (!next) way.next.set(id, (next = { next: new Map() }))
      way = next
    }
    if (way.bound) {
      way.bound.used = epoch
      return way.bound
    }
    if (++p.bounds > 4000) {
      p.bounds = 0
      p.ways = { next: new Map() }
    }
    const how = reads.map((r) => r.type + ',').join('')
    return (way.bound = { how, howId: numberOf(how), group: groupOf(p, how, reads), used: epoch })
  }
  function groupOf(p: Program, how: string, reads: Read[]) {
    count.groups++
    return device.createBindGroup({
      layout: layoutOf(p, how).group,
      entries: p.pictures!.flatMap(({ binding, type }, i) => [
        { binding, resource: reads[i].view },
        ...(wholeNumbers(type) ? [] : [{ binding: binding + 1, resource: reads[i].sampler }]),
      ]),
    })
  }
  let feed: Feed, pipeline: GPURenderPipeline | undefined
  // What the pipeline was made for: program, mode, pictures, state, vertices and target.
  let pipelineOfWhat = [0, 0, 0, 0, 0, 0]

  const share = (copies: number) => {
    if (copies > feed.shared) once(`${copies} copies of a draw, where ${feed.shared} may share a number`)
  }
  /**
   * `waits` says that the draw may be left out while the card makes its program. So may all that
   * goes into the picture of the eye, which has several samples a dot and is soon drawn again. What
   * has one may be drawn only once, such as the light of the sky. `shows` is how many of its triangles are
   * in the picture. Without it three.js found that it is in sight, and it goes before all others.
   */
  function ready(mode: number, waits = false, shows?: number) {
    const p = s.program!
    const f = s.draw
    if (p.failed || !p.about) return
    // Whoever only asks what a picture needs draws it into nothing, and that is no work.
    if (on.has(C.SCISSOR_TEST) && !(s.scissor[2] && s.scissor[3])) return
    // Pictures first, as what they are decides the layout.
    const { about } = p
    const bound = boundOf(p)
    feed = feedOf(p, s.vertices)
    if (feed.layout.length > device.limits.maxVertexBuffers) {
      once(`${feed.layout.length} buffers for one draw`)
      return
    }
    // Numbers. When the room for them is full, what is there goes to the card first.
    if (ringAt + p.need > ringSize || (asking && asked.length >= questions)) submit()
    const pass = openPass(f)
    ask(pass)
    // Where a dot lies in the picture, for programs whose dots find their own place.
    if (p.dots && p.view !== s.viewport) {
      const [x, y, w, h] = (p.view = s.viewport)
      setNumbers(p.dots, [x, y, 2 / w, 2 / h])
    }
    let moved = false
    for (let i = 0; i < p.data.length; i++) {
      const d = p.data[i]
      if (!d.dirty) continue
      p.at[i] = room(d.b.length)
      ring.set(d.b, p.at[i])
      d.dirty = false
      moved = true
    }
    if (changed) {
      stateId = numberOf(
        [
          'state',
          on.has(C.CULL_FACE) && s.cull,
          s.front,
          on.has(C.DEPTH_TEST) && `${s.depthMask} ${s.depthFunc}`,
          on.has(C.BLEND) && `${s.blend} ${s.equation}`,
          s.mask,
          on.has(C.POLYGON_OFFSET_FILL) && `${s.offset}`,
          on.has(C.STENCIL_TEST) &&
            `${s.stencilFunc[0]} ${s.stencilFunc[2]} ${s.stencilOp} ${s.stencilMask}`,
          on.has(C.SAMPLE_ALPHA_TO_COVERAGE),
        ].join('|'),
      )
      changed = false
    }
    if (set.target === undefined) {
      const colors = colorsOf(f)
      set.target = numberOf(
        `target ${samplesOf(f)} ${f.depth?.picture.format} ${turned(f)} ${colors.map((c) => c?.picture.format)}`,
      )
    }
    const was = pipelineOfWhat
    if (
      !pipeline ||
      was[0] !== p.id ||
      was[1] !== mode ||
      was[2] !== bound.howId ||
      was[3] !== stateId ||
      was[4] !== feed.id ||
      was[5] !== set.target
    ) {
      const what = [p.id, mode, bound.howId, stateId, feed.id, set.target],
        key = what.join(' ')
      const made = pipelineBy(
        key,
        waits || samplesOf(f) > 1,
        () => pipelineOf(p, mode, bound.how, colorsOf(f), f, samplesOf(f)),
        shows,
      )
      if (!made || isComing(made)) return
      pipeline = made
      pipelineOfWhat = what
    }
    if (set.pipeline !== pipeline) pass.setPipeline((set.pipeline = pipeline))
    if (!set.listed) {
      pass.setBindGroup(2, listGroup, [0])
      set.listed = true
    }
    const loose = looseOf(p)
    if (moved || set.numbers !== p || about.blocks.length) {
      pass.setBindGroup(0, loose, p.at, 0, p.at.length)
      set.numbers = p
    }
    if (set.pictures !== bound.group) pass.setBindGroup(1, (set.pictures = bound.group))
    const vertex = (set.vertex ??= []),
      offsets = (set.offsets ??= [])
    for (let i = 0; i < feed.from.length; i++) {
      const { gpu, offset, room: r } = feed.from[i]
      if (r) r.used = epoch
      if (vertex[i] === gpu && offsets[i] === offset) continue
      pass.setVertexBuffer(i, gpu, offset)
      vertex[i] = gpu
      offsets[i] = offset
    }
    if (set.view !== s.viewport) {
      const [x, y, w, h] = s.viewport
      pass.setViewport(x, y, w, h, 0, 1)
      set.view = s.viewport
    }
    const scissor = on.has(C.SCISSOR_TEST) ? s.scissor : everything
    if (set.scissor !== scissor) {
      const size = sizeOf(f),
        box = scissor === everything ? [0, 0, ...size] : boxIn(scissor, size)
      pass.setScissorRect(box[0], box[1], box[2], box[3])
      set.scissor = scissor
    }
    if (on.has(C.BLEND) && set.constant !== s.constant)
      pass.setBlendConstant((set.constant = s.constant) as Any)
    if (on.has(C.STENCIL_TEST) && set.stencil !== s.stencilFunc[1])
      pass.setStencilReference((set.stencil = s.stencilFunc[1]))
    count.draws++
    return pass
  }
  /** What says where a program finds its numbers in the present buffer. */
  function looseOf(p: Program) {
    const { gpu, groups } = ringOf()
    const { blocks } = p.about!
    let loose = groups.get(p)
    if (loose) return loose
    loose = device.createBindGroup({
      layout: p.numbers!,
      entries: [
        ...p.data.map((d, i) => ({ binding: i, resource: { buffer: gpu, size: d.f.byteLength } })),
        ...blocks.map((b, i) => {
          const at = s.points[p.points[i] ?? 0]!
          at.room.used = epoch
          return {
            binding: b.binding,
            resource: { buffer: at.room.gpu!, offset: at.offset, size: at.size },
          }
        }),
      ],
    })
    if (!blocks.length) groups.set(p, loose)
    return loose
  }
  // Numbers from nought on, one for each draw of a list.
  const listMost = 65536
  const listed = device.createBuffer({
    size: 256 * listMost,
    usage: card.UNIFORM,
    mappedAtCreation: true,
  })
  const listNumbers = new Int32Array(listed.getMappedRange())
  for (let i = 0; i < listMost; i++) listNumbers[64 * i] = i
  listed.unmap()
  const listing = groupLayout({
    entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { hasDynamicOffset: true } }],
  })
  const listGroup = device.createBindGroup({
    layout: listing,
    entries: [{ binding: 0, resource: { buffer: listed, size: 16 } }],
  })
  // The last draw, as something that can be repeated.
  const intos = new Map<number, GPURenderBundleEncoderDescriptor>()
  function intoOf(f: Frame) {
    const colors = colorsOf(f)
    const n = numberOf(
      `target ${samplesOf(f)} ${f.depth?.picture.format} ${turned(f)} ${colors.map((c) => c?.picture.format)}`,
    )
    let into = intos.get(n)
    if (!into)
      intos.set(
        n,
        (into = {
          colorFormats: colors.map((c) => c?.picture.format ?? null),
          depthStencilFormat: f.depth?.picture.format,
          sampleCount: samplesOf(f),
        }),
      )
    return into
  }
  function fresh(list: Repeats) {
    if (list.into && list.into !== intoOf(s.draw)) list.clear()
    if (renewed === list.renewed) return
    list.check()
    list.renewed = renewed
  }
  // The pipeline that draws what `ready` was last asked for without its finish, if it hides
  // what is behind it and has no holes.
  function bareOf(as: 'bare' | 'numbered', shows?: number) {
    const p = s.program!
    const whole =
      !p.holes &&
      !p.about!.blocks.length &&
      !asking &&
      on.has(C.DEPTH_TEST) &&
      s.depthMask &&
      (s.depthFunc === C.LESS || s.depthFunc === C.LEQUAL) &&
      ![C.BLEND, C.STENCIL_TEST, C.SAMPLE_ALPHA_TO_COVERAGE].some((x) => on.has(x))
    if (!whole) return
    const key = as + ' ' + pipelineOfWhat.join(' ')
    const f = s.draw
    return pipelineBy(
      key,
      true,
      () => pipelineOf(p, C.TRIANGLES, boundOf(p).how, colorsOf(f), f, samplesOf(f), as),
      shows,
    )
  }
  // Buffers that a program looks its vertices up in.
  const lookedUps = new Map<string, GPUBindGroupLayout>()
  const lookedUp = (many: number, counted = false) => {
    let layout = lookedUps.get(many + ' ' + counted)
    if (!layout) {
      const { VERTEX: visibility } = GPUShaderStage
      const buffer = { type: 'read-only-storage' as const }
      const entries: GPUBindGroupLayoutEntry[] = Array.from({ length: many }, (_, binding) => ({
        binding,
        visibility,
        buffer,
      }))
      if (counted)
        entries.push(
          { binding: 13, visibility, buffer },
          { binding: 14, visibility, buffer: { hasDynamicOffset: true, minBindingSize: 64 } },
          { binding: 15, visibility, buffer },
        )
      else entries.push({ binding: 12, visibility, buffer: {} })
      lookedUps.set(many + ' ' + counted, (layout = makes.group({ entries })))
    }
    return layout
  }
  // Draws with many triangles that three.js makes one by one wait as well, from the moment
  // that `catches` is called until the lists are drawn.
  type Caught = {
    f: Frame
    bare: GPURenderPipeline
    whole: GPURenderPipeline
    /** Its finish at the corners, for its small triangles. */
    small?: GPURenderPipeline
    data: Uint8Array[]
    program: Program
    pictures: GPUBindGroup
    from: Feed['from']
    looked: GPUBindGroup
    draw: Alone
    type: number
  }
  // The balls that the copies of the next draw stay in.
  let within: Balls | undefined
  const balls = new WeakMap<Balls, { gpu: GPUBuffer; version: number }>()
  function ballsOf(list: Balls) {
    const { at, version } = list
    let one = balls.get(list)
    if (!one || one.gpu.size < at.byteLength) {
      const old = one?.gpu
      later.push(() => old?.destroy())
      one = {
        gpu: device.createBuffer({ size: at.byteLength, usage: card.STORAGE | card.COPY_DST }),
        version: NaN,
      }
      balls.set(list, one)
    }
    if (one.version !== version) {
      const all = [0, list.used ?? at.length]
      const runs = isNaN(one.version) ? all : (list.changed ?? all)
      for (let i = 0; i < runs.length; i += 2)
        device.queue.writeBuffer(one.gpu, 4 * runs[i], at, runs[i], runs[i + 1] - runs[i])
      if (list.changed) list.changed.length = 0
    }
    one.version = version
    return one.gpu
  }
  /** The balls of the copies of a draw, and how a copy finds its own. */
  function ballsFor(list: Balls, copies: number): Alone['balls'] {
    if (!list.by) return list.at.length >= 4 * copies ? { gpu: ballsOf(list) } : undefined
    const { name, bits } = list.by
    const at = s.program!.about!.attributes.find((a) => a.name === name)?.location
    for (const [i, { arrayStride: stride, stepMode, attributes }] of feed.layout.entries()) {
      const one = attributes.find(({ shaderLocation }) => shaderLocation === at)
      if (!one) continue
      if (stepMode !== 'instance' || one.format !== 'float32') return
      const { gpu, offset } = feed.from[i]
      return {
        gpu: ballsOf(list),
        by: { gpu, first: (offset + one.offset) / 4, step: stride / 4, bits },
      }
    }
  }
  const unlist = (b: Room) => {
    for (const both of b.list?.shared.values() ?? []) {
      drop(both?.order)
      drop(both?.told)
    }
    b.list = undefined
  }
  /** The corners of a draw so that its triangles can share them, if that is worth it. */
  function sharedOf(index: Room, type: number, first: number, corners: number) {
    if (!index.list) return
    const { bytes, shared } = index.list
    const key = [type, first, corners].join()
    if (!shared.has(key)) {
      const list = new (type === C.UNSIGNED_INT ? Uint32Array : Uint16Array)(bytes.buffer)
      const found = wideOf(type) > 1 ? sharedCorners(list, first, corners) : undefined
      const sent = (data: Uint32Array<ArrayBuffer>, usage: number) => {
        const gpu = device.createBuffer({ size: data.byteLength, usage: usage | card.COPY_DST })
        queue.writeBuffer(gpu, 0, data)
        return gpu
      }
      shared.set(
        key,
        found && {
          order: sent(found.order, card.INDEX),
          told: sent(found.told, card.STORAGE),
          part: partIn(list, first, corners, partsOf),
        },
      )
    }
    return shared.get(key)
  }
  let catching: { shows: Shows; f: Frame; triangles: number; list: Caught[] } | undefined
  const fewest = 2e4
  // Their list has room for a quarter more than it needs, at 12 bytes a triangle.
  const roomForTheirs = Math.min(mostTheirs, Math.floor(device.limits.maxStorageBufferBindingSize / 15))
  /** Whether the draw that is ready now will be made later, with only what shows of it. */
  function caught(mode: number, corners: number, type: number, first: number, copies: number) {
    const triangles = Math.floor(corners / 3),
      all = triangles * copies
    if (!catching || catching.f !== s.draw || mode !== C.TRIANGLES || all < fewest) return false
    const p = s.program!
    const { shows, list } = catching
    if (
      p.about!.lists ||
      list.length === mostAlone ||
      catching.triangles + all > roomForTheirs ||
      // Two more lists say which corners and which copies.
      feed.from.length + 2 > device.limits.maxStorageBuffersPerShaderStage ||
      feed.layout.some(({ attributes }) =>
        [...attributes].some(({ shaderLocation }) => shaderLocation >= mostReads),
      ) ||
      feed.from.some(({ offset }) => offset % 4)
    )
      return false
    // How many vertices there may be, and so how much room is left to say which copy it is.
    const vertices = Math.min(
      ...feed.layout.map(({ arrayStride, stepMode }, i) =>
        arrayStride && stepMode === 'vertex'
          ? Math.floor((feed.from[i].gpu.size - feed.from[i].offset) / arrayStride)
          : Infinity,
      ),
    )
    const shift = Math.ceil(Math.log2(Math.max(2, vertices)))
    if (!(copies * 2 ** shift <= 2 ** 32) || shift > 31) return false
    const bare = bareOf('numbered')
    if (!bare || isComing(bare)) return false
    const key = 'taken ' + pipelineOfWhat.join(' ')
    const f = s.draw
    const whole = pipelineBy(key, true, () =>
      pipelineOf(p, mode, boundOf(p).how, colorsOf(f), f, samplesOf(f), 'taken'),
    )
    if (!whole || isComing(whole)) return false
    const index = type ? s.vertices.index! : undefined
    if (index) index.used = epoch
    looks ??= new WeakMap()
    let looked = looks.get(feed)
    if (!looked)
      looks.set(
        feed,
        (looked = device.createBindGroup({
          layout: lookedUp(feed.from.length),
          entries: [
            ...feed.from.map(({ gpu }, binding) => ({ binding, resource: { buffer: gpu } })),
            { binding: 12, resource: { buffer: readsOf(feed, shift) } },
          ],
        })),
      )
    catching.triangles += all
    count.waited += all
    list.push({
      f: s.draw,
      bare,
      whole,
      small: smallOf(feed, all, true)?.made,
      data: p.data.map(({ b }) => b.slice()),
      program: p,
      pictures: boundOf(p).group,
      from: feed.from,
      looked,
      type,
      draw: {
        index: index?.gpu,
        wide: type ? wideOf(type) : 0,
        first,
        triangles,
        copies,
        shift,
        balls: within && ballsFor(within, copies),
        shared: index && sharedOf(index, type, first, corners),
      },
    })
    return true
  }
  let looks: WeakMap<Feed, GPUBindGroup> | undefined
  /** Where each attribute begins, its step, and from which bit on a corner says its copy. */
  function readsOf({ layout, from }: Feed, shift: number) {
    const reads = new Uint32Array(4 * (mostReads + 1))
    layout.forEach(({ arrayStride, attributes }, i) => {
      for (const { shaderLocation, offset } of attributes)
        reads.set([from[i].offset + offset, arrayStride], 4 * shaderLocation)
    })
    reads[4 * mostReads] = shift
    const { UNIFORM, COPY_DST } = GPUBufferUsage
    const buffer = device.createBuffer({ size: reads.byteLength, usage: UNIFORM | COPY_DST })
    queue.writeBuffer(buffer, 0, reads)
    return buffer
  }
  /** Draws of this frame that wait until it is known what shows of them. */
  let late: { drawn: Drawn; shows: Shows; data: Uint8Array[]; program: Program }[] = []
  function drawn(index: GPUBuffer, args: GPUBuffer, offset: number): Drawn {
    const p = s.program!
    const pictures = p.pictures!.map((wants) => {
      const picture = fitting(p, wants),
        { shadow } = wants
      picture.listed = true
      return { picture, shadow, id: readOf(picture, shadow).id }
    })
    const { from } = feed
    const { how, group } = boundOf(p)
    return drawnOf(
      {
        program: p,
        pipeline: pipeline!,
        pictures: group,
        list: listGroup,
        vertices: from.map(({ gpu, offset }) => ({ gpu, offset })),
        index,
        args,
        offset,
        into: intoOf(s.draw),
        uses: pictures.map((x) => x.picture),
      },
      p,
      from,
      how,
      pictures,
    )
  }
  function drawnOf(
    what: Omit<Drawn, 'holds' | 'with'>,
    p: Program,
    from: Feed['from'],
    how: string,
    pictures: { picture: Picture; shadow: boolean; id: number }[],
  ): Drawn {
    const again: Drawn = {
      ...what,
      with({ index, args, pictures: others }) {
        const own = pictures.map(({ picture, shadow }) => ({
          picture: (others.get(picture) as Picture | undefined) ?? picture,
          shadow,
        }))
        if (p.failed || own.some(({ picture }) => !picture.gpu)) return
        const reads = own.map(({ picture, shadow }) => readOf(picture, shadow))
        if (reads.map((r) => r.type + ',').join('') !== how) return
        const uses = own.map(({ picture }) => picture)
        for (const picture of uses) picture.listed = true
        return drawnOf(
          { ...what, index, args, pictures: boundBy(p, reads).group, uses },
          p,
          from,
          how,
          own.map((one, i) => ({ ...one, id: reads[i].id })),
        )
      },
      holds() {
        if (p.failed) return false
        for (const { gpu, room } of from) if (room && room.gpu !== gpu) return false
        // Asked of every draw that repeats, in every picture. Most hold as they are.
        let same = true
        for (const { picture, shadow, id } of pictures) {
          if (!picture.gpu) return false
          if (same && readOf(picture, shadow).id !== id && !staying.has(id)) same = false
        }
        if (same) return true
        const reads = pictures.map(({ picture, shadow }) => readOf(picture, shadow))
        if (reads.map((r) => r.type + ',').join('') !== how) return false
        reads.forEach(({ id }, i) => (pictures[i].id = id))
        again.pictures = boundBy(p, reads).group
        return true
      },
    }
    return again
  }
  function drawList(
    p: GPURenderPassEncoder,
    type: number,
    counts: Any,
    ca: number,
    offsets: Any,
    oa: number,
    copies: Any,
    na: number,
    n: number,
  ) {
    indexed(p, type)
    const wide = wideOf(type)
    const own = s.program!.about!.lists && feed.layout.some((l) => l.stepMode === 'instance')
    if (own && n > listMost) once('A list of more draws than there are numbers for')
    for (let i = 0; i < n; i++) {
      if (!counts[ca + i]) continue
      if (own) p.setBindGroup(2, listGroup, [256 * i])
      p.drawIndexed(
        counts[ca + i],
        copies ? copies[na + i] : 1,
        offsets[oa + i] / wide,
        0,
        own ? 0 : (i << 16) >>> 0,
      )
    }
    if (own) p.setBindGroup(2, listGroup, [0])
  }
  function layoutOf(p: Program, how: string) {
    const about = p.about!
    let layout = layouts.get(p.id + how)
    if (!layout) {
      const types = how.split(',')
      const group = groupLayout({
        entries: about.pictures.flatMap((x, i): GPUBindGroupLayoutEntry[] => [
          {
            binding: x.binding,
            visibility: p.wide ? x.stages | 1 : x.stages,
            texture: {
              sampleType: types[i] as GPUTextureSampleType,
              viewDimension: kindOfSampler(x.type),
            },
          },
          ...(wholeNumbers(x.type)
            ? []
            : [
                {
                  binding: x.binding + 1,
                  visibility: p.wide ? x.samples && x.samples | 1 : x.stages,
                  sampler: {
                    type:
                      types[i] === 'depth'
                        ? 'comparison'
                        : types[i] === 'float'
                          ? 'filtering'
                          : 'non-filtering',
                  } as GPUSamplerBindingLayout,
                },
              ]),
        ]),
      })
      layout = {
        group,
        whole: pipelineLayout([p.numbers!, group, listing]),
      }
      layouts.set(p.id + how, layout)
    }
    return layout
  }
  function pipelineOf(
    p: Program,
    mode: number,
    how: string,
    colors: (Side | undefined)[],
    f: Frame,
    samples: number,
    as?: 'bare' | 'numbered' | 'taken',
  ): WayToDraw | undefined {
    const bare = as === 'bare',
      bareLike = bare || as === 'numbered',
      taken = as === 'taken',
      // Without numbers for triangles on the card, their corners are counted instead.
      pulls = as === 'numbered' && !names().counts
    count.pipelines++
    const layout = layoutOf(p, how)
    const deep = on.has(C.DEPTH_TEST),
      topology = (
        {
          [C.TRIANGLES]: 'triangle-list',
          [C.TRIANGLE_STRIP]: 'triangle-strip',
          [C.LINES]: 'line-list',
          [C.LINE_STRIP]: 'line-strip',
          [C.POINTS]: 'point-list',
        } as Record<number, GPUPrimitiveTopology>
      )[mode],
      solid = topology.startsWith('triangle'),
      off = on.has(C.POLYGON_OFFSET_FILL) && solid
    const depth = f.depth?.picture.format,
      turns = turned(f),
      way = compares(s.depthFunc)
    const face: GPUStencilFaceState = on.has(C.STENCIL_TEST)
      ? {
          compare: compares(s.stencilFunc[0]),
          failOp: stencilOperation(s.stencilOp[0]),
          depthFailOp: stencilOperation(s.stencilOp[1]),
          passOp: stencilOperation(s.stencilOp[2]),
        }
      : {}
    const part = (i: number): GPUBlendComponent => {
      const name = (n: number) => {
        const x = factor(n)
        return i && !x.includes('alpha')
          ? (x.replace('src', 'src-alpha').replace('dst', 'dst-alpha') as GPUBlendFactor)
          : x
      }
      const op = operation(s.equation[i])
      return op === 'min' || op === 'max'
        ? { operation: op, srcFactor: 'one', dstFactor: 'one' }
        : { operation: op, srcFactor: name(s.blend[2 * i]), dstFactor: name(s.blend[2 * i + 1]) }
    }
    const writes = s.mask.reduce((n, m, i) => n + (m ? 1 << i : 0), 0)
    const written = p.writes
    const covers = samples > 1 && on.has(C.SAMPLE_ALPHA_TO_COVERAGE) && !!colors[0]
    const keepsOpacity = covers && channels(colors[0]!.picture.format) === 4
    const vertex =
        as === 'bare'
          ? bareStage(p, feed.cast)
          : as === 'numbered'
            ? names().counts
              ? numberedStage(p, feed.cast)
              : takenStage(p, feed)
            : as
              ? takenStage(p, feed, true)
              : vertexStage(p, feed.cast),
      fragment = covers && !keepsOpacity ? coverStage(p) : p.stages.get('fragment')
    if (!vertex || !fragment) return
    return {
      layout: bare
        ? (layout.bare ??= pipelineLayout([p.numbers!, layout.group, listing, names().layout]))
        : as
          ? pipelineLayout([
              p.numbers!,
              layout.group,
              listing,
              taken || pulls ? lookedUp(feed.from.length, pulls) : names().alone().layout,
            ])
          : layout.whole,
      vertex: {
        module: vertex,
        entryPoint: 'main',
        buffers: taken || pulls ? [] : feed.layout,
        // Near is 1 here. What brings a draw nearer by a fixed step keeps the size it has in
        // WebGL, where steps are alike at every depth that a camera sees far away.
        constants: turns ? { 7: 1, 8: off ? -Math.round(s.offset[1]) * 2 ** -24 : 0 } : {},
      },
      primitive: {
        topology,
        // Pictures are kept upside down for WebGPU, so what turned left turns right.
        frontFace: s.front === C.CCW ? 'cw' : 'ccw',
        cullMode: on.has(C.CULL_FACE) && solid ? (s.cull === C.FRONT ? 'front' : 'back') : 'none',
        ...(topology.endsWith('strip') ? { stripIndexFormat: 'uint32' as const } : {}),
      },
      multisample: {
        count: samples,
        alphaToCoverageEnabled: keepsOpacity,
      },
      depthStencil: depth
        ? {
            format: bareLike ? names().depth : depth,
            depthWriteEnabled: deep && s.depthMask,
            depthCompare: deep ? (turns && around[way]) || way : 'always',
            depthBias: off && !turns ? Math.round(s.offset[1]) : 0,
            depthBiasSlopeScale: off ? (turns ? -s.offset[0] : s.offset[0]) : 0,
            ...(depth.includes('stencil') && !bareLike
              ? {
                  stencilFront: face,
                  stencilBack: face,
                  stencilReadMask: s.stencilFunc[2],
                  stencilWriteMask: s.stencilMask,
                }
              : {}),
          }
        : undefined,
      fragment: bareLike
        ? {
            module: bare ? names().fragment : names().alone().fragment,
            entryPoint: 'main',
            targets: [{ format: names().format }],
          }
        : {
            module: fragment,
            entryPoint: 'main',
            constants: turns && p.about!.turns ? { 7: 1 } : {},
            targets: colors.map((c, i) => {
              if (!c) return null
              const { format } = c.picture
              const mixes =
                !/uint|sint/.test(format) && (!/32float/.test(format) || has('float32-blendable'))
              return {
                format,
                writeMask: written.has(i) ? writes : 0,
                blend: on.has(C.BLEND) && mixes ? { color: part(0), alpha: part(1) } : undefined,
              }
            }),
          },
    }
  }
  function indexed(pass: GPURenderPassEncoder, type: number) {
    const b = s.vertices.index!
    b.used = epoch
    const key = b.id + ' ' + type
    if (set.index === key) return
    pass.setIndexBuffer(b.gpu!, type === C.UNSIGNED_INT ? 'uint32' : 'uint16')
    set.index = key
  }
  const wideOf = (type: number) => (type === C.UNSIGNED_INT ? 4 : 2)

  /** All so far, in its order. */
  const submitAll = () => {
    way.settle()
    submit()
  }
  /** Finds out what such a list shows, if anything does, and returns what draws it then. */
  function finds(list: Repeats, shows?: Shows) {
    const mine = late.filter((x) => x.shows === shows)
    late = late.filter((x) => x.shows !== shows)
    const alone = catching && catching.shows === shows ? catching.list : []
    catching = undefined
    fresh(list)
    // What was drawn with its numbers before must have them until it is done.
    if (list.epoch === epoch) submitAll()
    const bundles = list.play()
    list.epoch = epoch
    if (!bundles.length && !mine.length && !alone.length) return
    const { into } = list
    const pictures = list.pictures()
    for (const f of cleared)
      if (f.clear && [f.depth, ...f.color].some((c) => c && pictures.has(c.picture))) openPass(f)
    if (into && into !== intoOf(s.draw)) {
      once('A list of draws was kept for another kind of picture')
      list.clear()
      return
    }
    const size = sizeOf(s.draw)
    const [x, y, wide, high] = s.viewport
    const box = on.has(C.SCISSOR_TEST) ? boxIn(s.scissor, size) : [0, 0, ...size]
    const frame = (pass: GPURenderPassEncoder) => {
      pass.setViewport(x, y, wide, high, 0, 1)
      pass.setScissorRect(box[0], box[1], box[2], box[3])
    }
    for (const p of pictures) {
      ;(p as Picture).used = epoch
      readsInto(s.draw, p as Picture)
    }
    // What was drawn before the lists knew it brings its own numbers.
    const own = [...mine, ...alone]
    const need = own.reduce(
      (n, { data }) => n + data.reduce((n, b) => n + Math.ceil(b.length / 256) * 256, 0),
      0,
    )
    if (ringAt + need > ringSize) submitAll()
    const at = own.map(({ data }) =>
      data.map((b) => {
        const to = room(b.length)
        ring.set(b, to)
        return to
      }),
    )
    const single = (pass: GPURenderPassEncoder, bare: boolean, second = false) =>
      mine.forEach(({ drawn, program }, i) => {
        pass.setPipeline(bare ? drawn.bare! : drawn.pipeline)
        pass.setBindGroup(0, looseOf(program), at[i])
        pass.setBindGroup(1, drawn.pictures)
        pass.setBindGroup(2, listGroup, [0])
        drawn.vertices.forEach(({ gpu, offset }, n) => pass.setVertexBuffer(n, gpu, offset))
        if (bare) return shows!.draw(pass, drawn.offset, second)
        pass.setIndexBuffer(shows!.to.index, 'uint32')
        pass.drawIndexedIndirect(shows!.to.draws, drawn.offset)
        if (!drawn.small?.made) return
        pass.setPipeline(drawn.small.made)
        pass.drawIndexedIndirect(shows!.to.draws, shows!.small(drawn.offset))
      })
    // Copies that tell their balls are drawn bare in two goes too (`sifting` in shows.ts).
    const singly = (pass: GPURenderPassEncoder, bare: boolean, second = false) =>
      alone.forEach((one, i) => {
        const looked = bare && shows!.sifts && !!one.draw.balls
        if (second && !looked) return
        pass.setPipeline(bare ? one.bare : one.whole)
        pass.setBindGroup(0, looseOf(one.program), at[mine.length + i])
        pass.setBindGroup(1, one.pictures)
        pass.setBindGroup(2, listGroup, [0])
        if (!bare) {
          const { out, draws } = shows!.theirs()
          pass.setBindGroup(3, one.looked)
          pass.setIndexBuffer(out, 'uint32')
          pass.drawIndexedIndirect(draws, 20 * i)
          if (!one.small) return
          pass.setPipeline(one.small)
          pass.drawIndexedIndirect(draws, 20 * (i + mostAlone))
          return
        }
        const { index, wide, first, triangles, copies, shared } = one.draw
        if (!names().counts) {
          const { its, kept, args } = shows!.theirs()
          const more = [
            { buffer: kept },
            { buffer: its, size: 64 },
            { buffer: shared?.told ?? index ?? one.from[0].gpu },
          ]
          const go = i + (second ? mostAlone : 0)
          const entries = [...one.from.map(({ gpu: buffer }) => ({ buffer })), ...more]
          pass.setBindGroup(
            3,
            device.createBindGroup({
              layout: lookedUp(one.from.length, true),
              entries: entries.map((resource, n) => ({
                binding: n < one.from.length ? n : 13 + n - one.from.length,
                resource,
              })),
            }),
            [256 * go],
          )
          if (shared) {
            pass.setIndexBuffer(shared.order, 'uint32')
            if (looked) return pass.drawIndexedIndirect(args, 20 * go)
            return pass.drawIndexed(3 * triangles, copies)
          }
          if (looked) return pass.drawIndirect(args, 20 * go)
          return pass.draw(3 * triangles, copies)
        }
        shows!.name(pass, i)
        one.from.forEach(({ gpu, offset }, n) => pass.setVertexBuffer(n, gpu, offset))
        if (index) {
          pass.setIndexBuffer(index, wide === 4 ? 'uint32' : 'uint16')
          pass.drawIndexed(3 * triangles, copies, first)
        } else pass.draw(3 * triangles, copies, first)
      })
    if (shows) {
      // Written down apart and handed over first. So the pass that is open can stay so: to
      // put away four samples a dot and take them up again moves a lot of memory.
      const encoder = device.createCommandEncoder()
      shows.alone(alone.map(({ draw, small }) => ({ ...draw, split: !!small })))
      const pass = shows.begin(encoder, size, samplesOf(s.draw), turned(s.draw))
      frame(pass)
      const bare = bundles.flatMap(({ bare }) => bare ?? [])
      if (bare.length) pass.executeBundles(bare)
      single(pass, true)
      singly(pass, true)
      pass.end()
      // Pieces and copies that did not show in the last picture, but may in this one.
      if (shows.twice) {
        const pass = shows.more(encoder)
        frame(pass)
        const second = bundles.flatMap(({ second }) => second ?? [])
        if (second.length) pass.executeBundles(second)
        single(pass, true, true)
        singly(pass, true, true)
        pass.end()
      }
      shows.split([
        ...(list.told.repeated ? list.smalls() : []),
        ...mine.flatMap(({ drawn }) => (drawn.small?.made ? [drawn.offset] : [])),
      ])
      shows.end(encoder)
      ahead.push(encoder.finish())
      sendAhead()
    }
    return () => {
      const pass = openPass(s.draw)
      ask(pass)
      frame(pass)
      if (bundles.length) pass.executeBundles(bundles.map(({ full }) => full))
      single(pass, false)
      singly(pass, false)
      count.draws += list.told.repeated + mine.length
      set = {}
    }
  }

  const back = device.createShaderModule({
    code: `@group(0) @binding(0) var t:texture_2d<f32>;
    @vertex fn v(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,0.,1.);}
    @fragment fn f(@builtin(position) p:vec4f)->@location(0) vec4f{let s=vec2i(textureDimensions(t));return vec4f(textureLoad(t,vec2i(i32(p.x),s.y-1-i32(p.y)),0).rgb,1.);}`,
  })
  let presenter: GPURenderPipeline | undefined
  // What went to the card since the last picture, and what of older ones it still has to read.
  let handed = 0,
    unread = 0
  function present() {
    // Whoever has handed the picture over already leaves nothing to do here but this.
    if (!encoder) {
      way.settle()
      return weigh()
    }
    rest()
    forget()
    // What went right onto the page is there.
    if (
      !withheld &&
      shows &&
      ground.color[0]?.picture.used === epoch &&
      sheet.color[0]!.picture.used !== epoch
    ) {
      presenter ??= device.createRenderPipeline({
        layout: 'auto',
        vertex: { module: back },
        fragment: { module: back, targets: [{ format: shown }] },
      })
      const p = encoder.beginRenderPass({
        colorAttachments: [
          { view: shows.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store' },
        ],
      })
      p.setPipeline(presenter)
      p.setBindGroup(
        0,
        device.createBindGroup({
          layout: presenter.getBindGroupLayout(0),
          entries: [{ binding: 0, resource: sideView(ground.color[0]) }],
        }),
      )
      p.draw(3)
      p.end()
    }
    submit()
    way.settle()
    weigh()
  }
  /** What was handed over so far counts as unread until the card is through with it. */
  function weigh() {
    if (!handed) return
    const bytes = handed
    handed = 0
    unread += bytes
    void queue.onSubmittedWorkDone().then(() => (unread -= bytes))
  }

  // ---------------------------------------------------------------- sending pictures
  const isView = ArrayBuffer.isView
  const store = (k: number, usual = 0) => s.store[k] ?? usual
  function send(
    p: Picture,
    layer: number,
    level: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    format: number,
    type: number,
    from: Any,
    start = 0,
  ) {
    if (!from || !w || !h || !d) return
    open(p)
    if (p.used === epoch) submit()
    const flip = !!store(C.UNPACK_FLIP_Y_WEBGL),
      times = !!store(C.UNPACK_PREMULTIPLY_ALPHA_WEBGL)
    const origin: [number, number, number] = [x, y, z + layer]
    const skipRows = store(C.UNPACK_SKIP_ROWS),
      skip = store(C.UNPACK_SKIP_PIXELS)
    if (!isView(from)) {
      const bitmap = typeof ImageBitmap !== 'undefined' && from instanceof ImageBitmap
      // The layers of a stack lie below one another in the picture.
      const high = store(C.UNPACK_IMAGE_HEIGHT) || h
      for (let k = 0; k < d; k++)
        queue.copyExternalImageToTexture(
          { source: from, origin: [skip, skipRows + k * high], flipY: flip && !bitmap },
          {
            texture: p.gpu!,
            mipLevel: level,
            origin: [x, y, z + layer + k],
            premultipliedAlpha: times && !bitmap,
          },
          [w, h, 1],
        )
      return
    }
    const parts =
      format === C.RED || format === C.RED_INTEGER || format === C.DEPTH_COMPONENT
        ? 1
        : format === C.RG || format === C.RG_INTEGER
          ? 2
          : format === C.RGB || format === C.RGB_INTEGER
            ? 3
            : 4
    const packedType =
      type === C.UNSIGNED_INT_10F_11F_11F_REV ||
      type === C.UNSIGNED_INT_5_9_9_9_REV ||
      type === C.UNSIGNED_INT_2_10_10_10_REV
    const one = packedType ? 4 : bytesOf(type),
      texel = packedType ? 4 : one * parts
    const align = store(C.UNPACK_ALIGNMENT, 4),
      across = store(C.UNPACK_ROW_LENGTH) || w,
      row = Math.ceil((across * texel) / align) * align
    let bytes = new Uint8Array(
      from.buffer,
      from.byteOffset + start * ((from as Any).BYTES_PER_ELEMENT ?? 1),
    )
    const high = store(C.UNPACK_IMAGE_HEIGHT) || h
    let offset = skipRows * row + skip * texel + store(C.UNPACK_SKIP_IMAGES) * row * high
    const want = texelBytes(p.format)
    let bytesPerRow = row,
      rowsPerImage = high
    if (parts === 3 || flip || times || want !== texel) {
      const out = new Uint8Array(w * h * d * want),
        full =
          parts === 3
            ? type === C.FLOAT
              ? new Uint8Array(new Float32Array([1]).buffer)
              : type === C.HALF_FLOAT
                ? new Uint8Array(new Uint16Array([0x3c00]).buffer)
                : new Uint8Array(one).fill(255)
            : undefined
      if (want !== (parts === 3 ? 4 * one : texel))
        once(`Pictures of ${texel} bytes a point do not fit ${p.format}`)
      for (let k = 0; k < d; k++)
        for (let j = 0; j < h; j++) {
          const a = offset + k * row * high + (flip ? h - 1 - j : j) * row,
            b = (k * h + j) * w * want
          if (parts !== 3) out.set(bytes.subarray(a, a + w * texel), b)
          else
            for (let i = 0; i < w; i++) {
              out.set(bytes.subarray(a + i * texel, a + (i + 1) * texel), b + i * want)
              out.set(full!, b + i * want + texel)
            }
          if (times && texel === 4 && one === 1)
            for (let i = b; i < b + w * 4; i += 4)
              for (let c = 0; c < 3; c++) out[i + c] = (out[i + c] * out[i + 3] + 127) / 255
        }
      bytes = out
      offset = 0
      bytesPerRow = w * want
      rowsPerImage = h
    }
    if (isDepth(p.format)) return once('Depth cannot be sent from memory')
    // The browser sends all it is given, also what lies before the offset.
    const rows = rowsPerImage * (d - 1) + h
    const part = bytes.subarray(offset, Math.min(bytes.length, offset + rows * bytesPerRow))
    handed += part.byteLength
    queue.writeTexture(
      { texture: p.gpu!, mipLevel: level, origin },
      part,
      { bytesPerRow, rowsPerImage },
      [w, h, d],
    )
  }

  // Reading back takes a while with WebGPU: the buffer fills when the card is done.
  const waiting = new Set<Promise<unknown>>()
  function readBack(
    side: Side,
    x: number,
    y: number,
    w: number,
    h: number,
    done: (rows: Uint8Array) => void,
  ) {
    rest()
    open(side.picture)
    const texel = texelBytes(side.picture.format),
      row = Math.ceil((w * texel) / 256) * 256
    const buffer = device.createBuffer({ size: row * h, usage: card.COPY_DST | card.MAP_READ })
    begin().copyTextureToBuffer(
      { texture: side.picture.gpu!, mipLevel: side.level, origin: [x, y, side.layer] },
      { buffer, bytesPerRow: row },
      [w, h, 1],
    )
    side.picture.used = epoch
    const all = new Promise<void>((ok, no) =>
      later.push(() =>
        buffer.mapAsync(GPUMapMode.READ).then(() => {
          const from = new Uint8Array(buffer.getMappedRange()),
            out = new Uint8Array(w * h * texel)
          for (let j = 0; j < h; j++) out.set(from.subarray(j * row, j * row + w * texel), j * w * texel)
          buffer.destroy()
          done(out)
          ok()
        }, no),
      ),
    )
    waiting.add(all)
    void all.finally(() => waiting.delete(all))
    return all
  }
  const half = (n: number) => {
    const e = (n >> 10) & 31,
      m = n & 1023,
      v = e ? (e === 31 ? (m ? NaN : Infinity) : 2 ** (e - 15) * (1 + m / 1024)) : (2 ** -14 * m) / 1024
    return n >> 15 ? -v : v
  }
  // What the card kept, in the form that was asked for.
  function asAsked(rows: Uint8Array, kept: GPUTextureFormat, format: number, type: number) {
    const n = channels(kept),
      want = format === C.RED || format === C.RED_INTEGER ? 1 : format === C.RG ? 2 : 4,
      bits = 8 * (texelBytes(kept) / n)
    if (n === want && bits === 8 * bytesOf(type)) return rows
    const from =
      bits === 8 ? rows : bits === 16 ? new Uint16Array(rows.buffer) : new Float32Array(rows.buffer)
    const size = from.length / n
    const out =
      type === C.FLOAT
        ? new Float32Array(size * want)
        : type === C.HALF_FLOAT
          ? new Uint16Array(size * want)
          : new Uint8Array(size * want)
    for (let i = 0; i < size; i++)
      for (let c = 0; c < want; c++) {
        const v =
          c < n
            ? from[i * n + c]
            : c === 3
              ? type === C.HALF_FLOAT
                ? 0x3c00
                : type === C.FLOAT
                  ? 1
                  : 255
              : 0
        out[i * want + c] = c < n && bits === 16 && type === C.FLOAT ? half(v) : v
      }
    return new Uint8Array(out.buffer)
  }

  // ---------------------------------------------------------------- the context
  const attach = (attachment: number, side: Side | undefined, target: number) => {
    const f = target === C.READ_FRAMEBUFFER ? s.read : s.draw
    rest()
    if (side && target !== C.READ_FRAMEBUFFER) {
      side.picture.target = true
      open(side.picture)
    }
    if (attachment >= C.COLOR_ATTACHMENT0 && attachment < C.COLOR_ATTACHMENT0 + 16)
      f.color[attachment - C.COLOR_ATTACHMENT0] = side
    else f.depth = side
  }
  const bufferOf = (target: number) =>
    target === C.ELEMENT_ARRAY_BUFFER ? s.vertices.index : s.buffers.get(target)
  const makeBuffer = (b: Room, size: number) => {
    if (b.gpu && b.size === size && b.used !== epoch) return
    if (b.gpu) renewed++
    drop(b.gpu)
    b.size = size
    b.version = ++ids
    b.id = ++ids
    b.gpu = device.createBuffer({
      size: Math.max(16, Math.ceil(size / 4) * 4),
      usage: card.VERTEX | card.INDEX | card.UNIFORM | card.STORAGE | card.COPY_DST | card.COPY_SRC,
    })
  }
  const fill = (b: Room, at: number, data: Uint8Array) => {
    if (b.used === epoch) submitAll()
    // Nothing that is behind reads it, so nobody has to go first.
    else if (b.used < trailing) return way.first(() => write(b, at, data))
    write(b, at, data)
  }
  const write = (b: Room, at: number, data: Uint8Array) => {
    b.version = ++ids
    const size = data.byteLength
    if (at % 4) return once('A write that does not start on four bytes')
    handed += size
    const even = size & ~3
    if (even) queue.writeBuffer(b.gpu!, at, data as Any, 0, even)
    if (size > even) {
      if (at + size < b.size) once('A write that does not end on four bytes')
      const tail = new Uint8Array(4)
      tail.set(data.subarray(even))
      queue.writeBuffer(b.gpu!, at + even, tail)
    }
  }
  const view = (data: Any, at = 0, length = 0) =>
    data instanceof ArrayBuffer
      ? new Uint8Array(data)
      : new Uint8Array(
          data.buffer,
          data.byteOffset + at * (data.BYTES_PER_ELEMENT ?? 1),
          length
            ? length * (data.BYTES_PER_ELEMENT ?? 1)
            : data.byteLength - at * (data.BYTES_PER_ELEMENT ?? 1),
        )
  const setNumbers = (l: Location | null, v: ArrayLike<number>, from = 0, length = v.length) => {
    if (!l) return
    if (l.picture) {
      l.program.units.set(l.picture, v[from])
      return
    }
    for (const { stage, offset, stride, count: n, rows, columns } of l.places) {
      const d = l.program.data[stage],
        to: Float32Array | Int32Array = l.whole ? d.i : d.f
      let i = from
      for (let k = 0; k < n && i < from + length; k++)
        for (let c = 0; c < columns; c++)
          for (let r = 0; r < rows; r++) to[(offset + k * stride) / 4 + c * 4 + r] = noughted(v[i++])
      d.dirty = true
    }
  }
  const pointer = (
    i: number,
    size: number,
    type: number,
    normal: boolean,
    stride: number,
    offset: number,
    whole: boolean,
  ) => {
    Object.assign(s.vertices.at[i], {
      buffer: s.buffers.get(C.ARRAY_BUFFER),
      size,
      type,
      normal,
      stride,
      offset,
      whole,
    })
    s.vertices.version = ++ids
  }
  const extensions: Record<string, Any> = {
    EXT_color_buffer_float: {},
    EXT_color_buffer_half_float: {},
    OES_texture_float_linear: has('float32-filterable') ? {} : null,
    EXT_float_blend: has('float32-blendable') ? {} : null,
    EXT_texture_filter_anisotropic: {
      TEXTURE_MAX_ANISOTROPY_EXT: 0x84fe,
      MAX_TEXTURE_MAX_ANISOTROPY_EXT: 0x84ff,
    },
    KHR_parallel_shader_compile: { COMPLETION_STATUS_KHR: 0x91b1 },
    WEBGL_multi_draw: {
      multiDrawElementsWEBGL(
        mode: number,
        counts: Any,
        ca: number,
        type: number,
        offsets: Any,
        oa: number,
        n: number,
      ) {
        const p = ready(mode, true)
        if (p) drawList(p, type, counts, ca, offsets, oa, undefined, 0, n)
      },
      multiDrawElementsInstancedWEBGL(
        mode: number,
        counts: Any,
        ca: number,
        type: number,
        offsets: Any,
        oa: number,
        copies: Any,
        na: number,
        n: number,
      ) {
        const p = ready(mode, true)
        if (p) drawList(p, type, counts, ca, offsets, oa, copies, na, n)
      },
    },
    // Not of WebGL: a way to the card itself, for what it can do alone (card.ts).
    MARQUETRY_card: {
      device,
      /** Goes up when what was asked of the card so far has been handed over. */
      epoch: () => epoch,
      submit,
      /**
       * Where the work that belongs before the next draw is written down. With `reads`, what was
       * cleared and not drawn into yet is empty by then as well.
       */
      encoder(reads = false) {
        if (reads) rest()
        endPass()
        return begin()
      },
      /** Called once the present work is handed over. */
      after: (then: () => void) => void later.push(then),
      stock,
      hands: (bytes: number) => void (handed += bytes),
      behind: () => handed + unread,
      weigh,
      /** What the card calls a picture. It is taken to be read before the next draw. */
      textureOf(picture: WebGLTexture) {
        const p = picture as Picture
        p.used = epoch
        return p.gpu!
      },
      /** A picture that the card fills by itself, for the programs. It may take the place of `was`. */
      pictureFrom(gpu: GPUTexture, was?: WebGLTexture): WebGLTexture {
        const p = (was as Picture | undefined) ?? pictureOf('2d')
        Object.assign(p, {
          gpu,
          format: gpu.format,
          w: gpu.width,
          h: gpu.height,
          levels: gpu.mipLevelCount,
        })
        if (was) renew(p)
        p.set[C.TEXTURE_MIN_FILTER] = p.set[C.TEXTURE_MAG_FILTER] = C.NEAREST
        return p
      },
      /** Pictures in blocks that were kept, where the card knows such. */
      blocks: pack && {
        /**
         * Says who is told of each picture that was packed, or that can't be, and who knows which
         * hold nothing but slopes for the light.
         */
        kept(by: KeepsBlocks, slopes: (picture: WebGLTexture) => boolean) {
          keepsBlocks = by
          isSlopes = slopes
        },
        lay(bytes: Uint8Array<ArrayBuffer>, w: number, h: number, colour: boolean, skip = 0) {
          const sends = (count: number) => void (handed += count)
          const { gpu, step } = layBlocks(device, bytes, w, h, colour, skip, sends)
          return {
            step,
            /** Has a picture on the card be this one from now on. */
            place(picture: WebGLTexture) {
              rest()
              const p = picture as Picture
              wrote(p)
              swap(p, gpu)
            },
            end: () => gpu.destroy(),
          }
        },
        /** Has a picture on the card be what another one is from now on. That one is empty then. */
        take(picture: WebGLTexture, from: WebGLTexture) {
          const p = picture as Picture,
            other = from as Picture
          if (!other.gpu) return
          rest()
          const { gpu } = other
          other.gpu = undefined
          loose.delete(other)
          wrote(p)
          swap(p, gpu)
          loose.add(p)
        },
        /** This one is known to look worse in blocks, so it isn't tried. */
        never: (picture: WebGLTexture) => void ((picture as Picture).tried = (picture as Picture).told),
        /** Lets go of the finest sizes of a packed picture. False, and nothing done, where that can't be. */
        shrink(picture: WebGLTexture, sizes: number) {
          const p = picture as Picture & { gpu: GPUTexture }
          if (!p.gpu || !p.format.startsWith('bc') || p.kind !== '2d' || p.d > 1) return false
          if (sizes >= p.levels || (p.w >> sizes) % 4 || (p.h >> sizes) % 4) return false
          rest()
          swap(p, fewerBlocks(device, begin(), p, sizes))
          return true
        },
      },
      /** Draw as many triangles as the card has counted. */
      drawIndirect(
        index: GPUBuffer,
        args: GPUBuffer,
        offset: number,
        kept?: { by: Repeats; as: number; shows?: Shows },
        inBlocks = false,
        triangles = 0,
      ) {
        const p = ready(C.TRIANGLES, true, triangles)
        if (!p) return undefined
        const program = s.program!
        const { data, about } = program
        const bare = kept?.shows && bareOf('bare', triangles)
        // As if it had no program yet.
        if (bare && isComing(bare)) return undefined
        if (inBlocks) {
          // Its list has no corners, so it can only be drawn by way of what shows of it.
          if (!bare) return void once('A group in blocks was drawn in another way')
          const what = Object.assign(drawn(index, args, offset), {
            bare,
            small: smallOf(kept!.as, triangles),
          })
          late.push({
            drawn: what,
            shows: kept.shows!,
            data: data.map(({ b }) => b.slice()),
            program,
          })
          kept.by.note(kept.as, what)
          return true
        }
        p.setIndexBuffer(index, 'uint32')
        set.index = undefined
        p.drawIndexedIndirect(args, offset)
        if (kept && !about!.blocks.length) kept.by.note(kept.as, drawn(index, args, offset))
        return !!bare
      },
      /** A list of draws that are written down and repeated, for one camera. */
      repeats: againOn(device, drop),
      shows: () => showsOf(device, names(), (then) => void later.push(then), stock),
      fresh,
      fits: (list) => list.into === intoOf(s.draw),
      catches: (shows: Shows) => void (catching = { shows, f: s.draw, triangles: 0, list: [] }),
      stays: (list: Balls) => void (within = list),
      way,
      trails,
      first,
      whenever,
      settle: () => way.settle(),
      apart: (on: boolean) => void (apart = on),
      withholds: (on: boolean) => void (withheld = on),
      sheet() {
        makeGround()
        return ground.color[0]!.picture.gpu!
      },
      page: shows && { next: () => shows.getCurrentTexture(), format: shown },
      straight(on: boolean) {
        if (on && (!shows || keeps || withheld)) return false
        if (s.draw === (on ? ground : sheet)) s.draw = on ? sheet : ground
        return on
      },
      /** Make all draws of such a list that were not made the usual way. */
      repeat(list: Repeats, shows?: Shows) {
        let paint: (() => void) | undefined
        // What shows of it is found out ahead of all that only its colours need.
        const find = () => (paint = finds(list, shows))
        if (!shows) find()
        else {
          way.first(find)
          way.settle()
        }
        paint?.()
      },
    } satisfies Card,
  }
  const L = device.limits
  const state = (k: number, v: () => Any) => [k, v] as const
  const parameters = new Map<number, () => Any>([
    state(C.MAX_TEXTURE_IMAGE_UNITS, () => Math.min(32, L.maxSampledTexturesPerShaderStage)),
    state(C.MAX_VERTEX_TEXTURE_IMAGE_UNITS, () => Math.min(32, L.maxSampledTexturesPerShaderStage)),
    state(C.MAX_COMBINED_TEXTURE_IMAGE_UNITS, () => 64),
    state(C.MAX_TEXTURE_SIZE, () => L.maxTextureDimension2D),
    state(C.MAX_CUBE_MAP_TEXTURE_SIZE, () => L.maxTextureDimension2D),
    state(C.MAX_3D_TEXTURE_SIZE, () => L.maxTextureDimension3D),
    state(C.MAX_ARRAY_TEXTURE_LAYERS, () => L.maxTextureArrayLayers),
    state(C.MAX_RENDERBUFFER_SIZE, () => L.maxTextureDimension2D),
    state(C.MAX_VERTEX_ATTRIBS, () => 16),
    state(C.MAX_VERTEX_UNIFORM_VECTORS, () => 4096),
    state(C.MAX_FRAGMENT_UNIFORM_VECTORS, () => 4096),
    state(C.MAX_VARYING_VECTORS, () => L.maxInterStageShaderVariables),
    state(C.MAX_UNIFORM_BUFFER_BINDINGS, () => 24),
    state(C.MAX_SAMPLES, () => 4),
    state(C.SAMPLES, () => 0),
    state(C.MAX_DRAW_BUFFERS, () => 8),
    state(C.MAX_COLOR_ATTACHMENTS, () => 8),
    state(0x84ff, () => 16),
    state(C.VERSION, () => 'WebGL 2.0 (Marquetry over WebGPU)'),
    state(C.SHADING_LANGUAGE_VERSION, () => 'WebGL GLSL ES 3.00'),
    state(C.VENDOR, () => 'Marquetry'),
    state(C.RENDERER, () => 'WebGPU'),
    state(C.SCISSOR_BOX, () => new Int32Array(s.scissor)),
    state(C.VIEWPORT, () => new Int32Array(s.viewport)),
    state(C.VERTEX_ARRAY_BINDING, () => (s.vertices === plainVertices ? null : s.vertices)),
    state(C.IMPLEMENTATION_COLOR_READ_FORMAT, () => C.RGBA),
    state(C.IMPLEMENTATION_COLOR_READ_TYPE, () => C.UNSIGNED_BYTE),
    state(C.CURRENT_PROGRAM, () => s.program ?? null),
    state(C.ACTIVE_TEXTURE, () => C.TEXTURE0 + s.unit),
    state(C.DRAW_FRAMEBUFFER_BINDING, () => (s.draw === ground ? null : s.draw)),
    state(C.READ_FRAMEBUFFER_BINDING, () => (s.read === ground ? null : s.read)),
    state(C.TEXTURE_BINDING_2D, () => units[s.unit]['2d'] ?? null),
    state(C.ARRAY_BUFFER_BINDING, () => s.buffers.get(C.ARRAY_BUFFER) ?? null),
    state(C.ELEMENT_ARRAY_BUFFER_BINDING, () => s.vertices.index ?? null),
  ])
  const change =
    <A extends Any[]>(f: (...a: A) => void) =>
    (...a: A) => {
      f(...a)
      changed = true
    }
  const none = () => {}
  // For timing: finishes that are laid on in one colour, by the names of their materials.
  const dulled = (text: string) => {
    if (!(dull.length || cornered.length) || !text.includes('out highp vec4 pc_fragColor')) return text
    const name = /^#define SHADER_NAME *(.*)$/m.exec(text)?.[1].trim() ?? ''
    if (cornered.includes(name)) {
      console.info(`Finished at its corners: ${name}`)
      return text.replace(/^(#version.*\n)?/, '$1#define FINISH_AT_CORNERS\n')
    }
    if (!dull.some((one) => one === 'all' || one === (name || 'unnamed'))) return text
    console.info(`One colour: ${name || 'unnamed'}`)
    const kept = text.replace(/\bvoid\s+main\s*\(\s*(?:void)?\s*\)/, 'void laidOn()')
    return kept + '\nvoid main() { pc_fragColor = vec4(0.2, 0.3, 0.1, 1.0); }\n'
  }
  const turn = (p: Picture, k: number, v: number) => {
    if (p.set[k] === v) return
    p.set[k] = v
    p.reads = []
    if (p.listed) renewed++
  }

  const gl: Any = {
    ...C,
    canvas,
    get drawingBufferWidth() {
      return canvas.width
    },
    get drawingBufferHeight() {
      return canvas.height
    },
    drawingBufferColorSpace: 'srgb',
    unpackColorSpace: 'srgb',
    getContextAttributes: () => ({
      alpha: false,
      antialias: false,
      depth: true,
      stencil: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    }),
    isContextLost: () => false,
    getExtension: (name: string) => extensions[name] ?? null,
    getSupportedExtensions: () => Object.keys(extensions).filter((k) => extensions[k]),
    getParameter(k: number) {
      if (parameters.has(k)) return parameters.get(k)!()
      if (k in s.store) return s.store[k]
      // How a list of numbers is read when a part of it is sent. Nothing special at first.
      const parts = ['ROW_LENGTH', 'IMAGE_HEIGHT', 'SKIP_ROWS', 'SKIP_PIXELS', 'SKIP_IMAGES'] as const
      if (parts.some((name) => k === C[`UNPACK_${name}`])) return 0
      once('Nothing known about parameter 0x' + k.toString(16))
      return null
    },
    getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
    getError: () => 0,
    getInternalformatParameter: () => new Int32Array([4]),
    makeXRCompatible: async () => {},

    enable: change((k: number) => void on.add(k)),
    disable: change((k: number) => void on.delete(k)),
    isEnabled: (k: number) => on.has(k),
    hint: none,
    lineWidth: none,
    pixelStorei: (k: number, v: Any) => void (s.store[k] = v),
    viewport: (...v: number[]) => void (s.viewport = v),
    scissor: (...v: number[]) => void (s.scissor = v),
    clearColor: (...v: number[]) => void (s.color = v),
    clearDepth: (v: number) => void (s.depth = v),
    clearStencil: (v: number) => void (s.stencil = v),
    colorMask: change((...v: boolean[]) => void (s.mask = v)),
    depthMask: change((v: boolean) => void (s.depthMask = v)),
    depthFunc: change((v: number) => void (s.depthFunc = v)),
    depthRange: none,
    cullFace: change((v: number) => void (s.cull = v)),
    frontFace: change((v: number) => void (s.front = v)),
    polygonOffset: change((...v: number[]) => void (s.offset = v)),
    blendFunc: change((a: number, b: number) => void (s.blend = [a, b, a, b])),
    blendFuncSeparate: change((...v: number[]) => void (s.blend = v)),
    blendEquation: change((v: number) => void (s.equation = [v, v])),
    blendEquationSeparate: change((...v: number[]) => void (s.equation = v)),
    blendColor: (...v: number[]) => void (s.constant = v),
    stencilFunc: change((...v: number[]) => void (s.stencilFunc = v)),
    stencilOp: change((...v: number[]) => void (s.stencilOp = v)),
    stencilMask: change((v: number) => void (s.stencilMask = v)),
    sampleCoverage: none,

    clear: (mask: number) => clear(mask),
    clearBufferuiv: (_: number, i: number, v: ArrayLike<number>) =>
      clear(C.COLOR_BUFFER_BIT, Array.from(v), i),
    clearBufferiv: (_: number, i: number, v: ArrayLike<number>) =>
      clear(C.COLOR_BUFFER_BIT, Array.from(v), i),
    clearBufferfv: (what: number, i: number, v: ArrayLike<number>) =>
      what === C.DEPTH
        ? clear(C.DEPTH_BUFFER_BIT, undefined, undefined, v[0])
        : clear(C.COLOR_BUFFER_BIT, Array.from(v), i),

    createBuffer: (): Room => ({ id: ++ids, size: 0, used: 0, version: 0 }),
    isBuffer: (b: Room) => !!b,
    deleteBuffer(b: Room | null) {
      if (!b) return
      drop(b.gpu)
      unlist(b)
      b.gpu = undefined
    },
    bindBuffer(target: number, b: Room | null) {
      if (target === C.ELEMENT_ARRAY_BUFFER) s.vertices.index = b ?? undefined
      else if (b) s.buffers.set(target, b)
      else s.buffers.delete(target)
    },
    bindBufferBase(target: number, i: number, b: Room | null) {
      s.points[i] = b ? { room: b, offset: 0 } : undefined
    },
    bindBufferRange(target: number, i: number, b: Room, offset: number, size: number) {
      s.points[i] = { room: b, offset, size }
    },
    bufferData(target: number, data: Any, usage: number, at = 0, length = 0) {
      const b = bufferOf(target)!
      if (target === C.PIXEL_PACK_BUFFER) {
        b.size = typeof data === 'number' ? data : data.byteLength
        b.bytes = new Uint8Array(b.size)
        return
      }
      const bytes = typeof data === 'number' ? undefined : view(data, at, length)
      makeBuffer(b, bytes ? bytes.byteLength : data)
      if (bytes) fill(b, 0, bytes)
      // Short ones are kept, as triangles may yet be made to share corners.
      unlist(b)
      if (bytes && target === C.ELEMENT_ARRAY_BUFFER && bytes.length <= 65536)
        b.list = { bytes: bytes.slice(), shared: new Map() }
    },
    bufferSubData(target: number, to: number, data: Any, at = 0, length = 0) {
      const b = bufferOf(target)!
      unlist(b)
      fill(b, to, view(data, at, length))
    },
    getBufferSubData(target: number, at: number, to: Any, start = 0, length = 0) {
      const v = view(to, start, length),
        from = bufferOf(target)!.bytes!
      v.set(from.subarray(at, at + v.length))
    },

    createVertexArray: newVertices,
    deleteVertexArray(v: Vertices | null) {
      if (!v) return
      for (const { woven } of v.feeds.values()) drop(woven)
      v.feeds.clear()
    },
    bindVertexArray: (v: Vertices | null) => void (s.vertices = v ?? plainVertices),
    enableVertexAttribArray(i: number) {
      s.vertices.at[i].on = true
      s.vertices.version = ++ids
    },
    disableVertexAttribArray(i: number) {
      s.vertices.at[i].on = false
      s.vertices.version = ++ids
    },
    vertexAttribDivisor(i: number, n: number) {
      s.vertices.at[i].divisor = n
      s.vertices.version = ++ids
    },
    vertexAttribPointer: (
      i: number,
      size: number,
      type: number,
      normal: boolean,
      stride: number,
      offset: number,
    ) => pointer(i, size, type, normal, stride, offset, false),
    vertexAttribIPointer: (i: number, size: number, type: number, stride: number, offset: number) =>
      pointer(i, size, type, false, stride, offset, true),

    createShader: (type: number): Shader => ({ type, text: noText }),
    shaderSource: (x: Shader, text: string) => void (x.text = texts.keep(dulled(text))),
    getShaderSource: (x: Shader) => x.text.read(),
    compileShader: none,
    deleteShader: none,
    getShaderParameter: () => true,
    getShaderInfoLog: () => '',
    createProgram(): Program {
      const p: Program = {
        id: ++ids,
        shaders: [],
        asked: new Map(),
        sources: [],
        writes: new Set(),
        stages: new Map(),
        data: [],
        units: new Map(),
        active: [],
        locations: new Map(),
        points: [],
        ways: { next: new Map() },
        bounds: 0,
        at: new Uint32Array(),
        need: 0,
      }
      programs.add(p)
      return p
    },
    attachShader: (p: Program, x: Shader) => void p.shaders.push(x),
    detachShader: none,
    bindAttribLocation: none,
    linkProgram(p: Program) {
      try {
        link(p)
      } catch (e) {
        p.failed = String((e as Error).message)
        once('Program: ' + p.failed.slice(0, 600))
      }
    },
    validateProgram: none,
    deleteProgram: (p: Program | null) => void (p && programs.delete(p)),
    useProgram: (p: Program | null) => void (s.program = p ?? undefined),
    getProgramInfoLog: (p: Program) => p.failed ?? '',
    getProgramParameter: (p: Program, k: number) =>
      k === C.ACTIVE_UNIFORMS
        ? p.active.length
        : k === C.ACTIVE_ATTRIBUTES
          ? (p.about?.attributes.length ?? 0)
          : k === C.LINK_STATUS
            ? !p.failed
            : true,
    getActiveUniform: (p: Program, i: number) => p.active[i],
    getActiveAttrib(p: Program, i: number) {
      const a = p.about!.attributes[i]
      return { name: a.name, size: 1, type: typeNames[a.type] }
    },
    getAttribLocation: (p: Program, name: string) =>
      p.about?.attributes.find((a) => a.name === name)?.location ?? -1,
    getUniformLocation: (p: Program, name: string) => p.locations.get(name) ?? null,
    getUniformBlockIndex: (p: Program, name: string) => {
      const i = p.about!.blocks.findIndex((b) => b.name === name)
      return i < 0 ? C.INVALID_INDEX : i
    },
    uniformBlockBinding: (p: Program, i: number, point: number) => void (p.points[i] = point),

    createTexture: () => ({ ...pictureOf('2d'), kind: undefined }),
    isTexture: (p: Picture | null) => !!p?.gpu,
    deleteTexture(p: Picture | null) {
      if (!p?.gpu) return
      leave(p)
      renew(p)
      p.gpu = undefined
      for (const u of units) for (const k in u) if (u[k] === p) u[k] = undefined
    },
    activeTexture: (n: number) => void (s.unit = n - C.TEXTURE0),
    bindTexture(target: number, p: Picture | null) {
      const [kind] = targetOf(target)
      if (p) p.kind ??= kind
      units[s.unit][kind] = p ?? undefined
    },
    texParameteri: (t: number, k: number, v: number) => turn(boundTo(t)!, k, v),
    texParameterf: (t: number, k: number, v: number) => turn(boundTo(t)!, k, v),
    getTexParameter: (t: number, k: number) => boundTo(t)!.set[k] ?? (k === 0x84fe ? 1 : null),
    generateMipmap(t: number) {
      rest()
      halve(boundTo(t)!)
    },
    texStorage2D(t: number, levels: number, format: number, w: number, h: number) {
      const p = boundTo(t)!
      allot(p, formatOf(format), w, h, p.kind === 'cube' ? 6 : 1, levels)
    },
    texStorage3D: (t: number, levels: number, format: number, w: number, h: number, d: number) =>
      allot(boundTo(t)!, formatOf(format), w, h, d, levels),
    texImage2D(t: number, level: number, inside: number, ...a: Any[]) {
      const p = boundTo(t)!,
        [, layer] = targetOf(t)
      const short = a.length < 6
      const from = short ? a[2] : a[5],
        w = short ? from.width : a[0],
        h = short ? from.height : a[1],
        format = short ? a[0] : a[3],
        type = short ? a[1] : a[4]
      if (!level && (!p.gpu || p.w !== w || p.h !== h || !layer))
        if (!(p.kind === 'cube' && layer))
          allot(p, formatOf(inside, type), w, h, p.kind === 'cube' ? 6 : 1, 1, 1, !from)
      if (level >= p.levels) deepen(p)
      if (level >= p.levels) return once('A step of a picture without room')
      send(p, layer, level, 0, 0, 0, w, h, 1, format, type, from, a[6])
    },
    texImage3D(
      t: number,
      level: number,
      inside: number,
      w: number,
      h: number,
      d: number,
      _b: number,
      format: number,
      type: number,
      from: Any,
    ) {
      const p = boundTo(t)!
      if (!level) allot(p, formatOf(inside, type), w, h, d, 1)
      send(p, 0, level, 0, 0, 0, w, h, d, format, type, from)
    },
    texSubImage2D(t: number, level: number, x: number, y: number, ...a: Any[]) {
      const p = boundTo(t)!,
        [, layer] = targetOf(t)
      if (a.length < 5) send(p, layer, level, x, y, 0, a[2].width, a[2].height, 1, a[0], a[1], a[2])
      else send(p, layer, level, x, y, 0, a[0], a[1], 1, a[2], a[3], a[4], a[5])
    },
    texSubImage3D: (
      t: number,
      level: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      format: number,
      type: number,
      from: Any,
      at?: number,
    ) => send(boundTo(t)!, 0, level, x, y, z, w, h, d, format, type, from, at),
    copyTexSubImage2D(
      t: number,
      level: number,
      tx: number,
      ty: number,
      x: number,
      y: number,
      w: number,
      h: number,
    ) {
      rest()
      const from = s.read.color[s.read === ground ? 0 : s.read.read - C.COLOR_ATTACHMENT0]!
      copy(from, x, y, { picture: boundTo(t)!, level, layer: targetOf(t)[1] }, tx, ty, w, h)
    },
    copyTexSubImage3D(
      t: number,
      level: number,
      tx: number,
      ty: number,
      tz: number,
      x: number,
      y: number,
      w: number,
      h: number,
    ) {
      rest()
      const from = s.read.color[s.read === ground ? 0 : s.read.read - C.COLOR_ATTACHMENT0]!
      copy(from, x, y, { picture: boundTo(t)!, level, layer: tz }, tx, ty, w, h)
    },

    createRenderbuffer: () => pictureOf('2d'),
    isRenderbuffer: (p: Any) => !!p,
    deleteRenderbuffer(p: Picture | null) {
      if (p) leave(p)
    },
    bindRenderbuffer: (_t: number, p: Picture | null) => void (s.renderbuffer = p ?? undefined),
    renderbufferStorage: (_t: number, format: number, w: number, h: number) =>
      hold(s.renderbuffer!, formatOf(format), w, h),
    renderbufferStorageMultisample: (
      _t: number,
      samples: number,
      format: number,
      w: number,
      h: number,
    ) => hold(s.renderbuffer!, formatOf(format), w, h, samples > 1 ? 4 : 1),
    createFramebuffer: (): Frame => ({ color: [], draws: [true], read: C.COLOR_ATTACHMENT0 }),
    isFramebuffer: (f: Any) => !!f,
    deleteFramebuffer(f: Frame | null) {
      if (!f) return
      if (passOf === f) endPass()
      f.clear = undefined
      if (s.draw === f) s.draw = ground
      if (s.read === f) s.read = ground
    },
    bindFramebuffer(target: number, f: Frame | null) {
      if (target !== C.READ_FRAMEBUFFER) s.draw = f ?? ground
      if (target !== C.DRAW_FRAMEBUFFER) s.read = f ?? ground
    },
    checkFramebufferStatus: () => C.FRAMEBUFFER_COMPLETE,
    framebufferTexture2D: (t: number, at: number, side: number, p: Picture | null, level: number) =>
      attach(at, p ? { picture: p, level, layer: targetOf(side)[1] } : undefined, t),
    framebufferTextureLayer: (t: number, at: number, p: Picture | null, level: number, layer: number) =>
      attach(at, p ? { picture: p, level, layer } : undefined, t),
    framebufferRenderbuffer: (t: number, at: number, _r: number, p: Picture | null) =>
      attach(at, p ? { picture: p, level: 0, layer: 0 } : undefined, t),
    drawBuffers(list: number[]) {
      const f = s.draw
      const now = f.color.map((_, i) => list[i] !== undefined && list[i] !== C.NONE)
      if (f !== ground) {
        if (passOf === f && now.join() !== f.draws.join()) rest()
        f.draws = list.map((n) => n !== C.NONE)
      }
    },
    readBuffer: (n: number) => void (s.read.read = n),
    invalidateFramebuffer: none,
    blitFramebuffer(
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      a0: number,
      b0: number,
      a1: number,
      b1: number,
      mask: number,
      filter: number,
    ) {
      // The pass that ends here has made the mean already, if nothing else wants to be done first.
      const made = passOf === s.read && ![...cleared].some((f) => f.clear) ? passMean : undefined
      rest()
      const { read, draw } = s
      if (read === ground || draw === ground) makeGround()
      if (mask & C.COLOR_BUFFER_BIT) {
        const from = read.color[read === ground ? 0 : read.read - C.COLOR_ATTACHMENT0]
        const same = x1 - x0 === a1 - a0 && y1 - y0 === b1 - b0
        if (from)
          for (const to of targetsOf(draw)) {
            if (!to) continue
            const { mean } = from.picture
            if (from.picture.samples > 1 && !same) mean && stretch(from, mean, to, [a1 - a0, b1 - b0])
            else if (from.picture.samples > 1) {
              if (made && made.picture === to.picture && !to.level) continue
              const p = begin().beginRenderPass({
                colorAttachments: [
                  {
                    view: sideView(from),
                    resolveTarget: sideView(to),
                    loadOp: 'load',
                    storeOp: 'store',
                  },
                ],
              })
              p.end()
              from.picture.used = to.picture.used = epoch
              from.picture.mean = to
              to.picture.meanOf = from.picture
            } else if (same) copy(from, x0, y0, to, a0, b0, x1 - x0, y1 - y0)
            else
              paint(
                from,
                [x0, y0, x1 - x0, y1 - y0],
                to,
                [a0, b0, a1 - a0, b1 - b0],
                filter === C.LINEAR,
              )
          }
      }
      if (mask & C.DEPTH_BUFFER_BIT && read.depth && draw.depth) {
        const from = read.depth,
          to = draw.depth
        // Never stretched, as WebGL has it.
        const [ax, ay, w, h] = [Math.min(a0, a1), Math.min(b0, b1), Math.abs(a1 - a0), Math.abs(b1 - b0)]
        const shift = [Math.min(x0, x1) - ax, Math.min(y0, y1) - ay]
        if (
          !shift[0] &&
          !shift[1] &&
          w >= to.picture.w &&
          h >= to.picture.h &&
          from.picture.samples === 1 &&
          !from.picture.turned === !to.picture.turned &&
          from.picture.format === to.picture.format &&
          from.picture.w === to.picture.w &&
          from.picture.h === to.picture.h
        )
          begin().copyTextureToTexture({ texture: from.picture.gpu! }, { texture: to.picture.gpu! }, [
            to.picture.w,
            to.picture.h,
            1,
          ])
        else {
          const many = from.picture.samples > 1,
            format = to.picture.format,
            turns = !from.picture.turned !== !to.picture.turned
          const pipeline = helper(
            `depth ${many} ${format} ${turns}`,
            `@group(0) @binding(0) var t:texture_depth_${many ? 'multisampled_' : ''}2d;@group(0) @binding(1) var<uniform> r:vec4f;
            @fragment fn f(i:V)->@builtin(frag_depth) f32{return ${turns ? '1.-' : ''}textureLoad(t,vec2i(i.p.xy+r.xy),0);}`,
            {
              fragment: { targets: [] } as Any,
              depthStencil: { format, depthWriteEnabled: true, depthCompare: 'always' },
            },
          )
          const uniform = device.createBuffer({
            size: 16,
            usage: GPUBufferUsage.UNIFORM,
            mappedAtCreation: true,
          })
          new Float32Array(uniform.getMappedRange()).set(shift)
          uniform.unmap()
          doomed.push(uniform)
          const p = begin().beginRenderPass({
            colorAttachments: [],
            depthStencilAttachment: {
              view: sideView(to),
              depthLoadOp: !ax && !ay && w >= to.picture.w && h >= to.picture.h ? 'clear' : 'load',
              depthClearValue: 0,
              depthStoreOp: 'store',
              ...(format.includes('stencil')
                ? { stencilLoadOp: 'load' as const, stencilStoreOp: 'store' as const }
                : {}),
            },
          })
          p.setPipeline(pipeline)
          p.setBindGroup(
            0,
            device.createBindGroup({
              layout: pipeline.getBindGroupLayout(0),
              entries: [
                {
                  binding: 0,
                  resource: from.picture.gpu!.createView({ aspect: 'depth-only' }),
                },
                { binding: 1, resource: { buffer: uniform } },
              ],
            }),
          )
          p.setScissorRect(ax, ay, Math.min(w, to.picture.w - ax), Math.min(h, to.picture.h - ay))
          p.draw(3)
          p.end()
        }
        from.picture.used = to.picture.used = epoch
      }
    },
    readPixels(x: number, y: number, w: number, h: number, format: number, type: number, to: Any) {
      const f = s.read
      if (f === ground) makeGround()
      const from = f.color[f === ground ? 0 : f.read - C.COLOR_ATTACHMENT0]!
      const pack = s.buffers.get(C.PIXEL_PACK_BUFFER)
      if (!pack) once('A picture is read at once, which WebGPU cannot do: it arrives later')
      const out = pack ? pack.bytes!.subarray(to ?? 0) : view(to)
      void readBack(from, x, y, w, h, (rows) => {
        const got = asAsked(rows, from.picture.format, format, type)
        out.set(got.subarray(0, out.length))
      })
    },

    fenceSync() {
      submit()
      const sync = { done: false }
      void Promise.allSettled([...waiting, queue.onSubmittedWorkDone()]).then(() => (sync.done = true))
      return sync
    },
    clientWaitSync: (x: { done: boolean }) => (x.done ? C.ALREADY_SIGNALED : C.TIMEOUT_EXPIRED),
    getSyncParameter: (x: { done: boolean }) => (x.done ? C.SIGNALED : C.UNSIGNALED),
    deleteSync: none,
    flush: submit,
    finish: submit,
    createQuery: (): Question => ({ ready: false, result: false, ended: false, parts: 0 }),
    deleteQuery: none,
    beginQuery(_t: number, q: Question) {
      Object.assign(q, { ready: false, result: false, ended: false })
      asking = q
    },
    endQuery() {
      if (!asking) return
      if (counting) pass!.endOcclusionQuery()
      counting = false
      asking.ended = true
      settle(asking)
      asking = undefined
    },
    getQueryParameter: (q: Question, k: number) => (k === C.QUERY_RESULT_AVAILABLE ? q.ready : q.result),

    drawArrays(mode: number, first: number, n: number) {
      gl.drawArraysInstanced(mode, first, n, 1)
    },
    drawArraysInstanced(mode: number, first: number, n: number, copies: number) {
      const p = n && copies ? ready(mode) : undefined
      if (!p) return
      share(copies)
      const waits = caught(mode, n, 0, first, copies)
      within = undefined
      if (!waits) p.draw(n, copies, first)
    },
    drawElements: (mode: number, n: number, type: number, offset: number) =>
      gl.drawElementsInstanced(mode, n, type, offset, 1),
    drawElementsInstanced(mode: number, n: number, type: number, offset: number, copies: number) {
      if (!n || !copies) return
      const p = ready(mode)
      if (!p) return
      share(copies)
      const waits = caught(mode, n, type, offset / wideOf(type), copies)
      within = undefined
      if (waits) return
      indexed(p, type)
      p.drawIndexed(n, copies, offset / wideOf(type))
    },
  }
  for (const [n, size] of [
    ['1', 1],
    ['2', 2],
    ['3', 3],
    ['4', 4],
  ] as const)
    for (const t of ['f', 'i', 'ui']) {
      gl[`uniform${n}${t}`] = (l: Location | null, ...v: number[]) => setNumbers(l, v)
      gl[`uniform${n}${t}v`] = (
        l: Location | null,
        v: ArrayLike<number>,
        from?: number,
        length?: number,
      ) => setNumbers(l, v, from, length || undefined)
      if (t === 'f' && size > 1)
        gl[`uniformMatrix${n}fv`] = (l: Location | null, _t: boolean, v: ArrayLike<number>) =>
          setNumbers(l, v)
      gl[`vertexAttrib${n}fv`] = (i: number, value: ArrayLike<number>) => {
        const all = unsaid.map((v, k) => (k < size ? value[k] : v))
        if (s.vertices.fixed.get(i)?.join() === all.join()) return
        s.vertices.fixed.set(i, all)
        s.vertices.version = ++ids
      }
    }
  /** The picture on the page, the lowest row first. What went right onto it is kept only after `readable`. */
  const read = async () => {
    makeGround()
    const { w, h } = ground.color[0]!.picture
    let out: Uint8Array | undefined
    const done = readBack(ground.color[0]!, 0, 0, w, h, (rows) => (out = rows))
    submit()
    await done
    return { w, h, rows: out! }
  }
  return {
    gl: gl as WebGL2RenderingContext,
    device,
    count,
    makes,
    /**
     * Puts all finishes for small triangles into words, for a file, and has those made that finish many. Gives
     * how many were written, and how many ways of drawing asked for one. The others were refused.
     */
    async writeSmall() {
      let written = 0
      for (const one of smalls.values()) {
        if (!one.texts()) continue
        written++
        one.make?.()
      }
      while (makes.owes()) await new Promise((done) => setTimeout(done))
      return [written, smalls.size]
    },
    stock,
    /** Ends when the card has made what it was asked for in advance. */
    prepared,
    /** What the card refused, or what was asked of it in vain. Empty where all is well. */
    wrong: told as ReadonlySet<string>,
    read,
    /** From now on pictures can be read. */
    readable: () => void (keeps = true),
    /** Packs pictures at rest in blocks, see `packSome`. */
    pack: Object.assign(packSome, {
      told: packs,
      ready: pack?.ready ?? Promise.resolve(),
      /** How many bytes on the card wait to be packed. */
      owed() {
        let bytes = 0
        for (const p of loose)
          if (p.format.startsWith('rgba8unorm') && mayPack(p, 30)) bytes += weight(p)
        return bytes
      },
    }),
    /** Once the card is through with what reached it. What is held is nobody's to wait for. */
    idle: () => way.now.onSubmittedWorkDone(),
  }
}
