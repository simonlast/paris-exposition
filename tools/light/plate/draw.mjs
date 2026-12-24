// Draws photographs with the page and notes for every dot how far it is, whether it is a leaf
// how the page shades that leaf and what it draws ready lit. trace.py starts its rays from there.
//   node tools/light/plate/draw.mjs <folder> <id> … [--size=1400] [--gpu] [--part=0/18]
// --picture saves the finished picture instead, as a visitor sees it, with the traced light on it.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { comparisonViews } from '../../../src/matches.ts'
import { openStage, tidy } from '../../stage.mjs'

const args = process.argv.slice(2)
const option = (name, fallback) =>
  args.find((a) => a.startsWith('--' + name + '='))?.slice(name.length + 3) ?? fallback
const [folder, ...named] = args.filter((a) => !a.startsWith('--'))
// Neighbours go together, as they share most of what has to be loaded.
const [part, parts] = option('part', '0/1').split('/').map(Number)
const ids = named.length
  ? named
  : [...comparisonViews]
      .sort((a, b) => a.z - b.z)
      .map((m) => m.id)
      .filter((_, i, all) => Math.floor((i * parts) / all.length) === part)
const size = Number(option('size', 1400))
const picture = args.includes('--picture')
mkdirSync(folder, { recursive: true })

// The page keeps its buffers to itself, so these lines hand them out.
const patches = {
  'src/renderer/contact.ts': [
    'renderer.render(quad, screen)',
    'renderer.render(quad, screen);globalThis.drawn={renderer,target,shade,quad,screen}',
  ],
  'src/world.ts': ['const stops = lens', 'globalThis.air=air;const stops = lens'],
  // Below minus one, a finish tells how much it glows by itself.
  'src/renderer/air.ts': [
    'if(smoke<0.) outgoingLight=diffuseColor.rgb*-smoke;',
    `if(smoke<0.) outgoingLight=diffuseColor.rgb*-smoke;
       #if defined(STANDARD) || defined(LAMBERT)
       if(smoke<-1.5) outgoingLight=totalEmissiveRadiance;
       #endif`,
  ],
  // The light that is there already must not get in the way.
  ...(!picture && {
    'src/lightPlates.ts': [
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
        const [from, to] = patches[file]
        if (!code.includes(from)) throw new Error('nothing to hand out in ' + file)
        return code.replace(from, to)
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
    calm = (await page.evaluate(() => window.busy)) > 0 ? 0 : calm + 1
  }
}
await page.evaluate(async () => {
  const { start } = await import('/tools/locatePage.js')
  window.locate = await start(window.view)
})
await settled()
const said = () => Math.round(process.uptime()) + ' s'
console.log('open', said())
async function plate(id) {
  const view = { ...comparisonViews.find((m) => m.id === id), flat: true }
  const draw = () => page.evaluate(([v, l]) => void window.locate(v, l), [view, size])
  for (let before = -1, n = 0; n < 4; n++) {
    await draw()
    await settled()
    const now = await page.evaluate(() => window.asked)
    if (now === before) break
    before = now
  }
  if (picture) {
    const { picture: url } = await page.evaluate(([v, l]) => window.locate(v, l), [view, size])
    writeFileSync(join(folder, id + '.jpg'), Buffer.from(url.split(',')[1], 'base64'))
    console.log(id, said())
    return
  }
  // As it is without light of its own, to judge the new one against.
  const { picture: before } = await page.evaluate(([v, l]) => window.locate(v, l), [view, size])
  writeFileSync(join(folder, id + '-before.jpg'), Buffer.from(before.split(',')[1], 'base64'))
  const parts = {}
  for (const [name, smoke, which] of [
    ['full', 0, 'target'],
    ['far', 0, 'shade'],
    ['paint', -1, 'target'],
    ['half', -0.5, 'target'],
    ['glow', -2, 'target'],
  ]) {
    parts[name] = await page.evaluate(
      ([smoke, which, v, l]) => {
        const { smoke: air } = globalThis.air.uniforms
        const was = air.value
        air.value = smoke
        window.locate(v, l)
        air.value = was
        const { renderer, quad, screen, ...maps } = globalThis.drawn
        const map = maps[which]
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
                'uniform sampler2D a;void main(){gl_FragColor=texelFetch(a,ivec2(gl_FragCoord.xy),0);}',
            }),
          ),
          { frustumCulled: false },
        ))
        const out = new map.constructor(w, h, { type: 1015, depthBuffer: false })
        copy.material.uniforms.a.value = map.texture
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
      [smoke, which, view, size],
    )
  }
  const { w, h } = parts.far
  const of = (name) => new Float32Array(Buffer.from(parts[name].text, 'base64').buffer)
  const full = of('full'),
    far = of('far'),
    paint = of('paint'),
    half = of('half'),
    glow = of('glow')
  // Top row first: one over the distance along the view, and for a leaf the page's own shading.
  const out = new Float32Array(w * h * 2)
  const grey = (a, i) => 0.2126 * a[i] + 0.7152 * a[i + 1] + 0.0722 * a[i + 2]
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = 4 * ((h - 1 - y) * w + x),
        o = 2 * (y * w + x)
      const leaf = paint[i + 1] > paint[i] * 1.04 && paint[i + 1] > paint[i + 2] * 1.25
      out[o] = far[i + 1]
      // What stays the same at half the paint, such as water, comes ready lit, and so does
      // what glows more than it is lit.
      const ready =
        (grey(half, i) > 0.8 * grey(paint, i) && grey(paint, i) > 0) ||
        (grey(glow, i) > 0.5 * grey(full, i) && grey(full, i) > 0)
      out[o + 1] = ready ? -2 : leaf ? grey(full, i) / Math.max(grey(paint, i), 0.01) : -1
    }
  writeFileSync(join(folder, id + '.dots'), Buffer.from(out.buffer))
  const { fov, shift = 0 } = view
  const tall = 2 * Math.tan((fov * Math.PI) / 360)
  writeFileSync(
    join(folder, id + '.json'),
    JSON.stringify({ w, h, ray: [(tall * w) / h, tall, (-tall * w) / h / 2, -tall / 2 + shift * tall] }),
  )
  console.log(id, w, h, said())
}
await tidy(page)
for (const id of ids) {
  // One photograph that fails must not cost the others of a long run.
  await plate(id).catch((e) => console.error(id, 'failed:', e.message))
  await tidy(page)
}
await close()
