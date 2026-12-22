import type { Card } from './gl.ts'
import type { Placed } from './aim.ts'
import { own } from './lists.ts'
import { across } from './sheet.ts'
import type { Shape, Store } from './store.ts'

// Has the card choose the pieces. Going through every copy in view and handing over
// what changed takes the processor longer the more detail there is, while a card looks
// at a million pieces in the time of a few draws. So it gets every piece of every copy
// once. For a view it first leaves out whole chunks of pieces, then picks the pieces
// that suit the distance, writes their corners in one list for each finish, and says
// which finer ones it misses. The processor only tells it where the eye is and answers
// the last question, a frame or two later.

/** Pieces that are looked at together. */
const chunk = 64
const slotsWide = 1024
/** What can be missed in one look. The rest is asked for next time. */
const asks = 4096
/** Finishes, or whatever else is drawn apart. */
const most = 1024
// Frames for which a step stays after its last use.
const lately = 90
const header = 16
const argsAt = 8

/** What a view needs. */
export type Look = {
  /** The six sides of the view: x, y, z, constant. */
  sides: ArrayLike<number>
  eye: ArrayLike<number>
  /** An error is hidden below this share of its distance. */
  slope: number
  /** For a view from the sun, where everything is equally far: how large an error may be. */
  flat?: number
  /** One bit for each item, by the numbers given with its copies. */
  shown: Uint32Array<ArrayBuffer>
}

/** A list on the card that grows, and only sends what changed. */
function growing(device: GPUDevice, words: number, usage = GPUBufferUsage.STORAGE) {
  const page = 256
  let data = new Uint32Array(1024 * words),
    real = new Float32Array(data.buffer)
  let buffer: GPUBuffer | undefined
  const changed = new Set<number>()
  const list = {
    count: 0,
    /** Goes up when the card's list is another one. */
    version: 0,
    whole: () => data,
    real: () => real,
    /** Room for so many more. Tells where it begins. */
    add(many: number) {
      const at = list.count
      list.count += many
      if (words * list.count > data.length) {
        const wider = new Uint32Array(Math.max(2 * data.length, words * list.count))
        wider.set(data)
        data = wider
        real = new Float32Array(data.buffer)
      }
      list.change(at, many)
      return at
    },
    change(at: number, many = 1) {
      if (!many) return
      const to = Math.floor((words * (at + many) - 1) / page)
      for (let p = Math.floor((words * at) / page); p <= to; p++) changed.add(p)
    },
    waits: () => changed.size > 0,
    send() {
      if (!buffer || buffer.size < data.byteLength) {
        buffer?.destroy()
        buffer = device.createBuffer({ size: data.byteLength, usage: usage | GPUBufferUsage.COPY_DST })
        list.version++
        changed.clear()
        device.queue.writeBuffer(buffer, 0, data, 0, words * list.count)
        return
      }
      const order = [...changed].sort((a, b) => a - b)
      for (let i = 0; i < order.length;) {
        const from = order[i]
        let to = from + 1
        while (order[++i] === to) to++
        device.queue.writeBuffer(
          buffer,
          4 * page * from,
          data,
          page * from,
          Math.min(page * to, data.length) - page * from,
        )
      }
      changed.clear()
    },
    buffer: () => buffer!,
  }
  return list
}

const shared = /* wgsl */ `
struct Look{sides:array<vec4f,6>,eye:vec3f,slope:f32,pairs:u32,frame:u32,groups:u32,seen:u32,corners:u32,flat:f32,};
struct Copy{x:vec4f,y:vec4f,z:vec4f,most:f32,base:f32,group:u32,item:u32,};
struct Piece{ball:vec4f,own:u32,taker:u32,count:u32,texels:u32,};
// state: 0 away, 1 on its way, 2 here.
struct Step{ball:vec4f,error:f32,state:u32,a:u32,b:u32,};
fn stands(c:Copy,p:vec3f)->vec3f{let v=vec4f(p,1.);return vec3f(dot(c.x,v),dot(c.y,v),dot(c.z,v));}
fn outside(at:vec3f,r:f32)->bool{
  for(var i=0;i<6;i++){if(dot(look.sides[i],vec4f(at,1.))< -r){return true;}}
  return false;
}
// How many times larger an error is than what can be seen at the near side of its ball.
fn over(c:Copy,ball:vec4f,error:f32)->f32{
  if(look.flat>0.){return error*c.most/look.flat;}
  let away=distance(stands(c,ball.xyz),look.eye)-ball.w*c.most;
  if(away<=0.){return select(0.,1e9,error>0.);}
  return error*c.most/(look.slope*away);
}`
const chunks = /* wgsl */ `
struct Chunk{ball:vec4f,reach:vec4f,error:f32,first:u32,count:u32,a:u32,};
@group(0) @binding(0) var<uniform> look:Look;
@group(0) @binding(1) var<storage,read> copies:array<Copy>;
@group(0) @binding(2) var<storage,read> chunks:array<Chunk>;
@group(0) @binding(3) var<storage,read> pairs:array<vec2u>;
@group(0) @binding(4) var<storage,read> shown:array<u32>;
@group(0) @binding(5) var<storage,read_write> work:array<vec2u>;
@group(0) @binding(6) var<storage,read_write> tally:array<atomic<u32>>;
${shared}
@compute @workgroup_size(64) fn main(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) g:vec3u){
  let id=(g.x+g.y*1024u)*64u+k;
  if(id>=look.pairs){return;}
  let pair=pairs[id];
  let c=copies[pair.x];
  if(((shown[c.item>>5u]>>(c.item&31u))&1u)==0u){return;}
  let some=chunks[pair.y];
  if(outside(stands(c,some.ball.xyz),some.ball.w*c.most)){return;}
  // All of these are finer than anyone can see from here.
  if(some.error<1e19&&over(c,some.reach,some.error)<=1.){return;}
  work[atomicAdd(&tally[0],1u)]=vec2u(pair.x,(some.first<<7u)|some.count);
}`
const pieces = /* wgsl */ `
@group(0) @binding(0) var<uniform> look:Look;
@group(0) @binding(1) var<storage,read> copies:array<Copy>;
@group(0) @binding(2) var<storage,read> pieces:array<Piece>;
@group(0) @binding(3) var<storage,read> steps:array<Step>;
@group(0) @binding(4) var<storage,read> work:array<vec2u>;
@group(0) @binding(5) var<storage,read_write> tally:array<atomic<u32>>;
@group(0) @binding(6) var<storage,read_write> seen:array<vec4u>;
// For each step the last frame that used it, and the last that missed it.
@group(0) @binding(7) var<storage,read_write> marks:array<atomic<u32>>;
${shared}
@compute @workgroup_size(${chunk}) fn main(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) g:vec3u){
  let id=g.x+g.y*1024u;
  if(id>=atomicLoad(&tally[0])){return;}
  let some=work[id];
  if(k>=(some.y&127u)){return;}
  let c=copies[some.x];
  let i=(some.y>>7u)+k;
  let p=pieces[i];
  var ready=true;
  if(p.taker>0u){
    let s=steps[p.taker-1u];
    if(over(c,s.ball,s.error)<=1.){return;}
    ready=s.state==2u;
  }
  if(outside(stands(c,p.ball.xyz),p.ball.w*c.most)){return;}
  if(p.own>0u){
    let s=steps[p.own-1u];
    let by=over(c,s.ball,s.error);
    if(by>1.){
      if(s.state==2u){return;}
      if(s.state==0u&&atomicMax(&marks[2u*p.own-1u],look.frame)<look.frame){
        let n=atomicAdd(&tally[2],1u);
        if(n<${asks}u){
          atomicStore(&tally[${header + most}u+2u*n],p.own-1u);
          atomicStore(&tally[${header + most + 1}u+2u*n],bitcast<u32>(by));
        }
      }
    }
  }
  if(!ready){return;}
  if(p.taker>0u){atomicMax(&marks[2u*p.taker-2u],look.frame);}
  let slot=atomicAdd(&tally[1],1u);
  if(slot>=look.seen){return;}
  seen[slot]=vec4u(some.x,i,atomicAdd(&tally[${header}u+c.group],p.count),c.group);
}`
// Between the steps: how much there is to do, and where the corners of each group begin.
const count = /* wgsl */ `
@group(0) @binding(0) var<uniform> look:Look;
@group(0) @binding(1) var<storage,read_write> tally:array<u32>;
@group(0) @binding(2) var<storage,read_write> args:array<u32>;
${shared}
fn spread(at:u32,n:u32){args[at]=min(n,1024u);args[at+1u]=(n+1023u)/1024u;args[at+2u]=1u;}
@compute @workgroup_size(1) fn some(){spread(0u,tally[0]);}
@compute @workgroup_size(1) fn all(){
  spread(4u,min(tally[1],look.seen));
  var at=0u;
  for(var g=0u;g<look.groups;g++){
    let n=tally[${header}u+g];let a=${argsAt}u+5u*g;
    let begin=min(at,look.corners);
    args[a]=min(n,look.corners-begin);args[a+1u]=1u;args[a+2u]=begin;args[a+3u]=0u;args[a+4u]=0u;
    at+=n;
  }
  tally[3]=at;
}`
const corners = /* wgsl */ `
@group(0) @binding(0) var<uniform> look:Look;
@group(0) @binding(1) var<storage,read> copies:array<Copy>;
@group(0) @binding(2) var<storage,read> pieces:array<Piece>;
@group(0) @binding(3) var<storage,read> places:array<u32>;
@group(0) @binding(4) var<storage,read> seen:array<vec4u>;
@group(0) @binding(5) var<storage,read> tally:array<u32>;
@group(0) @binding(6) var<storage,read> args:array<u32>;
@group(0) @binding(7) var<storage,read_write> out:array<u32>;
@group(0) @binding(8) var held:texture_2d<u32>;
@group(0) @binding(9) var slots:texture_storage_2d<rgba32float,write>;
${shared}
@compute @workgroup_size(64) fn main(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) g:vec3u){
  let slot=g.x+g.y*1024u;
  if(slot>=min(tally[1],look.seen)){return;}
  let s=seen[slot];
  let n=pieces[s.y].count;
  let place=places[s.y];
  if(k==0u){
    textureStore(slots,vec2u(slot%${slotsWide}u,slot/${slotsWide}u),vec4f(copies[s.x].base,f32(place),0.,0.));
  }
  let begin=args[${argsAt + 2}u+5u*s.w]+s.z;
  let at=4u*place+pieces[s.y].texels;
  // Eight corners in a texel.
  for(var t=k;8u*t<n;t+=64u){
    let words=textureLoad(held,vec2u((at+t)%${across}u,(at+t)/${across}u),0);
    for(var j=0u;j<8u;j++){
      let i=8u*t+j;
      if(i<n&&begin+i<look.corners){out[begin+i]=(slot<<${own}u)|((words[j>>1u]>>(16u*(j&1u)))&65535u);}
    }
  }
}`

type Known = { shape: Shape; piece: number; step: number; chunks: number; many: number }

/**
 * `first` is how many corners a view may have at first. It grows when it needs more.
 */
export function chooserOf(card: Card, store: Store, first = 24e6) {
  const { device } = card
  const { limits } = device
  const known = new Map<Shape, Known>()
  const byStep: Known[] = []
  const copies = growing(device, 16),
    pairs = growing(device, 2),
    shapes = growing(device, 12),
    parts = growing(device, 8),
    steps = growing(device, 8),
    places = growing(device, 1)
  const all = [copies, pairs, shapes, parts, steps, places]
  // When each step was last in use, as far as is known here.
  let used = new Uint32Array(1024)
  let frame = 1,
    groups = 0,
    version = 0
  const make = (size: number, usage: number) => device.createBuffer({ size, usage })
  const { STORAGE, COPY_SRC, COPY_DST, UNIFORM, INDIRECT, INDEX, MAP_READ } = GPUBufferUsage
  const look = make(160, UNIFORM | COPY_DST)
  const tallySize = 4 * (header + most + 2 * asks)
  let marks: GPUBuffer | undefined
  let work: GPUBuffer | undefined

  const modules = {
    chunks: device.createShaderModule({ code: chunks }),
    pieces: device.createShaderModule({ code: pieces }),
    count: device.createShaderModule({ code: count }),
    corners: device.createShaderModule({ code: corners }),
  }
  const kinds: Record<string, GPUBindGroupLayoutEntry> = {}
  const layoutOf = (list: string) =>
    device.createBindGroupLayout({
      entries: list.split('').map((c, binding) => ({
        ...kinds[c],
        binding,
        visibility: GPUShaderStage.COMPUTE,
      })),
    })
  kinds.u = { binding: 0, visibility: 0, buffer: { type: 'uniform' } }
  kinds.r = { binding: 0, visibility: 0, buffer: { type: 'read-only-storage' } }
  kinds.w = { binding: 0, visibility: 0, buffer: { type: 'storage' } }
  kinds.t = { binding: 0, visibility: 0, texture: { sampleType: 'uint' } }
  kinds.s = { binding: 0, visibility: 0, storageTexture: { format: 'rgba32float' } }
  const pipe = (module: GPUShaderModule, layout: GPUBindGroupLayout, entryPoint = 'main') => ({
    layout,
    run: device.createComputePipeline({
      layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }),
      compute: { module, entryPoint },
    }),
  })
  const between = layoutOf('uww')
  const jobs = {
    chunks: pipe(modules.chunks, layoutOf('urrrrww')),
    some: pipe(modules.count, between, 'some'),
    pieces: pipe(modules.pieces, layoutOf('urrrrwww')),
    all: pipe(modules.count, between, 'all'),
    corners: pipe(modules.corners, layoutOf('urrrrrrwts')),
  }
  type Job = keyof typeof jobs

  store.reader = {
    moved(shape, i) {
      const one = known.get(shape)
      if (!one) return
      places.whole()[one.piece + i] = Math.max(0, shape.place[i])
      places.change(one.piece + i)
    },
    turned(shape, s) {
      const one = known.get(shape)
      if (!one) return
      const state = shape.here[s] ? 2 : shape.state[s] ? 1 : 0
      steps.whole()[8 * (one.step + s) + 5] = state
      steps.change(one.step + s)
      // What has just come is not the first to go.
      if (state === 2) used[one.step + s] = frame
    },
    uses(shape, s) {
      const one = known.get(shape)
      return !!one && used[one.step + s] + lately > frame
    },
  }

  // A ball round some balls, given as x, y, z, radius in a list.
  function around(list: Float32Array, size: number, which: number[]) {
    const lo = [Infinity, Infinity, Infinity],
      hi = [-Infinity, -Infinity, -Infinity]
    for (const i of which)
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], list[size * i + k] - list[size * i + 3])
        hi[k] = Math.max(hi[k], list[size * i + k] + list[size * i + 3])
      }
    const c = lo.map((n, k) => (n + hi[k]) / 2)
    let r = 0
    for (const i of which)
      r = Math.max(r, Math.hypot(...c.map((n, k) => n - list[size * i + k])) + list[size * i + 3])
    return [...c, r]
  }
  function learn(shape: Shape): Known {
    const { count, begin, taker, step, ball, steps: made, vertices, stride } = shape
    const many = count.length,
      steady = begin.length - 1
    const one: Known = {
      shape,
      piece: parts.add(many),
      step: steps.add(steady),
      chunks: 0,
      many: Math.ceil(many / chunk),
    }
    places.add(many)
    one.chunks = shapes.add(one.many)
    known.set(shape, one)
    byStep.push(one)
    if (used.length < steps.count) {
      const wider = new Uint32Array(2 * steps.count)
      wider.set(used)
      used = wider
    }
    const p = parts.whole(),
      pr = parts.real()
    for (let i = 0; i < many; i++) {
      const at = 8 * (one.piece + i)
      pr.set(ball.subarray(4 * i, 4 * i + 4), at)
      p[at + 4] = step[i] < 0 ? 0 : one.step + step[i] + 1
      p[at + 5] = taker[i] < 0 ? 0 : one.step + taker[i] + 1
      p[at + 6] = count[i]
      p[at + 7] = (vertices[i] * stride) / 16
      store.reader!.moved(shape, i)
    }
    const sr = steps.real()
    for (let s = 0; s < steady; s++) {
      sr.set(made.subarray(5 * s, 5 * s + 5), 8 * (one.step + s))
      store.reader!.turned(shape, s)
    }
    const cr = shapes.real(),
      c = shapes.whole()
    for (let n = 0; n < one.many; n++) {
      const at = 12 * (one.chunks + n)
      const inside = Array.from({ length: Math.min(chunk, many - n * chunk) }, (_, k) => n * chunk + k)
      const takers = [...new Set(inside.map((i) => taker[i]))]
      const always = takers.includes(-1)
      cr.set(around(ball, 4, inside), at)
      if (!always) cr.set(around(made, 5, takers), at + 4)
      cr[at + 8] = always ? 1e20 : takers.reduce((n, s) => Math.max(n, made[5 * s + 4]), 0)
      c[at + 9] = one.piece + n * chunk
      c[at + 10] = inside.length
    }
    return one
  }

  /** Where the choice for one view is kept. `share` is how much of the first room it gets. */
  function view(share = 1) {
    let seenMost = 0,
      cornersMost = 0,
      need = [262144 * share, first * share]
    const tally = make(tallySize, STORAGE | COPY_SRC | COPY_DST)
    const args = make(4 * (argsAt + 5 * most), STORAGE | INDIRECT)
    let shown: GPUBuffer | undefined,
      seen: GPUBuffer | undefined,
      out: GPUBuffer | undefined,
      slots: GPUTexture | undefined,
      picture: WebGLTexture
    let last: { sides: number[]; eye: number[]; slope: number[]; shown: Uint32Array } | undefined
    let lastVersion = -1,
      lastFrame = 0
    let binds: Partial<Record<Job, GPUBindGroup>> = {},
      bound = ''
    const told = {
      triangles: 0,
      missed: 0,
      seen: 0,
      chunks: 0,
      counts: new Uint32Array(most),
      frame: 0,
      short: false,
    }

    function resize() {
      const [a, b] = [
        Math.min(1 << (32 - own - 1), slotsWide * Math.ceil(need[0] / slotsWide)),
        Math.min(Math.floor(limits.maxStorageBufferBindingSize / 4), Math.ceil(need[1])),
      ]
      if (a > seenMost) {
        const old = [seen, slots]
        card.after(() => old.forEach((x) => x?.destroy()))
        seenMost = a
        seen = make(16 * a, STORAGE)
        slots = device.createTexture({
          size: [slotsWide, a / slotsWide],
          format: 'rgba32float',
          usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING,
        })
        picture = card.pictureFrom(slots)
        bound = ''
      }
      if (b > cornersMost) {
        const old = out
        card.after(() => old?.destroy())
        cornersMost = b
        out = make(4 * b, STORAGE | INDEX)
        bound = ''
      }
    }
    function bind() {
      const held = card.textureOf(store.texture())
      const key = [
        ...all.map((x) => x.version),
        marks!.label,
        work!.label,
        shown!.size,
        held.label,
      ].join()
      if (key === bound) return
      bound = key
      const lists: Record<Job, (GPUBuffer | GPUTextureView)[]> = {
        chunks: [look, copies.buffer(), shapes.buffer(), pairs.buffer(), shown!, work!, tally],
        some: [look, tally, args],
        pieces: [look, copies.buffer(), parts.buffer(), steps.buffer(), work!, tally, seen!, marks!],
        all: [look, tally, args],
        corners: [
          look,
          copies.buffer(),
          parts.buffer(),
          places.buffer(),
          seen!,
          tally,
          args,
          out!,
          held.createView(),
          slots!.createView(),
        ],
      }
      binds = {}
      for (const [job, list] of Object.entries(lists) as [Job, (GPUBuffer | GPUTextureView)[]][])
        binds[job] = device.createBindGroup({
          layout: jobs[job].layout,
          entries: list.map((x, binding) => ({
            binding,
            resource: x instanceof GPUBuffer ? { buffer: x } : x,
          })),
        })
    }
    function answer(back: GPUBuffer, at: number) {
      back.mapAsync(GPUMapMode.READ).then(
        () => {
          const got = new Uint32Array(back.getMappedRange())
          told.frame = at
          told.chunks = got[0]
          told.seen = got[1]
          told.missed = got[2]
          told.triangles = got[3] / 3
          if (got[2] || got[1] > seenMost || got[3] > cornersMost) told.short = true
          told.counts.set(got.subarray(header, header + most))
          if (got[1] > 0.7 * seenMost) need[0] = 2 * got[1]
          if (got[3] > 0.7 * cornersMost) need[1] = 2 * got[3]
          const real = new Float32Array(got.buffer)
          for (let i = 0; i < Math.min(got[2], asks); i++) {
            const a = header + most + 2 * i
            const one = holder(got[a])
            store.ask(one.shape, got[a] - one.step, real[a + 1])
          }
          back.destroy()
        },
        () => {},
      )
    }
    return {
      told,
      /** Choose for a view, unless nothing changed since the last time. */
      choose(to: Look) {
        frame++
        const now = {
          sides: Array.from(to.sides),
          eye: Array.from(to.eye).slice(0, 3),
          slope: [to.slope, to.flat ?? 0],
          shown: to.shown,
        }
        const same =
          !!last &&
          last.slope.every((n, i) => n === now.slope[i]) &&
          last.sides.every((n, i) => n === now.sides[i]) &&
          last.eye.every((n, i) => n === now.eye[i]) &&
          last.shown.length === now.shown.length &&
          last.shown.every((n, i) => n === now.shown[i])
        const news = all.some((list) => list.waits())
        if (news) version++
        // Now and then it looks again, so that what is in use stays known.
        if (same && !news && lastVersion === version && frame - lastFrame < 30) return
        last = { ...now, shown: now.shown.slice() }
        lastVersion = version
        lastFrame = frame
        // What was asked of the card before must not see what is written now.
        card.submit()
        resize()
        for (const list of all) list.send()
        if (!marks || marks.size < 8 * steps.count) {
          marks?.destroy()
          marks = make(16 * Math.max(1024, steps.count), STORAGE | COPY_SRC)
          marks.label = 'marks ' + marks.size
        }
        if (!work || work.size < 8 * pairs.count) {
          work?.destroy()
          work = make(16 * Math.max(1024, pairs.count), STORAGE)
          work.label = 'work ' + work.size
        }
        if (!shown || shown.size < now.shown.byteLength) {
          shown?.destroy()
          shown = make(2 * Math.max(64, now.shown.byteLength), STORAGE | COPY_DST)
        }
        device.queue.writeBuffer(shown, 0, now.shown)
        const words = new Float32Array(40)
        words.set(now.sides)
        words.set(now.eye, 24)
        words[27] = to.slope * store.strain
        words[33] = (to.flat ?? 0) * store.strain
        new Uint32Array(words.buffer).set([pairs.count, frame, groups, seenMost, cornersMost], 28)
        device.queue.writeBuffer(look, 0, words)
        bind()
        const encoder = card.encoder()
        encoder.clearBuffer(tally)
        const run = (job: Job, go: (pass: GPUComputePassEncoder) => void) => {
          const pass = encoder.beginComputePass({ label: 'pieces: ' + job })
          pass.setPipeline(jobs[job].run)
          pass.setBindGroup(0, binds[job]!)
          go(pass)
          pass.end()
        }
        const some = Math.ceil(pairs.count / 64)
        run('chunks', (pass) => pass.dispatchWorkgroups(Math.min(1024, some), Math.ceil(some / 1024)))
        run('some', (pass) => pass.dispatchWorkgroups(1))
        run('pieces', (pass) => pass.dispatchWorkgroupsIndirect(args, 0))
        run('all', (pass) => pass.dispatchWorkgroups(1))
        run('corners', (pass) => pass.dispatchWorkgroupsIndirect(args, 16))
        const back = make(tallySize, COPY_DST | MAP_READ)
        encoder.copyBufferToBuffer(tally, 0, back, 0, tallySize)
        const at = frame
        card.after(() => answer(back, at))
        if (frame - asked > 20) remember(encoder)
      },
      /** The slots, for whatever draws. */
      slots: () => picture,
      draw: (group: number) => card.drawIndirect(out!, args, 4 * (argsAt + 5 * group)),
    }
  }
  // Which shape a step belongs to.
  function holder(step: number) {
    let lo = 0,
      hi = byStep.length - 1
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (byStep[mid].step <= step) lo = mid
      else hi = mid - 1
    }
    return byStep[lo]
  }
  let asked = 0
  // Learn from the card which steps it used of late.
  function remember(encoder: GPUCommandEncoder) {
    asked = frame
    const many = steps.count
    if (!many) return
    const back = make(8 * many, COPY_DST | MAP_READ)
    encoder.copyBufferToBuffer(marks!, 0, back, 0, 8 * many)
    card.after(() =>
      back.mapAsync(GPUMapMode.READ).then(
        () => {
          const got = new Uint32Array(back.getMappedRange())
          for (let s = 0; s < many; s++) used[s] = Math.max(used[s], got[2 * s])
          back.destroy()
          let bytes = 0
          for (const { shape, step } of byStep)
            for (let s = 0; s < shape.here.length; s++)
              if (shape.here[s] && used[step + s] + lately > frame) bytes += shape.bytes[s]
          store.read = bytes
        },
        () => {},
      ),
    )
  }
  return {
    /** Have copies drawn together from now on. Tells the number of the group. */
    add(some: { copy: Placed; item: number }[]) {
      if (groups === most) throw Error('More groups than there is room for')
      const group = groups++
      const at = copies.add(some.length)
      let chunksOf = 0
      const about = some.map(({ copy }) => known.get(copy.shape) ?? learn(copy.shape))
      for (const { many } of about) chunksOf += many
      let to = 2 * pairs.add(chunksOf)
      const real = copies.real(),
        whole = copies.whole(),
        list = pairs.whole()
      some.forEach(({ copy: { place: m, most: size, base }, item }, i) => {
        const n = 16 * (at + i)
        for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) real[n + 4 * r + c] = m[4 * c + r]
        real[n + 12] = size
        real[n + 13] = base
        whole[n + 14] = group
        whole[n + 15] = item
        for (let k = 0; k < about[i].many; k++) {
          list[to++] = at + i
          list[to++] = about[i].chunks + k
        }
      })
      return group
    },
    view,
    /** How much there is on the card. */
    count: () => ({
      copies: copies.count,
      chunks: pairs.count,
      pieces: parts.count,
      steps: steps.count,
      groups,
    }),
  }
}
export type Chooser = ReturnType<typeof chooserOf>
