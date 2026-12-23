// Finds out which triangles show at all, so that only those are drawn with their finish.
// Working out where a corner of a leaf stands and what it passes on costs the card several
// times more than the bare triangle, and most leaves are behind others or fall between the
// points of the picture. So everything is first drawn bare: where it stands and which
// triangle it is. What is left in that picture at any point shows. Those triangles, and no
// others, are then drawn as always, by the same programs. If the two ever disagree about
// which of two is nearer, both are at most a hair apart, and one of them is there.

import type { Bench } from './ahead.ts'

const most = 1024
const block = 512

const shared = /* wgsl */ `
@group(0) @binding(0) var<storage,read> draws:array<u32>;
@group(0) @binding(1) var<storage,read_write> sums:array<u32>;
@group(0) @binding(2) var<storage,read_write> args:array<u32>;`
// How many blocks of triangles there are in each group. The lists of both draws begin alike.
const planning = /* wgsl */ `${shared}
@group(0) @binding(3) var<storage,read_write> less:array<u32>;
@compute @workgroup_size(1) fn main(){
  var at=0u;
  for(var g=0u;g<${most}u;g++){
    sums[g]=at;
    at+=(draws[5u*g]/3u+${block - 1}u)/${block}u;
    less[5u*g]=0u;less[5u*g+1u]=draws[5u*g+1u];less[5u*g+2u]=draws[5u*g+2u];less[5u*g+3u]=0u;less[5u*g+4u]=0u;
  }
  sums[${most}u]=at;
  args[0]=min(at,1024u);args[1]=(at+1023u)/1024u;args[2]=1u;
}`
const marking = (samples: number) => /* wgsl */ `
@group(0) @binding(0) var names:${samples > 1 ? 'texture_multisampled_2d<u32>' : 'texture_2d<u32>'};
@group(0) @binding(1) var<storage,read_write> bits:array<atomic<u32>>;
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) at:vec3u){
  if(any(at.xy>=textureDimensions(names))){return;}
  var last=0u;
  for(var s=0u;s<${samples}u;s++){
    let two=textureLoad(names,at.xy,${samples > 1 ? 's' : '0'}).xy;
    let name=two.x|(two.y<<16u);
    if(name==0u||name==last){continue;}
    last=name;
    let word=(name-1u)>>5u;let bit=1u<<((name-1u)&31u);
    if((atomicLoad(&bits[word])&bit)==0u){atomicOr(&bits[word],bit);}
  }
}`
// The kept ones of each group lie one after the other in a list that is only as long as it
// has to be. So they are counted first, and `placing` gives each group its room.
const gathering = (
  counts: boolean,
) => /* wgsl */ `${shared.replace('read_write> sums', 'read> sums').replace('read_write> args', 'read> bits')}
@group(0) @binding(3) var<storage,read_write> less:array<atomic<u32>>;
@group(0) @binding(4) var<storage,read> list:array<u32>;
@group(0) @binding(5) var<storage,read_write> out:array<u32>;
var<workgroup> kept:array<atomic<u32>,${block / 32}>;
// The first triangle, how many, the group, and where what is kept goes.
var<workgroup> given:vec4u;
var<workgroup> begin:u32;
@compute @workgroup_size(64) fn main(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) at:vec3u){
  if(k==0u){
    let b=at.x+at.y*1024u;
    if(b<sums[${most}u]){
      var lo=0u;var hi=${most - 1}u;
      while(lo<hi){let mid=(lo+hi+1u)>>1u;if(sums[mid]<=b){lo=mid;}else{hi=mid-1u;}}
      let from_=(b-sums[lo])*${block}u;
      given=vec4u(draws[5u*lo+2u]/3u+from_,min(draws[5u*lo]/3u-from_,${block}u),lo,atomicLoad(&less[5u*lo+2u]));
    }
  }
  let task=workgroupUniformLoad(&given);
  for(var t=k;t<task.y;t+=64u){
    let i=task.x+t;
    if(((bits[i>>5u]>>(i&31u))&1u)>0u){atomicOr(&kept[t>>5u],1u<<(t&31u));}
  }
  workgroupBarrier();
  if(k==0u){
    var n=0u;
    for(var i=0u;i<${block / 32}u;i++){n+=3u*countOneBits(atomicLoad(&kept[i]));}
    if(n>0u){begin=task.w+atomicAdd(&less[5u*task.z],n);}
  }
  ${
    counts
      ? ''
      : `let first=workgroupUniformLoad(&begin);
  for(var t=k;t<task.y;t+=64u){
    let word=atomicLoad(&kept[t>>5u]);let bit=1u<<(t&31u);
    if((word&bit)==0u){continue;}
    var n=countOneBits(word&(bit-1u));
    for(var i=0u;i<(t>>5u);i++){n+=countOneBits(atomicLoad(&kept[i]));}
    for(var i=0u;i<3u;i++){out[first+3u*n+i]=list[3u*(task.x+t)+i];}
  }`
  }
}`
const placing = /* wgsl */ `
@group(0) @binding(0) var<storage,read_write> less:array<u32>;
@compute @workgroup_size(1) fn main(){
  var at=0u;
  for(var g=0u;g<${most}u;g++){
    less[5u*g+2u]=at;
    at+=less[5u*g];
    less[5u*g]=0u;
  }
}`

// What the bare draws write: the number of the triangle among all in the list, from 1 on, in
// two halves, since a picture with several points a dot can't hold it whole.
const naming = (counts: boolean) => /* wgsl */ `${counts ? 'enable primitive_index;' : ''}
@group(3) @binding(0) var<uniform> group:vec4u;
@group(3) @binding(1) var<storage,read> draws:array<u32>;
@fragment fn main(${counts ? '@builtin(primitive_index)' : '@location(0) @interpolate(flat)'} i:${counts ? 'u32' : 'i32'})->@location(0) vec4u{
  let name=${counts ? 'draws[5u*group.x+2u]/3u+i+1u' : 'u32(i)+1u'};
  return vec4u(name&65535u,name>>16u,0u,0u);
}`

// How far away the farthest thing is that shows in four dots, in all their samples, and then
// in four of those again and again. Distances and no depths, as they need no camera to read.
const farthest = (samples: number, turned: boolean) => /* wgsl */ `
@group(0) @binding(0) var before:${samples > 1 ? 'texture_depth_multisampled_2d' : 'texture_depth_2d'};
@group(0) @binding(1) var after:texture_storage_2d<r32float,write>;
@group(0) @binding(2) var<uniform> lens:vec4f;
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) at:vec3u){
  let size=textureDimensions(before);
  if(any(2u*at.xy>=size)){return;}
  var far=0.;
  for(var i=0u;i<4u;i++){
    let p=min(2u*at.xy+vec2u(i&1u,i>>1u),size-1u);
    for(var s=0u;s<${samples}u;s++){
      let d=textureLoad(before,p,${samples > 1 ? 's' : '0'});
      far=max(far,${turned ? 'select(lens.y/(1.+lens.x-2.*d),1e9,d<=0.)' : 'select(lens.y/(2.*d-1.+lens.x),1e9,d>=1.)'});
    }
  }
  textureStore(after,at.xy,vec4f(far,0.,0.,0.));
}`
const farther = /* wgsl */ `
@group(0) @binding(0) var before:texture_2d<f32>;
@group(0) @binding(1) var after:texture_storage_2d<r32float,write>;
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) at:vec3u){
  if(any(at.xy>=textureDimensions(after))){return;}
  var far=0.;
  for(var i=0u;i<4u;i++){
    far=max(far,textureLoad(before,min(2u*at.xy+vec2u(i&1u,i>>1u),textureDimensions(before)-1u),0).x);
  }
  textureStore(after,at.xy,vec4f(far,0.,0.,0.));
}`

type Eye = { view: ArrayLike<number>; projection: ArrayLike<number> }
// The same for a draw that three.js makes by itself: which copy it is, and which triangle of it.
const numbering = (counts: boolean) =>
  counts
    ? /* wgsl */ `enable primitive_index;
@group(3) @binding(0) var<uniform> its:array<vec4u,2>;
@fragment fn main(@builtin(primitive_index) i:u32,@location(0) @interpolate(flat) copy:i32)->@location(0) vec4u{
  let name=its[0].x+u32(copy)*its[0].y+i+1u;
  return vec4u(name&65535u,name>>16u,0u,0u);
}`
    : /* wgsl */ `
@fragment fn main(@location(0) @interpolate(flat) name:u32)->@location(0) vec4u{
  return vec4u(name&65535u,name>>16u,0u,0u);
}`
// The corners of those of its triangles that show. Each says which copy and which vertex.
const picking = /* wgsl */ `
// The number of its first triangle, triangles in a copy, copies, bits for the vertex; bytes for
// a corner in its own list or 0, where that list begins, where to write, and which draw it is.
@group(0) @binding(0) var<uniform> its:array<vec4u,2>;
@group(0) @binding(1) var<storage,read> bits:array<u32>;
@group(0) @binding(2) var<storage,read> list:array<u32>;
@group(0) @binding(3) var<storage,read_write> out:array<u32>;
@group(0) @binding(4) var<storage,read_write> draws:array<atomic<u32>>;
var<workgroup> kept:array<u32,${block / 32}>;
var<workgroup> begin:vec2u;
fn corner(i:u32)->u32{
  let k=its[1].y+i;
  if(its[1].x==0u){return k;}
  if(its[1].x==4u){return list[k];}
  return (list[k>>1u]>>(16u*(k&1u)))&65535u;
}
@compute @workgroup_size(64) fn main(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) at:vec3u){
  let first=at.x*${block}u;
  let many=its[0].y*its[0].z;
  if(k==0u){
    var n=0u;
    for(var w=0u;w<${block / 32}u;w++){
      let word=select(0u,bits[(its[0].x+first)/32u+w],first+32u*w<many);
      kept[w]=word;n+=3u*countOneBits(word);
    }
    begin=vec2u(n,0u);
    if(n>0u){begin.y=its[1].z+atomicAdd(&draws[5u*its[1].w],n);}
  }
  let to=workgroupUniformLoad(&begin);
  if(to.x==0u){return;}
  for(var t=k;t<${block}u;t+=64u){
    let word=kept[t>>5u];let bit=1u<<(t&31u);
    if((word&bit)==0u){continue;}
    var n=countOneBits(word&(bit-1u));
    for(var i=0u;i<(t>>5u);i++){n+=countOneBits(kept[i]);}
    let i=first+t;let one=i/its[0].y;let t3=3u*(i%its[0].y);
    for(var c=0u;c<3u;c++){out[to.y+3u*n+c]=(one<<its[0].w)|corner(t3+c);}
  }
}`

/** A draw that three.js makes by itself, of which only what shows is drawn in the end. */
export type Alone = {
  /** Its own list of corners, how many bytes each has there, and which is the first. */
  index?: GPUBuffer
  wide: 0 | 2 | 4
  first: number
  triangles: number
  copies: number
  /** So many bits of a corner say which vertex it is. */
  shift: number
}
/** So many of them in one picture, and so many of their triangles. */
export const mostAlone = 512,
  mostTheirs = 16e6

export type List = { index: GPUBuffer; draws: GPUBuffer }
const once = <T>(make: () => T) => {
  let made: T | undefined
  return () => (made ??= make())
}
/** What the draws with names need, the same for all lists on a card. */
export function namesOn(device: GPUDevice, shader: Bench['shader'], group: Bench['group']) {
  // The card could tell which triangle it draws (`primitive-index`), and corners that are
  // shared would be worked out once. But an M4 tells the wrong one for some, and what shows was
  // left out. So every corner is drawn by itself, and brings the number with it.
  const counts = false as boolean
  const { VERTEX, FRAGMENT } = GPUShaderStage
  const layout = group({
    entries: [
      { binding: 0, visibility: FRAGMENT, buffer: { hasDynamicOffset: true, minBindingSize: 16 } },
      { binding: 1, visibility: FRAGMENT, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: VERTEX, buffer: { type: 'read-only-storage' } },
    ],
  })
  const numbers = device.createBuffer({
    size: 256 * most,
    usage: GPUBufferUsage.UNIFORM,
    mappedAtCreation: true,
  })
  const list = new Uint32Array(numbers.getMappedRange())
  for (let g = 0; g < most; g++) list[64 * g] = g
  numbers.unmap()
  const pipe = (code: string) =>
    device.createComputePipeline({
      layout: 'auto',
      compute: { module: device.createShaderModule({ code }), entryPoint: 'main' },
    })
  const jobs = new Map<string, GPUComputePipeline>()
  const jobOf = (name: string, code: () => string) => {
    const job = jobs.get(name) ?? pipe(code())
    jobs.set(name, job)
    return job
  }
  return {
    counts,
    layout,
    numbers,
    fragment: shader(naming(counts)),
    format: 'rg16uint' as const,
    depth: 'depth32float' as const,
    /** For draws that are made one by one. */
    alone: once(() => {
      const layout = group({
        entries: [
          { binding: 0, visibility: FRAGMENT, buffer: { hasDynamicOffset: true, minBindingSize: 32 } },
        ],
      })
      const kind = (type: GPUBufferBindingType, binding: number): GPUBindGroupLayoutEntry => ({
        binding,
        visibility: GPUShaderStage.COMPUTE,
        buffer: { type, hasDynamicOffset: !binding },
      })
      const picks = device.createBindGroupLayout({
        entries: [
          kind('uniform', 0),
          kind('read-only-storage', 1),
          kind('read-only-storage', 2),
          kind('storage', 3),
          kind('storage', 4),
        ],
      })
      return {
        layout,
        fragment: shader(numbering(counts)),
        picks,
        pick: device.createComputePipeline({
          layout: device.createPipelineLayout({ bindGroupLayouts: [picks] }),
          compute: { module: device.createShaderModule({ code: picking }), entryPoint: 'main' },
        }),
      }
    }),
    plan: () => jobOf('plan', () => planning),
    mark: (samples: number) => jobOf('mark ' + samples, () => marking(samples)),
    many: () => jobOf('many', () => gathering(true)),
    place: () => jobOf('place', () => placing),
    gather: () => jobOf('gather', () => gathering(false)),
    farthest: (samples: number, turned: boolean) =>
      jobOf(`farthest ${samples} ${turned}`, () => farthest(samples, turned)),
    farther: () => jobOf('farther', () => farther),
  }
}
export type Names = ReturnType<typeof namesOn>

/** What shows of one list of corners, for one view. */
export function showsOf(device: GPUDevice, names: Names, after: (then: () => void) => void) {
  const { STORAGE, INDEX, INDIRECT, COPY_DST, COPY_SRC } = GPUBufferUsage
  const make = (size: number, usage: number) => device.createBuffer({ size, usage })
  const sums = make(4 * (most + 1), STORAGE),
    args = make(16, STORAGE | INDIRECT),
    draws = make(20 * most, STORAGE | INDIRECT | COPY_SRC)
  let from: List | undefined,
    index: GPUBuffer | undefined,
    bits: GPUBuffer | undefined,
    group: GPUBindGroup | undefined
  // The points of the largest picture so far. No more triangles than that can show in it.
  let points = 1
  let picture: GPUTexture | undefined, depth: GPUTexture | undefined
  let binds: GPUBindGroup[] = []
  // How far the farthest thing is that showed in the last picture, and whose picture it was.
  const lens = make(16, GPUBufferUsage.UNIFORM | COPY_DST)
  let far: { picture: GPUTexture; all: GPUTextureView; steps: GPUTextureView[] } | undefined,
    looks: GPUBindGroup[] = [],
    look: Eye | undefined,
    last: { view: Float32Array; projection: Float32Array; size: number[] } | undefined,
    around = false
  // Of the draws that are made one by one: what is told of each, their corners and how many.
  let theirs:
    | {
        its: GPUBuffer
        draws: GPUBuffer
        out: GPUBuffer
        group: GPUBindGroup
        picks: Map<unknown, GPUBindGroup>
      }
    | undefined
  let several: Alone[] = []
  const its = new Uint32Array(64 * mostAlone),
    begins = new Uint32Array(5 * mostAlone)
  // Names of the list come first.
  const listed = () => 32 * Math.ceil(from!.index.size / 12 / 32)
  const drop = (...all: (GPUBuffer | GPUTexture | undefined)[]) =>
    after(() => all.forEach((x) => x?.destroy()))
  const bind = (pipeline: GPUComputePipeline, list: (GPUBuffer | GPUTextureView)[]) =>
    device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: list.map((x, binding) => ({
        binding,
        resource: x instanceof GPUBuffer ? { buffer: x } : x,
      })),
    })
  return {
    /** What a draw takes when it draws only what shows. */
    get to(): List {
      return { index: index!, draws }
    },
    /** What the bare draws are made for. */
    into: (sampleCount = 1): GPURenderBundleEncoderDescriptor => ({
      colorFormats: [names.format],
      depthStencilFormat: names.depth,
      sampleCount,
    }),
    /** One bare draw: the group whose draw stands at `offset` in the list. */
    draw(pass: GPURenderPassEncoder | GPURenderBundleEncoder, offset: number) {
      pass.setBindGroup(3, group!, [(256 * offset) / 20])
      if (names.counts) {
        pass.setIndexBuffer(from!.index, 'uint32')
        pass.drawIndexedIndirect(from!.draws, offset)
        // Corners one by one: how many, one copy, the first, as the list has them too.
      } else pass.drawIndirect(from!.draws, offset)
    },
    /** Who looks in the next picture, if later ones want to know how far one saw in it. */
    by(eye: Eye | undefined) {
      look = eye && { view: Array.from(eye.view), projection: Array.from(eye.projection) }
    },
    /** What showed last, and for whom. Its steps hold the farthest of four, again and again. */
    get last() {
      return last && { ...last, far: far!.all, id: far!.picture.label }
    },
    /** Take a list of corners, as large as it is now. Tells whether it is another one. */
    take(list: List) {
      if (from?.index === list.index && from.draws === list.draws) return false
      drop(index, bits)
      from = list
<<<<<<< HEAD
      index = undefined
      bits = make(4 * Math.ceil(list.index.size / 4 / 3 / 32 + 1), STORAGE | COPY_DST)
=======
      index = make(list.index.size, STORAGE | INDEX)
      bits = make(listed() / 8 + 4, STORAGE | COPY_DST)
      theirs?.picks.clear()
>>>>>>> f4a1448a2 (Marquetry: only the leaves of trees that show get their finish, and so does any other solid draw of three.js [skip ci])
      group = device.createBindGroup({
        layout: names.layout,
        entries: [
          { binding: 0, resource: { buffer: names.numbers, size: 16 } },
          { binding: 1, resource: { buffer: list.draws } },
          { binding: 2, resource: { buffer: list.index } },
        ],
      })
      binds = []
      return true
    },
<<<<<<< HEAD
    /**
     * Have room for what shows in a picture of so many points, counting all samples. Tells
     * whether what was written down for the old room is void.
     */
    fit(all: number) {
      points = Math.max(points, all)
      const size = Math.min(from!.index.size, 12 * points)
      if (index?.size === size) return false
      drop(index)
      index = make(size, STORAGE | INDEX)
      binds = []
      return true
    },
=======
    /** The draws of this picture that are made one by one. To be told before it begins. */
    alone(list: Alone[]) {
      several = list
      if (!list.length) return
      let name = listed(),
        corners = 0
      list.forEach(({ wide, first, triangles, copies, shift }, i) => {
        its.set([name, triangles, copies, shift, wide, first, corners, i], 64 * i)
        begins.set([0, 1, corners, 0, 0], 5 * i)
        name += 32 * Math.ceil((triangles * copies) / 32)
        corners += 3 * triangles * copies
      })
      const { layout } = names.alone()
      if (!theirs || theirs.out.size < 4 * corners) {
        drop(theirs?.out, theirs?.its, theirs?.draws)
        const its = make(256 * mostAlone, GPUBufferUsage.UNIFORM | COPY_DST)
        theirs = {
          its,
          draws: make(20 * mostAlone, STORAGE | INDIRECT | COPY_DST),
          out: make(4 * Math.ceil(1.25 * corners), STORAGE | INDEX),
          group: device.createBindGroup({
            layout,
            entries: [{ binding: 0, resource: { buffer: its, size: 32 } }],
          }),
          picks: new Map(),
        }
      }
      if (bits!.size < name / 8 + 4) {
        drop(bits)
        bits = make(4 * Math.ceil((1.25 * name) / 32 + 1), STORAGE | COPY_DST)
        theirs.picks.clear()
        binds = []
      }
      device.queue.writeBuffer(theirs.its, 0, its, 0, 64 * list.length)
      device.queue.writeBuffer(theirs.draws, 0, begins, 0, 5 * list.length)
    },
    /** What one of those needs to be drawn bare, and what it draws from in the end. */
    name(pass: GPURenderPassEncoder, i: number) {
      pass.setBindGroup(3, theirs!.group, [256 * i])
    },
    theirs: () => theirs!,
>>>>>>> f4a1448a2 (Marquetry: only the leaves of trees that show get their finish, and so does any other solid draw of three.js [skip ci])
    /** Begin the pass for the bare draws. With `turned`, near is 1. */
    begin(encoder: GPUCommandEncoder, [width, height]: number[], samples: number, turned: boolean) {
      if (picture?.width !== width || picture.height !== height || picture.sampleCount !== samples) {
        drop(picture, depth)
        const { RENDER_ATTACHMENT, TEXTURE_BINDING } = GPUTextureUsage
        const size = { size: [width, height], sampleCount: samples }
        picture = device.createTexture({
          ...size,
          format: names.format,
          usage: RENDER_ATTACHMENT | TEXTURE_BINDING,
        })
        depth = device.createTexture({
          ...size,
          format: names.depth,
          usage: RENDER_ATTACHMENT | TEXTURE_BINDING,
        })
        binds = []
        looks = []
        last = undefined
      }
      around = turned
      points = Math.max(points, width * height * samples)
      return encoder.beginRenderPass({
        label: 'shows: bare',
        colorAttachments: [
          { view: picture!.createView(), clearValue: [0, 0, 0, 0], loadOp: 'clear', storeOp: 'store' },
        ],
        depthStencilAttachment: {
          view: depth!.createView(),
          depthClearValue: turned ? 0 : 1,
          depthLoadOp: 'clear',
          depthStoreOp: look ? 'store' : 'discard',
        },
      })
    },
    /** Once they are drawn: write the lists of what shows. */
    end(encoder: GPUCommandEncoder) {
      const { width, height, sampleCount } = picture!
      const jobs = [names.plan(), names.mark(sampleCount), names.many(), names.place(), names.gather()]
      if (!binds.length)
        binds = [
          bind(jobs[0], [from!.draws, sums, args, draws]),
          bind(jobs[1], [picture!.createView(), bits!]),
          bind(jobs[2], [from!.draws, sums, bits!, draws]),
          bind(jobs[3], [draws]),
          bind(jobs[4], [from!.draws, sums, bits!, draws, from!.index, index!]),
        ]
      encoder.clearBuffer(bits!)
      const run = (i: number, label: string, go: (pass: GPUComputePassEncoder) => void) => {
        const pass = encoder.beginComputePass({ label: 'shows: ' + label })
        pass.setPipeline(jobs[i])
        pass.setBindGroup(0, binds[i])
        go(pass)
        pass.end()
      }
      run(0, 'plan', (pass) => pass.dispatchWorkgroups(1))
      run(1, 'mark', (pass) => pass.dispatchWorkgroups(Math.ceil(width / 8), Math.ceil(height / 8)))
<<<<<<< HEAD
      run(2, 'how many', (pass) => pass.dispatchWorkgroupsIndirect(args, 0))
      run(3, 'where', (pass) => pass.dispatchWorkgroups(1))
      run(4, 'gather', (pass) => pass.dispatchWorkgroupsIndirect(args, 0))
=======
      run(2, 'gather', (pass) => pass.dispatchWorkgroupsIndirect(args, 0))
      if (several.length) {
        const { pick, picks } = names.alone()
        const { its, out, draws: into, picks: known } = theirs!
        const pass = encoder.beginComputePass({ label: 'shows: pick' })
        pass.setPipeline(pick)
        several.forEach(({ index, triangles, copies }, i) => {
          let group = known.get(index)
          if (!group) {
            // Lists of what is long gone must not be held for ever.
            if (known.size > 2 * mostAlone) known.clear()
            const buffers = [its, bits!, index ?? sums, out, into]
            group = device.createBindGroup({
              layout: picks,
              entries: buffers.map((buffer, binding) => ({
                binding,
                resource: binding ? { buffer } : { buffer, size: 32 },
              })),
            })
            known.set(index, group)
          }
          pass.setBindGroup(0, group, [256 * i])
          pass.dispatchWorkgroups(Math.ceil((triangles * copies) / block))
        })
        pass.end()
      }
>>>>>>> f4a1448a2 (Marquetry: only the leaves of trees that show get their finish, and so does any other solid draw of three.js [skip ci])
      if (!look) return void (last = undefined)
      const { projection: p, view } = look
      const half = [Math.ceil(width / 2), Math.ceil(height / 2)]
      if (!looks.length) {
        // Powers of two, so that a step holds all of the one before.
        const size = half.map((n) => 2 ** Math.ceil(Math.log2(n)))
        const label = 'farthest ' + size
        if (far?.picture.label !== label) {
          drop(far?.picture)
          const mipLevelCount = 1 + Math.log2(Math.max(...size))
          const picture = device.createTexture({
            label,
            size,
            mipLevelCount,
            format: 'r32float',
            usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING,
          })
          far = {
            picture,
            all: picture.createView(),
            steps: Array.from({ length: mipLevelCount }, (_, i) =>
              picture.createView({ baseMipLevel: i, mipLevelCount: 1 }),
            ),
          }
        }
        const { steps } = far!
        looks = steps.map((to, i) =>
          i
            ? bind(names.farther(), [steps[i - 1], to])
            : bind(names.farthest(sampleCount, around), [depth!.createView(), to, lens]),
        )
      }
      device.queue.writeBuffer(lens, 0, new Float32Array([p[10], p[14], 0, 0]))
      const pass = encoder.beginComputePass({ label: 'shows: farthest' })
      looks.forEach((group, i) => {
        pass.setPipeline(i ? names.farther() : names.farthest(sampleCount, around))
        pass.setBindGroup(0, group)
        const [w, h] = half.map((n) => Math.ceil(n / 2 ** i / 8))
        pass.dispatchWorkgroups(w, h)
      })
      pass.end()
      last = { view: new Float32Array(view), projection: new Float32Array(p), size: half }
    },
    close() {
      drop(sums, args, draws, index, bits, picture, depth, lens, far?.picture)
      drop(theirs?.its, theirs?.out, theirs?.draws)
    },
  }
}
export type Shows = ReturnType<typeof showsOf>
