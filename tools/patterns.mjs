// Draws the patterns in tools/patterns/*.glsl once each into a picture that repeats: colour, and as its fourth
// channel how far things stand out, 1 at the face and 0 at the bottom of a joint. The card makes coarser copies of a
// picture, so bricks keep their tone and their play from any distance. A formula in a finish has to fade by a rule of
// its own, and looked flat and too dark from 25 m (docs/surfaces.md).
//   node tools/patterns.mjs [name]      writes public/patterns/<name>.webp
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import sharp from 'sharp'
import { openBrowser } from '../tests/marquetry/browser.mjs'

/** Dots of a side, and looks a dot each way. */
const side = 1024,
  looks = 4
const only = process.argv[2]
const browser = await openBrowser()
const page = await browser.newPage()
mkdirSync('public/patterns', { recursive: true })
for (const one of readdirSync('tools/patterns')) {
  const name = one.replace('.glsl', '')
  if (only && name !== only) continue
  const text = readFileSync('tools/patterns/' + one, 'utf8')
  const size = /size ([\d.]+) ([\d.]+)/.exec(text).slice(1).map(Number)
  const rows = await page.evaluate(drawn, { text, size, side, looks })
  const file = `public/patterns/${name}.webp`
  // The first row of the picture lies at the top, the first of the pattern at the foot.
  const { size: bytes } = await sharp(Buffer.from(rows, 'base64'), {
    raw: { width: side, height: side, channels: 4 },
  })
    .flip()
    .webp({ quality: 90, alphaQuality: 90, exact: true })
    .toFile(file)
  console.log(`${file}: ${size.join(' by ')} m, ${Math.round(bytes / 1000)} KB`)
}
await browser.close()

function drawn({ text, size, side, looks }) {
  const canvas = Object.assign(document.createElement('canvas'), { width: side, height: side })
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: false })
  const program = gl.createProgram()
  for (const [kind, code] of [
    [gl.VERTEX_SHADER, 'void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.);}'],
    [
      gl.FRAGMENT_SHADER,
      `precision highp float;out vec4 dot_;
      float hash21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      ${text}
      void main(){
        vec4 sum=vec4(0.);
        for(int y=0;y<${looks};y++)for(int x=0;x<${looks};x++)
          sum+=pattern((gl_FragCoord.xy-.5+(vec2(x,y)+.5)/${looks}.)*vec2(${size.map((v) => (v / side).toFixed(9))}));
        sum/=${looks * looks}.;
        dot_=vec4(mix(12.92*sum.rgb,1.055*pow(sum.rgb,vec3(1./2.4))-.055,step(.0031308,sum.rgb)),sum.a);
      }`,
    ],
  ]) {
    const shader = gl.createShader(kind)
    gl.shaderSource(shader, '#version 300 es\n' + code)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  gl.useProgram(program)
  gl.viewport(0, 0, side, side)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  const rows = new Uint8Array(4 * side * side)
  gl.readPixels(0, 0, side, side, gl.RGBA, gl.UNSIGNED_BYTE, rows)
  let out = ''
  for (let i = 0; i < rows.length; i += 30000) out += String.fromCharCode(...rows.subarray(i, i + 30000))
  return btoa(out)
}
