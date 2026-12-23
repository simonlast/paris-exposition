// A 2048 x 2048 colour picture on its way to the card, one part of 4 MB a frame.
// Compares sending it as colour (SRGB8_ALPHA8) with sending it as plain numbers (RGBA8)
// that the card writes into the colour format by one draw. Each kind runs twice, in turn.
// node tools/proof/upload2.mjs   (about 15 seconds; --software in a container)
import { createRequire } from 'node:module'
const { chromium } = createRequire(process.cwd() + '/')('playwright')
const soft = process.argv.includes('--software')
const args = soft
  ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
  : ['--use-angle=metal', '--ignore-gpu-blocklist']
const b = await chromium.launch({ headless: soft, args, executablePath: process.env.CHROME })
const p = await b.newPage()
p.on('console', (m) => console.log(m.text()))
await p.goto('about:blank')
console.log(
  await p.evaluate(async () => {
    const gl = document.createElement('canvas').getContext('webgl2')
    const side = 2048
    const make = async () => {
      const c = new OffscreenCanvas(side, side),
        g = c.getContext('2d', { alpha: false })
      const noise = g.createImageData(side, side)
      for (let i = 0; i < noise.data.length; i++)
        noise.data[i] = i % 4 === 3 ? 255 : (i * 2654435761) >>> 24
      g.putImageData(noise, 0, 0)
      const file = await c.convertToBlob({ type: 'image/webp', quality: 0.9 })
      return createImageBitmap(file, {
        imageOrientation: 'flipY',
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      })
    }
    const frame = () => new Promise((r) => requestAnimationFrame(r))
    const room = (format, sizes) => {
      const t = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texStorage2D(gl.TEXTURE_2D, sizes, format, side, side)
      return t
    }
    const shader = (type, text) => {
      const s = gl.createShader(type)
      gl.shaderSource(s, '#version 300 es\nprecision highp float;precision highp sampler2D;' + text)
      gl.compileShader(s)
      return s
    }
    const program = gl.createProgram()
    gl.attachShader(
      program,
      shader(
        gl.VERTEX_SHADER,
        'void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}',
      ),
    )
    gl.attachShader(
      program,
      shader(
        gl.FRAGMENT_SHADER,
        `uniform sampler2D from;out vec4 to;void main(){
      vec4 c=texelFetch(from,ivec2(gl_FragCoord.xy),0);
      to=vec4(mix(c.rgb/12.92,pow((c.rgb+.055)/1.055,vec3(2.4)),step(.04045,c.rgb)),c.a);}`,
      ),
    )
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return gl.getProgramInfoLog(program)
    const target = gl.createFramebuffer()
    const send = async (image, format, parts) => {
      const t = room(format, format === gl.RGBA8 ? 1 : 12)
      const calls = [],
        late = []
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
      const rows = side / parts
      let before = await frame()
      for (let i = 0; i < parts; i++) {
        const now = performance.now()
        gl.bindTexture(gl.TEXTURE_2D, t)
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS, i * rows)
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, i * rows, side, rows, gl.RGBA, gl.UNSIGNED_BYTE, image)
        calls.push(+(performance.now() - now).toFixed(1))
        // All that lies before it in the row to the card, done.
        const pixel = new Uint8Array(4)
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
        late.push(+(performance.now() - now).toFixed(1))
        const at = await frame()
        before = at
      }
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0)
      let made = t,
        turned
      if (format === gl.RGBA8) {
        const now = performance.now()
        made = room(gl.SRGB8_ALPHA8, 12)
        gl.bindFramebuffer(gl.FRAMEBUFFER, target)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, made, 0)
        gl.viewport(0, 0, side, side)
        gl.bindTexture(gl.TEXTURE_2D, t)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
        gl.useProgram(program)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        gl.bindTexture(gl.TEXTURE_2D, made)
        gl.generateMipmap(gl.TEXTURE_2D)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        turned = +(performance.now() - now).toFixed(1)
      }
      return {
        made,
        text: `the page ${JSON.stringify(calls)}, until the card has it ${JSON.stringify(late)}${turned === undefined ? '' : `, made into colour ${turned}`}`,
      }
    }
    const read = (t) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
      const all = new Uint8Array(side * side * 4)
      gl.readPixels(0, 0, side, side, gl.RGBA, gl.UNSIGNED_BYTE, all)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      return all
    }
    const out = []
    const image = await make()
    let straight, turned
    for (let round = 0; round < 3; round++)
      for (const [name, format, parts] of [
        ['colour, 4 parts', gl.SRGB8_ALPHA8, 4],
        ['numbers, 4 parts', gl.RGBA8, 4],
        ['colour, whole', gl.SRGB8_ALPHA8, 1],
        ['numbers, whole', gl.RGBA8, 1],
      ]) {
        for (let i = 0; i < 8; i++) await frame()
        const { made, text } = await send(image, format, parts)
        out.push(`${name}: ${text}`)
        if (format === gl.RGBA8) turned = made
        else straight = made
      }
    const [a, c] = [read(straight), read(turned)]
    let off = 0,
      most = 0
    for (let i = 0; i < a.length; i++)
      if (a[i] !== c[i]) (off++, (most = Math.max(most, Math.abs(a[i] - c[i]))))
    out.push(
      `values that differ between the two ways: ${off} of ${a.length}, by at most ${most}; errors ${gl.getError()}`,
    )
    return 'ms\n' + out.join('\n')
  }),
)
await b.close()
