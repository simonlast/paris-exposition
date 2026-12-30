import type { Card } from './gl.ts'

// Shows the newest picture again, as it looks from where the eye is by now. A card that needs two turns of the
// screen for a picture shows something new at every turn that way, and what one sees follows the hand at once.
//
// Where a dot stood comes from its depth. What was hidden and comes out from behind something is filled with
// what lies beside it, farther away. For that to stay narrow, a picture is best drawn for an eye in the middle
// of those that it will be shown for.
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
const moving = `${corners}
struct Told{to:mat4x4f,size:vec2f,dots:vec2f}
@group(0) @binding(0) var colour:texture_2d<f32>;
@group(0) @binding(1) var depth:texture_2d<f32>;
@group(0) @binding(2) var tiles:texture_2d<f32>;
@group(0) @binding(3) var smooth_:sampler;
@group(0) @binding(4) var<uniform> told:Told;
fn stood(u:vec2f)->f32{
 return textureLoad(depth,clamp(vec2i(floor(u*told.dots)),vec2i(0),vec2i(told.dots)-1),0).x;
}
// Where a place of the kept picture lies now, and how far off it is.
fn goes(u:vec2f,z:f32)->vec3f{
 let q=told.to*vec4f(u*2.-1.,z*2.-1.,1.);
 return vec3f(q.xy/q.w*.5+.5,q.w);
}
// A sharp cubic in five reads. A plain one would blur every second picture, and that is seen as a flicker.
fn seen(u:vec2f)->vec3f{
 let p=u*told.size;let c=floor(p-.5)+.5;let f=p-c;
 let a=.5*f*(-1.+f*(2.-f));let b=1.+f*f*(-2.5+1.5*f);let d=f*(.5+f*(2.-1.5*f));let e=.5*f*f*(f-1.);
 let w=b+d;let m=(c+d/w)/told.size;let l=(c-1.)/told.size;let r=(c+2.)/told.size;
 let sum=vec4f(textureSampleLevel(colour,smooth_,vec2f(m.x,l.y),0.).rgb,1.)*w.x*a.y
  +vec4f(textureSampleLevel(colour,smooth_,vec2f(l.x,m.y),0.).rgb,1.)*a.x*w.y
  +vec4f(textureSampleLevel(colour,smooth_,m,0.).rgb,1.)*w.x*w.y
  +vec4f(textureSampleLevel(colour,smooth_,vec2f(r.x,m.y),0.).rgb,1.)*e.x*w.y
  +vec4f(textureSampleLevel(colour,smooth_,vec2f(m.x,r.y),0.).rgb,1.)*w.x*e.y;
 return sum.rgb/sum.a;
}
@fragment fn dots(@builtin(position) at:vec4f)->@location(0) vec4f{
 let p=vec2f(at.x,told.size.y-at.y)/told.size;
 let m=textureLoad(tiles,vec2i(floor(p*told.dots))/${tile},0).xy;
 // What shows here lies in the kept picture on the way between where the nearest thing around would have
 // stood and where the farthest would. The first thing on that way that comes to lie here is it.
 let n=2.*p-goes(p,m.x).xy;let f=2.*p-goes(p,m.y).xy;let way=f-n;
 let long=length(way*told.dots);
 var q=.5*(n+f);
 if(long<.5){q+=p-goes(q,stood(q)).xy;}
 else{
  let many=clamp(ceil(long*2.)+2.,3.,${most}.);
  var best=1e9;
  for(var i=-1.;i<=many;i+=1.){
   let u=n+way*(i/(many-1.));
   let off=length((goes(u,stood(u)).xy-p)*told.dots);
   if(off<best){best=off;q=u;}
   if(off<=.5){break;}
  }
  let deep=m.y-m.x;
  if(best<1.){
   let u=q+p-goes(q,stood(q)).xy;
   if(abs(stood(u)-stood(q))<deep*.2){q=u;}
  }else{
   // Nothing does. It was hidden, so what lies behind goes on here, from past the rim of what hid it.
   q=f;
   let back=way/long;
   for(var i=0;i<${most / 2};i++){if(stood(q)>=m.y-deep*.3){break;}q-=back;}
   q-=1.5*back;
  }
 }
 // Dots at the rim of what stands before it hold some of its colour. They stay with it.
 let z=stood(q);let moved=goes(q,z).xy-q;
 var push=vec2f(0.);
 for(var k=0;k<4;k++){
  let d=select(vec2f(0.,f32(k*2-5)),vec2f(f32(k*2-1),0.),k<2)/told.dots;
  let near=stood(q+d);
  if(near<z&&length((goes(q+d,near).xy-q-d-moved)*told.dots)>.6){push-=d;}
 }
 return vec4f(seen(q+1.2*push),1.);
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
    size: 80,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
  })
  type Own = { depth: GPUTexture; rough: GPUTexture; tiles: GPUTexture }
  let own: Own | undefined
  let newest: { projection: Float64Array; colour: GPUTexture; own: Own; group: GPUBindGroup } | undefined
  const sized = (w: number, h: number) => {
    if (own?.depth.width === w && own.depth.height === h) return own
    const picture = (format: GPUTextureFormat, w: number, h: number) =>
      device.createTexture({
        size: [w, h],
        format,
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT,
      })
    const [a, b] = [w, h].map((n) => Math.ceil(n / tile))
    return {
      depth: picture('r32float', w, h),
      rough: picture('rg32float', a, b),
      tiles: picture('rg32float', a, b),
    }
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
      const before = own
      const { depth: flat, rough, tiles } = (own = sized(depth.width, depth.height))
      const to = encoder(true)
      pass(to, copy, groupOf(copy, depth.createView({ aspect: 'depth-only' })), flat)
      pass(to, reduce, groupOf(reduce, flat.createView()), rough)
      pass(to, spread, groupOf(spread, rough.createView()), tiles)
      const next = {
        projection: Float64Array.from(projection),
        colour,
        own,
        group: groupOf(move, ...[colour, flat, tiles].map((t) => t.createView()), smooth, {
          buffer: numbers,
        }),
      }
      after(() =>
        way.then(() => {
          newest = next
          // Until now the picture before was shown with them.
          if (before && before !== next.own) for (const old of Object.values(before)) old.destroy()
        }),
      )
    },
    show(projection) {
      if (!newest) return false
      const { colour, group, own } = newest
      const told = new Float32Array(20)
      told.set(fromTo(newest.projection, projection))
      told.set([colour.width, colour.height, own.depth.width, own.depth.height], 16)
      way.now.writeBuffer(numbers, 0, told)
      const to = device.createCommandEncoder()
      pass(to, move, group, page.next())
      way.now.submit([to.finish()])
      return true
    },
    forget: () => void (newest = undefined),
  }
}
