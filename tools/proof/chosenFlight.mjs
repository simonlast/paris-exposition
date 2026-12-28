// What the pieces chosen for one picture are, after all that is hidden was left out: how many by
// group and distance, how many triangles they have and how many places those take in blocks of 16.
// No build, no console switches; about two minutes a place.
// This copy opens the fair first and then goes to the full address, so that it can stand in the air.
//   node chosenFlight.mjs [--url=https://…] [--at='greek:-164.8,-65.5,1.62,57.9,0;…'] [--walk] [--group=866]
import { chromium } from 'playwright'
import { existsSync, readFileSync } from 'node:fs'
const option = (n, v) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? v
const walk = process.argv.includes('--walk')
const site = option('url', 'https://simonlast.org/paris-exposition/')
const local = '/opt/pw-browsers/chromium', software = existsSync(local)
const browser = await chromium.launch({
  ...(software ? { executablePath: local, proxy: { server: process.env.HTTPS_PROXY } } : { channel: 'chromium' }),
  args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', ...(software
    ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--disable-gpu-watchdog']
    : ['--use-angle=metal'])],
})
const context = await browser.newContext({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: +option('ratio', 2) })
for (const [place, at] of option('at', 'greek:-164.8,-65.5,1.62,57.9,0;alsace:-301.63,-72.87,1.62,118,1').split(';').map((t) => t.split(':'))) {
  const page = await context.newPage()
  page.setDefaultTimeout(9e5)
  page.on('console', (m) => (m.type() === 'info' || /alid|rror/.test(m.text())) && console.log(m.text().slice(0, 300)))
  page.on('pageerror', (e) => console.log('fault:', e.message.slice(0, 200)))
  if (option('pretend')) await page.addInitScript({ content: `window.renderProbe={unseen:true,begin(){},end(){},frame(){},present(){},mark(){}};${readFileSync(option('pretend'), 'utf8').split('// Nor does anyone')[0]};for (const name of ['writeTexture','copyExternalImageToTexture']) GPUQueue.prototype[name] = none;const realPass=GPUCommandEncoder.prototype.beginComputePass;GPUCommandEncoder.prototype.beginComputePass=function(d){return /whole|boxes|shows|film|:.*corners/.test(d?.label??'')?{setPipeline:none,setBindGroup:none,dispatchWorkgroups:none,dispatchWorkgroupsIndirect:none,end:none}:realPass.call(this,d)};for (const name of ['setBindGroup','executeBundles','setVertexBuffer','setIndexBuffer']) GPURenderPassEncoder.prototype[name] = none;for (const name of ['setBindGroup','setVertexBuffer','setIndexBuffer']) GPURenderBundleEncoder.prototype[name] = none` })
  await page.addInitScript(() => {
    const device = GPUDevice.prototype, entries = new WeakMap(), sizes = new WeakMap()
    const make = device.createBuffer
    device.createBuffer = function (d) {
      const b = make.call(this, d.usage & 1 ? d : { ...d, usage: d.usage | 4 })
      return (sizes.set(b, d.size), b)
    }
    const bind = device.createBindGroup
    device.createBindGroup = function (d) {
      const g = bind.call(this, d)
      return (entries.set(g, { d: d.entries.map((e) => e.resource.buffer ?? e.resource), by: this }), g)
    }
    const begin = GPUCommandEncoder.prototype.beginComputePass
    const lists = []
    let latest
    GPUCommandEncoder.prototype.beginComputePass = function (d) {
      const pass = begin.call(this, d), label = d?.label ?? ''
      if (!/^pieces(, second go)?: (pieces|whole)$/.test(label) || !window.wanted) return pass
      const set = pass.setBindGroup
      let group
      pass.setBindGroup = function (i, g, ...r) { group = entries.get(g); return set.call(this, i, g, ...r) }
      const end = pass.end
      pass.end = () => {
        end.call(pass)
        if (label === 'pieces: pieces') return void (latest = group)
        if (label.endsWith(': pieces')) return
        const [look, , , , seen, tally] = group.d
        // Each list once, from the first picture after it was asked for.
        // Its second go comes later in the same picture and adds to it.
        const old = lists.find((l) => l.key === seen), again = label.includes('second')
        if (!latest || (old && (old.again || !again)) || (!old && again)) return
        const { by } = group, all = []
        for (const b of [look, tally, seen]) {
          const to = make.call(by, { size: Math.min(sizes.get(b), 32e6), usage: 9 })
          this.copyBufferToBuffer(b, 0, to, 0, to.size)
          all.push(to)
        }
        if (old) Object.assign(old, { all, again })
        else lists.push({ key: seen, all, latest, by })
      }
      return pass
    }
    window.chosen = async () => {
      window.wanted = false
      await new Promise((go) => setTimeout(go, 1000))
      const read = async (b) => { await b.mapAsync(1); return b.getMappedRange().slice(0) }
      const whole = async (by, b) => {
        const to = make.call(by, { size: sizes.get(b), usage: 9 }), e = by.createCommandEncoder()
        e.copyBufferToBuffer(b, 0, to, 0, to.size); by.queue.submit([e.finish()])
        const got = await read(to); to.destroy(); return got
      }
      console.info(lists.length + ' lists')
      let best
      for (const { all, latest, by } of lists) {
        const [look, tally, seen] = await Promise.all(all.map(read))
        const t = new Uint32Array(tally)
        if (!best || t[1] > best.t[1]) best = { look, t, seen, latest, by }
      }
      const { look, t, seen, latest, by } = best
      const c = new Float32Array(await whole(by, latest.d[1])), p = new Float32Array(await whole(by, latest.d[2]))
      const q = new Uint32Array(p.buffer), s = new Uint32Array(seen), eye = new Float32Array(look).slice(24, 28)
      const steps = [0, 5, 10, 20, 40, 80, 160, 320, 1e9], sums = {}
      for (let i = 0; i < Math.min(t[1], s.length / 4); i++) {
        const a = 16 * s[4 * i], b = 8 * s[4 * i + 1], g = s[4 * i + 3] & 1023
        const [x, y, z] = [0, 4, 8].map((r) => c[a + r] * p[b] + c[a + r + 1] * p[b + 1] + c[a + r + 2] * p[b + 2] + c[a + r + 3])
        const far = Math.hypot(x - eye[0], y - eye[1], z - eye[2]), n = (q[b + 6] & 65535) / 3
        const k = steps.findIndex((e) => far < e) - 1
        const row = ((sums[g] ??= [])[k] ??= [0, 0, 0, 0])
        row[0]++; row[1] += n; row[2] += 16 * Math.ceil(n / 16); row[3] += (p[b + 3] * c[a + 12]) / far / eye[3]
      }
      return { eye: [...eye], first: t[6], all: t[1], sums }
    }
  })
  await page.goto(`${site}#0,0,400,1.62,180,0,0`, { waitUntil: 'commit' })
  await page.waitForSelector('#poster.ready', { state: 'attached' })
  console.log('open')
  await page.click('#poster', { force: true }).catch(() => {})
  await page.waitForSelector('#outlook', { state: 'detached' })
  await page.evaluate((h) => (location.hash = h), `#0,${at}`)
  await page.waitForTimeout(1000 * +option('rest', software ? 90 : 12))
  if (walk) { await page.keyboard.down('w'); await page.waitForTimeout(3000) }
  await page.evaluate(() => void (window.wanted = true))
  await page.waitForTimeout(software ? 20000 : 300)
  const got = await page.evaluate(() => chosen())
  if (walk) await page.keyboard.up('w')
  console.log(place, 'eye', got.eye.map((n) => n.toFixed(4)).join(' '), '| pieces', got.all, 'of them in the first go', got.first)
  console.log('group  metres      pieces  triangles  in blocks of 16  size in errors allowed')
  const sum = (rows) => rows.reduce((n, r) => n + (r?.[2] ?? 0), 0)
  for (const [g, rows] of Object.entries(got.sums).sort((a, b) => sum(b[1]) - sum(a[1])).slice(0, 24))
    rows.forEach((r, k) => r && console.log(g.padStart(5), ['0-5', '5-10', '10-20', '20-40', '40-80', '80-160', '160-320', '320-'][k].padStart(8), ...[r[0], r[1], r[2]].map((n) => String(Math.round(n)).padStart(11)), (r[3] / r[0]).toFixed(2).padStart(8)))
  await page.close()
}
await browser.close()
