import { chromium } from 'playwright'
import { preview } from 'vite'
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { comparisonViews, departure, photoPath } from '../src/matches.ts'
import { walkable } from '../src/model.ts'
import { publishedSite, revision, sceneFile } from '../tools/site.mjs'
import { address } from './address.mjs'

// Exercise the compiled site below its repository path, just as Pages serves it.
// --quick swaps the 3D scene for a recorder of camera poses, which tests every
// control in a few seconds without a GPU.
const remote = process.argv.includes('--live') ? publishedSite : process.env.SITE_URL
const quick = process.argv.includes('--quick')
const server = remote
  ? null
  : await preview({ base: '/paris-exposition/', preview: { host: '127.0.0.1', port: 4205 } })
const url = remote || server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
if (process.env.CI) {
  const page = await browser.newPage()
  console.log(
    await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2')
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    }),
  )
  await page.close()
}
const errors = []
mkdirSync('.test', { recursive: true })

async function exercise(mobile, part = 'all') {
  const page = await browser.newPage({
    viewport: mobile ? { width: 393, height: 852 } : { width: 1440, height: 900 },
    // Hosted runners render WebGL on the CPU. Keep layout sizes, sample fewer pixels.
    deviceScaleFactor: process.env.CI ? 0.5 : 1,
    // With reduced motion a flight is a cut, so slow machines need not wait.
    reducedMotion: quick ? 'no-preference' : 'reduce',
    hasTouch: mobile,
    isMobile: mobile,
  })
  page.setDefaultTimeout(process.env.CI ? 90000 : 45000)
  if (quick)
    // The bundler may hand over the module itself or the module under a short
    // name, so the stand-in answers to every name the real file exports.
    await page.route(/\/world-[^/]*\.js/, async (r) => {
      const real = await (await r.fetch()).text()
      const names = real.match(/export\s*\{([^{}]*)\};?\s*$/)?.[1].split(',') ?? []
      const given = new Set(['world', ...names.map((n) => n.trim().split(/\s+as\s+/).pop())])
      await r.fulfill({
        contentType: 'text/javascript',
        body: `const w = async () => () => {}; w.world = w; export { ${[...given].filter(Boolean).map((n) => 'w as ' + n).join(', ')} }`,
      })
    })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    // Large scans come from the museum's own server. The held copy stays if one fails.
    if (msg.type() === 'error' && !/hauts-de-seine|wikimedia/.test(msg.location().url))
      errors.push(msg.text())
    if (msg.text().startsWith('3D view lost')) console.log(msg.text())
  })
  await page.addInitScript(() =>
    addEventListener('webglcontextlost', (e) => console.error('3D view lost: ' + e.statusMessage), true),
  )
  page.on('response', (r) => {
    // A returning visitor would get the last release's copy. See tests/stale.mjs.
    if (sceneFile(r.url(), url)?.marked === false) errors.push('No content mark: ' + r.url())
    if (r.status() >= 400 && r.url().startsWith(url)) errors.push(r.status() + ' ' + r.url())
  })
  const name = mobile ? 'touch' : 'desktop'
  console.log(name, part, 'starting')
  const click = (selector) => (mobile ? page.tap(selector) : page.click(selector))
  const title = () => page.textContent('#title')
  const shot = (stage) => page.screenshot({ path: '.test/' + name + '-' + stage + '.jpg', quality: 90 })
  const ready = async () => {
    await page.waitForSelector('#load[hidden]', { state: 'attached' })
    await page.evaluate(() => document.fonts.ready)
  }
  const pose = async () => {
    const [, x, z, y, yaw, pitch, air] = new URL(await address(page)).hash.split(',').map(Number)
    return { x, z, y, yaw, pitch, air }
  }
  // A flight's address already names its destination, so wait for the page itself.
  const rest = async (check, what) => {
    for (let i = 0; i < 100; i++) {
      if (check(await pose())) return
      await page.waitForTimeout(100)
    }
    assert.fail(what + ' ' + JSON.stringify(await pose()))
  }
  const onMap = (p) => p.y === 620 && p.pitch === -62
  const reload = async () => {
    const link = await address(page)
    await page.goto('about:blank')
    await page.goto(link)
    await ready()
    await page.waitForSelector('#poster', { state: 'hidden' })
    assert.equal(await address(page), link)
    return link
  }
  await page.goto(url)
  await ready()
  // The poster stays until a click, and only a plain visit shows it.
  assert.ok(await page.isVisible('#poster.ready img'))
  await shot('poster')
  await click('#poster')
  await page.waitForSelector('#poster', { state: 'hidden' })
  const entry = await pose()
  assert.ok(
    entry.air === 0 && entry.z < -199 && walkable(entry.x, entry.z),
    'starts on foot outside the gate',
  )
  await shot('initial')
  if (part !== 'archive') await move()
  if (part !== 'tour') await browse()
  await page.close()
  console.log(name, part, 'passed')

  // What floats over the scene must not hold up a scroll or a drag.
  async function overlays() {
    const home = '#0,0,94,1.62,0,0,1,-1,explore'
    const reset = async () => {
      await page.evaluate((h) => (location.hash = h), home)
      await rest((p) => p.y === 1.62 && p.yaw === 0, 'back on foot')
    }
    // The quick run has no scene to place the orbs, so hang one in the middle.
    await page.evaluate(() => {
      const orb = document.querySelector('.photo-orb').cloneNode(true)
      orb.id = 'loose'
      orb.hidden = false
      orb.classList.add('on')
      orb.style.transform = `translate(${innerWidth / 2 - 22}px,${innerHeight / 2 - 22}px)`
      orb.style.setProperty('--offset', '0px')
      orb.querySelector('.orb-preview').style.height = '150px'
      orb.onclick = () => (orb.dataset.opened = Number(orb.dataset.opened ?? 0) + 1)
      document.querySelector('.photo-orbs').append(orb)
    })
    const opened = () =>
      page.evaluate(() => Number(document.getElementById('loose').dataset.opened ?? 0))
    const { width, height } = page.viewportSize()
    const centre = async (selector) => {
      const b = await page.locator(selector).boundingBox()
      return [b.x + b.width / 2, b.y + b.height / 2]
    }
    if (mobile) {
      const cd = await page.context().newCDPSession(page)
      const touch = (type, ...points) =>
        cd.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: points.map(([x, y], id) => ({ x, y, id })),
        })
      const [x, y] = [width / 2, height / 2]
      await reset()
      await touch('touchStart', [x, y])
      for (let i = 1; i < 6; i++) await touch('touchMove', [x + i * 16, y])
      await touch('touchEnd')
      await rest((p) => Math.abs(p.yaw) > 5, 'a finger drags from an orb')
      // Two fingers closing, one of them on the orb.
      await reset()
      await touch('touchStart', [x, y])
      await touch('touchStart', [x, y], [x, y + 260])
      for (let i = 1; i < 9; i++) await touch('touchMove', [x, y], [x, y + 260 - i * 24])
      await touch('touchEnd')
      await rest((p) => p.y > 3, 'a pinch over an orb rises')
      assert.equal(await opened(), 0)
      // Chrome drops a tap that follows straight after a drag, on any page.
      await page.waitForTimeout(1000)
      await page.touchscreen.tap(x, y)
      assert.equal(await opened(), 1, 'a tap opens the photograph')
    } else {
      const up = process.platform === 'darwin' ? 200 : -200
      for (const [name, selector] of [
        ['an orb', '#loose'],
        ['its photograph', '#loose .orb-preview'],
        ['the name', '#brand'],
        ['a tab', '#archiveBtn'],
      ]) {
        await reset()
        await page.mouse.move(width / 2, height / 2 + 200)
        if (selector.startsWith('#loose')) await page.mouse.move(width / 2, height / 2)
        const [x, y] = await centre(selector)
        await page.mouse.move(x, y, { steps: 6 })
        await page.mouse.wheel(0, up)
        await rest((p) => p.y > 3, 'scrolling over ' + name)
        await reset()
        await page.mouse.move(x, y)
        await page.mouse.down()
        await page.mouse.move(x + 90, y + 6, { steps: 5 })
        // Letting go over the same button is still not a click.
        await page.mouse.move(x + 2, y + 6, { steps: 2 })
        await page.mouse.move(x + 60, y, { steps: 5 })
        await page.mouse.up()
        await rest((p) => Math.abs(p.yaw) > 5, 'dragging from ' + name)
        await page.mouse.move(x, y)
        await page.mouse.down()
        await page.mouse.move(x + 40, y, { steps: 3 })
        await page.mouse.move(x, y, { steps: 3 })
        await page.mouse.up()
        assert.ok(await page.isVisible('#explore'), name + ' opens nothing after a drag')
      }
      assert.equal(await opened(), 0)
      await page.mouse.click(width / 2, height / 2)
      assert.equal(await opened(), 1, 'a click opens the photograph')
      // Over the archive the tabs pass the scroll on to the pictures.
      await click('#archiveBtn')
      await page.waitForSelector('.tile')
      await page.mouse.wheel(0, 300)
      await page.waitForFunction(() => document.getElementById('archive').scrollTop > 100)
      await click('#exploreBtn')
    }
    await page.evaluate(() => document.getElementById('loose').remove())
  }

  async function move() {
    if (mobile) {
      const cd = await page.context().newCDPSession(page)
      const b = await page.locator('#stick').boundingBox()
      const touch = (type, y) =>
        cd.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x: b.x + 46, y: b.y + y }],
        })
      await touch('touchStart', 46)
      await touch('touchMove', 6)
      await rest((p) => p.z > entry.z + 0.1, 'the stick walks forward')
      await touch('touchEnd')
    } else {
      await page.keyboard.down('w')
      await rest((p) => p.z > entry.z + 0.1, 'W walks forward')
      await page.keyboard.up('w')
      await page.mouse.move(680, 385)
      await page.mouse.down()
      await page.mouse.move(800, 360, { steps: 5 })
      await page.mouse.up()
      const turned = await pose()
      assert.ok(Math.abs(turned.yaw - entry.yaw) > 5 && turned.y === 1.62, 'drag turns the view')
    }
    assert.match(await reload(), /,explore$/)
    if (process.env.VITE_BUILD || remote) assert.ok(revision)

    // Scroll from the pavement to the map and back down to a walk.
    if (!mobile) {
      const from = await pose()
      const away = async (up) => page.mouse.wheel(0, (process.platform === 'darwin') === up ? 200 : -200)
      await page.mouse.move(720, 450)
      await away(true)
      await rest((p) => p.air === 1 && p.y > 3, 'scrolling up lifts off')
      for (let i = 0; i < 14; i++) await away(true)
      await rest(onMap, 'scrolling out arrives at the map')
      // Straight up, still facing the same way.
      const { x, z, yaw } = await pose()
      assert.deepEqual([x, z, yaw], [from.x, from.z, from.yaw])
      // As after a slow frame, which merges many scrolls into one event.
      await page.mouse.wheel(0, 16 * (process.platform === 'darwin' ? -200 : 200))
      await rest((p) => p.air === 0 && p.y === 1.62, 'scrolling down lands')
      const p = await pose()
      assert.deepEqual([p.x, p.z, p.yaw, p.pitch], [from.x, from.z, from.yaw, 0])
      assert.equal(await page.getAttribute('#exploreBtn', 'aria-pressed'), 'true')
    }
    await overlays()
    // Over the river a scroll goes down to the water and stays there.
    await page.evaluate(() => (location.hash = '#0,-103,10,20,92,-8,1,-1,explore'))
    await rest((p) => p.y === 20, 'over the river')
    if (!mobile) {
      for (let i = 0; i < 12; i++) await page.mouse.wheel(0, process.platform === 'darwin' ? -200 : 200)
      await rest((p) => p.y === -6.1 && p.air === 1, 'scrolling down to the water')
      await page.waitForTimeout(400)
      const low = await pose()
      assert.deepEqual([low.x, low.z, low.y, low.yaw], [-103, 10, -6.1, 92])
    }
    await page.evaluate(() => (location.hash = '#0,0,590,620,0,-62,1,-1,explore'))
    await rest(onMap, 'the view from the top')
    await page.waitForFunction(
      () => document.getElementById('title').textContent === 'The whole exhibition',
    )
    await shot('map')
    const size = page.viewportSize()
    const at = { x: size.width * 0.52, y: size.height * 0.62 }
    if (mobile) await page.touchscreen.tap(at.x, at.y)
    else await page.mouse.click(at.x, at.y)
    await rest((p) => p.air === 0 && p.y === 1.62, 'a click on the map lands')
    await page.waitForFunction(
      () => document.getElementById('title').textContent !== 'The whole exhibition',
    )
    const landed = await pose()
    assert.ok(walkable(landed.x, landed.z) && landed.z > 72 && landed.z < 560)
    await shot('landed')
    await click('#brand')
    await rest((p) => p.x === entry.x && p.z === entry.z, 'the name returns to the entrance')
    if (!mobile) {
      await page.keyboard.press('h')
      assert.ok(await page.isHidden('header'))
      assert.ok(await page.isVisible('#view'))
      await page.keyboard.press('h')
      assert.ok(await page.isVisible('header'))
      // A click on the road ahead walks there, still facing the same way.
      await page.evaluate(() => (location.hash = '#0,0.4,-215,1.62,180,6,0,-1,explore'))
      await rest((p) => p.z === -215, 'a link opens at once')
      const { x, z, yaw } = await pose()
      await page.mouse.click(720, 640)
      await rest((p) => p.z > z + 3 && p.y === 1.62 && p.air === 0, 'a click walks')
      const there = await pose()
      assert.ok(there.yaw === yaw && Math.abs(there.x - x) < 6 && walkable(there.x, there.z))
      // The sky leads nowhere.
      await page.evaluate(() => (location.hash = '#0,0.4,-215,1.62,180,6,0,-1,explore'))
      await rest((p) => p.z === -215, 'a link opens at once')
      await page.mouse.click(720, 120)
      await page.waitForTimeout(300)
      assert.deepEqual(await pose(), { x, z, yaw, y: 1.62, pitch: 6, air: 0 })
    }
    // Links made before the map became the scene.
    for (const [hash, check] of [
      ['0,70,94,29,-37,-11,1,-1,map&map=18,103,2,-1&build=x', (p) => p.air === 1 && p.y > 300],
      ['0,70,94,29,-37,-11,1,-1,explore&notes=1', (p) => p.x === 70 && p.y === 29],
      ['1,3,9.075,1.62,104,13,0,-1,explore&opacity=55', (p) => p.x === 3 && p.y === 1.62],
    ]) {
      await page.evaluate((h) => (location.hash = '#' + h), hash)
      await rest(check, hash)
    }
    assert.equal(await title(), 'Rue des Boutiques')
    console.log(name, 'movement passed')
  }

  async function browse() {
    await click('#archiveBtn')
    await page.waitForFunction(() => document.querySelector('.tile img')?.naturalWidth > 0)
    await shot('archive')
    // One endless wall.
    const tiles = page.locator('.tile')
    // Asked for outside the page, which only uses addresses with a content mark.
    const answer = await page.request.get(new URL('data/sources.json', url).href)
    const listed = (await answer.json()).filter((s) => s.thumb && s.type !== 'material')
    const all = listed.map((s) => s.id)
    // Whoever looks at a picture sees a link to the page it came from.
    const sourced = async (selector, id) => {
      const a = page.locator(selector).first()
      assert.equal(await a.getAttribute('href'), listed.find((s) => s.id === id).link, id)
      const box = await a.boundingBox()
      const { width, height } = page.viewportSize()
      assert.ok(box?.height > 8 && box.x >= 0 && box.y >= 0, id + ' source')
      assert.ok(box.x + box.width <= width && box.y + box.height <= height, id + ' source')
    }
    for (let i = 0; i < 80 && (await tiles.count()) < all.length; i++) {
      await page.evaluate(() => document.getElementById('archive').scrollTo(0, 1e7))
      await page.waitForTimeout(50)
    }
    assert.equal(await tiles.count(), all.length)
    assert.ok(all.length >= 700)
    const { over, outside } = await page.evaluate(() => {
      const root = document.getElementById('archive')
      return {
        over: root.scrollWidth - root.clientWidth,
        outside: [...document.querySelectorAll('.tile')].filter(
          (t) => t.getBoundingClientRect().right > innerWidth + 1,
        ).length,
      }
    })
    assert.deepEqual([over, outside], [0, 0])
    assert.match(await page.innerText('#credits'), /Sources and credits.*OpenStreetMap/)
    // A photograph without a camera opens large, with its credit.
    const single = all.find((id) => !comparisonViews.some((m) => m.id === id))
    await click('.tile[data-photo="' + single + '"]')
    assert.ok(await page.isVisible('#lightbox img'))
    await sourced('#lightbox .credit a', single)
    await shot('photograph')
    await click('#closePhoto')
    // One with a camera opens straight into the comparison.
    await click('.tile[data-photo="A45530"]')
    await page.waitForSelector('#pair[data-photo="A45530"]')
    const start = comparisonViews.findIndex((m) => m.id === 'A45530')
    for (const m of [...comparisonViews.slice(start), ...comparisonViews.slice(0, start)]) {
      // The last name printed is the view that stopped the scene.
      process.stdout.write(m.id + ' ')
      if (m.id !== 'A45530') await click('#otherPlate')
      await page.waitForSelector('#pair[data-photo="' + m.id + '"]')
      await page.locator('#original').evaluate((img) => img.decode())
      await page.waitForFunction(() => document.getElementById('pairCredit').textContent)
      await sourced('#pairCredit a', m.id)
      const [close, photo, scene, footer] = await Promise.all(
        ['#closePair', '#frame', '#view', '#pair footer'].map((s) => page.locator(s).boundingBox()),
      )
      assert.equal(await page.getAttribute('#original', 'src'), photoPath(m))
      assert.deepEqual([photo.width, photo.height], [scene.width, scene.height], m.id)
      assert.ok(mobile ? scene.y >= photo.y + photo.height : scene.x >= photo.x + photo.width)
      assert.ok(photo.y >= close.y + close.height - 1 && scene.y + scene.height <= footer.y, m.id)
      assert.ok(footer.x >= 0 && footer.x + footer.width <= page.viewportSize().width)
    }
    await click('#otherPlate')
    await page.waitForSelector('#pair[data-photo="A45530"]')
    await shot('match')
    // Both sides share one zoom, which a link keeps.
    await click('#frame')
    await page.waitForSelector('body.enlarged')
    const crop = () => page.locator('#original').evaluate((e) => e.style.transform)
    const zoomed = await crop()
    assert.match(await reload(), /match=A45530&detail=A45530%2C2.5/)
    assert.equal(await crop(), zoomed)
    await click('#frame')
    await page.waitForSelector('body:not(.enlarged)')
    // Going there keeps the photographer's spot, height, direction and lens.
    const { width, height } = page.viewportSize()
    for (const m of comparisonViews) {
      const { view, fov } = departure(m, width / height)
      await page.evaluate((id) => (location.hash = '#0,0,94,29,0,0,1,-1,comparisons&match=' + id), m.id)
      await page.waitForSelector('#pair[data-photo="' + m.id + '"]')
      await click('#fromHere')
      assert.ok(await page.isHidden('#pair'))
      const at = await pose()
      for (const k of ['x', 'z', 'y', 'pitch'])
        assert.ok(Math.abs(at[k] - view[k]) < 0.01, m.id + ' ' + k)
      const link = await page.evaluate(() => location.hash)
      assert.ok(
        Math.abs(Number(link.match(/fov=([\d.]+)/)?.[1]) - fov) < 0.01,
        m.id + ' lens in ' + link,
      )
    }
    // Coming down from the highest one starts there, without a jump.
    await page.evaluate(() => (location.hash = '#0,0,94,29,0,0,1,-1,comparisons&match=A-144_0025'))
    await page.waitForSelector('#pair[data-photo="A-144_0025"]')
    await click('#fromHere')
    const top = await pose()
    await page.evaluate(() =>
      document.getElementById('view').dispatchEvent(new WheelEvent('wheel', { deltaY: 1 })),
    )
    const next = await pose()
    assert.ok(Math.hypot(next.x - top.x, next.z - top.z) < 40 && Math.abs(next.y - top.y) < 40)
    await page.evaluate(() => (location.hash = '#0,70,94,29,-37,-11,1,-1,explore'))
    // Closing goes back to where the photograph was opened.
    await click('#archiveBtn')
    await page.waitForSelector('.tile')
    await click('.tile >> nth=0')
    await page.waitForSelector('#pair:not([hidden])')
    await click('#closePair')
    assert.ok(await page.isVisible('#archive'))
    // The former comparison page and its close-ups.
    await page.evaluate(
      () => (location.hash = '#0,70,94,29,-37,-11,1,-1,comparisons&detail=751,5,0.627,0.402'),
    )
    await page.waitForSelector('#pair[data-photo="751"]')
    await page.waitForSelector('body.enlarged')
    await page.evaluate(() => (location.hash = '#0,70,94,29,-37,-11,1,-1,archive&tab=2&page=3&q=PLUMET'))
    await page.waitForSelector('#archive:not([hidden])')
    assert.ok(await page.isHidden('#pair'))
  }
}
try {
  console.log('Checking', url)
  const options = process.argv.slice(2).filter((x) => !['--live', '--quick'].includes(x))
  assert.ok(
    options.length <= 1 &&
      (!options.length || ['--desktop', '--touch', '--tour', '--archive'].includes(options[0])),
  )
  const [suite] = options
  const runs = []
  if (suite !== '--touch')
    runs.push([false, suite === '--tour' ? 'tour' : suite === '--archive' ? 'archive' : 'all'])
  if (!suite || suite === '--touch') runs.push([true])
  if (quick) await Promise.all(runs.map((r) => exercise(...r)))
  else for (const r of runs) await exercise(...r)
  assert.deepEqual(errors, [])
} catch (error) {
  for (const context of browser.contexts()) {
    for (const page of context.pages())
      await page.screenshot({ path: '.test/failure.jpg', timeout: 5000 }).catch(console.error)
  }
  throw error
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
  if (server) await server.close()
}
