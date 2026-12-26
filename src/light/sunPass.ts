import * as T from 'three'
import type { Card } from '../marquetry/gl.ts'
import type { Sight } from '../marquetry/shows.ts'
import { side } from './sunPages.ts'
import { pagesAcross, pagesWide, reach, sunPlan, sunUniforms } from './sunView.ts'

// Works out once for each dot of the screen how much of the sun it sees, after it is known what shows
// and before anything gets its colour. A finish runs about three times for a dot: once for each
// triangle in it, and in blocks of two by two. The sun is the longest part of most, so they read it from
// here. Where several things share a dot only one has its answer here. A finish knows by the distance and
// by the way it looks whether that is itself. One picture more is all it reads: many cards allow 16.

// The answer: eight bits of sun, eight of the way the face looks, and above them how far off it is.
// Nought is no answer. Two faces meet at an edge at the same distance, one in the sun and one in its own
// shade, so only the way they look tells them apart.
const farSteps = 2 ** 11
const farFrom = 16
export const sunDotUniforms = {
  sunDots: { value: null as T.Texture | null },
  // Whose picture it is: where that eye stands. Mirrors draw with the same finishes.
  sunEye: { value: new T.Vector4() },
  sunAhead: { value: new T.Vector3() },
}

const f = (n: number) => {
  const text = n.toPrecision(9)
  return /[.e]/.test(text) ? text : text + '.'
}
const vec = (a: number[]) => `vec3f(${a.map(f).join()})`

function shader(samples: number) {
  const { fine, steps, u, v, sun, files } = sunPlan()!
  const many = samples > 1
  return /* wgsl */ `
struct Eye{place:vec4f,right:vec4f,up:vec4f,back:vec4f,lens:vec4f,deep:vec4f}
@group(0) @binding(0) var<uniform> eye:Eye;
@group(0) @binding(1) var names:${many ? 'texture_multisampled_2d<u32>' : 'texture_2d<u32>'};
@group(0) @binding(2) var depths:${many ? 'texture_depth_multisampled_2d' : 'texture_depth_2d'};
@group(0) @binding(3) var heights:texture_2d<u32>;
@group(0) @binding(4) var pages:texture_2d<i32>;
@group(0) @binding(5) var dots:texture_storage_2d<r32uint,write>;
const across_=${vec(u)};const up_=${vec(v)};const sun_=${vec(sun)};
const sunSteps=array<f32,${steps.length}>(${steps.map(f).join()});
// Where a card takes its samples in a dot.
const places=array<vec2f,4>(${
    many
      ? 'vec2f(-.125,-.375),vec2f(.375,-.125),vec2f(-.375,.125),vec2f(.125,.375)'
      : 'vec2f(),vec2f(),vec2f(),vec2f()'
  });
fn nameAt(at:vec2i,s:i32)->u32{
  if(any(at<vec2i(0))||any(at>=vec2i(textureDimensions(names)))){return 0u;}
  let two=textureLoad(names,at,s).xy;
  return two.x|(two.y<<16u);
}
// One over how far off it is, which changes evenly along a plane.
fn nearAt(at:vec2i,s:i32)->f32{return eye.deep.x+eye.deep.y*textureLoad(depths,at,s);}
struct Dot{at:vec3f,slope:vec2f,level:i32,spot:f32}
fn above(d:Dot,off:vec2f)->f32{
  let cell=vec2i(floor((d.at.xy+off)/d.spot));
  let page=(cell>>vec2u(${Math.log2(side)}u))&vec2i(${pagesWide - 1});
  let told=textureLoad(pages,vec2i(d.level*${pagesWide}+page.x,page.y),0).xy;
  if(told.x==0){return -1e3;}
  let slot=vec2i((told.x-1)%${pagesAcross},(told.x-1)/${pagesAcross})*${side}+(cell&vec2i(${side - 1}));
  let height=f32(told.y+i32(textureLoad(heights,slot,0).x))*sunSteps[d.level];
  return height-d.at.z-dot(d.slope,(vec2f(cell)+.5)*d.spot-d.at.xy);
}
// The same sums as \`sunSeen\` in sunView.ts.
fn seen(p:vec3f,n:vec3f,far:f32,pixel:vec2f)->f32{
  let ahead=max(dot(n,sun_),.05);
  var d:Dot;
  d.at=vec3f(eye.right.w,eye.up.w,eye.back.w)+vec3f(dot(p,across_),dot(p,up_),dot(p,sun_));
  d.level=clamp(i32(ceil(log2(max(far,.1)*${f(1 / reach)}))),0,${files.length - 1});
  for(;d.level<${files.length};d.level++){
    d.spot=${f(fine)}*exp2(f32(d.level));
    let page=(vec2i(floor(d.at.xy/d.spot))>>vec2u(${Math.log2(side)}u))&vec2i(${pagesWide - 1});
    if(textureLoad(pages,vec2i(d.level*${pagesWide}+page.x,page.y),0).x!=0){break;}
  }
  if(d.level>=${files.length}){return -1.;}
  d.slope=clamp(-vec2f(dot(n,across_),dot(n,up_))/ahead,vec2f(-8.),vec2f(8.));
  let bias=.009+.12*d.spot*(1.+min(sqrt(max(0.,1.-ahead*ahead))/ahead,8.));
  const disc=.0046531;
  let chance=fract(52.9829189*fract(dot(pixel,vec2f(.06711056,.00583715))))-.5;
  var sum=0.;var hits=0.;var over=0;
  for(var k=0;k<16;k++){
    let r=select(.12*sqrt(max(0.,f32(k)-3.5)/12.),d.spot*sqrt((f32(k)+.5)/4.),k<4);
    let a=f32(k)*2.39996;
    let h=above(d,r*vec2f(cos(a),sin(a)));
    if(h>bias){let share=select(.05,1.,r<=1.2*max(h*disc,d.spot));sum+=share*h;hits+=share;over++;}
  }
  if(hits==0.){return 1.;}
  let mean=sum/hits;var lit=0.;
  for(var k=0;k<32;k++){
    if(k==8&&((lit==0.&&over==16)||(lit==8.&&hits<1.))){return lit*.125;}
    let shift=(fract(.5+f32(k)*vec2f(.7548777,.5698403))-.5)*d.spot*1.5;
    let place=select(k-(k>>2u),31-(k>>2u),(k&3)==3);
    let a=f32(place)*2.39996;
    let ray=(sqrt(1.-(f32(place)+.5)/32.)*vec2f(cos(a),sin(a))+.06*chance)*disc;
    let h=above(d,mean*ray+shift);
    if(h<=bias){lit+=1.;continue;}
    let g=above(d,h*ray+shift);
    if(g<=.5*h||g<=bias){lit+=1.;}
  }
  return lit/32.;
}
// How \`near\` changes from this dot to the next one, across or down. The same triangle tells exactly,
// else the neighbour that differs least.
fn runs(at:vec2i,way:vec2i,name:u32,near:f32)->f32{
  let size=vec2i(textureDimensions(names));
  let more=nameAt(at+way,0);let less=nameAt(at-way,0);
  let next=nearAt(min(at+way,size-1),0)-near;let last=near-nearAt(max(at-way,vec2i(0)),0);
  if(more==name){return next;}
  if(less==name){return last;}
  if(more==0u){return select(last,0.,less==0u);}
  return select(next,last,less!=0u&&abs(last)<abs(next));
}
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3u){
  let size=textureDimensions(names);
  if(any(id.xy>=size)){return;}
  let at=vec2i(id.xy);
  let name=nameAt(at,0);
  if(name==0u){return;}
  var near=nearAt(at,0);
  var run=vec2f(runs(at,vec2i(1,0),name,near),runs(at,vec2i(0,1),name,near));${
    many
      ? `
  // Small triangles: three samples of one dot tell its plane too.
  if((nameAt(at+vec2i(1,0),0)!=name&&nameAt(at-vec2i(1,0),0)!=name)||(nameAt(at+vec2i(0,1),0)!=name&&nameAt(at-vec2i(0,1),0)!=name)){
    var kept=array<vec3f,3>();var n=0;
    for(var s=1;s<4;s++){if(nameAt(at,s)==name){kept[n]=vec3f(places[s]-places[0],nearAt(at,s)-near);n++;}}
    if(n>1){
      let a=kept[0];let b=kept[1];let det=a.x*b.y-a.y*b.x;
      run=vec2f(a.z*b.y-b.z*a.y,a.x*b.z-b.x*a.z)/det;
    }
  }`
      : ''
  }
  // From where the sample lies to the middle of the dot.
  let middle=near-dot(run,places[0]);
  if(middle>.5*near&&middle<2.*near){near=middle;}
  if(near<=0.){return;}
  let pixel=vec2f(at)+.5;
  let way=vec2f((pixel/vec2f(size)*2.-1.+eye.lens.zw)/eye.lens.xy);
  // The plane it lies in, seen from the eye: near = dot(plane, (way, -1)).
  let lean=run*.5*vec2f(size)*eye.lens.xy;
  let plane=vec3f(lean,dot(lean,way)-near);
  let far=1./near;
  let n=-normalize(eye.right.xyz*plane.x+eye.up.xyz*plane.y+eye.back.xyz*plane.z);
  let p=far*(eye.right.xyz*way.x+eye.up.xyz*way.y-eye.back.xyz);
  // A leaf lets light through from behind, so what looks away from the sun is asked for its other side.
  // Nobody asks for that of a wall.
  let lit=select(n,-n,dot(n,sun_)<0.);
  let light=seen(p,lit,far*length(vec3f(way,1.)),pixel);
  if(light<0.){return;}
  let told=u32(clamp((log2(far)+${farFrom}.)*${farSteps}.+.5,1.,65535.));
  // An eight-sided body unfolded into a square of 16 by 16.
  let o=lit/(abs(lit.x)+abs(lit.y)+abs(lit.z));
  let open=select(o.xz,(1.-abs(o.zx))*select(vec2f(-1.),vec2f(1.),o.xz>=vec2f(0.)),o.y<0.);
  let looks=vec2u(clamp(open*8.+8.,vec2f(0.),vec2f(15.)));
  textureStore(dots,at,vec4u((told<<16u)|(looks.x<<12u)|(looks.y<<8u)|u32(round(255.*light)),0u,0u,0u));
}`
}

/** For a finish: `sunDone` gives what is known of its own dot, or less than nought. */
export const sunDotGLSL = `
  #define SUN_DOTS
  uniform highp usampler2D sunDots;
  uniform vec4 sunEye;
  uniform vec3 sunAhead;
  // \`near\` is one over how far off the face is, and \`run\` how that changes from dot to dot.
  // \`n\` is where the face looks.
  float sunDone(float near,vec2 run,vec3 n){
    if(sunEye.w<.5||distance(cameraPosition,sunEye.xyz)>1e-4||dot(sunAhead,vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z))<.999999) return -1.;
    ivec2 at=ivec2(gl_FragCoord.xy),side=1-2*(at&1);
    float slack=6e-4*near+min(.05*near,.75*(abs(run.x)+abs(run.y)));
    // Its own dot, then the three of its block. A block is finished whole even where a triangle has
    // one dot of it.
    for(int i=0;i<4;i++){
      ivec2 off=ivec2(i&1,i>>1)*side;
      uint told=texelFetch(sunDots,at+off,0).r;
      if(told==0u) continue;
      float there=exp2(${farFrom}.-(float(told>>16)-.5)/${farSteps}.);
      if(abs(there-near-dot(run,vec2(off)))>slack) continue;
      vec2 open=(vec2((told>>12)&15u,(told>>8)&15u)-7.5)/8.;
      vec3 looks=vec3(open.x,1.-abs(open.x)-abs(open.y),open.y);
      if(looks.y<0.) looks.xz=(1.-abs(looks.zx))*vec2(looks.x<0.?-1.:1.,looks.z<0.?-1.:1.);
      if(dot(normalize(looks),n)>.9) return float(told&255u)/255.;
    }
    return -1.;
  }
`

/** Has the card fill that picture whenever it knows what the eye sees. */
export function sunPass(
  renderer: T.WebGLRenderer,
  joined: { watch(then: (seen: Sight) => void): void },
) {
  const gl = renderer.getContext()
  const card = gl.getExtension('MARQUETRY_card') as Card | null
  const plan = sunPlan()
  if (!card || !plan) return
  const { device } = card
  const { properties } = renderer
  const jobs = new Map<number, GPUComputePipeline>()
  const eye = device.createBuffer({ size: 96, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
  const map = new T.DataTexture(null, 1, 1, T.RedIntegerFormat, T.UnsignedIntType)
  map.internalFormat = 'R32UI'
  map.source.dataReady = false
  map.needsUpdate = true
  sunDotUniforms.sunDots.value = map
  renderer.initTexture(map)
  let dots: GPUTexture | undefined
  let bound: { group: GPUBindGroup; by: unknown[] } | undefined
  const gpuOf = (one: T.Texture) =>
    card.textureOf((properties.get(one) as { __webglTexture: WebGLTexture }).__webglTexture)
  const jobOf = (samples: number) => {
    const job =
      jobs.get(samples) ??
      device.createComputePipeline({
        label: 'sun of the screen',
        layout: 'auto',
        compute: { module: device.createShaderModule({ code: shader(samples) }) },
      })
    jobs.set(samples, job)
    return job
  }
  joined.watch(({ encoder, names, depth, view, projection: p, turned }: Sight) => {
    if (!dots || dots.width !== names.width || dots.height !== names.height) return
    const job = jobOf(names.sampleCount)
    const by = [
      names,
      depth,
      dots,
      gpuOf(sunUniforms.sunHeights.value!),
      gpuOf(sunUniforms.sunIndex.value!),
    ]
    if (!bound || by.some((one, i) => one !== bound!.by[i])) {
      const [, , , heights, index] = by
      const entries = [names, depth, heights, index, dots].map((one, i) => ({
        binding: i + 1,
        resource: one.createView(),
      }))
      const group = device.createBindGroup({
        layout: job.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: eye } }, ...entries],
      })
      bound = { group, by }
    }
    // Rows of the view are its axes in the scene, and the eye stands at minus its last column.
    const axis = (i: number) => [view[i], view[4 + i], view[8 + i]]
    const [right, up, back] = [axis(0), axis(1), axis(2)]
    const stands = [0, 1, 2].map((k) => -(right[k] * view[12] + up[k] * view[13] + back[k] * view[14]))
    const along = (a: number[]) => a[0] * stands[0] + a[1] * stands[1] + a[2] * stands[2]
    // One over the distance is a + b * depth.
    const deep = turned ? [(1 + p[10]) / p[14], -2 / p[14]] : [(p[10] - 1) / p[14], 2 / p[14]]
    device.queue.writeBuffer(
      eye,
      0,
      new Float32Array([
        ...[...stands, 0],
        ...[...right, along(plan.u)],
        ...[...up, along(plan.v)],
        ...[...back, along(plan.sun)],
        ...[p[0], p[5], p[8], p[9]],
        ...[...deep, 0, 0],
      ]),
    )
    const pass = encoder.beginComputePass({ label: 'sun of the screen' })
    pass.setPipeline(job)
    pass.setBindGroup(0, bound.group)
    pass.dispatchWorkgroups(Math.ceil(dots.width / 8), Math.ceil(dots.height / 8))
    pass.end()
  })
  return {
    /** Before each picture of the eye: room for so many dots, and no answers from the last one. */
    ready(camera: T.PerspectiveCamera, width: number, height: number, on: boolean) {
      sunDotUniforms.sunEye.value.set(...camera.getWorldPosition(new T.Vector3()).toArray(), on ? 1 : 0)
      const { elements: e } = camera.matrixWorldInverse
      sunDotUniforms.sunAhead.value.set(e[2], e[6], e[10])
      if (!on) return
      if (dots?.width !== width || dots.height !== height) {
        const old = dots
        card.after(() => old?.destroy())
        dots = device.createTexture({
          label: 'sun of the screen',
          size: [width, height],
          format: 'r32uint',
          usage:
            GPUTextureUsage.STORAGE_BINDING |
            GPUTextureUsage.TEXTURE_BINDING |
            GPUTextureUsage.RENDER_ATTACHMENT,
        })
        const kept = properties.get(map) as { __webglTexture: WebGLTexture }
        card.pictureFrom(dots, kept.__webglTexture)
      }
      // The renderer finds out what shows ahead of the rest of a picture, so this goes ahead of both.
      const encoder = device.createCommandEncoder()
      encoder
        .beginRenderPass({
          label: 'sun of the screen, emptied',
          colorAttachments: [
            { view: dots.createView(), clearValue: [0, 0, 0, 0], loadOp: 'clear', storeOp: 'store' },
          ],
        })
        .end()
      device.queue.submit([encoder.finish()])
    },
  }
}
