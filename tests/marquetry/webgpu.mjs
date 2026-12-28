// Whether WebGPU draws what WebGL does: small scenes, drawn with both, in software or on the card.
// node tests/marquetry/webgpu.mjs [--gpu]
import { createServer } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { onCard, openBrowser, sheet } from './browser.mjs'

const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-webgpu',
  // Built sites that lie about are pages too, and reading them all opened this one anew.
  optimizeDeps: { entries: ['index.html', 'tests/marquetry/*.js'] },
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
let failed = 0
try {
  if (onCard) {
    const page = await browser.newPage()
    await page.goto(server.resolvedUrls.local[0] + 'src/marquetry/README.md')
    const card = await page.evaluate(async () => {
      const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' })
      if (!adapter) return null
      const { vendor, architecture, description, isFallbackAdapter } = adapter.info
      return { vendor, architecture, description, isFallbackAdapter, features: [...adapter.features] }
    })
    await page.close()
    console.log('The card:', JSON.stringify(card))
    if (!card) throw Error('This browser has no WebGPU')
  }
  const draw = async (gpu) => {
    const page = await browser.newPage()
    page.on('pageerror', (e) => console.log(e.message))
    page.on('console', (m) => {
      if (m.type() === 'info') console.log(m.text())
      if (m.type() !== 'error' && !(gpu && m.type() === 'warning')) return
      if (gpu) failed++
      console.log(m.text().slice(0, 600))
    })
    await page.route('**/scenes.html', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><title>Scenes</title>',
      }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'scenes.html')
    const pictures = await page.evaluate(async (gpu) => {
      // The processor chooses 4 % finer than it must, so that its choice holds while the eye
      // moves a little. Let the card do the same, or a few edges fall otherwise.
      if (gpu) {
        let most = [0, Infinity, 0]
        const sifted = (all, first, second) =>
          (most = [all, Math.min(most[1], first), Math.max(most[2], second)])
        // The lists begin where those of a large scene end.
        window.renderProbe = {
          error: 0.48,
          sifted,
          listsFrom: 400000,
          pieces: 1024,
          // As the fair gets its shapes.
          packs: true,
        }
        window.sifted = () => most
      }
      const { drawAll } = await import('/tests/marquetry/scenes.js')
      const { drawPieces } = await import('/tests/marquetry/pieces.js')
      const { openWebGPU } = await import('/src/marquetry/webgpu.ts')
      let over
      const draw = async (scenes, kept) => {
        const canvas = document.createElement('canvas')
        if (gpu) {
          over = await openWebGPU(canvas, { show: false, kept })
          const read = async () => (await over.read()).rows
          if (scenes !== drawAll) return scenes(canvas, over.gl, read, over.idle)
          return scenes(canvas, over.gl, read, async (expected) => {
            const { pack } = over
            await pack.ready
            const { pictures } = pack.told
            for (let i = 0; i < 200 && (pack(1e5, 0) || i < 3); i++) await over.idle()
            await over.idle()
            await new Promise((done) => setTimeout(done, 50))
            if (pack.told.pictures - pictures !== expected)
              console.error(`Packed ${pack.told.pictures - pictures} pictures, not ${expected}`)
          })
        }
        const gl = canvas.getContext('webgl2', { antialias: false, alpha: false })
        const read = (w, h) => {
          const rows = new Uint8Array(4 * w * h)
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rows)
          return rows
        }
        return scenes(canvas, gl, read, () => new Promise((done) => setTimeout(done)))
      }
      const all = await draw(drawAll)
      if (gpu) {
        // Once more with the shaders from a file, as visitors get them.
        const again = await draw(drawAll, JSON.parse(JSON.stringify(over.keep())))
        if (over.translating.made) console.error('Shaders missing in the file')
        // The card is asked for every way of drawing before the first draw, and for no other.
        const { asked, taken, late, unknown } = over.makes.told
        if (!asked || taken + late !== asked || unknown)
          console.error('Ways to draw: ' + JSON.stringify(over.makes.told))
        // And with a file that is behind. What is drawn only once, such as the light of the
        // sky, must not be missing then.
        const behind = await draw(drawAll, { lines: ['x'], parts: [[0]], shaders: { old: [0] } })
        for (const name in again)
          for (const other of [again, behind])
            if (other[name].some((v, i) => v !== all[name][i])) console.error('Another picture: ' + name)
      }
      const pieces = await draw(drawPieces)
      if (gpu && !over.count.waited)
        console.error('No draw of three.js waited until it was known what shows')
      if (gpu) {
        const [all, first, second] = window.sifted()
        console.info(
          `in balls: of ${all} triangles as few as ${first} drawn at once and up to ${second} later`,
        )
        if (!(first < all && second > 0)) console.error('No copy was left out')
      }
      if (gpu) {
        // With four samples a dot most finishes are laid once on each dot, and not for every triangle.
        const [often, once] = [[], []]
        for (const [kept, is] of [
          [often, true],
          [once, false],
        ]) {
          window.renderProbe.often = is
          kept.push(await draw((...given) => drawPieces(...given, 4)))
        }
        for (const name in often[0]) {
          const [a, b] = [often[0][name], once[0][name]]
          const off = [0, 0]
          for (let i = 0; i < a.length; i += 4) {
            const by = Math.max(...[0, 1, 2].map((k) => Math.abs(a[i + k] - b[i + k])))
            if (by) off[0]++
            if (by > 24) off[1]++
          }
          console.info(`${name}, each dot finished once: ${off[0]} dots differ, ${off[1]} clearly`)
          if (!off[0]) console.error('No dot was finished once')
          if (off[1] > a.length / 4 / 400) console.error('Finished once it is another picture')
        }
      }
      if (gpu) {
        const { drawSlits } = await import('/tests/marquetry/slits.js')
        const off = await draw(drawSlits)
        if (off) console.error(`Left out behind slits: ${off} dots`)
      }
      if (gpu) {
        // Pictures that are gone take the groups with them that they were in.
        const { comeAndGo } = await import('/tests/marquetry/comeAndGo.js')
        window.renderProbe.groups = 20
        const canvas = document.createElement('canvas')
        const told = await comeAndGo(canvas, await openWebGPU(canvas, { show: false }))
        delete window.renderProbe.groups
        console.info(`groups kept for pictures that come and go: ${told.most} at most`)
        if (told.wrong || told.most > 60) console.error('Come and go: ' + JSON.stringify(told))
      }
      if (gpu) {
        const { drawBehind } = await import('/tests/marquetry/behind.js')
        const told = await drawBehind(openWebGPU)
        console.info(`before all programs were made ${told.missing} dots were missing`)
        if (!told.left || told.missing < 1000 || told.wrong || told.unknown)
          console.error('Behind the door: ' + JSON.stringify(told))
      }
      const { drawSun } = await import('/tests/marquetry/sun.js')
      const sunny = await draw(drawSun)
      const { drawWindows } = await import('/tests/marquetry/windows.js')
      const glazed = await draw(drawWindows)
      const { drawPools } = await import('/tests/marquetry/pools.js')
      const watery = await draw(drawPools)
      // As lists of numbers they are more than the browser hands over in one go.
      return Object.entries({ ...all, ...pieces, ...sunny, ...glazed, ...watery }).map(
        ([name, dots]) => {
          let text = ''
          for (let i = 0; i < dots.length; i += 4096)
            text += String.fromCharCode(...dots.slice(i, i + 4096))
          return [name, btoa(text)]
        },
      )
    }, gpu)
    await page.close()
    return Object.fromEntries(pictures.map(([name, dots]) => [name, Buffer.from(dots, 'base64')]))
  }
  const [then, now] = await Promise.all([draw(false), draw(true)])
  for (const name in then) {
    const a = then[name],
      b = now[name]
    let off = 0
    for (let i = 0; i < a.length; i += 4)
      if ([0, 1, 2].some((k) => !(Math.abs(a[i + k] - b[i + k]) <= 4))) off++
    const share = (400 * off) / a.length
    // A dot of the shadow map in doubt falls to one side or the other, and an edge that follows
    // it by a hair elsewhere: 0.14 % here.
    // In the scene of pieces that is 0.04 to 0.05 %, and one shape without its shadow 0.5 or more.
    const most = name === 'the sun on a wall' ? 0.25 : name.startsWith('pieces') ? 0.1 : 0.05
    if (share > most) {
      failed++
      mkdirSync('.test/marquetry', { recursive: true })
      const path = `.test/marquetry/${name.replaceAll(' ', '-')}.png`
      writeFileSync(path, sheet(a, b, 320, a.length / 1280))
    }
    console.log(`${share > most ? 'DIFFERS' : 'same'}  ${name}: ${share.toFixed(2)} % of the pixels`)
  }
} finally {
  await browser.close()
  await server.close()
}
process.exit(failed ? 1 : 0)
