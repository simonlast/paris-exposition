// Export the assembled district for the offline light bake in bounce.py.
// CHROME_PATH selects a specific browser binary.
// With the name of a room, only what stands within 90 m of it, for bounceRoom.py.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync, openSync, readFileSync, writeSync, closeSync, writeFileSync } from 'node:fs'
const [name] = process.argv.slice(2)
const { rooms } = JSON.parse(readFileSync('src/baked/bounceGrid.json', 'utf8'))
const room = name && rooms.find((r) => r.name === name)
if (name && !room) throw Error('No room is called ' + name)
const near = room && [room.at[0], room.at[2], 90]
const dir = near ? '.test/bounce-near' : '.test/bounce'
mkdirSync(dir, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 4219, watch: null, hmr: false },
  logLevel: 'error',
})
await server.listen()
const path = process.env.CHROME_PATH
const browser = await chromium.launch(
  path
    ? {
        executablePath: path,
        args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
      }
    : { channel: 'chrome' },
)
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error(e))
  await page.route('**/light.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<html></html>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'light.html')
  const info = await page.evaluate(
    async (near) => (await import('/tools/exportBounce.js')).exportScene(near),
    near,
  )
  for (const name of ['positions', 'colours', 'leaves']) {
    const file = openSync(`${dir}/${name}.bin`, 'w')
    for (let at = 0; ; at += 24000000) {
      const text = await page.evaluate(
        async ([name, at]) => {
          const a = window.bounceScene[name]
          const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength).subarray(at, at + 24000000)
          if (!bytes.length) return ''
          const url = await new Promise((done) => {
            const reader = new FileReader()
            reader.onload = () => done(reader.result)
            reader.readAsDataURL(new Blob([bytes]))
          })
          return url.slice(url.indexOf(',') + 1)
        },
        [name, at],
      )
      if (!text) break
      writeSync(file, Buffer.from(text, 'base64'))
    }
    closeSync(file)
  }
  writeFileSync(dir + '/scene.json', JSON.stringify(info))
  delete info.owners
  delete info.crowns
  console.dir(info, { maxStringLength: null, depth: 4 })
} finally {
  await browser.close()
  await server.close()
}
