// How long does a card that has never seen them take for the entrance's ways to draw: each program as it is (own),
// or a few that stand in for several (stands)?   node time.mjs [--rounds=2] [--most=16,7] [--only=own,stands]
// Nothing else is on the page, a new browser each time. A number of its own goes into every program, so that macOS has never seen it.
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { readFileSync, existsSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const { chromium } = await import('playwright').catch(() => createRequire(process.cwd() + '/package.json')('playwright'))
const here = dirname(fileURLToPath(import.meta.url)), option = (n, or) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
const kinds = option('only', 'own,stands').split(','), mac = process.platform === 'darwin'
const files = Object.fromEntries(kinds.map((k) => [k, gunzipSync(readFileSync(join(here, k + '.json.gz')))]))
const server = createServer((q, r) => { const f = files[q.url.slice(1)]; r.setHeader('content-type', f ? 'application/json' : 'text/html'); r.end(f ?? '<!doctype html><title>x</title>') })
await new Promise((d) => server.listen(0, 'localhost', d))
let salt = Date.now() % 1e6
const times = {}
for (let round = 0; round < +option('rounds', 2); round++) for (const most of option('most', '16,7').split(',')) for (const kind of round % 2 ? [...kinds].reverse() : kinds) {
  const path = '/opt/pw-browsers/chromium'
  const browser = await chromium.launch({ ...(existsSync(path) ? { executablePath: path } : { channel: 'chromium' }), args: ['--enable-unsafe-webgpu', ...(mac ? ['--use-angle=metal', '--ignore-gpu-blocklist'] : ['--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--enable-unsafe-swiftshader'])] })
  const page = await browser.newPage(); page.setDefaultTimeout(0)
  await page.goto(`http://localhost:${server.address().port}/`)
  const told = await page.evaluate(async ([kind, most, salt]) => {
    const { ahead, texts } = await (await fetch('/' + kind)).json()
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }), limits = {}
    for (const k in adapter.limits) if (typeof adapter.limits[k] === 'number') limits[k] = adapter.limits[k]
    const device = await adapter.requestDevice({ requiredFeatures: [...adapter.features], requiredLimits: limits })
    const errors = []; device.onuncapturederror = (e) => errors.push(e.error.message.slice(0, 200))
    // A sum that is never true, but which nobody can leave out.
    const salted = (code, n) => {
      const m = /@(vertex|fragment)\s*\nfn main\(([^]*?)\) -> ([^{]+?) \{\n/.exec(code); if (!m) return code
      const x = /(\w+): (vec\d<f32>|f32|u32)/.exec(m[2]); if (!x) return code
      const v = x[2] === 'u32' ? `${x[1]} == ${4e9 + n}u` : `${x[1]}${x[2] === 'f32' ? '' : '.x'} == ${-123456 - n}f`
      const type = m[3].replace(/@\w+(\([^)]*\))?\s*/g, '').trim(), at = m.index + m[0].length
      return code.slice(0, at) + `    if (${v}) { ${m[1] === 'fragment' ? 'discard' : `return ${type}()`}; }\n` + code.slice(at)
    }
    const groups = ahead.layouts.map((l) => device.createBindGroupLayout(l)), long = (w) => texts[w.vertex.module].length + (texts[w.fragment?.module]?.length ?? 0)
    const ways = [...ahead.ways].sort((a, b) => long(b) - long(a)), modules = new Map()
    const start = performance.now(), ends = []
    const module = (n) => { if (!modules.has(n)) modules.set(n, device.createShaderModule({ code: 'diagnostic(off,derivative_uniformity);\n' + salted(texts[n], salt) })); return modules.get(n) }
    const turn = ways.values()
    let failed = 0
    await Promise.all(Array.from({ length: most }, async () => { for (const w of turn) {
      await device.createRenderPipelineAsync({ ...w, layout: device.createPipelineLayout({ bindGroupLayouts: w.layout.map((n) => groups[n]) }), vertex: { ...w.vertex, module: module(w.vertex.module) }, ...(w.fragment && { fragment: { ...w.fragment, module: module(w.fragment.module) } }) }).catch((e) => { failed++; errors.push(String(e.message).slice(0, 200)) })
      ends.push(performance.now() - start) } }))
    return { ways: ways.length, s: +(ends.at(-1) / 1000).toFixed(2), half: +(ends[ends.length >> 1] / 1000).toFixed(2), failed, errors: errors.slice(0, 2) }
  }, [kind, +most, ++salt])
  await browser.close(); (times[kind + ' ' + most] ??= []).push(told.s)
  console.log(`round ${round + 1}, ${most} at once, ${kind}: ${told.ways} ways in ${told.s} s, half of them after ${told.half}, ${told.failed} failed`, told.errors.join(' | '))
}
console.log(JSON.stringify(times)); server.close(); process.exit()
