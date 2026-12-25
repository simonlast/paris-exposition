// Would shaders be ready sooner if they were compiled from the first second?
//   npm run build && node tools/earlyShaders.mjs [--gpu] [--rounds=2]
// Records the source of every program in one visit. Then opens the scene in new
// browsers with empty caches, in turn as it is and with those sources compiled in
// a context of their own while the files load. Chrome keeps programs by source.
// A Mac also keeps what it compiled for any browser. Each visit therefore has a
// number of its own in every shader, in a branch that is never taken.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const gpu = process.argv.includes('--gpu')
const rounds = Number(process.argv.find((a) => a.startsWith('--rounds='))?.slice(9) ?? 2)
const local = '/opt/pw-browsers/chromium'
const server = await preview({
  base: '/paris-exposition/',
  logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0 },
})

function watch() {
  const t = (window.times = {})
  const open = []
  window.renderProbe = {
    begin: (name) => {
      open.push(name)
      t[name + ' begins'] ??= performance.now()
    },
    end: () => (t[open.pop() + ' ends'] ??= performance.now()),
    frame() {},
    present: () => (t.drawn ??= performance.now()),
  }
}
function record() {
  const gl = WebGL2RenderingContext.prototype
  const source = new WeakMap(),
    program = new WeakMap()
  window.programs = []
  const of = (p) => program.get(p) ?? program.set(p, { shaders: [], names: [] }).get(p)
  const wrap = (name, before) => {
    const call = gl[name]
    gl[name] = function (...args) {
      before(...args)
      return call.apply(this, args)
    }
  }
  wrap('shaderSource', (s, text) => source.set(s, text))
  wrap('attachShader', (p, s) => of(p).shaders.push(source.get(s)))
  wrap('bindAttribLocation', (p, i, name) => of(p).names.push([i, name]))
  wrap('linkProgram', (p) => window.programs.push(of(p)))
}
function unlike(visit) {
  const gl = WebGL2RenderingContext.prototype
  const send = gl.shaderSource
  gl.shaderSource = function (shader, text) {
    const part = this.getShaderParameter(shader, this.SHADER_TYPE) === this.VERTEX_SHADER
    const never = part ? `if(gl_VertexID<-${visit})return;` : `if(gl_FragCoord.x<-${visit}.)return;`
    if (text.startsWith('#version 300 es'))
      text = text.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/, (main) => main + never)
    return send.call(this, shader, text)
  }
}
function ahead() {
  fetch('early.json')
    .then((r) => r.json())
    .then((programs) => {
      const gl = new OffscreenCanvas(1, 1).getContext('webgl2', { powerPreference: 'high-performance' })
      window.kept = gl
      gl.getExtension('WEBGL_multi_draw')
      gl.getExtension('KHR_parallel_shader_compile')
      window.times['early begins'] = performance.now()
      const linked = programs.map(({ shaders, names }) => {
        const p = gl.createProgram()
        shaders.forEach((text, i) => {
          const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)
          gl.shaderSource(s, text)
          gl.compileShader(s)
          gl.attachShader(p, s)
        })
        for (const [i, name] of names) gl.bindAttribLocation(p, i, name)
        gl.linkProgram(p)
        return p
      })
      gl.flush()
      window.times['early sent'] = performance.now()
      const done = 0x91b1
      const look = () => {
        if (!linked.every((p) => gl.getProgramParameter(p, done))) return setTimeout(look, 100)
        window.times['early ends'] = performance.now()
        window.times.failed = linked.filter((p) => !gl.getProgramParameter(p, gl.LINK_STATUS)).length
      }
      look()
    })
}

let programs
let visits = 1000 + (Date.now() % 1e6)
async function visit(gpu, ...scripts) {
  const browser = await chromium.launch({
    ...(gpu ? { channel: 'chromium' } : {}),
    ...(existsSync(local) ? { executablePath: local } : {}),
    args: gpu
      ? ['--use-angle=metal', '--ignore-gpu-blocklist']
      : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  })
  const page = await browser.newPage({
    viewport: gpu ? { width: 1440, height: 900 } : { width: 480, height: 300 },
  })
  page.setDefaultTimeout(400000)
  page.on('pageerror', (e) => console.error(e.message))
  if (!scripts.includes(record)) await page.addInitScript(unlike, ++visits)
  for (const script of scripts) await page.addInitScript(script)
  await page.route('**/early.json', (r) => r.fulfill({ json: programs }))
  await page.goto(server.resolvedUrls.local[0], { waitUntil: 'commit' })
  await page.waitForSelector('#poster.ready')
  // Until then the pictures of the view all round hang before the scene.
  await page.waitForSelector('#outlook', { state: 'detached' })
  const times = await page.evaluate(() => window.times)
  const found = await page.evaluate(() => window.programs)
  await browser.close()
  if (found) return found
  const s = (name) => times[name] && +(times[name] / 1000).toFixed(1)
  return {
    'scene built': s('shader preparation begins'),
    'shaders take': +(
      (times['shader preparation ends'] - times['shader preparation begins']) /
      1000
    ).toFixed(1),
    'first picture': s('drawn'),
    'early from': s('early begins'),
    'early sent': s('early sent'),
    'early to': s('early ends'),
    'early failed': times.failed,
  }
}
try {
  // Drawn in software, so that the card has seen nothing yet.
  programs = await visit(false, record)
  const text = JSON.stringify(programs)
  console.log(
    `${programs.length} programs, ${new Set(programs.map((p) => p.shaders.join())).size} different, ` +
      `${(text.length / 1e6).toFixed(1)} MB of source, ${(gzipSync(text, { level: 9 }).length / 1e6).toFixed(2)} MB zipped`,
  )
  const table = {}
  for (let i = 1; i <= rounds; i++) {
    table['early ' + i] = await visit(gpu, watch, ahead)
    table['as it is ' + i] = await visit(gpu, watch)
  }
  console.table(table)
} finally {
  await server.close()
}
