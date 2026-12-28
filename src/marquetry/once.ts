// Finishes each dot of the picture once, however many triangles meet in it. A card finishes dots
// in blocks of two by two, for every triangle that touches one. Where triangles are a few dots
// large that is four times the work and more, in small batches that seldom fill the card.
//
// What shows is known before anything has its finish (shows.ts): for each sample its triangle, its
// group, how far off it is and how it slopes. So here a program goes over the blocks. Samples of a
// group that lie in one surface become an entry of the block. It names a triangle for each of the
// four dots, and a dot without that surface takes the one of its neighbour, so that the slopes
// between dots are true. An edge between two surfaces stays as smooth as before, as each has its
// own entry and covers its own samples.
//
// Then squares of 16 dots are drawn with the finish of each group that shows in them. A depth that
// is no depth, but the number of the entry, keeps each finish to its own samples. The finish works
// out the corners of its triangle by itself (`atOnce` in corners.ts). In the end the picture gets
// its true depth.

import type { Bench } from './ahead.ts'
import { own } from './lists.ts'
import { programsOn, type Program } from './programs.ts'

/** What a block and an entry take, in words. */
export const blockWords = 3,
  entryWords = 9
/** The number of groups, and how many surfaces of one group are told apart in a block. */
const groups = 1024,
  layers = 16
const side = 16
// Four samples a dot, as many as the picture of the eye has. Others are drawn as before.
export const samples = 4
const codes = groups * layers
/** So many entries for each block there is room for. */
const entriesOf = 2

/** What the bare draws write for a dot beside its triangle: how it slopes. */
export const sloping = /* wgsl */ `
fn slopeOf(z:f32)->u32{
  let s=vec2f(dpdx(z),dpdy(z))*1000./max(z,1e-30);
  let e=vec2u(round(s/(1.+abs(s))*127.)+128.);
  return e.x|(e.y<<8u);
}`

type Parts = {
  /** Words that give the corner of a triangle from the lists: `cornerOf(i,from_)`. */
  cornerOf: string
  /** How many corners a block of the lists has. */
  blockOf: number
  /** Where in `sums` the bits begin that say which groups are finished here. */
  mine: number
}
const sorting = ({ cornerOf, blockOf, mine }: Parts) => /* wgsl */ `
@group(0) @binding(0) var names:texture_multisampled_2d<u32>;
@group(0) @binding(1) var depths:texture_depth_multisampled_2d;
@group(0) @binding(2) var<storage,read> list:array<u32>;
@group(0) @binding(3) var slots:texture_2d<f32>;
@group(0) @binding(4) var held:texture_2d<u32>;
@group(0) @binding(5) var<storage,read> draws:array<u32>;
@group(0) @binding(6) var<storage,read> sums:array<u32>;
@group(0) @binding(7) var<storage,read_write> counts:array<atomic<u32>>;
@group(0) @binding(8) var<storage,read_write> blocks:array<u32>;
@group(0) @binding(9) var<storage,read_write> entries:array<u32>;
@group(0) @binding(10) var<storage,read_write> items:array<u32>;
${cornerOf}
const all_=${4 * samples}u;
var<workgroup> many:atomic<u32>;
var<workgroup> room:u32;
var<workgroup> met:array<atomic<u32>,${codes / 32}>;
fn slope(s:u32)->vec2f{
  let e=(vec2f(vec2u(s&255u,s>>8u))-128.)/127.;
  return e/max(1.-abs(e),vec2f(.004));
}
@compute @workgroup_size(${(side / 2) ** 2}) fn main(@builtin(workgroup_id) tile:vec3u,@builtin(local_invocation_index) k:u32){
  let size=textureDimensions(names);
  let wide=(size.x+1u)/2u;
  let block=tile.xy*${side / 2}u+vec2u(k%${side / 2}u,k/${side / 2}u);
  let inside=all(2u*block<size);
  var its:array<vec4u,${4 * samples}>;
  var far:array<f32,${4 * samples}>;
  // Of each surface the sample that it was first met at.
  var first:array<u32,${4 * samples}>;
  var of_:array<u32,${4 * samples}>;
  var n=0u;
  if(inside){
    for(var i=0u;i<all_;i++){
      of_[i]=15u;
      let at=2u*block+vec2u((i/${samples}u)&1u,i/${2 * samples}u);
      if(any(at>=size)){continue;}
      let it=textureLoad(names,at,i%${samples}u);
      its[i]=it;
      if(it.z==0u){continue;}
      let g=(it.z-1u)%${groups}u;
      if(((sums[${mine}u+(g>>5u)]>>(g&31u))&1u)==0u){continue;}
      let z=textureLoad(depths,at,i%${samples}u);
      far[i]=z;
      var found=n;
      for(var c=0u;c<n;c++){
        let j=first[c];let o=its[j];
        if((o.z-1u)%${groups}u!=g){continue;}
        if(all(o.xy==it.xy)){found=c;break;}
        if(any(abs(vec2i(vec2u(o.w&255u,o.w>>8u))-vec2i(vec2u(it.w&255u,it.w>>8u)))>vec2i(12))){continue;}
        let step_=vec2f(vec2i(vec2u((i/${samples}u)&1u,i/${2 * samples}u))-vec2i(vec2u((j/${samples}u)&1u,j/${2 * samples}u)));
        let s=slope(o.w);
        let should=far[j]*(1.+dot(s,step_)*.001);
        // As far as a dot reaches along the surface, and a little more.
        if(abs(z-should)<=far[j]*.001*(1.+abs(s.x)+abs(s.y))){found=c;break;}
      }
      // No more can be told apart. Whatever comes now goes with the last of its group.
      if(found==15u){
        found=0u;
        for(var c=0u;c<n;c++){if((its[first[c]].z-1u)%${groups}u==g){found=c;}}
      }
      if(found==n){first[n]=i;n++;}
      of_[i]=found;
    }
  }
  let from_=atomicAdd(&many,n);
  workgroupBarrier();
  if(k==0u){
    let sum=atomicLoad(&many);
    if(sum>0u){room=atomicAdd(&counts[0],sum);}
  }
  let base=workgroupUniformLoad(&room)+from_;
  let fits=${entryWords}u*(base+n)<=arrayLength(&entries);
  if(inside){
    var low=0xffffffffu;var high=0xffffffffu;
    if(n>0u&&fits){
      low=0u;high=0u;
      for(var i=0u;i<all_;i++){
        if(i<8u){low|=of_[i]<<(4u*i);}else{high|=of_[i]<<(4u*(i-8u));}
      }
    }
    let at=${blockWords}u*(block.y*wide+block.x);
    blocks[at]=base|((max(n,1u)-1u)<<27u);blocks[at+1u]=low;blocks[at+2u]=high;
  }
  if(fits){
    for(var c=0u;c<n;c++){
      let g=(its[first[c]].z-1u)%${groups}u;
      var layer=0u;
      for(var o=0u;o<c;o++){if((its[first[o]].z-1u)%${groups}u==g){layer++;}}
      let code=g*${layers}u+layer;
      atomicOr(&met[code>>5u],1u<<(code&31u));
      let to=${entryWords}u*(base+c);
      entries[to]=code;
      // For each dot the triangle that covers most of it.
      var best:array<u32,4>;
      for(var d=0u;d<4u;d++){
        best[d]=99u;
        var most=0u;
        for(var i=d*${samples}u;i<(d+1u)*${samples}u;i++){
          if(of_[i]!=c){continue;}
          var same=0u;
          for(var o=i;o<(d+1u)*${samples}u;o++){if(of_[o]==c&&all(its[o].xy==its[i].xy)){same++;}}
          if(same>most){most=same;best[d]=i;}
        }
      }
      var last=99u;var words=vec2u(0u);
      for(var d=0u;d<4u;d++){
        var i=best[d];
        for(var o=1u;o<4u&&i==99u;o++){i=best[d^o];}
        if(last==99u||any(its[i].xyz!=its[last].xyz)){
          let it=its[i];
          let t=3u*((it.x|(it.y<<16u))-1u);
          let from_=draws[5u*(it.z-1u)+2u]/${blockOf}u*2u+(draws[5u*(it.z-1u)+4u]>>1u);
          words=vec2u(cornerOf(t,from_),(cornerOf(t+1u,from_)&${2 ** own - 1}u)|((cornerOf(t+2u,from_)&${2 ** own - 1}u)<<${own}u));
          last=i;
        }
        entries[to+1u+2u*d]=words.x;entries[to+2u+2u*d]=words.y;
      }
    }
  }
  workgroupBarrier();
  for(var w=k;w<${codes / 32}u;w+=${(side / 2) ** 2}u){
    var bits=atomicLoad(&met[w]);
    while(bits!=0u){
      let code=32u*w+firstTrailingBit(bits);
      bits&=bits-1u;
      let to=atomicAdd(&counts[1],1u);
      if(to>=arrayLength(&items)){continue;}
      items[to]=(code<<17u)|(tile.y*((size.x+${side - 1}u)/${side}u)+tile.x);
      atomicAdd(&counts[2u+code/${layers}u],1u);
    }
  }
}`
// The squares of one group come one after the other.
const lanes = 256
const ordering = /* wgsl */ `
@group(0) @binding(0) var<storage,read_write> counts:array<u32>;
@group(0) @binding(1) var<storage,read_write> args:array<u32>;
var<workgroup> own_:array<u32,${groups}>;
var<workgroup> begins:array<u32,${groups}>;
@compute @workgroup_size(${lanes}) fn main(@builtin(local_invocation_index) k:u32){
  for(var g=k;g<${groups}u;g+=${lanes}u){own_[g]=counts[2u+g];}
  workgroupBarrier();
  if(k==0u){
    var at=0u;
    for(var g=0u;g<${groups}u;g++){begins[g]=at;at+=own_[g];}
    args[${4 * groups}u]=(at+${lanes - 1}u)/${lanes}u;args[${4 * groups + 1}u]=1u;args[${4 * groups + 2}u]=1u;
    counts[1]=at;
  }
  workgroupBarrier();
  for(var g=k;g<${groups}u;g+=${lanes}u){
    counts[2u+g]=begins[g];
    args[4u*g]=6u*own_[g];args[4u*g+1u]=1u;args[4u*g+2u]=6u*begins[g];args[4u*g+3u]=0u;
  }
}`
const scattering = /* wgsl */ `
@group(0) @binding(0) var<storage,read_write> counts:array<atomic<u32>>;
@group(0) @binding(1) var<storage,read> items:array<u32>;
@group(0) @binding(2) var<storage,read_write> squares:array<u32>;
@compute @workgroup_size(${lanes}) fn main(@builtin(global_invocation_id) at:vec3u){
  if(at.x>=atomicLoad(&counts[1])){return;}
  let item=items[at.x];
  squares[atomicAdd(&counts[2u+(item>>17u)/${layers}u],1u)]=item;
}`
const depthOf = `f32(code+1u)/${2 * codes}.`
const wholeScreen = /* wgsl */ `
@vertex fn whole(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
  return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,0.,1.);
}`
// Which entry a sample belongs to, as a depth. What was drawn before may hide it.
const numbering = /* wgsl */ `${wholeScreen}
@group(0) @binding(0) var<storage,read> blocks:array<u32>;
@group(0) @binding(1) var<storage,read> entries:array<u32>;
@group(0) @binding(2) var<uniform> size:vec4u;
@group(0) @binding(3) var depths:texture_depth_multisampled_2d;
@group(0) @binding(4) var before:texture_depth_multisampled_2d;
@fragment fn main(@builtin(position) p:vec4f,@builtin(sample_index) s:u32)->@builtin(frag_depth) f32{
  let at=vec2u(p.xy);
  let block=${blockWords}u*((at.y>>1u)*size.z+(at.x>>1u));
  let i=4u*((at.x&1u)|((at.y&1u)<<1u))+s;
  let its=(blocks[block+1u+(i>>3u)]>>(4u*(i&7u)))&15u;
  if(its==15u||textureLoad(before,at,s)>textureLoad(depths,at,s)){discard;}
  let code=entries[${entryWords}u*((blocks[block]&${2 ** 27 - 1}u)+its)];
  return ${depthOf};
}`
const deepening = /* wgsl */ `${wholeScreen}
@group(0) @binding(0) var<storage,read> blocks:array<u32>;
@group(0) @binding(1) var<uniform> size:vec4u;
@group(0) @binding(2) var depths:texture_depth_multisampled_2d;
@fragment fn main(@builtin(position) p:vec4f,@builtin(sample_index) s:u32)->@builtin(frag_depth) f32{
  let at=vec2u(p.xy);
  let block=${blockWords}u*((at.y>>1u)*size.z+(at.x>>1u));
  let i=4u*((at.x&1u)|((at.y&1u)<<1u))+s;
  if(((blocks[block+1u+(i>>3u)]>>(4u*(i&7u)))&15u)==15u){discard;}
  return textureLoad(depths,at,s);
}`
/** The corners of the squares, the same for every finish. */
export const squares = /* wgsl */ `
struct Out{@builtin(position) at:vec4f,@location(0) @interpolate(flat) code:u32};
@group(3) @binding(2) var<storage,read> squares:array<u32>;
@group(3) @binding(3) var<uniform> size:vec4u;
@vertex fn main(@builtin(vertex_index) v:u32)->Out{
  let item=squares[v/6u];let c=v%6u;let code=item>>17u;let tile=item&131071u;
  let corner=vec2u(u32(c==1u||c==2u||c==4u),u32(c==2u||c==4u||c==5u));
  let at=min((vec2u(tile%size.w,tile/size.w)+corner)*${side}u,size.xy);
  let place=vec2f(at)/vec2f(size.xy)*2.-1.;
  return Out(vec4f(place.x,-place.y,${depthOf},1.),code);
}`
const depthFormat = 'depth32float' as const

/** What all views share. */
export function onceOn(device: GPUDevice, group: Bench['group'], parts: Parts) {
  const { VERTEX, FRAGMENT } = GPUShaderStage
  const read = { type: 'read-only-storage' as const }
  const drawing = new Map<string, GPURenderPipeline>()
  const over = (
    code: string,
    fragmentTargets: (GPUColorTargetState | null)[],
    depth: GPUDepthStencilState,
  ) => {
    const module = device.createShaderModule({ code })
    return device.createRenderPipeline({
      layout: 'auto',
      vertex: { module, entryPoint: 'whole' },
      fragment: { module, entryPoint: 'main', targets: fragmentTargets },
      depthStencil: depth,
      multisample: { count: samples },
    })
  }
  const kept = (key: string, make: () => GPURenderPipeline) => {
    const made = drawing.get(key) ?? make()
    drawing.set(key, made)
    return made
  }
  const targets = ({ colorFormats }: GPURenderBundleEncoderDescriptor) =>
    [...colorFormats].map((format) => format && { format, writeMask: 0 })
  return {
    depthFormat,
    /** Where a finish finds its squares and entries. */
    layout: group({
      entries: [
        { binding: 0, visibility: FRAGMENT, buffer: read },
        { binding: 1, visibility: FRAGMENT, buffer: read },
        { binding: 2, visibility: VERTEX, buffer: read },
        { binding: 3, visibility: VERTEX | FRAGMENT, buffer: {} },
      ],
    }),
    programs: programs(parts),
    number: (into: GPURenderBundleEncoderDescriptor) =>
      kept('number ' + [...into.colorFormats], () =>
        over(numbering, targets(into), {
          format: depthFormat,
          depthWriteEnabled: true,
          depthCompare: 'always',
        }),
      ),
    deepen: (into: GPURenderBundleEncoderDescriptor) =>
      kept('deepen ' + [...into.colorFormats, into.depthStencilFormat], () =>
        over(deepening, targets(into), {
          format: into.depthStencilFormat!,
          depthWriteEnabled: true,
          depthCompare: 'greater-equal',
        }),
      ),
    /** What the finishes are drawn into. */
    into: ({ colorFormats }: GPURenderBundleEncoderDescriptor): GPURenderBundleEncoderDescriptor => ({
      colorFormats,
      depthStencilFormat: depthFormat,
      sampleCount: samples,
    }),
  }
}
export type OnceOn = ReturnType<typeof onceOn>
const programs = (parts: Parts) => ({
  sort: { code: sorting(parts) } as Program,
  order: { code: ordering } as Program,
  scatter: { code: scattering } as Program,
})

/** What is finished once in one view. */
export function onceOf(device: GPUDevice, on: OnceOn, after: (then: () => void) => void) {
  const { STORAGE, INDIRECT, COPY_DST, UNIFORM } = GPUBufferUsage
  const make = (size: number, usage: number) => device.createBuffer({ size, usage })
  const shelf = programsOn(device)
  const size = make(16, UNIFORM | COPY_DST)
  /**
   * What the card writes for a picture. Its dots still read that when the next picture begins, so
   * all of it is there twice.
   */
  type Lists = {
    counts: GPUBuffer
    args: GPUBuffer
    blocks: GPUBuffer
    entries: GPUBuffer
    items: GPUBuffer
    squares: GPUBuffer
    group: GPUBindGroup
    binds: GPUBindGroup[]
  }
  let both: Lists[] = [],
    now: Lists | undefined,
    room = [0, 0],
    codes: GPUTexture | undefined
  const bind = (
    pipeline: GPUComputePipeline | GPURenderPipeline,
    list: (GPUBuffer | GPUTextureView)[],
  ) =>
    device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: list.map((x, binding) => ({
        binding,
        resource: x instanceof GPUBuffer ? { buffer: x } : x,
      })),
    })
  const drop = () => {
    const old = both
    after(() => {
      for (const { counts, args, blocks, entries, items, squares } of old)
        for (const one of [counts, args, blocks, entries, items, squares]) one.destroy()
    })
  }
  const listsFor = ([all, tiles]: number[]): Lists => {
    const most = 4 * Math.max(65536, 24 * tiles)
    const blocks = make(4 * blockWords * all, STORAGE),
      entries = make(4 * entryWords * entriesOf * all, STORAGE),
      squares = make(most, STORAGE)
    return {
      counts: make(4 * (2 + groups), STORAGE | COPY_DST),
      args: make(16 * groups + 12, STORAGE | INDIRECT),
      blocks,
      entries,
      items: make(most, STORAGE),
      squares,
      group: device.createBindGroup({
        layout: on.layout,
        entries: [blocks, entries, squares, size].map((buffer, binding) => ({
          binding,
          resource: { buffer },
        })),
      }),
      binds: [],
    }
  }
  const dropCodes = () => {
    const old = codes
    after(() => old?.destroy())
  }
  const self = {
    /**
     * Has room for a picture of this size. It only grows, as pictures get smaller in motion. Tells
     * whether whoever draws from it must take the new one.
     */
    fit(wide: number, high: number) {
      if (codes?.width === wide && codes.height === high) return false
      const across = Math.ceil(wide / 2),
        all = across * Math.ceil(high / 2),
        tiles = Math.ceil(wide / side) * Math.ceil(high / side)
      dropCodes()
      codes = device.createTexture({
        size: [wide, high],
        sampleCount: samples,
        format: depthFormat,
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
      })
      device.queue.writeBuffer(size, 0, new Uint32Array([wide, high, across, Math.ceil(wide / side)]))
      if (room[0] >= all && room[1] >= tiles) return false
      drop()
      room = [Math.max(room[0], all), Math.max(room[1], tiles)]
      both = [listsFor(room), listsFor(room)]
      return true
    },
    /** Goes over what shows and lists what is to be finished where, in one of the two. */
    sort(
      encoder: GPUCommandEncoder,
      from: {
        names: GPUTexture
        depth: GPUTexture
        list: GPUBuffer
        slots: GPUTexture
        held: GPUTexture
        draws: GPUBuffer
        sums: GPUBuffer
      },
      again: boolean,
      which: number,
    ) {
      const { sort, order, scatter } = on.programs
      const jobs = [shelf.of(sort), shelf.of(order), shelf.of(scatter)] as GPUComputePipeline[]
      now = both[which]
      if (again) for (const one of both) one.binds = []
      const { counts, args, blocks, entries, items, squares } = now
      if (!now.binds.length) {
        const { names, depth, list, slots, held, draws, sums } = from
        now.binds = [
          bind(jobs[0], [
            names.createView(),
            depth.createView(),
            list,
            slots.createView(),
            held.createView(),
            draws,
            sums,
            counts,
            blocks,
            entries,
            items,
          ]),
          bind(jobs[1], [counts, args]),
          bind(jobs[2], [counts, items, squares]),
        ]
      }
      const { binds } = now
      encoder.clearBuffer(counts)
      const run = (i: number, label: string, go: (pass: GPUComputePassEncoder) => void) => {
        const pass = encoder.beginComputePass({ label: 'shows: ' + label })
        pass.setPipeline(jobs[i])
        pass.setBindGroup(0, binds[i])
        go(pass)
        pass.end()
      }
      const { width, height } = from.names
      run(0, 'sort', (pass) =>
        pass.dispatchWorkgroups(Math.ceil(width / side), Math.ceil(height / side)),
      )
      run(1, 'order', (pass) => pass.dispatchWorkgroups(1))
      run(2, 'scatter', (pass) => pass.dispatchWorkgroupsIndirect(args, 16 * groups))
    },
    /** Draws the squares of a group with the finish that is set. */
    draw(pass: GPURenderBundleEncoder | GPURenderPassEncoder, nth: number, which: number) {
      const { group, args } = both[which]
      pass.setBindGroup(3, group)
      pass.drawIndirect(args, 16 * nth)
    },
    /** Tells the samples apart by their entries. `before` holds how far off is what was drawn already. */
    begin(
      encoder: GPUCommandEncoder,
      colorAttachments: GPURenderPassColorAttachment[],
      into: GPURenderBundleEncoderDescriptor,
      depth: GPUTexture,
      before: GPUTextureView,
    ) {
      const pass = encoder.beginRenderPass({
        label: 'shows: once',
        colorAttachments,
        depthStencilAttachment: {
          view: codes!.createView(),
          depthClearValue: 0,
          depthLoadOp: 'clear',
          depthStoreOp: 'discard',
        },
      })
      const how = on.number(into)
      pass.setPipeline(how)
      pass.setBindGroup(0, bind(how, [now!.blocks, now!.entries, size, depth.createView(), before]))
      pass.draw(3)
      return pass
    },
    /** Gives the picture the true depth of all that was finished here. */
    end(pass: GPURenderPassEncoder, into: GPURenderBundleEncoderDescriptor, depth: GPUTexture) {
      const how = on.deepen(into)
      pass.setPipeline(how)
      pass.setBindGroup(0, bind(how, [now!.blocks, size, depth.createView()]))
      pass.draw(3)
    },
    close() {
      drop()
      dropCodes()
      after(() => size.destroy())
    },
  }
  return self
}
export type Once = ReturnType<typeof onceOf>
