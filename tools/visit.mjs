// Opens a page of the fair in a browser without a graphics card, while the site is built, and
// hands back what a function in a module of the page answers. `before` is a script that runs in
// the page first, and what the page says goes to `say` if it begins with `word`.
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { root } from './library.mjs'

export async function visit({
  module,
  call,
  before,
  word,
  say,
  width = 1280,
  height = 800,
  // The card draws. With `core=0` nothing has to, and every shape stays with the page.
  search = 'gpu&core=new',
  fine = 1,
  keep,
  // After so many milliseconds without an answer it gives up.
  limit,
}) {
  const server = await createServer({
    root,
    logLevel: 'error',
    cacheDir: '.test/library',
    server: { host: 'localhost', hmr: false, watch: null },
  })
  await server.listen()
  const path = process.env.CHROME ?? '/opt/pw-browsers/chromium'
  // On a Mac its own graphics card draws, and only the whole Chromium reaches it.
  const mac = process.platform === 'darwin'
  const browser = await chromium.launch({
    ...(existsSync(path) ? { executablePath: path } : mac ? { channel: 'chromium' } : {}),
    args: [
      '--enable-unsafe-webgpu',
      ...(mac
        ? ['--use-angle=metal', '--ignore-gpu-blocklist']
        : [
            '--enable-features=Vulkan',
            '--use-webgpu-adapter=swiftshader',
            '--use-angle=swiftshader',
            '--enable-unsafe-swiftshader',
          ]),
      '--disable-gpu-watchdog',
    ],
  })
  try {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: fine })
    page.setDefaultTimeout(0)
    const crash = new Promise((_, reject) => {
      page.on('pageerror', reject)
      page.on('crash', () => reject(Error('The page ran out of memory')))
    })
    page.on('console', (m) => m.text().startsWith(word) && say(m.text()))
    // "Failed to fetch" alone doesn't say what.
    page.on('requestfailed', (r) =>
      say(`Not loaded: ${r.url().slice(0, 200)}, ${r.failure()?.errorText}`),
    )
    // Pictures come one by one: a single answer with all of them is too large for the browser.
    if (keep) await page.exposeFunction('keepPicture', keep)
    await page.addInitScript({ content: before })
    await page.route('**/visit.html*', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><title>${word}</title><canvas id="view" style="width:${width}px;height:${height}px"></canvas>`,
      }),
    )
    await page.goto(server.resolvedUrls.local[0] + `visit.html?${search}`)
    const late = new Promise((_, reject) => {
      if (limit)
        setTimeout(() => reject(Error(`No answer from the page after ${limit / 1000} s`)), limit).unref()
    })
    return await Promise.race([
      page.evaluate(([module, call]) => import(module).then((m) => m[call]()), [module, call]),
      crash,
      late,
    ])
  } finally {
    await closed(browser, say)
  }
}

/** Closes a browser, but doesn't wait for ever: one with a whole fair on its card once never answered. */
async function closed(browser, say, patience = 20_000) {
  let timer
  const late = new Promise((done) => {
    timer = setTimeout(
      () => done(say('The browser did not close, and is left to end with the build.')),
      patience,
    )
  })
  // It ends with this process at the latest.
  await Promise.race([browser.close().catch(() => {}), late])
  clearTimeout(timer)
}
