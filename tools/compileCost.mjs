// What the card's compiler takes for each program of the site, one after the other, as on a computer
// that has never seen them: every text gets a number of its own that changes nothing one can see.
//   node tools/compileCost.mjs [--rounds=1] [--only=big|small] [file.json …]
// Without files, those of tools/shade. Runs on any Mac, best on a hosted one (compile.yml).
import { chromium } from 'playwright'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { reader } from '../src/marquetry/kept.ts'

const option = (name, value) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? value
const files = process.argv.slice(2).filter((a) => !a.startsWith('--'))
if (!files.length) files.push('tools/shade/' + JSON.parse(readFileSync('tools/shade/made.json')).shaders)
const only = option('only', 'all')
const local = process.env.CHROME ?? '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }),
  args: [
    '--enable-unsafe-webgpu',
    ...(process.platform === 'darwin'
      ? ['--use-angle=metal', '--ignore-gpu-blocklist']
      : ['--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--enable-unsafe-swiftshader']),
  ],
})
const page = await browser.newPage()
page.on('console', (m) => console.log(m.text()))
await page.route('http://localhost/', (r) =>
  r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }),
)
await page.goto('http://localhost/')
await page.evaluate(async () => {
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })
  const requiredLimits = {}
  for (const name in adapter.limits) requiredLimits[name] = adapter.limits[name]
  delete requiredLimits.minSubgroupSize
  delete requiredLimits.maxSubgroupSize
  const device = await adapter.requestDevice({ requiredFeatures: [...adapter.features], requiredLimits })
  console.log(`${adapter.info.vendor} ${adapter.info.architecture} ${adapter.info.description}`)
  // Three numbers of a text, a last digit off.
  const unlike = (code, n) => {
    let left = 3
    return code.replace(/\b(0\.[1-9]\d*|[1-9]\.\d+)f\b/g, (all, v) =>
      left-- > 0 ? (v * (1 + (n % 4096) * 2.4e-7)).toFixed(9) + 'f' : all,
    )
  }
  window.compile = async ({ layouts, way, vertex, fragment, n }) => {
    const module = (code) =>
      device.createShaderModule({ code: 'diagnostic(off,derivative_uniformity);\n' + unlike(code, n) })
    const layout = device.createPipelineLayout({
      bindGroupLayouts: way.layout.map((i) => device.createBindGroupLayout(layouts[i])),
    })
    const whole = { ...way, layout, vertex: { ...way.vertex, module: module(vertex) } }
    if (way.fragment) whole.fragment = { ...way.fragment, module: module(fragment) }
    const began = performance.now()
    try {
      await device.createRenderPipelineAsync(whole)
    } catch (e) {
      return { wrong: e.message.slice(0, 300) }
    }
    return { ms: performance.now() - began }
  }
})
const seed = ((Date.now() / 1000) % 3000) | 0
const out = []
let n = seed
for (let round = 0; round < +option('rounds', 1); round++)
  for (const file of files) {
    const kept = JSON.parse(readFileSync(file)),
      read = reader(kept)
    const { ways, layouts } = kept.ahead
    let sum = 0,
      many = 0
    const seen = new Set(),
      numbers = new Map()
    for (const [i, way] of ways.entries()) {
      const pair = way.vertex.module + way.fragment?.module
      if (seen.has(pair)) continue
      seen.add(pair)
      const vertex = read(way.vertex.module),
        fragment = way.fragment && read(way.fragment.module)
      const big = (fragment?.length ?? 0) > 50000
      if ((only === 'big' && !big) || (only === 'small' && big)) continue
      // A surface that was met with other corners keeps its number.
      const met = numbers.has(way.fragment?.module)
      if (!met) numbers.set(way.fragment?.module, n++)
      const mine = numbers.get(way.fragment?.module)
      // First with a surface of one colour, so that what is left is the price of the surface.
      const entry = way.fragment?.entryPoint
      const plain =
        big &&
        (await page.evaluate((of) => window.compile(of), {
          layouts,
          way: { ...way, fragment: { ...way.fragment, constants: undefined } },
          vertex,
          fragment: `@fragment fn ${entry}() -> @location(0) vec4<f32> { return vec4<f32>(0.${1000 + mine}f); }`,
          n: mine,
        }))
      if (plain.wrong) console.log(i, 'plain', plain.wrong)
      const { ms, wrong } = await page.evaluate((of) => window.compile(of), {
        layouts,
        way,
        vertex,
        fragment,
        n: n++,
      })
      if (wrong) console.log(i, way.fragment?.module, wrong)
      sum += (ms ?? 0) + (plain.ms ?? 0)
      many++
      out.push({
        file,
        round,
        i,
        vertex: way.vertex.module,
        fragment: way.fragment?.module,
        letters: fragment?.length,
        ms,
      })
      console.log(
        `${way.name ?? way.fragment?.module ?? '-'} ${vertex.length} ${fragment?.length ?? 0} ${plain.ms?.toFixed(0) ?? '-'} + ${ms?.toFixed(0)} ms${met ? ', surface known' : ''}`,
      )
    }
    console.log(
      `${file}, round ${round}: ${many} programs, ${(sum / 1000).toFixed(1)} s one after the other`,
    )
  }
mkdirSync('.test', { recursive: true })
writeFileSync('.test/compile.json', JSON.stringify(out))
await browser.close()
