import { gzipSync, gunzipSync } from 'node:zlib'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
const server = await createServer({ server: { host: '127.0.0.1', port: 4218 }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const check = process.argv.includes('--check')
  const sky = process.argv.includes('--sky')
  const path = sky ? 'src/baked/shelter.bin' : 'src/light/delza-daylight.bin'
  const task = sky ? 'npm run bake -- shelter' : 'npm run bake -- daylight'
  const page = await browser.newPage()
  page.on('console', (m) => console.log(m.text()))
  page.on('pageerror', (e) => console.error(e))
  await page.route('**/light.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<html></html>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'light.html')
  const result = await page.evaluate(
    async ([n, sky]) => {
      const { bake } = sky ? await import('/tools/integrateSky.js') : await import('/tools/integrate.js')
      const { bytes, byteLength } = await bake(n)
      let text = ''
      for (let i = 0; i < bytes.length; i += 8192)
        text += String.fromCharCode(...bytes.subarray(i, i + 8192))
      return { encoded: btoa(text), byteLength }
    },
    [check, sky],
  )
  const bytes = Buffer.from(result.encoded, 'base64')
  if (check) {
    const file = sky ? gunzipSync(readFileSync(path)) : readFileSync(path)
    assert.equal(file.length, result.byteLength, `Incomplete visibility data. Run ${task}.`)
    assert.ok(
      bytes.equals(file.subarray(0, bytes.length)),
      `Outdated visibility. Run ${task} and commit the result.`,
    )
    console.log(path, 'lighting geometry is current')
  } else {
    assert.ok(
      bytes.subarray(32).some((b) => b > 150),
      'Empty visibility field',
    )
    writeFileSync(path, sky ? gzipSync(bytes, { level: 9 }) : bytes)
    console.log(path, bytes.length, 'bytes')
  }
} finally {
  await browser.close()
  await server.close()
}
