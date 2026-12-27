// What goes to the card when one comes back to a place, by kind:
//   node back-again.mjs --url=<a published version> [--at=218.271,-116.1388,1.62,269.2384,-1.8035] [--out=back-again.json]
// Entrance, the place, entrance, the place, entrance, the place, 8 s each, then 6 s more at rest.
// About 2 minutes on the mini. Times nothing.
import { chromium } from 'playwright'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
const option = (name, value) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? value
const url = option('url'),
  at = option('at', '218.271,-116.1388,1.62,269.2384,-1.8035'),
  local = '/opt/pw-browsers/chromium',
  cloud = existsSync(local)
const browser = await chromium.launch(
  cloud
    ? {
        executablePath: local,
        proxy: process.env.HTTPS_PROXY && { server: process.env.HTTPS_PROXY },
        args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'],
      }
    : {
        channel: 'chromium',
        args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--enable-webgpu-developer-features'],
      },
)
const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: cloud ? 1 : 2 })
page.setDefaultTimeout(400000)
page.on('pageerror', (e) => console.error('E', e.message.slice(0, 200)))
await page.addInitScript({
  content: `window.renderProbe={begin(){},end(){},frame(){},present(){},asVisited:true${cloud ? ',unseen:true,queued:0' : ''}}`,
})
if (cloud) await page.addInitScript({ content: readFileSync('tools/pretend.js', 'utf8').split('// Nor does anyone')[0] })
await page.addInitScript((cloud) => {
  let kinds = (window.backKinds = {})
  window.backFresh = () => (window.backKinds = kinds = {})
  const add = (kind, bytes) => {
    const one = (kinds[kind] ??= { bytes: 0, times: 0 })
    one.bytes += bytes
    one.times++
  }
  const told = (t) => `${t.width}x${t.height} ${t.format} ${t.label ?? ''}`
  const Q = GPUQueue.prototype
  const { writeBuffer, writeTexture, copyExternalImageToTexture } = Q
  Q.writeBuffer = function (b, o, data, from = 0, size) {
    const each = data.BYTES_PER_ELEMENT ?? 1
    add(`buffer of ${(b.size / 1e6).toFixed(1)} MB ${b.label ?? ''}`, size === undefined ? data.byteLength - from * each : size * each)
    return writeBuffer.apply(this, arguments)
  }
  Q.writeTexture = function (t, data, l, s) {
    const high = Math.ceil((s.height ?? s[1] ?? 1) / (/^bc|^astc|^etc/.test(t.texture.format) ? 4 : 1))
    add('texture ' + told(t.texture), (l.bytesPerRow ?? data.byteLength) * high * (s.depthOrArrayLayers ?? s[2] ?? 1))
    if (!cloud) return writeTexture.apply(this, arguments)
  }
  Q.copyExternalImageToTexture = function (f, t, s) {
    add('image ' + told(t.texture), 4 * (s.width ?? s[0]) * (s.height ?? s[1] ?? 1))
    if (!cloud) return copyExternalImageToTexture.apply(this, arguments)
  }
  if (cloud) {
    GPUCommandEncoder.prototype.copyTextureToTexture = () => {}
    const { createTexture } = GPUDevice.prototype
    GPUDevice.prototype.createTexture = function (d) {
      const [w, h] = [d.size.width ?? d.size[0], d.size.height ?? d.size[1] ?? 1]
      return createTexture.call(this, d.format === 'rgba32uint' && w * h > 1e6 ? { ...d, size: [w, 64] } : d)
    }
    for (const name of ['dispatchWorkgroups', 'dispatchWorkgroupsIndirect']) GPUComputePassEncoder.prototype[name] = () => {}
  }
}, cloud)
await page.goto(url, { waitUntil: 'commit' })
await page.waitForSelector('#poster.ready')
await page.click('#poster')
await page.waitForSelector('#outlook', { state: 'detached' })
await page.waitForTimeout(20000)
const steps = [
  ['the place, first', at], ['entrance', '0,150,1.62,180,3'], ['the place, second', at],
  ['entrance again', '0,150,1.62,180,3'], ['the place, third', at], ['at rest', ''],
]
const all = []
for (const [name, where] of steps) {
  const row = await page.evaluate(async ([where, long]) => {
    const store = window.renderProbe.joined?.store?.()
    const sent = store?.sent ?? 0
    if (store) store.counts = {}
    window.backFresh()
    if (where) location.hash = `#0,${where},0`
    await new Promise((done) => setTimeout(done, long))
    return {
      shapes: (store?.sent ?? 0) - sent, counts: store?.counts, inUse: store?.used,
      strain: store?.strain, wide: store?.wide, around: store?.around, spare: store?.spare?.(), full: store?.full?.(),
      memory: navigator.deviceMemory, kinds: window.backKinds,
    }
  }, [where, where ? 8000 : 6000])
  all.push({ name, ...row })
  const mb = (n) => ((n ?? 0) / 1e6).toFixed(0)
  const kinds = Object.entries(row.kinds).sort((a, b) => b[1].bytes - a[1].bytes)
  console.log(`\n${name}: ${mb(kinds.reduce((s, [, k]) => s + k.bytes, 0))} MB to the card, shapes ${mb(row.shapes)}`)
  console.log(`  in the store ${mb(row.inUse)}, spare ${mb(row.spare)}, around ${mb(row.around)}, wide ${row.wide?.toFixed(2)}, strain ${row.strain?.toFixed(2)}, full ${row.full}, memory ${row.memory}`)
  for (const [who, { sent, again }] of Object.entries(row.counts ?? {})) console.log(`  asked by ${who}: ${mb(sent)}, of that there before ${mb(again)}`)
  for (const [kind, { bytes, times }] of kinds.slice(0, 14)) if (bytes > 1e6) console.log(`  ${mb(bytes)} MB in ${times}: ${kind}`)
}
writeFileSync(option('out', 'back-again.json'), JSON.stringify(all))
await browser.close()
