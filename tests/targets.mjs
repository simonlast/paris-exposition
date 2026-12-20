// Run after npm run build, or point SITE_URL at an already deployed build.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { preview } from 'vite'

const folder = process.env.QA_DIR || '.test/targets'
mkdirSync(folder, { recursive: true })
const server = process.env.SITE_URL
  ? null
  : await preview({ base: '/paris-exposition/', preview: { host: '127.0.0.1', port: 4212 } })
const site = process.env.SITE_URL || server.resolvedUrls.local[0]

// Inspect the actual multisample target before Three resolves it. Querying
// MAX_SAMPLES alone misses drivers with lower limits for float attachments.
function inspectTarget() {
  const proto = WebGL2RenderingContext.prototype
  const clear = proto.clear
  proto.clear = function (mask) {
    if (
      this.canvas.id === 'view' &&
      this.getParameter(this.DRAW_FRAMEBUFFER_BINDING) &&
      this.getParameter(this.SAMPLES) > 0
    ) {
      const bits = [this.RED_BITS, this.GREEN_BITS, this.BLUE_BITS, this.ALPHA_BITS, this.DEPTH_BITS]
      const target = {
        bits: bits.map((p) => this.getParameter(p)),
        samples: this.getParameter(this.SAMPLES),
        complete: this.checkFramebufferStatus(this.DRAW_FRAMEBUFFER) === this.FRAMEBUFFER_COMPLETE,
      }
      // The transom is also multisampled. Identify the main pass by the
      // full viewport, independently of format, and check both attachments.
      const [, , width, height] = this.getParameter(this.VIEWPORT)
      if (width === this.drawingBufferWidth && height === this.drawingBufferHeight) {
        window.qaSceneTarget = target
        proto.clear = clear
      } else if (width === 512 && height === 256) window.qaTransom = target
    }
    return clear.call(this, mask)
  }
}

async function inspectFrame(png) {
  const gl = document.querySelector('#view').getContext('webgl2')
  const debug = gl.getExtension('WEBGL_debug_renderer_info')
  const counts = (format) =>
    Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES))
  const frame = {
    renderer: gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
    float: !!gl.getExtension('EXT_color_buffer_float'),
    color: counts(gl.R11F_G11F_B10F),
    depth: counts(gl.DEPTH_COMPONENT24),
    target: window.qaSceneTarget,
    transom: window.qaTransom,
    lost: gl.isContextLost(),
    error: gl.getError(),
  }
  // Inspect the presented screenshot. readPixels on a discarded backbuffer
  // after composition can return black even for a healthy frame.
  const image = new Image()
  image.src = 'data:image/png;base64,' + png
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.width
  canvas.height = image.height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, 0, 0)
  const rgba = ctx.getImageData(0, 0, image.width, image.height).data
  let sum = 0,
    squares = 0,
    nonblack = 0
  for (let i = 0; i < rgba.length; i += 4) {
    const luma = (rgba[i] + 2 * rgba[i + 1] + rgba[i + 2]) / 4
    sum += luma
    squares += luma * luma
    if (luma > 5) nonblack++
  }
  const n = rgba.length / 4,
    mean = sum / n
  return { ...frame, mean, deviation: Math.sqrt(squares / n - mean * mean), nonblack: nonblack / n }
}

async function check(name, args) {
  const browser = await chromium.launch({ channel: 'chrome', args })
  try {
    const page = await browser.newPage({
      viewport: { width: 960, height: 600 },
      reducedMotion: 'reduce',
    })
    const errors = []
    page.setDefaultTimeout(90000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error' || /WebGL: (INVALID|OUT_OF_MEMORY|CONTEXT_LOST)/i.test(m.text()))
        errors.push(m.text())
    })
    await page.addInitScript(inspectTarget)
    await page.goto(site + '#1,18,6,1.72,-23,2,0,-1,explore')
    await page.waitForSelector('#load[hidden]', { state: 'attached' })
    await page.keyboard.press('h')
    await page.waitForSelector('body.immersive', { state: 'attached' })
    const shot = await page.locator('#view').screenshot({ path: folder + '/' + name + '.png' })
    const report = await page.evaluate(inspectFrame, shot.toString('base64'))
    console.log(name, report)
    writeFileSync(folder + '/' + name + '.json', JSON.stringify({ ...report, errors }, null, 2))
    assert.deepEqual(errors, [])
    assert.equal(report.error, 0, 'WebGL error')
    assert.equal(report.lost, false, 'WebGL context lost')
    if (name === 'swiftshader') assert.match(report.renderer, /swiftshader/i)
    assert.ok(
      report.float && report.color.includes(4) && report.depth.includes(4),
      '4× HDR and depth required',
    )
    assert.deepEqual(report.target, { bits: [11, 11, 10, 0, 24], samples: 4, complete: true })
    assert.deepEqual(report.transom, { bits: [8, 8, 8, 8, 24], samples: 4, complete: true })
    assert.ok(report.nonblack > 0.9 && report.mean > 25 && report.deviation > 15, 'Blank or flat scene')
  } finally {
    await browser.close()
  }
}

try {
  for (const [name, args] of [
    ['chrome', []],
    ['swiftshader', ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']],
  ]) {
    try {
      await check(name, args)
    } catch (e) {
      console.error(name, e)
      process.exitCode = 1
    }
  }
} finally {
  await server?.close()
}
