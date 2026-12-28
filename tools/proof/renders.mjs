// What makes a picture late while one walks through a published site: the page's own drawing, other work that
// held the page when the picture was due, or the card? Walks as a visitor does and sorts every late picture.
//   node tools/proof/late.mjs --url=https://… [--gpu] [--ratio=2] [--only=Moser] [--out=.test/late]
// Without --gpu there is no card and nothing is drawn. That tries the script, its times mean nothing.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const option = (name, or) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const gpu = process.argv.includes('--gpu')
const url = option('url'),
  out = option('out', '.test/late')
if (!url) throw Error('--url= is missing')
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  headless: !gpu,
  ...(gpu ? { channel: 'chrome' } : {}),
  ...(existsSync(local) ? { executablePath: local } : {}),
  args: gpu
    ? ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--start-fullscreen']
    : [
        '--enable-unsafe-webgpu',
        '--enable-features=Vulkan',
        '--use-webgpu-adapter=swiftshader',
        '--use-angle=swiftshader',
        '--disable-gpu-watchdog',
        '--enable-unsafe-swiftshader',
      ],
  ...(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost' } } : {}),
})
mkdirSync(out, { recursive: true })
const page = await browser.newPage({
  viewport: { width: 1512, height: 982 },
  deviceScaleFactor: +option('ratio', 2),
})
page.on('pageerror', (e) => console.log(e.message))
if (!gpu) {
  const [pretend] = readFileSync('tools/pretend.js', 'utf8').split('// Nor does anyone')
  const none =
    "for (const name of ['writeTexture', 'copyExternalImageToTexture']) GPUQueue.prototype[name] = none"
  await page.addInitScript({
    content: `window.renderProbe={unseen:true,queued:0,begin(){},end(){},frame(){},present(){},mark(){}};${pretend};${none}`,
  })
}
// Notes for each picture: when it was due, when the page began it, and when it was done with it.
await page.addInitScript(() => {
  const real = performance.now.bind(performance), d0 = Date.now(), r0 = real(); window.real = real
  window.slow = false; let v = 0, base = 0
  performance.now = () => window.slow ? v : real() + base
  const a0 = window.requestAnimationFrame.bind(window)
  window.goSlow = () => { v = performance.now(); window.slow = true }
  window.goReal = () => { base = v - real(); window.slow = false }
  let shared; window.requestAnimationFrame = (f) => a0((t) => { if (!window.slow) return f(t + base); if (shared !== t) { shared = t; v += 16.7 } f(v) })
})
await page.addInitScript(() => {
  const ask = window.requestAnimationFrame.bind(window),
    notes = (window.notes = [])
  window.requestAnimationFrame = (draw) =>
    ask((due) => {
      const began = window.real()
      draw(due)
      const ended = window.real()
      const last = notes.at(-1)
      if (last?.[0] === due) last[2] = ended
      else notes.push([due, began, ended])
    })
})
// Who did what, each millisecond, on the clock of the page.
const cdp = await page.context().newCDPSession(page)
await cdp.send('Profiler.enable')
await cdp.send('Profiler.setSamplingInterval', { interval: 1000 })
/** When the page was opened, on the clock of the profile. */
async function zeroOf() {
  const { metrics } = await cdp.send('Performance.getMetrics')
  return (
    1000 * metrics.find((m) => m.name === 'Timestamp').value -
    (await page.evaluate(() => performance.now()))
  )
}
await cdp.send('Performance.enable')
/** The work between two moments by who began it and who was at it, the longest first. */
function workOf({ nodes, samples, timeDeltas, startTime }) {
  const of = new Map(nodes.map((n) => [n.id, n]))
  for (const n of nodes) for (const child of n.children ?? []) of.get(child).parent = n
  const name = ({ callFrame: { functionName, url, lineNumber, columnNumber } }) =>
    `${functionName || '·'} ${url.split('/').pop()}:${lineNumber}:${columnNumber}`
  let at = startTime
  const did = samples.map((id, i) => {
    at += timeDeltas[i]
    const line = []
    for (let n = of.get(id); n?.parent; n = n.parent) line.unshift(name(n))
    return { at: at / 1000, line }
  })
  return (from, to) => {
    const sums = {}
    for (const { at, line } of did)
      if (at >= from && at < to && !/^\((idle|program)/.test(line[0])) {
        const key = [...line.slice(0, 3), ...(line.length > 3 ? [line.at(-1)] : [])].join(' > ')
        sums[key] = (sums[key] ?? 0) + 1
      }
    return Object.entries(sums).sort((a, b) => b[1] - a[1])
  }
}
const wait = (ms) => new Promise((done) => setTimeout(done, ms))

const ways = [
  // Name, x, z, yaw, the key held, and seconds to wait before it. Short waits meet a place that still arrives.
  ['entrance', 0, -190, 180, 'w', 10],
  ['bridge, arriving', 0, 60, 0, 'w', 0.3],
  ['bridge, there', 0, 60, 0, 'w', 10],
  ['Moser, arriving', 184, -176, 268, 'w', 0.3],
  ['Moser, there', 184, -176, 268, 'w', 10],
  ['avenue, arriving', 218, -116, 269, 'w', 0.3],
  ['avenue, there', 218, -116, 269, 'w', 10],
]
if (process.env.CHUNK) await page.route('**/assets/webgpu-*.js', async (r) => { const a = await r.fetch(); console.log(r.request().url().split('/').pop()); const h = { ...a.headers() }; delete h['content-encoding']; delete h['content-length']; delete h['content-security-policy']; await r.fulfill({ status: 200, headers: h, body: readFileSync(process.env.CHUNK, 'utf8') }) })
const D = '/tmp/rim/dist2/'
const kindOf = (f) => ({ js: 'text/javascript', html: 'text/html', css: 'text/css', wasm: 'application/wasm', json: 'application/json' })[f.split('.').pop()] ?? 'application/octet-stream'
if (process.env.OWN) await page.context().route('**/paris-exposition/**', (r) => { let f = decodeURIComponent(new URL(r.request().url()).pathname.split('/paris-exposition/')[1]) || 'index.html'; return existsSync(D + f) ? r.fulfill({ status: 200, contentType: kindOf(f), headers: { 'access-control-allow-origin': '*' }, body: readFileSync(D + f) }) : r.continue() })
await page.route('**/assets/world-*.js', async (r) => { const F = D + 'assets/' + r.request().url().split('/').pop(); const a = existsSync(F) ? { headers: () => ({ 'content-type': 'text/javascript' }), text: () => readFileSync(F, 'utf8') } : await r.fetch(); let t = await a.text(); const m = t.match(/renderBufferDirect=function\((\w+),(\w+),(\w+),(\w+),(\w+)[^)]*\)\{/); t = t.replace(m[0], () => m[0] + `{const o=${m[5]};if(window.who){const M=${m[4]};let up=[];for(let p=o.parent;p;p=p.parent)p.name&&up.push(p.name);const e=o.isInstancedMesh?[...o.instanceMatrix.array.slice(12,15)].map(x=>+x.toFixed(0)):0;const k=[o.name||o.type,M.name||M.type,M.uuid.slice(0,4),M.transparent?'T':'',o.isInstancedMesh?'n'+o.count:'',(M.customProgramCacheKey?.()??'').slice(0,40).replace(/\\s+/g,' '),o.geometry.uuid.slice(0,4),(o.geometry.index??o.geometry.attributes.position).count,e,o.id,'L'+${m[1]}?.layers?.mask,(${m[2]}?.isScene?'':' /sh')].join('|');window.who[k]=(window.who[k]??0)+1}}`); const f = t.match(/function (\w+)\((\w+),(\w+),(\w+),(\w+)\)\{let \w+=\w+\(\3\),\{children:/); console.log('static', f?.[0]); if (f) t = t.replace(f[0], () => `function ${f[1]}(...a){const c=a[2],b=window.real();try{return ${f[1]}_(...a)}finally{const k=c.layers.mask+(c.uuid.slice(0,4));const q=((window.tm??={})[k]??=[0,0]);q[0]++;q[1]+=window.real()-b}}` + f[0].replace(f[1], f[1] + '_'))
if (process.env.PANES) { const n0 = t.length; const put = (a, b) => { if (!t.includes(a)) throw Error('no ' + a); t = t.replace(a, () => b) }
put('e.customDepthMaterial=l,e.userData.customFinish=!0;else if(n===`gallery marble`)', 'e.customDepthMaterial=l,e.userData.together=!0,e.userData.customFinish=!0;else if(n===`gallery marble`)')
put('l.userData.shopGlass=o===`pane`;', 'l.userData.shopGlass=o===`pane`,l.userData.together=o===`pane`;')
put('ue.updateMatrixWorld(!0),ue.matrixWorldAutoUpdate=!1', 'ue.updateMatrixWorld(!0),(()=>{const A=ue.children.filter(m=>m.userData.together);const a=A.length;console.log(\'PANES at \'+A.map(m=>{m.geometry.computeBoundingSphere();const c=m.geometry.boundingSphere.center.clone().applyMatrix4(m.matrixWorld);return (m.name||\'-\')+\' \'+[c.x,c.y,c.z].map(Math.round)}).join(\'; \'));__join(ue);console.log("PANES",a,ue.children.filter(m=>m.userData.together).length)})(),ue.matrixWorldAutoUpdate=!1'); t += readFileSync('/tmp/rim/panes.js', 'utf8'); console.log('panes in', t.length - n0) }
if (process.env.SCENE) { const m = t.match(/(\w+)\.updateMatrixWorld\(!0\),(?=.{0,30}\1\.matrixWorldAutoUpdate=!1)/); t = t.replace(m[0], () => m[0] + `window.scene=${m[1]},`); console.log('scene as', m[1]) }
if (process.env.MIRROR) { const a = 'let e=bt.begin(ue,Ee,yt);e>1&&'; if (!t.includes(a)) throw Error('no begin'); if (process.env.MIRROR === 'new') { const c = ",s=Math.min(R4e,Math.floor(1+1.2/Math.max(o,1e-6)));for(;s>2&&!r.serves(a(e,s-2),t);)s--;return s<2?1:(a(e,1.5*(s-1)),s)}"; if (!t.includes(c)) throw Error('no rule'); t = t.replace(c, ";if(o>1.2||!r.serves(a(e,0),t))return 1;if(r.serves(a(e,1),t-n.place.length()))return 1;a(e,1+.75/Math.max(o,1e-6));return 2}") } t = t.replace(a, process.env.MIRROR === 'none' ? 'let e=1;e>1&&' : a); }
{ const b = 'O.setRenderTarget(t),Vf(O,le,n,i),'; if (t.includes(b)) t = t.replace(b, 'O.setRenderTarget(t),(()=>{const q=performance.now,z=window.real();Vf(O,le,n,i);(window.mir??=[]).push([window.n0,i?i.part+"/"+i.of:"all",+(window.real()-z).toFixed(0)])})(),') }
const g0 = t; t = t.replace(/distanceTo\((\w+)\.position\)<\.12/, (m, e) => `distanceTo(${e}.position)<Math.max(.12,.02*Math.hypot(${e}.position.y+8,Math.max(0,Math.abs(${e}.position.z)-57)))`); console.log('serves', g0 !== t); if (process.env.PATCH) { t = (await import(process.env.PATCH)).patch(t); console.log('patched') } const h = { ...a.headers() }; delete h['content-encoding']; delete h['content-length']; delete h['content-security-policy']; await r.fulfill({ status: 200, headers: h, body: t }) })
page.on('console', (m) => /PANES/.test(m.text()) && console.log(m.text()));
page.on('request', (r) => process.env.LOGS && console.log('REQ', (process.uptime()).toFixed(1), r.url().slice(0, 120))); page.on('console', (m) => process.env.LOGS && console.log('CON', process.uptime().toFixed(1), m.text().slice(0, 160))); page.on('response', (r) => r.status() >= 400 && console.log('MISS', r.status(), r.url().slice(-90))); page.on('requestfailed', (r) => console.log('FAIL', r.url().slice(-90), r.failure()?.errorText)); page.on('console', (m) => /error/.test(m.type()) && !/vkAll|Invalid|valid/.test(m.text()) && console.log('LOG', m.text().slice(0, 3000)));
await page.addInitScript(() => { const c = GPUDevice.prototype.createShaderModule; window.codes = []; GPUDevice.prototype.createShaderModule = function (h) { window.codes.push([h.label, h.code]); return c.call(this, h) } });
await page.goto(url.replace(/\/?$/, '/') + '#0,0,400,1.62,180,0,0', { waitUntil: 'commit' })
await page.waitForSelector('#poster.ready, #poster.gone', { state: 'attached', timeout: 900_000 })
await page.click('#poster', { force: true }).catch(() => {})
await page.waitForSelector('#outlook', { state: 'detached', timeout: 900_000 })
console.log('The fair is open')
await wait(10_000)



if (process.env.SCENE) { for (const h of process.env.SCENE.split(' ')) { await page.evaluate((h) => (location.hash = h), h); await wait(9000); console.log('AT', h); const got = await page.evaluate(() => { const all = window.codes.filter(([, c]) => /@fragment/.test(c)); return { n: all.length, shadow: all.filter(([, c]) => /fn getShadow/.test(c)).length, both: all.filter(([, c]) => /fn getShadow/.test(c) && /fn perturbNormalArb/.test(c)) } }); console.log(got.n, got.shadow, got.both.length, got.both.map(([l, c]) => l + ' ' + c.length).join('\n')); (await import('node:fs')).writeFileSync('/tmp/rim/codes.json', JSON.stringify(got.both)) } await browser.close(); process.exit() }
if (process.env.SHOT) { for (const [i, h] of process.env.SHOT.split(' ').entries()) { await page.evaluate((h) => (location.hash = h), h); await wait(28000); writeFileSync(`/tmp/rim/shot${process.env.PANES}-${i}.png`, await page.screenshot({ timeout: 90000 })); console.log('shot', i) } await browser.close(); process.exit() }
await page.evaluate((h) => (location.hash = h), process.env.AT); await wait(12000)
await page.evaluate(() => { window.goSlow(); window.n0=0; window.who={}; window.lookY=0; window.hs=[]
 const W=GPUQueue.prototype.writeBuffer; GPUQueue.prototype.writeBuffer=function(b,o,d,...r){ if(d instanceof Float32Array&&d.length>150&&d.length<170){const u=new Uint32Array(d.buffer,d.byteOffset,d.length); if(u[148]===1||u[148]===2)window.lookY=d[25]} return W.call(this,b,o,d,...r)}
 window.counts={}; const cnt=(o,k,f)=>{const g=o[k];o[k]=function(...a){const n=f?f(...a):k;(window.counts[n]??=[0])[0]++;return g.apply(this,a)}}
 const Q=GPUDevice.prototype; for(const k of ['createBuffer','createTexture','createBindGroup','createRenderBundleEncoder','createRenderPipeline','createRenderPipelineAsync','createShaderModule','createCommandEncoder'])cnt(Q,k); cnt(GPUQueue.prototype,'writeTexture');cnt(GPUQueue.prototype,'submit');cnt(GPUQueue.prototype,'writeBuffer'); {const views=new WeakMap();const cv=GPUTexture.prototype.createView;GPUTexture.prototype.createView=function(...x){const v=cv.apply(this,x);views.set(v,this.width+'x'+this.height+' '+this.format+(this.sampleCount>1?' x'+this.sampleCount:''));return v};
cnt(GPUCommandEncoder.prototype,'beginRenderPass',(d)=>{const c=[...(d.colorAttachments??[])].filter(Boolean)[0],z=d.depthStencilAttachment;const n=(x)=>views.get(x?.view)??(x?.view?.width?x.view.width+'x'+x.view.height+' '+x.view.format:'?');return 'RP '+(d.label??'')+' '+(c?n(c)+' '+c.loadOp[0]:'')+' '+(z?n(z)+' '+(z.depthLoadOp??'-')[0]:'')})};cnt(GPUCommandEncoder.prototype,'beginComputePass',(d)=>'CP '+(d?.label??''))
 const target=[...document.querySelectorAll('canvas')].sort((a,b)=>b.width-a.width)[0]; let at=0, before={}
 window.big={}; { const P=(o,k,size)=>{const g=o[k];o[k]=function(...a){const n=size(...a);if(n>30000&&window.way){const e=new Error();const w=e.stack.split('\n').slice(2,7).map(x=>x.trim().replace(/^at /,'').replace(/https?:.*\//,'').replace(/-\w+\.js/,'')).join(' < ');const q=((window.big[k+' '+(a[0]?.label||a[0]?.texture?.label||'')+' '+w]??=[0,0]));q[0]++;q[1]+=n}return g.apply(this,a)}}
 P(GPUQueue.prototype,'writeBuffer',(b,o,d,f=0,l)=>(l!==undefined?l*(d.BYTES_PER_ELEMENT??1):d.byteLength-f*(d.BYTES_PER_ELEMENT??1))); P(GPUQueue.prototype,'writeTexture',(t,d,l,z)=>d.byteLength-(l?.offset??0)>(l?.bytesPerRow??1e12)*(z.height??z[1]??1)?l.bytesPerRow*(z.height??z[1]??1)*(z.depthOrArrayLayers??z[2]??1):d.byteLength); P(GPUQueue.prototype,'copyExternalImageToTexture',(t,d,z)=>4*(z.width??z[0])*(z.height??z[1]??1)); P(GPUDevice.prototype,'createBuffer',(d)=>d.size); P(GPUDevice.prototype,'createTexture',(d)=>{const z=d.size;return 4*(z.width??z[0])*(z.height??z[1]??1)*(z.depthOrArrayLayers??z[2]??1)}) }
 window.way=0; const f=()=>{ window.n0++; if(window.way&&at++%4===0)target.dispatchEvent(new WheelEvent('wheel',{deltaY:60*window.way,bubbles:true,cancelable:true,clientX:756,clientY:491}))
  const now={}; for(const k in window.counts){const d=window.counts[k][0]-(before[k]??0); if(d)now[k]=d; before[k]=window.counts[k][0]} const l=window.notes.at(-1); window.hs.push([+window.lookY.toFixed(1),+(l[2]-l[1]).toFixed(0),now]); requestAnimationFrame(f)}; requestAnimationFrame(f) })
await page.evaluate(()=>{ const views=new WeakMap();const cv=GPUTexture.prototype.createView;GPUTexture.prototype.createView=function(...x){const v=cv.apply(this,x);views.set(v,this.width+'x'+this.height+' '+this.format+(this.sampleCount>1?' x'+this.sampleCount:'')+' '+this.label);return v};
 const n=(x)=>views.get(x?.view)??(x?.view?.width?x.view.width+'x'+x.view.height+' '+x.view.format:'?'); window.seq=[];
 const st=()=>new Error().stack.split('\n').slice(3,11).map(x=>x.trim().replace(/^at /,'').replace(/https?:.*\//,'').replace(/-\w+\.js/,'')).join(' < ');
 const g=GPUCommandEncoder.prototype.beginRenderPass; GPUCommandEncoder.prototype.beginRenderPass=function(d){const p=g.call(this,d);const c=[...(d.colorAttachments??[])].filter(Boolean),z=d.depthStencilAttachment;const row={f:window.n0,l:d.label??'',c:c.map(x=>n(x)+' '+x.loadOp[0]+x.storeOp[0]+(x.resolveTarget?' R':'')).join('+'),z:z?n(z)+' '+(z.depthLoadOp??'-')[0]+(z.depthStoreOp??'-')[0]:'',d:0,b:0,s:st()};window.seq.push(row);for(const k of ['draw','drawIndexed','drawIndirect','drawIndexedIndirect']){const o=p[k];p[k]=function(...a){row.d++;return o.apply(p,a)}}const e=p.executeBundles;p.executeBundles=function(b){row.b+=b.length;return e.call(p,b)};return p}});
await wait(4000); const got=await page.evaluate(()=>{const f=window.n0-2;return window.seq.filter(r=>r.f===f)}); for(const r of got)console.log(['SEQ',r.l,r.c,'| '+r.z,'d'+r.d,'b'+r.b,'\n        '+r.s.slice(0,420)].join(' ')); await browser.close(); process.exit()