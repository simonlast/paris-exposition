// Counts the pictures that each shader reads in its fragment stage. Graphics cards
// of a Mac allow 16 and refuse the whole material beyond that, so 15 is our limit.
//
//   node tools/pictures.mjs [-- --all]
//
// It draws the scene small from many places, so that every material is built.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { close, stills } from './proof/views.mjs'

const limit = 15
const all = process.argv.includes('--all')
const server = await createServer({
  logLevel: 'silent',
  server: { port: 5330, host: '127.0.0.1', hmr: false, ws: false, watch: null },
  cacheDir: join(tmpdir(), 'pictures'),
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
let found, errors
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 200 } })
  page.setDefaultTimeout(600000)
  errors = []
  page.on('console', (m) => {
    if (m.type() === 'error' && m.text().includes('Shader Error')) errors.push(m.text().slice(0, 600))
  })
  const url = server.resolvedUrls.local[0] + 'pictures.html'
  await page.route(url, (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<canvas id="view" width="320" height="200"></canvas>',
    }),
  )
  await page.addInitScript(() => {
    const programs = (window.programs = [])
    const link = WebGL2RenderingContext.prototype.linkProgram
    WebGL2RenderingContext.prototype.linkProgram = function (program) {
      programs.push([this, program])
      return link.call(this, program)
    }
  })
  await page.goto(url)
  await page.evaluate(async () => {
    window.draw = await (await import('/src/app/world.ts')).world(document.querySelector('#view'))
  })
  for (const { view } of [...stills, ...close]) await page.evaluate((v) => window.draw(v, 0), view)
  found = await page.evaluate(() => {
    const seen = new Map()
    for (const [gl, program] of window.programs) {
      const shaders = gl.getAttachedShaders(program) ?? []
      const source = shaders
        .filter((s) => gl.getShaderParameter(s, gl.SHADER_TYPE) === gl.FRAGMENT_SHADER)
        .map((s) => gl.getShaderSource(s))
        .join('')
      const kinds = [
        gl.SAMPLER_2D,
        gl.SAMPLER_3D,
        gl.SAMPLER_CUBE,
        gl.SAMPLER_2D_SHADOW,
        gl.SAMPLER_2D_ARRAY,
        gl.SAMPLER_2D_ARRAY_SHADOW,
        gl.SAMPLER_CUBE_SHADOW,
        gl.INT_SAMPLER_2D,
        gl.UNSIGNED_INT_SAMPLER_2D,
      ]
      const read = []
      for (let i = 0; i < (gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) ?? 0); i++) {
        const { name, type, size } = gl.getActiveUniform(program, i)
        const plain = name.replace(/\[.*/, '')
        if (kinds.includes(type) && new RegExp('\\b' + plain.split('.').at(-1) + '\\b').test(source))
          read.push(size > 1 ? `${plain} x${size}` : plain)
      }
      const count = read.reduce((n, r) => n + Number(/ x(\d+)$/.exec(r)?.[1] ?? 1), 0)
      const name = /#define SHADER_NAME (.*)/.exec(source)?.[1] ?? 'without a name'
      const key = name + ' ' + read.join()
      if (!seen.has(key)) seen.set(key, { name, count, read })
    }
    return [...seen.values()].sort((a, b) => b.count - a.count)
  })
} finally {
  await browser.close()
  await server.close()
}
for (const { name, count, read } of all ? found : found.slice(0, 12))
  console.log(`${String(count).padStart(2)}  ${name}: ${read.join(', ')}`)
console.log(`${found.length} materials, the most pictures in one: ${found[0]?.count ?? 0} of ${limit}`)
for (const e of errors) console.error(e)
const over = found.filter((f) => f.count > limit)
if (!found.length || over.length || errors.length) {
  console.error(over.map((f) => f.name + ' reads ' + f.count).join('\n') || 'Shaders failed')
  process.exitCode = 1
}
