// Packs a picture in blocks of 4 by 4 dots (BC7), which takes a quarter of the room, on the
// card itself. The format: https://registry.khronos.org/DataFormat/specs/1.3/dataformat.1.3.html#BPTC
//
// Each block is tried in several of the format's ways, and the shader knows what every way
// would show, so it also says how far the best one is from the dots it was made of. Whoever
// asks decides by that whether the picture may be packed at all.

import { spent } from './handed.ts'

const wgsl = /* wgsl */ `
struct Job{ size:vec2u, row:u32, start:u32, blocks:vec2u, wide:u32, rest:u32 }
@group(0) @binding(0) var<storage,read> dots:array<u32>;
@group(0) @binding(1) var<storage,read_write> packed:array<u32>;
// How many blocks are how far off, in quarters of a step of 255, and the sum of all squares.
@group(0) @binding(2) var<storage,read_write> off:array<atomic<u32>,${64 + 2}>;
@group(0) @binding(3) var<uniform> job:Job;

const halves=array<u32,64>(
0xCCCC,0x8888,0xEEEE,0xECC8,0xC880,0xFEEC,0xFEC8,0xEC80,0xC800,0xFFEC,0xFE80,0xE800,0xFFE8,0xFF00,0xFFF0,0xF000,
0xF710,0x008E,0x7100,0x08CE,0x008C,0x7310,0x3100,0x8CCE,0x088C,0x3110,0x6666,0x366C,0x17E8,0x0FF0,0x718E,0x399C,
0xAAAA,0xF0F0,0x5A5A,0x33CC,0x3C3C,0x55AA,0x9696,0xA55A,0x73CE,0x13C8,0x324C,0x3BDC,0x6996,0xC33C,0x9966,0x0660,
0x0272,0x04E4,0x4E40,0x2720,0xC936,0x936C,0x39C6,0x639C,0x9336,0x9CC6,0x817E,0xE718,0xCCF0,0x0FCC,0x7744,0xEE22);
const anchors=array<u32,64>(
15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,15,2,8,2,2,8,8,15,2,8,2,2,8,8,2,2,
15,15,6,8,2,8,15,15,2,8,2,2,2,15,15,6,6,2,6,8,15,15,2,2,15,15,15,15,15,2,2,15);
const weigh2=array<f32,4>(0.,21.,43.,64.);
const weigh3=array<f32,8>(0.,9.,18.,27.,37.,46.,55.,64.);
const weigh4=array<f32,16>(0.,4.,9.,13.,17.,21.,26.,30.,34.,38.,43.,47.,51.,55.,60.,64.);

var<private> px:array<vec4f,16>;
// What the last fit found: two ends as the format keeps them, and the step of each dot.
struct Fit{ a:vec4u, b:vec4u, off:f32 }
var<private> tried:array<u32,16>;
var<private> steps:array<u32,16>;

fn weight(k:u32,bits:u32)->f32{
  if(bits==2){return weigh2[k];}
  if(bits==3){return weigh3[k];}
  return weigh4[k];
}
// The colour that the card makes of an end kept in so many bits.
fn full(q:vec4u,bits:vec4u)->vec4f{ return vec4f((q<<(vec4u(8)-bits))|(q>>(2*bits-vec4u(8)))); }
fn near(v:vec4f,bits:vec4u)->vec4u{
  return vec4u(clamp(round(v*vec4f((vec4u(1)<<bits)-vec4u(1))/255.),vec4f(0.),vec4f(255.)));
}
// The closest end whose last bits are all p.
fn odd(v:vec4f,bits:vec4u,p:u32)->vec4u{
  let most=vec4f((vec4u(1)<<bits)-vec4u(1));
  let q=clamp(round((v*most/255.-f32(p))*.5),vec4f(0.),floor(most*.5));
  return vec4u(q)*2+p;
}
struct Ends{ a:vec4u, b:vec4u }
fn square(v:vec4f)->f32{ return dot(v,v); }
// last: 0 no bit in common, 1 one for each end, 2 one for both.
fn keep(a:vec4f,b:vec4f,bits:vec4u,last:u32,by:vec4f)->Ends{
  if(last==0){ return Ends(near(a,bits),near(b,bits)); }
  let a0=odd(a,bits,0);
  let a1=odd(a,bits,1);
  let b0=odd(b,bits,0);
  let b1=odd(b,bits,1);
  let ea0=square((full(a0,bits)-a)*by);
  let ea1=square((full(a1,bits)-a)*by);
  let eb0=square((full(b0,bits)-b)*by);
  let eb1=square((full(b1,bits)-b)*by);
  if(last==2){ if(ea0+eb0<=ea1+eb1){return Ends(a0,b0);} return Ends(a1,b1); }
  return Ends(select(a1,a0,ea0<=ea1),select(b1,b0,eb0<=eb1));
}
// Gives each dot of the mask its closest step, and how far all are off together.
fn measure(e:Ends,mask:u32,bits:vec4u,index:u32,by:vec4f)->f32{
  let a=full(e.a,bits);
  let b=full(e.b,bits);
  let along=(b-a)*by;
  let long=dot(along,along);
  let most=i32(1u<<index)-1;
  var sum=0.;
  for(var i=0u;i<16;i++){
    if(((mask>>i)&1)==0){continue;}
    let t=select(0.,dot((px[i]-a)*by,along)/long,long>0.);
    let mid=clamp(i32(round(t*f32(most))),0,most);
    var best=1e9;
    for(var k=max(0,mid-1);k<=min(most,mid+1);k++){
      let w=weight(u32(k),index);
      let miss=square((floor(((64.-w)*a+w*b+32.)/64.)-px[i])*by);
      if(miss<best){best=miss;tried[i]=u32(k);}
    }
    sum+=best;
  }
  return sum;
}
fn fit(mask:u32,bits:vec4u,last:u32,index:u32,by:vec4f,rounds:u32)->Fit{
  var mean=vec4f(0.);
  var n=0.;
  var low=vec4f(255.);
  var high=vec4f(0.);
  for(var i=0u;i<16;i++){ if(((mask>>i)&1)!=0){
    mean+=px[i]; n+=1.; low=min(low,px[i]); high=max(high,px[i]);
  } }
  mean/=n;
  var c0=vec4f(0.);var c1=vec4f(0.);var c2=vec4f(0.);var c3=vec4f(0.);
  for(var i=0u;i<16;i++){ if(((mask>>i)&1)!=0){
    let d=(px[i]-mean)*by;
    c0+=d*d.x;c1+=d*d.y;c2+=d*d.z;c3+=d*d.w;
  } }
  // The direction in which the dots differ most. Begin with the column of the widest.
  var axis=c0;
  if(c1.y>c0.x){axis=c1;}
  if(c2.z>max(c0.x,c1.y)){axis=c2;}
  if(c3.w>max(max(c0.x,c1.y),c2.z)){axis=c3;}
  for(var i=0;i<6;i++){
    let next=axis.x*c0+axis.y*c1+axis.z*c2+axis.w*c3;
    let size=max(max(abs(next.x),abs(next.y)),max(abs(next.z),abs(next.w)));
    if(size<1e-6){break;}
    axis=next/size;
  }
  let long=dot(axis,axis);
  var t0=1e9;var t1=-1e9;
  for(var i=0u;i<16;i++){ if(((mask>>i)&1)!=0){
    let t=select(0.,dot((px[i]-mean)*by,axis)/long,long>1e-9);
    t0=min(t0,t);t1=max(t1,t);
  } }
  var a=clamp(mean+axis*t0,vec4f(0.),vec4f(255.));
  var b=clamp(mean+axis*t1,vec4f(0.),vec4f(255.));
  var best=Fit(vec4u(0),vec4u(0),1e9);
  var kept:array<u32,16>;
  for(var round=0u;round<=rounds;round++){
    let ends=keep(a,b,bits,last,by);
    let miss=measure(ends,mask,bits,index,by);
    if(miss>=best.off){break;}
    best=Fit(ends.a,ends.b,miss);
    kept=tried;
    if(round==rounds||miss<.5){break;}
    // The ends that suit these steps best.
    var aa=0.;var ab=0.;var bb=0.;var ax=vec4f(0.);var bx=vec4f(0.);
    for(var i=0u;i<16;i++){ if(((mask>>i)&1)!=0){
      let w=weight(tried[i],index)/64.;
      aa+=(1.-w)*(1.-w);ab+=w*(1.-w);bb+=w*w;ax+=(1.-w)*px[i];bx+=w*px[i];
    } }
    let whole=aa*bb-ab*ab;
    if(abs(whole)<1e-4){break;}
    a=clamp((ax*bb-bx*ab)/whole,vec4f(0.),vec4f(255.));
    b=clamp((bx*aa-ax*ab)/whole,vec4f(0.),vec4f(255.));
  }
  for(var i=0u;i<16;i++){ if(((mask>>i)&1)!=0){ steps[i]=kept[i]; } }
  return best;
}
// How much would be left beside a line through the dots of the mask.
fn beside(mask:u32,by:vec4f)->f32{
  var mean=vec4f(0.);
  var n=0.;
  for(var i=0u;i<16;i++){ if(((mask>>i)&1)!=0){ mean+=px[i]; n+=1.; } }
  mean/=n;
  var c0=vec4f(0.);var c1=vec4f(0.);var c2=vec4f(0.);var c3=vec4f(0.);
  for(var i=0u;i<16;i++){ if(((mask>>i)&1)!=0){
    let d=(px[i]-mean)*by;
    c0+=d*d.x;c1+=d*d.y;c2+=d*d.z;c3+=d*d.w;
  } }
  let all=c0.x+c1.y+c2.z+c3.w;
  var axis=c0;
  if(c1.y>c0.x){axis=c1;}
  if(c2.z>max(c0.x,c1.y)){axis=c2;}
  if(c3.w>max(max(c0.x,c1.y),c2.z)){axis=c3;}
  for(var i=0;i<3;i++){
    let next=axis.x*c0+axis.y*c1+axis.z*c2+axis.w*c3;
    let size=max(max(abs(next.x),abs(next.y)),max(abs(next.z),abs(next.w)));
    if(size<1e-6){return 0.;}
    axis=next/size;
  }
  let next=axis.x*c0+axis.y*c1+axis.z*c2+axis.w*c3;
  return max(0.,all-dot(next,axis)/dot(axis,axis));
}

var<private> block:array<u32,4>;
var<private> at:u32;
fn put(v:u32,bits:u32){
  if(bits==0){return;}
  let i=at>>5;let s=at&31;
  block[i]|=v<<s;
  if(s+bits>32){block[i+1]|=v>>(32-s);}
  at+=bits;
}
fn begin(mode:u32){ block=array<u32,4>(0,0,0,0); at=0; put(1u<<mode,mode+1); }
// The first dot of each part has its highest bit left out, so it must be 0.
fn turn(f:Fit,anchor:u32,index:u32,mask:u32)->Fit{
  if((steps[anchor]>>(index-1))==0){return f;}
  for(var i=0u;i<16;i++){ if(((mask>>i)&1)!=0){ steps[i]=(1u<<index)-1-steps[i]; } }
  return Fit(f.b,f.a,f.off);
}
fn putSteps(index:u32,second:u32){
  for(var i=0u;i<16;i++){ put(steps[i],index-select(0u,1u,i==0||i==second)); }
}

@compute @workgroup_size(8,8) fn pack(@builtin(global_invocation_id) id:vec3u){
  if(any(id.xy>=job.blocks)){return;}
  var clear=false;
  for(var i=0u;i<16;i++){
    let p=min(id.xy*4+vec2u(i&3,i>>2),job.size-1);
    px[i]=round(unpack4x8unorm(dots[p.y*job.row+p.x])*255.);
    if(px[i].w<255.){clear=true;}
  }
  let all=vec4f(1.);
  let colour=vec4f(1.,1.,1.,0.);
  // One line through all four channels, sixteen steps.
  var f=turn(fit(0xffff,vec4u(8),1,4,all,3),0,4,0xffff);
  begin(6);
  for(var c=0;c<4;c++){ put(f.a[c]>>1,7); put(f.b[c]>>1,7); }
  put(f.a.x&1,1); put(f.b.x&1,1);
  putSteps(4,99);
  var best=block;
  var least=f.off;
  if(least>8.){
    // One channel by itself, as it goes its own way.
    let was=px;
    for(var r=0u;r<4;r++){
      if(r==0&&!clear){continue;}
      if(r>0){ let c=r-1; for(var i=0u;i<16;i++){ let v=was[i]; px[i][c]=v.w; px[i].w=v[c]; } }
      let rgb=turn(fit(0xffff,vec4u(7,7,7,8),0,2,colour,2),0,2,0xffff);
      let first=steps;
      if(rgb.off<least){
        let one=turn(fit(0xffff,vec4u(8),0,2,vec4f(0.,0.,0.,1.),2),0,2,0xffff);
        if(rgb.off+one.off<least){
          least=rgb.off+one.off;
          begin(5); put(r,2);
          for(var c=0;c<3;c++){ put(rgb.a[c],7); put(rgb.b[c],7); }
          put(one.a.w,8); put(one.b.w,8);
          for(var i=0u;i<16;i++){ put(first[i],select(2u,1u,i==0)); }
          putSteps(2,99);
          best=block;
        }
      }
      px=was;
    }
    // Two parts, each with a line of its own. The likeliest shapes of the parts are tried.
    let by=select(colour,all,clear);
    var names=array<u32,TRIES>();
    var sums=array<f32,TRIES>();
    for(var i=0;i<TRIES;i++){sums[i]=1e9;}
    for(var s=0u;s<64;s++){
      var sum=beside(halves[s],by)+beside(0xffff^halves[s],by);
      var name=s;
      for(var i=0;i<TRIES;i++){ if(sum<sums[i]){
        let a=sums[i];let b=names[i]; sums[i]=sum;names[i]=name; sum=a;name=b;
      } }
    }
    for(var i=0;i<TRIES;i++){
      let s=names[i];
      let two=halves[s];let one=0xffff^two;
      if(clear){
        // Alpha too: 5 bits and one more, four steps.
        let a=turn(fit(one,vec4u(6),1,2,all,2),0,2,one);
        let b=turn(fit(two,vec4u(6),1,2,all,2),anchors[s],2,two);
        if(a.off+b.off<least){
          least=a.off+b.off;
          begin(7); put(s,6);
          for(var c=0;c<4;c++){ put(a.a[c]>>1,5);put(a.b[c]>>1,5);put(b.a[c]>>1,5);put(b.b[c]>>1,5); }
          put(a.a.x&1,1);put(a.b.x&1,1);put(b.a.x&1,1);put(b.b.x&1,1);
          putSteps(2,anchors[s]);
          best=block;
        }
        continue;
      }
      let a=turn(fit(one,vec4u(7),2,3,colour,2),0,3,one);
      let b=turn(fit(two,vec4u(7),2,3,colour,2),anchors[s],3,two);
      if(a.off+b.off<least){
        least=a.off+b.off;
        begin(1); put(s,6);
        for(var c=0;c<3;c++){ put(a.a[c]>>1,6);put(a.b[c]>>1,6);put(b.a[c]>>1,6);put(b.b[c]>>1,6); }
        put(a.a.x&1,1);put(b.a.x&1,1);
        putSteps(3,anchors[s]);
        best=block;
      }
      let c0=turn(fit(one,vec4u(8),1,2,colour,2),0,2,one);
      let c1=turn(fit(two,vec4u(8),1,2,colour,2),anchors[s],2,two);
      if(c0.off+c1.off<least){
        least=c0.off+c1.off;
        begin(3); put(s,6);
        for(var c=0;c<3;c++){ put(c0.a[c]>>1,7);put(c0.b[c]>>1,7);put(c1.a[c]>>1,7);put(c1.b[c]>>1,7); }
        put(c0.a.x&1,1);put(c0.b.x&1,1);put(c1.a.x&1,1);put(c1.b.x&1,1);
        putSteps(2,anchors[s]);
        best=block;
      }
    }
  }
  let to=job.start+(id.y*job.wide+id.x)*4;
  for(var i=0u;i<4;i++){ packed[to+i]=best[i]; }
  // A dot of the block, on average.
  let miss=sqrt(least/16.);
  atomicAdd(&off[min(63u,u32(miss*4.))],1);
  atomicAdd(&off[64],u32(min(least*.25,4000.)+.5));
}`

export const packing = (tries = 4) => wgsl.replaceAll('TRIES', String(tries))

/** A picture that the card may pack: four bytes a dot, with all its smaller sizes. */
export type Loose = { gpu: GPUTexture; w: number; h: number; d: number; levels: number }
/** How far a packed picture is off: the mean square of a dot, and the share of blocks off by more than 8. */
export type Off = { mean: number; far: number }
type Region = { level: number; layer: number; y: number; w: number; h: number; to: number; wide: number }

const across = (level: number, n: number) => Math.max(1, n >> level)
const blocks = (n: number) => Math.ceil(n / 4)

/**
 * Goes up when pictures are packed in another way, so that nobody shows what was kept of the
 * old one.
 */
export const packedAs = 1
/** How many bytes a picture and all its smaller sizes take in blocks. */
export function blockBytes(w: number, h: number) {
  let size = 0
  for (let level = 0; level <= Math.log2(Math.max(w, h)); level++)
    size += blocks(across(level, w)) * blocks(across(level, h)) * 16
  return size
}
const textureOf = (
  device: GPUDevice,
  size: [number, number, number],
  mipLevelCount: number,
  colour: boolean,
) =>
  device.createTexture({
    size,
    format: colour ? 'bc7-rgba-unorm-srgb' : 'bc7-rgba-unorm',
    mipLevelCount,
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC,
  })
/**
 * A picture from blocks that were kept, without its first `skip` sizes. It is sent a part at a
 * time, and is whole once `step` says so.
 */
export function layBlocks(
  device: GPUDevice,
  bytes: Uint8Array<ArrayBuffer>,
  w: number,
  h: number,
  colour: boolean,
  skip = 0,
  /** Told of the bytes that go. */
  sends: (bytes: number) => void = () => {},
) {
  const levels = 1 + Math.floor(Math.log2(Math.max(w, h)))
  const gpu = textureOf(device, [w >> skip, h >> skip, 1], levels - skip, colour)
  let level = 0,
    row = 0,
    at = 0
  return {
    gpu,
    /** Send about so many bytes more. True once all are on their way. */
    step(count: number) {
      while (level < levels && count > 0) {
        const wide = blocks(across(level, w)),
          high = blocks(across(level, h))
        const rows =
          level < skip ? high : Math.min(high - row, Math.max(1, Math.floor(count / (wide * 16))))
        if (level >= skip) {
          device.queue.writeTexture(
            { texture: gpu, mipLevel: level - skip, origin: [0, row * 4, 0] },
            bytes,
            { offset: at, bytesPerRow: wide * 16 },
            [wide * 4, rows * 4, 1],
          )
          count -= rows * wide * 16
          sends(rows * wide * 16)
        }
        at += rows * wide * 16
        row += rows
        if (row === high) {
          level++
          row = 0
        }
      }
      if (level < levels) return false
      spent(bytes.buffer)
      return true
    },
  }
}
/** The same picture without its first `skip` sizes. No block may be cut through by that. */
export function fewerBlocks(
  device: GPUDevice,
  encoder: GPUCommandEncoder,
  { gpu, w, h, levels }: Omit<Loose, 'd'>,
  skip: number,
) {
  const made = textureOf(device, [w >> skip, h >> skip, 1], levels - skip, gpu.format.endsWith('srgb'))
  for (let level = skip; level < levels; level++)
    encoder.copyTextureToTexture(
      { texture: gpu, mipLevel: level },
      { texture: made, mipLevel: level - skip },
      [blocks(across(level, w)) * 4, blocks(across(level, h)) * 4, 1],
    )
  return made
}

/**
 * Packs pictures a part at a time. One is packed whole before anybody sees it, and only
 * `place` makes the picture that is drawn from then on.
 */
export function blockPacker(device: GPUDevice, tries = 4) {
  const { STORAGE, COPY_SRC, COPY_DST, UNIFORM, MAP_READ } = GPUBufferUsage
  const module = device.createShaderModule({ code: packing(tries) })
  let pipeline: GPUComputePipeline | undefined
  const ready = device
    .createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'pack' } })
    .then((made) => void (pipeline = made))
  // Where a part lies while it is packed.
  const most = 4 << 20
  /**
   * So many dots are packed in one go of the card, but for the widest pictures. A go waits for the one
   * before and lasts as long as its hardest block, so four small ones cost far more than a large one.
   */
  const strip = 1 << 16
  /**
   * What each go costs beside its dots, counted in dots. The smallest sizes of a picture are a few
   * dots each, and a stack of small pictures had over a thousand such goes in one step.
   */
  const fee = 1 << 11
  // Every so many parts make a sample.
  const spread = 8
  let dots: GPUBuffer | undefined

  function start({ gpu, w, h, d, levels }: Loose) {
    const regions: Region[] = []
    let size = 0
    for (let layer = 0; layer < d; layer++)
      for (let level = 0; level < levels; level++) {
        const [lw, lh] = [across(level, w), across(level, h)]
        // The rows of a copy begin at every 256th byte, which are 16 blocks or 64 dots.
        const wide = Math.ceil(blocks(lw) / 16) * 16
        // Small enough to pass beside a frame.
        const rows = Math.max(4, Math.floor(strip / lw) & ~3)
        for (let y = 0; y < lh; y += rows)
          regions.push({
            level,
            layer,
            y,
            w: lw,
            h: Math.min(rows, lh - y),
            to: size + (y / 4) * wide,
            wide,
          })
        size += wide * blocks(lh)
      }
    // First parts from all over the picture: they tell early whether it may be packed at all.
    const order = Array.from({ length: spread }, (_, from) =>
      regions.filter((_, i) => i % spread === from),
    ).flat()
    const sample = regions.length < 2 * spread ? Infinity : Math.ceil(regions.length / spread)
    const packed = device.createBuffer({ size: size * 16, usage: STORAGE | COPY_SRC })
    const off = device.createBuffer({ size: 66 * 4, usage: STORAGE | COPY_SRC })
    let next = 0
    return {
      /** Whether enough is packed to judge the picture by, though not all. */
      sampled: () => next >= sample,
      /** Pack about so many dots more. True once all are packed. Give away `spent` when the card is done. */
      step(encoder: GPUCommandEncoder, count: number, spent: { destroy(): void }[]) {
        if (!pipeline) return false
        dots ??= device.createBuffer({ size: most, usage: STORAGE | COPY_DST })
        while (next < regions.length && count > 0) {
          const { level, layer, y, w, h, to, wide } = order[next++]
          const row = Math.ceil(w / 64) * 64
          encoder.copyTextureToBuffer(
            { texture: gpu, mipLevel: level, origin: [0, y, layer] },
            { buffer: dots, bytesPerRow: row * 4 },
            [w, h, 1],
          )
          const job = device.createBuffer({ size: 32, usage: UNIFORM, mappedAtCreation: true })
          new Uint32Array(job.getMappedRange()).set([w, h, row, to * 4, blocks(w), blocks(h), wide])
          job.unmap()
          spent.push(job)
          const pass = encoder.beginComputePass()
          pass.setPipeline(pipeline)
          pass.setBindGroup(
            0,
            device.createBindGroup({
              layout: pipeline.getBindGroupLayout(0),
              entries: [dots, packed, off, job].map((buffer, binding) => ({
                binding,
                resource: { buffer },
              })),
            }),
          )
          pass.dispatchWorkgroups(Math.ceil(blocks(w) / 8), Math.ceil(blocks(h) / 8))
          pass.end()
          count -= w * h + fee
        }
        return next === regions.length
      },
      /** Asks how far it is off. Call what comes back once the work is handed over. */
      judge(encoder: GPUCommandEncoder) {
        const back = device.createBuffer({ size: 66 * 4, usage: COPY_DST | MAP_READ })
        encoder.copyBufferToBuffer(off, 0, back, 0, 66 * 4)
        return async (): Promise<Off> => {
          await back.mapAsync(GPUMapMode.READ)
          const got = new Uint32Array(back.getMappedRange())
          let all = 0,
            far = 0
          for (let i = 0; i < 64; i++) {
            all += got[i]
            if (i >= 32) far += got[i]
          }
          const mean = (got[64] * 4) / (16 * all)
          back.destroy()
          return { mean, far: far / all }
        }
      },
      place(encoder: GPUCommandEncoder) {
        const made = textureOf(device, [w, h, d], levels, gpu.format.endsWith('srgb'))
        for (const { level, layer, y, to, wide, w: lw } of regions)
          if (!y)
            encoder.copyBufferToTexture(
              { buffer: packed, offset: to * 16, bytesPerRow: wide * 16 },
              { texture: made, mipLevel: level, origin: [0, 0, layer] },
              [blocks(lw) * 4, blocks(across(level, h)) * 4, 1],
            )
        return made
      },
      /** Hands out the blocks of a picture of one layer. Call what comes back once this is handed over. */
      read(encoder: GPUCommandEncoder) {
        const back = device.createBuffer({ size: size * 16, usage: COPY_DST | MAP_READ })
        encoder.copyBufferToBuffer(packed, 0, back, 0, size * 16)
        return async () => {
          await back.mapAsync(GPUMapMode.READ)
          const got = new Uint8Array(back.getMappedRange())
          const out = new Uint8Array(blockBytes(w, h))
          let at = 0
          for (const { level, y, to, wide, w: lw } of regions) {
            if (y) continue
            const row = blocks(lw) * 16
            // Rows in between are there only for the copy to the card.
            for (let i = 0; i < blocks(across(level, h)); i++, at += row)
              out.set(got.subarray((to + i * wide) * 16, (to + i * wide) * 16 + row), at)
          }
          back.destroy()
          return out
        }
      },
      end() {
        packed.destroy()
        off.destroy()
      },
    }
  }
  return {
    ready,
    start,
    /** Gives back the room for parts, until the next picture. */
    rest() {
      dots?.destroy()
      dots = undefined
    },
  }
}
export type Packing = ReturnType<ReturnType<typeof blockPacker>['start']>
