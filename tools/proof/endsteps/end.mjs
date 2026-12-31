// The last steps over the whole screen, timed and compared: laying the smaller picture out larger, then steadying it (two
// passes at full size, as live), beside one pass that does both straight from the samples. With --gpu it takes times.
//   node end.mjs [--gpu] [--out=<folder>] [--spread=1.2] [--n=60]      a page of its own, opens no site
import { chromium } from 'playwright'
import { existsSync, writeFileSync } from 'node:fs'
const option = (n, or) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
const gpu = process.argv.includes('--gpu'), local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(gpu ? { channel: 'chromium' } : {}), ...(existsSync(local) ? { executablePath: local } : {}),
  args: gpu ? ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--enable-webgpu-developer-features']
    : ['--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--disable-gpu-watchdog'],
})
const page = await browser.newPage(); page.setDefaultTimeout(0)
page.on('pageerror', (e) => console.log('ERROR', e.message)); page.on('console', (m) => console.log(m.text().slice(0, 900)))
await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>t</title>' }))
await page.goto('http://localhost:9/')
const got = await page.evaluate(trial, { gpu, N: +option('n', gpu ? 60 : 8), spread: +option('spread', 1.2), W: gpu ? 3024 : 756, H: gpu ? 1964 : 491, w: gpu ? 1392 : 348, h: gpu ? 904 : 226 })
for (const p of got.pictures) writeFileSync(option('out', '.') + `/${p.name}.png`, Buffer.from(p.png.split(',')[1], 'base64'))
console.table(got.rows); writeFileSync(option('out', '.') + '/end.json', JSON.stringify(got.rows, null, 1)); await browser.close()

async function trial({ gpu, N, spread, W, H, w, h }) {
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })
  const d = await adapter.requestDevice({ requiredFeatures: ['timestamp-query', 'rg11b10ufloat-renderable'].filter((f) => adapter.features.has(f)) })
  let wrong = 0; d.onuncapturederror = (e) => wrong++ < 4 && console.log(e.error.message)
  const tex = (size, format, usage, sampleCount = 1) => d.createTexture({ size, format, usage, sampleCount })
  const HDR = 'rg11b10ufloat', KEPT = 'rgba16float'
  const T = 16 | 4, scene = tex([w, h], HDR, T, 4), mean = tex([w, h], HDR, T), large = tex([W, H], 'rgb10a2unorm', T), calm = tex([w, h], KEPT, T)
  let now = tex([W, H], KEPT, T), past = tex([W, H], KEPT, T)
  // The truth: the same scene with four samples in each dot of a picture four times as wide and high as the screen, in parts.
  const linear = d.createSampler({ minFilter: 'linear', magFilter: 'linear' })
  const uniform = d.createBuffer({ size: 64, usage: 64 | 8 }), shot = d.createBuffer({ size: 32, usage: 64 | 8 })
  // Slender leaves and twigs before a bright sky, many thinner than a dot, and a few large ones.
  const many = gpu ? 160000 : 10000, code = `struct S{pan:vec2f,scale:vec2f,shift:vec2f,a:vec2f};@group(0) @binding(0) var<uniform> s:S;
  struct V{@builtin(position) p:vec4f,@location(0) @interpolate(flat) c:vec3f};
  fn r(i:u32)->f32{var x=i*747796405u+2891336453u;x=((x>>((x>>28u)+4u))^x)*277803737u;return f32((x>>22u)^x)/4294967295.;}
  @vertex fn v(@builtin(vertex_index) i:u32)->V{let t=i/3u;let k=i%3u;let big=select(1.,14.,r(9u*t+5u)>.995);
    let at=vec2f(r(9u*t),r(9u*t+1u))*2.4-1.2;let turn=r(9u*t+2u)*6.283;let long=${gpu ? '.012' : '.03'}*(.4+r(9u*t+3u))*big;let thin=long*mix(.06,.35,r(9u*t+4u));
    let q=array(vec2f(-1.,-1.),vec2f(1.,0.),vec2f(-1.,1.))[k]*vec2f(long,thin);let o=vec2f(q.x*cos(turn)-q.y*sin(turn),q.x*sin(turn)+q.y*cos(turn));
    let l=mix(.03,.8,r(9u*t+6u)*r(9u*t+7u));let p=(at+o*vec2f(1.,1.54)+s.pan)*s.scale+s.shift;return V(vec4f(p,.5,1.),vec3f(.5*l,l,.25*l)*mix(1.,3.,step(.97,r(9u*t+8u))));}
  @fragment fn f(i:V)->@location(0) vec4f{return vec4f(i.c,1.);}`
  const m = d.createShaderModule({ code }), draw = d.createRenderPipeline({ layout: 'auto', vertex: { module: m }, fragment: { module: m, targets: [{ format: HDR }] }, multisample: { count: 4 } })
  const bindDraw = d.createBindGroup({ layout: draw.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: shot } }] })
  const whole = `struct V{@builtin(position) p:vec4f,@location(0) st:vec2f};@vertex fn v(@builtin(vertex_index) i:u32)->V{let q=vec2f(f32((i<<1u)&2u),f32(i&2u));return V(vec4f(q*2.-1.,0.,1.),vec2f(q.x,1.-q.y));}`
  const says = `struct U{moved:vec2f,pixels:vec2f,fresh:f32,spread:f32,scarce:f32,gain:f32,back:vec4f};@group(0) @binding(0) var<uniform> u:U;
  fn grey(c:vec3f)->f32{return dot(c,vec3f(.2126,.7152,.0722));}fn squeeze(c:vec3f)->vec3f{return c/(1.+grey(c));}fn expand(c:vec3f)->vec3f{return c/max(.02,1.-grey(c));}`
  const stretching = (one) => `
    const places=array(vec2f(.375,.125),vec2f(.875,.375),vec2f(.125,.625),vec2f(.625,.875));
    struct Laid{c:vec3f,a:f32,mean:vec3f,spread:vec3f};
    fn lay(q:vec2f)->Laid{
      let size=vec2f(textureDimensions(t));let p=q*size*u.pixels;let last=vec2i(size)-1;let own=vec2i(p);
      var lean=vec2f(0.);var sum=0.;var square=0.;let ways=array(vec2i(0),vec2i(1,0),vec2i(-1,0),vec2i(0,1),vec2i(0,-1));
      for(var k=0;k<5;k++){let l=grey(textureLoad(means,clamp(own+ways[k],vec2i(0),last),0).rgb);let light=l/(1.+l);lean+=light*vec2f(ways[k]);sum+=light;square+=light*light;}
      let differ=square-sum*sum/5.;
      if(differ<1e-7){let c=textureLoad(means,clamp(own,vec2i(0),last),0).rgb;return Laid(c,1.,squeeze(c),vec3f(0.));}
      let clean=smoothstep(.5,.75,dot(lean,lean)/(2.*max(differ,1e-6)));let across=lean/max(length(lean),1e-6);
      let along=1./(.3+.5*clean);let more=1./.3-along;let first=vec2i(floor(p-.5));
      var all=vec4f(0.);var best=9.;let scale=1./(u.pixels.x*size.x);var m1=vec4f(0.);var m2=vec3f(0.);
      for(var y=0;y<2;y++){for(var x=0;x<2;x++){let one=first+vec2i(x,y);let from_=vec2f(one)-p;let at=clamp(one,vec2i(0),last);
        for(var k=0;k<4;k++){let off=from_+places[k];let far=dot(off,across);let dd=dot(off,off);let near=1.-dd*along-far*far*more;best=min(best,dd);
          ${one ? `let w=max(0.,1.-dd*1.2);if(w>0.||near>0.){let c=textureLoad(t,at,k).rgb;let n=max(near,0.);all+=vec4f(c,1.)*n*n;let s=squeeze(c);m1+=vec4f(s,1.)*w;m2+=s*s*w;}` : `if(near>0.){all+=vec4f(textureLoad(t,at,k).rgb,1.)*near*near;}`}
        }}}
      ${one ? 'let mean=m1.rgb/max(m1.a,1e-6);let sp=sqrt(max(vec3f(0.),m2/max(m1.a,1e-6)-mean*mean));' : 'let mean=vec3f(0.);let sp=mean;'}
      return Laid(all.rgb/max(all.a,1e-6),exp(-2.*best*scale*scale),mean,sp);
    }`
  const steadying = `
    fn seen(uv:vec2f,size:vec2f)->vec4f{let p=uv*size;let c=floor(p-.5)+.5;let f=p-c;let keen=.62;
      let a=keen*f*(-1.+f*(2.-f));let b=1.+f*f*(keen-3.+(2.-keen)*f);let dd=f*(keen+f*(3.-2.*keen+(keen-2.)*f));let e=keen*f*f*(f-1.);
      let w=b+dd;let m=(c+dd/w)/size;let l=(c-1.)/size;let r=(c+2.)/size;let middle=textureSampleLevel(past,s,m,0.);
      let sum=vec4f(textureSampleLevel(past,s,vec2f(m.x,l.y),0.).rgb,1.)*w.x*a.y+vec4f(textureSampleLevel(past,s,vec2f(l.x,m.y),0.).rgb,1.)*a.x*w.y+vec4f(middle.rgb,1.)*w.x*w.y
       +vec4f(textureSampleLevel(past,s,vec2f(r.x,m.y),0.).rgb,1.)*e.x*w.y+vec4f(textureSampleLevel(past,s,vec2f(m.x,r.y),0.).rgb,1.)*w.x*e.y;
      return vec4f(max(vec3f(0.),sum.rgb/sum.a),middle.a);}
    fn steady(st:vec2f,here:vec3f,a:f32,mean:vec3f,spread:vec3f)->vec4f{
      let told=textureSampleLevel(calm,s,st,0.);let plain=expand(here);let dim=mix(told.x,1.,.7*smoothstep(.45,1.5,grey(plain*u.gain)))*told.y;
      if(u.fresh>.5){return vec4f(plain,dim);}let uv=st+u.moved;let part=u.scarce*a;
      if(part>.99||any(uv<vec2f(0.))||any(uv>vec2f(1.))){return vec4f(plain,dim);}
      let kept=seen(uv,1./u.pixels);let old=squeeze(kept.rgb);let away=abs((old-mean)/max(spread,vec3f(1e-4)));
      let bound=mean+(old-mean)/max(1.,max(away.x,max(away.y,away.z)));let held=clamp(kept.a,dim-.35,dim+.35);
      return vec4f(expand(mix(bound,here,part)),mix(held,dim,part));}`
  const pass = (code, format) => { const module = d.createShaderModule({ code: whole + says + code }); return d.createRenderPipeline({ layout: 'auto', vertex: { module }, fragment: { module, targets: [].concat(format).map((format) => ({ format })) } }) }
  const lay = pass(`@group(0) @binding(1) var t:texture_multisampled_2d<f32>;@group(0) @binding(2) var means:texture_2d<f32>;${stretching(false)}
    @fragment fn f(i:V)->@location(0) vec4f{let l=lay(i.p.xy);return vec4f(sqrt(squeeze(l.c)),floor(l.a*3.+fract(52.9829189*fract(dot(i.p.xy,vec2f(.06711056,.00583715)))))/3.);}`, 'rgb10a2unorm')
  const steady = pass(`@group(0) @binding(1) var drawn:texture_2d<f32>;@group(0) @binding(2) var calm:texture_2d<f32>;@group(0) @binding(3) var past:texture_2d<f32>;@group(0) @binding(4) var s:sampler;${steadying}
    @fragment fn f(i:V)->@location(0) vec4f{let o=textureLoad(drawn,vec2i(i.p.xy),0);let here=o.rgb*o.rgb;var sum=here;var square=here*here;
      for(var k=0;k<4;k++){let r=textureSampleLevel(drawn,s,i.st+(vec2f(f32(k&1),f32(k>>1))*1.5-.75)*u.pixels,0.).rgb;let c=r*r;sum+=c;square+=c*c;}
      let mean=sum/5.;return steady(i.st,here,o.a,mean,sqrt(max(vec3f(0.),square/5.-mean*mean))*1.7);}`, KEPT)
  const both = pass(`@group(0) @binding(1) var t:texture_multisampled_2d<f32>;@group(0) @binding(2) var means:texture_2d<f32>;@group(0) @binding(3) var calm:texture_2d<f32>;@group(0) @binding(4) var past:texture_2d<f32>;@group(0) @binding(5) var s:sampler;
    ${stretching(true)}${steadying}@fragment fn f(i:V)->@location(0) vec4f{let l=lay(i.p.xy);return steady(i.st,squeeze(l.c),l.a,l.mean,l.spread*u.spread);}`, KEPT)
  // Stands in for the last step: five reads, sharpening, a film curve.
  const last = pass(`@group(0) @binding(1) var a:texture_2d<f32>;@group(0) @binding(2) var s:sampler;
    @fragment fn f(i:V)->@location(0) vec4f{let c=squeeze(textureSampleLevel(a,s,i.st,0.).rgb);let x=vec2f(1.4*u.pixels.x,0.);let y=vec2f(0.,1.4*u.pixels.y);
      let e=squeeze(textureSampleLevel(a,s,i.st+x,0.).rgb);let w=squeeze(textureSampleLevel(a,s,i.st-x,0.).rgb);let n=squeeze(textureSampleLevel(a,s,i.st+y,0.).rgb);let o=squeeze(textureSampleLevel(a,s,i.st-y,0.).rgb);
      let low=min(c,min(min(e,w),min(n,o)));let high=max(c,max(max(e,w),max(n,o)));let k=expand(clamp(c+1.2*.25*(4.*c-e-w-n-o),low,min(high,vec3f(.975))));
      return vec4f(pow(k/(1.+.5*k),vec3f(.4545)),1.);}`, 'bgra8unorm')
  const screen = tex([W, H], 'bgra8unorm', 16 | 1)
  const group = (p, list) => d.createBindGroup({ layout: p.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: uniform } }, ...list.map((r, i) => ({ binding: i + 1, resource: r.createView ? r.createView() : r }))] })
  const stamps = adapter.features.has('timestamp-query') && gpu ? d.createQuerySet({ type: 'timestamp', count: 16 }) : undefined
  const resolved = d.createBuffer({ size: 256, usage: 512 | 4 }), read = d.createBuffer({ size: 256, usage: 1 | 8 })
  let step = 0
  // How far the scene moves for each picture, in dots of the screen: a slow walk, and a turn.
  const pan = (k, speed) => [(k * speed * 1.37 * 2) / W, (k * speed * 0.41 * 2) / H]
  const fill = (to, resolveTarget, e, at) => { const p = e.beginRenderPass({ colorAttachments: [{ view: to.createView(), resolveTarget, loadOp: 'clear', storeOp: 'store', clearValue: [0.9, 1.1, 1.4, 1] }] }); p.setPipeline(draw); p.setBindGroup(0, bindDraw); p.draw(3 * many); p.end() }
  const full = (e, name, p, g, to) => { const i = step++; const q = e.beginRenderPass({ colorAttachments: [{ view: to.createView(), loadOp: 'clear', storeOp: 'store' }], ...(stamps ? { timestampWrites: { querySet: stamps, beginningOfPassWriteIndex: 2 * i, endOfPassWriteIndex: 2 * i + 1 } } : {}) }); q.setPipeline(p); q.setBindGroup(0, g); q.draw(3); q.end(); names[i] = name }
  let names = []
  { const e = d.createCommandEncoder(); const p = e.beginRenderPass({ colorAttachments: [{ view: calm.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0.9, 1, 0.1, 1] }] }); p.end(); d.queue.submit([e.finish()]) }
  async function picture(way, k, speed, shows) {
    const at = pan(k, speed), was = pan(k - 1, speed)
    d.queue.writeBuffer(shot, 0, new Float32Array([...at, 1, 1, 0, 0, 0, 0]))
    d.queue.writeBuffer(uniform, 0, new Float32Array([(was[0] - at[0]) / 2, -(was[1] - at[1]) / 2, 1 / W, 1 / H, Number(!k), spread, 0.25, 1, 0, 0, 0, 0]))
    const e = d.createCommandEncoder(); step = 0; names = []
    fill(scene, mean.createView(), e)
    if (way === 'two') { full(e, 'lay out', lay, group(lay, [scene, mean]), large); full(e, 'steady', steady, group(steady, [large, calm, past, linear]), now) }
    else full(e, 'both', both, group(both, [scene, mean, calm, past, linear]), now)
    full(e, 'last', last, group(last, [now, linear]), screen)
    if (stamps) { e.resolveQuerySet(stamps, 0, 2 * step, resolved, 0); e.copyBufferToBuffer(resolved, 0, read, 0, 16 * step) }
    d.queue.submit([e.finish()]);[now, past] = [past, now]
    let times = {}
    if (stamps) { await read.mapAsync(1); const t = new BigInt64Array(read.getMappedRange().slice(0)); read.unmap(); names.forEach((n, i) => (times[n] = Number(t[2 * i + 1] - t[2 * i]) / 1e6)) } else await d.queue.onSubmittedWorkDone()
    return { times, shown: shows ? await pixels(past, W, H) : undefined }
  }
  const half = (x) => { const s = x >> 15, e = (x >> 10) & 31, f = x & 1023; return (s ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + f / 1024) : (f / 1024) * 2 ** -14) }
  async function pixels(t, W, H) {
    const row = Math.ceil((8 * W) / 256) * 256, b = d.createBuffer({ size: row * H, usage: 1 | 8 }), c = tex([W, H], KEPT, 16 | 1)
    const m = d.createShaderModule({ code: whole + '@group(0) @binding(0) var a:texture_2d<f32>;@fragment fn f(i:V)->@location(0) vec4f{let c=textureLoad(a,vec2i(i.p.xy),0).rgb;return vec4f(sqrt(c/(1.+dot(c,vec3f(.2126,.7152,.0722)))),1.);}' })
    const p = d.createRenderPipeline({ layout: 'auto', vertex: { module: m }, fragment: { module: m, targets: [{ format: KEPT }] } }), e = d.createCommandEncoder()
    const q = e.beginRenderPass({ colorAttachments: [{ view: c.createView(), loadOp: 'clear', storeOp: 'store' }] }); q.setPipeline(p); q.setBindGroup(0, d.createBindGroup({ layout: p.getBindGroupLayout(0), entries: [{ binding: 0, resource: t.createView() }] })); q.draw(3); q.end()
    e.copyTextureToBuffer({ texture: c }, { buffer: b, bytesPerRow: row }, [W, H]); d.queue.submit([e.finish()]); await b.mapAsync(1)
    const h = new Uint16Array(b.getMappedRange()), out = new Float32Array(3 * W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 3; k++) out[3 * (y * W + x) + k] = half(h[(y * row) / 2 + 4 * x + k])
    b.destroy(); c.destroy(); return out
  }
  async function truth(k, speed) {
    const at = pan(k, speed), f = 4, big = tex([W, H], HDR, T, 4), one = tex([W, H], KEPT, T), sums = new Float32Array(3 * W * H), m = d.createShaderModule({ code: whole + '@group(0) @binding(0) var a:texture_multisampled_2d<f32>;@fragment fn f(i:V)->@location(0) vec4f{var c=vec3f(0.);for(var k=0;k<4;k++){c+=textureLoad(a,vec2i(i.p.xy),k).rgb;}return vec4f(c*.25,1.);}' })
    const p = d.createRenderPipeline({ layout: 'auto', vertex: { module: m }, fragment: { module: m, targets: [{ format: KEPT }] } })
    for (let y = 0; y < f; y++) for (let x = 0; x < f; x++) { d.queue.writeBuffer(shot, 0, new Float32Array([...at, 1, 1, ((x + .5) / f - .5) * 2 / W, ((y + .5) / f - .5) * 2 / H, 0, 0])); const e = d.createCommandEncoder(); fill(big, undefined, e); const q = e.beginRenderPass({ colorAttachments: [{ view: one.createView(), loadOp: 'clear', storeOp: 'store' }] }); q.setPipeline(p); q.setBindGroup(0, d.createBindGroup({ layout: p.getBindGroupLayout(0), entries: [{ binding: 0, resource: big.createView() }] })); q.draw(3); q.end(); d.queue.submit([e.finish()]); const g = await pixels(one, W, H); for (let i = 0; i < g.length; i++) sums[i] += g[i] / f / f }
    big.destroy(); one.destroy(); return sums
  }
  const pictures = []
  const save = async (name, a) => { const c = new OffscreenCanvas(W, H), x = c.getContext('2d'), i = x.createImageData(W, H); for (let k = 0; k < W * H; k++) { for (let j = 0; j < 3; j++) i.data[4 * k + j] = 255 * Math.min(1, a[3 * k + j] * 1.15); i.data[4 * k + 3] = 255 } x.putImageData(i, 0, 0); const b = new Uint8Array(await (await c.convertToBlob()).arrayBuffer()); let s = ''; for (let k = 0; k < b.length; k += 4096) s += String.fromCharCode(...b.subarray(k, k + 4096)); pictures.push({ name, png: ',' + btoa(s) }) }
  const off = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s / a.length) }
  const sharp = (a) => { let s = 0, n = 0; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = 3 * (y * W + x) + 1; s += Math.abs(4 * a[i] - a[i - 3] - a[i + 3] - a[i - 3 * W] - a[i + 3 * W]); n++ } return s / n }
  const rows = []
  for (const speed of [0.6, 6]) {
    const real = gpu ? undefined : [await truth(N - 2, speed), await truth(N - 1, speed)]
    if (real) await save(`truth-${speed}`, real[1])
    for (const way of ['two', 'one', 'one', 'two']) {
      const list = [], shown = []
      for (let k = 0; k < N; k++) { const g = await picture(way, k, speed, !gpu && k > N - 3); list.push(g.times); if (g.shown) shown.push(g.shown) }
      const row = { way, 'dots a picture': speed }
      if (stamps) { let all = 0; for (const n of Object.keys(list[0])) { const l = list.slice(5).map((t) => t[n]).sort((a, b) => a - b), v = l[l.length >> 1]; row[n] = +v.toFixed(3); if (n !== 'last') all += v } row['laying out and steadying, ms'] = +all.toFixed(3) }
      if (real) { row.off = +(100 * off(shown[1], real[1])).toFixed(3); row.flicker = +(100 * off(shown[1].map((v, i) => v - real[1][i]), shown[0].map((v, i) => v - real[0][i]))).toFixed(3); row.sharp = +(sharp(shown[1]) / sharp(real[1])).toFixed(3); await save(`${way}-${speed}`, shown[1]) } else if (!pictures.some((p) => p.name === `${way}-${speed}`)) await save(`${way}-${speed}`, await pixels(past, W, H))
      rows.push(row)
      if (!gpu && rows.length % 4 === 2) break
    }
    if (!gpu) rows.push({})
  }
  if (wrong) throw Error(wrong + ' errors on the card, no numbers')
  return { rows, pictures }
}
