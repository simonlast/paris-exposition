// Record what the live renderer does with light, for reference.py to check.
// node tools/light/capture.mjs [view …] [--out=.test/light/live] [--size=960x600]
// Each view gives the finished picture and, for every pixel, the finished
// radiance, paint colour, direct and indirect light, distance and normal.
// CHROME sets the browser's path if Playwright's own build is missing.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const args = process.argv.slice(2)
const option = (name, fallback) =>
  args.find((a) => a.startsWith('--' + name + '='))?.slice(name.length + 3) ?? fallback
const out = option('out', '.test/light/live')
const [width, height] = option('size', '960x600').split('x').map(Number)
const all = JSON.parse(readFileSync(new URL('views.json', import.meta.url)))
const names = args.filter((a) => !a.startsWith('--'))
mkdirSync(out, { recursive: true })

// The shipped shaders have no debug output. Add it while serving them, and
// fail loudly when the source has moved on.
function swap(code, from, to) {
  if (!code.includes(from)) throw Error('capture.mjs cannot find: ' + from)
  return code.replace(from, to)
}
const study = {
  name: 'light-study',
  enforce: 'pre',
  transform(code, id) {
    if (id.endsWith('/renderer/viewTarget.ts')) {
      code = swap(code, 'samples: 4', 'samples: 0')
      code = swap(code, 'format: T.RGBFormat', 'format: T.RGBAFormat')
      return swap(code, 'type: T.UnsignedInt101111Type', 'type: T.FloatType')
    }
    if (id.endsWith('/renderer/contact.ts'))
      return swap(
        code,
        'renderer.setRenderTarget(target)',
        'globalThis.lightStudy={renderer,target,camera};renderer.setRenderTarget(target)',
      )
    if (id.endsWith('/renderer/air.ts')) {
      code = swap(
        code,
        'const uniforms = { solarDirection, cloudCover }',
        'const study={value:0};globalThis.lightMode=study;const uniforms = { solarDirection, cloudCover, study }',
      )
      code = swap(
        code,
        'export const airGLSL =',
        "export const airGLSL = '\\nuniform float study;\\n' +",
      )
      return swap(
        code,
        '#include <opaque_fragment>\n     `',
        `#include <opaque_fragment>
       if(study>.5){
         #if defined(STANDARD) && defined(OPAQUE)
         if(study<1.5) gl_FragColor=vec4(material.diffuseColor,77.);
         else if(study<2.5) gl_FragColor=vec4(reflectedLight.directDiffuse/max(vec3(1e-4),BRDF_Lambert(material.diffuseColor)),77.);
         else if(study<3.5) gl_FragColor=vec4(reflectedLight.indirectDiffuse/max(vec3(1e-4),BRDF_Lambert(material.diffuseColor)),77.);
         else gl_FragColor=vec4(normalize(cross(dFdx(eyeOffset),dFdy(eyeOffset))),length(eyeOffset));
         #elif defined(OPAQUE)
         gl_FragColor=vec4(0.);
         #else
         discard;
         #endif
       }\n     \``,
      )
    }
  },
}
const server = await createServer({
  logLevel: 'error',
  plugins: [study],
  server: { port: Number(option('port', 5290)), host: '127.0.0.1', hmr: false, ws: false, watch: null },
  cacheDir: join(tmpdir(), 'light-study'),
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width, height } })
  page.setDefaultTimeout(300000)
  page.on('pageerror', (e) => console.error(e.message))
  page.on('console', (m) => m.type() === 'error' && console.error(m.text().slice(0, 600)))
  const url = server.resolvedUrls.local[0] + 'light-study.html'
  await page.route(url, (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: `<style>body{margin:0}</style><canvas id="view" style="display:block;width:${width}px;height:${height}px"></canvas>`,
    }),
  )
  await page.goto(url)
  await page.evaluate(async () => {
    const canvas = document.querySelector('#view')
    const draw = await (await import('/src/world.ts')).world(canvas)
    const { eyeLevel } = await import('/src/model.ts')
    window.show = ([x, z, y, yaw, pitch]) => {
      const v = { x, z, y, yaw, pitch }
      window.lightMode.value = 0
      draw(v, 0)
      draw(v, 0)
      const picture = canvas.toDataURL('image/png')
      const { camera } = window.lightStudy
      return {
        picture,
        eye: [x, eyeLevel(v), z],
        width: canvas.width,
        height: canvas.height,
        world: camera.matrixWorld.elements,
        unproject: camera.projectionMatrixInverse.elements,
      }
    }
    window.layer = async ([x, z, y, yaw, pitch], mode) => {
      window.lightMode.value = mode
      draw({ x, z, y, yaw, pitch }, 0)
      window.lightMode.value = 0
      const { renderer, target } = window.lightStudy
      const a = new Float32Array(target.width * target.height * 4)
      renderer.readRenderTargetPixels(target, 0, 0, target.width, target.height, a)
      const reader = new FileReader()
      await new Promise((done) => {
        reader.onload = done
        reader.readAsDataURL(new Blob([a]))
      })
      return reader.result.slice(reader.result.indexOf(',') + 1)
    }
  })
  for (const name of names.length ? names : Object.keys(all)) {
    const { picture, ...info } = await page.evaluate((v) => window.show(v), all[name])
    writeFileSync(join(out, name + '.png'), Buffer.from(picture.split(',')[1], 'base64'))
    for (const [mode, label] of ['radiance', 'paint', 'direct', 'indirect', 'place'].entries()) {
      const data = await page.evaluate(([v, m]) => window.layer(v, m), [all[name], mode])
      writeFileSync(join(out, `${name}-${label}.bin`), Buffer.from(data, 'base64'))
    }
    writeFileSync(join(out, name + '.json'), JSON.stringify(info))
    console.log(name)
  }
} finally {
  await browser.close()
  await server.close()
}
