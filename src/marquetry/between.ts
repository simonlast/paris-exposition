import type { Card } from './gl.ts'

// Shows the newest picture again, as it looks from where the eye is by now. A card that needs two turns of the
// screen for a picture shows something new at every turn that way, and what one sees follows the hand at once.
//
// Where a dot stood comes from its depth. What was hidden and comes out from behind something is looked for in
// the picture before. So a picture is best drawn for the last eye that it will be shown for: whatever one passes
// was still in sight in the one before. What neither has is made of what lies beside it, farther away.
//
// It knows nothing of what is drawn: a picture, its depth and two projections are all it takes.

/** A picture and what it was drawn with. The lowest row comes first in both. */
export type Shot = {
  colour: GPUTexture
  /** 0 near by and 1 far off, and any number of dots. */
  depth: GPUTexture
  /** From the world to the picture, as WebGL has it: columns, and -1 to 1 along all three. */
  projection: ArrayLike<number>
}

/** Dots of a tile, along each side. What stands nearest and farthest is known for each and those around. */
const tile = 16,
  around = 2
/** So many places at most are looked at for one dot. */
const most = 96

const corners = `
@vertex fn whole(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 return vec4f(vec2f(f32((i<<1u)&2u),f32(i&2u))*2.-1.,0.,1.);
}`
const copying = `${corners}
@group(0) @binding(0) var given:texture_depth_2d;
@fragment fn dots(@builtin(position) p:vec4f)->@location(0) vec4f{return vec4f(textureLoad(given,vec2i(p.xy),0));}`
const tiling = `${corners}
@group(0) @binding(0) var given:texture_2d<f32>;
@fragment fn dots(@builtin(position) p:vec4f)->@location(0) vec4f{
 let last=vec2i(textureDimensions(given))-1;
 let at=vec2i(p.xy)*${tile};
 var m=vec2f(1.,0.);
 for(var y=0;y<${tile};y++){for(var x=0;x<${tile};x++){
  let z=textureLoad(given,min(at+vec2i(x,y),last),0).x;
  m=vec2f(min(m.x,z),max(m.y,z));
 }}
 return vec4f(m,0.,1.);
}`
const spreading = `${corners}
@group(0) @binding(0) var given:texture_2d<f32>;
@fragment fn dots(@builtin(position) p:vec4f)->@location(0) vec4f{
 let last=vec2i(textureDimensions(given))-1;
 var m=vec2f(1.,0.);
 for(var y=-${around};y<=${around};y++){for(var x=-${around};x<=${around};x++){
  let z=textureLoad(given,clamp(vec2i(p.xy)+vec2i(x,y),vec2i(0),last),0).xy;
  m=vec2f(min(m.x,z.x),max(m.y,z.y));
 }}
 return vec4f(m,0.,1.);
}`
/** Looking for a dot in one of the two pictures. */
const search = (its: string, to: string, dots: string) => `
fn stood${its}(u:vec2f)->f32{
 return textureLoad(depth${its},clamp(vec2i(floor(u*told.${dots})),vec2i(0),vec2i(told.${dots})-1),0).x;
}
// Where a place of the kept picture lies now, and how far off it is.
fn goes${its}(u:vec2f,z:f32)->vec3f{
 let q=told.${to}*vec4f(u*2.-1.,z*2.-1.,1.);
 return vec3f(q.xy/q.w*.5+.5,q.w);
}
// The other way: what lies here now, if so far off, was where? Its place runs along a straight line and evenly
// with the depth, whatever the two views are: only the third row of the sum below holds the depth, and it is
// not in what one divides by. So two places give all of them.
fn line${its}(p:vec2f)->mat2x2f{
 let m=told.${to};let here=vec3f(p*2.-1.,1.);
 let a=m[0].xyw;let b=m[1].xyw;let c=m[2].xyw;let d=m[3].xyw-c;
 let ab=cross(here,b);let ba=cross(a,here);let by=.5/dot(cross(a,b),here);
 return mat2x2f(vec2f(dot(d,ab),dot(d,ba))*by+.5,vec2f(dot(c,ab),dot(c,ba))*2.*by);
}
fn around${its}(q:vec2f)->vec2f{
 return textureLoad(tiles${its},vec2i(clamp(floor(q*told.${dots}),vec2f(0.),told.${dots}-1.))/${tile},0).xy;
}
// What shows here lies in the kept picture on the way between where the nearest thing around would have stood
// and where the farthest would. The first thing on that way that comes to lie here is it.
fn find${its}(p:vec2f)->Found{
 let l=line${its}(p);
 var m=around${its}(l[0]+l[1]*around${its}(p).y);
 let nearer=around${its}(l[0]+l[1]*m.x);
 m=vec2f(min(m.x,nearer.x),max(m.y,nearer.y));
 let n=l[0]+l[1]*m.x;let way=l[1]*(m.y-m.x);let f=n+way;
 let dots=way*told.${dots};let long=length(dots);
 var q=.5*(n+f);var best=0.;
 if(long<.5){
  q=l[0]+l[1]*stood${its}(q);
  best=length((goes${its}(q,stood${its}(q)).xy-p)*told.${dots});
 }
 else{
  // One step for each dot on the way, and a half one where it may lie. The first that lies here within half a
  // dot is the one.
  let many=min(ceil(max(abs(dots.x),abs(dots.y))),${most}.);
  let each=(m.y-m.x)/many;let enough=.5*many/long;
  best=1e9;var deep=0.;var size=1.;
  for(var i=-1.;i<=many+1.;i+=size){
   let u=n+way*(i/many);
   let z=stood${its}(u);
   let off=abs((z-m.x)/each-i);
   if(off<best){best=off;q=u;deep=z;}
   if(off<=enough){break;}
   size=select(1.,.5,off<1.5);
  }
  best*=long/many;
  let u=l[0]+l[1]*deep;
  if(best<1.&&abs(stood${its}(u)-deep)<(m.y-m.x)*.2){q=u;}
 }
 if(any(q<vec2f(0.))||any(q>vec2f(1.))){best=1e9;}
 return Found(q,best,f,way/max(long,.001),m,long);
}
// Dots at the rim of what stands before it hold some of its colour. They stay with it.
fn apart${its}(q:vec2f,long:f32)->vec2f{
 // Where all around moves alike nothing parts.
 if(long<.5){return q;}
 let z=stood${its}(q);let moved=goes${its}(q,z).xy-q;
 var push=vec2f(0.);
 for(var k=0;k<4;k++){
  let d=select(vec2f(0.,f32(k*2-5)),vec2f(f32(k*2-1),0.),k<2)/told.${dots};
  let near=stood${its}(q+d);
  if(near<z&&length((goes${its}(q+d,near).xy-q-d-moved)*told.${dots})>.6){push-=d;}
 }
 return q+1.2*push;
}`
const moving = `${corners}
struct Told{to:mat4x4f,before:mat4x4f,size:vec2f,dots:vec2f,had:vec2f,known:f32}
/** Where it was, how many dots off, and if nowhere: where what is farthest would have been, and the way there. */
struct Found{at:vec2f,off:f32,far:vec2f,step:vec2f,around:vec2f,long:f32}
@group(0) @binding(0) var colour:texture_2d<f32>;
@group(0) @binding(1) var depth:texture_2d<f32>;
@group(0) @binding(2) var tiles:texture_2d<f32>;
@group(0) @binding(3) var colourBefore:texture_2d<f32>;
@group(0) @binding(4) var depthBefore:texture_2d<f32>;
@group(0) @binding(5) var tilesBefore:texture_2d<f32>;
@group(0) @binding(6) var smooth_:sampler;
@group(0) @binding(7) var<uniform> told:Told;
${search('', 'to', 'dots')}
${search('Before', 'before', 'had')}
// A sharp cubic in five reads. A plain one would blur every second picture, and that is seen as a flicker.
fn seen(from_:texture_2d<f32>,u:vec2f)->vec3f{
 let p=u*told.size;let c=floor(p-.5)+.5;let f=p-c;
 let a=.5*f*(-1.+f*(2.-f));let b=1.+f*f*(-2.5+1.5*f);let d=f*(.5+f*(2.-1.5*f));let e=.5*f*f*(f-1.);
 let w=b+d;let m=(c+d/w)/told.size;let l=(c-1.)/told.size;let r=(c+2.)/told.size;
 let sum=vec4f(textureSampleLevel(from_,smooth_,vec2f(m.x,l.y),0.).rgb,1.)*w.x*a.y
  +vec4f(textureSampleLevel(from_,smooth_,vec2f(l.x,m.y),0.).rgb,1.)*a.x*w.y
  +vec4f(textureSampleLevel(from_,smooth_,m,0.).rgb,1.)*w.x*w.y
  +vec4f(textureSampleLevel(from_,smooth_,vec2f(r.x,m.y),0.).rgb,1.)*e.x*w.y
  +vec4f(textureSampleLevel(from_,smooth_,vec2f(m.x,r.y),0.).rgb,1.)*w.x*e.y;
 return sum.rgb/sum.a;
}
@fragment fn dots(@builtin(position) at:vec4f)->@location(0) vec4f{
 let p=vec2f(at.x,told.size.y-at.y)/told.size;
 let now=find(p);
 if(now.off<1.){return vec4f(seen(colour,apart(now.at,now.long)),1.);}
 if(told.known>0.){
  let was=findBefore(p);
  if(was.off<1.){return vec4f(seen(colourBefore,apartBefore(was.at,was.long)),1.);}
 }
 // Neither has it. What lies behind goes on here, as if mirrored at the rim of what hides it: one place of the
 // rim for all would make a streak.
 let deep=now.around.y-(now.around.y-now.around.x)*.3;
 var rim=now.far;
 for(var i=0;i<${most / 2};i++){if(stood(rim)>=deep){break;}rim-=now.step;}
 rim-=1.5*now.step;
 var q=2.*rim-now.far;
 if(stood(q)<deep){q=rim;}
 return vec4f(seen(colour,clamp(q,vec2f(0.),vec2f(1.))),1.);
}`

/** From one projection to another, both by columns: what the first made a place of, the second makes this. */
export function fromTo(from: ArrayLike<number>, to: ArrayLike<number>) {
  // Gauss and Jordan, with the larger number first. These lie far apart in size, so no cofactors.
  const rows = [0, 1, 2, 3].map((r) => [
    ...[0, 1, 2, 3].map((c) => from[4 * r + c]),
    ...[0, 1, 2, 3].map((c) => to[4 * r + c]),
  ])
  for (let i = 0; i < 4; i++) {
    const best = rows.findIndex(
      (row, r) => r >= i && rows.every((other, k) => k < i || Math.abs(other[i]) <= Math.abs(row[i])),
    )
    ;[rows[i], rows[best]] = [rows[best], rows[i]]
    const by = rows[i][i]
    rows[i] = rows[i].map((v) => v / by)
    for (let r = 0; r < 4; r++) {
      const share = rows[r][i]
      if (r !== i) rows[r] = rows[r].map((v, c) => v - share * rows[i][c])
    }
  }
  return new Float32Array(rows.flatMap((row) => row.slice(4)))
}

export type Between = {
  /** Writes down what a later turn needs of this picture. It is the newest once the card is through with it. */
  keep(shot: Shot): void
  /** Shows the newest picture as it looks with another projection, before all that waits. False without one. */
  show(projection: ArrayLike<number>): boolean
  forget(): void
}

export function betweenOn({
  device,
  encoder,
  after,
  way,
  page,
}: Pick<Card, 'device' | 'encoder' | 'after' | 'way' | 'page'>): Between | undefined {
  if (!page) return
  const make = (code: string, format: GPUTextureFormat) => {
    const module = device.createShaderModule({ code })
    return device.createRenderPipeline({
      layout: 'auto',
      vertex: { module, entryPoint: 'whole' },
      fragment: { module, entryPoint: 'dots', targets: [{ format }] },
    })
  }
  const copy = make(copying, 'r32float'),
    reduce = make(tiling, 'rg32float'),
    spread = make(spreading, 'rg32float'),
    move = make(moving, page.format)
  const smooth = device.createSampler({ magFilter: 'linear', minFilter: 'linear' })
  const numbers = device.createBuffer({
    size: 160,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  })
  /** Two pictures are kept, and the older one makes room for the next. */
  type Kept = {
    colour: GPUTexture
    depth: GPUTexture
    rough: GPUTexture
    tiles: GPUTexture
    projection: ArrayLike<number>
  }
  let newest: Kept | undefined, before: Kept | undefined
  // Those that are written down, but not yet with the card.
  const coming = new Set<GPUTexture>()
  const picture = (format: GPUTextureFormat, w: number, h: number) =>
    device.createTexture({
      size: [w, h],
      format,
      usage:
        GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_DST,
    })
  const fits = (was: Kept | undefined, colour: GPUTexture, depth: GPUTexture) =>
    was?.colour.width === colour.width &&
    was.colour.height === colour.height &&
    was.colour.format === colour.format &&
    was.depth.width === depth.width &&
    was.depth.height === depth.height
  const roomFor = (colour: GPUTexture, depth: GPUTexture) => {
    const [w, h] = [depth.width, depth.height],
      [a, b] = [w, h].map((n) => Math.ceil(n / tile))
    return {
      colour: picture(colour.format, colour.width, colour.height),
      depth: picture('r32float', w, h),
      rough: picture('rg32float', a, b),
      tiles: picture('rg32float', a, b),
    }
  }
  const drop = (old?: Kept) => {
    if (old && coming.has(old.colour)) return
    for (const t of old ? [old.colour, old.depth, old.rough, old.tiles] : []) t.destroy()
  }
  const pass = (
    to: GPUCommandEncoder,
    pipeline: GPURenderPipeline,
    group: GPUBindGroup,
    into: GPUTexture,
  ) => {
    const p = to.beginRenderPass({
      colorAttachments: [{ view: into.createView(), loadOp: 'clear', storeOp: 'store' }],
    })
    p.setPipeline(pipeline)
    p.setBindGroup(0, group)
    p.draw(3)
    p.end()
  }
  const groupOf = (pipeline: GPURenderPipeline, ...all: GPUBindingResource[]) =>
    device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: all.map((resource, binding) => ({ binding, resource })),
    })
  return {
    keep({ colour, depth, projection }) {
      // The older one is shown until this one is there, and nothing is written into it before.
      const again = !coming.size && fits(before, colour, depth)
      const next = {
        ...(again ? before! : roomFor(colour, depth)),
        projection: Float64Array.from(projection),
      }
      const to = encoder(true)
      to.copyTextureToTexture({ texture: colour }, { texture: next.colour }, [
        colour.width,
        colour.height,
      ])
      pass(to, copy, groupOf(copy, depth.createView({ aspect: 'depth-only' })), next.depth)
      pass(to, reduce, groupOf(reduce, next.depth.createView()), next.rough)
      pass(to, spread, groupOf(spread, next.rough.createView()), next.tiles)
      coming.add(next.colour)
      after(() =>
        way.then(() => {
          drop(before)
          coming.delete(next.colour)
          before = newest
          newest = next
        }),
      )
    },
    show(projection) {
      if (!newest) return false
      // One of another size has other dots, and what it shows is not where these are looked for.
      const was = before && before.colour.width === newest.colour.width ? before : undefined
      const { colour, depth } = newest,
        other = was ?? newest
      const told = new Float32Array(40)
      told.set(fromTo(newest.projection, projection))
      told.set(fromTo(other.projection, projection), 16)
      told.set([colour.width, colour.height, depth.width, depth.height], 32)
      told.set([other.depth.width, other.depth.height, was ? 1 : 0], 36)
      way.now.writeBuffer(numbers, 0, told)
      const to = device.createCommandEncoder()
      const views = [newest, other].flatMap((one) => [one.colour, one.depth, one.tiles])
      const group = groupOf(move, ...views.map((t) => t.createView()), smooth, { buffer: numbers })
      pass(to, move, group, page.next())
      way.now.submit([to.finish()])
      return true
    },
    forget() {
      drop(newest)
      drop(before)
      newest = before = undefined
    },
  }
}
