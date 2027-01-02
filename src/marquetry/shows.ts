// Finds out which triangles show at all, so that only those are drawn with their finish.
// Working out where a corner of a leaf stands and what it passes on costs the card several
// times more than the bare triangle, and most leaves are behind others or fall between the
// points of the picture. So everything is first drawn bare: where it stands and which
// triangle it is. What is left in that picture at any point shows. Those triangles, and no
// others, are then drawn as always, by the same programs. If the two ever disagree about
// which of two is nearer, both are at most a hair apart, and one of them is there.

import type { Bench } from './ahead.ts'
import { own } from './lists.ts'
import { onePass } from './onePass.ts'
import { looseOrder } from './loosely.ts'
import { pairOf, pairOrder } from './pairs.ts'
import { programsOn, type Program } from './programs.ts'
import { inTurn, past, placeOf, rowsFor, rowWords } from './recalled.ts'
import type { Stock } from './stock.ts'
import { probe } from './switches.ts'

const most = 1024
const block = 512

/**
 * What the eye may see is listed in blocks of so many corners. One number stands for a block: the
 * slot of a piece, and in the last few bits which block of it. The bare draw looks up the corners
 * itself. To write down each of them took the card longer than many a finish, and 4 bytes a
 * corner that nearly nobody reads: of all these triangles only one in forty shows.
 */
export const blockOf = 6,
  blockBits = 9
/** So many blocks are drawn with one list of numbers, so that corners are shared, see pairs.ts. */
export const inOneGo = 512
/** So many blocks can be named in a picture. That is 67 million triangles. */
export const mostBlocks = 2 ** 25

const shared = /* wgsl */ `
@group(0) @binding(0) var<storage,read> draws:array<u32>;
@group(0) @binding(1) var<storage,read_write> sums:array<u32>;
@group(0) @binding(2) var<storage,read_write> args:array<u32>;`
// Puts in place of each number the sum of those before it, and tells the sum of all. The numbers are
// kept near by, as a loop that waits for the card's far memory at every step takes it half a
// millisecond.
const lanes = 256
const adding = /* wgsl */ `
var<workgroup> own_:array<u32,${2 * most}>;
var<workgroup> all_:u32;
fn addUp(k:u32)->u32{
  workgroupBarrier();
  if(k==0u){
    var at=0u;
    for(var g=0u;g<${2 * most}u;g++){let n=own_[g];own_[g]=at;at+=n;}
    all_=at;
  }
  return workgroupUniformLoad(&all_);
}`
// How many stretches of triangles there are in each group that is listed in blocks.
const planning = /* wgsl */ `${shared}
@group(0) @binding(3) var<storage,read_write> less:array<u32>;
${adding}
@compute @workgroup_size(${lanes}) fn main(@builtin(local_invocation_index) k:u32){
  for(var g=k;g<${2 * most}u;g+=${lanes}u){
    own_[g]=select(0u,(draws[5u*g]/3u+${block - 1}u)/${block}u,draws[5u*g+4u]>0u);
    less[5u*g]=0u;less[5u*g+1u]=1u;less[5u*g+2u]=0u;less[5u*g+3u]=0u;less[5u*g+4u]=0u;
  }
  let at=addUp(k);
  for(var g=k;g<${2 * most}u;g+=${lanes}u){sums[g]=own_[g];}
  if(k>0u){return;}
  sums[${2 * most}u]=at;
  args[0]=min(at,1024u);args[1]=(at+1023u)/1024u;args[2]=1u;
}`
// Once it is known how many of each group show, one after the other gets its place.
const placing = /* wgsl */ `
@group(0) @binding(0) var<storage,read_write> less:array<u32>;
${adding}
@compute @workgroup_size(${lanes}) fn main(@builtin(local_invocation_index) k:u32){
  for(var g=k;g<${2 * most}u;g+=${lanes}u){own_[g]=less[5u*g];}
  addUp(k);
  for(var g=k;g<${2 * most}u;g+=${lanes}u){less[5u*g]=0u;less[5u*g+2u]=own_[g];}
}`
// A triangle that fills four dots side by side is wide. Any other touches more blocks of dots
// than it is worth, and may be finished at its corners (corners.ts), unless it is long. Which are
// wide stands in the second half of the bits.
const marking = (samples: number) => /* wgsl */ `
@group(0) @binding(0) var names:${samples > 1 ? 'texture_multisampled_2d<u32>' : 'texture_2d<u32>'};
@group(0) @binding(1) var<storage,read_write> bits:array<atomic<u32>>;
fn nameAt(at:vec2u,s:u32)->u32{
  if(any(at>=textureDimensions(names))){return 0u;}
  let two=textureLoad(names,at,${samples > 1 ? 's' : '0'}).xy;
  return two.x|(two.y<<16u);
}
// Whether it goes on for three dots in any direction. Light and shade change along an edge as long as
// that, which its few corners know nothing of.
fn reaches(at:vec2u,name:u32)->bool{
  for(var i=0u;i<3u;i++){
    if(nameAt(at+vec2u(2u,i),0u)==name||nameAt(at+vec2u(2u,0u)-vec2u(0u,i),0u)==name){return true;}
    if(i<2u&&(nameAt(at+vec2u(i,2u),0u)==name||nameAt(at+vec2u(0u,2u)-vec2u(i,0u),0u)==name)){return true;}
  }
  return false;
}
// One narrower than a dot fills none, however long it is. So those that go from one edge of a tile of
// eight by eight dots to the edge across are told as well. Most leaves and blades are shorter, and
// they are what is worth finishing at corners. Two that want the same place here are no harm: a long
// one has other tiles.
var<workgroup> west:array<atomic<u32>,256>;
var<workgroup> north:array<atomic<u32>,256>;
fn cell(name:u32)->u32{return (name*2654435769u)>>24u;}
fn widen(name:u32){
  let word=((name-1u)>>5u)+arrayLength(&bits)/2u;let bit=1u<<((name-1u)&31u);
  if((atomicLoad(&bits[word])&bit)==0u){atomicOr(&bits[word],bit);}
}
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) at:vec3u,@builtin(local_invocation_id) here:vec3u){
  var last=0u;var other=false;
  var all_:array<u32,${samples}>;
  for(var s=0u;s<${samples}u;s++){
    let name=nameAt(at.xy,s);
    other=other||(s>0u&&name!=last);
    if(name==0u||name==last){continue;}
    last=name;all_[s]=name;
    if(here.x==0u){atomicStore(&west[cell(name)],name);}
    if(here.y==0u){atomicStore(&north[cell(name)],name);}
    let word=(name-1u)>>5u;let bit=1u<<((name-1u)&31u);
    if((atomicLoad(&bits[word])&bit)==0u){atomicOr(&bits[word],bit);}
  }
  workgroupBarrier();
  if(any(here.xy==vec2u(7u))){
    for(var s=0u;s<${samples}u;s++){
      let name=all_[s];
      if(name==0u){continue;}
      let place=cell(name);
      if((here.x==7u&&atomicLoad(&west[place])==name)||(here.y==7u&&atomicLoad(&north[place])==name)){widen(name);}
    }
  }
  if(last==0u||other){return;}
  let word=((last-1u)>>5u)+arrayLength(&bits)/2u;let bit=1u<<((last-1u)&31u);
  if((atomicLoad(&bits[word])&bit)!=0u){return;}
  if((nameAt(at.xy+vec2u(1u,0u),0u)==last&&nameAt(at.xy+vec2u(0u,1u),0u)==last&&nameAt(at.xy+1u,0u)==last)||reaches(at.xy,last)){
    widen(last);
  }
}`
// The kept ones of each group lie one after the other in a list that is only as long as it
// has to be. So they are counted first, and `placing` gives each group its room. A group that can
// be finished at its corners has a second list, for all that is not wide.
const gathering = /* wgsl */ `${shared.replace('read_write> sums', 'read> sums').replace('read_write> args', 'read> bits')}
@group(0) @binding(3) var<storage,read_write> less:array<atomic<u32>>;
@group(0) @binding(4) var<storage,read> list:array<u32>;
@group(0) @binding(5) var<storage,read_write> out:array<u32>;
@group(0) @binding(6) var slots:texture_2d<f32>;
@group(0) @binding(7) var held:texture_2d<u32>;
// The pieces that are drawn, and what of each showed lately (recalled.ts).
@group(0) @binding(8) var<storage,read> seen:array<vec4u>;
@group(0) @binding(9) var<storage,read_write> rows:array<atomic<u32>>;
var<workgroup> kept:array<atomic<u32>,${block / 16}>;
// The first triangle, how many, and the group.
var<workgroup> given:vec4u;
var<workgroup> begin:vec2u;
fn cornerOf(i:u32)->u32{
  let entry=list[i/${blockOf}u];
  let slot=entry>>${blockBits}u;
  let where_=textureLoad(slots,vec2u(slot&1023u,slot>>10u),0);
  let c=(entry&${2 ** blockBits - 1}u)*${blockOf}u+i%${blockOf}u;
  let at=4u*u32(where_.y)+u32(where_.z)+(c>>3u);
  let wide=textureDimensions(held).x;
  return (slot<<${own}u)|((textureLoad(held,vec2u(at%wide,at/wide),0)[(c>>1u)&3u]>>(16u*(c&1u)))&65535u);
}
fn count(k:u32,at:vec3u)->vec2u{
  if(k==0u){
    let b=at.x+at.y*1024u;
    if(b<sums[${2 * most}u]){
      var lo=0u;var hi=${2 * most - 1}u;
      while(lo<hi){let mid=(lo+hi+1u)>>1u;if(sums[mid]<=b){lo=mid;}else{hi=mid-1u;}}
      let from_=(b-sums[lo])*${block}u;
      given=vec4u(draws[5u*lo+2u]/3u+from_,min(draws[5u*lo]/3u-from_,${block}u),lo%${most}u,0u);
    }
  }
  let task=workgroupUniformLoad(&given);
  let two=((sums[${2 * most + 1}u+(task.z>>5u)]>>(task.z&31u))&1u)>0u;
  for(var t=k;t<task.y;t+=64u){
    let i=task.x+t;
    if(((bits[i>>5u]>>(i&31u))&1u)==0u){continue;}
    let small=two&&((bits[(i>>5u)+arrayLength(&bits)/2u]>>(i&31u))&1u)==0u;
    atomicOr(&kept[(t>>5u)+select(0u,${block / 32}u,small)],1u<<(t&31u));
  }
  workgroupBarrier();
  var n=vec2u(0u);
  if(k==0u){for(var i=0u;i<${block / 16}u;i++){n[i/${block / 32}u]+=3u*countOneBits(atomicLoad(&kept[i]));}}
  return n;
}
@compute @workgroup_size(64) fn some(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) at:vec3u){
  let n=count(k,at);
  for(var h=0u;h<2u;h++){if(n[h]>0u){atomicAdd(&less[5u*(given.z+h*${most}u)],n[h]);}}
}
fn recallAll(k:u32,task:vec4u){
  for(var t=k;t<task.y;t+=64u){
    let i=task.x+t;
    if(((bits[i>>5u]>>(i&31u))&1u)==0u){continue;}
    // Two triangles are one block, and count once.
    if((i&1u)>0u&&((bits[i>>5u]>>(i&30u))&1u)>0u){continue;}
    let entry=list[i/${blockOf / 3}u];
    let its=seen[entry>>${blockBits}u].w;
    let nth=(its&${placeOf.mask}u)>>${placeOf.from}u;
    if(nth==0u){continue;}
    let row=${rowWords}u*(nth-1u);
    let b=entry&${2 ** blockBits - 1}u;
    let word=row+${rowsFor.head}u+(b>>5u);let bit=1u<<(b&31u);
    var had=atomicLoad(&rows[word]);
    if((had&bit)==0u){atomicOr(&rows[word],bit);}
    if((its&${placeOf.some}u)>0u){continue;}
    // Drawn whole: how many showed, and how many of those nobody knew of.
    let older=((had|atomicLoad(&rows[word+${rowsFor.words}u]))&bit)>0u;
    atomicAdd(&rows[row+4u],select(65537u,1u,older));
  }
}
@compute @workgroup_size(64) fn main(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) at:vec3u){
  let n=count(k,at);
  recallAll(k,workgroupUniformLoad(&given));
  if(k==0u){
    for(var h=0u;h<2u;h++){
      begin[h]=0xffffffffu;
      let g=given.z+h*${most}u;
      if(n[h]>0u){
        let to=atomicLoad(&less[5u*g+2u])+atomicAdd(&less[5u*g],n[h]);
        if(to+n[h]<=arrayLength(&out)){begin[h]=to;}
      }
    }
  }
  let first=workgroupUniformLoad(&begin);
  let task=workgroupUniformLoad(&given);
  if(all(first==vec2u(0xffffffffu))){return;}
  for(var h=0u;h<2u;h++){if(first[h]==0xffffffffu){continue;}let from_=h*${block / 32}u;for(var t=k;t<task.y;t+=64u){
    let word=atomicLoad(&kept[from_+(t>>5u)]);let bit=1u<<(t&31u);
    if((word&bit)==0u){continue;}
    var n=countOneBits(word&(bit-1u));
    for(var i=0u;i<(t>>5u);i++){n+=countOneBits(atomicLoad(&kept[from_+i]));}
    for(var i=0u;i<3u;i++){out[first[h]+3u*n+i]=cornerOf(3u*(task.x+t)+i);}
  }}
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

// So many corners the draws made one by one get room for. A large scene has places that need many times
// what the first one does, and room made there would hold up the first picture of whoever arrives.
const large = 1 << 20,
  roomy = 1 << 25
const roomFor = (corners: number) => Math.max(Math.ceil(1.25 * corners), corners > large ? roomy : 0)
/** So many draws that are made one by one in one picture, and so many of their triangles. */
export const mostAlone = 512,
  mostTheirs = 16e6

type Eye = { view: ArrayLike<number>; projection: ArrayLike<number> }
/**
 * Whether one could see past something at a ball, going by such a picture and the eye it was
 * drawn for. A few looks cover any ball, as each step holds the farthest of four of the last.
 * What stood outside that picture was not seen in it.
 */
export const seesPast = /* wgsl */ `
fn seesPast(at:vec3f,r:f32,eye:mat4x4f,lens:vec4f,size:vec2f,nearest:f32,far_:texture_2d<f32>)->bool{
  let v=eye*vec4f(at,1.);
  let far=-v.z+r;
  let near=-v.z-r;
  if(far<=0.){return false;}
  if(near<=nearest){return true;}
  let a=(min((v.xy-r)/near,(v.xy-r)/far)*lens.xy-lens.zw)*.5+.5;
  let b=(max((v.xy+r)/near,(v.xy+r)/far)*lens.xy-lens.zw)*.5+.5;
  return seesIn(a,b,near,size,far_,3.);
}
// The same for a part of the picture and whatever begins there at this distance. The more
// looks across, the finer the step of the picture that is looked at.
fn seesIn(a:vec2f,b:vec2f,near:f32,size:vec2f,far_:texture_2d<f32>,looks:f32)->bool{
  if(any(a>=vec2f(1.))||any(b<=vec2f(0.))){return false;}
  let from_=clamp(a*size,vec2f(0.),size-1.);
  let to=clamp(b*size,vec2f(0.),size-1.);
  let level=u32(max(0.,ceil(log2(max(to.x-from_.x,to.y-from_.y)/looks))));
  if(level>=textureNumLevels(far_)){return true;}
  let begin=vec2u(from_)>>vec2u(level);let end=vec2u(to)>>vec2u(level);
  for(var y=begin.y;y<=end.y;y++){for(var x=begin.x;x<=end.x;x++){
    if(textureLoad(far_,vec2u(x,y),level).x>=near*.999){return true;}
  }}
  return false;
}`
/** How large a picture of names is for what fills so much of a picture: its size changes only now and then. */
export const roomOf = (all: number[], drawn: number[]) =>
  drawn.every((n, i) => n === all[i]) ? all : drawn.map((n) => 256 * Math.ceil(n / 256))
/** Where an eye stands, from its view. */
const whereOf = (m: ArrayLike<number>) =>
  [0, 1, 2].map((k) => -(m[4 * k] * m[12] + m[4 * k + 1] * m[13] + m[4 * k + 2] * m[14]))
/** The numbers of an eye that `seesPast` takes: its view, lens, size and nearest distance. */
export const pastOf = ({ view, projection: p }: Eye, size: number[]) => [
  ...Array.from(view),
  ...[p[0], p[5], p[8], p[9], ...size, p[14] / (p[10] - 1)],
]

// Some copies are many equal things in one: a bunch of leaves, its triangles leaf by leaf. Of a crown
// in full leaf three leaves in ten show, and the others can't be proven hidden before they are
// drawn. So while the eye moves such a copy is drawn in parts, only those that showed lately.
/** Into so many parts a copy is taken apart, and where the number of the part begins. */
export const partsOf = 16
// A part shows or doesn't, and what showed longer ago seldom does again.
const partSpan = 6
const copyBits = 28,
  allParts = 2 ** partsOf - 1
// Which ball a copy has.
const ballAt = /* wgsl */ `
fn ballAt(copy:u32)->u32{
  if(its[3].z==0u){return copy;}
  let v=u32(which[its[3].x+copy*its[3].y]);
  let page=v>>its[3].z;
  return u32(balls[page>>2u][page&3u])+(v&((1u<<its[3].z)-1u));
}`
// Copies that tell the ball they stay in are looked at before their triangles are drawn, twice.
// First those are drawn that would have shown in the last picture. Then the others are held
// against what this picture has by now, and drawn if anything of their ball could be seen. So
// what is left out is hidden in this very picture, however the eye or the scene moved.
const sifting = /* wgsl */ `
struct Eye{view:mat4x4f,lens:vec4f,size:vec2f,near:f32,moved:f32,nth:u32,turns:u32,turned:f32,};
@group(0) @binding(0) var<uniform> its:array<vec4u,4>;
@group(0) @binding(1) var<storage,read> balls:array<vec4f>;
// For each draw the copies of the first go, those left for the second, and those of the second.
@group(0) @binding(2) var<storage,read_write> kept:array<u32>;
@group(0) @binding(3) var<storage,read_write> args:array<atomic<u32>>;
@group(0) @binding(4) var<uniform> eye:Eye;
@group(0) @binding(5) var far_:texture_2d<f32>;
// For balls in pages (balls.ts) a number of each copy: the first of them, how many further the
// next one lies, and how many of its bits say the place in the page. None for a ball each.
@group(0) @binding(6) var<storage,read> which:array<f32>;
${seesPast}
// Of what a ball holds: a bit for each part that showed in these pictures, and above them those of
// the pictures before; then the last picture in which it was looked at.
@group(0) @binding(7) var<storage,read_write> lately:array<u32>;
${ballAt}
fn stoodInside(v:vec3f,r:f32)->bool{
  let near=-v.z-r;let far=-v.z+r;
  if(near<=eye.near){return false;}
  let lo=min((v.xy-r)/near,(v.xy-r)/far)*eye.lens.xy-eye.lens.zw;
  let hi=max((v.xy+r)/near,(v.xy+r)/far)*eye.lens.xy-eye.lens.zw;
  return all(lo>=vec2f(-1.))&&all(hi<=vec2f(1.));
}
// Which parts of a copy are drawn while the eye moves: those that showed lately, and now and then
// all. The same rules as for pieces (recalled.ts).
fn partsOf(which_:u32,ball:vec4f)->u32{
  let row=2u*which_;
  let before=lately[row+1u];
  let known=before+1u==eye.nth;
  lately[row+1u]=eye.nth;
  var some=select(0u,lately[row],known);
  if(eye.nth/${partSpan}u!=before/${partSpan}u){some=some<<16u;}
  lately[row]=some;
  let v=(eye.view*vec4f(ball.xyz,1.)).xyz;
  let away=max(length(v),1e-9);
  // What stands near comes out from behind others by many dots in a picture, and would lack for all of
  // them, so its turn comes sooner. So does that of what comes in at the edge, also as the eye
  // turns. The size told is half as many dots, and the lens counts from the middle.
  let inside=stoodInside(v,ball.w);
  let passes=(eye.moved/away+select(eye.turned,0.,inside))*eye.lens.y*eye.size.y;
  let every=clamp(u32(select(4.,8.,inside)/max(passes,1e-9)),1u,eye.turns);
  if(!known||(which_*0x9e3779b1u+eye.nth)%every==0u||eye.moved>${past}*away){return ${allParts}u;}
  return (some|(some>>16u))&${allParts}u;
}
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) at:vec3u){
  let i=its[1].w;let copies=its[0].z;
  let second=its[2].y>1u;
  let rest=${10 * mostAlone}u+i;
  var copy=at.x;
  if(second){
    if(copy>=atomicLoad(&args[rest])){return;}
    copy=kept[its[2].z+copy];
  } else if(copy>=copies){return;}
  let which_=ballAt(copy);
  let ball=balls[which_];
  if(seesPast(ball.xyz,ball.w,eye.view,eye.lens,eye.size,eye.near,far_)){
    let count=5u*i+select(1u,${5 * mostAlone + 1}u,second);
    if(its[3].w>0u){
      var some=partsOf(which_,ball);
      var to=its[2].x+atomicAdd(&args[count],countOneBits(some));
      for(;some>0u;some&=some-1u){kept[to]=copy|(firstTrailingBit(some)<<${copyBits}u);to++;}
      return;
    }
    kept[its[2].x+atomicAdd(&args[count],1u)]=copy;
  } else if(!second){kept[its[2].z+atomicAdd(&args[rest],1u)]=copy;}
}`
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
const picking = (tells: boolean) => /* wgsl */ `
// The number of its first triangle, triangles in a copy, copies, bits for the vertex and above them whether
// its small triangles are drawn apart, finished at their corners (corners.ts); bytes for
// a corner in its own list or 0, where that list begins, where to write, and which draw it is.
@group(0) @binding(0) var<uniform> its:array<vec4u,4>;
@group(0) @binding(1) var<storage,read> bits:array<u32>;
@group(0) @binding(2) var<storage,read> list:array<u32>;
@group(0) @binding(3) var<storage,read_write> out:array<u32>;
@group(0) @binding(4) var<storage,read_write> draws:array<atomic<u32>>;
${
  tells
    ? `@group(0) @binding(5) var<storage,read> balls:array<vec4f>;
@group(0) @binding(6) var<storage,read> which:array<f32>;
@group(0) @binding(7) var<storage,read_write> lately:array<atomic<u32>>;${ballAt}`
    : ''
}
// First those that are drawn as always, then the small ones.
var<workgroup> kept:array<u32,${block / 16}>;
var<workgroup> begin:vec4u;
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
    var n=vec2u(0u);
    for(var w=0u;w<${block / 32}u;w++){
      let at_=(its[0].x+first)/32u+w;
      let word=select(0u,bits[at_],first+32u*w<many);
      let small=select(0u,word&~bits[at_+arrayLength(&bits)/2u],its[0].w>255u);
      kept[w]=word&~small;kept[w+${block / 32}u]=small;
      n+=3u*vec2u(countOneBits(word&~small),countOneBits(small));
    }
    begin=vec4u(n,0u,0u);
    if(n.x>0u){begin.z=its[1].z+atomicAdd(&draws[5u*its[1].w],n.x);}
    // The small ones fill the room of this draw from its end.
    if(n.y>0u){
      let g=5u*(its[1].w+${mostAlone}u);
      atomicAdd(&draws[g],n.y);
      begin.w=atomicSub(&draws[g+2u],n.y)-n.y;
    }
  }
  let to=workgroupUniformLoad(&begin);
  for(var h=0u;h<2u;h++){if(to[h]==0u){continue;}let from_=h*${block / 32}u;for(var t=k;t<${block}u;t+=64u){
    let word=kept[from_+(t>>5u)];let bit=1u<<(t&31u);
    if((word&bit)==0u){continue;}
    var n=countOneBits(word&(bit-1u));
    for(var i=0u;i<(t>>5u);i++){n+=countOneBits(kept[from_+i]);}
    let i=first+t;let one=i/its[0].y;let t3=3u*(i%its[0].y);
    for(var c=0u;c<3u;c++){out[to[h+2u]+3u*n+c]=(one<<(its[0].w&255u))|corner(t3+c);}${
      tells
        ? `
    let row=2u*ballAt(one);let part=1u<<((i%its[0].y)/(its[3].w&65535u));
    if((atomicLoad(&lately[row])&part)==0u){atomicOr(&lately[row],part);}`
        : ''
    }
  }}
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
  /** Whether its small triangles are drawn apart, finished at their corners. */
  split?: boolean
  /** A ball around each copy in the world, if that is known: a centre and how far it reaches. */
  balls?: { gpu: GPUBuffer; by?: { gpu: GPUBuffer; first: number; step: number; bits: number } }
  /** The same corners in an order that lets triangles share them, see shared.ts. */
  shared?: { order: GPUBuffer; told: GPUBuffer; part?: number }
}
/** What is chosen: its blocks, the draws of its groups, its slots, and the pieces they hold. */
export type List = {
  index: GPUBuffer
  draws: GPUBuffer
  /** The same draws, for the numbers in `inOneGo` blocks. */
  goes: GPUBuffer
  slots: GPUTexture
  held: GPUTexture
  /** Its pieces, and what of each showed lately, see recalled.ts. */
  seen: GPUBuffer
  rows: GPUBuffer
}
const once = <T>(make: () => T) => {
  let made: T | undefined
  return () => (made ??= make())
}
/** Its programs, by what they do, for `programsOn`. */
export function programs() {
  const kind = (type: GPUBufferBindingType, binding: number): GPUBindGroupLayoutEntry => ({
    binding,
    visibility: GPUShaderStage.COMPUTE,
    buffer: { type, hasDynamicOffset: !binding },
  })
  const texture: GPUTextureBindingLayout = { sampleType: 'unfilterable-float' }
  const picks = [
    { ...kind('uniform', 0), buffer: { hasDynamicOffset: true, minBindingSize: 64 } },
    kind('read-only-storage', 1),
    kind('read-only-storage', 2),
    kind('storage', 3),
    kind('storage', 4),
  ]
  return {
    plan: { code: planning },
    mark: (samples: number) => ({ code: marking(samples) }),
    count: { code: gathering, entry: 'some' },
    place: { code: placing },
    gather: { code: gathering },
    farthest: (samples: number, turned: boolean) => ({ code: farthest(samples, turned) }),
    farther: { code: farther },
    sift: {
      code: sifting,
      takes: [
        { ...kind('uniform', 0), buffer: { hasDynamicOffset: true, minBindingSize: 64 } },
        kind('read-only-storage', 1),
        kind('storage', 2),
        kind('storage', 3),
        kind('uniform', 4),
        { binding: 5, visibility: GPUShaderStage.COMPUTE, texture },
        kind('read-only-storage', 6),
        kind('storage', 7),
      ],
    },
    pick: { code: picking(false), takes: picks },
    /** The same, and writes down which parts of a copy showed. */
    pickParts: {
      code: picking(true),
      takes: [...picks, kind('read-only-storage', 5), kind('read-only-storage', 6), kind('storage', 7)],
    },
  }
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
      {
        binding: 0,
        visibility: VERTEX | FRAGMENT,
        buffer: { hasDynamicOffset: true, minBindingSize: 16 },
      },
      // Dots only read it if they count. What dots may read can't be written until they are through.
      {
        binding: 1,
        visibility: counts ? VERTEX | FRAGMENT : VERTEX,
        buffer: { type: 'read-only-storage' },
      },
      { binding: 2, visibility: VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: VERTEX, texture: { sampleType: 'unfilterable-float' } },
      { binding: 4, visibility: VERTEX, texture: { sampleType: 'uint' } },
    ],
  })
  const numbers = device.createBuffer({
    size: 2 * 256 * most,
    usage: GPUBufferUsage.UNIFORM,
    mappedAtCreation: true,
  })
  const list = new Uint32Array(numbers.getMappedRange())
  for (let g = 0; g < 2 * most; g++) list[64 * g] = g
  numbers.unmap()
  // Once two by two, then once for loose triangles.
  const inBlocks = blockOf * inOneGo
  const pairs = device.createBuffer({
    size: 2 * 2 * inBlocks,
    usage: GPUBufferUsage.INDEX,
    mappedAtCreation: true,
  })
  new Uint16Array(pairs.getMappedRange()).forEach(
    (_, i, all) =>
      (all[i] = (i % inBlocks) - (i % pairOf) + (i < inBlocks ? pairOrder : looseOrder)[i % pairOf]),
  )
  pairs.unmap()
  const shelf = programsOn(device)
  const mine = programs()
  // Which program that is need not be worked out in every picture.
  const kept = <A extends unknown[]>(program: (...how: A) => Program) => {
    const jobs = new Map<string, GPUComputePipeline>()
    return (...how: A) => {
      const key = how.join()
      const job = jobs.get(key) ?? (shelf.of(program(...how)) as GPUComputePipeline)
      jobs.set(key, job)
      return job
    }
  }
  return {
    counts,
    layout,
    numbers,
    pairs,
    /** Where the order for loose triangles begins in `pairs`. */
    loose: 2 * inBlocks,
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
      return {
        layout,
        fragment: shader(numbering(counts)),
        sifts: shelf.layoutOf(mine.sift.takes),
        sift: shelf.of(mine.sift),
        picks: shelf.layoutOf(mine.pick.takes),
        pick: shelf.of(mine.pick),
        pickParts: shelf.of(mine.pickParts),
        partPicks: shelf.layoutOf(mine.pickParts.takes),
      }
    }),
    plan: kept(() => mine.plan),
    mark: kept(mine.mark),
    count: kept(() => mine.count),
    place: kept(() => mine.place),
    gather: kept(() => mine.gather),
    farthest: kept(mine.farthest),
    farther: kept(() => mine.farther),
  }
}
export type Names = ReturnType<typeof namesOn>

/** What shows of one list of corners, for one view. */
export function showsOf(
  device: GPUDevice,
  names: Names,
  after: (then: () => void) => void,
  stock: Stock,
) {
  const { STORAGE, INDEX, INDIRECT, COPY_DST, COPY_SRC } = GPUBufferUsage
  const make = (size: number, usage: number) => device.createBuffer({ size, usage })
  const sums = make(4 * (2 * most + 1 + most / 32), STORAGE | COPY_DST),
    args = make(16, STORAGE | INDIRECT),
    draws = make(40 * most, STORAGE | INDIRECT | COPY_SRC)
  let from: List | undefined,
    index: GPUBuffer | undefined,
    bits: GPUBuffer | undefined,
    group: GPUBindGroup | undefined
  // The points of the largest picture so far. No more triangles than that can show in it.
  let points = 1
  // Far fewer do, 254,000 of 10.7 million in one large scene. So there is room for one or two a dot, and
  // for more only once so many showed.
  const crowd = 3
  let shown = 0
  let follows: ((encoder: GPUCommandEncoder) => void) | undefined,
    listens: ((encoder: GPUCommandEncoder) => void) | undefined
  let picture: GPUTexture | undefined, depth: GPUTexture | undefined
  // The part of it that is drawn, from its first corner on.
  let part = [0, 0]
  let binds: GPUBindGroup[] = []
  // How far the farthest thing is that showed in the last picture, and whose picture it was.
  const lens = make(16, GPUBufferUsage.UNIFORM | COPY_DST)
  let far:
      | { size: string; id: string; picture: GPUTexture; all: GPUTextureView; steps: GPUTextureView[] }
      | undefined,
    // How many such pictures were made.
    fars = 0,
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
        /** For copies with balls: how many are drawn in each go, and which. */
        args: GPUBuffer
        kept: GPUBuffer
      }
    | undefined
  let several: Alone[] = []
  let loose: ((group: number) => boolean) | undefined
  const parted = new Uint32Array(most / 32)
  // Those come twice, once for each go.
  const its = new Uint32Array(2 * 64 * mostAlone),
    begins = new Uint32Array(2 * 5 * mostAlone),
    goes = new Uint32Array(11 * mostAlone)
  const eyes = [0, 1].map(() => make(112, GPUBufferUsage.UNIFORM | COPY_DST))
  // Whether copies are looked at in this picture, and whether it is known how far one sees in it.
  let sifts = false,
    measured = false
  // While the eye moves some copies are drawn in parts: how far it went and turned, the number of the picture,
  // and what showed lately of what is in each list of balls.
  let moves = 0,
    turns = 0,
    parts = false,
    nth = 1
  const lately = new WeakMap<GPUBuffer, GPUBuffer>()
  function latelyOf(balls: GPUBuffer) {
    const had = lately.get(balls)
    if (had) return had
    const one = make(balls.size / 2, STORAGE)
    lately.set(balls, one)
    return one
  }
  // Names of the list come first.
  const listed = (blockOf / 3) * mostBlocks
  const drop = (...all: (GPUBuffer | GPUTexture | undefined)[]) =>
    after(() => all.forEach((x) => x?.destroy()))
  // The next one who looks may have it, as soon as this picture is through.
  const letGo = (list?: GPUBuffer) => list && after(() => stock.give(list))
  const bind = (pipeline: GPUComputePipeline, list: (GPUBuffer | GPUTextureView)[]) =>
    device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: list.map((x, binding) => ({
        binding,
        resource: x instanceof GPUBuffer ? { buffer: x } : x,
      })),
    })
  // Each bare pass clears them and nobody looks at them after it, so the next one may have them at once.
  const giveBack = () => [picture, depth].forEach((x) => x && stock.give(x))
  // Others may still look for hidden things in this one, until the picture is through.
  const giveFar = () => {
    const picture = far?.picture
    if (picture) after(() => stock.give(picture))
  }
  /** How far one sees in the picture as it is by now. */
  function measure(encoder: GPUCommandEncoder) {
    if (measured) return
    measured = true
    const [width, height] = part,
      { sampleCount } = picture!
    const { projection: p, view } = look!
    const half = [Math.ceil(width / 2), Math.ceil(height / 2)]
    if (!looks.length) {
      // Powers of two, so that a step holds all of the one before.
      const size = half.map((n) => 2 ** Math.ceil(Math.log2(n)))
      if (far?.size !== '' + size) {
        giveFar()
        const mipLevelCount = 1 + Math.log2(Math.max(...size))
        const { STORAGE_BINDING, TEXTURE_BINDING } = GPUTextureUsage
        const [w, h] = size
        const usage = STORAGE_BINDING | TEXTURE_BINDING
        const picture = stock.texture('r32float', w, h, 1, usage, mipLevelCount).thing
        far = {
          size: '' + size,
          // Whoever keeps groups with it goes by this. One of the same size as an earlier one, which is
          // gone by now, must not be taken for that.
          id: `farthest ${size}, ${++fars}`,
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
  }
  /** Look at the copies that have balls, for the first go or the second. */
  function sift(encoder: GPUCommandEncoder, go: 0 | 1) {
    const { its, args, kept } = theirs!
    const { view, projection, size } = last!
    device.queue.writeBuffer(
      eyes[go],
      0,
      new Float32Array([...pastOf({ view, projection }, size), moves]),
    )
    device.queue.writeBuffer(eyes[go], 96, new Uint32Array([nth, probe?.turns ?? inTurn]))
    device.queue.writeBuffer(eyes[go], 104, new Float32Array([turns]))
    const job = names.alone().sift
    const pass = encoder.beginComputePass({ label: 'shows: sift' })
    pass.setPipeline(job)
    several.forEach(({ balls, copies }, i) => {
      if (!balls) return
      const buffers = [
        { buffer: its, size: 64 },
        ...[balls.gpu, kept, args, eyes[go]].map((buffer) => ({ buffer })),
        far!.all,
        { buffer: balls.by?.gpu ?? balls.gpu },
        { buffer: latelyOf(balls.gpu) },
      ]
      pass.setBindGroup(
        0,
        device.createBindGroup({
          layout: names.alone().sifts,
          entries: buffers.map((resource, binding) => ({ binding, resource })),
        }),
        [256 * (i + go * mostAlone)],
      )
      pass.dispatchWorkgroups(Math.ceil(copies / 64))
    })
    pass.end()
  }
  return {
    /** What a draw takes when it draws only what shows. */
    get to() {
      return { index: index!, draws }
    },
    /** What the bare draws are made for. */
    into: (sampleCount = 1): GPURenderBundleEncoderDescriptor => ({
      colorFormats: [names.format],
      depthStencilFormat: names.depth,
      sampleCount,
    }),
    /**
     * One bare draw: the group whose draw stands at `offset` in the list, or what is left of it
     * for the second go.
     */
    draw(pass: GPURenderPassEncoder | GPURenderBundleEncoder, offset: number, second = false) {
      const at = offset + (second ? 20 * most : 0)
      pass.setBindGroup(3, group!, [(256 * at) / 20])
      // Two triangles share two corners, or none if they are loose. All blocks go by the same numbers.
      pass.setIndexBuffer(names.pairs, 'uint16', loose?.(offset / 20) ? names.loose : 0)
      pass.drawIndexedIndirect(from!.goes, at)
    },
    /**
     * The draws whose small triangles are drawn apart, finished at their corners. Where the draw of
     * a group stands at `offset`, that of its small ones stands at `small(offset)`.
     */
    split(offsets: Iterable<number>) {
      parted.fill(0)
      for (const offset of offsets) parted[(offset / 20) >> 5] |= 1 << ((offset / 20) & 31)
      device.queue.writeBuffer(sums, 4 * (2 * most + 1), parted)
    },
    small: (offset: number) => offset + 20 * most,
    /** Told which groups hold lists of loose triangles (pairs.ts). That never changes for a group. */
    apart(which: typeof loose) {
      loose = which
    },
    /** Told what to do before the second go, if anything of the list is left for it. */
    follow(then: typeof follows) {
      follows = then
    },
    /** Told what to do once this picture is through. */
    after(then: typeof listens) {
      listens = then
    },
    /** Who looks in the next picture, if later ones want to know how far one saw in it. */
    by(eye: Eye | undefined) {
      look = eye && { view: Array.from(eye.view), projection: Array.from(eye.projection) }
    },
    /** What showed last, and for whom. Its steps hold the farthest of four, again and again. */
    get last() {
      return last && { ...last, far: far!.all, id: far!.id }
    },
    /** Take a list of corners, as large as it is now. Tells whether it is another one. */
    take(list: List) {
      if (
        from?.index === list.index &&
        from.draws === list.draws &&
        from.goes === list.goes &&
        from.slots === list.slots &&
        from.held === list.held &&
        from.seen === list.seen &&
        from.rows === list.rows
      )
        return false
      from = list
      bits ??= make(2 * (listed / 8 + 4), STORAGE | COPY_DST)
      group = device.createBindGroup({
        layout: names.layout,
        entries: [
          { binding: 0, resource: { buffer: names.numbers, size: 16 } },
          { binding: 1, resource: { buffer: list.draws } },
          { binding: 2, resource: { buffer: list.index } },
          { binding: 3, resource: list.slots.createView() },
          { binding: 4, resource: list.held.createView() },
        ],
      })
      binds = []
      return true
    },
    /** The draws of this picture that are made one by one. To be told before it begins. */
    alone(list: Alone[]) {
      several = list
      if (!list.length) return
      let name = listed,
        corners = 0,
        room = 0
      // Only for the eye, once there is a picture to go by.
      sifts = !!look && !!last && !probe?.unsifted && list.some(({ balls }) => balls)
      const from = last && whereOf(last.view),
        to = look && whereOf(look.view)
      moves = from && to ? Math.hypot(...from.map((n, i) => n - to[i])) : 0
      // The largest step of its three directions, about the angle it turned by.
      turns = to
        ? Math.max(
            ...[0, 1, 2].map((k) =>
              Math.hypot(...[0, 4, 8].map((i) => look!.view[i + k] - (last?.view[i + k] ?? 0))),
            ),
          )
        : 0
      parts =
        !!last && !!look && Array.from(look.view).some((n, i) => Math.abs(n - last!.view[i]) > 1e-6)
      nth++
      goes.fill(0)
      list.forEach(({ wide, first, triangles, copies, shift, split, balls, shared }, i) => {
        const one = [name, triangles, copies, shift + (split ? 256 : 0), wide, first, corners, i]
        const looked = sifts && balls
        const { first: from = 0, step = 0, bits = 0 } = balls?.by ?? {}
        // How many triangles a part has, and above that how many vertices.
        const part = (looked && parts && copies < 2 ** copyBits && shared?.part) || 0
        const which = [from, step, bits, part],
          drawn = part ? partsOf * copies : copies,
          left = room + drawn
        its.set([...one, room, +!!looked, left, +!!shared, ...which], 64 * i)
        its.set([...one, left + copies, 2, left, +!!shared, ...which], 64 * (i + mostAlone))
        for (const go of [i, i + mostAlone]) goes[5 * go] = 3 * (part ? part & 65535 : triangles)
        if (looked) room += 2 * drawn + copies
        begins.set([0, 1, corners, 0, 0], 5 * i)
        begins.set([0, 1, corners + 3 * triangles * copies, 0, 0], 5 * (i + mostAlone))
        name += 32 * Math.ceil((triangles * copies) / 32)
        corners += 3 * triangles * copies
      })
      const { layout } = names.alone()
      if (!theirs || theirs.out.size < 4 * corners) {
        drop(theirs?.out, theirs?.its, theirs?.draws, theirs?.args, theirs?.kept)
        const its = make(2 * 256 * mostAlone, GPUBufferUsage.UNIFORM | COPY_DST)
        theirs = {
          its,
          draws: make(2 * 20 * mostAlone, STORAGE | INDIRECT | COPY_DST),
          out: make(4 * roomFor(corners), STORAGE | INDEX),
          group: device.createBindGroup({
            layout,
            entries: [{ binding: 0, resource: { buffer: its, size: 32 } }],
          }),
          picks: new Map(),
          args: make(4 * goes.length, STORAGE | INDIRECT | COPY_DST | COPY_SRC),
          kept: make(4, STORAGE),
        }
      }
      if (theirs.kept.size < 4 * room) {
        drop(theirs.kept)
        theirs.kept = make(4 * Math.ceil(1.25 * room), STORAGE)
      }
      if (bits!.size < 2 * (name / 8 + 4)) {
        drop(bits)
        bits = make(8 * Math.ceil((1.25 * name) / 32 + 1), STORAGE | COPY_DST)
        theirs.picks.clear()
        binds = []
      }
      const many = 64 * list.length
      device.queue.writeBuffer(theirs.its, 0, its, 0, many)
      if (sifts) device.queue.writeBuffer(theirs.its, 256 * mostAlone, its, 64 * mostAlone, many)
      if (sifts) device.queue.writeBuffer(theirs.args, 0, goes)
      device.queue.writeBuffer(theirs.draws, 0, begins, 0, 5 * list.length)
      device.queue.writeBuffer(theirs.draws, 20 * mostAlone, begins, 5 * mostAlone, 5 * list.length)
    },
    /** What one of those needs to be drawn bare, and what it draws from in the end. */
    name(pass: GPURenderPassEncoder, i: number) {
      pass.setBindGroup(3, theirs!.group, [256 * i])
    },
    theirs: () => theirs!,
    /**
     * Have room for what shows in a picture of so many points, counting all samples. Tells
     * whether what was written down for the old room is void.
     */
    fit(all: number) {
      if (Number.isFinite(all)) points = Math.max(points, all)
      const size = 12 * Math.min(points, Math.max(Math.ceil(points / crowd), 2 * shown))
      if (index?.size === size) return false
      letGo(index)
      index = stock.buffer(size, STORAGE | INDEX)
      binds = []
      return true
    },
    /** How many triangles the card says that showed. */
    showed(many: number) {
      if (many > (0.7 * (index?.size ?? 0)) / 12) shown = Math.max(shown, many)
    },
    /**
     * Begin the pass for the bare draws. With `turned`, near is 1. What fills only a part of its picture, as a
     * mirror does, gets one of about that size, and is drawn from its first corner on.
     */
    begin(encoder: GPUCommandEncoder, all: number[], drawn: number[], samples: number, turned: boolean) {
      // A window without any size still has a picture, of one dot.
      part = drawn.map((n, i) => Math.max(1, Math.min(all[i], n)))
      const [width, height] = roomOf(all, part)
      if (picture?.width !== width || picture.height !== height || picture.sampleCount !== samples) {
        giveBack()
        const { RENDER_ATTACHMENT, TEXTURE_BINDING } = GPUTextureUsage
        const room = (format: GPUTextureFormat) =>
          stock.texture(format, width, height, samples, RENDER_ATTACHMENT | TEXTURE_BINDING).thing
        picture = room(names.format)
        depth = room(names.depth)
        binds = []
        looks = []
      }
      around = turned
      measured = false
      if (sifts) sift(encoder, 0)
      points = Math.max(points, part[0] * part[1] * samples)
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
    /** Whether copies with balls are looked at, so that those left over come in a second pass. */
    get sifts() {
      return sifts
    },
    /** Whether there is a second pass. */
    get twice() {
      return sifts || !!follows
    },
    /** Begin the pass for what did not show in the last picture but may in this one. */
    more(encoder: GPUCommandEncoder) {
      measure(encoder)
      if (sifts) sift(encoder, 1)
      follows?.(encoder)
      return encoder.beginRenderPass({
        label: 'shows: bare, second go',
        colorAttachments: [{ view: picture!.createView(), loadOp: 'load', storeOp: 'store' }],
        depthStencilAttachment: {
          view: depth!.createView(),
          depthLoadOp: 'load',
          depthStoreOp: 'store',
        },
      })
    },
    /** Once they are drawn: write the lists of what shows. */
    end(encoder: GPUCommandEncoder) {
      const [width, height] = part,
        { sampleCount } = picture!
      const jobs = [names.plan(), names.mark(sampleCount), names.count(), names.place(), names.gather()]
      if (!binds.length) {
        const { slots, held, seen, rows } = from!
        // What only counts has no use for the lists of corners.
        const all = [from!.draws, sums, bits!, draws]
        binds = [
          bind(jobs[0], [from!.draws, sums, args, draws]),
          bind(jobs[1], [picture!.createView(), bits!]),
          bind(jobs[2], all),
          bind(jobs[3], [draws]),
          bind(jobs[4], [
            ...all,
            from!.index,
            index!,
            slots.createView(),
            held.createView(),
            seen,
            rows,
          ]),
        ]
      }
      encoder.clearBuffer(bits!)
      const row = onePass(encoder, 'shows')
      const run = (i: number, label: string, go: (pass: GPUComputePassEncoder) => void) => {
        const pass = row.step(label)
        pass.setPipeline(jobs[i])
        pass.setBindGroup(0, binds[i])
        go(pass)
      }
      if (sifts && probe?.sifted) {
        const back = make(theirs!.args.size, COPY_DST | GPUBufferUsage.MAP_READ)
        encoder.copyBufferToBuffer(theirs!.args, 0, back, 0, back.size)
        const looked = several.map(({ balls, copies }) => (balls ? copies : 0))
        after(async () => {
          await back.mapAsync(GPUMapMode.READ)
          const got = new Uint32Array(back.getMappedRange())
          const sum = (of: (i: number) => number) =>
            looked.reduce((n, copies, i) => n + (copies && (got[5 * i] / 3) * of(i)), 0)
          probe!.sifted!(
            sum((i) => looked[i]),
            sum((i) => got[5 * i + 1]),
            sum((i) => got[5 * (i + mostAlone) + 1]),
          )
          back.destroy()
        })
      }
      run(0, 'plan', (pass) => pass.dispatchWorkgroups(1))
      run(1, 'mark', (pass) => pass.dispatchWorkgroups(Math.ceil(width / 8), Math.ceil(height / 8)))
      run(2, 'count', (pass) => pass.dispatchWorkgroupsIndirect(args, 0))
      run(3, 'place', (pass) => pass.dispatchWorkgroups(1))
      run(4, 'gather', (pass) => pass.dispatchWorkgroupsIndirect(args, 0))
      if (several.length) {
        const { pick, picks, pickParts, partPicks } = names.alone()
        const { its, out, draws: into, picks: known } = theirs!
        const pass = row.step('pick')
        several.forEach(({ index, triangles, copies, balls, shared }, i) => {
          const tells = sifts && parts && balls && shared?.part
          pass.setPipeline(tells ? pickParts : pick)
          if (tells) {
            const { gpu, by } = balls
            const all = [bits!, index!, out, into, gpu, by?.gpu ?? gpu, latelyOf(gpu)]
            const group = device.createBindGroup({
              layout: partPicks,
              entries: [
                { binding: 0, resource: { buffer: its, size: 64 } },
                ...all.map((buffer, n) => ({ binding: n + 1, resource: { buffer } })),
              ],
            })
            pass.setBindGroup(0, group, [256 * i])
            pass.dispatchWorkgroups(Math.ceil((triangles * copies) / block))
            return
          }
          let group = known.get(index)
          if (!group) {
            // Lists of what is long gone must not be held for ever.
            if (known.size > 2 * mostAlone) known.clear()
            const buffers = [its, bits!, index ?? sums, out, into]
            group = device.createBindGroup({
              layout: picks,
              entries: buffers.map((buffer, binding) => ({
                binding,
                resource: binding ? { buffer } : { buffer, size: 64 },
              })),
            })
            known.set(index, group)
          }
          pass.setBindGroup(0, group, [256 * i])
          pass.dispatchWorkgroups(Math.ceil((triangles * copies) / block))
        })
      }
      row.end()
      listens?.(encoder)
      listens = undefined
      if (!look) return void (last = undefined)
      measure(encoder)
    },
    close() {
      giveBack()
      giveFar()
      letGo(index)
      drop(sums, args, draws, bits, lens, ...eyes)
      drop(theirs?.its, theirs?.out, theirs?.draws, theirs?.args, theirs?.kept)
    },
  }
}
export type Shows = ReturnType<typeof showsOf>
