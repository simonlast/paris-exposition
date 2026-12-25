import { survey } from '../src/archive/surveys/survey.ts'
import { measurementLenses, studies, studyCrops, studyMeasurements } from './studies.mjs'
import { selection, selectedPlates } from './selection.mjs'
import { crops, cropName, measurements } from './crops.mjs'
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { matches } from '../src/archive/matches.ts'

// Compare contrast across broad facets in the paired A45530 crops.
// Use ratios of neighbouring strips, since exposure and colour on the
// autochrome vary. A geometrically correct cut can still look flat.
async function checkJamb(page, jpeg, left) {
  const samples = await page.evaluate(
    async ({ src, pairs }) => {
      const img = new Image()
      img.src = 'data:image/jpeg;base64,' + src
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(img, 0, 0)
      function mean(x, y) {
        const { data } = ctx.getImageData(x - 12, y, 24, 405)
        let sum = 0
        for (let i = 0; i < data.length; i += 4) sum += data[i] + data[i + 1] + data[i + 2]
        return sum / ((3 * data.length) / 4)
      }
      return pairs.flatMap(([a, b]) =>
        [430, 840, 1245].map((y) =>
          [0, 912].map((offset) => {
            const dark = mean(offset + a, y),
              light = mean(offset + b, y)
            return (light - dark) / (light + dark)
          }),
        ),
      )
    },
    {
      src: jpeg.toString('base64'),
      pairs: left
        ? [[440, 501]]
        : [
            [328, 400],
            [590, 685],
          ],
    },
  )
  for (const [plate, rendered] of samples) {
    console.log('Jamb contrast, plate and model', plate.toFixed(3), rendered.toFixed(3))
    assert.ok(
      plate > 0.08 && rendered > 0.6 * plate && rendered < 1.55 * plate,
      'Inspect facet lighting on the ' + (left ? 'left' : 'right') + ' jamb',
    )
  }
}

// Capture the two framebuffers before display scaling, browser compositing
// and JPEG compression. The separate web UI tests cover what a visitor sees.
async function fixedPair(m) {
  const photo = new Image()
  photo.src = './photos/full/' + m.id + '.jpg'
  await photo.decode()
  const aspect = photo.naturalWidth / photo.naturalHeight
  if (Math.abs(aspect - m.aspect) > 0.004) throw Error('Wrong scan aspect ' + m.id)
  const w = 1024,
    h = Math.round(w / m.aspect)
  const target = document.querySelector('#model')
  target.style.width = w + 'px'
  target.style.height = h + 'px'
  const canvas = document.createElement('canvas')
  canvas.width = 2 * w + 12
  canvas.height = h + 25
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.fillStyle = '#162f31'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#fff'
  ctx.font = '14px sans-serif'
  ctx.fillText(m.id + ' · photograph', 6, 18)
  ctx.fillText(m.id + ' · reconstruction', w + 18, 18)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(photo, 0, 25, w, h)
  window.drawDetail(m, 0, m)
  if (target.width !== w || target.height !== h) throw Error('Resized draw buffer ' + m.id)
  ctx.drawImage(target, w + 12, 25)
  for (const offset of [0, w + 12]) {
    const px = ctx.getImageData(offset, 25, w, h).data
    if (!px.some((v, i) => i % 4 === 1 && v > 30)) throw Error('Empty panel ' + m.id)
  }
  return canvas.toDataURL('image/png').split(',')[1]
}

const surveyOnly = process.argv.includes('--survey')
if (surveyOnly && (process.env.COMPARE_IDS !== undefined || process.argv.includes('--fixed')))
  throw Error('Use --survey by itself to keep provisional cameras separate from graded frames')
const fixed = surveyOnly || process.argv.includes('--fixed')
const study = process.argv.includes('--study')
if (study && (process.env.COMPARE_IDS !== undefined || process.argv.includes('--west')))
  throw Error('Use --study separately from registered views')
const include = fixed ? () => false : selection()
const west = process.argv.includes('--west')
const raw = process.argv.includes('--raw')
if (fixed && (raw || west || study || process.argv.includes('--details')))
  throw Error('Use --fixed separately from crop modes')
if (raw && west) throw Error('Use --raw separately from --west')
const windows = study ? studyMeasurements : measurements.filter(([id]) => include(id))
if (raw && !windows.length) throw Error('No measurement crops for the selected plates')
const details = fixed || raw || study || west || process.argv.includes('--details')
if (details && process.env.SITE_URL)
  throw Error('Detail renders require a local checkout. Unset SITE_URL.')
const server = process.env.SITE_URL
  ? null
  : await createServer({ server: { host: '127.0.0.1', port: 4217 }, logLevel: 'error' })
await server?.listen()
const url = process.env.SITE_URL || server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chrome' })
const dir =
  process.env.COMPARE_DIR ||
  (surveyOnly ? '.test/survey' : study ? '.test/studies' : '.test/comparisons')
mkdirSync(dir, { recursive: true })
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1120 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  for (const m of study || raw || fixed ? [] : matches) {
    if (!include(m.id)) continue
    await page.goto(url + '#1,0,0,1.72,0,0,0,-1,explore&match=' + m.id)
    await page.waitForSelector('#load[hidden]', { state: 'attached' })
    await page.waitForSelector('#query', { state: 'attached' })
    await page.waitForFunction(
      (id) => document.getElementById('original').src.endsWith(id + '.jpg'),
      m.id,
    )
    await page.evaluate(async () => {
      await document.fonts.ready
      await document.getElementById('original').decode()
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
    const a = await page.locator('#original').boundingBox(),
      b = await page.locator('#view').boundingBox()
    assert.equal(a.width, b.width)
    assert.equal(a.height, b.height)
    assert.ok(Math.abs(b.width / b.height - m.aspect) < 0.004)
    await page.screenshot({
      path: dir + '/' + m.id + '.jpg',
      quality: 96,
      clip: { x: a.x, y: a.y - 25, width: b.x - a.x + b.width, height: b.height + 25 },
    })
    console.log(dir + '/' + m.id + '.jpg')
  }
  if (details) {
    // A bare page loads the same scene without starting the walking controls.
    await page.route('**/study.html', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><meta charset="utf-8">
       <style>body{background:#162f31;color:#fff;font:17px system-ui;margin:16px;display:flex;gap:12px}figure{margin:0}canvas{display:block;margin-top:10px}</style>
       <figure><span></span><canvas id="scan"></canvas></figure>
       <figure>Reconstruction · same camera and crop<canvas id="model"></canvas></figure>`,
      }),
    )
    await page.setViewportSize({ width: 1920, height: 2240 })
    await page.goto(url + 'study.html')
    await page.evaluate(async () => {
      const { world } = await import('/src/app/world.ts')
      window.drawDetail = await world(document.querySelector('#model'))
    })
    if (fixed) {
      for (const m of surveyOnly ? survey : selectedPlates()) {
        const data = await page.evaluate(fixedPair, m)
        const path = dir + '/' + m.id + '.png'
        writeFileSync(path, Buffer.from(data, 'base64'))
        console.log(path)
      }
    }
    for (const [id, label, width, height, x, y, w, h] of raw || fixed
      ? []
      : study
        ? studyCrops
        : crops) {
      if (!study && !include(id)) continue
      const m = (study ? studies : matches).find((m) => m.id === id)
      const crop = { width, height, x, y, w, h }
      const clip = await page.evaluate(
        async ({ m, label, crop, study }) => {
          const img = new Image()
          img.src = './photos/full/' + m.id + '.jpg'
          await img.decode()
          if (m.id === 'A45530' && (img.naturalWidth !== 2560 || img.naturalHeight !== 1900))
            throw Error('Expected the full scan of A45530')
          if (study && (img.naturalWidth !== crop.width || img.naturalHeight !== crop.height))
            throw Error('Expected the full scan of ' + m.id)
          const source = document.querySelector('#scan'),
            target = document.querySelector('#model')
          document.querySelector('span').textContent =
            (study ? 'Study · ' : '') +
            label +
            (m.id === '751' || m.id === '750' ? ' · Agence Rol · ' : ' · 1925 · ') +
            m.id
          const { width, height, x, y, w, h } = crop
          const sx = img.naturalWidth / width,
            sy = img.naturalHeight / height
          source.width = 900
          source.height = Math.round((900 * h) / w)
          target.style.width = source.width + 'px'
          target.style.height = source.height + 'px'
          source
            .getContext('2d')
            .drawImage(img, x * sx, y * sy, w * sx, h * sy, 0, 0, source.width, source.height)
          window.drawDetail(m, 0, m, crop)
          const probe = document.createElement('canvas')
          probe.width = probe.height = 8
          const ctx = probe.getContext('2d')
          ctx.drawImage(target, 0, 0, 8, 8)
          const samples = ctx.getImageData(0, 0, 8, 8).data
          if (!samples.some((v, i) => i % 4 === 1 && v > 30)) throw Error('Empty rendering ' + label)
          return {
            x: 0,
            y: 0,
            width: 1844,
            height: Math.ceil(target.getBoundingClientRect().bottom) + 16,
          }
        },
        { m, label, crop, study },
      )
      assert.ok(clip.height <= page.viewportSize().height, 'Incomplete crop: ' + label)
      const path = dir + '/' + cropName(id, label) + '.jpg'
      const pair = await page.screenshot({ path, quality: 97, clip })
      if (label.endsWith('jamb')) await checkJamb(page, pair, label.includes('left'))
      console.log(path)
    }
    if (west || raw) {
      for (const [id, label, width, height, x, y, w, h, scale] of windows) {
        const png = await page.evaluate(
          ({ m, crop, scale }) => {
            const canvas = document.querySelector('#model')
            const w = crop.w * scale,
              h = crop.h * scale
            canvas.style.width = w + 'px'
            canvas.style.height = h + 'px'
            // Horizontal lens shift moves the projection while leaving the
            // measurement rectangle in the original plate coordinates.
            if (m.shiftX) crop.x += m.shiftX * crop.width
            window.drawDetail(m, 0, m, { ...crop, nativePixels: true })
            if (canvas.width !== w || canvas.height !== h)
              throw Error('Unexpected measurement resolution ' + m.id)
            return canvas.toDataURL().split(',')[1]
          },
          {
            m: (study ? measurementLenses : matches).find((m) => m.id === id),
            crop: { width, height, x, y, w, h },
            scale,
          },
        )
        const path = dir + '/' + cropName(id, label) + '.png'
        writeFileSync(path, Buffer.from(png, 'base64'))
        console.log(path)
      }
    }
    if (west)
      for (const [name, x, z, y, yaw, pitch] of [
        ['dolphin', -26.1, 53.95, -3.45, 137, 0],
        ['garlands', -28, 52.5, -2.45, 115, 0],
        ['brackets', -26.7, 29.08, -1.55, 90, 2],
        ['dolphinSide', -28, 56.22, -3.5, 98, 0],
        ['dolphinFront', -23.08, 51.15, -3.25, 180, 0],
        ['gold', -116.727, 61.406, -3.71, 50.42, -22],
        ['galley', -24, 2.2, 1, 90, 0],
        ['oars', -23.8, 0.4, 0.8, 119, 8],
        ['crest', -26, -1, -2, 117, 23],
        ['oak', -95.34, 58.805, -3.58, 53.14, -21],
        ['hall', -81, 69, -2, 103, 15],
        ['spring', -4.95, 4.5, 1.72, -122, 44],
        ['curl', -25.24, 59.88, -3.72, 34, -40],
        ['curlLow', -25.35, 57.05, -5.02, 144, -3],
        ['railEast', -31, 61.5, -3.7, 51, -23],
        ['strap', -28, 61, -3.7, -1, -38],
        ['pier', -27.5, 60.9, -3.7, 69, 14],
        ['returnStone', -25.8, 62.65, -3.7, 59, 7],
        ['collar', -29.95, -50.67, -4.12, -16, 0],
        ['bud', -32, -51, -4, 37, 2],
        ['across', -8, 5.5, 1.72, 93, 19],
        ['side', -25.5, 63.4, -4.25, 44, -3],
        ['bollard', -32, -47, -3.7, 29, -4],
        ['foot', -22.7, 62.1, -4.2, 17, -7],
        ['turn', -24, 61, -3.4, 105, -6],
        ['close', -24.2, 57.55, 6.1, 126, 0],
        ['bottom', -24.4, 56.6, 3.6, 156, 34],
        ['north', -36, -39, -2, 10, 0],
        ['gate', -32, -52, -4, 0, 4],
        ['steps', -41.62, -51.6, -4.22, 0, 8],
        ['mouth', -33, 63.45, -3.7, 91, 9],
        ['eastWalk', 17.1, -10.5, 1.72, -44, 3],
        ['eastBack', 18.1, -23, 1.72, -154, 7],
        ['eastWindow', 18.6, -13.6, 1.72, -90, 0],
        ['oblique', -27, 50, -3.7, 142, 13],
        ['balcony', -17.4, 60, 1.72, -65, 0],
        ['west', -49, 30, -2, 120, 3],
        ['bow', -61, 35, -3.2, 159, 0],
        ['span', -29, 42, -3, 48, 4],
        ['lamps', -18, 54, 1.72, -136.4, 10],
        ['return', -29, 63, -3.7, 76, 10],
        ['water', -90, 17, 2, 95, 0],
      ]) {
        const frame = await page.evaluate(
          ({ x, z, y, yaw, pitch }) => {
            const c = document.querySelector('#model')
            c.style.width = '1440px'
            c.style.height = '900px'
            window.drawDetail({ x, z, y, yaw, pitch }, 1500)
            return c.toDataURL('image/jpeg', 0.965).split(',')[1]
          },
          { x, z, y, yaw, pitch },
        )
        writeFileSync(dir + '/' + name + '.jpg', Buffer.from(frame, 'base64'))
      }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server?.close()
}
