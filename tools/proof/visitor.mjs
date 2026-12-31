// Memory of the live page as a visitor's browser has it: a window of its own profile, and nobody watches its network.
// Playwright opens a private window, which keeps its store in memory, and has every answer kept for reading.
//   node visitor.mjs [address without #]      on a Mac with its card; elsewhere with a card that draws nothing
//   CHROME=... the browser, SECONDS=... at each place
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, readFileSync, rmSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const mac = process.platform === 'darwin'
const site = process.argv[2] ?? 'https://simonlast.org/paris-exposition/'
const stay = +(process.env.SECONDS ?? 12) * 1000
const places = { door: '0,0,-190,1.62,180,0,0', court: '0,-1.15,533.8,1.62,180,-12,0,-1,explore', 'door again': '0,0,-190,1.62,180,0,0' }
const path = process.env.CHROME ?? (mac ? (() => { throw new Error('CHROME=<the test browser> is needed') })() : '/opt/pw-browsers/chromium')
const profile = mkdtempSync(join(tmpdir(), 'visitor-'))
const flags = mac
  ? []
  : ['--headless', '--no-sandbox', ...(process.env.HTTPS_PROXY ? ['--proxy-server=' + process.env.HTTPS_PROXY] : []), '--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-angle=swiftshader', '--disable-gpu-watchdog', '--enable-unsafe-swiftshader']
const port = 9455
const chrome = spawn(path, ['--remote-debugging-port=' + port, '--user-data-dir=' + profile, '--no-first-run', '--no-default-browser-check', '--use-mock-keychain', '--password-store=basic', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-features=CalculateNativeWinOcclusion', '--window-size=1512,1069', ...(mac ? [] : ['--force-device-scale-factor=2']), ...flags, 'about:blank'], { stdio: 'ignore' })
const from = Date.now()
const nap = (ms) => new Promise((done) => setTimeout(done, ms))
const get = (what) => fetch(`http://127.0.0.1:${port}/json${what}`).then((r) => r.json()).catch(() => undefined)
const open = (url) =>
  new Promise((ready) => {
    const line = new WebSocket(url), wait = new Map()
    let id = 0
    line.onmessage = ({ data }) => { const m = JSON.parse(data); wait.get(m.id)?.(m.result ?? {}); wait.delete(m.id) }
    line.onopen = () => ready((method, params = {}) => new Promise((done) => { wait.set(++id, done); line.send(JSON.stringify({ id, method, params })) }))
  })
const kinds = { browser: 'browser', GPU: 'card', renderer: 'page' }
/** MB of each process, asked in one call. */
function sizes(all) {
  const out = { card: 0, page: 0, browser: 0, others: 0 }
  const ids = all.map(({ id }) => id)
  let each
  if (mac) {
    const text = execFileSync('footprint', ['-f', 'bytes', ...ids.map(String)], { encoding: 'utf8', maxBuffer: 1e8 })
    each = (id) => +(new RegExp(`\\[${id}\\][\\s\\S]*?phys_footprint: *(\\d+)`).exec(text)?.[1] ?? NaN) / 1e6
  } else each = (id) => { try { return +/RssAnon:\s+(\d+)/.exec(readFileSync(`/proc/${id}/status`, 'utf8'))[1] / 1e3 } catch { return 0 } }
  for (const { id, type } of all) out[kinds[type] ?? 'others'] += each(id)
  for (const k in out) out[k] = Math.round(out[k])
  return { all: out.card + out.page + out.browser + out.others, ...out }
}
try {
  let about
  while (!about && Date.now() - from < 3e4) { await nap(300); about = await get('/version') }
  const system = await open(about.webSocketDebuggerUrl)
  const page = await open((await get('')).find(({ type }) => type === 'page').webSocketDebuggerUrl)
  await page('Page.enable')
  if (!mac) {
    const [pretend] = readFileSync(join(process.cwd(), 'tools/pretend.js'), 'utf8').split('// Nor does anyone')
    await page('Page.addScriptToEvaluateOnNewDocument', { source: `${pretend};for (const name of ['writeTexture','copyExternalImageToTexture']) GPUQueue.prototype[name]=()=>{};window.renderProbe={queued:0,unseen:true,begin(){},end(){},frame(){},present(){},mark(){}}` })
  }
  let stage = 'opening', over = false
  const most = {}
  const watching = (async () => {
    while (!over) {
      const { processInfo } = await system('SystemInfo.getProcessInfo')
      try {
        const now = { second: Math.round((Date.now() - from) / 1000), ...sizes(processInfo) }
        if (!(now.all <= most[stage]?.all)) most[stage] = now
      } catch (error) { console.log(String(error).slice(0, 200)) }
      await nap(1500)
    }
  })()
  const is = async (expression) => (await page('Runtime.evaluate', { expression })).result?.value
  const [[, first], ...rest] = Object.entries(places)
  await page('Page.navigate', { url: site + '#' + first })
  while (!(await is(`!!document.querySelector('#poster.ready')`)) && Date.now() - from < 2e5) await nap(300)
  await is(`document.querySelector('#poster').click()`)
  while ((await is(`!!document.querySelector('#outlook')`)) && Date.now() - from < 2e5) await nap(200)
  stage = 'door'
  await nap(2 * stay)
  for (const [name, place] of rest) { stage = name; await is(`location.hash = '${place}'`); await nap(stay) }
  over = true
  await watching
  for (const [name, row] of Object.entries(most)) console.log(name.padEnd(11), JSON.stringify(row))
} finally {
  chrome.kill()
  await nap(1500)
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 })
}
process.exit()
