// What many small things cost on a Mac's card. Needs nothing of the fair and no window of it open.
// Run from the repository:  node <this file>   (about a minute). CHROME=<path> for another browser.
// For each kind: how many MB the page asked for, and how many the card process grew by (`footprint`).
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import http from 'node:http'
const { chromium } = createRequire(process.cwd() + '/')('playwright')
const server = http.createServer((q, r) => r.writeHead(200, { 'content-type': 'text/html' }).end('<canvas></canvas>')).listen(0)
const url = `http://localhost:${server.address().port}/`
const run = (...a) => { try { return execFileSync(a[0], a.slice(1), { encoding: 'utf8', maxBuffer: 1e9, stdio: ['ignore', 'pipe', 'ignore'] }) } catch (e) { return e.stdout ?? '' } }
const wait = (ms) => new Promise((d) => setTimeout(d, ms))
const kinds = {
  '5000 buffers of 3600 bytes, usage 252': `for(let i=0;i<5000;i++){const b=d.createBuffer({size:3600,usage:252});d.queue.writeBuffer(b,0,new Uint8Array(3600));K.push(b)} 18`,
  '5000 buffers of 3600 bytes, vertex only': `for(let i=0;i<5000;i++){const b=d.createBuffer({size:3600,usage:40});d.queue.writeBuffer(b,0,new Uint8Array(3600));K.push(b)} 18`,
  '1 buffer of 18 MB': `{const b=d.createBuffer({size:18e6,usage:252});d.queue.writeBuffer(b,0,new Uint8Array(18e6));K.push(b)} 18`,
  '1000 pictures of 1 dot, usage 31': `for(let i=0;i<1000;i++){const t=d.createTexture({size:[1,1],format:'rgba32uint',usage:31});d.queue.writeTexture({texture:t},new Uint8Array(16),{},[1,1]);K.push(t)} 0`,
  '300 pictures 100 x 30 with steps, usage 23': `for(let i=0;i<300;i++){const t=d.createTexture({size:[100,30],mipLevelCount:7,format:'rgba8unorm',usage:23});d.queue.writeTexture({texture:t},new Uint8Array(12000),{bytesPerRow:400},[100,30]);K.push(t)} 5`,
  '1 picture 8192 x 16384 rgba32uint, nothing written': `K.push(d.createTexture({size:[8192,16384],format:'rgba32uint',usage:31})); 2147`,
  '300 programs, all different': `for(let i=0;i<300;i++){const m=d.createShaderModule({code:'@group(0) @binding(0) var<storage,read_write> x:array<f32>;@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) g:vec3u){var v=x[g.x];for(var k=0u;k<'+(i+3)+'u;k++){v=sin(v*'+(i+1.5)+')+cos(v+f32(k));}x[g.x]=v;}'});K.push(await d.createComputePipelineAsync({layout:'auto',compute:{module:m,entryPoint:'main'}}))} 0`,
}
for (const [name, code] of Object.entries(kinds)) {
  const browser = await chromium.launch({ headless: true, channel: process.env.CHROME ? undefined : 'chrome', executablePath: process.env.CHROME, args: ['--enable-unsafe-webgpu'] })
  const page = await browser.newPage(); await page.goto(url)
  await page.evaluate(async () => { const a = await navigator.gpu.requestAdapter(); window.d = await a.requestDevice({ requiredLimits: { maxTextureDimension2D: a.limits.maxTextureDimension2D } }); window.K = [] })
  await wait(1500)
  const { processInfo } = await (await browser.newBrowserCDPSession()).send('SystemInfo.getProcessInfo')
  const card = processInfo.find(({ type }) => type === 'GPU').id
  const size = () => { const t = run('footprint', String(card)); const m = /Footprint:\s*([\d.]+)\s*(KB|MB|GB)/.exec(t); return m ? m[1] * { KB: 1e-3, MB: 1, GB: 1024 }[m[2]] : NaN }
  const before = size()
  const asked = await page.evaluate((code) => { const i = code.lastIndexOf(' '); return new Function('return (async()=>{' + code.slice(0, i) + ';await d.queue.onSubmittedWorkDone();return ' + code.slice(i) + '})()')() }, code).catch((e) => 'ERR ' + e.message.slice(0, 200))
  await wait(2500)
  console.log(`${name}: asked ${asked} MB, grew by ${(size() - before).toFixed(0)} MB`)
  await browser.close()
}
server.close()
