import type { Repeats } from './again.ts'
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
// What hides is drawn small, and coarser by this much. So whatever could look past an
// edge of it has to be in view by as much.
const small = [1024, 512]
const coarser = 8
// The radius below which nothing is asked to hide others, as a share of its distance.
const smallest = 0.04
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
  /**
   * From the world to the picture, as three.js has it, for a view that leaves out what is
   * behind something else. `sides` and `eye` must be of the same camera.
   */
  hide?: { view: ArrayLike<number>; projection: ArrayLike<number> }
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
        // A call costs as much as some kilobytes, so take what lies between as well.
        while (order[++i] - to < 16) to = order[i] + 1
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
struct Look{sides:array<vec4f,6>,eye:vec3f,slope:f32,pairs:u32,frame:u32,groups:u32,seen:u32,corners:u32,flat:f32,solid:u32,hides:u32,wide:f32,lens:vec4f,view:mat4x4f,lay:vec4f,first:u32,around:u32,};
struct Copy{x:vec4f,y:vec4f,z:vec4f,most:f32,base:f32,group:u32,item:u32,};
// size: how many corners, and from the 16th bit on how many texels a vertex has.
struct Piece{ball:vec4f,own:u32,taker:u32,size:u32,texels:u32,};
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
// Whether a ball is behind what was drawn small. The picture holds the farthest depth in
// ever larger squares, so a few looks cover any ball.
const behind = /* wgsl */ `
fn behind(at:vec3f,r:f32)->bool{
  if(look.hides==0u){return false;}
  let v=look.view*vec4f(at,1.);
  let far=-v.z+r;
  // What hides may stand a little nearer than it should.
  let near=(-v.z-r)*(1.-look.wide);
  if(near<=look.lay.z){return false;}
  let lo=min((v.xy-r)/near,(v.xy-r)/far)*look.lens.xy-look.lens.zw-look.wide*look.lens.xy;
  let hi=max((v.xy+r)/near,(v.xy+r)/far)*look.lens.xy-look.lens.zw+look.wide*look.lens.xy;
  let size=vec2f(${small[0] / 2}.,${small[1] / 2}.);
  let a=clamp((vec2f(lo.x,-hi.y)*.5+.5)*size-1.,vec2f(0.),size-1.);
  let b=clamp((vec2f(hi.x,-lo.y)*.5+.5)*size+1.,vec2f(0.),size-1.);
  let level=u32(max(0.,ceil(log2(max(b.x-a.x,b.y-a.y)/3.))));
  let top=textureNumLevels(front)-1u;
  if(level>top){return false;}
  let z=(look.lay.x*-near+look.lay.y)/near*.5+.5;
  let begin=vec2u(a)>>vec2u(level);let end=vec2u(b)>>vec2u(level);
  for(var y=begin.y;y<=end.y;y++){for(var x=begin.x;x<=end.x;x++){
    if(textureLoad(front,vec2u(x,y),level).x>=z){return false;}
  }}
  return true;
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
@group(0) @binding(7) var front:texture_2d<f32>;
${shared}
${behind}
@compute @workgroup_size(64) fn main(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) g:vec3u){
  let id=look.first+(g.x+g.y*1024u)*64u+k;
  if(id>=look.pairs){return;}
  let pair=pairs[id];
  let c=copies[pair.x];
  if(look.solid>(c.item>>31u)){return;}
  let item=c.item&0x7fffffffu;
  if(((shown[item>>5u]>>(item&31u))&1u)==0u){return;}
  let some=chunks[pair.y];
  let at=stands(c,some.ball.xyz);
  if(look.around==0u&&outside(at,some.ball.w*c.most)){return;}
  // Small things hide next to nothing.
  if(look.solid>0u&&some.ball.w*c.most<${smallest}*distance(at,look.eye)){return;}
  // All of these are finer than anyone can see from here.
  if(some.error<1e19&&over(c,some.reach,some.error)<=1.){return;}
  if(behind(at,some.ball.w*c.most)){return;}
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
@group(0) @binding(8) var front:texture_2d<f32>;
${shared}
${behind}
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
  let at=stands(c,p.ball.xyz);
  if(look.around==0u&&(outside(at,p.ball.w*c.most)||behind(at,p.ball.w*c.most))){return;}
  if(p.own>0u){
    let s=steps[p.own-1u];
    let by=over(c,s.ball,s.error);
    if(by>1.){
      if(s.state==2u){return;}
      // Rougher than was asked for, so it may cover what is in plain sight.
      if(look.solid>0u){return;}
      // Light takes what is there, and only asks for what its picture could show.
      let asks=look.flat<=0.||by>5.;
      if(asks){atomicAdd(&tally[4],1u);}
      if(asks&&s.state==0u&&atomicMax(&marks[2u*p.own-1u],look.frame)<look.frame){
        let n=atomicAdd(&tally[2],1u);
        if(n<${asks}u){
          atomicStore(&tally[${header + most}u+2u*n],p.own-1u);
          atomicStore(&tally[${header + most + 1}u+2u*n],bitcast<u32>(select(by,.1*by,look.around>0u)));
        }
      }
    }
  }
  if(!ready){return;}
  if(p.taker>0u){atomicMax(&marks[2u*p.taker-2u],look.frame);}
  if(look.around>0u){return;}
  let slot=atomicAdd(&tally[1],1u);
  if(slot>=look.seen){return;}
  seen[slot]=vec4u(some.x,i,atomicAdd(&tally[${header}u+c.group],p.size&65535u),c.group);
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
  let n=pieces[s.y].size&65535u;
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

// What hides: only where it stands, in a small picture of depth.
const solids = /* wgsl */ `
@group(0) @binding(0) var<uniform> look:Look;
@group(0) @binding(1) var<storage,read> copies:array<Copy>;
@group(0) @binding(2) var<storage,read> pieces:array<Piece>;
@group(0) @binding(3) var<storage,read> places:array<u32>;
@group(0) @binding(4) var<storage,read> seen:array<vec4u>;
@group(0) @binding(5) var held:texture_2d<u32>;
${shared}
@vertex fn main(@builtin(vertex_index) corner:u32)->@builtin(position) vec4f{
  let s=seen[corner>>${own}u];
  let at=4u*places[s.y]+(corner&${(1 << own) - 1}u)*(pieces[s.y].size>>16u);
  let p=bitcast<vec3f>(textureLoad(held,vec2u(at%${across}u,at/${across}u),0).xyz);
  let v=look.view*vec4f(stands(copies[s.x],p),1.);
  return vec4f(look.lens.xy*v.xy+look.lens.zw*v.z,.5*(look.lay.x*v.z+look.lay.y-v.z),-v.z);
}`
// The farthest of four, again and again.
const farthest = (kind: string) => /* wgsl */ `
@group(0) @binding(0) var before:${kind};
@group(0) @binding(1) var after:texture_storage_2d<r32float,write>;
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) at:vec3u){
  let size=textureDimensions(after);
  if(any(at.xy>=size)){return;}
  var far=0.;
  for(var i=0u;i<4u;i++){
    let p=min(2u*at.xy+vec2u(i&1u,i>>1u),textureDimensions(before)-1u);
    far=max(far,textureLoad(before,p,0)${kind.includes('depth') ? '' : '.x'});
  }
  textureStore(after,at.xy,vec4f(far,0.,0.,0.));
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
  const tallySize = 4 * (header + most + 2 * asks)
  let marks: GPUBuffer | undefined, shown: GPUBuffer | undefined
  let work: GPUBuffer | undefined

  const modules = {
    chunks: device.createShaderModule({ code: chunks }),
    pieces: device.createShaderModule({ code: pieces }),
    count: device.createShaderModule({ code: count }),
    corners: device.createShaderModule({ code: corners }),
  }
  const kinds: Record<string, GPUBindGroupLayoutEntry> = {}
  kinds.d = { binding: 0, visibility: 0, texture: { sampleType: 'depth' } }
  kinds.f = { binding: 0, visibility: 0, texture: { sampleType: 'unfilterable-float' } }
  kinds.p = { binding: 0, visibility: 0, storageTexture: { format: 'r32float' } }
  const layoutOf = (list: string, visibility: GPUShaderStageFlags = GPUShaderStage.COMPUTE) =>
    device.createBindGroupLayout({
      entries: list.split('').map((c, binding) => ({
        ...kinds[c],
        binding,
        visibility,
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
    chunks: pipe(modules.chunks, layoutOf('urrrrwwf')),
    some: pipe(modules.count, between, 'some'),
    pieces: pipe(modules.pieces, layoutOf('urrrrwwwf')),
    all: pipe(modules.count, between, 'all'),
    corners: pipe(modules.corners, layoutOf('urrrrrrwts')),
  }
  type Job = keyof typeof jobs
  type Bound = (GPUBuffer | GPUTextureView)[]
  const groupOf = (layout: GPUBindGroupLayout, list: Bound) =>
    device.createBindGroup({
      layout,
      entries: list.map((x, binding) => ({
        binding,
        resource: x instanceof GPUBuffer ? { buffer: x } : x,
      })),
    })

  // Made when a view first asks what hides.
  let hiding: ReturnType<typeof hider> | undefined
  function hider() {
    const layout = layoutOf('urrrrt', GPUShaderStage.VERTEX)
    const draw = device.createRenderPipeline({
      layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }),
      vertex: { module: device.createShaderModule({ code: solids }), entryPoint: 'main' },
      primitive: { topology: 'triangle-list' },
      depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' },
    })
    const depth = device.createTexture({
      size: small,
      format: 'depth32float',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
    const levels = Math.log2(small[1])
    const front = device.createTexture({
      size: [small[0] / 2, small[1] / 2],
      format: 'r32float',
      mipLevelCount: levels,
      usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING,
    })
    const of = (level: number) => front.createView({ baseMipLevel: level, mipLevelCount: 1 })
    const [first, others] = [
      ['texture_depth_2d', 'dp'],
      ['texture_2d<f32>', 'fp'],
    ].map(([kind, list]) => pipe(device.createShaderModule({ code: farthest(kind) }), layoutOf(list)))
    const steps = Array.from({ length: levels }, (_, i) => {
      const { layout, run } = i ? others : first
      return { run, group: groupOf(layout, [i ? of(i - 1) : depth.createView(), of(i)]) }
    })
    return {
      layout,
      front: front.createView(),
      /** Draw what was chosen, and make the picture that is looked at. */
      go(encoder: GPUCommandEncoder, group: GPUBindGroup, index: GPUBuffer, args: GPUBuffer) {
        const pass = encoder.beginRenderPass({
          label: 'pieces: what hides',
          colorAttachments: [],
          depthStencilAttachment: {
            view: depth.createView(),
            depthClearValue: 1,
            depthLoadOp: 'clear',
            depthStoreOp: 'store',
          },
        })
        pass.setPipeline(draw)
        pass.setBindGroup(0, group)
        pass.setIndexBuffer(index, 'uint32')
        for (let g = 0; g < groups; g++)
          if (solid[g]) pass.drawIndexedIndirect(args, 4 * (argsAt + 5 * g))
        pass.end()
        const far = encoder.beginComputePass({ label: 'pieces: farthest' })
        steps.forEach(({ run, group }, i) => {
          far.setPipeline(run)
          far.setBindGroup(0, group)
          far.dispatchWorkgroups(Math.ceil(small[0] / 16 / 2 ** i), Math.ceil(small[1] / 16 / 2 ** i))
        })
        far.end()
      },
    }
  }
  const nothing = device
    .createTexture({ size: [1, 1], format: 'r32float', usage: GPUTextureUsage.TEXTURE_BINDING })
    .createView()
  const solid: boolean[] = []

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
    heard: () => heard,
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
      p[at + 6] = count[i] | ((stride / 16) << 16)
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

  /** The lists that the card writes for one choice. `share` is how much of the first room they get. */
  function listsOf(share: number) {
    const look = make(288, UNIFORM | COPY_DST)
    const tally = make(tallySize, STORAGE | COPY_SRC | COPY_DST)
    const args = make(4 * (argsAt + 5 * most), STORAGE | INDIRECT)
    let seen: GPUBuffer | undefined,
      out: GPUBuffer | undefined,
      slots: GPUTexture | undefined,
      picture: WebGLTexture
    let binds: Partial<Record<Job, GPUBindGroup>> = {},
      solids: GPUBindGroup | undefined,
      bound = ''
    const lists = {
      tally,
      /** How many pieces and corners fit, and how many should. */
      seen: 0,
      corners: 0,
      need: [262144 * share, first * share],
      picture: () => picture,
      end() {
        const all = [look, tally, args, seen, out, slots]
        lists.again?.end()
        card.after(() => all.forEach((x) => x?.destroy()))
      },
      /** Draws of one camera that are kept and repeated. */
      again: undefined as Repeats | undefined,
      draw(group: number, keep = false) {
        const kept = keep && lists.again && { by: lists.again, as: group }
        card.drawIndirect(out!, args, 4 * (argsAt + 5 * group), kept || undefined)
      },
      ready() {
        const [a, b] = [
          Math.min(1 << (32 - own - 1), slotsWide * Math.ceil(lists.need[0] / slotsWide)),
          Math.min(Math.floor(limits.maxStorageBufferBindingSize / 4), Math.ceil(lists.need[1])),
        ]
        if (a > lists.seen) {
          const old = [seen, slots]
          card.after(() => old.forEach((x) => x?.destroy()))
          lists.seen = a
          seen = make(16 * a, STORAGE)
          slots = device.createTexture({
            size: [slotsWide, a / slotsWide],
            format: 'rgba32float',
            usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING,
          })
          picture = card.pictureFrom(slots)
          lists.again?.clear()
          bound = ''
        }
        if (b > lists.corners) {
          const old = out
          card.after(() => old?.destroy())
          lists.corners = b
          out = make(4 * b, STORAGE | INDEX)
          lists.again?.clear()
          bound = ''
        }
      },
      /** Write down the work of one choice. `front` is what may hide something. */
      choose(
        encoder: GPUCommandEncoder,
        to: Look,
        slope: number,
        how: { hide?: boolean; solid?: boolean; around?: [from: number, to: number] },
      ) {
        const words = new Float32Array(72)
        const whole = new Uint32Array(words.buffer)
        words.set(to.sides)
        words.set(to.eye, 24)
        words[27] = slope * store.strain
        whole.set([pairs.count, how.solid ? 0 : frame, groups, lists.seen, lists.corners], 28)
        words[33] = (to.flat ?? 0) * store.strain
        whole[34] = how.solid ? 1 : 0
        whole[35] = how.hide ? 1 : 0
        const [begin, end] = how.around ?? [0, pairs.count]
        whole[28] = end
        whole[64] = begin
        whole[65] = how.around ? 1 : 0
        if (to.hide) {
          const { view, projection: p } = to.hide
          // How far off what hides may be, as a share of its distance.
          words[36] = slope * coarser * store.strain
          words.set([p[0], p[5], p[8], p[9]], 40)
          words.set(view, 44)
          words.set([p[10], p[14], p[14] / (p[10] - 1)], 60)
        }
        device.queue.writeBuffer(look, 0, words)
        const held = card.textureOf(store.texture())
        const front = how.hide ? hiding!.front : nothing
        const key = [
          ...all.map((x) => x.version),
          marks!.label,
          work!.label,
          shown!.label,
          held.label,
          held.height,
          how.hide,
        ].join()
        if (key !== bound) {
          bound = key
          const lists: Record<Job, Bound> = {
            chunks: [
              look,
              copies.buffer(),
              shapes.buffer(),
              pairs.buffer(),
              shown!,
              work!,
              tally,
              front,
            ],
            some: [look, tally, args],
            pieces: [
              look,
              copies.buffer(),
              parts.buffer(),
              steps.buffer(),
              work!,
              tally,
              seen!,
              marks!,
              front,
            ],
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
          for (const [job, list] of Object.entries(lists) as [Job, Bound][])
            binds[job] = groupOf(jobs[job].layout, list)
          solids = how.solid
            ? groupOf(hiding!.layout, [
                look,
                copies.buffer(),
                parts.buffer(),
                places.buffer(),
                seen!,
                held.createView(),
              ])
            : undefined
        }
        encoder.clearBuffer(tally)
        const run = (job: Job, go: (pass: GPUComputePassEncoder) => void) => {
          const pass = encoder.beginComputePass({ label: 'pieces: ' + job })
          pass.setPipeline(jobs[job].run)
          pass.setBindGroup(0, binds[job]!)
          go(pass)
          pass.end()
        }
        const some = Math.ceil((end - begin) / 64)
        run('chunks', (pass) => pass.dispatchWorkgroups(Math.min(1024, some), Math.ceil(some / 1024)))
        run('some', (pass) => pass.dispatchWorkgroups(1))
        run('pieces', (pass) => pass.dispatchWorkgroupsIndirect(args, 0))
        if (how.around) return
        run('all', (pass) => pass.dispatchWorkgroups(1))
        run('corners', (pass) => pass.dispatchWorkgroupsIndirect(args, 16))
        if (how.solid) hiding!.go(encoder, solids!, out!, args)
      },
    }
    return lists
  }

  // Have all lists on the card as they are now.
  function tell(items: Uint32Array<ArrayBuffer>) {
    // What was asked of the card before must not see what is written now.
    card.submit()
    for (const list of all) list.send()
    const named = (buffer: GPUBuffer, name: string) =>
      Object.assign(buffer, { label: name + ' ' + buffer.size })
    if (!marks || marks.size < 8 * steps.count) {
      marks?.destroy()
      marks = named(make(16 * Math.max(1024, steps.count), STORAGE | COPY_SRC), 'marks')
    }
    if (!work || work.size < 8 * pairs.count) {
      work?.destroy()
      work = named(make(16 * Math.max(1024, pairs.count), STORAGE), 'work')
    }
    if (!shown || shown.size < items.byteLength) {
      shown?.destroy()
      shown = named(make(2 * Math.max(64, items.byteLength), STORAGE | COPY_DST), 'shown')
    }
    device.queue.writeBuffer(shown, 0, items)
  }

  /** What one view shows. `share` is how much of the first room it gets. */
  function view(share = 1) {
    const lists = listsOf(share)
    // A coarser choice of the solid groups, to see what they hide.
    let before: ReturnType<typeof listsOf> | undefined
    let last: { numbers: number[]; shown: Uint32Array } | undefined
    let lastVersion = -1,
      lastFrame = 0
    const told = {
      triangles: 0,
      // Of these many went into the picture that tells what is hidden.
      hiding: 0,
      // Steps asked for now, and pieces drawn rougher than they should be.
      missed: 0,
      rough: 0,
      seen: 0,
      chunks: 0,
      counts: new Uint32Array(most),
      frame: 0,
      // Whether something was missing in any choice since this was last set to false.
      short: false,
    }
    const enough = (got: Uint32Array, lists: ReturnType<typeof listsOf>) => {
      if (got[1] > 0.7 * lists.seen) lists.need[0] = 2 * got[1]
      if (got[3] > 0.7 * lists.corners) lists.need[1] = 2 * got[3]
    }
    function answer(back: GPUBuffer, at: number) {
      back.mapAsync(GPUMapMode.READ).then(
        () => {
          const got = new Uint32Array(back.getMappedRange())
          if (got[4] || got[1] > lists.seen || got[3] > lists.corners) told.short = true
          Object.assign(told, {
            frame: at,
            chunks: got[0],
            seen: got[1],
            missed: got[2],
            rough: got[4],
            triangles: got[3] / 3,
          })
          told.counts.set(got.subarray(header, header + most))
          enough(got, lists)
          ask(got)
          if (before && got.length > tallySize / 4) {
            const solid = got.subarray(tallySize / 4)
            told.hiding = solid[3] / 3
            enough(solid, before)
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
        const numbers = [
          ...Array.from(to.sides),
          ...Array.from(to.eye).slice(0, 3),
          to.slope,
          to.flat ?? 0,
          ...(to.hide ? [...Array.from(to.hide.view), ...Array.from(to.hide.projection)] : []),
        ]
        const same =
          !!last &&
          last.numbers.length === numbers.length &&
          last.numbers.every((n, i) => n === numbers[i]) &&
          last.shown.length === to.shown.length &&
          last.shown.every((n, i) => n === to.shown[i])
        const news = all.some((list) => list.waits())
        if (news) version++
        // Now and then it looks again, so that what is in use stays known.
        if (same && !news && lastVersion === version && frame - lastFrame < 30) return
        last = { numbers, shown: to.shown.slice() }
        lastVersion = version
        lastFrame = frame
        tell(to.shown)
        const hide = !!to.hide && solid.some((s) => s)
        lists.ready()
        if (hide) {
          hiding ??= hider()
          before ??= listsOf(0.25)
          before.ready()
        }
        const encoder = card.encoder()
        if (hide) before!.choose(encoder, to, to.slope * coarser, { solid: true })
        lists.choose(encoder, to, to.slope, { hide })
        const back = make((before ? 2 : 1) * tallySize, COPY_DST | MAP_READ)
        encoder.copyBufferToBuffer(lists.tally, 0, back, 0, tallySize)
        if (before) encoder.copyBufferToBuffer(before.tally, 0, back, tallySize, tallySize)
        const at = frame
        card.after(() => answer(back, at))
        if (frame - asked > 20) remember(encoder)
      },
      /** The slots, for whatever draws. */
      slots: () => lists.picture(),
      draw: (group: number, keep = false) => lists.draw(group, keep),
      /** Its draws, written down and repeated. `likely` names numbers that change with the camera. */
      again: (likely?: string[]) => (lists.again ??= card.repeats(likely)),
      /** Give back what it takes on the card. */
      end() {
        lists.end()
        before?.end()
      },
    }
  }
  // Ask the store for what the card missed.
  function ask(got: Uint32Array<ArrayBuffer>) {
    const real = new Float32Array(got.buffer)
    for (let i = 0; i < Math.min(got[2], asks); i++) {
      const at = header + most + 2 * i
      const one = holder(got[at])
      store.ask(one.shape, got[at] - one.step, real[at + 1])
    }
  }
  let beyond: ReturnType<typeof listsOf> | undefined
  let next = 0,
    found = 0,
    rested: { eye: number[]; version: number } | undefined
  /**
   * Fetch what the eye would need if it turned, or stepped out from behind something. Goes
   * through a part of all copies at a time, then rests until the eye has moved by `far`.
   */
  function ahead(to: Look, far = 1) {
    const eye = Array.from(to.eye).slice(0, 3)
    if (next === 0) {
      if (rested?.version === pairs.count && Math.hypot(...eye.map((n, i) => n - rested!.eye[i])) < far)
        return
      rested = { eye, version: pairs.count }
      found = 0
    }
    if (!pairs.count) return
    frame++
    tell(to.shown)
    beyond ??= listsOf(0.01)
    beyond.ready()
    const end = Math.min(pairs.count, next + Math.max(65536, Math.ceil(pairs.count / 16 / 64) * 64))
    const encoder = card.encoder()
    beyond.choose(encoder, to, to.slope, { around: [next, end] })
    next = end < pairs.count ? end : 0
    const last = !next
    const back = make(tallySize, COPY_DST | MAP_READ)
    encoder.copyBufferToBuffer(beyond.tally, 0, back, 0, tallySize)
    card.after(() =>
      back.mapAsync(GPUMapMode.READ).then(
        () => {
          const got = new Uint32Array(back.getMappedRange())
          ask(got)
          found = Math.max(found, got[2])
          back.destroy()
          // Not all of it could be asked for at once.
          if (last && found > asks) rested = undefined
        },
        () => {},
      ),
    )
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
  let heard = 0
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
          heard++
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
    /**
     * Have copies drawn together from now on. Tells the number of the group. If it is
     * `opaque` it may hide others: nothing shines through it, its shader leaves every
     * vertex where the shape has it, and a vertex begins with that place in three floats.
     */
    add(some: { copy: Placed; item: number }[], opaque = false) {
      if (groups === most) throw Error('More groups than there is room for')
      const group = groups++
      solid[group] = opaque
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
        whole[n + 15] = opaque ? (item | 0x80000000) >>> 0 : item
        for (let k = 0; k < about[i].many; k++) {
          list[to++] = at + i
          list[to++] = about[i].chunks + k
        }
      })
      return group
    },
    view,
    ahead,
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
