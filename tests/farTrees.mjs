// A tree far off is one card (src/plants/crownCards.ts). Here each kind that is common in the fair stands
// alone where its card comes in, drawn by every leaf it has, by the few leaves of a far tree, and as card. The
// card may be a third farther off than those leaves, and 12 % brighter or darker than all leaves, as they are.
// Conifers stand close to visitors, so theirs keeps to 7.5 and 5 %. The first cards, bright smooth cones, fail.
//   CHROME=... node tests/farTrees.mjs [cone,fir]   2 min. Pictures in .test/farTrees
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const W = 260,
  H = 200,
  rows = 1612
const kinds = {
  chestnut: { height: 14.5, angle: 1 },
  'second chestnut': { height: 14.5, angle: 4 },
  'slim tree': { height: 14.5, width: 0.44, angle: 1 },
  'second slim tree': { height: 14.5, width: 0.44, angle: 4 },
  elm: { height: 14.5, angle: 1, elm: true },
  'high tree': { height: 12, angle: 1, high: true },
  'second high tree': { height: 12, angle: 4, high: true },
  // Trees differ in vigour by where they stand, so of the small ones there are three.
  'first cone': { height: 2.3, angle: 1, clipped: true, width: 1.2 },
  'second cone': { height: 2.3, angle: 2, clipped: true, width: 1.2 },
  'third cone': { height: 2.3, angle: 3, clipped: true, width: 1.2 },
  'first fir': { height: 2.5, angle: 1, fir: true },
  'second fir': { height: 2.5, angle: 2, fir: true },
  'third fir': { height: 2.5, angle: 3, fir: true },
}
const page1 = `
import * as T from 'three'
import { grove, foliageTexture, treeForm } from '/src/plants/foliage.ts'
import { crownUniforms, loadCrownLight } from '/src/light/crowns.ts'
const canvas = document.createElement('canvas')
const renderer = new T.WebGLRenderer({ canvas, antialias: true })
renderer.setSize(${W}, ${H}, false)
const leaves = await foliageTexture(renderer)
window.shoot = async (tree, turn) => {
  const scene = new T.Scene()
  scene.background = new T.Color(0xa9c4de)
  const sun = new T.DirectionalLight(0xfff2dd, 6)
  sun.position.set(100, 200, 60)
  scene.add(sun, new T.HemisphereLight(0xcfe2ff, 0x776655, 3))
  // The others stand behind the eye. A kind gets cards only where there are many of it.
  const same = (i) => ({ width: 1, ...tree, x: 0, z: i ? 4000 + 40 * i : 0 })
  // Light as if traced, bright on the outside of the crown and dark in its middle: a file as crowns.ts reads it.
  const cells = 6, form = treeForm(same(0)), many = cells ** 3
  const file = new ArrayBuffer(20 + 4 + 24 + 8 + 4 * many)
  new Int32Array(file, 0, 6).set([1, 1, cells, cells, cells, form])
  new Float32Array(file, 24, 6).set([-6, 0, -6, 6, 13, 6])
  new Uint8Array(file, 56).set(Array.from({ length: 4 * many }, (_, i) => {
    if (i >= 3 * many) return 255
    const n = i % many, at = [Math.floor(n / cells ** 2), Math.floor(n / cells) % cells, n % cells]
    const out = Math.min(1, Math.hypot(...at.map((a) => (2 * a + 1) / cells - 1)))
    return (255 * (Math.log2(0.03 + 0.5 * out ** 3) + 9)) / 12
  }))
  const url = URL.createObjectURL(await new Response(new Blob([file]).stream().pipeThrough(new CompressionStream('gzip'))).blob())
  await loadCrownLight([{ url, trees: 1 }])
  crownUniforms(form).walking.value = 1
  const planting = grove(scene, leaves, Array.from({ length: 60 }, (_, i) => same(i)))
  let step
  while (!(step = planting.next()).done);
  const camera = new T.PerspectiveCamera(55, 2, 0.1, 9000)
  camera.layers.enable(8) // closeCity: all but what only mirrors and shadows see
  const away = (tree.height / 14.5) * 7 * (tree.fir || tree.clipped ? 29.5 : 21)
  camera.position.set(away * Math.sin(turn), tree.height / 2, away * Math.cos(turn))
  camera.lookAt(0, tree.height / 2, 0)
  camera.setViewOffset(${2 * rows}, ${rows}, ${rows - W / 2}, ${rows / 2 - H / 2}, ${W}, ${H})
  camera.updateMatrixWorld()
  const seen = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  const aim = new T.WebGLRenderTarget(${W}, ${H}, { samples: 4, type: T.FloatType })
  const one = (way, x = 0, y = 0) => {
    window.way = way
    camera.setViewOffset(${2 * rows}, ${rows}, ${rows - W / 2} + x, ${rows / 2 - H / 2} + y, ${W}, ${H})
    // Twice, as what is asked for in the first picture may be there in the second.
    for (let i = 0; i < 40; i++) step.value(0, camera.position.clone().add(new T.Vector3(0, i * 1e-4, 0)), seen)
    renderer.setRenderTarget(aim)
    renderer.render(scene, camera)
    const got = new Float32Array(${4 * W * H})
    renderer.readRenderTargetPixels(aim, 0, 0, ${W}, ${H}, got)
    renderer.setRenderTarget(null)
    return got
  }
  const all = new Float32Array(${4 * W * H})
  for (let k = 0; k < 16; k++)
    one('every', ((k % 4) + 0.5) / 4 - 0.5, ((k >> 2) + 0.5) / 4 - 0.5).forEach((v, i) => (all[i] += v / 16))
  const drawn = [all, one('leaves'), one('card')]
  const shown = scene.children.some((m) => / · card$/.test(m.name) && m.visible && m.count)
  const light = drawn.map((p) => Float32Array.from({ length: ${W * H} }, (_, i) =>
    0.21 * p[4 * i] + 0.72 * p[4 * i + 1] + 0.07 * p[4 * i + 2]))
  const seenAs = (v) => Math.max(0, v) ** (1 / 2.2)
  // Means of five dots by five, as nobody sees single dots at arm's length.
  const soft = light.map((p) => p.map((_, i) => {
    let sum = 0, n = 0
    const x = i % ${W}, y = Math.floor(i / ${W})
    for (let b = Math.max(0, y - 2); b <= Math.min(${H - 1}, y + 2); b++)
      for (let a = Math.max(0, x - 2); a <= Math.min(${W - 1}, x + 2); a++, n++) sum += p[b * ${W} + a]
    return sum / n
  }))
  const sky = soft[0][0], dots = [...soft[0].keys()]
  const crown = dots.filter((i) => soft[0][i] < 0.9 * sky)
  // Where there is crown in all three, so that a gap in one doesn't count as light.
  const full = dots.filter((i) => soft.every((p) => p[i] < 0.35 * sky))
  const mean = (some, f) => some.reduce((sum, i) => sum + f(i), 0) / some.length
  const tone = (k) => seenAs(mean(full, (i) => soft[k][i])) / seenAs(mean(full, (i) => soft[0][i])) - 1
  const off = (k) => Math.sqrt(mean(crown, (i) => (seenAs(soft[k][i]) - seenAs(soft[0][i])) ** 2)) / seenAs(sky)
  const picture = document.createElement('canvas')
  Object.assign(picture, { width: ${3 * W}, height: ${H} })
  const pen = picture.getContext('2d')
  drawn.forEach((p, k) => {
    const d = pen.createImageData(${W}, ${H})
    for (let i = 0; i < ${W * H}; i++) {
      const to = 4 * ((${H - 1} - Math.floor(i / ${W})) * ${W} + (i % ${W}))
      for (let c = 0; c < 3; c++) d.data[to + c] = 255 * Math.min(1, p[4 * i + c]) ** (1 / 2.2)
      d.data[to + 3] = 255
    }
    pen.putImageData(d, k * ${W}, 0)
  })
  aim.dispose()
  return {
    shown,
    light: [tone(1), tone(2)],
    off: [off(1), off(2)],
    picture: picture.toDataURL().split(',')[1],
  }
}
window.ready = true
`
const swap = (code, a, b) => {
  if (!code.includes(a)) throw Error('Not found any more: ' + a)
  return code.replace(a, b)
}
const server = await createServer({
  logLevel: 'error',
  cacheDir: '.test/vite-farTrees',
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  plugins: [
    {
      name: 'far-trees',
      enforce: 'pre',
      // Which of the three ways is drawn is all that is changed here.
      transform(code, id) {
        if (id.includes('plants/treeCrown.ts')) {
          code = swap(
            code,
            'Math.fround(crownShare(distance))',
            "window.way === 'every' ? 1 : Math.fround(crownShare(distance))",
          )
          // The walk's light gives these to every finish. Here there is none.
          code = swap(code, '*softTone*around', '*around')
          code = swap(
            code,
            'varying vec3 vAround;\\n#endif',
            'varying vec3 vAround;varying float vOuter;\\n#endif',
          )
          code = swap(
            code,
            'shader.uniforms.summerTime = clock',
            'shader.uniforms.solarDirection = { value: new T.Vector3(100, 200, 60).normalize() }\n    shader.uniforms.summerTime = clock',
          )
          return swap(code, 'actual * smaller > form.cardAt', "window.way === 'card'")
        }
        // The eye sees a small part of its view, so the lens is told.
        if (id.includes('plants/foliage.ts')) {
          code = swap(code, 'import { opens }', 'import { opening, opens }')
          return swap(
            code,
            'const now = opens(under, over, inner)',
            `opening.value = ${rows / H} / Math.tan((27.5 * Math.PI) / 180); const now = 1`,
          )
        }
      },
      configureServer: ({ middlewares }) =>
        void middlewares.use((ask, answer, next) => {
          if (ask.url === '/trees.html')
            return answer
              .setHeader('Content-Type', 'text/html')
              .end('<!doctype html><script type="module" src="/trees.js"></script>')
          if (ask.url === '/favicon.ico') return answer.end()
          next()
        }),
      resolveId: (id) => (id === '/trees.js' ? id : undefined),
      load: (id) => (id === '/trees.js' ? page1 : undefined),
    },
  ],
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
let wrong = 0
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => (wrong++, console.error(e.message)))
  page.on('console', (m) => m.type() === 'error' && (wrong++, console.error(m.text().slice(0, 1200))))
  await page.goto(server.resolvedUrls.local[0] + 'trees.html')
  await page.waitForFunction('window.ready', undefined, { timeout: 120000 })
  mkdirSync('.test/farTrees', { recursive: true })
  const only = process.argv[2]
  for (const [name, tree] of Object.entries(kinds).filter(
    ([n]) => !only || only.split(',').some((o) => n.includes(o)),
  ))
    for (const turn of [0.4, 2.2]) {
      const { shown, light, off, picture } = await page.evaluate(
        ([t, a]) => window.shoot(t, a),
        [tree, turn],
      )
      writeFileSync(
        `.test/farTrees/${name.replaceAll(' ', '-')}-${turn}.png`,
        Buffer.from(picture, 'base64'),
      )
      const good =
        shown &&
        Math.abs(light[1]) < (tree.clipped ? 0.05 : tree.fir ? 0.075 : 0.12) &&
        off[1] < 1.33 * off[0]
      if (!good) wrong++
      const share = (n) => (100 * n).toFixed(1) + ' %'
      console.log(
        `${good ? 'right' : 'WRONG'}  ${name}, ${turn}: light ${share(light[1])} (far leaves ${share(light[0])}), off by ${share(off[1])} (${share(off[0])})${shown ? '' : ', no card'}`,
      )
    }
} finally {
  await browser.close()
  await server.close()
}
process.exit(wrong ? 1 : 0)
