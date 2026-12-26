// What the line to the live site carries, without the scene: 40 files at once as on a first visit, then
// the first view's 40 MB alone, then the same in four parts. With and without HTTP/3, held to 100 Mbit/s
// and free. Run from the repository: node line.mjs (about a minute, 1 GB).
import { createRequire } from 'node:module'
import { existsSync } from 'node:fs'
const { chromium } = createRequire(process.cwd() + '/')('playwright')
const local = '/opt/pw-browsers/chromium',
  mac = process.platform === 'darwin'
const proxy = !mac && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined
const many = [
  'https://paris-exhibition-shapes.simonlast.org/151f53c0372aafec13e1.bin',
  'https://paris-exhibition-shapes.simonlast.org/60eaea85f03dd2d3906e.bin',
  'https://paris-exhibition-shapes.simonlast.org/0dfeaa2b13c182b40288.bin',
  'https://paris-exhibition-shapes.simonlast.org/5c31c7b31d6d16406659.bin',
  'https://paris-exhibition-shapes.simonlast.org/b523e838f7a269500ffa.bin',
  'https://paris-exhibition-shapes.simonlast.org/b7e66853dd94c96767af.bin',
  'https://paris-exhibition-shapes.simonlast.org/736cffd589ee5d0d5a3f.bin',
  'https://paris-exhibition-shapes.simonlast.org/2758cf8f85a093ed82e1.bin',
  'https://paris-exhibition-shapes.simonlast.org/e8297565e75b87cf241e.bin',
  'https://paris-exhibition-shapes.simonlast.org/d7a2a56f4dd2a2a778d7.bin',
  'https://paris-exhibition-shapes.simonlast.org/1a6d0e00fd80ecdba090.bin',
  'https://paris-exhibition-shapes.simonlast.org/79e56f775096f6d234b1.bin',
  'https://paris-exhibition-shapes.simonlast.org/468df7c47f165e46a705.bin',
  'https://paris-exhibition-shapes.simonlast.org/ba90bdad26fe4567f1aa.bin',
  'https://paris-exhibition-shapes.simonlast.org/45a1b383eafa83cff0b3.bin',
  'https://paris-exhibition-shapes.simonlast.org/141195e960b3aff0f8fd.bin',
  'https://paris-exhibition-shapes.simonlast.org/f0fd0a62f7a8c01edbe1.bin',
  'https://paris-exhibition-shapes.simonlast.org/803046bde17a792f4f4c.bin',
  'https://paris-exhibition-shapes.simonlast.org/7668677c851f44914697.bin',
  'https://paris-exhibition-shapes.simonlast.org/57a75feda536089d2844.bin',
  'https://paris-exhibition-shapes.simonlast.org/aa99da89e5d379312a2b.bin',
  'https://paris-exhibition-shapes.simonlast.org/b4a49730c15e6b624c00.bin',
  'https://paris-exhibition-shapes.simonlast.org/2a2d111b44c51157087c.bin',
  'https://paris-exhibition-shapes.simonlast.org/32f3e22bad6a62679202.bin',
  'https://paris-exhibition-shapes.simonlast.org/f521d545c76c96494554.bin',
  'https://paris-exhibition-shapes.simonlast.org/264386e1e90754ab0fbc.bin',
  'https://paris-exhibition-shapes.simonlast.org/33a8e34b6545efdf8b64.bin',
  'https://paris-exhibition-shapes.simonlast.org/26193372d0c2693cb967.bin',
  'https://paris-exhibition-shapes.simonlast.org/67a41a4852a31d621426.bin',
  'https://paris-exhibition-shapes.simonlast.org/bcffb8ea8291dc109f19.bin',
  'https://paris-exhibition-shapes.simonlast.org/44185450bd07c8e29a3b.bin',
  'https://paris-exhibition-shapes.simonlast.org/978d793341d382ae4052.bin',
  'https://paris-exhibition-shapes.simonlast.org/56834a48571af97569dc.bin',
  'https://paris-exhibition-shapes.simonlast.org/fa9224a8a7d48957b814.bin',
  'https://paris-exhibition-shapes.simonlast.org/a9e34a8922c2ac1f6ecd.bin',
  'https://paris-exhibition-shapes.simonlast.org/8ae2931e81bb00d1cf0d.bin',
  'https://paris-exhibition-shapes.simonlast.org/638a039f3873b8427084.bin',
  'https://paris-exhibition-shapes.simonlast.org/83a69a328d19408db113.bin',
  'https://paris-exhibition-shapes.simonlast.org/bc73da1fb519a476b064.bin',
  'https://paris-exhibition-shapes.simonlast.org/471c9b462c7527d28ba0.bin',
  'https://paris-exhibition-shapes.simonlast.org/0dfeaa2b13c182b40288.bin',
]
const big = 'https://paris-exhibition-shapes.simonlast.org/93b3039266085cd28a41.bin'
for (const quic of [true, false]) {
  const browser = await chromium.launch({
    ...(existsSync(local) ? { executablePath: local } : mac ? { channel: 'chromium' } : {}),
    proxy,
    args: ['--disable-web-security', ...(quic ? [] : ['--disable-quic'])],
  })
  for (const mbit of [100, 0]) {
    const page = await browser.newPage()
    page.setDefaultTimeout(0)
    await page.goto('https://simonlast.org/paris-exposition/photos/archive/poster-bonfils.jpg')
    // The first answer tells of HTTP/3, which later ones use.
    await page.evaluate(
      (u) =>
        fetch(u, { cache: 'no-store', headers: { Range: 'bytes=0-9' } }).then((r) => r.arrayBuffer()),
      big,
    )
    await page.waitForTimeout(1500)
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Network.enable')
    const ways = []
    cdp.on('Network.responseReceived', ({ response }) => ways.push(response.protocol))
    if (mbit)
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 20,
        downloadThroughput: mbit * 125000,
        uploadThroughput: mbit * 125000,
      })
    for (const [name, asks] of [
      ['many', many.map((u) => [u])],
      ['big', [[big]]],
      [
        'big in four',
        [0, 1, 2, 3].map((i) => [big, `bytes=${i * 10e6}-${i < 3 ? (i + 1) * 10e6 - 1 : ''}`]),
      ],
    ]) {
      ways.length = 0
      const told = await page.evaluate(async (asks) => {
        const begun = performance.now(),
          at = []
        await Promise.all(
          asks.map(async ([url, Range]) => {
            const { body } = await fetch(url, { cache: 'no-store', headers: Range ? { Range } : {} })
            const reader = body.getReader()
            for (;;) {
              const { done, value } = await reader.read()
              if (done) break
              const s = Math.floor((performance.now() - begun) / 1000)
              at[s] = (at[s] ?? 0) + value.length
            }
          }),
        )
        const s = (performance.now() - begun) / 1000
        return { s, each: Array.from(at, (v) => +((v ?? 0) / 1e6).toFixed(1)) }
      }, asks)
      const sum = told.each.reduce((a, b) => a + b, 0)
      console.log(
        `${quic ? 'HTTP/3 allowed' : 'without HTTP/3'}, ${mbit || 'free'}, ${name}: ${told.s.toFixed(1)} s, ${(sum / told.s).toFixed(1)} MB/s, ${[...new Set(ways)].join('+')}, each second ${told.each.join(' ')}`,
      )
    }
    await page.close()
  }
  await browser.close()
}
