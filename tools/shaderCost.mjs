// What the scene's shaders cost before their first frame. Takes a sample of the
// real programs, leaves out one shared part at a time and times each version:
// compiling and linking, then the first draw, when the driver builds the
// pipeline. Meaningful on a real graphics card only, so run it with --gpu.
import { build, preview } from 'vite'
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'

const gpu = process.argv.includes('--gpu')
const count = Number(process.argv.find((a) => a.startsWith('--count='))?.slice(8) ?? 8)
const outDir = '.test/shaders'
await build({
  base: './',
  logLevel: 'error',
  build: { outDir, emptyOutDir: true, minify: false, rollupOptions: { input: 'tools/load.html' } },
})
const server = await preview({
  build: { outDir },
  preview: { host: '127.0.0.1', port: 0 },
  logLevel: 'error',
})
const browser = await chromium.launch({
  ...(existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}),
  ...(gpu ? { channel: 'chromium' } : {}),
  args: gpu
    ? ['--use-angle=metal', '--ignore-gpu-blocklist']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } })
  page.setDefaultTimeout(300000)
  page.on('pageerror', (e) => console.error(e.message))
  await page.addInitScript(() => {
    const source = new WeakMap()
    window.programs = []
    const gl = WebGL2RenderingContext.prototype
    const { shaderSource, attachShader, linkProgram, useProgram } = gl
    gl.shaderSource = function (shader, text) {
      source.set(shader, text)
      shaderSource.call(this, shader, text)
    }
    gl.attachShader = function (program, shader) {
      ;(program.parts ??= []).push(source.get(shader))
      attachShader.call(this, program, shader)
    }
    gl.linkProgram = function (program) {
      window.programs.push(program)
      linkProgram.call(this, program)
    }
    gl.useProgram = function (program) {
      if (program) program.used = true
      useProgram.call(this, program)
    }
  })
  await page.goto(server.resolvedUrls.local[0] + 'tools/load.html')
  await page.waitForFunction(() => window.openWorld)
  await page.evaluate(() => window.openWorld(false))
  const all = await page.evaluate(() =>
    window.programs.filter((p) => p.used && p.parts[1].length > 50000).map((p) => p.parts),
  )
  // Evenly through the scene's own order.
  const sample = Array.from(
    { length: count },
    (_, i) => all[Math.floor(((i + 0.5) * all.length) / count)],
  )
  await page.goto('about:blank')
  const times = await page.evaluate((sample) => {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl.getExtension('EXT_color_buffer_float')
    const frame = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    for (const [format, at] of [
      [gl.R11F_G11F_B10F, gl.COLOR_ATTACHMENT0],
      [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT],
    ]) {
      const store = gl.createRenderbuffer()
      gl.bindRenderbuffer(gl.RENDERBUFFER, store)
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, format, 8, 8)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, store)
    }
    const settle = () => {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    }
    const swap = (text, pattern, by) => {
      const next = text.replace(pattern, by)
      if (next === text) throw Error('Nothing to leave out for ' + pattern)
      return next
    }
    const shadow = (f) =>
      swap(f, /directLight\.color \*= \( directLight\.visible && receiveShadow \)[^;]*;/, '')
    const mirror = (f) =>
      swap(
        swap(f, /iblIrradiance \+= getIBLIrradiance\([^;]*;/, 'iblIrradiance+=geometryNormal;'),
        /vec3 iblRadiance = getIBLRadiance\([^;]*;/,
        'vec3 iblRadiance=geometryNormal;',
      )
    const bounce = (f) =>
      f.replace(
        /vec4 traced=indirectLight\([^;]*;/,
        'vec4 traced=vec4(probeN,1.);covered=1.;mirrored=vec3(1.);',
      )
    const air = (f) => {
      const at = f.lastIndexOf('void main')
      return f.slice(0, at) + f.slice(at).replace(/gl_FragColor\.rgb=throughAir\([^;]*;/, '')
    }
    const plain = (f) => {
      const head = f.slice(0, f.lastIndexOf('void main'))
      const out = /layout\([^)]*\) out [^;]*? (\w+);/.exec(head)[1]
      return head + `void main(){${out}=vec4(diffuse,1.);}`
    }
    const versions = {
      'as drawn': (f) => f,
      'no sun shadow': shadow,
      'no reflections': mirror,
      'no bounced light': bounce,
      'no haze': air,
      'none of these': (f) => air(bounce(mirror(shadow(f)))),
      'flat colour': plain,
    }
    let salt = 1000 + Math.floor(Math.random() * 8000)
    const times = {}
    const run = (name, [vertex, fragment]) => {
      // A fresh constant keeps the driver from recognising an earlier program.
      salt++
      const end = (text, line) => text.slice(0, text.lastIndexOf('}')) + line + '}'
      const out = /layout\([^)]*\) out [^;]*? (\w+);/.exec(fragment)[1]
      const start = performance.now()
      const program = gl.createProgram()
      for (const [type, text] of [
        [gl.VERTEX_SHADER, end(vertex, `gl_Position.z+=1.${salt}e-9;`)],
        [gl.FRAGMENT_SHADER, end(fragment, `${out}.rgb*=.999${salt};`)],
      ]) {
        const shader = gl.createShader(type)
        gl.shaderSource(shader, text)
        gl.compileShader(shader)
        gl.attachShader(program, shader)
      }
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS))
        throw Error(name + ': ' + gl.getAttachedShaders(program).map((s) => gl.getShaderInfoLog(s)))
      const linked = performance.now()
      gl.useProgram(program)
      // Samplers of different kinds may not share a unit.
      let unit = 0
      for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
        const { name, type, size } = gl.getActiveUniform(program, i)
        if (type < gl.SAMPLER_2D || type === gl.FLOAT_MAT2 || !/SAMPLER/.test(kinds[type] ?? ''))
          continue
        gl.uniform1iv(
          gl.getUniformLocation(program, name),
          Array.from({ length: size }, () => unit++),
        )
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      const error = gl.getError()
      if (error) throw Error(name + ' did not draw: ' + error)
      settle()
      const row = (times[name] ??= { link: [], draw: [] })
      row.link.push(linked - start)
      row.draw.push(performance.now() - linked)
      gl.deleteProgram(program)
    }
    const kinds = {}
    for (const key in gl) if (/SAMPLER/.test(key) && typeof gl[key] === 'number') kinds[gl[key]] = key
    run('warm up', sample[0])
    delete times['warm up']
    // Turn the order round each time, so no version always goes first.
    const names = Object.keys(versions)
    sample.forEach(([vertex, fragment], i) => {
      for (let k = 0; k < names.length; k++) {
        const name = names[(k + i) % names.length]
        run(name, [vertex, versions[name](fragment)])
      }
    })
    return times
  }, sample)
  const mean = (list) => Math.round(list.reduce((a, b) => a + b, 0) / list.length)
  console.log(
    `${all.length} large programs in the opening view, ${sample.length} sampled. Mean ms each.`,
  )
  console.table(
    Object.fromEntries(
      Object.entries(times).map(([name, t]) => [
        name,
        { 'compile and link': mean(t.link), 'first draw': mean(t.draw) },
      ]),
    ),
  )
} finally {
  await browser.close()
  await server.close()
}
