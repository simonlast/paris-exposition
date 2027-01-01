// How much could be won if light were worked out less often? Keeps one picture of a walk or flight (as replayKept.mjs does) and draws its
// main step again: with a quarter and a sixteenth of the dots, with all numbers handed on but no light, in one colour, and with one look at
// each dot where it has four (in motion, looks of several pictures would then have to be put together). Copy both files into tools/proof.
//   node tools/proof/bound.mjs --url=https://… --out=<folder> --only=court,moser,air,birds --dry
import { chromium } from 'playwright'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const option = (name, or) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const url = option('url', 'https://simonlast.org/paris-exposition/'), out = option('out', '.test/replay'), only = option('only')?.split(',')
const errors = option('errors', '').split(','), [wide, high] = option('size', '1512x982').split('x').map(Number)
const local = '/opt/pw-browsers/chromium', software = existsSync(local), wait = (t) => new Promise((done) => setTimeout(done, t)), slow = software ? 20 : 1
mkdirSync(out, { recursive: true })
// Name, place, how one moves there, and whether the river's mirror has to be drawn in that very picture.
const places = [
  ['air', '0.4,-250,45,180,-14,1,-1', 'w'],
  ['air-river', '0.4,-120,45,180,-14,1,-1', 'w', true],
  ['zoom-moser', '184,-176,1.62,268,-6,0,-1', 'wheel'],
  ['zoom-entrance', '0,-190,1.62,180,0,0,-1', 'wheel'],
  ['moser', '183.6,-190,1.62,180,-6,0,-1', 'w'],
  ['entrance', '0.4,-220,1.62,180,6,0,-1', 'w'],
  ['birds', option('birds', '-164.8,-65.5,1.62,57.9,0,0,-1'), 'w'],
  ['court', '-1.15,533.8,1.62,180,-12,0,-1', 'w'],
  ['bridge', '0,60,1.62,0,0,0,-1', 'w'],
]
const browser = await chromium.launch({
  headless: software, ...(software ? { executablePath: local, proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost' } } : { channel: 'chromium' }),
  args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', ...(software ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--disable-gpu-watchdog'] : ['--use-angle=metal'])],
})
const page = await browser.newPage({ viewport: { width: wide, height: high }, deviceScaleFactor: +option('ratio', 2) })
page.setDefaultTimeout(9e5)
page.on('pageerror', (e) => console.log('ERROR', e.message.slice(0, 300)))
page.on('console', (m) => m.type() !== 'log' && /error|valid|lost/i.test(m.text()) && console.log(m.type(), m.text().slice(0, 300)))
// With --corners every finish but the garden's, which has it already, is worked out at the corners of its triangles and not at its dots.
const atCorners = process.argv.includes('--corners') ? ["", "Flagstones", "Galerie des boutiques", "House balconies", "House fronts", "MeshBasicMaterial", "MeshStandardMaterial", "Paris houses", "Quay masonry", "Sèvres marble", "cours-brick", "cours-cladding", "cours-cloth", "cours-drugget", "cours-glass", "cours-glaze", "cours-gypsum", "cours-leaf", "cours-limewash", "cours-metal", "cours-milk", "cours-mud", "cours-oak", "cours-plaster", "cours-roughcast", "cours-spatter", "cours-stone", "cours-stucco", "cours-tile", "cours-tyrol", "cours-weave", "cours-wood", "cours-zinc", "horizon", "house glass", "italy-bowl", "italy-brick", "italy-bronze", "italy-carrara", "italy-cipollino", "italy-frieze", "italy-gilded", "italy-gilt", "italy-glaze", "italy-glow", "italy-gold", "italy-inlay", "italy-iron", "italy-marble", "italy-olive", "italy-patina", "italy-plaster", "italy-pool", "italy-shade", "italy-sienna", "italy-silver", "italy-tile", "italy-tiles", "italy-travertine", "italy-velvet", "italy-voussoir", "italy-walnut", "monument", "old gilding", "painted house glass", "sculpture arcadePlaster", "sculpture blackStone", "sculpture bronze", "sculpture buff", "sculpture carvedLime", "sculpture celadon", "sculpture clubRender", "sculpture coated", "sculpture coolPlaster", "sculpture courtGilt", "sculpture doorBronze", "sculpture drip", "sculpture faience", "sculpture frieze", "sculpture galleryMarble", "sculpture gatePanel", "sculpture giltRed", "sculpture glazed", "sculpture hallStaff", "sculpture jade", "sculpture lampBronze", "sculpture limestone", "sculpture moss", "sculpture mud", "sculpture nancyPlaster", "sculpture olive", "sculpture paperPorch", "sculpture paperStaff", "sculpture patina", "sculpture pondBronze", "sculpture pylonStone", "sculpture sooty", "sculpture terracotta", "sculpture tousTile", "sculpture travertine", "sculpture treacle", "sculpture turnerGilt", "sculpture verdigris", "sculpture welcome", "sculpture white", "sculpture wornBronze"] : []
await page.addInitScript((names) => { window.renderProbe = { begin() {}, end() {}, frame() {}, present() {}, mark() {}, ...Object.fromEntries(names.map((n) => ['corners=' + n, true])) } }, atCorners)
// With --direct the main picture draws every triangle of the blocks that aren't hidden, not only those that show in some dot. That is
// what it would cost without the bare step: compare (main + bare step + 'shows' steps) of a usual run with main of this one.
if (process.argv.includes('--direct')) await page.addInitScript(() => {
  const make = GPUDevice.prototype.createShaderModule, old = 'if(((bits[i>>5u]>>(i&31u))&1u)==0u){continue;}\n    let small=two'
  GPUDevice.prototype.createShaderModule = function (d) {
    if (d.code.includes(old)) { window.direct = (window.direct ?? 0) + 1; d = { ...d, code: d.code.replace(old, 'let small=two') } }
    return make.call(this, d)
  }
})
// --few=2000: a finish gets its second program, for corners, from so many of its triangles in view on (25,000). --reach=0: also triangles that
// go on for three dots are finished at their corners. That is a bound for the time only, as light and shade along them get lost.
if (option('few', '')) await page.route('**/assets/webgpu-*.js', async (r) => {
  const a = await r.fetch(), text = await a.text(), n = text.split('25e3').length - 1
  console.log(n === 1 ? 'second programs from ' + option('few', '') + ' triangles on' : `25e3 stands there ${n} times, nothing changed`)
  const headers = { ...a.headers() }; delete headers['content-encoding']; delete headers['content-length']
  await r.fulfill({ status: 200, headers, body: n === 1 ? text.replace('25e3', option('few', '')) : text })
})
if (option('reach', '') === '0') await page.addInitScript(() => {
  const make = GPUDevice.prototype.createShaderModule, old = '||reaches(at.xy,last)'
  GPUDevice.prototype.createShaderModule = function (d) { if (d.code.includes(old)) { window.reachless = true; d = { ...d, code: d.code.replace(old, '') } } return make.call(this, d) }
})
// --places: a place in the table of what showed lately is free again once its piece was not in the last picture (12 pictures before), and
// a piece looks at 16 places for its own (4).
if (process.argv.includes('--places')) await page.addInitScript(() => {
  const make = GPUDevice.prototype.createShaderModule
  GPUDevice.prototype.createShaderModule = function (d) {
    if (d.code.includes('last+12u>=look.nth')) { window.rowsTexts = (window.rowsTexts ?? 0) + 1; d = { ...d, code: d.code.replace('last+12u>=look.nth', 'last+1u>=look.nth').replaceAll('k<4u;k++', 'k<16u;k++') } }
    return make.call(this, d)
  }
})
// --lately=1: all pieces draw only what showed lately, not only those of leaves. --lately=2: also those that are large on the picture. The most
// that leaving out what doesn't show can win in motion. Not fit to be seen: what comes out from behind a wall may come in patches.
const lately = option('lately', '')
if (lately) await page.addInitScript((lately) => {
  const make = GPUDevice.prototype.createShaderModule
  GPUDevice.prototype.createShaderModule = function (d) {
    const old = '(c.item&0x40000000u)==0u', large = />64\.\*f32\(n\)/
    if (d.code.includes(old)) {
      if (lately === '2' && !large.test(d.code)) throw Error('--lately: the limit for large pieces is not in the text')
      window.latelyTexts = (window.latelyTexts ?? 0) + 1
      d = { ...d, code: d.code.replace(old, 'true').replace(large, lately === '2' ? '>1e30' : '$&') }
    }
    return make.call(this, d)
  }
}, lately)
// --wholeSun: the sun's map takes the pieces it chose whole, without looking at each of their triangles first (ask() in joined.ts).
if (process.argv.includes('--wholeSun')) await page.route('**/assets/world-*.js', async (r) => {
  const a = await r.fetch(), text = await a.text(), old = /(\w+)=\w+===\w+\.sun;(.{0,300}?\.uncut)\?void 0:/s
  console.log('wholeSun: the page has the text', old.test(text) ? 'yes' : 'NO, stop here')
  const headers = { ...a.headers() }; delete headers['content-encoding']; delete headers['content-length']
  await r.fulfill({ status: 200, headers, body: text.replace(old, (_, sun, rest) => _.replace(/\?void 0:$/, '||' + sun + '?void 0:')) })
})
await page.addInitScript({ content: readFileSync(new URL('./boundPage.js', import.meta.url), 'utf8') })
// Three finishes in a hundred were refused at the corners on 55.54: names that both stages have. Mended in corners.ts since.
if (process.argv.includes('--corners')) await page.route('**/assets/webgpu-*.js', async (r) => {
  const a = await r.fetch(), text = await a.text()
  const old = /for\(let e of (\w)\)(\w)\.has\(e\)&&!(\w)\.has\(e\)&&\((\w)=\4\.replace\(RegExp\(`\(\?<!\\\\\.\\\\s\*\)\\\\b\$\{e\}\\\\b`,`g`\),e\+`_dot`\)\);/
  if (!old.test(text)) console.log('The page has no such text, finishes at corners stay as they are')
  const headers = { ...a.headers() }; delete headers['content-encoding']; delete headers['content-length']
  await r.fulfill({ status: 200, headers, body: text.replace(old, (_, own, taken, numbers, second) => `{const ps=(e)=>e.split(',').map(x=>x.trim().replace(/\\W.*/s,'')),ws=new Set(${second}.match(/[A-Za-z_]\\w*/g)),hers=new Set([...t.matchAll(/\\buniform\\s+(?:\\w+p\\s+)?\\w+\\s+([^;{]+);/g)].flatMap(x=>ps(x[1])));for(const x of e.matchAll(/\\buniform\\s+(?:\\w+p\\s+)?[iu]?sampler\\w+\\s+([^;{]+);/g))for(const n of ps(x[1]))if(ws.has(n)&&!hers.has(n)){${own}.add(n);${numbers}.delete(n)}const pp=${second}.split(/(\\bstruct\\s+\\w+\\s*\\{[^}]*\\})/);for(const e of ${own})if(${taken}.has(e)&&!${numbers}.has(e)){const c=RegExp('(?<!\\\\.\\\\s*)\\\\b'+e+'\\\\b','g');for(let i=0;i<pp.length;i+=2)pp[i]=pp[i].replace(c,e+'_dot')}${second}=pp.join('')}`) })
})
await page.goto(`${url}#0,0,400,1.62,180,0,0`, { waitUntil: 'commit' })
await page.waitForSelector('#poster.ready', { state: 'attached' }); await page.click('#poster', { force: true }).catch(() => {})
await page.waitForSelector('#outlook', { state: 'detached' }); console.log('open'); await wait(slow * 5000)
for (const [name, at, how, mirror] of places) {
  if (only && !only.includes(name)) continue
  for (const error of errors) {
    await page.evaluate((e) => { if (e) renderProbe.error = e; else delete renderProbe.error }, +error)
    await page.evaluate((h) => (location.hash = h), `#0,${at},explore`); await wait(slow * 12000)
    // --rest: the ninth picture after one stopped, which has all its dots.
    const rest = process.argv.includes('--rest') && how === 'w'
    const steady = !software && how === 'w' && !rest
    if (steady) await page.evaluate(() => goSlow())
    if (how === 'w') await page.keyboard.down('w')
    else { await page.mouse.move(wide / 2, high / 2); for (let i = 0; i < 40 && !(+(await page.evaluate(() => location.hash.split(',')[3])) > 30); i++) { await page.mouse.wheel(0, -160); await wait(120) } }
    if (how === 'w' && !steady) await wait(2500)
    // How often is the sun's map drawn while one goes on, and how large a piece of it?
    if (process.argv.includes('--map')) {
      await page.evaluate(() => { goReal(); window.mapLog = [] }); await wait(+option('seconds', 12) * 1000)
      const log = await page.evaluate(() => { const l = window.mapLog; window.mapLog = null; return l }); await page.keyboard.up('w')
      for (const x of log) x.splice(1, Infinity, ...x.slice(1).filter(([, draws]) => draws))
      const has = log.filter((x) => x.length > 1), sizes = {}
      for (const [, ...pieces] of has) for (const [at] of pieces) { const size = at?.split(',').slice(2).join('x') ?? 'all'; sizes[size] = (sizes[size] ?? 0) + 1 }
      const mean = (l) => (l.reduce((n, x) => n + x, 0) / Math.max(1, l.length)).toFixed(1)
      // A picture that takes long shows in when the next but one begins.
      const after = log.map((x, i) => [x.length > 1, Math.max(log[i + 1]?.[0] ?? 0, log[i + 2]?.[0] ?? 0)])
      console.log(name, log.length, 'pictures,', has.length, 'with the map,', 'pieces by size', JSON.stringify(sizes), '| longest of the next two: with', mean(after.filter((x) => x[0]).map((x) => x[1])), 'without', mean(after.filter((x) => !x[0]).map((x) => x[1])))
      writeFileSync(`${out}/map-${name}.json`, JSON.stringify(log)); await wait(slow * 1500); continue
    }
    if (rest) await page.keyboard.up('w')
    // The same picture of the same way in every visit: the 150th, or the first after it that fits.
    const got = await page.evaluate(([m, from]) => record(m, 400, from), [mirror ?? (process.argv.includes('--mirror') ? true : process.argv.includes('--dry') ? false : undefined), rest ? 9 : steady ? 150 : 0])
    if (how === 'w') await page.keyboard.up('w')
    if (!got) { console.log(name, 'no fitting picture'); continue }
    console.log(name, error, await page.evaluate(() => location.hash), '<- stood there when it was kept |', 'steps', got.names.length, got.names[got.main][0], 'mirror', got.mirror, 'tries', got.tried)
    if (process.argv.includes('--parts')) await page.evaluate(() => (window.parts = true))
    const told = await page.evaluate((way) => (way.startsWith('sums=') ? sumsOf(way.slice(5)) : way === 'short' ? measure(undefined, true) : way === 'around' ? around() : way === 'main' ? mainParts() : way === 'waits' ? waits() : way === 'seen' ? seenAtAll() : way === 'befores' ? befores() : way === 'due' ? dueParts() : way === 'bare' ? bareParts() : bound()), option('sums') ? 'sums=' + option('sums') : process.argv.includes('--due') ? 'due' : process.argv.includes('--befores') ? 'befores' : process.argv.includes('--seen') ? 'seen' : process.argv.includes('--waits') ? 'waits' : process.argv.includes('--main') ? 'main' : process.argv.includes('--bare') ? 'bare' : process.argv.includes('--around') ? 'around' : process.argv.includes('--short') ? 'short' : '')
    writeFileSync(`${out}/${name}${error && '-error' + error}.json`, JSON.stringify({ name, at: await page.evaluate(() => location.hash), error, ...told }))
    if (told.wrong) console.log('WRONG:', told.wrong)
    if (told.wins) { console.log('finishes', JSON.stringify(told.of), 'as it is', JSON.stringify(told.sum['as it is'])); for (const [n, ms] of told.wins) if (Math.abs(ms) >= 0.08) console.log('WITHOUT', n.padEnd(40), ms, 'ms less') ; told.sum = {} }
    if (told.blocks) { console.log('table', JSON.stringify(told.table), 'texts changed', await page.evaluate(() => window.rowsTexts ?? 0)); console.log('stood at', await page.evaluate(() => location.hash), told.blocks, 'blocks'); for (const [k, v] of Object.entries(told.sum)) console.log(k.padEnd(75), JSON.stringify(v)); for (const [k, v] of Object.entries(told.small)) console.log('SIZE (every ' + told.step + 'th) |', k.padEnd(32), JSON.stringify(v)); for (const k of told.kinds) console.log('KIND', JSON.stringify(k)); for (const [k, v] of Object.entries(told.fates)) console.log('WHY NOT |', k.padEnd(50), JSON.stringify(v)) } else for (const [k, v] of Object.entries(told.sum ?? {})) console.log(k.padEnd(50), v.map((x) => x.toFixed(2)).join('  '))
    if (lately) console.log('lately: texts changed', await page.evaluate(() => window.latelyTexts ?? 0), '(has to be 1 or more)')
    if (process.argv.includes('--direct')) console.log('direct: texts changed', await page.evaluate(() => window.direct ?? 0), '(has to be 1 or more)')
    if (told.triangles && told.nearest !== undefined) console.log('triangles of the main picture by share of tiles', JSON.stringify(told.triangles))
    if (told.refused) console.log('refused', told.refused.join('\n').slice(0, 600))
    
    await page.evaluate((s) => { goOn(); if (s) goReal() }, steady); await wait(slow * 1500)
  }
}
await browser.close()
