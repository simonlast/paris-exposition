import type { Repeats } from './again.ts'
import type { Card } from './gl.ts'
import { missed, type Copies } from './arrivals.ts'
import { stretchOf, type Bends, type Stood } from './aim.ts'
import { own } from './lists.ts'
import { programsOn, type Program } from './programs.ts'
import { across } from './sheet.ts'
import { probe } from './switches.ts'
import { blockBits, blockOf, inOneGo, mostBlocks, pastOf, seesPast } from './shows.ts'
import { onePass } from './onePass.ts'
import { servesOf, type Sight } from './serves.ts'
import { inTurn, placeOf, recalling, rowsFor, rowWords } from './recalled.ts'
import { listHead, looking, measuring, range, rangeBytes, rangesOf } from './ranges.ts'
import { countingApart } from './counting.ts'
import { stays, tick } from './needs.ts'
import { notches } from './notches.ts'
import type { Shape, Store, Wants } from './store.ts'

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
/** Who misses a step that is on its way so many times more than who asked for it says so again. */
const sooner = 2
/** So many parts of a kept picture are remembered before a new round begins in any case. */
const mostParts = 64
/** Finishes, or whatever else is drawn apart. */
const most = 1024
/** So many at once go through the groups. */
const lanes = 256
const lookSize = 624
/** So many pieces get their boxes in one frame. */
const boxesAtOnce = 32768
const boxesWide = 1024
/** So many hidden pieces can wait for the second go. */
const mostLeft = 2 ** 18
// With too little room, the main view also tells of what is finer than drawn by this much, or
// nobody would know what more room could hold. That is three notches: two that it may be coarser
// for what stands around it, and the next (`gives` in store.ts).
const spare = 1.34
const header = 16
// What hides is drawn small, and coarser by this much. So whatever could look past an
// edge of it has to be in view by as much.
const small = [1024, 512]
const coarser = 8
// Pictures between two looks at whether the eye's lists are far too long.
const trimEvery = 900
// The eye's list is never made shorter than this many corners, 200 MB. Little room is won below that, and
// whoever turns to a fuller view would lack shapes for the two or three pictures until it has grown.
const shortest = 50e6
// The radius below which nothing is asked to hide others, as a share of its distance.
const smallest = 0.04

// A shadow may be rough long before a shape may. So with too little room it first gives way
// by the strain to this power, up to so many times coarser, and from there on like the rest.
const yields = 6
const dark = 32
// So many times as far off as it may be drawn something may be in a shadow before it is asked for.
const usuallyLax = 5
const lightly = (strain: number) => Math.max(strain, Math.min(dark, strain ** yields))
// The first picture of a page doesn't know yet what is hidden and would draw everything there is.
// With all shapes there from the start that is several times what any later one draws, and a Mac's
// card keeps the room for its largest pass for good. So the first ones are coarser by this much.
const blindly = 8
// What stands around the eye, out of view, only has to be so many times coarser than what is in
// view, and still coarser where that leaves too little room for it (`wide` in the store).
const aside = 8
/**
 * A scene may be shown while pieces are still this many times rougher than they should be: what
 * is in view, where that is two dots of the screen instead of one, and what stands around it.
 */
export const soft = 2
export const coarse = 4

// A copy that goes further than this between two pictures, in metres, is chosen for anew at once.
const leap = 0.1
// And an eye that goes further than this stands somewhere else, where the last answer knows of nothing.
const elsewhere = 20

// A step that was missed more than so many times over changes what one sees as it comes (`arrived`).
const plainly = 2
// Nothing one looks at stands closer to the eye, in metres. Many balls are all round it, however little they change.
const closest = 0.5
// After a leap thousands come at once. So many are told, and so many copies are looked at.
const mostLanded = 4096
const mostLooks = 20000

// A shader may carry a vertex so many parts of a unit, up to 4,095 of them.
const carries = 1000
/** What is known of where the vertices of a group stand. */
export interface Still {
  /** How a vertex begins with its place: three floats, or three short numbers, whole or as shares. */
  place: 'float' | 'whole' | 'short'
  /** Its shader moves vertices, as far as each copy says (`moves`). */
  moves?: boolean
  /** Its backs are not drawn. */
  closed?: boolean
  /** Its fronts turn to the right. */
  mirrored?: boolean
}
/** What a view needs. */
export type Look = {
  /** How many times as wide as an error that can just be seen anything has to be, or it is left out. */
  thinnest?: number
  /** The six sides of the view: x, y, z, constant. */
  sides: ArrayLike<number>
  eye: ArrayLike<number>
  /** An error is hidden below this share of its distance. */
  slope: number
  /** For a view from the sun, where everything is equally far: how large an error may be. */
  flat?: number
  /**
   * How many times as large it may get before anything is asked for. What is there is drawn as fine as `flat` says
   * all the same. With 1 a shadow has the same shape whatever came for other views.
   */
  lax?: number
  /**
   * From the world to the picture, as three.js has it, for a view that leaves out what is
   * behind something else. `sides` and `eye` must be of the same camera.
   */
  hide?: { view: ArrayLike<number>; projection: ArrayLike<number> }
  /**
   * The picture it is drawn into, to leave out triangles that make no dot in it: from the
   * world to clip space, its size, the samples of a dot, and whether backs may go too.
   */
  picture?: {
    clip: ArrayLike<number>
    size: [number, number]
    samples: number
    faces?: boolean
  }
  /** One bit for each item, by the numbers given with its copies. */
  shown: Uint32Array<ArrayBuffer>
  /**
   * For a part of a kept picture that is drawn until it has all it lacks, and then lets go of
   * its shapes. It takes what room is left, and never makes the others coarser.
   */
  passing?: boolean
  /** How much what it lacks counts beside what others lack (1). */
  weight?: number
  /** Nobody draws what is chosen. It is only to be known what it needs. */
  asks?: boolean
  /** Changes for a group when the way it is drawn may have. */
  way?: (group: number) => number
}

/** A little more, so that lists of about one length fit the same buffer. */
const roomy = (size: number) => {
  const step = 2 ** Math.max(8, Math.floor(Math.log2(size)) - 3)
  return step * Math.ceil(size / step)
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
        // A long list grows by a quarter, or tens of megabytes would lie empty here and on the card.
        const more = data.length < 4e6 ? 2 * data.length : Math.ceil(1.25 * data.length)
        const wider = new Uint32Array(Math.max(more, words * list.count))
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

/**
 * A long list on the card that is written once, a block at a time. The page lets go of a block
 * once it is sent, unless it is to be changed later.
 */
export function poured(device: GPUDevice, words: number) {
  const usage = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC
  type Block = { at: number; whole: Uint32Array<ArrayBuffer>; real: Float32Array; keep: boolean }
  let buffer: GPUBuffer | undefined
  let fresh: Block[] = []
  const kept: Block[] = []
  // The parts of each block that hold something else now, `side` places each.
  const side = 32
  const changed = new Map<Block, Set<number>>()
  const list = {
    count: 0,
    /** Goes up when the card's list is another one. */
    version: 0,
    /** Room for so many more, to be filled before anything is sent. */
    add(many: number, keep = false): Block {
      const whole = new Uint32Array(words * many)
      const block = { at: list.count, whole, real: new Float32Array(whole.buffer), keep }
      list.count += many
      if (many) fresh.push(block)
      if (many && keep) kept.push(block)
      return block
    },
    /** The block that holds this place, if it was kept. */
    holds: (at: number) => kept.find((one) => at >= one.at && words * (at - one.at) < one.whole.length),
    /** So many places of a block, from `at` on in the list, hold something else now. */
    change(block: Block, at: number, many: number) {
      if (!many) return
      let parts = changed.get(block)
      if (!parts) changed.set(block, (parts = new Set()))
      const to = Math.floor((at - block.at + many - 1) / side)
      for (let p = Math.floor((at - block.at) / side); p <= to; p++) parts.add(p)
    },
    waits: () => fresh.length + changed.size > 0,
    send() {
      const size = 4 * words * Math.max(1024, list.count)
      if (!buffer || buffer.size < size) {
        const old = buffer
        buffer = device.createBuffer({
          size: old ? Math.ceil(1.25 * list.count) * 4 * words : size,
          usage,
        })
        if (old) {
          const encoder = device.createCommandEncoder()
          encoder.copyBufferToBuffer(old, 0, buffer, 0, old.size)
          device.queue.submit([encoder.finish()])
          old.destroy()
        }
        list.version++
      }
      for (const { at, whole } of fresh) device.queue.writeBuffer(buffer, 4 * words * at, whole)
      for (const [block, parts] of changed) {
        if (fresh.includes(block)) continue
        const order = [...parts].sort((a, b) => a - b)
        for (let i = 0; i < order.length;) {
          const from = side * order[i]
          let to = order[i] + 1
          // A call costs as much as some kilobytes, so take what lies between as well.
          while (order[++i] - to < 4) to = order[i] + 1
          const end = Math.min(side * to, block.whole.length / words)
          device.queue.writeBuffer(
            buffer,
            4 * words * (block.at + from),
            block.whole,
            words * from,
            words * (end - from),
          )
        }
      }
      fresh = []
      changed.clear()
    },
    buffer: () => buffer!,
  }
  return list
}

const copied = 'struct Copy{x:vec4f,y:vec4f,z:vec4f,most:f32,base:f32,group:u32,item:u32,};'
const standing =
  'fn stands(c:Copy,p:vec3f)->vec3f{let v=vec4f(p,1.);return vec3f(dot(c.x,v),dot(c.y,v),dot(c.z,v));}'
const chunked = 'struct Chunk{ball:vec4f,reach:vec4f,error:f32,first:u32,count:u32,a:u32,};'
const shared = /* wgsl */ `
struct Look{sides:array<vec4f,6>,eye:vec3f,slope:f32,pairs:u32,frame:u32,groups:u32,seen:u32,corners:u32,flat:f32,solid:u32,hides:u32,wide:f32,lens:vec4f,view:mat4x4f,lay:vec4f,first:u32,around:u32,faces:u32,samples:u32,clip:mat4x4f,dots:vec2f,strain:f32,near:f32,past:mat4x4f,pastLens:vec4f,pastSize:vec2f,pastNear:f32,pasts:u32,least:f32,rank:f32,blocks:array<vec4u,8>,go:u32,half:u32,turns:u32,nth:u32,moved:f32,thin:f32,lax:f32,};
// Whether a group is written in blocks, see blockOf in shows.ts.
fn inBlocks(g:u32)->bool{return ((look.blocks[(g>>7u)&7u][(g>>5u)&3u]>>(g&31u))&1u)>0u;}
${copied}
// size: how many corners, and from the 16th bit on how many texels a vertex has.
struct Piece{ball:vec4f,own:u32,taker:u32,size:u32,texels:u32,};
// state: 0 away, 1 on its way, 2 here, 3 here and to be drawn however far away, as some of what it
// replaces never came. waits: how much it is missed by whoever asked for it, as long as it is on its way.
struct Step{ball:vec4f,error:f32,state:u32,waits:f32,b:u32,};
${standing}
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
// ever larger squares, so a few looks cover any ball. A slit between two of its dots is not in
// there, nor one that the coarse shapes have closed. So nothing hides where one saw past it in
// the last picture, which has every dot. What that lets in is seen by itself from then on.
const behind = /* wgsl */ `${seesPast}
fn open(at:vec3f,r:f32)->bool{
  return look.pasts>0u&&seesPast(at,r,look.past,look.pastLens,look.pastSize,look.pastNear,last);
}
// In two goes (see twice): the first draws what would have shown in the last picture. Then
// that eye and its picture are those of this very picture, with what stands there by now.
// How far a shader may carry a vertex of it, in the units of the scene.
fn carried(c:Copy)->f32{return f32(c.group>>20u)/${carries}.;}
fn behindNow(at:vec3f,r:f32,group:u32)->bool{
  return look.pasts>0u&&inBlocks(group&65535u)&&
    !seesPast(at,r,look.past,look.pastLens,look.pastSize,look.pastNear,last);
}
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
  return !open(at,r);
}`
const chunks = /* wgsl */ `
${chunked}
@group(0) @binding(0) var<uniform> look:Look;
@group(0) @binding(1) var<storage,read> copies:array<Copy>;
@group(0) @binding(2) var<storage,read> chunks:array<Chunk>;
@group(0) @binding(3) var<storage,read> pairs:array<vec2u>;
@group(0) @binding(4) var<storage,read> shown:array<u32>;
@group(0) @binding(5) var<storage,read_write> work:array<vec2u>;
@group(0) @binding(6) var<storage,read_write> tally:array<atomic<u32>>;
@group(0) @binding(7) var front:texture_2d<f32>;
@group(0) @binding(8) var last:texture_2d<f32>;
${shared}
${behind}
@compute @workgroup_size(64) fn main(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) g:vec3u){
  let id=look.first+(g.x+g.y*1024u)*64u+k;
  if(id<look.pairs){consider(id);}
}
// Only those in ranges that can matter to this view, see ranges.ts.
@group(0) @binding(9) var<storage,read> list:array<u32>;
@compute @workgroup_size(64) fn near(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) g:vec3u){
  let n=g.x+g.y*1024u;
  if(n>=list[0]){return;}
  let id=list[${listHead}u+n]*${range}u+k;
  if(id<look.pairs){consider(id);}
}
// Those that the first go left for the second.
@compute @workgroup_size(64) fn late(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) g:vec3u){
  let id=(g.x+g.y*1024u)*64u+k;
  if(id<atomicLoad(&tally[7])){consider(work[look.half+id].x);}
}
fn consider(id:u32){
  let pair=pairs[id];
  let c=copies[pair.x];
  // Its set has room for it, but holds fewer now.
  if(c.most<=0.){return;}
  if(look.solid>(c.item>>31u)){return;}
  let item=c.item&0x3fffffffu;
  if(((shown[item>>5u]>>(item&31u))&1u)==0u){return;}
  let some=chunks[pair.y];
  let at=stands(c,some.ball.xyz);
  if(look.around==0u&&outside(at,some.ball.w*c.most)){return;}
  // Small things hide next to nothing.
  if(look.solid>0u&&some.ball.w*c.most<${smallest}*distance(at,look.eye)){return;}
  // And this is all there is of something too thin to be seen, in the form it has from furthest away.
  if(some.error>=1e19&&look.flat<=0.&&2.*some.ball.w*c.most<look.thin*look.slope*distance(at,look.eye)){return;}
  // All of these are finer than anyone can see from here.
  if(some.error<1e19&&over(c,some.reach,some.error)*look.near<=1.){return;}
  if(look.go>0u){
    if(behindNow(at,some.ball.w*c.most+carried(c),c.group)){
      if(look.go==1u){work[look.half+atomicAdd(&tally[7],1u)]=vec2u(id,0u);}
      return;
    }
  } else if(behind(at,some.ball.w*c.most)){return;}
  // Most of what stands far off comes as one single piece. Those are written from the end, for 64 of
  // them to share a group. Each pair is written once at most, so the two never meet.
  if(some.count==1u){
    let end=select(arrayLength(&work),look.half,look.go>0u);
    work[end-1u-atomicAdd(&tally[11],1u)]=vec2u(pair.x,some.first);
    return;
  }
  work[atomicAdd(&tally[0],1u)]=vec2u(pair.x,(some.first<<7u)|some.count);
}`
const pieces = /* wgsl */ `
@group(0) @binding(0) var<uniform> look:Look;
@group(0) @binding(1) var<storage,read> copies:array<Copy>;
@group(0) @binding(2) var<storage,read> pieces:array<Piece>;
@group(0) @binding(3) var<storage,read> steps:array<Step>;
@group(0) @binding(4) var<storage,read_write> work:array<vec2u>;
@group(0) @binding(5) var<storage,read_write> tally:array<atomic<u32>>;
@group(0) @binding(6) var<storage,read_write> seen:array<vec4u>;
// For each step the last frame that missed it.
@group(0) @binding(7) var<storage,read_write> marks:array<atomic<u32>>;
// For each step how much rougher than it should be this view is without it. That is told
// whether or not the step is there, and as if there were room for everything.
@group(0) @binding(8) var<storage,read_write> needs:array<atomic<u32>>;
@group(0) @binding(9) var front:texture_2d<f32>;
@group(0) @binding(10) var last:texture_2d<f32>;
@group(0) @binding(11) var bounds:texture_2d<u32>;
// What of each piece showed lately, see recalled.ts.
@group(0) @binding(12) var<storage,read_write> rows:array<atomic<u32>>;
${shared}
${behind}
${recalling}
// A ball is often far wider than what is in it, and it doesn't tell which way that faces. So a
// piece that would be drawn is also looked at by its box (see boxing), and left out if all its
// triangles turn their backs.
fn boxHidden(c:Copy,ball:vec4f,box:vec4u)->bool{
  let more=carried(c);
  let from_=ball.xyz-ball.w;let unit=2.*ball.w/65535.;
  let low=from_+unit*vec3f(box.xyz&vec3u(65535u));let high=from_+unit*vec3f(box.xyz>>vec3u(16u));
  var lo=vec2f(1e9);var hi=vec2f(-1e9);var near=1e9;
  for(var k=0u;k<8u;k++){
    let v=look.past*vec4f(stands(c,select(low,high,vec3<bool>((k&1u)>0u,(k&2u)>0u,(k&4u)>0u))),1.);
    let by=-v.z-more;
    near=min(near,by);
    if(near<=look.pastNear){return false;}
    // Carried to the side, or towards the eye, which widens what lies off the middle.
    let far=v.xy/(-v.z+more);let close=v.xy/by;
    lo=min(lo,min(far,close)-more/by);hi=max(hi,max(far,close)+more/by);
  }
  return !seesIn((lo*look.pastLens.xy-look.pastLens.zw)*.5+.5,(hi*look.pastLens.xy-look.pastLens.zw)*.5+.5,near,look.pastSize,last,7.);
}
fn turnedAway(c:Copy,ball:vec4f,cone:u32)->bool{
  let how=c.group>>16u;
  if((how&4u)==0u||(how>>4u)>0u||(cone>>24u)==255u){return false;}
  // Where the eye is for the shape itself.
  let q=look.eye-vec3f(c.x.w,c.y.w,c.z.w);
  let a=cross(c.y.xyz,c.z.xyz);
  let det=dot(c.x.xyz,a);
  if(det==0.){return false;}
  let to=ball.xyz-(a*q.x+cross(c.z.xyz,c.x.xyz)*q.y+cross(c.x.xyz,c.y.xyz)*q.z)/det;
  let axis=normalize(unpack4x8snorm(cone&0xffffffu).xyz);
  let way=dot(to,axis)*select(1.,-1.,((how&8u)>0u)!=(det<0.));
  return way>=f32(cone>>24u)/254.*length(to)+ball.w;
}
fn need(step:u32,by:f32){
  if(look.strain<=0.){return;}
  // Light can do with less, and gives way first.
  let light=by*look.strain/look.lax;
  var all=select(by*look.strain,select(light,pow(light,1./${yields}.),light<${dark}.),look.flat>0.);
  // What is out of view has a measure of its own.
  if(look.around>0u){all=by*look.strain;}
  atomicMax(&needs[step],bitcast<u32>(all));
}
@compute @workgroup_size(${chunk}) fn main(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) g:vec3u){
  let id=g.x+g.y*1024u;
  if(id>=atomicLoad(&tally[0])){return;}
  let some=work[id];
  if(k<(some.y&127u)){consider(some.x,(some.y>>7u)+k);}
}
// The chunks of one piece, from the end of the list.
@compute @workgroup_size(64) fn single(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) g:vec3u){
  let id=(g.x+g.y*1024u)*64u+k;
  if(id>=atomicLoad(&tally[11])){return;}
  let one=work[select(arrayLength(&work),look.half,look.go>0u)-1u-id];
  consider(one.x,one.y);
}
// Those that the first go left for the second.
@compute @workgroup_size(64) fn late(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) g:vec3u){
  let id=(g.x+g.y*1024u)*64u+k;
  if(id>=min(atomicLoad(&tally[8]),${mostLeft}u)){return;}
  let one=work[2u*look.half+id];
  consider(one.x,one.y);
}
fn consider(copy:u32,i:u32){
  let c=copies[copy];
  let p=pieces[i];
  var ready=true;
  var bound=false;
  var by=2.;
  if(p.taker>0u){
    let s=steps[p.taker-1u];
    by=over(c,s.ball,s.error);
    bound=s.state==3u;
    if(by*look.near<=1.&&!bound){return;}
    ready=s.state>=2u;
  }
  let at=stands(c,p.ball.xyz);
  if(look.around==0u&&outside(at,p.ball.w*c.most)){return;}
  var box=vec4u(0u);
  if(look.go>0u){
    // Only where it is known how far the shader carries a vertex.
    if(((c.group>>16u)&3u)>0u){box=textureLoad(bounds,vec2u(i%${boxesWide}u,i/${boxesWide}u),0);}
    if(behindNow(at,p.ball.w*c.most+carried(c),c.group)||
      (box.w>0u&&look.pasts>0u&&inBlocks(c.group&65535u)&&boxHidden(c,p.ball,box))){
      if(look.go==2u){return;}
      let n=atomicAdd(&tally[8],1u);
      // If there is no room to leave it for later it is drawn at once.
      if(n<${mostLeft}u){work[2u*look.half+n]=vec2u(copy,i);return;}
    }
  } else if(look.around==0u&&behind(at,p.ball.w*c.most)){return;}
  if(p.taker>0u){need(p.taker-1u,by);}
  // Finer than what is drawn.
  if(by<=1.&&!bound){return;}
  if(p.own>0u){
    let s=steps[p.own-1u];
    let by=over(c,s.ball,s.error);
    if(by<=1.&&s.state==3u){return;}
    if(by>1.){
      // Told whether it is there or not, or what is needed would depend on what came.
      need(p.own-1u,by);
      if(s.state<2u){
        // Rougher than was asked for, so it may cover what is in plain sight.
        if(look.solid>0u){return;}
        // Light takes what is there, and only asks for what its picture could show.
        let asks=look.flat<=0.||by>look.lax;
        if(asks){atomicAdd(&tally[4],1u);}
        if(by>select(${soft}.,${coarse}.,look.around>0u)){atomicAdd(&tally[5],1u);}
        // It may be on its way for a mirror, which can wait far longer. Each picture hears of a step once, and
        // not always by the copy that misses it most, which then is heard in the next one.
        if(asks&&by*look.rank>${sooner}.*s.waits&&by>=look.least&&atomicMax(&marks[p.own-1u],look.frame)<look.frame){
          let n=atomicAdd(&tally[2],1u);
          if(n<${asks}u){
            atomicStore(&tally[${header + most}u+2u*n],p.own-1u);
            atomicStore(&tally[${header + most + 1}u+2u*n],bitcast<u32>(by*look.rank));
          }
        }
      } else {return;}
    }
  }
  if(!ready){return;}
  if(look.around>0u){return;}
  if(box.w>0u&&turnedAway(c,p.ball,box.w)){return;}
  let of_=c.group&65535u;
  var n=p.size&65535u;
  var mark=0u;
  if(inBlocks(of_)){
    n=(n+${blockOf - 1}u)/${blockOf}u;
    // What comes out from behind another thing may be a wall or a roof, and that would come in
    // patches. Among leaves and blades nobody sees the few that come late.
    if(look.turns>0u&&(c.item&0x40000000u)==0u){
      let known=recall(copy,i,n,at,p.ball.w*c.most+carried(c));
      n=known.x;mark=known.y;
      // Nothing of it showed lately, and it isn't its turn.
      if(n==0u){return;}
    }
  }
  let slot=atomicAdd(&tally[1],1u);
  if(slot>=look.seen){return;}
  let at_=atomicAdd(&tally[${header}u+of_],n);
  seen[slot]=vec4u(copy,i,at_,of_+select(0u,${most}u,look.go==2u)+mark);
}`
// Once a piece is on the card: the box round it, as shares of the box round its ball, and which
// way it faces. That is an axis, and how far a line of sight has to lean along it until no
// triangle shows its front (255 if there is no such). The files only know a ball.
const boxing = /* wgsl */ `
@group(0) @binding(0) var<storage,read> list:array<vec2u>;
@group(0) @binding(1) var<storage,read> pieces:array<Piece>;
@group(0) @binding(2) var<storage,read> places:array<u32>;
@group(0) @binding(3) var held:texture_2d<u32>;
@group(0) @binding(4) var bounds:texture_storage_2d<rgba32uint,write>;
struct Piece{ball:vec4f,own:u32,taker:u32,size:u32,texels:u32,};
fn word(at:u32)->vec4u{return textureLoad(held,vec2u(at%${across}u,at/${across}u),0);}
@compute @workgroup_size(8) fn main(@builtin(global_invocation_id) g:vec3u){
  // The first entry says how many follow.
  if(g.x>=list[0].x){return;}
  let i=list[g.x+1u].x;let how=list[g.x+1u].y;
  let p=pieces[i];let wide=p.size>>16u;let at=4u*places[i];
  var lo=vec3f(1e30);var hi=vec3f(-1e30);
  for(var v=0u;v<p.texels/wide;v++){let q=placed(at+v*wide,how);lo=min(lo,q);hi=max(hi,q);}
  let from_=p.ball.xyz-p.ball.w;let unit=65535./max(2.*p.ball.w,1e-20);
  let low=vec3u(clamp(floor((lo-from_)*unit)-1.,vec3f(0.),vec3f(65535.)));
  let high=vec3u(clamp(ceil((hi-from_)*unit)+1.,vec3f(0.),vec3f(65535.)));
  var axis=vec3f(0.);
  for(var t=0u;t<(p.size&65535u)/3u;t++){axis+=facing(at,p.texels,wide,how,t);}
  let long=length(axis);
  var cone=255u<<24u;
  if(long>0.){
    let packed=pack4x8snorm(vec4f(axis/long,0.))&0xffffffu;
    axis=normalize(unpack4x8snorm(packed).xyz);
    var least=1.;
    for(var t=0u;t<(p.size&65535u)/3u;t++){
      let n=facing(at,p.texels,wide,how,t);
      if(any(n!=vec3f(0.))){least=min(least,dot(n,axis));}
    }
    let lean=sqrt(max(0.,1.-least*least))+.02;
    if(least>0.&&lean<1.){cone=packed|(u32(ceil(lean*254.))<<24u);}
  }
  textureStore(bounds,vec2u(i%${boxesWide}u,i/${boxesWide}u),vec4u(low|(high<<vec3u(16u)),cone));
}
fn placed(at:u32,how:u32)->vec3f{
  let w=word(at);
  var p=bitcast<vec3f>(w.xyz);
  if((how&3u)>1u){p=vec3f(vec3i(vec3u(w.x<<16u,w.x,w.y<<16u))>>vec3u(16u));}
  if((how&3u)>2u){p=max(p/32767.,vec3f(-1.));}
  return p;
}
fn facing(at:u32,texels:u32,wide:u32,how:u32,t:u32)->vec3f{
  var p:array<vec3f,3>;
  for(var k=0u;k<3u;k++){
    let i=3u*t+k;let w=word(at+texels+i/8u);
    p[k]=placed(at+wide*((w[(i>>1u)&3u]>>(16u*(i&1u)))&65535u),how);
  }
  let n=cross(p[1]-p[0],p[2]-p[0]);let long=length(n);
  if(long<=1e-30){return vec3f(0.);}
  return n/long;
}`
// Between the steps: how much there is to do, and where the corners of each group begin.
const count = /* wgsl */ `
@group(0) @binding(0) var<uniform> look:Look;
@group(0) @binding(1) var<storage,read_write> tally:array<u32>;
@group(0) @binding(2) var<storage,read_write> args:array<u32>;
@group(0) @binding(3) var<storage,read_write> draws:array<u32>;
// The same draws for whoever finds out what shows: so many blocks in one go, as often as it takes.
@group(0) @binding(4) var<storage,read_write> goes:array<u32>;
${shared}
fn spread(at:u32,n:u32){args[at]=min(n,1024u);args[at+1u]=(n+1023u)/1024u;args[at+2u]=1u;}
@compute @workgroup_size(1) fn some(){spread(0u,tally[0]);spread(8u,(tally[11]+63u)/64u);}
// How many each group has, and how many come before those of its kind. Kept here, as a loop
// that waits for the card's far memory at every step takes it half a millisecond.
var<workgroup> own_:array<u32,${most}>;
var<workgroup> before_:array<u32,${most}>;
// All that is in blocks, and all others.
var<workgroup> sums_:vec2u;
fn addUp(k:u32)->vec2u{
  for(var g=k;g<look.groups;g+=${lanes}u){own_[g]=tally[${header}u+g];}
  workgroupBarrier();
  if(k==0u){
    var at=vec2u(0u);
    for(var g=0u;g<look.groups;g++){
      let n=own_[g];
      if(inBlocks(g)){before_[g]=at.x;at.x+=n;}else{before_[g]=at.y;at.y+=n;}
    }
    sums_=at;
  }
  return workgroupUniformLoad(&sums_);
}
@compute @workgroup_size(${lanes}) fn all(@builtin(local_invocation_index) k:u32){
  let sums=addUp(k);
  // Pieces that are taken whole are written by fours, and all is known about them here.
  let whole=look.samples==0u;
  // Those in blocks come first, as the names of their triangles follow from where they are.
  // The others go to the end of the list, so that those of a second go find room between.
  let free=look.corners-min(sums.y,look.corners);
  for(var g=k;g<look.groups;g+=${lanes}u){
    block(g,${probe?.listsFrom ?? 0}u,0u,free);
    // Until there is a second go, it draws nothing.
    if(arrayLength(&draws)>${5 * most}u){draws[${5 * most}u+5u*g]=0u;draws[${5 * most + 4}u+5u*g]=0u;goes[${5 * most}u+5u*g]=0u;}
    if(inBlocks(g)){continue;}
    let a=5u*g;let at=min(free+before_[g],look.corners);
    draws[a]=select(0u,min(own_[g],(look.corners-at)/3u*3u),whole);draws[a+1u]=1u;draws[a+2u]=at;draws[a+3u]=0u;draws[a+4u]=0u;
  }
  if(k>0u){return;}
  let many=min(tally[1],look.seen);
  spread(4u,select(many,(many+3u)/4u,whole));
  tally[9]=${probe?.listsFrom ?? 0}u+sums.x;
  tally[10]=free;
  tally[3]=tally[9]+sums.y;
  tally[6]=many;
}
// Gives a group in blocks its place among those from \`from_\` on.
fn block(g:u32,from_:u32,as_:u32,free:u32){
  let room_=min(free,${mostBlocks}u);
  let a=5u*(g+as_);
  goes[a]=0u;goes[a+1u]=0u;goes[a+2u]=0u;goes[a+3u]=0u;goes[a+4u]=0u;
  if(!inBlocks(g)){if(as_>0u){draws[a]=0u;draws[a+4u]=0u;}return;}
  let begin=min(from_+before_[g],room_);
  let many=min(own_[g],room_-begin);
  draws[a]=${blockOf}u*many;draws[a+1u]=1u;draws[a+2u]=${blockOf}u*begin;draws[a+3u]=0u;draws[a+4u]=1u;
  goes[a]=${blockOf}u*min(many,${inOneGo}u);goes[a+1u]=(many+${inOneGo - 1}u)/${inOneGo}u;goes[a+3u]=${blockOf}u*begin;
}
// The second go: chunks and pieces that were left for it are looked at again, 64 at a time.
@compute @workgroup_size(${lanes}) fn late(@builtin(local_invocation_index) k:u32){
  for(var g=k;g<look.groups;g+=${lanes}u){tally[${header}u+g]=0u;}
  if(k>0u){return;}
  tally[0]=0u;tally[11]=0u;tally[1]=tally[6];
  spread(0u,(tally[7]+63u)/64u);
  spread(4u,(min(tally[8],${mostLeft}u)+63u)/64u);
}
@compute @workgroup_size(${lanes}) fn rest(@builtin(local_invocation_index) k:u32){
  let sums=addUp(k);
  let from_=tally[9];
  for(var g=k;g<look.groups;g+=${lanes}u){block(g,from_,${most}u,tally[10]);}
  if(k>0u){return;}
  spread(4u,(min(tally[1],look.seen)-tally[6]+3u)/4u);
  tally[3]=from_+sums.x+look.corners-tally[10];
}`
// The corners of what was chosen, all of them. Where each piece goes was settled when it was
// chosen, so nobody waits for anybody, and small pieces share a group.
const whole = /* wgsl */ `
@group(0) @binding(0) var<uniform> look:Look;
@group(0) @binding(2) var<storage,read> pieces:array<Piece>;
@group(0) @binding(1) var<storage,read> copies:array<Copy>;
@group(0) @binding(3) var<storage,read> places:array<u32>;
@group(0) @binding(4) var<storage,read> seen:array<vec4u>;
@group(0) @binding(5) var<storage,read> tally:array<u32>;
@group(0) @binding(6) var<storage,read_write> draws:array<u32>;
@group(0) @binding(7) var<storage,read_write> out:array<u32>;
@group(0) @binding(8) var held:texture_2d<u32>;
@group(0) @binding(9) var slots:texture_storage_2d<rgba32float,write>;
@group(0) @binding(10) var<storage,read> rows:array<u32>;
${shared}
@compute @workgroup_size(64) fn main(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) g:vec3u){
  let slot=4u*(g.x+g.y*1024u)+(k>>4u)+select(0u,tally[6],look.go==2u);
  if(slot>=min(tally[1],look.seen)){return;}
  let s=seen[slot];let p=pieces[s.y];let place=places[s.y];
  let group=s.w&${2 * most - 1}u;
  if((k&15u)==0u){
    textureStore(slots,vec2u(slot%${slotsWide}u,slot/${slotsWide}u),vec4f(copies[s.x].base,f32(place),f32(p.texels),f32(p.size&65535u)));
  }
  let n=p.size&65535u;
  if(inBlocks(group)){
    let first=draws[5u*group+2u]/${blockOf}u+s.z;
    if((s.w&${placeOf.some}u)==0u){
      for(var b=k&15u;b*${blockOf}u<n&&first+b<tally[10];b+=16u){out[first+b]=(slot<<${blockBits}u)|b;}
      return;
    }
    // Only what showed of it lately, one after the other.
    let row=${rowWords}u*(((s.w&${placeOf.mask}u)>>${placeOf.from}u)-1u)+${rowsFor.head}u;
    var before=0u;var w=0u;
    for(var b=k&15u;b*${blockOf}u<n;b+=16u){
      for(;w<(b>>5u);w++){before+=countOneBits(rows[row+w]|rows[row+${rowsFor.words}u+w]);}
      let word=rows[row+w]|rows[row+${rowsFor.words}u+w];let bit=1u<<(b&31u);
      if((word&bit)==0u){continue;}
      let to=first+before+countOneBits(word&(bit-1u));
      if(to<tally[10]){out[to]=(slot<<${blockBits}u)|b;}
    }
    return;
  }
  let first=draws[5u*group+2u]+s.z;
  // Eight corners lie in one texel.
  for(var w=k&15u;8u*w<n;w+=16u){
    let at=4u*place+p.texels+w;
    let eight=textureLoad(held,vec2u(at%${across}u,at/${across}u),0);
    for(var j=0u;j<8u;j++){
      let i=8u*w+j;
      // Beyond the room there is. More is made for the next frame.
      if(i>=n||first+i>=look.corners){break;}
      out[first+i]=(slot<<${own}u)|((eight[j>>1u]>>(16u*(j&1u)))&65535u);
    }
  }
}`
// The corners of what was chosen, but only of triangles that make a dot in the picture. The
// rest would cost the card as much as any other: those that face away, those beside the
// picture, and the small ones that fall between the points where it is sampled.
const mostPlaces = 896
const corners = /* wgsl */ `
@group(0) @binding(0) var<uniform> look:Look;
@group(0) @binding(1) var<storage,read> copies:array<Copy>;
@group(0) @binding(2) var<storage,read> pieces:array<Piece>;
@group(0) @binding(3) var<storage,read> places:array<u32>;
@group(0) @binding(4) var<storage,read> seen:array<vec4u>;
@group(0) @binding(5) var<storage,read> tally:array<u32>;
@group(0) @binding(6) var<storage,read_write> draws:array<atomic<u32>>;
@group(0) @binding(7) var<storage,read_write> out:array<u32>;
@group(0) @binding(8) var held:texture_2d<u32>;
@group(0) @binding(9) var slots:texture_storage_2d<rgba32float,write>;
${shared}
struct Task{n:u32,places:u32,at:u32,to:u32,copy:u32,group:u32,how:u32,wide:u32,};
var<workgroup> given:Task;
var<workgroup> begin:u32;
// A piece has 512 triangles at most, and each may have an empty one beside it (pairs.ts).
var<workgroup> kept:array<atomic<u32>,32>;
// Where each vertex stands: in dots of the picture, and how far before the eye.
var<workgroup> stand:array<vec3f,${mostPlaces}>;
fn word(at:u32)->vec4u{return textureLoad(held,vec2u(at%${across}u,at/${across}u),0);}
fn corner(i:u32)->u32{let w=word(given.to+i/8u);return (w[(i>>1u)&3u]>>(16u*(i&1u)))&65535u;}
fn placed(v:u32)->vec3f{
  let w=word(given.at+v*given.wide);
  var p=bitcast<vec3f>(w.xyz);
  if((given.how&3u)>1u){p=vec3f(vec3i(vec3u(w.x<<16u,w.x,w.y<<16u))>>vec3u(16u));}
  if((given.how&3u)>2u){p=max(p/32767.,vec3f(-1.));}
  let c=look.clip*vec4f(stands(copies[given.copy],p),1.);
  if(c.w<1e-3){return vec3f(0.,0.,-1.);}
  return vec3f((c.xy/c.w*.5+.5)*look.dots,1.);
}
// As far as a place may be off, in dots. Cards round it to a sixteenth or finer.
const off=.04;
const four=array<vec2f,4>(vec2f(.375,.125),vec2f(.875,.375),vec2f(.125,.625),vec2f(.625,.875));
fn shows(a:vec3f,b:vec3f,c:vec3f)->bool{
  if(min(a.z,min(b.z,c.z))<0.){return true;}
  let lo=min(a.xy,min(b.xy,c.xy))-off;let hi=max(a.xy,max(b.xy,c.xy))+off;
  if(any(hi<vec2f(0.))||any(lo>look.dots)){return false;}
  let ab=b.xy-a.xy;let bc=c.xy-b.xy;let ca=a.xy-c.xy;
  let area=ab.x*bc.y-ab.y*bc.x;
  if(area==0.){return false;}
  let size=hi-lo;
  if(look.faces>0u&&(given.how&4u)>0u){
    let front=select(area,-area,(given.how&8u)>0u);
    if(front< -off*(size.x+size.y)){return false;}
  }
  if(max(size.x,size.y)>1.25){return true;}
  let s=sign(area);
  let n=mat3x2f(vec2f(-ab.y,ab.x)*s/max(length(ab),1e-9),vec2f(-bc.y,bc.x)*s/max(length(bc),1e-9),vec2f(-ca.y,ca.x)*s/max(length(ca),1e-9));
  let first=vec2i(floor(lo));let last=vec2i(floor(hi));
  for(var y=first.y;y<=last.y;y++){for(var x=first.x;x<=last.x;x++){
    for(var i=0u;i<look.samples;i++){
      let p=vec2f(vec2i(x,y))+select(vec2f(.5),four[i],look.samples>1u);
      if(min(dot(n[0],p-a.xy),min(dot(n[1],p-b.xy),dot(n[2],p-c.xy)))>=-off){return true;}
    }
  }}
  return false;
}
// Looking at each triangle pays only where most of them are about as small as a dot.
fn large(c:Copy,ball:vec4f,corners:u32)->bool{
  let w=(look.clip*vec4f(stands(c,ball.xyz),1.)).w;
  if(w<=0.){return true;}
  let up=vec3f(look.clip[0].y,look.clip[1].y,look.clip[2].y);
  let r=ball.w*c.most*length(up)*.5*look.dots.y/w;
  return r*r>f32(corners);
}
// Where the next corners of a group go. With too little room for all, some are left out, and more
// is made for the next frame. None may take a place then before it is sure to keep it: another
// one would go on behind it, and what lies between would be drawn as it was left there.
fn room(group:u32,n:u32)->u32{
  let a=5u*group;
  let first=atomicLoad(&draws[a+2u]);
  if(tally[3]<=look.corners){return first+atomicAdd(&draws[a],n);}
  var used=atomicLoad(&draws[a]);
  loop{
    if(first+used+n>look.corners){return 0xffffffffu;}
    let got=atomicCompareExchangeWeak(&draws[a],used,used+n);
    if(got.exchanged){return first+used;}
    used=got.old_value;
  }
}
@compute @workgroup_size(64) fn main(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) g:vec3u){
  let slot=g.x+g.y*1024u;
  if(k==0u&&slot<min(tally[1],look.seen)){
    let s=seen[slot];let p=pieces[s.y];let place=places[s.y];let wide=p.size>>16u;
    var how=copies[s.x].group>>16u;
    if((how>>4u)>0u||p.texels/wide>${mostPlaces}u||large(copies[s.x],p.ball,p.size&65535u)){how=0u;}
    given=Task(p.size&65535u,p.texels/wide,4u*place,4u*place+p.texels,s.x,s.w,how,wide);
    textureStore(slots,vec2u(slot%${slotsWide}u,slot/${slotsWide}u),vec4f(copies[s.x].base,f32(place),f32(p.texels),f32(p.size&65535u)));
  }
  let task=workgroupUniformLoad(&given);
  if(task.n==0u){return;}
  let many=task.n/3u;
  if((task.how&3u)==0u){
    // All of them, as they are.
    if(k==0u){begin=room(task.group,task.n);}
    let first=workgroupUniformLoad(&begin);
    if(first==0xffffffffu){return;}
    for(var i=k;i<task.n;i+=64u){out[first+i]=(slot<<${own}u)|corner(i);}
    return;
  }
  for(var v=k;v<task.places;v+=64u){stand[v]=placed(v);}
  workgroupBarrier();
  for(var t=k;t<many;t+=64u){
    if(shows(stand[corner(3u*t)],stand[corner(3u*t+1u)],stand[corner(3u*t+2u)])){atomicOr(&kept[t>>5u],1u<<(t&31u));}
  }
  workgroupBarrier();
  if(k==0u){
    var n=0u;
    for(var i=0u;i<32u;i++){n+=3u*countOneBits(atomicLoad(&kept[i]));}
    begin=room(task.group,n);
  }
  let first=workgroupUniformLoad(&begin);
  if(first==0xffffffffu){return;}
  for(var t=k;t<many;t+=64u){
    let bits=atomicLoad(&kept[t>>5u]);let bit=1u<<(t&31u);
    if((bits&bit)==0u){continue;}
    var n=countOneBits(bits&(bit-1u));
    for(var i=0u;i<(t>>5u);i++){n+=countOneBits(atomicLoad(&kept[i]));}
    for(var i=0u;i<3u;i++){out[first+3u*n+i]=(slot<<${own}u)|corner(3u*t+i);}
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

type Stand = Copies & { travels?: boolean }
type Known = {
  shape: Shape
  piece: number
  step: number
  chunks: number
  many: number
  /** How its vertices begin, as `Still` has it, once that is known. */
  how: number
  /** What its balls have room for. */
  bends?: Bends
  /** The logarithm of each chunk's error, and which tiles of pairs have copies of it (ranges.ts). */
  fine: Float32Array
  tiles: Set<number>
  /** Where its copies stand, in the table they were given in. Those that travel: in the list of copies. */
  stands: Stand[]
}

/** Its programs, by what they do, for `programsOn`. */
export function programs() {
  const { COMPUTE, VERTEX } = GPUShaderStage
  const kinds: Record<string, Omit<GPUBindGroupLayoutEntry, 'binding' | 'visibility'>> = {
    u: { buffer: { type: 'uniform' } },
    r: { buffer: { type: 'read-only-storage' } },
    w: { buffer: { type: 'storage' } },
    t: { texture: { sampleType: 'uint' } },
    b: { storageTexture: { format: 'rgba32uint' } },
    s: { storageTexture: { format: 'rgba32float' } },
    d: { texture: { sampleType: 'depth' } },
    f: { texture: { sampleType: 'unfilterable-float' } },
    p: { storageTexture: { format: 'r32float' } },
  }
  const given = (list: string, visibility: GPUShaderStageFlags) =>
    [...list].map((c, binding) => ({ ...kinds[c], binding, visibility }))
  const job = (code: string, list: string, entry = 'main') => ({
    ...{ code, entry },
    takes: given(list, COMPUTE),
  })
  const between = 'uwwww',
    written = 'urrrrrwwts',
    chunksTake = 'urrrrwwff',
    chosen = 'urrrwwwwwfftw'
  const nearest = { format: 'depth32float', depthCompare: 'less' } as const
  // A wall that is not drawn from behind hides nothing from there either.
  const sided = (cullMode: GPUCullMode, frontFace: GPUFrontFace = 'ccw') => ({
    ...{ code: solids, takes: given('urrrrt', VERTEX) },
    draws: {
      primitive: { topology: 'triangle-list' as const, cullMode, frontFace },
      depthStencil: { ...nearest, depthWriteEnabled: true },
    },
  })
  return {
    chunks: job(chunks, chunksTake),
    near: job(chunks, chunksTake + 'r', 'near'),
    ranges: job(looking(shared), 'urw'),
    measure: job(measuring(chunked + copied + standing), 'rrrrw'),
    some: job(count, between, 'some'),
    pieces: job(pieces, chosen),
    single: job(pieces, chosen, 'single'),
    all: job(count, between, 'all'),
    corners: job(corners, written),
    whole: job(whole, written + 'r'),
    boxes: job(boxing, 'rrrtb'),
    late: job(count, between, 'late'),
    lateChunks: job(chunks, chunksTake, 'late'),
    latePieces: job(pieces, chosen, 'late'),
    rest: job(count, between, 'rest'),
    both: sided('none'),
    front: sided('back'),
    mirrored: sided('back', 'cw'),
    farthest: job(farthest('texture_depth_2d'), 'dp'),
    farther: job(farthest('texture_2d<f32>'), 'fp'),
  }
}

/** What one view knows for another: its draws, the picture with its pieces, and how much room it needs. */
export type Learnt = { again: Repeats; slots: WebGLTexture; need: number[] }

/**
 * `first` is how many corners a view may have at first. It grows when it needs more.
 */
/** `first` is how many corners there is room for at the start, `metre` how long one is in the scene. */
export function chooserOf(card: Card, store: Store, first = 24e6, metre = 1) {
  const { device } = card
  const { limits } = device
  // The most pieces and corners that one choice can hold on this card.
  const mostSeen = 1 << (32 - own - 1),
    // Software gives no more than a gigabyte in one piece, whatever its limits say.
    mostCorners = Math.floor(Math.min(limits.maxStorageBufferBindingSize, 2 ** 30 - 2 ** 20) / 4)
  const known = new Map<Shape, Known>()
  const byStep: Known[] = []
  const counting = countingApart()
  const copies = poured(device, 16),
    pairs = poured(device, 2),
    shapes = growing(device, 12),
    parts = growing(device, 8),
    steps = growing(device, 8),
    places = growing(device, 1)
  const all = [copies, pairs, shapes, parts, steps, places]
  // When each step came, and how much it is needed by the views as they were a moment ago.
  let since = new Uint32Array(1024),
    needed = new Float32Array(1024),
    // And by what only stands around them.
    surrounds = new Float32Array(1024),
    // The number of the last answer in which somebody needed it, and of the one it came after.
    lately = new Uint32Array(0),
    cameAt = new Uint32Array(1024)
  let frame = 1,
    groups = 0,
    version = 0
  const make = (size: number, usage: number) => device.createBuffer({ size, usage })
  const { STORAGE, COPY_SRC, COPY_DST, UNIFORM, INDIRECT, INDEX, MAP_READ } = GPUBufferUsage
  const tallySize = 4 * (header + most + 2 * asks)
  let marks: GPUBuffer | undefined, shown: GPUBuffer | undefined
  // What `shown` holds once the card has come so far.
  let showing: Uint32Array | undefined
  // When each list was last chosen anew. Its numbers last until that has gone to the card.
  const written = new WeakMap<object, number>()
  let work: GPUBuffer | undefined
  // What the ranges of pairs hold, and those that can matter to the view that chooses just now.
  const ranges = rangesOf()
  let ranged: GPUBuffer | undefined, nearby: GPUBuffer | undefined
  let measure: { layout: GPUBindGroupLayout; run: GPUComputePipeline } | undefined

  const shelf = programsOn(device)
  const pipe = <P extends Program>(program: P) => ({
    layout: shelf.layoutOf(program.takes!),
    run: shelf.of(program),
  })
  const mine = programs()
  const jobs = {
    chunks: pipe(mine.chunks),
    near: pipe(mine.near),
    ranges: pipe(mine.ranges),
    some: pipe(mine.some),
    pieces: pipe(mine.pieces),
    single: pipe(mine.single),
    all: pipe(mine.all),
    corners: pipe(mine.corners),
    whole: pipe(mine.whole),
  }
  // Made when a view first draws in two goes.
  let secondJobs: ReturnType<typeof makeSecond> | undefined
  const makeSecond = () => ({
    late: pipe(mine.late),
    lateChunks: pipe(mine.lateChunks),
    latePieces: pipe(mine.latePieces),
    rest: pipe(mine.rest),
  })
  // `single` goes with the lists of `pieces`.
  type Job = Exclude<keyof typeof jobs, 'single'>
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
    const { layout } = pipe(mine.both)
    const ways = {
      both: shelf.of(mine.both),
      front: shelf.of(mine.front),
      mirrored: shelf.of(mine.mirrored),
    }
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
    const [first, others] = [pipe(mine.farthest), pipe(mine.farther)]
    const steps = Array.from({ length: levels }, (_, i) => {
      const { layout, run } = i ? others : first
      return { run, group: groupOf(layout, [i ? of(i - 1) : depth.createView(), of(i)]) }
    })
    return {
      layout,
      front: front.createView(),
      /** Draw what was chosen, and make the picture that is looked at. */
      go(encoder: GPUCommandEncoder, group: GPUBindGroup, index: GPUBuffer, draws: GPUBuffer) {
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
        pass.setBindGroup(0, group)
        pass.setIndexBuffer(index, 'uint32')
        for (const [way, pipeline] of Object.entries(ways)) {
          pass.setPipeline(pipeline)
          for (let g = 0; g < groups; g++)
            if (solid[g] && facing[g] === way) pass.drawIndexedIndirect(draws, 20 * g)
        }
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
  const noBounds = device
    .createTexture({ size: [1, 1], format: 'rgba32uint', usage: GPUTextureUsage.TEXTURE_BINDING })
    .createView()
  const begins: number[] = []
  const solid: boolean[] = []
  const facing: ('both' | 'front' | 'mirrored')[] = []

  // Goes up when what was chosen before can't be drawn any more, as pieces of it may be gone or
  // copies came, went or leapt. All else that changes can wait for the next choice.
  let stale = 0
  // Views that want to know when something they missed has come.
  const waiting = new Set<(step: number) => void>()
  // Steps that have come since `arrived` was last asked.
  let landed: { one: Known; s: number; at: number }[] = []
  store.reader = {
    moved(shape, i) {
      const one = known.get(shape)
      if (!one) return
      places.whole()[one.piece + i] = Math.max(0, shape.place[i])
      places.change(one.piece + i)
      // Its room may be another's before the next picture.
      if (shape.place[i] < 0) stale++
      if (one.how && shape.place[i] >= 0 && !boxed[one.piece + i]) toBox.push([one, i])
    },
    turned(shape, s) {
      const one = known.get(shape)
      if (!one) return
      const state = shape.here[s] ? (shape.lean?.[s] ? 3 : 2) : shape.state[s] ? 1 : 0
      const was = steps.whole()[8 * (one.step + s) + 5]
      if ((was === 3) !== (state === 3)) binds(one, s)
      if (state >= 2) for (const tell of waiting) tell(one.step + s)
      steps.whole()[8 * (one.step + s) + 5] = state
      // Until it says for whom it waits nobody has to ask for it.
      steps.real()[8 * (one.step + s) + 6] = state === 1 ? 1e30 : 0
      steps.change(one.step + s)
      // What has just come is not the first to go.
      if (state < 2 || was >= 2) return
      if (landed.length < mostLanded) landed.push({ one, s, at: frame })
      since[one.step + s] = frame
      cameAt[one.step + s] = clock
    },
    waits(shape, s, by) {
      const one = known.get(shape)
      if (!one) return
      steps.real()[8 * (one.step + s) + 6] = by
      steps.change(one.step + s)
    },
    uses(shape, s) {
      const one = known.get(shape)
      if (!one) return false
      return (
        needed[one.step + s] > store.strain ||
        surrounds[one.step + s] > store.wide ||
        since[one.step + s] >= asOf
      )
    },
    usedAt(shape, s) {
      const one = known.get(shape)
      return one ? Math.max(lately[one.step + s] ?? 0, cameAt[one.step + s]) : 0
    },
    clock: () => clock,
    // Not for ever, should the card never tell.
    unsure: () => asOf < leaptAt && frame - leaptAt < 60,
    round(shape, s) {
      const one = known.get(shape)
      return one ? surrounds[one.step + s] : 0
    },
    heard: () => heard,
    wants: () => wants,
  }
  /**
   * How many times rougher than it should be a scene is without a step, in view and around it,
   * by what the views told last.
   */
  function without(shape: Shape, s: number) {
    const one = known.get(shape)
    if (!one) return { seen: 0, around: 0 }
    return {
      seen: needed[one.step + s] / store.strain,
      around: surrounds[one.step + s] / store.wide,
    }
  }

  // Pieces that have come and still need their box.
  let toBox: [Known, number][] = [],
    boxed = new Uint8Array(1024),
    bounds: GPUTexture | undefined,
    boxer: ReturnType<typeof pipe> | undefined
  /** Works out the boxes of what has come. */
  function box(encoder: GPUCommandEncoder) {
    const rows = Math.ceil(parts.count / boxesWide)
    if (!bounds || bounds.height < rows) {
      const old = bounds
      bounds = device.createTexture({
        label: 'boxes ' + rows,
        size: [boxesWide, Math.min(limits.maxTextureDimension2D, Math.ceil(1.25 * rows))],
        format: 'rgba32uint',
        usage:
          GPUTextureUsage.STORAGE_BINDING |
          GPUTextureUsage.TEXTURE_BINDING |
          GPUTextureUsage.COPY_SRC |
          GPUTextureUsage.COPY_DST,
      })
      if (old) {
        encoder.copyTextureToTexture({ texture: old }, { texture: bounds }, [boxesWide, old.height])
        card.after(() => old.destroy())
      }
    }
    if (!toBox.length) return
    const now = toBox.splice(0, boxesAtOnce)
    const list = new Uint32Array(2 * (now.length + 1))
    let many = 0
    for (const [{ shape, piece, how }, i] of now) {
      // It may have left again, and is told of when it comes back.
      if (shape.place[i] < 0 || boxed[piece + i]) continue
      boxed[piece + i] = 1
      list.set([piece + i, how], 2 * ++many)
    }
    if (!many) return
    list[0] = many
    boxer ??= pipe(mine.boxes)
    const told = make(list.byteLength, STORAGE | COPY_DST)
    device.queue.writeBuffer(told, 0, list)
    card.after(() => told.destroy())
    const pass = encoder.beginComputePass({ label: 'pieces: boxes' })
    pass.setPipeline(boxer.run)
    const held = card.textureOf(store.texture()).createView()
    pass.setBindGroup(
      0,
      groupOf(boxer.layout, [told, parts.buffer(), places.buffer(), held, bounds.createView()]),
    )
    pass.dispatchWorkgroups(Math.ceil(many / 8))
    pass.end()
  }

  /** Chunks with pieces of a step that has to be drawn from everywhere must not be passed over. */
  function binds(one: Known, s: number) {
    const { begin, taker, steps: made, lean, here } = one.shape
    const cr = shapes.real()
    const from = holding(one.shape, begin[s]),
      to = begin[s + 1] > begin[s] ? holding(one.shape, begin[s + 1] - 1) + 1 : from
    for (let n = from; n < to; n++) {
      const takers = insideOf(one.shape, n).map((i) => taker[i])
      const always = takers.some((t) => t < 0 || (here[t] && lean?.[t]))
      cr[12 * (one.chunks + n) + 8] = always
        ? 1e20
        : takers.reduce((n, t) => Math.max(n, made[5 * t + 4]), 0)
    }
    if (to > from) shapes.change(one.chunks + from, to - from)
    ranges.changed(one.tiles)
  }

  // A ball round some balls, given as x, y, z, radius in a list.
  function around(list: Float32Array, size: number, which: number[]) {
    const middle = [0, 0, 0]
    for (let k = 0; k < 3; k++) {
      let lo = Infinity,
        hi = -Infinity
      for (const i of which) {
        const v = list[size * i + k],
          r = list[size * i + 3]
        lo = Math.min(lo, v - r)
        hi = Math.max(hi, v + r)
      }
      middle[k] = (lo + hi) / 2
    }
    const [a, b, c] = middle
    let r = 0
    for (const i of which) {
      const x = a - list[size * i],
        y = b - list[size * i + 1],
        z = c - list[size * i + 2]
      r = Math.max(r, Math.sqrt(x * x + y * y + z * z) + list[size * i + 3])
    }
    return [a, b, c, r]
  }
  // The coarsest pieces of a shape come first, and nothing takes their place, so their chunk is never
  // passed over. Others in it would all be looked at too: 45 for each one that was needed
  // where 100,000 small copies are in view. So the others begin a chunk of their own.
  const chunksIn = ({ begin, count }: Shape) =>
    Math.ceil(begin[0] / chunk) + Math.ceil((count.length - begin[0]) / chunk)
  /** In which chunk of its shape a piece is. */
  const holding = ({ begin: [first] }: Shape, i: number) =>
    i < first ? Math.floor(i / chunk) : Math.ceil(first / chunk) + Math.floor((i - first) / chunk)
  /** The pieces in the `n`th chunk of a shape. */
  function insideOf({ begin: [first], count }: Shape, n: number) {
    const before = Math.ceil(first / chunk)
    const from = n < before ? n * chunk : first + (n - before) * chunk
    const to = Math.min(from + chunk, n < before ? first : count.length)
    return Array.from({ length: to - from }, (_, k) => from + k)
  }
  // A shader bends it, so what hides or stands outside is told by balls with room for that. How
  // rough it may be still follows from the shape as it is.
  function bend(one: Known, bends: Bends) {
    if (one.bends === bends) return
    one.bends = bends
    const { ball, count } = one.shape
    const pr = parts.real(),
      cr = shapes.real()
    const wide = Float32Array.from(ball)
    for (let i = 0; i < count.length; i++) {
      const at = 8 * (one.piece + i) + 3
      const [x, y, z, r] = ball.subarray(4 * i, 4 * i + 4)
      wide[4 * i + 3] = pr[at] = Math.max(pr[at], r + bends(x, y, z, r))
    }
    for (let n = 0; n < one.many; n++)
      cr.set(around(wide, 4, insideOf(one.shape, n)), 12 * (one.chunks + n))
    parts.change(one.piece, count.length)
    shapes.change(one.chunks, one.many)
    ranges.changed(one.tiles)
    // A box is told in shares of its ball.
    if (one.how)
      one.shape.place.forEach((at, i) => {
        boxed[one.piece + i] = 0
        if (at >= 0) toBox.push([one, i])
      })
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
      many: chunksIn(shape),
      how: 0,
      fine: new Float32Array(chunksIn(shape)),
      tiles: new Set(),
      stands: [],
    }
    places.add(many)
    one.chunks = shapes.add(one.many)
    known.set(shape, one)
    byStep.push(one)
    counting.add({ step: one.step, bytes: shape.bytes.slice(), under: shape.under })
    if (boxed.length < parts.count) {
      const wider = new Uint8Array(2 * parts.count)
      wider.set(boxed)
      boxed = wider
    }
    if (since.length < steps.count) {
      const [a, b] = [new Uint32Array(2 * steps.count), new Float32Array(2 * steps.count)]
      a.set(since)
      b.set(needed)
      since = a
      needed = b
      const c = new Float32Array(b.length)
      c.set(surrounds)
      surrounds = c
      const d = new Uint32Array(b.length)
      d.set(cameAt)
      cameAt = d
    }
    const p = parts.whole(),
      pr = parts.real()
    for (let i = 0; i < many; i++) {
      const at = 8 * (one.piece + i)
      // Hundreds of thousands of pieces, so no view is made for each.
      for (let k = 0; k < 4; k++) pr[at + k] = ball[4 * i + k]
      p[at + 4] = step[i] < 0 ? 0 : one.step + step[i] + 1
      p[at + 5] = taker[i] < 0 ? 0 : one.step + taker[i] + 1
      p[at + 6] = count[i] | ((stride / 16) << 16)
      p[at + 7] = (vertices[i] * stride) / 16
      store.reader!.moved(shape, i)
    }
    const sr = steps.real()
    for (let s = 0; s < steady; s++) {
      for (let k = 0; k < 5; k++) sr[8 * (one.step + s) + k] = made[5 * s + k]
      store.reader!.turned(shape, s)
    }
    const cr = shapes.real(),
      c = shapes.whole()
    for (let n = 0; n < one.many; n++) {
      const at = 12 * (one.chunks + n)
      const inside = insideOf(shape, n)
      const takers = [...new Set(inside.map((i) => taker[i]))]
      const always = takers.includes(-1)
      cr.set(around(ball, 4, inside), at)
      if (!always) cr.set(around(made, 5, takers), at + 4)
      cr[at + 8] = always ? 1e20 : takers.reduce((n, s) => Math.max(n, made[5 * s + 4]), 0)
      one.fine[n] = Math.log2(Math.max(cr[at + 8], 1e-9))
      c[at + 9] = one.piece + inside[0]
      c[at + 10] = inside.length
    }
    return one
  }

  // How much coarser what hides is drawn. As long as it can, that stays the same with little
  // room, or what is hidden, and so what is needed, would depend on how coarse all is just now.
  const hidesBy = () => Math.max(coarser, store.strain)

  const slotsUsage = GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING
  // A list of a hundred megabytes, made anew, holds a picture up. Mirrors come and go as one turns, so
  // the next one gets what the last one left.
  const handBack = (...old: (GPUBuffer | GPUTexture | undefined)[]) =>
    card.after(() => old.forEach((x) => x && card.stock.give(x)))
  /** The lists that the card writes for one choice. `share` is how much of the first room they get. */
  function listsOf(share: number, bare = false) {
    // Finds out which of the chosen triangles show, so that no others get their finish.
    const shows = bare ? card.shows() : undefined
    const look = make(lookSize, UNIFORM | COPY_DST)
    // The same for the second go, and the list of chunks, with room for what waits for it.
    let lookAgain: GPUBuffer | undefined, left: GPUBuffer | undefined
    let half = 0
    let second: ((look: GPUBuffer, last: GPUTextureView) => Record<Job, Bound>) | undefined,
      again: { id: string; groups: Record<string, GPUBindGroup> } | undefined
    const tally = make(tallySize, STORAGE | COPY_SRC | COPY_DST)
    const args = make(48, STORAGE | INDIRECT)
    // With a second list for the second go.
    const draws = make((bare ? 40 : 20) * most, STORAGE | INDIRECT | COPY_SRC)
    const goes = make(40 * most, STORAGE | INDIRECT)
    // What it needs of each step, if it is a view that tells. Others write into the void.
    let needs = make(16, STORAGE | COPY_SRC | COPY_DST)
    // What of each piece showed lately, once it draws in two goes. And how often it chose.
    let rows = make(4 * rowWords, STORAGE)
    let nth = 0
    // For how many dots of the picture that is.
    let rowsDots = 0
    let seen: GPUBuffer | undefined,
      out: GPUBuffer | undefined,
      // The one that is written down in what is repeated, while there is none.
      gone: GPUBuffer | undefined,
      slots: GPUTexture | undefined,
      picture: WebGLTexture
    let binds: Partial<Record<Job, GPUBindGroup>> = {},
      solids: GPUBindGroup | undefined,
      bound = ''
    // Groups that have been drawn bare are written in blocks, as nobody else reads their
    // corners. For each group 1 if the last draw was, or -1 where it was not. Once is enough: after that
    // draw it is repeated as it was noted, whole, until its next turn. While that was asked for twice,
    // a scene of 800 groups drew nearly everything whole for the first 60 pictures.
    const bares = new Int8Array(most),
      ways = new Float64Array(most),
      blocks = new Uint32Array(most / 32)
    /**
     * Where a picture of depth is made before the picture itself, what is hidden is left out in
     * two goes. The first draws what would have shown in the last picture. That tells how far one
     * sees by now, also after a leap. Chunks and pieces that were left are held against that, and
     * the second go draws those of which anything could show. So nothing comes a picture late, and
     * whatever stands there hides, not only plain walls.
     */
    function twice(encoder: GPUCommandEncoder, words: Float32Array<ArrayBuffer>) {
      const { far, id, size, ...eye } = shows!.last!
      lookAgain ??= make(lookSize, UNIFORM | COPY_DST)
      words.set(pastOf(eye, size), 88)
      const whole = new Uint32Array(words.buffer)
      whole[111] = 1
      whole[148] = 2
      device.queue.writeBuffer(lookAgain, 0, words)
      secondJobs ??= makeSecond()
      if (again?.id !== id) {
        again = { id, groups: {} }
        for (const [job, list] of Object.entries(second!(lookAgain, far)))
          again.groups[job] = groupOf(jobs[job as Job].layout, list)
      }
      const { groups } = again
      const row = onePass(encoder, 'pieces, second go')
      const run = (called: string, { run }: { run: GPUComputePipeline }, group: string, at?: number) => {
        const pass = row.step(called)
        pass.setPipeline(run)
        pass.setBindGroup(0, groups[group])
        if (at === undefined) pass.dispatchWorkgroups(1)
        else pass.dispatchWorkgroupsIndirect(args, at)
      }
      run('how many', secondJobs.late, 'some')
      run('chunks', secondJobs.lateChunks, 'chunks', 0)
      run('pieces left', secondJobs.latePieces, 'pieces', 16)
      run('some', jobs.some, 'some')
      run('pieces', jobs.pieces, 'pieces', 0)
      run('single', jobs.single, 'pieces', 32)
      run('all', secondJobs.rest, 'all')
      run('whole', jobs.whole, 'whole', 16)
      row.end()
    }
    /** Pieces and corners that there should be room for by now. */
    const wanted = () => [
      Math.min(mostSeen, slotsWide * Math.ceil(lists.need[0] / slotsWide)),
      Math.min(mostCorners, Math.ceil(lists.need[1])),
    ]
    const lists = {
      tally,
      draws,
      /** How many pieces and corners fit, and how many should. */
      seen: 0,
      corners: 0,
      need: [(probe?.pieces ?? 262144) * share, first * share],
      picture: () => picture,
      end() {
        const all = [look, lookAgain, left, tally, args, draws, goes, needs, rows]
        handBack(seen, slots, out)
        lists.again?.end()
        shows?.close()
        card.after(() => all.forEach((x) => x?.destroy()))
      },
      /** Draws of one camera that are kept and repeated. */
      again: undefined as Repeats | undefined,
      /**
       * Begins with the draws that another camera knows. To find them all out takes every draw of the
       * scene the usual way in two pictures, and each of those comes late.
       */
      learn(from: Learnt) {
        // As much room as that one needed, or all would be written down again once this one finds out.
        lists.need = [...from.need]
        lists.ready()
        const pictures = new Map<object, object>([[from.slots, picture]])
        lists.again = from.again.copy({ index: out!, args: draws, pictures })
      },
      shows,
      /** `triangles` says how many the group had when that was last told. */
      draw(group: number, keep = false, triangles = 0) {
        const kept = keep && lists.again && { by: lists.again, as: group, shows }
        const inBlocks = (blocks[group >> 5] & (1 << (group & 31))) !== 0
        const drawn = card.drawIndirect(out!, draws, 20 * group, kept || undefined, inBlocks, triangles)
        // It may wait for its program.
        if (!kept || drawn === undefined || bares[group] < 0) return
        bares[group] = drawn ? 1 : -1
      },
      /** Take down which groups are written in blocks from now on. Tells whether that changed. */
      block(way?: Look['way']) {
        if (!shows) return false
        let changed = false
        const { again } = lists
        for (let g = 0; g < groups; g++) {
          // Hundreds of finishes, each in its own corner of memory: to look at them all took as long
          // as twenty draws. What is only repeated is drawn as it was, whatever its finish says now.
          if (
            way &&
            (!again || again.due(g) || ((blocks[g >> 5] & (1 << (g & 31))) === 0) === bares[g] > 0)
          ) {
            const now = way(g)
            if (ways[g] !== now) bares[g] = 0
            ways[g] = now
          }
          const bit = 1 << (g & 31)
          const is = (blocks[g >> 5] & bit) !== 0
          if (is === (!!way && bares[g] > 0)) continue
          blocks[g >> 5] ^= bit
          changed = true
          // What is written down for it draws from the list as it was.
          lists.again?.leave(g)
        }
        return changed
      },
      /** Room to tell what it needs. */
      needs() {
        if (needs.size < 4 * steps.count) {
          const old = needs
          card.after(() => old.destroy())
          needs = make(8 * Math.max(1024, steps.count), STORAGE | COPY_SRC | COPY_DST)
          bound = ''
        }
        return needs
      },
      /** Whether the next choice gets more room than the last one had. */
      grows() {
        const [a, b] = wanted()
        return a > lists.seen || b > lists.corners
      },
      /** `points` is how many the picture has, counting all samples, if there is one. */
      ready(points = Infinity) {
        const [a, b] = wanted()
        if (a > lists.seen) {
          handBack(seen, slots)
          lists.seen = a
          seen = card.stock.buffer(16 * a, STORAGE)
          slots = card.stock.texture('rgba32float', slotsWide, a / slotsWide, 1, slotsUsage).thing
          // The same picture for whoever draws with it, with another list in it.
          picture = card.pictureFrom(slots, picture)
          bound = ''
        }
        if (b > lists.corners) {
          const old = out
          handBack(old)
          out = card.stock.room(4 * b, STORAGE | INDEX, Math.min(8 * b, 4 * mostCorners))
          lists.corners = out.size / 4
          lists.again?.renew(old ?? gone, out)
          gone = undefined
          bound = ''
        }
        if (shows?.fit(points)) lists.again?.renew()
      },
      /** Give back the room for what was chosen, until it is wanted again. */
      rest() {
        handBack(seen, slots, out)
        // What is repeated is still known, and only draws from another list next time (`ready`).
        gone = out ?? gone
        seen = slots = out = undefined
        lists.seen = lists.corners = 0
        bound = ''
      },
      /** Write down the work of one choice. `front` is what may hide something. */
      choose(
        encoder: GPUCommandEncoder,
        to: Look,
        slope: number,
        how: {
          hide?: boolean
          /** Leave out what is hidden in two goes, see `twice`. */
          twice?: boolean
          /** In how many pictures each piece is drawn whole once (recalled.ts). 0: nothing is recalled. */
          turns?: number
          /** How far the eye went since the choice before. */
          moved?: number
          solid?: boolean
          around?: [from: number, to: number]
          /** Tell what it needs, and also what it would need if all was finer by so much. */
          near?: number
          /** What is less rough than this is not asked for yet. */
          least?: number
          /** How much what it misses counts beside what others miss. */
          rank?: number
        },
      ) {
        const words = new Float32Array(lookSize / 4)
        const whole = new Uint32Array(words.buffer)
        words.set(to.sides)
        words.set(to.eye, 24)
        words[27] =
          slope * (how.solid ? hidesBy() : how.around && how.near ? aside * store.wide : store.strain)
        whole.set([pairs.count, how.solid ? 0 : frame, groups, lists.seen, lists.corners], 28)
        words[33] = (to.flat ?? 0) * lightly(store.strain)
        whole[34] = how.solid ? 1 : 0
        whole[35] = how.hide ? 1 : 0
        const [begin, end] = how.around ?? [0, pairs.count]
        whole[28] = end
        whole[64] = begin
        whole[65] = how.around ? 1 : 0
        const gives = to.flat && !how.around ? lightly : Number
        words[86] = how.near ? gives(how.around ? store.wide : store.strain) : 0
        words[87] = how.near ? gives(how.near) : 1
        words[112] = how.least ?? 0
        words[113] = how.rank ?? 1
        // Where it is found out what shows, looking at each triangle before that saves nothing.
        const cuts = to.picture && !how.solid && !shows
        if (to.picture && cuts) {
          const { clip, size, samples, faces } = to.picture
          whole[66] = faces ? 1 : 0
          whole[67] = samples > 1 ? 4 : 1
          words.set(clip, 68)
          words.set(size, 84)
        }
        if (to.hide) {
          const { view, projection: p } = to.hide
          // How far off what hides may be, as a share of its distance.
          words[36] = slope * hidesBy()
          words.set([p[0], p[5], p[8], p[9]], 40)
          words.set(view, 44)
          words.set([p[10], p[14], p[14] / (p[10] - 1)], 60)
        }
        const past = how.hide || how.twice ? shows?.last : undefined
        if (past) {
          words.set(pastOf(past, past.size), 88)
          whole[111] = 1
        }
        whole.set(blocks, 116)
        if (how.twice) {
          if (!left || half < pairs.count) {
            const old = left
            card.after(() => old?.destroy())
            half = Math.ceil(1.25 * pairs.count)
            left = make(8 * (2 * half + mostLeft), STORAGE)
            bound = ''
          }
          if (rows.size < rowsFor.bytes) {
            const old = rows
            card.after(() => old.destroy())
            rows = make(rowsFor.bytes, STORAGE | COPY_DST)
            bound = ''
          }
          // More dots meet more triangles, and those are to show at once. Fewer dots meet hardly any others,
          // and whoever sets off gets fewer: to forget all then had a hedge drawn whole just as it began.
          const [w, h] = to.picture?.size ?? [0, 0]
          if (w * h > rowsDots) encoder.clearBuffer(rows)
          rowsDots = w * h
          whole.set([1, half, how.turns ?? 0, ++nth], 148)
          words[152] = how.moved ?? 0
        }
        words[153] = to.thinnest ?? 0
        words[154] = to.lax ?? usuallyLax
        const chunksFor = how.twice ? left! : work!
        device.queue.writeBuffer(look, 0, words)
        const held = card.textureOf(store.texture())
        if (shows?.take({ index: out!, draws, goes, slots: slots!, held, seen: seen!, rows }))
          lists.again?.renew()
        const front = how.hide ? hiding!.front : nothing
        const key = [
          ...all.map((x) => x.version),
          marks!.label,
          ranged!.label,
          work!.label,
          shown!.label,
          held.label,
          held.height,
          how.hide,
          how.twice,
          past?.id,
          bounds?.label,
        ].join()
        if (key !== bound) {
          bound = key
          const written = (look: GPUBuffer): Bound => [
            look,
            copies.buffer(),
            parts.buffer(),
            places.buffer(),
            seen!,
            tally,
            draws,
            out!,
            held.createView(),
            slots!.createView(),
          ]
          const boundTo = (look: GPUBuffer, last: GPUTextureView): Record<Job, Bound> => ({
            chunks: [
              look,
              copies.buffer(),
              shapes.buffer(),
              pairs.buffer(),
              shown!,
              chunksFor,
              tally,
              front,
              last,
            ],
            near: [
              look,
              copies.buffer(),
              shapes.buffer(),
              pairs.buffer(),
              shown!,
              chunksFor,
              tally,
              front,
              last,
              nearby!,
            ],
            ranges: [look, ranged!, nearby!],
            some: [look, tally, args, draws, goes],
            pieces: [
              look,
              copies.buffer(),
              parts.buffer(),
              steps.buffer(),
              chunksFor,
              tally,
              seen!,
              marks!,
              needs,
              front,
              last,
              bounds?.createView() ?? noBounds,
              rows,
            ],
            all: [look, tally, args, draws, goes],
            corners: written(look),
            whole: [...written(look), rows],
          })
          again = undefined
          second = (look, last) => boundTo(look, last)
          binds = {}
          for (const [job, list] of Object.entries(boundTo(look, past?.far ?? nothing)) as [
            Job,
            Bound,
          ][])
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
        const ranging = !how.around && !probe?.unranged
        if (ranging) encoder.clearBuffer(nearby!, 0, 4 * listHead)
        const row = onePass(encoder, 'pieces')
        const run = (job: Job, go: (pass: GPUComputePassEncoder) => void) => {
          const pass = row.step(job)
          pass.setPipeline(jobs[job].run)
          pass.setBindGroup(0, binds[job]!)
          go(pass)
        }
        const some = Math.ceil((end - begin) / 64)
        if (!ranging)
          run('chunks', (pass) => pass.dispatchWorkgroups(Math.min(1024, some), Math.ceil(some / 1024)))
        else {
          run('ranges', (pass) => pass.dispatchWorkgroups(Math.ceil(some / 64)))
          run('near', (pass) => pass.dispatchWorkgroupsIndirect(nearby!, 4))
        }
        run('some', (pass) => pass.dispatchWorkgroups(1))
        run('pieces', (pass) => {
          pass.dispatchWorkgroupsIndirect(args, 0)
          pass.setPipeline(jobs.single.run)
          pass.dispatchWorkgroupsIndirect(args, 32)
        })
        const drawn = !how.around && !to.asks
        if (drawn) {
          run('all', (pass) => pass.dispatchWorkgroups(1))
          run(cuts ? 'corners' : 'whole', (pass) => pass.dispatchWorkgroupsIndirect(args, 16))
        }
        row.end()
        if (!drawn) return
        if (how.solid) hiding!.go(encoder, solids!, out!, draws)
        shows?.follow(how.twice ? (encoder) => twice(encoder, words) : undefined)
      },
    }
    return lists
  }

  // Have all lists on the card as they are now.
  // `into` is where the choice is written that comes next.
  function tell(items: Uint32Array<ArrayBuffer>, into: object) {
    const boxes = Math.ceil(pairs.count / range)
    // What was asked of the card before must not see what is written now, nor lose what is made anew.
    if (
      probe?.inPieces ||
      written.get(into) === card.epoch() ||
      all.some((list) => list.waits() || !list.buffer()) ||
      !marks ||
      marks.size < 4 * steps.count ||
      !work ||
      work.size < 8 * pairs.count ||
      !ranged ||
      ranged.size < rangeBytes * boxes ||
      !shown ||
      shown.size < items.byteLength
    ) {
      card.submit()
      showing = undefined
    }
    if (all.some((list) => list.waits())) version++
    for (const list of all) list.send()
    const named = (buffer: GPUBuffer, name: string) =>
      Object.assign(buffer, { label: name + ' ' + buffer.size })
    if (!marks || marks.size < 4 * steps.count) {
      marks?.destroy()
      marks = named(make(8 * Math.max(1024, steps.count), STORAGE), 'marks')
    }
    if (!work || work.size < 8 * pairs.count) {
      work?.destroy()
      work = named(make(16 * Math.max(1024, pairs.count), STORAGE), 'work')
    }
    if (!ranged || ranged.size < rangeBytes * boxes) {
      const old = ranged
      ranged = named(
        make(rangeBytes * Math.max(64, Math.ceil(1.25 * boxes)), STORAGE | COPY_SRC | COPY_DST),
        'ranges',
      )
      nearby?.destroy()
      nearby = named(
        make((ranged.size / rangeBytes) * 4 + 4 * listHead, STORAGE | INDIRECT | COPY_DST),
        'nearby',
      )
      if (old) {
        const encoder = card.encoder()
        encoder.copyBufferToBuffer(old, 0, ranged, 0, old.size)
        card.after(() => old.destroy())
      }
    }
    remeasure()
    if (!shown || shown.size < items.byteLength) {
      shown?.destroy()
      shown = named(make(2 * Math.max(64, items.byteLength), STORAGE | COPY_DST), 'shown')
    }
    written.set(into, card.epoch())
    // Each camera sees other things. So each list goes over in its turn, between what the cameras ask.
    if (showing?.length === items.length && showing.every((n, i) => n === items[i])) return
    showing = items.slice()
    const list = card.stock.buffer(items.byteLength, COPY_SRC | COPY_DST)
    device.queue.writeBuffer(list, 0, items)
    card.encoder().copyBufferToBuffer(list, 0, shown, 0, items.byteLength)
    card.after(() => card.stock.give(list))
  }

  /** Boxes and errors of those ranges in which something is another now. */
  function remeasure() {
    const those = ranges.take()
    if (!those.size) return
    measure ??= pipe(mine.measure)
    const which = make(4 * (those.size + 2), STORAGE | COPY_DST)
    device.queue.writeBuffer(which, 0, Uint32Array.from([those.size, pairs.count, ...those]))
    card.after(() => which.destroy())
    const pass = card.encoder().beginComputePass({ label: 'pieces: measure' })
    pass.setPipeline(measure.run)
    pass.setBindGroup(
      0,
      groupOf(measure.layout, [copies.buffer(), shapes.buffer(), pairs.buffer(), which, ranged!]),
    )
    pass.dispatchWorkgroups(Math.ceil(those.size / 64))
    pass.end()
  }

  // Whether anything here is made of many small loose parts, of which only what showed lately is drawn.
  let loose = false
  /**
   * What one view shows. `share` is how much of the first room it gets. A view that is
   * `kept` once it is drawn is told in `came` how much of what it missed is there now.
   * With `bare`, draws that repeat first find out which triangles show, and draw those.
   */
  /**
   * `called` is its name where the views are told apart, see `askers`. With `gathers`, what it
   * is chosen for one after the other all stays in use.
   */
  function view(share = 1, kept = false, bare = false, called = '', gathers = false) {
    const missing = new Set<number>()
    const follow = (step: number) => void (missing.delete(step) && told.came++)
    if (kept) waiting.add(follow)
    function miss(got: Uint32Array) {
      for (let i = 0; i < Math.min(got[2], asks); i++) {
        const step = got[header + most + 2 * i]
        const one = holder(step)
        if (one.shape.here[step - one.step]) told.came++
        else missing.add(step)
      }
    }
    const lists = listsOf(share, bare)
    const mine: Needs = {
      from: () => undefined,
      many: 0,
      floor: 1,
      called,
      yields: called === 'mirror' && !probe?.hardMirrors,
    }
    // What it needed in the round before, and the parts that were chosen in this one.
    const earlier: Needs = { ...mine, called: called + ', before' }
    let past = make(16, STORAGE | COPY_SRC | COPY_DST)
    const round = new Set<string>()
    let written: GPUBuffer | undefined
    // Since when it has gathered what it needs.
    let begun = 0
    // What the camera was when it last told what it needs.
    let toldOf: number[] | undefined
    views.add(mine)
    views.add(earlier)
    // A coarser choice of the solid groups, to see what they hide.
    let before: ReturnType<typeof listsOf> | undefined
    let last: { numbers: number[]; shown: Uint32Array } | undefined
    const worst = worstFirst()
    let lastVersion = -1,
      lastFrame = 0,
      // How often it still looks again, as what is hidden follows from the picture before.
      settles = 0
    // While the eye moves one choice may serve for the next picture too (serves.ts).
    const serves = servesOf(metre)
    let served = 0
    // What `stale` was and where the pieces lay when it chose last.
    let staleThen = -1,
      heldThen: WebGLTexture | undefined
    /** Whether what was chosen last will do for this eye as well, and can still be drawn. */
    const holds = (sight: Sight) =>
      served < (probe?.serves ?? 1) &&
      blind === 1 &&
      stale === staleThen &&
      store.texture() === heldThen &&
      serves.holds(sight)
    const told = {
      triangles: 0,
      /** In how many pictures the choice of the one before was good enough. */
      served: 0,
      // With `bare`, how many of them showed in the frame before.
      showing: 0,
      /** Those of them that are finished at their corners. */
      small: 0,
      // How many there were before those that make no dot were left out.
      offered: 0,
      // Of these many went into the picture that tells what is hidden.
      hiding: 0,
      // Steps asked for now, and pieces drawn rougher than they should be.
      missed: 0,
      rough: 0,
      /** Those that are rougher than anyone should see when the scene is first shown. */
      plain: 0,
      seen: 0,
      chunks: 0,
      counts: new Uint32Array(most),
      /** The choice that this tells of, and the last one. */
      frame: 0,
      chosen: 0,
      // Whether there was too little room in any choice since this was last set to false.
      short: false,
      // Whether the last choice was larger than any list on this card, so that the rest is missing.
      cut: false,
      // For a view that is kept: steps that were missed and have come since this was 0.
      came: 0,
      /** How many times coarser everything was when it was chosen last. */
      strain: 1,
      /** Bytes on the card for what is chosen. */
      room: 0,
    }
    // The most that was chosen since it last gave its room back. While a scene opens that is far
    // more than later.
    const peak = [0, 0]
    // How much coarser it is than it should be, until it is known what is hidden.
    let blind = 1,
      pictures = 0
    const enough = (got: Uint32Array, lists: ReturnType<typeof listsOf>) => {
      if (got[1] > 0.7 * lists.seen) lists.need[0] = 2 * got[1]
      // A long list gets less room to spare, or hundreds of megabytes would lie empty.
      const long = got[3] > 1e7
      if (got[3] > (long ? 0.85 : 0.7) * lists.corners) lists.need[1] = (long ? 1.3 : 2) * got[3]
    }
    function answer(back: GPUBuffer, at: number, rank: number, by: number, sees: boolean) {
      back.mapAsync(GPUMapMode.READ).then(
        () => {
          const got = new Uint32Array(back.getMappedRange())
          peak[0] = Math.max(peak[0], got[1])
          peak[1] = Math.max(peak[1], got[3])
          // Drawing it again helps only as long as there can be more room.
          if (
            lists.seen &&
            ((got[1] > lists.seen && lists.seen < mostSeen) ||
              (got[3] > lists.corners && lists.corners < mostCorners))
          )
            told.short = true
          Object.assign(told, {
            frame: at,
            cut: got[1] > mostSeen || got[3] > mostCorners,
            chunks: got[0] + got[11],
            seen: got[1],
            missed: got[2],
            rough: got[4],
            plain: got[5],
            offered: got[3] / 3,
            triangles: 0,
          })
          if (by > 1) {
            // Nobody may take this for a picture that has all it needs.
            told.rough = told.plain = told.seen
            if (sees && blind === by) blind = by > 4 ? 2.5 : 1
          }
          const showing = lists.shows ? 10 * most : 0
          // What is drawn in the first go, and in the second.
          const drawn = got.subarray(got.length - showing - (showing ? 10 : 5) * most)
          told.showing = told.small = 0
          if (showing)
            for (let g = 0; g < groups; g++) {
              const at = got.length - showing + 5 * g
              told.small += got[at + 5 * most] / 3
              told.showing += (got[at] + got[at + 5 * most]) / 3
            }
          lists.shows?.showed(told.showing)
          for (let g = 0; g < groups; g++)
            told.triangles += (told.counts[g] = drawn[5 * g] + (showing && drawn[5 * (most + g)])) / 3
          enough(got, lists)
          ask(got, called)
          worst.learn(got, rank)
          if (kept) miss(got)
          if (before && got.length > tallySize / 4 + 5 * most + 2 * showing) {
            const solid = got.subarray(tallySize / 4, tallySize / 2)
            told.hiding = solid[3] / 3
            enough(solid, before)
          }
          back.unmap()
          card.stock.give(back)
        },
        () => {},
      )
    }
    // Hundreds of megabytes after many shadows were drawn, and of no use once they are.
    const giveBack = () => {
      if (!lists.seen || frame - lastFrame < (probe?.rest ?? 600)) return
      lists.rest()
      told.room = 0
      lists.need = [Math.max(32768, 1.5 * peak[0]), Math.max(first / 8, 1.5 * peak[1])]
      peak.fill(0)
      last = undefined
    }
    if (kept) idle.add(giveBack)
    // While a scene opens far more is chosen than ever later, and this list is never idle. Once the eye
    // has rested for a while it gets one that fits what was chosen since the last look.
    let since = 0,
      resting = 0
    const trim = () => {
      if (++since < trimEvery || resting < 120) return
      since = 0
      const needs = Math.max(shortest, 1.5 * peak[1])
      if (lists.seen && peak[1] && needs < 0.7 * lists.corners) {
        lists.rest()
        lists.need = [Math.max(32768, 2 * peak[0]), needs]
        last = undefined
      }
      peak.fill(0)
    }
    return {
      told,
      /** Choose for a view, unless nothing changed since the last time. */
      choose(to: Look) {
        frame++
        for (const give of idle) give()
        if (!kept && bare) trim()
        // Only as long as nobody looks, and not for ever where nothing tells what is hidden.
        if (!unseen) pictures = 0
        if (!bare || !unseen || !to.hide || pictures > 40) blind = 1
        else if (!pictures++ && !lists.shows?.last) blind = blindly
        const numbers = [
          ...Array.from(to.sides),
          ...Array.from(to.eye).slice(0, 3),
          to.slope,
          to.flat ?? 0,
          to.lax ?? 0,
          ...(to.picture
            ? [
                ...Array.from(to.picture.clip),
                ...to.picture.size,
                to.picture.samples,
                +!!to.picture.faces,
              ]
            : []),
          ...(to.hide ? [...Array.from(to.hide.view), ...Array.from(to.hide.projection)] : []),
        ]
        const same =
          !!last &&
          last.numbers.length === numbers.length &&
          last.numbers.every((n, i) => n === numbers[i]) &&
          last.shown.length === to.shown.length &&
          last.shown.every((n, i) => n === to.shown[i])
        const blocked = lists.block(to.way)
        const news = blocked || all.some((list) => list.waits())
        resting = same ? resting + 1 : 0
        // Now and then it looks again, so that what is in use stays known.
        // A choice that found too little room is made again, or what it had no room for never comes: it
        // told so only once.
        const still =
          same &&
          !news &&
          lastVersion === version &&
          blind === 1 &&
          (kept || asked >= leaptAt) &&
          !(lists.seen && lists.grows())
        const twice = !!to.hide && !!to.way && !!lists.shows?.last
        const { hide: sight } = to
        // What has come meanwhile is not sent before the next choice, nor what is shown now and was not.
        // The last choice is forgotten where a list gets a new size, though what shows is still known.
        const alike = last?.shown.length === to.shown.length
        if (twice && !same && !blocked && alike && holds(sight!)) {
          served++
          told.served++
          serves.goes(sight!)
          // How far one sees is found out for where the eye is now.
          return void lists.shows!.by(sight)
        }
        served = 0
        if (!still) settles = to.hide && lists.shows ? 3 : 0
        else if (settles > 0) settles--
        else if (frame - lastFrame < 30 && !(loose && twice && !kept)) return
        const from = last?.numbers.slice(24, 27)
        const moved = from ? Math.hypot(...from.map((n, i) => n - to.eye[i])) : Infinity
        if (bare && moved > elsewhere * metre) leaptAt = frame
        last = { numbers, shown: to.shown.slice() }
        lastFrame = frame
        tell(to.shown, lists)
        lastVersion = version
        staleThen = stale
        heldThen = store.texture()
        // Draws that repeat find out what is hidden as they are drawn, once there is a last picture.
        const hide = !!to.hide && !twice && solid.some((s) => s)
        const { picture } = to
        lists.ready(picture && picture.size[0] * picture.size[1] * picture.samples)
        told.room = 32 * lists.seen + 4 * lists.corners
        if (hide) {
          hiding ??= hider()
          before ??= listsOf(0.25)
          before.ready()
        }
        const encoder = card.encoder()
        if (twice) {
          box(encoder)
          // The coarse picture of walls was for the first picture only.
          before?.end()
          before = undefined
        }
        if (hide) before!.choose(encoder, to, to.slope, { solid: true })
        // What is kept may not be chosen again for long, so it tells everything at once.
        const tells = to.passing
          ? alone && !reading
          : blind === 1 &&
            (kept || (!reading && frame - asked > (store.full() || asked < leaptAt ? 0 : 20)))
        // What it lacked before was for another part.
        if (to.passing) {
          missing.clear()
          told.short = false
        }
        told.chosen = frame
        const near = kept ? store.strain : Math.min(spare, store.strain)
        if (tells) {
          const needs = lists.needs()
          // Shadows are drawn in parts and tiles, one after the other and in any number of
          // frames, and stay. So they need what all of those do. Once a part comes again a new
          // round begins. Until that is through, what the last one needed counts as well.
          // What is hidden follows from the picture before, and what was hidden there from the one
          // before that. So a view at rest may need a little more in every second answer, for
          // ever, and the store would make room and fill it again each time. Then both count.
          const rests = !kept && !!toldOf && numbers.every((n, i) => n === toldOf![i])
          toldOf = numbers
          const part =
            kept && gathers && !alone ? [...Array.from(to.sides), to.flat ?? to.slope].join() : ''
          if (!part || needs !== written || round.has(part) || round.size >= mostParts) {
            if ((part || rests) && needs === written) {
              if (past.size < needs.size) {
                const small = past
                card.after(() => small.destroy())
                past = make(needs.size, STORAGE | COPY_SRC | COPY_DST)
              }
              encoder.copyBufferToBuffer(needs, 0, past, 0, needs.size)
              Object.assign(earlier, { from: () => past, many: mine.many })
            } else if (!part) earlier.many = 0
            // One camera may go from window to window, and each picture stays. So what all of them
            // needed since that was last asked for counts together.
            if (!kept || gathers || alone || needs !== written || asked >= begun || probe?.forgets) {
              encoder.clearBuffer(needs)
              begun = frame
            }
            round.clear()
          }
          round.add(part)
          written = needs
          Object.assign(mine, { from: () => needs, many: steps.count, floor: store.strain / near })
          earlier.floor = mine.floor
        }
        const by = blind
        told.strain = store.strain
        // At rest it is chosen for this very view, as one choice stays for many pictures.
        const sides =
          twice && !same && by === 1 ? serves.widened(sight!, to.sides, probe?.serves ?? 1) : undefined
        if (!sides) serves.forget()
        if (sight) serves.goes(sight)
        lists.choose(encoder, sides ? { ...to, sides } : to, to.slope * by, {
          hide,
          twice,
          // At rest too: it is chosen anew in each picture as long as there are leaves, so all have their turn.
          turns: probe?.turns ?? inTurn,
          moved,
          near: tells ? near : undefined,
          least: Math.max(worst.least, unseen ? soft : 0),
          rank: to.weight,
        })
        lists.shows?.by(to.hide)
        const { shows } = lists
        const at = frame,
          rank = to.weight ?? 1
        const remembers = tells && (alone || !kept)
        // Read once all of it has been chosen.
        const listen = (encoder: GPUCommandEncoder) => {
          const back = card.stock.buffer(
            (before ? 2 : 1) * tallySize + (shows ? 80 : 20) * most,
            COPY_DST | MAP_READ,
          )
          encoder.copyBufferToBuffer(lists.tally, 0, back, 0, tallySize)
          if (before) encoder.copyBufferToBuffer(before.tally, 0, back, tallySize, tallySize)
          const end = back.size - (shows ? 40 : 20) * most
          encoder.copyBufferToBuffer(
            lists.draws,
            0,
            back,
            shows ? end - lists.draws.size : end,
            lists.draws.size,
          )
          if (shows) encoder.copyBufferToBuffer(shows.to.draws, 0, back, end, 40 * most)
          card.after(() => answer(back, at, rank, by, twice))
          if (remembers) remember(encoder)
        }
        if (alone && to.passing) {
          views.clear()
          views.add(mine)
        }
        if (twice) shows!.after(listen)
        else listen(encoder)
        // What shows is found out ahead of the picture, but after this.
        if (shows) card.next()
      },
      /**
       * Whether this eye will be served by the last choice. Then nothing that stands for something
       * else, as a finer plant does for a simple one, should change before the next.
       */
      serves: (sight: Sight) => !!last && !!lists.shows?.last && holds(sight),
      /** The slots, for whatever draws. */
      slots: () => lists.picture(),
      draw: (group: number, keep = false) => lists.draw(group, keep, told.counts[group] / 3),
      /** Its draws, written down and repeated. `likely` names numbers that change with the camera. */
      again: (likely?: string[]) => (lists.again ??= card.repeats(likely, lists.shows)),
      /** What finds out which of its triangles show, if it was asked to. */
      shows: lists.shows,
      learn(from: Learnt) {
        lists.learn(from)
        // It has room now and is about to be chosen for, so it doesn't count as idle.
        lastFrame = frame
      },
      /** What another camera can begin with. */
      knows: (likely?: string[]): Learnt => ({
        again: (lists.again ??= card.repeats(likely, lists.shows)),
        slots: lists.picture(),
        need: lists.need,
      }),
      /** How many steps that the last picture lacked have still not come. */
      lacks: () => missing.size,
      /** Give back what it takes on the card. */
      end() {
        views.delete(mine)
        views.delete(earlier)
        card.after(() => past.destroy())
        lists.end()
        before?.end()
        waiting.delete(follow)
        idle.delete(giveBack)
      },
    }
  }
  // An answer has room for so many steps and no more, in no order. When a scene is cold there
  // are far more, so then only the roughest are asked for, as far as the last answer tells.
  function worstFirst() {
    const one = {
      least: 0,
      learn(got: Uint32Array<ArrayBuffer>, rank = 1) {
        const many = got[2]
        if (many <= asks) {
          // Down to the next ones, and at last to all of them.
          one.least = one.least > 2 && many ? one.least / 2 : 0
          return
        }
        const real = new Float32Array(got.buffer, got.byteOffset, got.length)
        const by = Float32Array.from({ length: asks }, (_, i) => real[header + most + 2 * i + 1] / rank)
        by.sort()
        one.least = by[Math.floor(asks * (1 - (0.8 * asks) / many))]
      },
    }
    return one
  }
  // Ask the store for what the card missed.
  function ask(got: Uint32Array<ArrayBuffer>, who: string) {
    const real = new Float32Array(got.buffer)
    for (let i = 0; i < Math.min(got[2], asks); i++) {
      const at = header + most + 2 * i
      const one = holder(got[at])
      store.ask(one.shape, got[at] - one.step, real[at + 1], who)
    }
  }
  // What was fetched ahead, and when it was asked for. Nobody uses it yet, so it
  // stays only as long as other things that nobody needs.
  let fetched: { at: number; bytes: number }[] = []
  /** The same, but what is missed most first, and no more than there is room for beside the rest. */
  function askAhead(got: Uint32Array<ArrayBuffer>) {
    fetched = fetched.filter((one) => one.at > clock - stays)
    let room = store.spare() - fetched.reduce((sum, { bytes }) => sum + bytes, 0)
    const real = new Float32Array(got.buffer)
    const by = (i: number) => real[header + most + 2 * i + 1]
    const order = Array.from({ length: Math.min(got[2], asks) }, (_, i) => i).sort(
      (a, b) => by(b) - by(a),
    )
    let bytes = 0
    for (const i of order) {
      if (room <= 0) break
      const step = got[header + most + 2 * i]
      const { shape, step: first } = holder(step)
      if (shape.state[step - first]) continue
      room -= shape.bytes[step - first]
      bytes += shape.bytes[step - first]
      store.ask(shape, step - first, by(i), 'ahead')
    }
    if (bytes) fetched.push({ at: clock, bytes })
  }
  /**
   * All that stands around the eye counts as needed, but only so many times coarser than what
   * is in view. Without that it is the first to go, and who turns round sees the simplest
   * shapes there are, which can be off by as much as they are large. What `ahead` fetches
   * beyond this is there only as long as nothing else wants its room.
   */
  const needsAround = (called: string): Needs => ({
    from: () => undefined,
    many: 0,
    floor: 1,
    called,
    around: true,
  })
  const round = {
    lists: undefined as ReturnType<typeof listsOf> | undefined,
    // What this round has found, and what the one before did, which counts until this is through.
    now: needsAround('around'),
    then: needsAround('around, before'),
    past: undefined as GPUBuffer | undefined,
    next: 0,
    eye: [NaN, 0, 0],
    pairs: 0,
    wide: 0,
    /** How often it was known what is needed when it began. */
    heard: 0,
    /** Pieces rougher than they should be, and those that would be plain to see. */
    found: 0,
    plain: 0,
    over: 0,
    worst: worstFirst(),
    /** Whether the last round found nothing too rough. */
    whole: false,
    /** The first of the last rounds that found nothing that would be plain to see. */
    clear: undefined as { wide: number; heard: number } | undefined,
    surrounds: false,
    rounds: 0,
  }
  let unseen = false
  // Whether a first turn of the eye would show nothing far too rough. Not before it is known how
  // fine it may be, which may take longer than a round.
  function surrounded() {
    const { clear } = round
    return (round.surrounds ||= !!clear && clear.wide <= store.wide && heard > clear.heard)
  }
  /**
   * Goes through a part of all copies at a time, then rests until the eye has moved by `far`. With
   * `later` what is in view goes first: this counts only so much.
   */
  function about(to: Look, { far = metre, later }: { far?: number; later?: number } = {}) {
    const rank = aside * (later ?? 1 / 2)
    if (!pairs.count) return
    const { now, then } = round
    const eye = Array.from(to.eye).slice(0, 3)
    const begins = !round.next
    if (begins) {
      const near = Math.hypot(...eye.map((n, i) => n - round.eye[i])) < far
      // What did not come, as other things were missed more, is asked for again.
      if (
        near &&
        round.pairs === pairs.count &&
        round.wide === store.wide &&
        (round.whole || frame - round.over < 8)
      )
        return
      round.rounds++
      Object.assign(round, { eye, pairs: pairs.count, wide: store.wide, heard, found: 0, plain: 0 })
    }
    frame++
    tell(to.shown, round)
    round.lists ??= listsOf(0.01)
    const { lists } = round
    lists.ready()
    const written = now.from(),
      needs = lists.needs()
    const encoder = card.encoder()
    if (begins || written !== needs) {
      then.many = 0
      if (now.many && written === needs) {
        if (!round.past || round.past.size < needs.size) {
          const old = round.past
          card.after(() => old?.destroy())
          round.past = make(needs.size, STORAGE | COPY_SRC | COPY_DST)
        }
        const { past } = round
        encoder.copyBufferToBuffer(needs, 0, past, 0, needs.size)
        Object.assign(then, { from: () => past, many: now.many, floor: now.floor })
      }
      encoder.clearBuffer(needs)
    }
    Object.assign(now, { from: () => needs, many: steps.count, floor: 1 })
    views.add(now)
    views.add(then)
    // The first rounds go through all at once. Nobody sees a picture that comes late yet, and
    // the page opens only after them. Where there is too little room they might never end.
    const part =
      surrounded() || round.rounds > 30
        ? Math.max(65536, 64 * Math.ceil(pairs.count / 1024))
        : pairs.count
    const end = Math.min(pairs.count, round.next + part)
    lists.choose(encoder, to, to.slope, {
      around: [round.next, end],
      // A round takes many frames, so it tells everything at once.
      near: store.wide,
      least: Math.max(round.worst.least, unseen ? coarse : 0),
      // What is in view goes first if both are about as rough.
      rank,
    })
    round.next = end < pairs.count ? end : 0
    const last = !round.next
    if (last) round.over = frame
    const back = card.stock.buffer(tallySize, COPY_DST | MAP_READ)
    encoder.copyBufferToBuffer(lists.tally, 0, back, 0, tallySize)
    card.after(() =>
      back.mapAsync(GPUMapMode.READ).then(
        () => {
          const got = new Uint32Array(back.getMappedRange())
          ask(got, 'around')
          round.worst.learn(got, rank)
          // Those on their way count as well.
          round.found += got[4]
          round.plain += got[5]
          back.unmap()
          card.stock.give(back)
          if (!last) return
          round.whole = !round.found && !round.worst.least
          const { wide, heard } = round
          if (round.plain) round.clear = undefined
          else if (round.clear?.wide !== wide) round.clear = { wide, heard }
        },
        () => {},
      ),
    )
  }
  let beyond: ReturnType<typeof listsOf> | undefined
  let next = 0,
    found = 0,
    // What had come when the eye was last somewhere new.
    sentBefore = 0,
    // Whether not all of it could be asked for.
    again = false,
    rested: { eye: number[]; version: number; forgotten: number } | undefined
  /**
   * Fetch what the eye would need if it turned, or stepped out from behind something. Goes
   * through a part of all copies at a time, then rests until the eye has moved by `far`.
   */
  function ahead(to: Look, far = metre) {
    const eye = Array.from(to.eye).slice(0, 3)
    if (next === 0) {
      if (
        !again &&
        rested?.version === pairs.count &&
        rested.forgotten === store.forgotten &&
        Math.hypot(...eye.map((n, i) => n - rested!.eye[i])) < far
      )
        return
      const moved = !rested || Math.hypot(...eye.map((n, i) => n - rested!.eye[i])) >= far
      if (moved) sentBefore = store.sent
      // More than there is room for would only push out what came just before, for ever.
      else if (store.sent - sentBefore > store.spare()) return
      rested = {
        eye: moved ? eye : rested!.eye,
        version: pairs.count,
        forgotten: store.forgotten,
      }
      again = false
      found = 0
    }
    if (!pairs.count) return
    frame++
    tell(to.shown, ahead)
    beyond ??= listsOf(0.01)
    beyond.ready()
    const end = Math.min(pairs.count, next + Math.max(65536, Math.ceil(pairs.count / 16 / 64) * 64))
    const encoder = card.encoder()
    beyond.choose(encoder, to, to.slope, { around: [next, end], rank: 0.1 })
    next = end < pairs.count ? end : 0
    const last = !next
    const back = card.stock.buffer(tallySize, COPY_DST | MAP_READ)
    encoder.copyBufferToBuffer(beyond.tally, 0, back, 0, tallySize)
    card.after(() =>
      back.mapAsync(GPUMapMode.READ).then(
        () => {
          const got = new Uint32Array(back.getMappedRange())
          if (probe?.forgets) ask(got, 'ahead')
          else askAhead(got)
          found = Math.max(found, got[2])
          back.unmap()
          card.stock.give(back)
          // Not all of it could be asked for at once.
          if (last && found > asks) again = true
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
  // Who needs how much, counted only once somebody wants to know.
  let telling = false,
    askers: { called: string; bytes: number; alone: number; above: number[] }[] = []
  let asked = 0
  // Learn from the card what the views need: each as it was chosen last, all at one moment.
  let heard = 0,
    // The time of the last answer (needs.ts), and when that was by the page's own.
    clock = 0,
    toldAt = 0,
    // The frame of the last leap of the eye.
    leaptAt = 0,
    // The frame that the last answer was about. Whether what came later is needed is not known.
    asOf = 0
  type Needs = {
    from: () => GPUBuffer | undefined
    many: number
    floor: number
    called: string
    around?: boolean
    yields?: boolean
  }
  const views = new Set<Needs>()
  // Views that are kept once they are drawn, each with what gives its room back.
  const idle = new Set<() => void>()
  // Whether only what is chosen in passing counts, and each part of it for itself.
  let alone = false
  const none = () => new Float64Array(notches + 1)
  let wants: Wants = { above: none(), floor: 1, around: none() }
  // Whether an answer is on its way.
  let reading = false
  function remember(encoder: GPUCommandEncoder) {
    asked = frame
    const told = [...views].filter((one) => one.many)
    let size = 0
    const lists = told.map(({ many, around, yields }) => ({
      around: !!around,
      yields,
      at: (size += many) - many,
      many,
    }))
    if (!size) return
    const back = card.stock.buffer(roomy(4 * size), COPY_DST | MAP_READ)
    told.forEach(({ from, many }, i) =>
      encoder.copyBufferToBuffer(from()!, 0, back, 4 * lists[i].at, 4 * many),
    )
    const at = frame,
      floor = Math.max(...told.map(({ floor }) => floor))
    reading = true
    async function learn() {
      await back.mapAsync(GPUMapMode.READ)
      const time = performance.now()
      clock = tick(clock, time - toldAt)
      toldAt = time
      const got = new Float32Array(back.getMappedRange(0, 4 * size).slice(0))
      back.unmap()
      card.stock.give(back)
      const counted = await counting.count({
        got,
        lists,
        strain: store.strain,
        wide: store.wide,
        now: clock,
        telling,
      })
      needed.set(counted.needed)
      surrounds.set(counted.surrounds)
      lately = counted.lately
      wants = { above: counted.above, around: counted.around, floor, passes: counted.passes }
      if (telling) askers = counted.views.map((view, i) => ({ called: told[i].called, ...view }))
      asOf = at
      heard++
      reading = false
    }
    // Nothing comes any more once the card is lost.
    card.after(() => learn().catch(() => {}))
  }
  return {
    /**
     * Have copies drawn together from now on. Tells the number of the group. If it is
     * `opaque` it may hide others: nothing shines through it, its shader leaves every
     * vertex where the shape has it, and a vertex begins with that place in three floats.
     * With `still`, triangles that make no dot are left out, unless the shader moves them.
     */
    add(some: Stood[], opaque = false, still?: Still) {
      if (groups === most) throw Error('More groups than there is room for')
      const group = groups++
      begins[group] = 0
      begins[group] = this.join(group, some, opaque, still)
      return group
    },
    /** More copies for a group, which has to be as `opaque` and as `still` as it was. Tells their first place in it. */
    join(group: number, some: Stood[], opaque = false, still?: Still) {
      stale++
      solid[group] = opaque
      facing[group] = !still?.closed || still.moves ? 'both' : still.mirrored ? 'mirrored' : 'front'
      const all = still
        ? { float: 1, whole: 2, short: 3 }[still.place] +
          (still.closed ? 4 : 0) +
          (still.mirrored ? 8 : 0)
        : 0
      let many = 0
      for (const one of some) many += one.many
      const { at, real, whole } = copies.add(
        many,
        some.some(({ travels }) => travels),
      )
      let chunksOf = 0
      const about = some.map(({ shape }) => known.get(shape) ?? learn(shape))
      some.forEach(({ bends }, k) => bends && bend(about[k], bends))
      // Which of them each copy is one of.
      const of = new Uint32Array(many),
        sizes = new Float32Array(many)
      let i = 0
      some.forEach(({ moves, data, from, step, many, base, massed, item, travels }, k) => {
        const one = about[k]
        if (massed && !still?.closed) loose = true
        const place: Stand = travels
          ? { from: at + i, step: 1, many, most: 0, travels }
          : { from, step, many, most: 0 }
        one.stands.push(place)
        const far = still?.moves ? Math.ceil((moves ?? 0) * carries) : 0
        const how = !still?.moves ? all : far > 0 && far < 4096 ? (all & 3) | (far << 4) : 0
        if (!one.how && how) {
          one.how = how & 3
          one.shape.place.forEach((at, i) => at >= 0 && toBox.push([one, i]))
        }
        chunksOf += many * one.many
        const first = (group | (how << 16)) >>> 0
        const second =
          (item | (opaque ? 0x80000000 : 0) | (massed && !still?.closed ? 0 : 0x40000000)) >>> 0
        for (let c = 0; c < many; c++, i++) {
          const n = 16 * i,
            row = from + c * step
          const size = stretchOf(data, row)
          place.most = Math.max(place.most, size)
          for (let k = 0; k < 12; k++) real[n + k] = data[row + k]
          real[n + 12] = size
          real[n + 13] = base < 0 ? base - (c * step) / 4 : base + (c * step) / 4
          whole[n + 14] = first
          whole[n + 15] = second
          sizes[i] = Math.log2(size || 1)
          of[i] = k
        }
      })
      const { at: pair, whole: list } = pairs.add(chunksOf)
      ranges.lay(
        { copy: at, pair },
        sizes,
        (i) => about[of[i]],
        (i, k, to) => {
          list[2 * to] = at + i
          list[2 * to + 1] = about[of[i]].chunks + k
        },
      )
      return at - begins[group]
    },
    /**
     * Copies of a group, from the `n`th on as they were added, stand elsewhere from now on.
     * `places` holds a matrix for each. Those that follow up to `room` are not there.
     */
    move(group: number, n: number, places: ArrayLike<number>, many = 1, room = many) {
      const first = begins[group] + n
      const block = copies.holds(first)
      if (!block) throw Error('Copies move that were not said to')
      const { real } = block,
        start = first - block.at
      // Most of what may move stands still.
      let moved = false,
        far = 0
      const set = (at: number, value: number) => {
        if (real[at] === Math.fround(value)) return
        far = Math.max(far, Math.abs(real[at] - value))
        real[at] = value
        moved = true
      }
      for (let i = 0; i < room; i++) {
        const from = 16 * i,
          to = 16 * (start + i)
        const was = real[to + 12]
        let most = 0
        if (i < many) {
          for (let r = 0; r < 3; r++)
            for (let c = 0; c < 4; c++) set(to + 4 * r + c, places[from + 4 * c + r])
          for (let c = from; c < from + 12; c += 4)
            most = Math.max(most, places[c] ** 2 + places[c + 1] ** 2 + places[c + 2] ** 2)
        }
        // A copy without a size is not there.
        set(to + 12, Math.sqrt(most))
        if (moved) {
          copies.change(block, first + i, 1)
          ranges.moved(first + i)
          if (!was !== !most || far > leap * metre) stale++
        }
        moved = false
        far = 0
      }
    },
    view,
    /**
     * Tells the ball of each step that has come since this was last asked, for all copies that were more
     * than `plainly` times too rough without it for an eye there. `table` is the one they were given in,
     * as it is by now. What came after the choice `chosen` shows only with the next one, and is told then.
     */
    arrived(
      chosen: number,
      table: ArrayLike<number>,
      eye: ArrayLike<number>,
      slope: number,
      tell: (x: number, y: number, z: number, reach: number) => void,
    ) {
      let looks = mostLooks
      const now = landed.filter(({ at }) => at < chosen)
      landed = landed.filter(({ at }) => at >= chosen)
      for (const { one, s } of now) {
        const { step, stands } = one
        const at = 8 * (step + s)
        const ball = steps.real().subarray(at, at + 5)
        for (const place of stands) {
          if (looks <= 0) return
          looks -= place.many
          const block = place.travels ? copies.holds(place.from) : undefined
          if (!place.travels) missed(ball, table, place, eye, plainly * slope, tell, closest * metre)
          else if (block) {
            const from = 16 * (place.from - block.at)
            let most = 0
            for (let i = 0; i < place.many; i++) most = Math.max(most, block.real[from + 16 * i + 12])
            const now = { ...place, from, step: 16, most, sized: true }
            missed(ball, block.real, now, eye, plainly * slope, tell, closest * metre)
          }
        }
      }
    },
    /** Something was taken out, so nothing that was chosen before may be drawn. */
    lost: () => void stale++,
    /**
     * From now on only what is chosen in passing keeps its shapes, each part for itself. Without
     * that they never get room that anyone else has asked for, and wait for it for ever.
     */
    onlyParts() {
      alone = true
    },
    about,
    surrounded,
    without,
    /**
     * Whether nobody sees the pictures yet. Until then only what the scene can't be shown
     * without is asked for, so that this comes sooner.
     */
    unseen(so: boolean) {
      unseen = so
      // What was enough until now may not be any more.
      round.whole = false
    },
    ahead,
    /** How much there is on the card. */
    /**
     * For each view the bytes of all that it needs at its own fineness, and of what nobody
     * else needs. Without what those shapes stand on. Counted from the first call on.
     */
    askers() {
      telling = true
      return askers
    },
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
