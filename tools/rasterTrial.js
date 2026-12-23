// The same pieces drawn in several ways, to see which way makes tiny triangles cheap.
// All ways choose alike and colour alike, so only the drawing differs. See rasterTrial.mjs.
import * as T from 'three'
import { field } from './cardTrial.js'
import { readPiece, readPieces } from '/src/marquetry/file.ts'

const wide = 1925,
  high = 1246
const seenMost = 2 ** 20,
  cornersMost = 120e6
const words = 20
// The four points of a dot that cards look at, in 256ths of it.
const four = [
  [96, 32],
  [224, 96],
  [32, 160],
  [160, 224],
]
/** How each way draws. `tiny` is how many dots a triangle may span to be drawn by the compute step. */
export const ways = {
  'as now, 4 samples': { how: 'now', samples: 4 },
  'as now, 1 sample': { how: 'now', samples: 1 },
  'only where it stands, 4 samples': { how: 'bare', samples: 4 },
  'only where it stands, 1 sample': { how: 'bare', samples: 1 },
  'names first, 4 samples': { how: 'names', samples: 4 },
  'names first, 1 sample': { how: 'names', samples: 1 },
  'tiny ones computed, 4 samples': { how: 'tiny', samples: 4, tiny: 32 },
  'tiny ones computed, 1 sample': { how: 'tiny', samples: 1, tiny: 32 },
  'tiny up to 8 dots, 4 samples': { how: 'tiny', samples: 4, tiny: 8 },
  'computed in two goes, 4 samples': { how: 'tiny', samples: 4, tiny: 32, twice: true },
  'as now, only what shows, 4 samples': { how: 'shown', samples: 4, tiny: 32 },
  'as now, only what shows, 8 dots, 4 samples': { how: 'shown', samples: 4, tiny: 8 },
  'as now, only what shows, 1 sample': { how: 'shown', samples: 1, tiny: 32 },
}

export async function openCard() {
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' })
  if (!adapter) throw Error('No WebGPU')
  const { limits, info } = adapter
  const wanted = ['timestamp-query', 'primitive-index', 'atomic-vec2u-min-max']
  const requiredFeatures = wanted.filter((f) => adapter.features.has(f))
  const device = await adapter.requestDevice({
    requiredFeatures,
    requiredLimits: Object.fromEntries(
      ['maxStorageBufferBindingSize', 'maxBufferSize', 'maxStorageBuffersPerShaderStage'].map((k) => [
        k,
        Math.min(limits[k], 2 ** 31),
      ]),
    ),
  })
  device.addEventListener('uncapturederror', ({ error }) => console.error('WebGPU ' + error.message))
  const has = Object.fromEntries(wanted.map((f) => [f, requiredFeatures.includes(f)]))
  return { device, has, card: [info.vendor, info.architecture].join(' ') }
}

const common = /* wgsl */ `
struct Look{view:mat4x4f,sides:array<vec4f,6>,eye:vec3f,slope:f32,pairs:u32,};
@group(0) @binding(0) var<uniform> look:Look;
@group(0) @binding(1) var<storage,read> places:array<vec4f>;
fn stands(c:u32,p:vec3f)->vec3f{let v=vec4f(p,1.);return vec3f(dot(places[c],v),dot(places[c+1u],v),dot(places[c+2u],v));}
fn turns(c:u32,n:vec3f)->vec3f{return vec3f(dot(places[c].xyz,n),dot(places[c+1u].xyz,n),dot(places[c+2u].xyz,n));}`
// About what a leaf costs in the scene: a picture, a shadow looked up five times, sun and sky.
const shade = /* wgsl */ `
struct Part{world:vec3f,normal:vec3f,uv:vec2f,tint:vec3f,sky:vec2f,};
fn shade(p:Part)->vec3f{
  let n=normalize(p.normal);
  let s=normalize(vec3f(.4,.8,.45));
  let map=p.world.xz*.01+.5;
  var lit=0.;
  for(var i=0;i<5;i++){lit+=select(0.,.2,textureSampleLevel(shadow,near,map+vec2f(f32(i-2),f32((i*3)%5-2))*.0005,0.).x>.3);}
  let kept=textureSampleLevel(leaf,near,p.uv,0.).xyz;
  let v=normalize(look.eye-p.world);
  let shine=pow(max(dot(n,normalize(v+s)),0.),24.)*.15;
  return p.tint*(.8+.4*kept)*(max(dot(n,s),0.)*.9*lit+.25*p.sky.x+.08*p.sky.y)+shine*lit;
}`
const partOf = /* wgsl */ `
fn part(c:u32,p:vec4u,q:vec4u)->Part{
  let at=bitcast<vec3f>(p.xyz);
  let n=unpack4x8snorm(q.x).xyz;
  var o:Part;
  o.world=stands(c,at);o.normal=turns(c,n);o.uv=at.xz*3.;
  o.tint=vec3f(.35,.6,.25)+.2*n;o.sky=vec2f(.5+.5*n.y,clamp(at.y*2.,0.,1.));
  return o;
}`

const choosing = /* wgsl */ `${common}
struct Piece{ball:vec4f,own:vec4f,parent:vec4f,errs:vec2f,first:u32,count:u32,vertex:u32,vertices:u32,b:u32,c:u32,};
@group(0) @binding(2) var<storage,read> pairs:array<vec2u>;
@group(0) @binding(3) var<storage,read> pieces:array<Piece>;
@group(0) @binding(4) var<storage,read_write> seen:array<vec4u>;
@group(0) @binding(5) var<storage,read_write> count:array<atomic<u32>>;
fn over(c:u32,size:f32,ball:vec4f,error:f32)->bool{
  let away=distance(stands(c,ball.xyz),look.eye)-ball.w*size;
  return away<=0.||error*size>look.slope*away;
}
@compute @workgroup_size(128) fn main(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) g:vec3u){
  let id=(g.x+g.y*1024u)*128u+k;
  if(id>=look.pairs){return;}
  let c=4u*pairs[id].x;let p=pieces[pairs[id].y];let size=places[c+3u].x;
  let at=vec4f(stands(c,p.ball.xyz),1.);
  for(var i=0;i<6;i++){if(dot(look.sides[i],at)< -p.ball.w*size){return;}}
  if(p.errs.x>0.&&over(c,size,p.own,p.errs.x)){return;}
  if(p.errs.y<1e19&&!over(c,size,p.parent,p.errs.y)){return;}
  let slot=atomicAdd(&count[0],1u);
  let to=atomicAdd(&count[1],p.count);
  if(slot>=${seenMost}u||to+p.count>${cornersMost}u){return;}
  seen[slot]=vec4u(p.first,p.count|(p.vertices<<16u),p.vertex,c);
}`
const telling = /* wgsl */ `
@group(0) @binding(0) var<storage,read_write> count:array<u32>;
@group(0) @binding(1) var<storage,read_write> args:array<u32>;
@compute @workgroup_size(1) fn main(){
  let n=min(count[0],${seenMost}u);
  args[0]=min(n,1024u);args[1]=(n+1023u)/1024u;args[2]=1u;
  count[2]=n;
}
// How many corners the card itself draws.
@compute @workgroup_size(1) fn drawn(){
  args[4]=count[3];args[5]=1u;args[6]=0u;args[7]=0u;args[8]=0u;
}`
const spreading = /* wgsl */ `
@group(0) @binding(0) var<storage,read> seen:array<vec4u>;
@group(0) @binding(1) var<storage,read> corners:array<u32>;
@group(0) @binding(2) var<storage,read_write> out:array<u32>;
@group(0) @binding(3) var<storage,read_write> count:array<atomic<u32>>;
var<workgroup> begin:u32;
@compute @workgroup_size(64) fn main(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) g:vec3u){
  let slot=g.x+g.y*1024u;
  let s=seen[slot];let n=select(s.y&65535u,0u,slot>=${seenMost}u);
  if(k==0u&&slot<atomicLoad(&count[2])){begin=atomicAdd(&count[3],n)+1u;}
  let to=workgroupUniformLoad(&begin);
  if(to==0u){return;}
  for(var i=k;i<n;i+=64u){out[to-1u+i]=(slot<<11u)|corners[s.x+i];}
}`

// Draws each tiny triangle itself: for each point of the dots it spans, whether the point
// lies inside, by the rule that cards follow. What is larger goes to the card's own list.
// go 0 does all at once; 1 keeps only the depths and 2 the names, for cards that can't
// compare two numbers in one step. 'depth' keeps depths alone, and 'show' then hands the card
// those triangles that are the nearest at some point, with everything it can't tell.
// `grid` is to how many parts of a dot the card rounds places.
const tinyOf = (samples, most, go, grid) => /* wgsl */ `
${go === 0 ? 'enable atomic_vec2u_min_max;' : ''}
${common}
@group(0) @binding(2) var<storage,read> seen:array<vec4u>;
@group(0) @binding(3) var<storage,read> corners:array<u32>;
@group(0) @binding(4) var<storage,read> vertices:array<vec4u>;
@group(0) @binding(5) var<storage,read_write> count:array<atomic<u32>>;
@group(0) @binding(6) var<storage,read_write> out:array<u32>;
@group(0) @binding(7) var<storage,${go === 'show' ? 'read' : 'read_write'}> dots:array<${{ 0: 'atomic<vec2u>', show: 'u32' }[go] ?? 'atomic<u32>'}>;
const size=vec2i(${wide},${high});
const points=array<vec2i,${samples}>(${(samples > 1 ? four : [[128, 128]]).map((p) => `vec2i(${p})`)});
struct Task{first:u32,many:u32,vertex:u32,vertices:u32,copy:u32,};
var<workgroup> given:Task;
var<workgroup> kept:array<atomic<u32>,16>;
var<workgroup> begin:u32;
var<private> shows=false;
// In 256ths of a dot, and the depth. A place that can't be told is far below zero.
var<workgroup> stand:array<vec3i,896>;
const lost=-0x40000000;
fn put(at:vec2i,s:i32,name:u32,z:f32){
  let i=u32(${samples}*(at.y*size.x+at.x)+s);
  let depth=0xffffffffu-bitcast<u32>(z);
  ${
    {
      0: 'atomicStoreMax(&dots[i],vec2u(name,depth));',
      1: 'atomicMax(&dots[2u*i+1u],depth);',
      depth: 'atomicMax(&dots[i],depth);',
      show: 'if(dots[i]<=depth){shows=true;}',
      2: 'if(atomicLoad(&dots[2u*i+1u])==depth){atomicMax(&dots[2u*i],name);}',
    }[go]
  }
}
fn draw(t:u32,name:u32)->bool{
  let a=stand[corners[given.first+3u*t]];
  var b=stand[corners[given.first+3u*t+1u]];
  var c=stand[corners[given.first+3u*t+2u]];
  let lo=min(a.xy,min(b.xy,c.xy));let hi=max(a.xy,max(b.xy,c.xy));
  if(lo.x==lost){return false;}
  if(any(hi<vec2i(0))||any(lo>=size*256)){return true;}
  if(max(hi.x-lo.x,hi.y-lo.y)>${256 * most}){return false;}
  var ab=b.xy-a.xy;var ac=c.xy-a.xy;
  var area=ab.x*ac.y-ab.y*ac.x;
  if(area==0){return true;}
  if(area<0){let o=b;b=c;c=o;let e=ab;ab=ac;ac=e;area=-area;}
  let bc=c.xy-b.xy;
  let ca=-ac;
  // A point on an edge belongs to the triangle below or to the right of it.
  ${
    // Cards round a little differently from this. So what hides is taken a hair smaller and
    // farther than it is, and what may show a hair larger and nearer.
    { depth: 'let hair=', show: 'let hair=-' }[go]
      ? `${{ depth: 'let hair=', show: 'let hair=-' }[go]}${256 / grid};
  let edge=hair*vec3i(abs(bc.x)+abs(bc.y),abs(ca.x)+abs(ca.y),abs(ab.x)+abs(ab.y));`
      : `let edge=vec3i(select(1,0,bc.y<0||(bc.y==0&&bc.x>0)),select(1,0,ca.y<0||(ca.y==0&&ca.x>0)),select(1,0,ab.y<0||(ab.y==0&&ab.x>0)));`
  }
  let za=bitcast<f32>(a.z);let zb=bitcast<f32>(b.z);let zc=bitcast<f32>(c.z);
  let part=vec2f(zb-za,zc-za)/f32(area);
  ${
    go === 'depth' || go === 'show'
      ? `let least=min(za,min(zb,zc));let largest=max(za,max(zb,zc));
  let slant=vec2f(ac.yx)*part.x+vec2f(ab.yx)*part.y*-1.;
  let off=f32(hair)*(abs(slant.x)+abs(slant.y));`
      : ''
  }
  for(var s=0;s<${samples};s++){
    let low=max(vec2i(0),(lo-points[s]+${go === 'show' ? 255 - 256 / grid : 255})>>vec2u(8u));
    let to=min(size-1,(hi-points[s]${go === 'show' ? '+' + 256 / grid : ''})>>vec2u(8u));
    for(var y=low.y;y<=to.y;y++){for(var x=low.x;x<=to.x;x++){
      let p=vec2i(x,y)*256+points[s];
      let pb=p-b.xy;let pc=p-c.xy;let pa=p-a.xy;
      let w=vec3i(bc.x*pb.y-bc.y*pb.x,ca.x*pc.y-ca.y*pc.x,ab.x*pa.y-ab.y*pa.x);
      if(all(w>=edge)){put(vec2i(x,y),s,name,${go === 'depth' || go === 'show' ? 'clamp(za+dot(vec2f(w.yz),part)+off,least,largest)+sign(f32(hair))*2.4e-7' : 'za+dot(vec2f(w.yz),part)'});}
    }}
  }
  return true;
}
@compute @workgroup_size(64) fn main(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) g:vec3u){
  let slot=g.x+g.y*1024u;
  if(k==0u&&slot<atomicLoad(&count[2])){
    let s=seen[slot];
    given=Task(s.x,(s.y&65535u)/3u,s.z,s.y>>16u,s.w);
  }
  let task=workgroupUniformLoad(&given);
  for(var v=k;v<task.vertices;v+=64u){
    let c=look.view*vec4f(stands(task.copy,bitcast<vec3f>(vertices[2u*(task.vertex+v)].xyz)),1.);
    let at=(vec2f(c.x,-c.y)/c.w*.5+.5)*vec2f(size)*${grid}.;
    if(c.z<=0.||c.w<=0.||any(abs(at)>vec2f(${4000 * grid}.))){stand[v]=vec3i(lost);}
    else{stand[v]=vec3i(vec2i(round(at))*${256 / grid},bitcast<i32>(c.z/c.w));}
  }
  workgroupBarrier();
  ${go === 'show' ? showing : handing(go)}
}`
const handing = (go) => /* wgsl */ `for(var t=k;t<task.many;t+=64u){
    if(!draw(t,((slot<<9u)|t)+1u)${go === 2 || go === 'depth' ? '&&false' : ''}){
      let to=atomicAdd(&count[3],3u);
      for(var i=0u;i<3u;i++){out[to+i]=(slot<<11u)|corners[task.first+3u*t+i];}
    }
  }`
const showing = /* wgsl */ `for(var t=k;t<task.many;t+=64u){
    shows=false;
    if(!draw(t,1u)||shows){atomicOr(&kept[t>>5u],1u<<(t&31u));}
  }
  workgroupBarrier();
  if(k==0u){
    var n=0u;
    for(var i=0u;i<16u;i++){n+=3u*countOneBits(atomicLoad(&kept[i]));}
    if(n>0u){begin=atomicAdd(&count[3],n);}
  }
  let first=workgroupUniformLoad(&begin);
  for(var t=k;t<task.many;t+=64u){
    let bits=atomicLoad(&kept[t>>5u]);let bit=1u<<(t&31u);
    if((bits&bit)==0u){continue;}
    var n=countOneBits(bits&(bit-1u));
    for(var i=0u;i<(t>>5u);i++){n+=countOneBits(atomicLoad(&kept[i]));}
    for(var i=0u;i<3u;i++){out[first+3u*n+i]=(slot<<11u)|corners[task.first+3u*t+i];}
  }`

const drawnNow = /* wgsl */ `${common}
@group(0) @binding(2) var<storage,read> seen:array<vec4u>;
@group(0) @binding(3) var<storage,read> vertices:array<vec4u>;
@group(1) @binding(0) var near:sampler;
@group(1) @binding(1) var shadow:texture_2d<f32>;
@group(1) @binding(2) var leaf:texture_2d<f32>;
${shade}${partOf}
struct Out{@builtin(position) at:vec4f,
  @location(0) @interpolate(perspective,centroid) world:vec3f,
  @location(1) @interpolate(perspective,centroid) normal:vec3f,
  @location(2) @interpolate(perspective,centroid) uv:vec2f,
  @location(3) @interpolate(perspective,centroid) tint:vec3f,
  @location(4) @interpolate(perspective,centroid) sky:vec2f,};
@vertex fn vertex(@builtin(vertex_index) name:u32)->Out{
  let s=seen[name>>11u];let at=2u*(s.z+(name&2047u));
  let p=part(s.w,vertices[at],vertices[at+1u]);
  return Out(look.view*vec4f(p.world,1.),p.world,p.normal,p.uv,p.tint,p.sky);
}
@fragment fn fragment(o:Out)->@location(0) vec4f{return vec4f(shade(Part(o.world,o.normal,o.uv,o.tint,o.sky)),1.);}`
// Only where a triangle stands, and which one it is. A card that can't count triangles gets
// the corners one by one, which is slower and only there to compare pictures.
const drawnBare = (counts) => /* wgsl */ `
${counts ? 'enable primitive_index;' : ''}
${common}
@group(0) @binding(2) var<storage,read> seen:array<vec4u>;
@group(0) @binding(3) var<storage,read> vertices:array<vec4u>;
@group(0) @binding(4) var<storage,read> list:array<u32>;
fn at(name:u32)->vec4f{
  let s=seen[name>>11u];
  return look.view*vec4f(stands(s.w,bitcast<vec3f>(vertices[2u*(s.z+(name&2047u))].xyz)),1.);
}
fn split(i:u32)->vec4u{return vec4u((i+1u)&65535u,(i+1u)>>16u,0u,0u);}
@vertex fn alone(@builtin(vertex_index) name:u32)->@builtin(position) vec4f{return at(name);}
${
  counts
    ? `@fragment fn fragment(@builtin(primitive_index) i:u32)->@location(0) vec4u{return split(i);}`
    : `struct Out{@builtin(position) at:vec4f,@location(0) @interpolate(flat) i:u32,};
@vertex fn vertex(@builtin(vertex_index) v:u32)->Out{return Out(at(list[v]),v/3u);}
@fragment fn fragment(o:Out)->@location(0) vec4u{return split(o.i);}`
}`

// Colours every dot once for each triangle that shows in it.
const colouring = (samples, tiny) => /* wgsl */ `${common}
@group(0) @binding(2) var<storage,read> seen:array<vec4u>;
@group(0) @binding(3) var<storage,read> vertices:array<vec4u>;
@group(0) @binding(4) var<storage,read> corners:array<u32>;
@group(0) @binding(5) var<storage,read> list:array<u32>;
${tiny ? '@group(0) @binding(6) var<storage,read> dots:array<vec2u>;' : ''}
@group(1) @binding(0) var near:sampler;
@group(1) @binding(1) var shadow:texture_2d<f32>;
@group(1) @binding(2) var leaf:texture_2d<f32>;
@group(1) @binding(3) var names:${samples > 1 ? 'texture_multisampled_2d<u32>' : 'texture_2d<u32>'};
@group(1) @binding(4) var depth:${samples > 1 ? 'texture_depth_multisampled_2d' : 'texture_depth_2d'};
${shade}${partOf}
const points=array<vec2f,${samples}>(${(samples > 1 ? four : [[128, 128]]).map(([x, y]) => `vec2f(${x / 256},${y / 256})`)});
@vertex fn vertex(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,0.,1.);}
fn look_at(a:u32,b:u32,c:u32,dot_:vec2f)->vec3f{
  let s=seen[a>>11u];let q=vec3u(a,b,c)&vec3u(2047u);let at=2u*(vec3u(s.z)+q);
  let pa=part(s.w,vertices[at.x],vertices[at.x+1u]);
  let pb=part(s.w,vertices[at.y],vertices[at.y+1u]);
  let pc=part(s.w,vertices[at.z],vertices[at.z+1u]);
  let ca=look.view*vec4f(pa.world,1.);let cb=look.view*vec4f(pb.world,1.);let cc=look.view*vec4f(pc.world,1.);
  let ndc=vec2f(dot_.x/f32(${wide / 2})-1.,1.-dot_.y/f32(${high / 2}));
  // Shares of the corners at this point, right for the distance too, also through the eye's plane.
  let u=ca.xy-ndc*ca.w;let v=cb.xy-ndc*cb.w;let w=cc.xy-ndc*cc.w;
  var k=vec3f(v.x*w.y-v.y*w.x,w.x*u.y-w.y*u.x,u.x*v.y-u.y*v.x);
  k=k/(k.x+k.y+k.z);
  k=max(k,vec3f(0.));k=k/(k.x+k.y+k.z);
  return shade(Part(k.x*pa.world+k.y*pb.world+k.z*pc.world,k.x*pa.normal+k.y*pb.normal+k.z*pc.normal,
    k.x*pa.uv+k.y*pb.uv+k.z*pc.uv,k.x*pa.tint+k.y*pb.tint+k.z*pc.tint,k.x*pa.sky+k.y*pb.sky+k.z*pc.sky));
}
@fragment fn fragment(@builtin(position) place:vec4f)->@location(0) vec4f{
  let at=vec2u(place.xy);
  // The highest bit tells the card's own from the computed.
  var name:array<u32,${samples}>;
  for(var s=0u;s<${samples}u;s++){
    let n=textureLoad(names,at,s${samples > 1 ? '' : '*0u'});
    var got=select(0u,(n.x|(n.y<<16u))|0x80000000u,(n.x|n.y)>0u);
    ${
      tiny
        ? `let d=dots[${samples}u*(at.y*${wide}u+at.x)+s];
    if(d.x>0u&&d.y>0xffffffffu-bitcast<u32>(textureLoad(depth,at,s${samples > 1 ? '' : '*0u'}))){got=d.x;}`
        : ''
    }
    name[s]=got;
  }
  var sum=vec3f(0.);
  for(var s=0u;s<${samples}u;s++){
    let one=name[s];
    if(one==0xffffffffu){continue;}
    var many=0.;var mid=vec2f(0.);
    for(var o=s;o<${samples}u;o++){if(name[o]==one){many+=1.;mid+=points[o];name[o]=0xffffffffu;}}
    if(one==0u){sum+=many*vec3f(.6,.7,.8);continue;}
    var c:vec3u;
    if(one>=0x80000000u){let i=3u*((one&0x7fffffffu)-1u);c=vec3u(list[i],list[i+1u],list[i+2u]);}
    else{let slot=(one-1u)>>9u;let i=seen[slot].x+3u*((one-1u)&511u);c=vec3u(slot<<11u)|vec3u(corners[i],corners[i+1u],corners[i+2u]);}
    sum+=many*clamp(look_at(c.x,c.y,c.z,vec2f(at)+mid/many),vec3f(0.),vec3f(1.));
  }
  return vec4f(sum/${samples}.,1.);
}`

/** Everything of a field on the card, and a function that draws a frame in one of the ways. */
export function drawer({ device, has, card }, { shapes, copies }) {
  // Software rounds to a sixteenth, real cards to a 256th.
  const grid = 256
  const B = GPUBufferUsage,
    S = B.STORAGE
  const room = (size, usage) => device.createBuffer({ size, usage })
  const put = (data, usage = S) => {
    const buffer = room(Math.ceil(data.byteLength / 4) * 4, usage | B.COPY_DST)
    device.queue.writeBuffer(buffer, 0, data.buffer, data.byteOffset, data.byteLength)
    return buffer
  }
  let vertexCount = 0,
    cornerCount = 0,
    pieceCount = 0
  const read = shapes.map(({ head, body }) => {
    const pieces = readPieces(head.slice()),
      first = pieceCount
    pieceCount += pieces.count.length
    for (const n of pieces.vertices) vertexCount += n
    for (const n of pieces.count) cornerCount += n
    return { pieces, body, first }
  })
  const vertices = new Uint8Array(32 * vertexCount),
    corners = new Uint32Array(cornerCount),
    table = new Uint32Array(words * pieceCount),
    real = new Float32Array(table.buffer)
  let vertex = 0,
    corner = 0
  for (const { pieces, body, first } of read) {
    const { count, begin, step, steps, ball } = pieces
    if (pieces.stride !== 32) throw Error('Vertices of another size')
    const taker = new Int32Array(count.length).fill(-1)
    for (let s = 0; s + 1 < begin.length; s++) taker.fill(s, begin[s], begin[s + 1])
    // What each step leaves, which the pieces it replaces are written against.
    const left = steps.length ? Array.from({ length: begin.length - 1 }, () => []) : []
    for (let i = 0; i < count.length; i++) {
      const piece = readPiece(pieces, i, body, 0, left[taker[i]])
      if (step[i] >= 0) left[step[i]].push(piece)
      const { corner: list, rows } = piece
      vertices.set(rows, 32 * vertex)
      corners.set(list, corner)
      const at = words * (first + i),
        [mine, other] = [step[i], taker[i]]
      real.set(ball.subarray(4 * i, 4 * i + 4), at)
      if (mine >= 0) real.set(steps.subarray(5 * mine, 5 * mine + 4), at + 4)
      if (other >= 0) real.set(steps.subarray(5 * other, 5 * other + 4), at + 8)
      real[at + 12] = mine < 0 ? 0 : steps[5 * mine + 4]
      real[at + 13] = other < 0 ? 1e20 : steps[5 * other + 4]
      table.set([corner, list.length, vertex, pieces.vertices[i]], at + 14)
      vertex += pieces.vertices[i]
      corner += list.length
    }
  }
  const pairCount = copies.reduce((n, { shape }) => n + read[shape].pieces.count.length, 0)
  const pairs = new Uint32Array(2 * pairCount),
    places = new Float32Array(16 * copies.length)
  let to = 0
  copies.forEach(({ shape, place: { elements: m } }, i) => {
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) places[16 * i + 4 * r + c] = m[4 * c + r]
    places[16 * i + 12] = Math.hypot(m[0], m[1], m[2])
    const { first, pieces } = read[shape]
    for (let k = 0; k < pieces.count.length; k++) {
      pairs[to++] = i
      pairs[to++] = first + k
    }
  })
  const b = {
    pairs: put(pairs),
    table: put(table),
    places: put(places),
    vertices: put(vertices),
    corners: put(corners),
    seen: room(16 * seenMost, S),
    out: room(4 * cornersMost, S | B.INDEX),
    // Pieces, corners in all, pieces that fit, corners the card draws.
    count: room(64, S | B.COPY_DST | B.COPY_SRC),
    args: room(64, S | B.INDIRECT),
    dots: room(8 * 4 * wide * high, S | B.COPY_DST),
    look: room(256, B.UNIFORM | B.COPY_DST),
  }
  // Pictures to look things up in.
  const noise = (size, seed) => {
    const t = device.createTexture({
      size: [size, size],
      format: 'rgba8unorm',
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
    })
    const data = new Uint8Array(4 * size * size)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++)
        data.fill(
          128 + 100 * Math.sin((x * seed) / 40) * Math.cos((y * seed) / 29),
          4 * (y * size + x),
          4 * (y * size + x) + 4,
        )
    device.queue.writeTexture({ texture: t }, data, { bytesPerRow: 4 * size }, [size, size])
    return t.createView()
  }
  const shadow = noise(2048, 1),
    leaf = noise(1024, 3)
  const near = device.createSampler({ addressModeU: 'repeat', addressModeV: 'repeat' })

  const pipes = new Map()
  const kept = (name, make) => pipes.get(name) ?? (pipes.set(name, make()), pipes.get(name))
  const compute = (name, code, entryPoint = 'main') =>
    kept(name + entryPoint, () =>
      device.createComputePipeline({
        layout: 'auto',
        compute: { module: device.createShaderModule({ code }), entryPoint },
      }),
    )
  const group = (pipeline, list, at = 0) =>
    device.createBindGroup({
      layout: pipeline.getBindGroupLayout(at),
      entries: Object.entries(list).map(([binding, x]) => ({
        binding: +binding,
        resource: x instanceof GPUBuffer ? { buffer: x } : x,
      })),
    })
  const { RENDER_ATTACHMENT, TEXTURE_BINDING, COPY_SRC } = GPUTextureUsage
  const target = (format, sampleCount, usage = TEXTURE_BINDING) =>
    kept(['target', format, sampleCount, usage].join(), () =>
      device.createTexture({
        size: [wide, high],
        format,
        sampleCount,
        usage: RENDER_ATTACHMENT | usage,
      }),
    )
  const result = target('rgba8unorm', 1, TEXTURE_BINDING | COPY_SRC)
  const frustum = new T.Frustum()
  const flip = new T.Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
  const times = has['timestamp-query'] && device.createQuerySet({ type: 'timestamp', count: 32 })
  const timesOut = room(256, B.QUERY_RESOLVE | B.COPY_SRC)

  function frame(eye, view, { how, samples, tiny, twice }) {
    const told = new Float32Array(64)
    told.set(flip.clone().multiply(view).elements)
    frustum
      .setFromProjectionMatrix(view)
      .planes.forEach(({ normal, constant }, i) => told.set([...normal.toArray(), constant], 16 + 4 * i))
    told.set(eye.position.toArray(), 40)
    told[43] = 0.5 / ((eye.projectionMatrix.elements[5] * high) / 2)
    new Uint32Array(told.buffer)[44] = pairCount
    device.queue.writeBuffer(b.look, 0, told)
    const encoder = device.createCommandEncoder()
    const labels = []
    const timed = (label) => {
      labels.push(label)
      return times
        ? {
            timestampWrites: {
              querySet: times,
              beginningOfPassWriteIndex: 2 * labels.length - 2,
              endOfPassWriteIndex: 2 * labels.length - 1,
            },
          }
        : {}
    }
    const run = (label, pipeline, list, go) => {
      const pass = encoder.beginComputePass(timed(label))
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, group(pipeline, list))
      go(pass)
      pass.end()
    }
    encoder.clearBuffer(b.count)
    const jobs = Math.ceil(pairCount / 128)
    run(
      'choose',
      compute('choose', choosing),
      [b.look, b.places, b.pairs, b.table, b.seen, b.count],
      (p) => p.dispatchWorkgroups(Math.min(1024, jobs), Math.ceil(jobs / 1024)),
    )
    run('tell', compute('tell', telling), [b.count, b.args], (p) => p.dispatchWorkgroups(1))
    if (how === 'tiny' || how === 'shown') {
      encoder.clearBuffer(b.dots, 0, (how === 'tiny' ? 8 : 4) * samples * wide * high)
      const steps =
        how === 'shown' ? ['depth', 'show'] : twice || !has['atomic-vec2u-min-max'] ? [1, 2] : [0]
      for (const go of steps) {
        const pipeline = compute(['tiny', samples, tiny, go].join(), tinyOf(samples, tiny, go, grid))
        const list = [b.look, b.places, b.seen, b.corners, b.vertices, b.count, b.out, b.dots]
        run(go === 'show' ? 'show' : 'tiny', pipeline, list, (p) =>
          p.dispatchWorkgroupsIndirect(b.args, 0),
        )
      }
    } else
      run('corners', compute('spread', spreading), [b.seen, b.corners, b.out, b.count], (p) =>
        p.dispatchWorkgroupsIndirect(b.args, 0),
      )
    run('drawn', compute('tell', telling, 'drawn'), [b.count, b.args], (p) => p.dispatchWorkgroups(1))

    const counts = has['primitive-index']
    const now = how === 'now' || how === 'shown'
    const drawing = kept(['draw', now ? 'now' : how, samples].join(), () => {
      const module = device.createShaderModule({ code: now ? drawnNow : drawnBare(counts) })
      const entryPoint = now || (how !== 'bare' && !counts) ? 'vertex' : 'alone'
      return device.createRenderPipeline({
        layout: 'auto',
        vertex: { module, entryPoint },
        fragment:
          how === 'bare'
            ? undefined
            : { module, entryPoint: 'fragment', targets: [{ format: now ? 'rgba8unorm' : 'rg16uint' }] },
        depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' },
        multisample: { count: samples },
      })
    })
    const lookups = { 0: near, 1: shadow, 2: leaf }
    const depth = target('depth32float', samples).createView()
    const many = samples > 1
    const inWhich = now
      ? {
          view: (many ? target('rgba8unorm', samples, 0) : result).createView(),
          ...(many ? { resolveTarget: result.createView() } : {}),
          clearValue: [0.6, 0.7, 0.8, 1],
          loadOp: 'clear',
          storeOp: many ? 'discard' : 'store',
        }
      : how !== 'bare' && {
          view: target('rg16uint', samples).createView(),
          clearValue: [0, 0, 0, 0],
          loadOp: 'clear',
          storeOp: 'store',
        }
    const pass = encoder.beginRenderPass({
      ...timed('draw'),
      colorAttachments: inWhich ? [inWhich] : [],
      depthStencilAttachment: {
        view: depth,
        depthClearValue: 1,
        depthLoadOp: 'clear',
        depthStoreOp: how === 'tiny' ? 'store' : 'discard',
      },
    })
    pass.setPipeline(drawing)
    const single = !now && how !== 'bare' && !counts
    pass.setBindGroup(
      0,
      group(drawing, {
        0: b.look,
        1: b.places,
        2: b.seen,
        3: b.vertices,
        ...(single ? { 4: b.out } : {}),
      }),
    )
    if (now) pass.setBindGroup(1, group(drawing, lookups, 1))
    if (single) pass.drawIndirect(b.args, 16)
    else {
      pass.setIndexBuffer(b.out, 'uint32')
      pass.drawIndexedIndirect(b.args, 16)
    }
    pass.end()
    if (how === 'names' || how === 'tiny') {
      const colour = kept(['colour', how, samples].join(), () => {
        const module = device.createShaderModule({ code: colouring(samples, how === 'tiny') })
        return device.createRenderPipeline({
          layout: 'auto',
          vertex: { module, entryPoint: 'vertex' },
          fragment: { module, entryPoint: 'fragment', targets: [{ format: 'rgba8unorm' }] },
        })
      })
      const pass = encoder.beginRenderPass({
        ...timed('colour'),
        colorAttachments: [{ view: result.createView(), loadOp: 'clear', storeOp: 'store' }],
      })
      pass.setPipeline(colour)
      const list = { 0: b.look, 1: b.places, 2: b.seen, 3: b.vertices, 4: b.corners, 5: b.out }
      pass.setBindGroup(0, group(colour, how === 'tiny' ? { ...list, 6: b.dots } : list))
      const names = target('rg16uint', samples).createView()
      pass.setBindGroup(
        1,
        group(colour, { ...lookups, 3: names, ...(how === 'tiny' ? { 4: depth } : {}) }, 1),
      )
      pass.draw(3)
      pass.end()
    }
    if (times) encoder.resolveQuerySet(times, 0, 2 * labels.length, timesOut, 0)
    device.queue.submit([encoder.finish()])
    return labels
  }
  async function read_(buffer, size) {
    const back = room(size, B.MAP_READ | B.COPY_DST)
    const encoder = device.createCommandEncoder()
    if (buffer) encoder.copyBufferToBuffer(buffer, 0, back, 0, size)
    else
      encoder.copyTextureToBuffer({ texture: result }, { buffer: back, bytesPerRow: across }, [
        wide,
        high,
      ])
    device.queue.submit([encoder.finish()])
    await back.mapAsync(GPUMapMode.READ)
    const got = back.getMappedRange().slice(0)
    back.destroy()
    return got
  }
  const across = Math.ceil((4 * wide) / 256) * 256
  return {
    frame,
    pairs: pairCount,
    async counts() {
      const [pieces, corners, fit, drawn] = new Uint32Array(await read_(b.count, 64))
      if (pieces > seenMost || corners > cornersMost) throw Error('No room for what is in view')
      return { pieces, triangles: corners / 3, drawn: drawn / 3 }
    },
    async times(labels) {
      if (!times) return {}
      const got = new BigUint64Array(await read_(timesOut, 256))
      const sum = {}
      labels.forEach((l, i) => (sum[l] = (sum[l] ?? 0) + Number(got[2 * i + 1] - got[2 * i]) / 1e6))
      return sum
    },
    async picture() {
      const got = new Uint8Array(await read_(undefined, across * high)),
        rows = new Uint8ClampedArray(4 * wide * high)
      for (let y = 0; y < high; y++)
        rows.set(got.subarray(across * y, across * y + 4 * wide), 4 * wide * y)
      return rows
    },
    end: () => device.destroy(),
  }
}

// How many dots of two pictures differ enough to see, in hundredths of all.
function apart(a, b) {
  let off = 0
  for (let i = 0; i < a.length; i += 4)
    if (Math.max(...[0, 1, 2].map((k) => Math.abs(a[i + k] - b[i + k]))) > 24) off++
  return +((400 * off) / a.length).toFixed(3)
}
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1]
const views = {
  // Over the field, low in it, and high above it.
  over: [0, 1.7, 45, -0.12],
  low: [0, 0.6, 20, -0.05],
  above: [0, 40, 60, -0.7],
}
export async function trial({ kinds, frames, only, at = Object.keys(views) }) {
  const card = await openCard()
  const draw = drawer(card, await field(kinds))
  const eye = new T.PerspectiveCamera(60, wide / high, 0.1, 500)
  const look = (name, i = 0) => {
    const [x, y, z, tilt] = views[name]
    eye.position.set(x, y, z - 0.01 * i)
    eye.rotation.set(tilt, 0.02 * Math.sin(i / 9), 0, 'YXZ')
    eye.updateMatrixWorld()
    return new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
  }
  const rows = [],
    pictures = {}
  const chosen = Object.entries(ways).filter(([name]) => !only || only.some((o) => name.includes(o)))
  for (const view of at) {
    let first
    for (const [name, way] of chosen) {
      draw.frame(eye, look(view), way)
      const { pieces, triangles, drawn } = await draw.counts()
      const row = {
        view,
        way: name,
        pieces,
        'million triangles': +(triangles / 1e6).toFixed(2),
        'drawn by the card': +(drawn / 1e6).toFixed(2),
      }
      rows.push(row)
      if (way.how === 'bare') continue
      const now = await draw.picture()
      const key = way.samples
      first ??= {}
      if (!first[key]) {
        first[key] = now
        // The same way again: pieces come in another order each time, which decides ties.
        draw.frame(eye, look(view), way)
        const again = await draw.picture()
        row['dots that differ, %'] = apart(again, now)
      } else row['dots that differ, %'] = apart(now, first[key])
      const c = new OffscreenCanvas(wide, high)
      c.getContext('2d').putImageData(new ImageData(now, wide, high), 0, 0)
      const blob = await c.convertToBlob({ type: 'image/png' })
      pictures[`${view}, ${name}`] = await new Promise((done) => {
        const r = new FileReader()
        r.onload = () => done(r.result)
        r.readAsDataURL(blob)
      })
    }
    // Every way in turn, round after round, so that a machine that slows down harms all alike.
    const got = chosen.map(() => ({ whole: [], parts: {} }))
    const rounds = Math.min(3, frames)
    for (let round = 0; round < rounds; round++)
      for (const [w, [, way]] of chosen.entries())
        for (let i = 0; i < Math.ceil(frames / rounds) + 4; i++) {
          const began = performance.now()
          const labels = draw.frame(eye, look(view, i), way)
          await card.device.queue.onSubmittedWorkDone()
          const took = performance.now() - began
          if (i < 4) continue
          got[w].whole.push(took)
          for (const [l, ms] of Object.entries(await draw.times(labels)))
            (got[w].parts[l] ??= []).push(ms)
        }
    chosen.forEach(([name], w) => {
      if (!frames) return
      const row = rows.find((r) => r.view === view && r.way === name)
      row['whole frame, ms'] = +middle(got[w].whole).toFixed(2)
      for (const [l, list] of Object.entries(got[w].parts))
        if (l !== 'tell' && l !== 'drawn') row[l] = +middle(list).toFixed(2)
    })
  }
  draw.end()
  return { card: card.card, has: card.has, pairs: draw.pairs, rows, pictures }
}
