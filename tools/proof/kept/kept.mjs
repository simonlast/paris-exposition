// Kept pictures of far things, timed: the fair's own list of copies (copies.bin, kinds.bin) with the triangles each has at
// 0.75 of a dot, flown through. Old way: all of them drawn as shapes in every picture. New way: each that is at most 62 dots
// wide has a small picture of its own, drawn anew once it would be off, a fixed share of triangles for each picture, those
// furthest off first. Choosing, renewing and laying in are all done by the card and are all in the times.
//   node kept.mjs [--gpu] [--only=air,...] [--looks=12] [--share=200000] [--show]    a page of its own, opens no site
import { chromium } from 'playwright'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
const option = (n, or) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
const gpu = process.argv.includes('--gpu'), local = '/opt/pw-browsers/chromium', here = new URL('.', import.meta.url)
const browser = await chromium.launch({
  ...(gpu ? { channel: 'chromium' } : {}), ...(existsSync(local) ? { executablePath: local } : {}),
  args: gpu ? ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--enable-webgpu-developer-features']
    : ['--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--disable-gpu-watchdog'],
})
const page = await browser.newPage(); page.setDefaultTimeout(0)
page.on('pageerror', (e) => console.log('ERROR', e.message)); page.on('console', (m) => console.log(m.text().slice(0, 700)))
await page.route('**/*', (r) => { const name = new URL(r.request().url()).pathname.slice(1)
  return name.endsWith('.bin') ? r.fulfill({ contentType: 'application/octet-stream', body: readFileSync(new URL(name, here)) }) : r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>t</title><canvas></canvas>' }) })
await page.goto('http://localhost:9/')
const got = await page.evaluate(trial, { gpu, only: option('only'), looks: +option('looks', 12), share: +option('share', 200000), show: process.argv.includes('--show'), few: +option('few', gpu ? 1 : 24), N: +option('n', gpu ? 240 : 3), W: gpu ? 1912 : 478, H: gpu ? 1248 : 312 })
for (const p of got.pictures) writeFileSync(option('out', '.') + `/${p.name}.png`, Buffer.from(p.png.split(',')[1], 'base64'))
console.table(got.rows); console.log('room for kept pictures:', got.megabytes, 'MB'); writeFileSync(option('out', '.') + '/kept.json', JSON.stringify(got.rows, null, 1)); await browser.close()

async function trial({ gpu, only, looks, share, show, few, N, W, H }) {
  const bin = async (n) => new Float32Array(await (await fetch('/' + n)).arrayBuffer())
  let copies = await bin('copies.bin'); if (few > 1) copies = Float32Array.from({ length: 8 * Math.floor(copies.length / 8 / few) }, (_, i) => copies[8 * few * (i >> 3) + (i & 7)])
  const kinds = await bin('kinds.bin'), many = copies.length / 8
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })
  const d = await adapter.requestDevice({ requiredFeatures: adapter.features.has('timestamp-query') ? ['timestamp-query'] : [], requiredLimits: { maxStorageBuffersPerShaderStage: Math.min(10, adapter.limits.maxStorageBuffersPerShaderStage), maxStorageBufferBindingSize: Math.min(2 ** 29, adapter.limits.maxStorageBufferBindingSize), maxBufferSize: Math.min(2 ** 29, adapter.limits.maxBufferSize) } })
  let wrong = 0; d.onuncapturederror = (e) => wrong++ < 4 && console.log(e.error.message)
  const S = 128, C = 256, I = 256, U = 64, buf = (size, usage) => d.createBuffer({ size, usage: usage | 12 })
  const filled = (a) => { const b = buf(a.byteLength, S); d.queue.writeBuffer(b, 0, a); return b }
  const HDR = 'rgba16float'
  // Sizes of kept pictures in their own dots, two for each of the screen, and how many of each there is room for.
  const sizes = [16, 32, 64, 128], slots = gpu ? [32768, 8192, 2048, 512] : [32768, 8192, 2048, 512], wide = 4096
  const rows = sizes.map((s, i) => Math.ceil((slots[i] * s) / wide) * s), top = rows.map((_, i) => rows.slice(0, i).reduce((a, b) => a + b, 0)), tall = rows.reduce((a, b) => a + b, 0)
  if (tall > 8192) console.log('too tall ' + tall)
  const atlas = d.createTexture({ size: [wide, tall], format: HDR, usage: 4 | 8 })
  const firstSlot = slots.map((_, i) => slots.slice(0, i).reduce((a, b) => a + b, 0)), allSlots = slots.reduce((a, b) => a + b, 0)
  // The sheet on which they are drawn before they go to their place: a column for each size.
  const sheetW = 2048, sheetH = 1024, col = [512, 512, 512, 512], fit = sizes.map((s, i) => (col[i] / s) * (sheetH / s))
  const sheet = d.createTexture({ size: [sheetW, sheetH], format: HDR, usage: 16 | 4 }), sheetZ = d.createTexture({ size: [sheetW, sheetH], format: 'depth32float', usage: 16 | 4 })
  const B = { copies: filled(copies), kinds: filled(kinds), state: buf(many * 32, S), owner: buf(4 * allSlots, S), pieces: buf(gpu ? 2 ** 24 : 2 ** 24, S), renew: buf(2 ** 21, S), renewed: buf(4 * 4 * 8192, S), cards: buf(8 * 2 ** 18, S), args: buf(256, S | I | 4), look: buf(256, U), told: d.createBuffer({ size: 256, usage: 1 | 8 }) }
  const head = `struct Look{clip:mat4x4f,eye:vec4f,right:vec4f,up:vec4f,ahead:vec4f,slope:f32,frame:u32,kept:u32,share:u32,size:vec2f,seen:f32,limit:f32,};
  struct Copy{at:vec3f,r:f32,kind:f32,what:f32,a:f32,b:f32,};struct State{eye:vec3f,slot:u32,frame:u32,size:u32,x:u32,y:u32,};
  const sizes=array<u32,4>(${sizes.map((s) => s + 'u')});const slots=array<u32,4>(${slots.map((s) => s + 'u')});const firstSlot=array<u32,4>(${firstSlot.map((s) => s + 'u')});const top=array<u32,4>(${top.map((s) => s + 'u')});const fit=array<u32,4>(${fit.map((s) => s + 'u')});
  fn hash(i:u32)->f32{var x=i*747796405u+2891336453u;x=((x>>((x>>28u)+4u))^x)*277803737u;return f32((x>>22u)^x)/4294967295.;}`
  // args: 0..3 pieces to draw (vertices, instances), 4..7 cards, 8..11 pieces to renew, 12..15 groups to lay in, 16..19 rings,
  // 20..23 taken on the sheet, 24 triangles as shapes, 25 renewed, 26 renewed triangles, 27 wishes left, 28 copies in view, 29 with a kept picture, 32..47 wishes by how far off.
  const choose = head + `
  @group(0) @binding(0) var<uniform> look:Look;@group(0) @binding(1) var<storage,read> copies:array<Copy>;@group(0) @binding(2) var<storage,read> kinds:array<f32>;
  @group(0) @binding(3) var<storage,read_write> state:array<State>;@group(0) @binding(4) var<storage,read_write> owner:array<u32>;@group(0) @binding(5) var<storage,read_write> pieces:array<vec4u>;
  @group(0) @binding(6) var<storage,read_write> renew:array<vec4u>;@group(0) @binding(7) var<storage,read_write> renewed:array<vec4u>;@group(0) @binding(8) var<storage,read_write> cards:array<vec2u>;@group(0) @binding(9) var<storage,read_write> args:array<atomic<u32>>;
  struct View{see:bool,small:bool,size:u32,tris:u32,dots:f32,away:f32,};
  fn viewOf(i:u32)->View{var v:View;let c=copies[i];let to=c.at-look.eye.xyz;let z=dot(to,look.ahead.xyz);v.away=length(to);v.see=false;
    let x=abs(dot(to,look.right.xyz));let y=abs(dot(to,look.up.xyz));
    if(z<-c.r||x-look.right.w*z>c.r*1.4||y-look.up.w*z>c.r*1.4){return v;}
    let near=max(v.away-c.r,.5);v.dots=2.*c.r/(look.slope*v.away);
    v.small=v.dots<=62.&&v.away>3.*c.r;
    // Most of what is far stands behind something. So only a share of it is there, for both ways.
    if(v.small&&hash(i)>look.seen){return v;}
    let k=log2(.75*look.slope*near*1000.);let n=u32(clamp(floor(k),0.,15.));v.tris=u32(kinds[u32(c.kind)*16u+n]);
    v.see=v.tris>0u;v.size=select(select(select(3u,2u,v.dots<=30.),1u,v.dots<=14.),0u,v.dots<=6.);return v;}
  // How far off a kept picture is by now, in dots.
  fn off(i:u32,v:View)->f32{let s=state[i];if(s.frame==0u||(s.size!=v.size&&s.size!=v.size+1u)||owner[s.slot]!=i+1u){return 99.;}
    let c=copies[i];let a=c.at-look.eye.xyz;let b=c.at-s.eye;return .5*v.dots*max(length(a/length(a)-b/length(b)),abs(length(a)/length(b)-1.)*.5);}
  // First: which are drawn anew.
  @compute @workgroup_size(64) fn wish(@builtin(global_invocation_id) g:vec3u){let i=g.x+g.y*65536u;if(i>=${many}u){return;}let v=viewOf(i);if(!v.see||!v.small){return;}
    let by=off(i,v);if(by<.75){return;}
    // Those without any come before those that are a little off, and the nearer ones first.
    let place=u32(clamp(select((by-.75)*8.,8.+v.dots/8.,by>90.),0.,15.));atomicAdd(&args[32u+place],v.tris);
    if(place<u32(look.limit)||(place==u32(look.limit)&&hash(i+look.frame*7919u)>fract(look.limit))){atomicAdd(&args[27],1u);return;}
    let was=atomicAdd(&args[26],v.tris);if(was>look.share){atomicAdd(&args[27],1u);return;}
    let n=atomicAdd(&args[20u+v.size],1u);if(n>=fit[v.size]){atomicAdd(&args[27],1u);return;}
    let r=atomicAdd(&args[25],1u);
    let slot=firstSlot[v.size]+atomicAdd(&args[16u+v.size],1u)%slots[v.size];
    owner[slot]=i+1u;state[i]=State(look.eye.xyz,slot,look.frame,v.size,0u,0u);
    renewed[r]=vec4u(i,v.size,n,slot);
    let p=(v.tris+31u)/32u;let at=atomicAdd(&args[9],p);for(var k=0u;k<p;k++){if(at+k<${2 ** 17}u){renew[at+k]=vec4u(i,k*32u,v.tris,r);}}}
  // Then: how each is drawn.
  @compute @workgroup_size(64) fn main(@builtin(global_invocation_id) g:vec3u){let i=g.x+g.y*65536u;if(i>=${many}u){return;}let v=viewOf(i);if(!v.see){return;}atomicAdd(&args[28],1u);
    if(look.kept>0u&&v.small&&off(i,v)<2.){atomicAdd(&args[29],1u);cards[atomicAdd(&args[5],1u)]=vec2u(i,state[i].slot);return;}
    let p=(v.tris+31u)/32u;
    // Of a large thing the same share shows, a part here and a part there. Both ways draw it like that.
    if(!v.small){for(var k=0u;k<p;k+=8u){if(hash(i*31u+k)>look.seen){continue;}let n=min(8u,p-k);atomicAdd(&args[24],32u*n);let at=atomicAdd(&args[1],n);for(var j=0u;j<n;j++){if(at+j<${2 ** 20}u){pieces[at+j]=vec4u(i,(k+j)*32u,v.tris,0u);}}}return;}
    atomicAdd(&args[24],v.tris);let at=atomicAdd(&args[1],p);for(var k=0u;k<p;k++){if(at+k<${2 ** 20}u){pieces[at+k]=vec4u(i,k*32u,v.tris,0u);}}}
  @compute @workgroup_size(1) fn last(){atomicStore(&args[0],96u);atomicStore(&args[4],6u);atomicStore(&args[8],96u);atomicStore(&args[1],min(atomicLoad(&args[1]),${2 ** 20}u));atomicStore(&args[9],min(atomicLoad(&args[9]),${2 ** 17}u));}
  @compute @workgroup_size(1) fn first(){for(var i=0u;i<48u;i++){if(i<16u||i>19u){atomicStore(&args[i],0u);}}}
  @compute @workgroup_size(1) fn between(){atomicStore(&args[8],96u);atomicStore(&args[9],min(atomicLoad(&args[9]),${2 ** 17}u));atomicStore(&args[12],atomicLoad(&args[25]));atomicStore(&args[13],1u);atomicStore(&args[14],1u);}`
  // A lumpy ball of as many triangles, and a finish of so many looks one after the other.
  const shape = head + `@group(0) @binding(0) var<uniform> look:Look;@group(0) @binding(1) var<storage,read> copies:array<Copy>;@group(0) @binding(2) var<storage,read> pieces:array<vec4u>;@group(0) @binding(3) var noise:texture_2d<f32>;@group(0) @binding(4) var smooth_:sampler;@group(0) @binding(5) var<storage,read> renewed:array<vec4u>;
  struct O{@invariant @builtin(position) p:vec4f,@location(0) n:vec3f,@location(1) w:vec3f,};
  fn corner(v:u32,p:vec4u)->O{let c=copies[p.x];let t=p.y+v/3u;var o:O;if(t>=p.z){o.p=vec4f(0.);return o;}
    let across=max(2u,u32(ceil(sqrt(f32(p.z)/2.))));let q=t/2u;let k=v%3u+3u*(t&1u);let at=vec2f(f32(q%across)+f32(k==1u||k==2u||k==4u),f32(q/across)+f32(k==2u||k==4u||k==5u))/f32(across);
    let a=at.x*6.2832;let b=(at.y-.5)*3.1416;let n=vec3f(cos(a)*cos(b),sin(b),sin(a)*cos(b));let lump=.75+.25*sin(n.x*9.+f32(p.x))*sin(n.y*7.)*sin(n.z*8.);
    o.n=n;o.w=c.at+n*c.r*lump;o.p=look.clip*vec4f(o.w,1.);return o;}
  @vertex fn main(@builtin(vertex_index) v:u32,@builtin(instance_index) i:u32)->O{return corner(v,pieces[i]);}
  // On the sheet: seen from here, straight at it, in its own place.
  @vertex fn anew(@builtin(vertex_index) v:u32,@builtin(instance_index) i:u32)->O{let p=pieces[i];var o=corner(v,p);let c=copies[p.x];let r=renewed[p.w];if(p.y+v/3u>=p.z){return o;}
    let f=normalize(c.at-look.eye.xyz);let x=normalize(cross(f,vec3f(0.,1.,0.)));let y=cross(x,f);let to=o.w-look.eye.xyz;let z=dot(to,f);let away=length(c.at-look.eye.xyz);
    let s=f32(sizes[r.y]);let q=vec2f(dot(to,x),-dot(to,y))/z*away/(c.r*1.06);let across=512u/sizes[r.y];
    let at=(vec2f(f32(r.y*512u+(r.z%across)*sizes[r.y]),f32((r.z/across)*sizes[r.y]))+(q*.5+.5)*s)/vec2f(${sheetW}.,${sheetH}.);
    o.p=vec4f(at.x*2.-1.,1.-at.y*2.,clamp((z-away)/(2.2*c.r)+.5,.01,.99),1.);return o;}
  @fragment fn finish(o:O)->@location(0) vec4f{var c=o.n*.5+.5;var u=o.w.xz*.13+o.w.y*.21;${Array.from({ length: looks }, (_, i) => `{let x=textureSampleLevel(noise,smooth_,u*${(1.1 + 0.13 * i).toFixed(2)}+c.xy*.03,0.).xyz;c=mix(c,x,.06)+.01*sin(c.yzx*${3 + i}.)*sqrt(abs(c.zxy)+.01);}`).join('')}
    let l=.25+.75*max(0.,dot(normalize(o.n),vec3f(.45,.75,.48)));return vec4f(c*l,1.);}
  @fragment fn bare(o:O){}`
  // From the sheet to its place. The fourth number is how deep, nought where nothing is.
  const lay = head + `@group(0) @binding(0) var<storage,read> renewed:array<vec4u>;@group(0) @binding(1) var from_:texture_2d<f32>;@group(0) @binding(2) var deep:texture_depth_2d;@group(0) @binding(3) var to:texture_storage_2d<rgba16float,write>;
  @compute @workgroup_size(16,16) fn main(@builtin(local_invocation_id) l:vec3u,@builtin(workgroup_id) g:vec3u){let r=renewed[g.x];let s=sizes[r.y];let n=s/16u;if(g.y>=n*n){return;}
    let p=vec2u(g.y%n,g.y/n)*16u+l.xy;let across=512u/s;let a=vec2u(r.y*512u+(r.z%across)*s,(r.z/across)*s)+p;let k=r.w-firstSlot[r.y];let w=${wide}u/s;
    let z=textureLoad(deep,a,0);textureStore(to,vec2u((k%w)*s,top[r.y]+(k/w)*s)+p,vec4f(textureLoad(from_,a,0).rgb,select(z,0.,z>=1.)));}`
  const card = head + `@group(0) @binding(0) var<uniform> look:Look;@group(0) @binding(1) var<storage,read> copies:array<Copy>;@group(0) @binding(2) var<storage,read> cards:array<vec2u>;@group(0) @binding(3) var<storage,read> state:array<State>;@group(0) @binding(4) var atlas:texture_2d<f32>;
  struct O{@builtin(position) p:vec4f,@location(0) uv:vec2f,@location(1) @interpolate(flat) box:vec4f,@location(2) @interpolate(flat) z:vec4f,};
  @vertex fn main(@builtin(vertex_index) v:u32,@builtin(instance_index) i:u32)->O{let k=cards[i];let c=copies[k.x];let s=state[k.x];let e=vec2f(f32(v==1u||v==2u||v==4u),f32(v==2u||v==4u||v==5u));
    let f=normalize(c.at-s.eye);let x=normalize(cross(f,vec3f(0.,1.,0.)));let y=cross(x,f);let q=(e*2.-1.)*c.r*1.06;let w=c.at+x*q.x-y*q.y;
    var o:O;o.p=look.clip*vec4f(w,1.);let n=k.y-firstSlot[s.size];let size=sizes[s.size];let across=${wide}u/size;o.box=vec4f(f32((n%across)*size),f32(top[s.size]+(n/across)*size),f32(size),0.);o.uv=e*f32(size);
    o.z=vec4f(dot(c.at-look.eye.xyz,look.ahead.xyz),2.2*c.r,look.clip[3][2],0.);return o;}
  struct F{@location(0) c:vec4f,@builtin(frag_depth) z:f32,};
  @fragment fn finish(o:O)->F{let u=o.uv-.5;let b=floor(u);let f=u-b;var c=vec3f(0.);var a=0.;var z=9.;
    for(var k=0;k<4;k++){let e=vec2f(f32(k&1),f32(k>>1));let p=b+e;if(any(p<vec2f(0.))||any(p>=vec2f(o.box.z))){continue;}let t=textureLoad(atlas,vec2u(o.box.xy+p),0);if(t.a<=0.){continue;}let w=mix(1.-f.x,f.x,e.x)*mix(1.-f.y,f.y,e.y);c+=w*t.rgb;a+=w;z=min(z,t.a);}
    if(a<.13){discard;}var r:F;r.c=vec4f(c/a,a);r.z=clamp(o.z.z/(o.z.x+(z-.5)*o.z.y),0.,1.);return r;}`
  const M = (code) => d.createShaderModule({ code }), auto = 'auto'
  const cm = M(choose), sm = M(shape), lm = M(lay), dm = M(card)
  const layout = d.createBindGroupLayout({ entries: ['uniform', 'read-only-storage', 'read-only-storage', ...Array(7).fill('storage')].map((type, binding) => ({ binding, visibility: 4, buffer: { type } })) })
  const pl = d.createPipelineLayout({ bindGroupLayouts: [layout] }), comp = Object.fromEntries(['first', 'wish', 'between', 'main', 'last'].map((n) => [n, d.createComputePipeline({ layout: pl, compute: { module: cm, entryPoint: n } })]))
  const drawL = d.createBindGroupLayout({ entries: [{ binding: 0, visibility: 3, buffer: { type: 'uniform' } }, { binding: 1, visibility: 1, buffer: { type: 'read-only-storage' } }, { binding: 2, visibility: 1, buffer: { type: 'read-only-storage' } }, { binding: 3, visibility: 2, texture: {} }, { binding: 4, visibility: 2, sampler: {} }, { binding: 5, visibility: 1, buffer: { type: 'read-only-storage' } }] })
  const drawP = d.createPipelineLayout({ bindGroupLayouts: [drawL] })
  const depth = (compare, write) => ({ format: 'depth32float', depthCompare: compare, depthWriteEnabled: write })
  const bare = d.createRenderPipeline({ layout: drawP, vertex: { module: sm, entryPoint: 'main' }, fragment: { module: sm, entryPoint: 'bare', targets: [] }, depthStencil: depth('greater', true), multisample: { count: 4 } })
  const main = d.createRenderPipeline({ layout: drawP, vertex: { module: sm, entryPoint: 'main' }, fragment: { module: sm, entryPoint: 'finish', targets: [{ format: HDR }] }, depthStencil: depth('equal', false), multisample: { count: 4 } })
  const anew = d.createRenderPipeline({ layout: drawP, vertex: { module: sm, entryPoint: 'anew' }, fragment: { module: sm, entryPoint: 'finish', targets: [{ format: HDR }] }, depthStencil: depth('less', true) })
  const layIn = d.createComputePipeline({ layout: auto, compute: { module: lm, entryPoint: 'main' } })
  const cardP = d.createRenderPipeline({ layout: auto, vertex: { module: dm, entryPoint: 'main' }, fragment: { module: dm, entryPoint: 'finish', targets: [{ format: HDR }] }, depthStencil: depth('greater', true), multisample: { count: 4, alphaToCoverageEnabled: true } })
  const noise = d.createTexture({ size: [1024, 1024], format: 'rgba8unorm', usage: 6 }), px = new Uint8Array(4 * 1024 * 1024); for (let i = 0, x = 7; i < px.length; i++) px[i] = (x = (x * 48271) % 2147483647) >> 8
  d.queue.writeTexture({ texture: noise }, px, { bytesPerRow: 4096 }, [1024, 1024])
  const sampler = d.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeU: 'repeat', addressModeV: 'repeat' })
  const e = (list) => list.map((r, binding) => ({ binding, resource: r instanceof GPUBuffer ? { buffer: r } : r }))
  const G = { choose: d.createBindGroup({ layout, entries: e([B.look, B.copies, B.kinds, B.state, B.owner, B.pieces, B.renew, B.renewed, B.cards, B.args]) }),
    draw: d.createBindGroup({ layout: drawL, entries: e([B.look, B.copies, B.pieces, noise.createView(), sampler, B.renewed]) }), anew: d.createBindGroup({ layout: drawL, entries: e([B.look, B.copies, B.renew, noise.createView(), sampler, B.renewed]) }),
    lay: d.createBindGroup({ layout: layIn.getBindGroupLayout(0), entries: e([B.renewed, sheet.createView(), sheetZ.createView(), atlas.createView()]) }), card: d.createBindGroup({ layout: cardP.getBindGroupLayout(0), entries: e([B.look, B.copies, B.cards, B.state, atlas.createView()]) }) }
  const colour = d.createTexture({ size: [W, H], format: HDR, sampleCount: 4, usage: 16 }).createView(), flatT = d.createTexture({ size: [W, H], format: HDR, usage: 16 | 1 | 4 }), flat = flatT.createView(), deep = d.createTexture({ size: [W, H], format: 'depth32float', sampleCount: 4, usage: 16 }).createView()
  const look = new Float32Array(64), whole = new Uint32Array(look.buffer)
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => a.map((x) => x / Math.hypot(...a)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  let frame = 1, limit = 0
  function aim(eye, yaw, pitch, kept, slope, seen, some = share) {
    const y = (yaw * Math.PI) / 180, p = (pitch * Math.PI) / 180, f = [Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)], r = unit(cross(f, [0, 1, 0])), u = cross(r, f), ty = (slope * 1300) / 2, tx = (ty * W) / H, near = 0.2
    // Depth is turned: one at the near side, nought far off.
    for (let k = 0; k < 3; k++) { look[4 * k] = r[k] / tx; look[4 * k + 1] = u[k] / ty; look[4 * k + 2] = 0; look[4 * k + 3] = f[k] }
    look.set([-dot(r, eye) / tx, -dot(u, eye) / ty, near, -dot(f, eye)], 12); look.set([...eye, 0], 16); look.set([...r, tx], 20); look.set([...u, ty], 24); look.set([...f, 0], 28)
    look[32] = (slope * 1300) / H; whole[33] = frame++; whole[34] = +kept; whole[35] = some; look.set([W, H, seen, limit], 36); d.queue.writeBuffer(B.look, 0, look)
  }
  const query = d.features.has('timestamp-query') ? d.createQuerySet({ type: 'timestamp', count: 12 }) : undefined, times = d.createBuffer({ size: 96, usage: 512 | 4 })
  const stamp = (a) => (query ? { timestampWrites: { querySet: query, beginningOfPassWriteIndex: a, endOfPassWriteIndex: a + 1 } } : {})
  function draw(kept, back) {
    const c = d.createCommandEncoder(), groups = [Math.min(65536, many) / 64, Math.ceil(many / 65536)]
    let p = c.beginComputePass(stamp(0)); p.setBindGroup(0, G.choose); const run = (n, x = 1, y = 1) => { p.setPipeline(comp[n]); p.dispatchWorkgroups(x, y) }
    run('first'); if (kept) { run('wish', ...groups); run('between') } p.end()
    if (kept) {
      p = c.beginRenderPass({ colorAttachments: [{ view: sheet.createView(), loadOp: 'clear', storeOp: 'store' }], depthStencilAttachment: { view: sheetZ.createView(), depthLoadOp: 'clear', depthClearValue: 1, depthStoreOp: 'store' }, ...stamp(2) }); p.setPipeline(anew); p.setBindGroup(0, G.anew); p.drawIndirect(B.args, 32); p.end()
      p = c.beginComputePass(stamp(4)); p.setPipeline(layIn); p.setBindGroup(0, G.lay); c.copyBufferToBuffer && 0; p.dispatchWorkgroupsIndirect(B.groups, 0); p.end()
    }
    p = c.beginComputePass(stamp(6)); p.setBindGroup(0, G.choose); run('main', ...groups); run('last'); p.end()
    p = c.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: deep, depthLoadOp: 'clear', depthClearValue: 0, depthStoreOp: 'store' }, ...stamp(8) }); p.setPipeline(bare); p.setBindGroup(0, G.draw); p.drawIndirect(B.args, 0); p.end()
    p = c.beginRenderPass({ colorAttachments: [{ view: colour, resolveTarget: flat, loadOp: 'clear', clearValue: [.5, .62, .75, 1], storeOp: 'discard' }], depthStencilAttachment: { view: deep, depthLoadOp: 'load', depthStoreOp: 'store' }, ...stamp(10) }); p.setPipeline(main); p.setBindGroup(0, G.draw); p.drawIndirect(B.args, 0); if (kept) { p.setPipeline(cardP); p.setBindGroup(0, G.card); p.drawIndirect(B.args, 16) } p.end()
    if (back) { c.copyBufferToBuffer(B.args, 0, back, 0, 192); if (query) { c.resolveQuerySet(query, 0, 12, times, 0); c.copyBufferToBuffer(times, 0, back, 192, 96) } }
    d.queue.submit([c.finish()])
  }
  // Laying in needs so many groups one way for each picture and so many for the parts of the largest one. Those beyond do nothing.
  B.groups = buf(16, S | I); const fixB = d.createComputePipeline({ layout: auto, compute: { module: M(`@group(0) @binding(0) var<storage,read_write> a:array<u32>;@group(0) @binding(1) var<storage,read_write> b:array<u32>;@compute @workgroup_size(1) fn main(){b[0]=a[25];b[1]=64u;b[2]=1u;}`), entryPoint: 'main' } }), fixG = d.createBindGroup({ layout: fixB.getBindGroupLayout(0), entries: e([B.args, B.groups]) })
  const plainDraw = draw; const old = comp.between
  // `between` is followed by the count for laying in.
  const make = d.createCommandEncoder.bind(d); d.createCommandEncoder = (...a) => { const c = make(...a), begin = c.beginComputePass.bind(c); c.beginComputePass = (o) => { const p = begin(o), end = p.end.bind(p), set = p.setPipeline.bind(p); let fix = false; p.setPipeline = (x) => { fix = x === old; set(x) }; p.end = () => { if (fix) { set(fixB); p.setBindGroup(0, fixG); p.dispatchWorkgroups(1) } end() }; return p }; return c }
  const backs = Array.from({ length: 4 }, () => d.createBuffer({ size: 288, usage: 1 | 8 })), rowsOut = [], pictures = []
  async function tell(b) { await b.mapAsync(1); const all = b.getMappedRange().slice(0), u = new Uint32Array(all, 0, 48), t = new BigUint64Array(all, 192); b.unmap(); return { u, t } }
  // What is wished for in one picture says from where on the next one renews, so that the share is enough.
  function learn(u) { let sum = 0; limit = 0; for (let i = 15; i >= 0; i--) { if (sum + u[32 + i] > share) { limit = i + Math.min(.99, 1 - (share - sum) / u[32 + i]); break } sum += u[32 + i] } }
  const reset = () => { d.queue.writeBuffer(B.state, 0, new Uint8Array(many * 32)); d.queue.writeBuffer(B.owner, 0, new Uint8Array(4 * allSlots)); d.queue.writeBuffer(B.args, 0, new Uint8Array(256)); limit = 0 }
  const ways = { air: [[0, 45, -250], 180, -14, [0, 0, 1], .52e-3], glide: [[-110, 20, -60], 150, -12, unit([.5, 0, .87]), .52e-3], entrance: [[0, 1.62, -190], 180, 0, [0, 0, 1], .52e-3], moser: [[183.6, 1.62, -182.9], 268, -6, [-1, 0, 0], .52e-3], river: [[0, 61, -250], 180, 14, [0, 0, 1], 1.41e-3] }
  for (const [name, [at, yaw, pitch, go, slope]] of Object.entries(ways)) {
    if (only && !only.split(',').includes(name)) continue
    for (const [speed, kept, note] of name === 'air' || name === 'river' ? [[30, 0], [30, 1], [90, 1], [30, 1, 'jump'], [30, 0]] : [[1.5, 0], [1.5, 1], [8, 1], [8, 1, 'jump'], [1.5, 0]]) {
      reset(); const ms = [], parts = [], news = []; let u = new Uint32Array(48), begun = performance.now(), ends = begun, most = 0
      const warm = note ? 0 : gpu ? 90 : 6, wait = []
      for (let i = 0; i < warm + N; i++) {
        const t = ((note ? i : i - warm) / 60) * speed, eye = at.map((x, k) => x + go[k] * t)
        aim(eye, yaw + Math.sin(i / 25) * 6, pitch, kept, slope, note || i >= warm ? 1 / 3 : 1 / 3, !note && i < warm - (gpu ? 20 : 2) ? 1e9 : share)
        const b = backs[i % 4]; draw(kept, b)
        wait.push(tell(b).then((r) => { const now = performance.now(); if (i >= warm) { ms.push(now - ends); if (query) { const at = (k) => Number(r.t[k + 1] - r.t[k]) / 1e6; parts.push([at(0), kept ? at(2) : 0, kept ? at(4) : 0, at(6), at(8), at(10)]) } news.push([r.u[25], r.u[26], r.u[27], r.u[24], r.u[29], r.u[28]]) } ends = now; if (kept) learn(r.u); u = r.u }))
        // Two pictures on the way at a time, so that the card never waits.
        if (wait.length > 1) await wait.shift()
      }
      await Promise.all(wait)
      const s = [...ms].sort((a, b) => a - b), q = (p) => +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2), mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, col = (l, k) => mean(l.map((r) => r[k]))
      const row = { place: name, 'm/s': speed, way: (kept ? 'kept' : 'shapes') + (note ? ' ' + note : ''), ms: +mean(ms).toFixed(2), half: q(.5), 'one in 20': q(.95), 'one in 100': q(.99), slowest: q(1), 'triangles k': Math.round(col(news, 3) / 1e3), copies: Math.round(col(news, 5)), kept: Math.round(col(news, 4)), 'renewed a picture': Math.round(col(news, 0)), 'renewed most': Math.max(...news.map((n) => n[0])), 'its triangles k': Math.round(col(news, 1) / 1e3), 'waiting': Math.round(col(news, 2)) }
      if (note) { const done = news.findIndex((n) => n[2] < 0.02 * n[5]); row['pictures until filled'] = done; row['first ten ms'] = +mean(ms.slice(0, 10)).toFixed(2) }
      if (query) ['wish', 'anew', 'lay in', 'choose', 'bare', 'main'].forEach((n, k) => (row[n] = +col(parts, k).toFixed(2)))
      rowsOut.push(row); console.log(JSON.stringify(row))
      if (show) { const c = document.querySelector('canvas'); c.width = W; c.height = H; const bytes = Math.ceil((8 * W) / 256) * 256, b = d.createBuffer({ size: bytes * H, usage: 1 | 8 }), k = d.createCommandEncoder(); k.copyTextureToBuffer({ texture: flatT }, { buffer: b, bytesPerRow: bytes }, [W, H]); d.queue.submit([k.finish()]); await b.mapAsync(1); const h = new Uint16Array(b.getMappedRange()), im = new ImageData(W, H), half = (v) => { const e = (v >> 10) & 31, f = v & 1023; return (e ? 2 ** (e - 15) * (1 + f / 1024) : f * 2 ** -24) }
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 4; k++) im.data[4 * (y * W + x) + k] = k === 3 ? 255 : 255 * Math.min(1, half(h[(y * bytes) / 2 + 4 * x + k])) ** .45
        c.getContext('2d').putImageData(im, 0, 0); pictures.push({ name: `${name}-${speed}-${row.way.replace(' ', '-')}`, png: c.toDataURL() }) }
    }
  }
  if (wrong) throw Error(wrong + ' errors on the card, so no time counts')
  return { rows: rowsOut, pictures, megabytes: (wide * tall * 8) / 2 ** 20 }
}
