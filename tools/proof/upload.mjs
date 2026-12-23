// How long one picture takes to the card, by kind and by its place in the row.
// node upload.mjs   (from the repository folder, for playwright; about 10 seconds)
import { createRequire } from 'node:module'
const { chromium } = createRequire(process.cwd() + '/')('playwright')
const args = process.argv.includes('--software')
  ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
  : ['--use-angle=metal', '--ignore-gpu-blocklist']
const executablePath = process.env.CHROME
const b = await chromium.launch({ headless: process.argv.includes('--software'), args, executablePath })
const p = await b.newPage()
await p.goto('about:blank')
const rows = await p.evaluate(async () => {
  const gl = document.createElement('canvas').getContext('webgl2')
  const make = async (w, h, { alpha, type = 'image/webp', flip }) => {
    const c = new OffscreenCanvas(w, h),
      g = c.getContext('2d', { alpha })
    for (let i = 0; i < 3000; i++) {
      g.fillStyle = `hsla(${(i * 47) % 360} 60% 50% / ${alpha ? 0.5 : 1})`
      g.fillRect((i * 193) % w, (i * 389) % h, 120, 90)
    }
    const file = await c.convertToBlob({ type, quality: 0.9 })
    return createImageBitmap(file, {
      imageOrientation: flip ? 'flipY' : 'from-image',
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
    })
  }
  const frame = () => new Promise((r) => requestAnimationFrame(r))
  const rest = async () => {
    for (let i = 0; i < 12; i++) await frame()
  }
  const send = (image, format, sizes, parts = 1) => {
    const t = gl.createTexture()
    const at = [performance.now()]
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    gl.texStorage2D(gl.TEXTURE_2D, sizes ? 12 : 1, format, image.width, image.height)
    const rows = image.height / parts
    for (let i = 0; i < parts; i++) {
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, i * rows)
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        0,
        i * rows,
        image.width,
        rows,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        image,
      )
      at.push(performance.now())
    }
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0)
    if (sizes) gl.generateMipmap(gl.TEXTURE_2D)
    at.push(performance.now())
    return at.slice(1).map((n, i) => +(n - at[i]).toFixed(1))
  }
  const out = []
  for (const [name, w, h, how, format, sizes, parts] of [
    ['colour, opaque', 2048, 2048, { alpha: false, flip: true }, gl.SRGB8_ALPHA8, true],
    ['colour, see-through', 2048, 2048, { alpha: true, flip: true }, gl.SRGB8_ALPHA8, true],
    ['colour, not flipped', 2048, 2048, { alpha: false }, gl.SRGB8_ALPHA8, true],
    ['colour, 2048 x 1536', 2048, 1536, { alpha: false, flip: true }, gl.SRGB8_ALPHA8, true],
    ['numbers, opaque', 2048, 2048, { alpha: false, flip: true }, gl.RGBA8, true],
    ['colour, one size only', 2048, 2048, { alpha: false, flip: true }, gl.SRGB8_ALPHA8, false],
    ['colour, in 4 parts', 2048, 2048, { alpha: false, flip: true }, gl.SRGB8_ALPHA8, true, 4],
  ]) {
    const images = await Promise.all([0, 1, 2, 3, 4, 5].map(() => make(w, h, how)))
    await rest()
    const alone = []
    for (const image of images.slice(0, 3)) {
      alone.push(send(image, format, sizes, parts))
      await rest()
    }
    const together = images.slice(3).map((image) => send(image, format, sizes, parts))
    await rest()
    out.push(
      `${name}: one a frame ${JSON.stringify(alone)}, three in a frame ${JSON.stringify(together)}`,
    )
  }
  return out
})
console.log('ms for each: the picture (or its parts), then its smaller sizes\n' + rows.join('\n'))
await b.close()
