// Draws photographs with the page and notes for every dot how far it is, whether it is a leaf
// how the page shades that leaf and what it draws ready lit. photo.py starts its rays from there.
//   node tools/light/plate/draw.mjs <folder> <id> … [--size=1400] [--gpu] [--part=0/18]
// --again takes those named in again.txt beside this, after a few shapes have changed.
// --missing leaves out what is drawn already, to go on after the browser was lost.
// --at=bridge:13,0,1.72,-90,5;…  draws views of the walk instead, to trace the light it should have:
// name:x,z,height,yaw,pitch. photo.py finds camera and sun beside the drawing.
// --query=sun=bridge  is what stands behind the ? of the address, to try something out.
// --picture saves the finished picture instead, as a visitor sees it, with the traced light on it.
// Views of the walk take it from public/light/plates: --at=bridge:…;bridge-other:… lays two lights on one view.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { comparisonViews } from '../../../src/archive/matches.ts'
import { parisLight } from '../../../src/light/parisLight.ts'
import { weatherOf } from '../../../src/light/weather.ts'
import { openStage, tidy } from '../../stage.mjs'

const args = process.argv.slice(2)
const option = (name, fallback) =>
  args.find((a) => a.startsWith('--' + name + '='))?.slice(name.length + 3) ?? fallback
const [folder, ...named] = args.filter((a) => !a.startsWith('--'))
// Neighbours go together, as they share most of what has to be loaded.
const [part, parts] = option('part', '0/1').split('/').map(Number)
const again =
  args.includes('--again') && readFileSync(new URL('again.txt', import.meta.url), 'utf8').split(/\s+/)
const walks = option('at', '')
  .split(';')
  .filter(Boolean)
  .map((text) => {
    const [id, pose] = text.split(':')
    const [x, z, y, yaw, pitch] = pose.split(',').map(Number)
    return { id, x, z, y, yaw, pitch, walk: true, aspect: 1.6 }
  })
const ids = walks.length
  ? walks.map((v) => v.id)
  : [...comparisonViews]
      .sort((a, b) => a.z - b.z)
      .map((m) => m.id)
      .filter((id) => (!again || again.includes(id)) && (!named.length || named.includes(id)))
      .filter((_, i, all) => Math.floor((i * parts) / all.length) === part)
const size = Number(option('size', 1400))
const picture = args.includes('--picture')
mkdirSync(folder, { recursive: true })

// The page keeps its buffers to itself, so these lines hand them out.
const patches = {
  'src/renderer/contact.ts': [
    'renderer.render(quad, screen)',
    'renderer.render(quad, screen);globalThis.drawn={renderer,target,shade,quad,screen};globalThis.last={renderer,mesh:quad,screen}',
    'renderer.render(sheet, screen)',
    'renderer.render(sheet, screen);globalThis.last={renderer,mesh:sheet,screen}',
  ],
  'src/app/world.ts': ['const stops = lens', 'globalThis.air=air;const stops = lens'],
  // Below minus one, a finish tells how much it glows by itself, and below that which way it
  // faces, with every fold and grain that is drawn.
  'src/renderer/air.ts': [
    'if(smoke<0.) outgoingLight=diffuseColor.rgb*-smoke;',
    `if(smoke<0.) outgoingLight=diffuseColor.rgb*-smoke;
       #if defined(STANDARD) || defined(LAMBERT)
       if(smoke<-1.5) outgoingLight=totalEmissiveRadiance;
       if(smoke<-2.5) outgoingLight=normal*.5+.5;
       #else
       if(smoke<-2.5) outgoingLight=vec3(.5);
       #endif`,
  ],
  // A view of the walk is no photograph, but light can be laid on it all the same.
  ...(picture &&
    walks.length && {
      'src/app/world.ts': [
        'const sunView = sunWalk(renderer)',
        'const sunView = sunWalk(renderer);globalThis.sunView=sunView',
        'sunView?.follow(x, y, z, rough() || !!probe)',
        'sunView?.follow(x, y, z, true)',
        'const stops = lens',
        'globalThis.air=air;const stops = lens',
        "const plate = lens?.id ? lightPlate(lens.id) : truth ? lightPlate('walk') : undefined",
        'const plate = globalThis.lit ? lightPlate(globalThis.lit) : undefined',
      ],
      'src/archive/surveys/lightPlates.ts': [
        'if (mark === undefined) return',
        '',
        'up: parisLight(id).sun.y, weather: weatherOf(id)',
        "up: parisLight('walk').sun.y, weather: weatherOf('walk')",
      ],
    }),
  // The light that is there already must not get in the way.
  ...(!picture && {
    'src/archive/surveys/lightPlates.ts': [
      'export function lightPlate(id: string): LightPlate | undefined {',
      'export function lightPlate(id: string): LightPlate | undefined {\n  if (id) return',
    ],
  }),
}
const { page, close } = await openStage({
  width: size + 100,
  height: size + 100,
  gpu: args.includes('--gpu'),
  plugins: [
    {
      name: 'plate-draw',
      enforce: 'pre',
      transform(code, id) {
        const file = Object.keys(patches).find((f) => id.endsWith(f))
        if (!file) return
        for (let i = 0; i < patches[file].length; i += 2) {
          if (!code.includes(patches[file][i])) throw new Error('nothing to hand out in ' + file)
          code = code.replace(patches[file][i], patches[file][i + 1])
        }
        return code
      },
    },
  ],
  first: () => {
    window.asked = window.busy = 0
    for (const name of ['fetch', 'createImageBitmap']) {
      const plain = window[name].bind(window)
      window[name] = (...a) => {
        window.asked++
        window.busy++
        return plain(...a).finally(() => window.busy--)
      }
    }
  },
})
const settled = async () => {
  await page.waitForLoadState('networkidle')
  for (let calm = 0; calm < 3;) {
    await page.waitForTimeout(150)
    calm = (await page.evaluate(() => window.busy + (window.sunView?.asked() ?? 0))) > 0 ? 0 : calm + 1
  }
}
await page.evaluate(
  async (query) => {
    if (query) history.replaceState(null, '', '?' + query)
    const { start } = await import('/tools/locatePage.js')
    window.locate = await start(window.view)
  },
  option('query', ''),
)
await settled()
const said = () => Math.round(process.uptime()) + ' s'
console.log('open', said())
// The finished picture, read from a texture of its own. After some minutes the canvas of a
// hosted Mac gives nothing but black.
const finished = async (view) => {
  const url = await page.evaluate(
    ([v, l]) => {
      window.locate(v, l)
      const { renderer, mesh, screen } = globalThis.last
      const { drawingBufferWidth: w, drawingBufferHeight: h } = renderer.getContext()
      const out = new globalThis.drawn.target.constructor(w, h, {
        type: 1015,
        depthBuffer: false,
      })
      renderer.setRenderTarget(out)
      renderer.render(mesh, screen)
      const all = new Float32Array(w * h * 4)
      renderer.readRenderTargetPixels(out, 0, 0, w, h, all)
      renderer.setRenderTarget(null)
      out.dispose()
      const sheet = Object.assign(document.createElement('canvas'), {
        width: w,
        height: h,
      })
      const image = new ImageData(w, h)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w * 4; x++) {
          const c = Math.max(0, Math.min(1, all[(h - 1 - y) * w * 4 + x]))
          image.data[y * w * 4 + x] =
            x % 4 === 3 ? 255 : 255 * (c < 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)
        }
      sheet.getContext('2d').putImageData(image, 0, 0)
      return sheet.toDataURL('image/jpeg', 0.92)
    },
    [view, size],
  )
  return Buffer.from(url.split(',')[1], 'base64')
}
async function plate(id) {
  const view = walks.find((v) => v.id === id) ?? {
    ...comparisonViews.find((m) => m.id === id),
    flat: true,
  }
  if (picture && view.walk) await page.evaluate((name) => void (globalThis.lit = name), id)
  const draw = () => page.evaluate(([v, l]) => void window.locate(v, l), [view, size])
  for (let before = -1, n = 0; n < (view.walk ? 12 : 4); n++) {
    await draw()
    await settled()
    const now = await page.evaluate(() => window.asked + (window.sunView?.waits() ?? 0))
    if (now === before) break
    before = now
  }
  await whole(await page.evaluate(() => window.locate.shapes()), id, view, draw)
  if (picture) {
    writeFileSync(join(folder, id + '.jpg'), await finished(view))
    console.log(id, said())
    return
  }
  // As it is without light of its own, to judge the new one against.
  writeFileSync(join(folder, id + '-before.jpg'), await finished(view))
  const parts = {}
  // The first three are read from one drawing.
  for (const [name, smoke, which, again] of [
    ['full', 0, 'target'],
    ['far', 0, 'shade', true],
    ['fine', 0, 'depth', true],
    ['paint', -1, 'target'],
    ['half', -0.5, 'target'],
    ['glow', -2, 'target'],
    ['facing', -3, 'target'],
  ]) {
    parts[name] = await page.evaluate(
      ([smoke, which, again, v, l]) => {
        const { smoke: air } = globalThis.air.uniforms
        const was = air.value
        air.value = smoke
        if (!again) window.locate(v, l)
        air.value = was
        const { renderer, quad, screen, ...maps } = globalThis.drawn
        const map = which === 'depth' ? maps.target : maps[which]
        const { width: w, height: h } = map
        const copy = (globalThis.copy ??= Object.assign(
          new quad.constructor(
            quad.geometry,
            new quad.material.constructor({
              uniforms: { a: { value: null } },
              depthTest: false,
              depthWrite: false,
              vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
              fragmentShader:
                'uniform highp sampler2D a;void main(){gl_FragColor=texelFetch(a,ivec2(gl_FragCoord.xy),0);}',
            }),
          ),
          { frustumCulled: false },
        ))
        const out = new map.constructor(w, h, {
          type: 1015,
          depthBuffer: false,
        })
        copy.material.uniforms.a.value = which === 'depth' ? map.depthTexture : map.texture
        renderer.setRenderTarget(out)
        renderer.render(copy, screen)
        const all = new Float32Array(w * h * 4)
        renderer.readRenderTargetPixels(out, 0, 0, w, h, all)
        renderer.setRenderTarget(null)
        out.dispose()
        const bytes = new Uint8Array(all.buffer)
        const text = []
        for (let i = 0; i < bytes.length; i += 24576)
          text.push(btoa(String.fromCharCode(...bytes.subarray(i, i + 24576))))
        return { w, h, ray: map.ray, text: text.join('') }
      },
      [smoke, which, !!again, view, size],
    )
  }
  const { w, h } = parts.far
  const of = (name) => new Float32Array(Buffer.from(parts[name].text, 'base64').buffer)
  const full = of('full'),
    far = of('far'),
    fine = of('fine'),
    paint = of('paint'),
    half = of('half'),
    glow = of('glow'),
    facing = of('facing')
  // Top row first: one over the distance along the view, and for a leaf the page's own shading.
  const out = new Float32Array(w * h * 2)
  // The page keeps distance in steps of a centimetre or two. The depth it draws with is far
  // finer, and one over the distance follows from it along a straight line.
  let n = 0,
    a = 0,
    b = 0,
    aa = 0,
    ab = 0
  for (let i = 0; i < fine.length; i += 4)
    if (far[i + 1] > 1 / 200) {
      n++
      a += fine[i]
      b += far[i + 1]
      aa += fine[i] ** 2
      ab += fine[i] * far[i + 1]
    }
  // Now and then a hosted Mac hands out an empty picture. It counts as not drawn.
  if (!n) {
    empty++
    throw new Error('nothing was drawn')
  }
  const slope = (n * ab - a * b) / (n * aa - a * a),
    start = (b - slope * a) / n
  // How it faces, to the right, up and towards the eye, and then its paint.
  const turned = new Int8Array(w * h * 6)
  const grey = (a, i) => 0.2126 * a[i] + 0.7152 * a[i + 1] + 0.0722 * a[i + 2]
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = 4 * ((h - 1 - y) * w + x),
        o = 2 * (y * w + x)
      const leaf = paint[i + 1] > paint[i] * 1.04 && paint[i + 1] > paint[i + 2] * 1.25
      const exact = slope * fine[i] + start
      out[o] = Math.abs(exact - far[i + 1]) < 0.002 * far[i + 1] ? exact : far[i + 1]
      for (let k = 0; k < 3; k++) {
        const at = 6 * (y * w + x) + k
        turned[at] = Math.round(127 * Math.max(-1, Math.min(1, facing[i + k] * 2 - 1)))
        turned[at + 3] = Math.round(127 * Math.max(0, Math.min(1, paint[i + k])))
      }
      // What stays the same at half the paint, such as water, comes ready lit, and so does
      // what glows more than it is lit.
      const ready =
        (grey(half, i) > 0.8 * grey(paint, i) && grey(paint, i) > 0) ||
        (grey(glow, i) > 0.5 * grey(full, i) && grey(full, i) > 0)
      out[o + 1] = ready ? -2 : leaf ? grey(full, i) / Math.max(grey(paint, i), 0.01) : -1
    }
  writeFileSync(join(folder, id + '.dots'), Buffer.from(out.buffer))
  writeFileSync(join(folder, id + '.turned'), Buffer.from(turned.buffer))
  const shapes = await page.evaluate(() => window.locate.shapes())
  const eye = await page.evaluate(() => {
    const eye = window.locate.eye()
    return { fov: eye.fov, at: eye.position.toArray() }
  })
  const { fov = eye.fov, shift = 0 } = view
  const tall = 2 * Math.tan((fov * Math.PI) / 360)
  writeFileSync(
    join(folder, id + '.json'),
    JSON.stringify({
      w,
      h,
      shapes,
      ray: [(tall * w) / h, tall, (-tall * w) / h / 2, -tall / 2 + shift * tall],
      ...(view.walk && {
        view: {
          at: eye.at,
          turn: [view.yaw, view.pitch, 0],
          sun: parisLight('walk').sun.toArray(),
          cloud: weatherOf('walk').cloud,
        },
      }),
    }),
  )
  console.log(id, w, h, shapes, 'shapes', said())
}
// Now and then a hosted Mac draws bare trees and black walls. Its shapes climb from one photograph
// to the next then, and all that this browser drew has to be drawn again. Some shapes come with the
// place and stay, so a new number alone says little: the first photograph has to look as before.
const drawn = []
const counts = []
let first
async function whole(now, id, view, draw) {
  if (counts.length && !counts.includes(now)) {
    await first.draw()
    await settled()
    await first.draw()
    const again = (await finished(first.view)).length
    if (Math.abs(again / first.size - 1) > 0.02) {
      for (const d of drawn)
        for (const end of picture ? ['.jpg'] : ['-before.jpg', '.dots', '.turned', '.json'])
          rmSync(join(folder, d + end), { force: true })
      console.error('half built:', first.id, first.size, 'bytes, then', again)
      process.exit(1)
    }
    await draw()
    await settled()
    await draw()
  }
  first ??= { id, view, draw, size: (await finished(view)).length }
  counts.push(now)
  drawn.push(id)
}
await tidy(page)
let empty = 0
for (const id of ids) {
  if (args.includes('--missing') && existsSync(join(folder, id + (picture ? '.jpg' : '.dots')))) continue
  // One photograph that fails must not cost the others of a long run.
  await plate(id).catch((e) => console.error(id, 'failed:', e.message))
  if (page.isClosed()) process.exit(1)
  await tidy(page).catch(() => process.exit(1))
}
await close()
// With --missing another start draws those again.
if (empty) process.exitCode = 1
