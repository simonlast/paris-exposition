import { chromium } from 'playwright'
import { preview } from 'vite'
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { comparisonViews, findMatch, photoPath, strolling } from '../src/archive/matches.ts'
import { groundHeight, walkable } from '../src/world/model.ts'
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
const browser = await chromium.launch({
  ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
  args: ['--enable-unsafe-swiftshader'],
})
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

/** Has the page draw on a recorder of camera poses in place of the 3D scene. */
async function standIn(page) {
  await page.route(/\/world-[^/]*\.js/, async (r) => {
    // The bundler names the exports, and wraps them once another page shares the file.
    const names = /export\s*\{([^{}]*)\}\s*;?\s*$/.exec(await (await r.fetch()).text())?.[1] ?? 'world'
    const as = names.split(',').map((n) =>
      n
        .trim()
        .split(/\s+as\s+/)
        .at(-1),
    )
    // It counts its frames, and asks for some more while it draws, as pictures on their way do.
    const body = `window.drawn = window.wanted = 0
const paint = document.getElementById('view').getContext('2d')
// Like the renderer it puts its picture on the page once the page's own work is done.
let markers
// Just enough of a camera for the photographs' circles to find their places.
const camera = (view, fov) => {
  const [a, b] = [-view.yaw, view.pitch].map((v) => v * Math.PI / 180)
  const [s, c, p, q] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b)]
  const [x, y, z] = [view.x, view.y + (window.under ?? 0), view.z]
  const rows = [[c, 0, -s], [s * p, q, c * p], [s * q, -p, c * q]]
  const f = 1 / Math.tan(fov * Math.PI / 360)
  const of = (elements) => ({ elements })
  return {
    position: { x, y, z },
    matrixWorld: of([...rows[0], 0, ...rows[1], 0, ...rows[2], 0, x, y, z, 1]),
    matrixWorldInverse: of([0, 1, 2].flatMap((i) => [...rows.map((r) => r[i]), 0])
      .concat(rows.map((r) => -(r[0] * x + r[1] * y + r[2] * z)), 1)),
    projectionMatrix: of([f * innerHeight / innerWidth, 0, 0, 0, 0, f, 0, 0, 0, 0, -1, -1, 0, 0, -0.2, 0]),
  }
}
const draw = (view, time, lens, crop, fov) => {
  markers?.(camera(view, fov ?? (innerWidth < innerHeight ? 70 : 55)))
  window.clock = time
  window.poses?.push([view.y, view.yaw, view.pitch, fov ?? (innerWidth < innerHeight ? 70 : 55)])
  paint.clearRect(0, 0, 9999, 9999)
  Promise.resolve().then(() => { paint.fillStyle = '#9ab'; paint.fillRect(0, 0, 9999, 9999) })
  window.drawn++; if (window.wanted-- > 0) dispatchEvent(new Event('picture')) }
const world = async (canvas, place) => (markers = place, Object.assign(draw, { expect() {}, push() {}, still() {},
  // As the renderer has it where the card takes several turns for a picture (src/app/moved.ts).
  turns: () => window.every, turning: () => window.part > 0,
  step(view, time, now, fov, every, news, full, handed) {
    window.steps.push([view.x, view.z])
    if (full) return window.fulls++, false
    const drew = news && !window.part
    window.part = drew ? every - 1 : Math.max(0, (window.part ?? 0) - 1)
    if (drew) window.drawn++
    setTimeout(() => handed(drew))
    return drew
  },
  part: () => 1, idle: () => new Promise((done) => setTimeout(done, window.busy ?? 0)), pause: (on) => window.pauses?.push(on), clear: () => true, foresee: async () => {}, shown: () => true, sharp: () => window.sharp !== false, finished: () => window.whole !== false, resting: () => true, calm: () => true, tune: async (look) => { window.tuned = look }, rests: () => undefined })); Object.assign(world, { world })
export { ${as.map((n) => `world as ${n}`).join(', ')} }`
    await r.fulfill({ contentType: 'text/javascript', body })
  })
}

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
  page.setDefaultTimeout(process.env.CI ? 300000 : 45000)
  if (quick) await standIn(page)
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
  const asked = []
  const name = mobile ? 'touch' : 'desktop'
  console.log(name, part, 'starting')
  const click = (selector) => (mobile ? page.tap(selector) : page.click(selector))
  const title = () => page.textContent('#title')
  // The next comparison has no button, only the arrow keys.
  const other = (by) => page.keyboard.press(by > 0 ? 'ArrowRight' : 'ArrowLeft')
  const shot = (stage) => page.screenshot({ path: '.test/' + name + '-' + stage + '.jpg', quality: 90 })
  const ready = async () => {
    await page.waitForSelector('#load[hidden]', { state: 'attached' })
    // A plain visit opens on pictures of the view all round, and walks once the scene is there.
    await page.waitForSelector('#outlook', { state: 'detached' })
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
  await writeNotes()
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
  if (!['archive', 'notes'].includes(part)) await move()
  if (part === 'all' && !mobile) await tunes()
  if (part !== 'tour') {
    if (part !== 'notes') await browse()
    await readNotes()
  }
  await page.close()
  console.log(name, part, 'passed')

  // Two notes that exist only here, one about a photograph without a comparison.
  async function writeNotes() {
    const long = 'The garden is as full as in the photograph. '.repeat(60)
    const written = {
      A45530: {
        sections: [
          { title: 'What it shows', text: 'One.\n\nTwo, see [the page](https://example.org/a).' },
          { title: 'What we changed', text: long + '\n\nThe lamp follows [[A47154]], not [[A47231S]].' },
        ],
        scores: [{ name: 'Match', now: 6.5, expected: 7.5, why: 'New trees.' }],
        history: [{ release: '28', text: 'First try.' }],
      },
      A47154: { sections: [], mentionedBy: [{ id: 'A45530', text: 'The lamp follows [[A47154]].' }] },
    }
    await page.route(/\/data\/sources\.json/, async (r) => {
      const response = await r.fetch()
      const all = await response.json()
      for (const s of all) s.notes = written[s.id] && '0123456789'
      await r.fulfill({ response, json: all })
    })
    await page.route(/\/data\/notes\//, (r) => {
      asked.push(r.request().url())
      return r.fulfill({ json: written[/([^/]+)\.json/.exec(r.request().url())[1]] })
    })
  }
  async function readNotes() {
    const at = (id) => page.waitForSelector('#pair[data-photo="' + id + '"]')
    const top = () => page.locator('#notes').evaluate((n) => n.scrollTop)
    await page.evaluate(() => (location.hash = '#0,0,94,29,0,0,1,-1,comparisons&match=A45530'))
    await at('A45530')
    // Closed at first, and nothing is fetched before someone asks.
    await page.waitForSelector('#openNotes')
    assert.ok(await page.isHidden('#notes'))
    assert.deepEqual(asked, [])
    await click('#openNotes')
    await page.waitForSelector('#notes .mention')
    const text = await page.innerText('#notes')
    assert.match(
      text,
      /What it shows[^]*Two, see the page\.[^]*Match 6\.5, expected 7\.5[^]*Release 28\. First/,
    )
    const box = async (s) => (await page.locator(s).boundingBox()) ?? assert.fail(s)
    const [panel, photo, scene, footer, control, close] = await Promise.all(
      ['#notes', '#frame', '#view', '#pair footer', '#openNotes', '#closePair'].map(box),
    )
    const apart = (a, b) =>
      a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y
    for (const other of [photo, scene, footer])
      assert.ok(apart(panel, other), JSON.stringify([panel, other]))
    assert.ok(photo.width > 150 && panel.height > 250)
    // Its control stands at the top right, next to the cross.
    for (const other of [panel, photo, scene, footer, close]) assert.ok(apart(control, other), 'control')
    assert.ok(control.y === close.y && close.x - control.x - control.width < 10)
    await shot('notes')
    // A mention opens the other photograph. Going back returns to the same line.
    const link = '#notes .mention[data-photo="A47154"]'
    await page.locator(link).scrollIntoViewIfNeeded()
    const line = await top()
    assert.ok(line > 0)
    await click(link)
    await at('A47154')
    await page.waitForSelector('#notes .mention[data-photo="A45530"]')
    assert.match(await page.innerText('#notes'), /The lamp follows this photograph\./)
    assert.match(await address(page), /match=A47154&notes=1/)
    await page.goBack()
    await at('A45530')
    await page.waitForSelector(link)
    assert.ok(Math.abs((await top()) - line) < 2, 'same line')
    await click(link)
    await at('A47154')
    await page.goBack()
    await at('A45530')
    await page.waitForSelector(link)
    // One without a comparison opens over it, and both ways out lead back.
    for (const leave of [() => click('#closePhoto'), () => page.goBack()]) {
      await click('#notes .mention[data-photo="A47231S"]')
      await page.waitForSelector('#lightbox[open] img')
      await leave()
      await page.waitForSelector('#lightbox', { state: 'hidden' })
      await at('A45530')
      assert.ok(await page.isVisible(link))
    }
    await click('#openNotes')
    assert.ok(await page.isHidden('#notes'))
    // A photograph without notes has no control.
    await other(1)
    await other(1)
    await page.waitForSelector('#openNotes', { state: 'hidden' })
    // Closing a comparison leads back to its postcard, and that to the page it lay on.
    await click('#closePair')
    await click('#closePhoto')
    await page.waitForSelector('#pair', { state: 'hidden' })
  }

  // Every orb and every tile of the archive shows its photograph, also when the host
  // fails to answer at first.
  async function thumbnails() {
    const lost = 'thumbs/A48012.webp'
    let refused = 0
    await page.route('**/photos/' + lost + '*', (r) => (refused++ < 2 ? r.abort() : r.continue()))
    const before = errors.length
    const orbs = page.locator('.photo-orb')
    assert.equal(await orbs.count(), comparisonViews.filter((m) => m.orb !== false).length)
    await orbs.evaluateAll((all) => all.forEach((orb) => orb.onfocus()))
    const empty = (selector) =>
      page.evaluate(
        (s) =>
          [...document.querySelectorAll(s)]
            .filter((img) => !img.complete || !img.naturalWidth)
            .map((img) => img.getAttribute('src')),
        selector,
      )
    const full = async (selector) => {
      let left
      for (let i = 0; i < 150; i++) {
        left = await empty(selector)
        if (!left.length) return
        await page.waitForTimeout(100)
      }
      assert.fail(`${left.length} without a picture at ${selector}: ${left.slice(0, 5)}`)
    }
    await full('.orb-preview img')
    assert.equal(await page.locator('.orb-preview.ready').count(), await orbs.count())
    assert.equal(refused, 3, 'a lost photograph is asked for again')
    await page.unroute('**/photos/' + lost + '*')
    await click('#archiveBtn')
    await page.waitForSelector('.tile img')
    const listed = await (await page.request.get(url + 'data/sources.json')).json()
    const wall = listed.filter((s) => s.thumb && s.type !== 'material').length
    // Down to the end of the wall, and nothing in it waits for a scroll any more.
    for (let i = 0; i < 100 && (await page.locator('.tile').count()) < wall; i++) {
      await page.evaluate(() => document.querySelector('#credits').scrollIntoView())
      await page.waitForTimeout(100)
    }
    assert.equal(await page.locator('.tile').count(), wall)
    await page.evaluate(() =>
      document.querySelectorAll('.tile img').forEach((i) => (i.loading = 'eager')),
    )
    await full('.tile img')
    await click('#exploreBtn')
    // The two refusals were ours.
    errors.splice(before, errors.length, ...errors.slice(before).filter((e) => !/ERR_FAILED/.test(e)))
  }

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

  // Photographs hang over the ground one sees from above. A click there goes down all the same, and none
  // opens under a hand that rests while one rises.
  async function fromAbove() {
    const m = findMatch('A47195'),
      from = { x: m.x, z: 94 }
    await page.evaluate((under) => (window.under = under), groundHeight(from.x, from.z))
    const shown = () => page.evaluate(() => document.querySelectorAll('.photo-orb.on').length)
    await page.evaluate((h) => (location.hash = h), `#0,${from.x},${from.z},1.62,0,0,1,-1,explore`)
    await rest((p) => p.x === from.x && p.y === 1.62, 'on foot before the bridge')
    await page.waitForFunction(() => document.querySelector('.photo-orb.on'))
    await page.mouse.move(720, 450)
    await page.evaluate(() => {
      window.poses = []
      window.seen = []
      const look = () => {
        if (!window.seen) return
        const y = window.poses.at(-1)?.[0]
        if (y > 1.7) window.seen.push(document.querySelectorAll('.photo-orb.on').length)
        requestAnimationFrame(look)
      }
      look()
    })
    for (let i = 0; i < 4; i++) await page.mouse.wheel(0, process.platform === 'darwin' ? 200 : -200)
    await rest((p) => p.y > 12, 'rising before the bridge')
    const seen = await page.evaluate(() => {
      const all = window.seen
      window.seen = window.poses = undefined
      return all
    })
    assert.ok(seen.length > 3 && !seen.some(Boolean), 'no circle while rising: ' + seen)
    // The circle of this photograph would lie right in the middle.
    const high = 30
    const fall = high + groundHeight(from.x, from.z) - groundHeight(m.x, m.z) - 1.55
    const pitch = (-Math.atan2(fall, from.z - m.z) * 180) / Math.PI
    await page.evaluate(
      (h) => (location.hash = h),
      `#0,${from.x},${from.z},${high},0,${pitch},1,-1,explore`,
    )
    await rest((p) => p.y === high, 'above the bridge')
    await page.waitForTimeout(700)
    const size = page.viewportSize()
    await page.mouse.click(size.width / 2, size.height / 2)
    await rest((p) => p.y === 1.62 && p.z < from.z - 20, 'a click from above goes down to the bridge')
    assert.ok(!(await page.locator('.carded, .paired').count()), 'and opens no photograph')
    await page.waitForFunction(() => document.querySelector('.photo-orb.on'))
    assert.ok(await shown(), 'on foot they are back')
    await page.evaluate(() => (window.under = 0))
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
    if (!mobile) await thumbnails()
    if (!mobile && quick) await fromAbove()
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
    // A link leads there even when the place one left was just about to be written into the address.
    await page.evaluate(() => {
      location.hash = '#0,0,590,620,0,-62,1,-1,explore'
      dispatchEvent(new Event('pagehide'))
    })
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

  // The panel that turns the look: L opens it, and nothing is changed before somebody turns something.
  async function tunes() {
    assert.equal(await page.locator('#tuning').count(), 0, 'nothing of it is there before')
    await page.keyboard.press('l')
    await page.waitForSelector('#tuning', { state: 'visible' })
    await shot('look')
    if (!quick) return void (await page.keyboard.press('Escape'))
    const shows = (check, what) =>
      page.waitForFunction(check).catch(() => assert.fail(`the scene gets ${what}`))
    const field = (key) => page.locator(`#tuning [data-key=${key}] input[type=text]`)
    await shows(() => window.tuned === undefined, 'nothing at first')
    await field('hour').fill('18:15')
    await field('bloom').fill('0.4')
    await page.keyboard.press('Enter')
    await shows(() => tuned?.dials.hour === 18.25 && tuned.finish?.bloom === 0.4, 'both')
    assert.ok(await page.isVisible('#tuning p'), 'it says what does not follow the hour')
    // The keys walk on.
    const from = await pose()
    await page.keyboard.down('w')
    await page.waitForTimeout(400)
    await page.keyboard.up('w')
    assert.notDeepEqual(await pose(), from)
    await click('#tuning [data-do=before]')
    await shows(() => window.tuned === undefined, 'the fair as it is made')
    await click('#tuning [data-do=before]')
    await shows(() => tuned?.finish?.bloom === 0.4, 'the look again')
    await page.fill('#tuning form input', 'Mine')
    await page.keyboard.press('Enter')
    await click('#tuning [data-do=reset]')
    await shows(() => window.tuned === undefined, 'nothing after a reset')
    await page.getByRole('button', { name: 'Mine', exact: true }).click()
    await shows(() => tuned?.dials.hour === 18.25, 'the kept look')
    await page.getByRole('button', { name: 'Delete Mine' }).click()
    await page.locator('#tuning [data-key=bloom] button').dblclick()
    await shows(() => tuned && !tuned.finish, 'no bloom after a double click')
    await page.keyboard.press('Escape')
    assert.ok(await page.isHidden('#tuning'))
    // A link shows a look without the panel, and a plain visit shows none.
    const link = new URL(await address(page))
    const plain = link.href
    link.searchParams.set('look', 'hour:8,haze:3')
    for (const [to, check] of [
      [link.href, () => window.tuned?.dials.haze === 3 && tuned.dials.hour === 8],
      [plain, () => window.tuned === undefined],
    ]) {
      await page.goto('about:blank')
      await page.goto(to)
      await ready()
      await shows(check, to)
      assert.equal(await page.locator('#tuning:visible').count(), 0)
    }
    console.log(name, 'tuning passed')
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
    // The tour hardly covers the fair, and its text waits to be asked for.
    await click('#exploreBtn')
    await click('#tourBtn')
    await page.waitForSelector('#tour')
    assert.ok(await page.isHidden('#tourBtn'))
    const strip = await page.locator('#tour').boundingBox()
    assert.ok(strip.height < 90 && strip.x >= 0 && strip.x + strip.width <= page.viewportSize().width)
    assert.ok(await page.isHidden('#tourText'))
    await click('#tourRead')
    assert.ok(await page.isVisible('#tourText'))
    await click('#tourNext')
    await page.waitForFunction(() => /melnikov/i.test(document.querySelector('#tourText').textContent))
    // Its photographs open as postcards. Once it is quiet and one is elsewhere, only the small bar stays.
    await click('#tourPhotos button')
    await click('#closePhoto')
    await click('#listen')
    if (!mobile) {
      await page.keyboard.down('s')
      await page.waitForSelector('#tour', { state: 'detached' })
      await page.keyboard.up('s')
    } else await page.evaluate(() => (location.hash = '#0,0,94,1.62,0,0,1,-1,explore'))
    await page.waitForSelector('#tour', { state: 'detached' })
    await page.waitForSelector('#tourBtn')
    await click('#archiveBtn')
    // Until the fair can be drawn from behind a card, what was there stays, and is never black.
    if (quick) {
      await page.evaluate(() => {
        window.sharp = false
        location.hash += '&card=A45530'
      })
      await page.waitForSelector('#lastly:visible')
      const dot = () =>
        page
          .locator('#lastly')
          .evaluate((c) => [...c.getContext('2d').getImageData(9, 9, 1, 1).data].join())
      assert.equal(await dot(), '153,170,187,255')
      assert.ok(await page.isHidden('#lightbox.live'))
      await page.evaluate(() => (window.sharp = true))
      await page.waitForSelector('#lightbox.live')
      await page.waitForSelector('#lastly', { state: 'hidden' })
      await click('#closePhoto')
      await click('#archiveBtn')
      await page.evaluate(() => (window.sharp = false))
      await click('.tile[data-photo="A45530"]')
      await page.waitForFunction(() => location.hash.includes('card=A45530'))
      await page.waitForTimeout(900)
      assert.ok(await page.isVisible('#archive'), 'the wall stays behind it')
      await page.evaluate(() => (window.sharp = true))
      await page.waitForSelector('#archive', { state: 'hidden' })
      await click('#closePhoto')
      assert.ok(await page.isVisible('#archive'))
    }
    // Behind one with a camera stands the fair. Its corner is up from the start, and one steps in there.
    await click('.tile[data-photo="A45530"]')
    await page.waitForSelector('#lightbox.curling')
    await page.waitForSelector('#lightbox.live')
    await sourced('#lightbox .credit a', 'A45530')
    assert.match(await address(page), /archive&card=A45530/)
    if (quick) await page.evaluate(() => (window.poses = []))
    await click('#stepIn')
    await page.waitForSelector('#lightbox', { state: 'hidden' })
    if (quick) {
      // Every picture on the way follows the last one closely, and so do those after its end.
      await page.waitForTimeout(400)
      const poses = await page.evaluate(() => window.poses)
      const turned = Math.max(...poses.map((p) => Math.abs(p[3] - poses[0][3])))
      assert.ok(turned > 3, 'the lens widens on the way')
      const tail = poses.slice(-6)
      for (const p of tail) assert.deepEqual(p, tail[0], 'it rests where the way ended')
      const last = poses.findIndex((p) => p.every((n, i) => n === tail[0][i]))
      const off = poses[last - 1].map((n, i) => Math.abs(n - tail[0][i]))
      assert.ok(Math.max(...off) < 0.5, `no leap at its end, not ${off}`)
    }
    const inside = await pose()
    const spot = strolling(findMatch('A45530'), mobile ? 70 : 55, () => true)
    assert.ok(Math.hypot(inside.x - spot.x, inside.z - spot.z) < 0.01, 'inside the photograph')
    assert.ok(Math.abs(inside.pitch - spot.pitch) < 0.01, 'as one walks there')
    assert.equal(inside.y, 1.62, 'at eye level')
    assert.doesNotMatch(await address(page), /fov=/, 'with the usual lens')
    // Back returns to the card that was stepped into.
    await page.waitForFunction(() => !location.hash.includes('card='))
    await page.goBack()
    await page.waitForSelector('#lightbox[open]')
    await click('#closePhoto')
    await click('#archiveBtn')
    await click('.tile[data-photo="A45530"]')
    await click('#comparePhoto')
    await page.waitForSelector('#pair[data-photo="A45530"]')
    const start = comparisonViews.findIndex((m) => m.id === 'A45530')
    for (const m of [...comparisonViews.slice(start), ...comparisonViews.slice(0, start)]) {
      // The last name printed is the view that stopped the scene.
      process.stdout.write(m.id + ' ')
      if (m.id !== 'A45530') await other(1)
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
    await other(1)
    await page.waitForSelector('#pair[data-photo="A45530"]')
    await shot('match')
    // A comparison is drawn once, and as often as the scene still asks while it draws.
    if (quick) {
      await page.evaluate(() => {
        window.drawn = 0
        window.wanted = 5
        dispatchEvent(new Event('picture'))
      })
      await page.waitForFunction(() => window.drawn >= 6)
      await page.waitForTimeout(200)
      assert.equal(await page.evaluate(() => window.drawn), 6)
      // The address names the photograph even while its pieces are still arriving.
      await page.evaluate(() => {
        window.wanted = Infinity
        dispatchEvent(new Event('picture'))
      })
      await other(1)
      const next = await page.locator('#pair').getAttribute('data-photo')
      await page.waitForFunction((id) => location.hash.includes('match=' + id), next, { timeout: 3000 })
      await page.evaluate(() => (window.wanted = 0))
      await other(-1)
      await page.waitForSelector('#pair[data-photo="A45530"]')
    }
    // Both sides share one zoom, which a link keeps.
    await page.waitForSelector('body:not(.unready)')
    await page.waitForTimeout(200)
    await click('#frame')
    await page.waitForSelector('body.enlarged')
    const crop = () => page.locator('#original').evaluate((e) => e.style.transform)
    const zoomed = await crop()
    // The last whole picture stands before the scene until that is drawn whole at its new size.
    const holds = (is) =>
      page.waitForFunction((is) => (document.querySelector('#held.holds') ? is : !is), is, {
        timeout: 3000,
      })
    await holds(false)
    await page.evaluate(() => (window.whole = false))
    const box = await page.locator('#view').boundingBox()
    await page
      .locator('#view')
      .evaluate(
        (e, [x, y]) =>
          e.dispatchEvent(
            new WheelEvent('wheel', { deltaY: -100, clientX: x, clientY: y, cancelable: true }),
          ),
        [box.x + box.width / 3, box.y + box.height / 3],
      )
    await holds(true)
    assert.deepEqual(await page.locator('#held').boundingBox(), box)
    const shift = (s) =>
      page
        .locator(s)
        .evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).toFloat64Array().join())
    // The whole picture and the part drawn last, neither of them empty.
    assert.deepEqual(
      await page
        .locator('#held canvas:visible')
        .evaluateAll((all) =>
          all.map((c) => [...c.getContext('2d').getImageData(9, 9, 1, 1).data].join()),
        ),
      ['153,170,187,255', '153,170,187,255'],
    )
    // It moves with the photograph, the whole of it and the part that was drawn last.
    const [whole, photo] = (
      await Promise.all(['#held canvas:visible >> nth=0', '#original'].map(shift))
    ).map((s) => s.split(',').map(Number))
    whole.forEach((n, i) => assert.ok(Math.abs(n - photo[i]) < 0.6, [whole, photo].join(' ')))
    await page.waitForTimeout(400)
    await holds(true)
    await page.evaluate(() => {
      window.whole = true
      dispatchEvent(new Event('picture'))
    })
    await holds(false)
    await click('#frame')
    await click('#frame')
    await holds(false)
    assert.match(await reload(), /match=A45530&detail=A45530%2C2.5/)
    assert.equal(await crop(), zoomed)
    await click('#frame')
    await page.waitForSelector('body:not(.enlarged)')
    // Coming down from the highest one starts there, without a jump.
    await page.evaluate(() => (location.hash = '#0,0,94,29,0,0,1,-1,comparisons&match=A-144_0025'))
    await page.waitForSelector('#pair[data-photo="A-144_0025"]')
    await click('#closePair')
    await click('#closePhoto')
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
    await click('#comparePhoto')
    await page.waitForSelector('#pair:not([hidden])')
    await click('#closePair')
    await page.waitForSelector('#lightbox[open]')
    await click('#closePhoto')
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
/** Nothing is drawn while another tab or window is the active one, and then it goes on from there. */
async function lookAway() {
  const page = await browser.newPage({ viewport: { width: 900, height: 600 } })
  await standIn(page)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    // As in a visitor's browser. A page that a test drives goes on whoever looks.
    Object.defineProperty(navigator, 'webdriver', { get: () => false })
    window.active = true
    window.pauses = []
    document.hasFocus = () => window.active
  })
  const turn = (active) =>
    page.evaluate((active) => {
      window.active = active
      dispatchEvent(new Event(active ? 'focus' : 'blur'))
    }, active)
  const now = () =>
    page.evaluate(() => {
      const paint = document.getElementById('view').getContext('2d')
      const { drawn, clock, pauses } = window
      return { drawn, clock, pauses, dot: [...paint.getImageData(5, 5, 1, 1).data], at: location.hash }
    })
  // Whoever leaves while it opens finds it open, and waiting.
  await page.goto(url + '#0,0.4,-220,1.62,180,6,0,-1,explore', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.active)
  await turn(false)
  await page.waitForSelector('#poster.ready', { state: 'attached' })
  await page.waitForTimeout(200)
  const opened = await now()
  assert.deepEqual(opened.pauses, [true])
  await page.waitForTimeout(500)
  assert.equal((await now()).drawn, opened.drawn, 'nothing is drawn behind another window')
  await turn(true)
  await page.keyboard.down('w')
  await page.waitForTimeout(600)
  const walking = await now()
  assert.ok(walking.drawn > opened.drawn + 5, 'it goes on')
  await turn(false)
  await page.waitForTimeout(100)
  const left = await now()
  await page.waitForTimeout(1500)
  const later = await now()
  assert.equal(later.drawn, left.drawn, 'nothing is drawn while nobody looks')
  assert.deepEqual(later.dot, [153, 170, 187, 255], 'the last picture stays')
  // Another size empties the canvas, so it is drawn for as long as that takes.
  await page.setViewportSize({ width: 700, height: 500 })
  await page.waitForTimeout(1500)
  const resized = await now()
  assert.ok(resized.drawn > later.drawn)
  assert.deepEqual(resized.dot, [153, 170, 187, 255], 'a window of another size keeps its picture')
  await page.waitForTimeout(500)
  assert.equal((await now()).drawn, resized.drawn, 'then it rests again')
  // Back and forth quickly, it still draws one picture a turn. Held keys were let go.
  for (let i = 0; i < 10; i++) {
    await turn(false)
    await page.waitForTimeout(5)
    await turn(true)
  }
  await page.evaluate(() => (window.wanted = 1e9))
  const [turns, drawn] = await page.evaluate(async () => {
    const before = window.drawn
    let turns = 0
    while (turns < 30) await new Promise((next) => requestAnimationFrame(() => next(turns++)))
    return [turns, window.drawn - before]
  })
  assert.ok(drawn <= turns + 2, `one picture a turn, not ${drawn} in ${turns}`)
  const back = await now()
  assert.equal(back.at, resized.at, 'nobody walks on by themselves')
  // 1.5 s, 0.5 s and 0.5 s without a look are no time for clouds and leaves.
  const passed = back.clock - left.clock
  const spent = (await page.evaluate(() => performance.now())) - left.clock
  assert.ok(
    passed < spent - 2000,
    `the clock stood still, ${Math.round(passed)} of ${Math.round(spent)} ms`,
  )
  await page.close()
  console.log('pausing passed')
}
/** Where the card takes two turns of the screen for a picture, each turn shows where one is by then. */
async function between() {
  const page = await browser.newPage({ viewport: { width: 900, height: 600 } })
  await standIn(page)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => ((window.steps = []), (window.fulls = 0)))
  await page.goto(url + '#0,0.4,-220,1.62,180,6,0,-1,explore')
  await page.waitForSelector('#poster.gone', { state: 'attached' })
  await page.evaluate(() => (window.every = 2))
  await page.keyboard.down('w')
  await page.waitForTimeout(300)
  const [steps, drawn] = await page.evaluate(async () => {
    const [from, before] = [window.steps.length, window.drawn]
    for (let i = 0; i < 40; i++) await new Promise((next) => requestAnimationFrame(next))
    return [window.steps.slice(from), window.drawn - before]
  })
  // The card is behind. Then no new part goes to it, but what one sees goes on.
  const slow = await page.evaluate(async () => {
    window.busy = 60
    const [from, fulls] = [window.steps.length, window.fulls]
    for (let i = 0; i < 40; i++) await new Promise((next) => requestAnimationFrame(next))
    window.busy = 0
    return { turns: window.steps.length - from, fulls: window.fulls - fulls }
  })
  await page.keyboard.up('w')
  assert.ok(slow.fulls > 5, `it was behind in ${slow.fulls} turns`)
  assert.ok(slow.turns >= 38, `something new at each of 40 turns, not ${slow.turns}`)
  assert.ok(steps.length >= 38, `something new at each of 40 turns, not ${steps.length}`)
  assert.ok(Math.abs(drawn - steps.length / 2) <= 2, `half of ${steps.length} are drawn, not ${drawn}`)
  const stood = steps.filter(([x, z], i) => i && x === steps[i - 1][0] && z === steps[i - 1][1])
  assert.ok(stood.length <= 2, `${stood.length} turns showed no step`)
  // For whoever stands still, leaves and fountains go on with as many pictures as while one walks (src/renderer/calm.ts).
  await page.waitForTimeout(1500)
  const stirred = await page.evaluate(async () => {
    const before = window.drawn
    for (let i = 0; i < 60; i++) await new Promise((next) => requestAnimationFrame(next))
    return window.drawn - before
  })
  assert.ok(
    Math.abs(stirred - 30) <= 2,
    `standing, half of 60 turns brings a picture too, not ${stirred}`,
  )
  // Who wants no motion gets none, and nothing is left on its way.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForTimeout(500)
  const now = () => page.evaluate(() => [window.drawn, window.part])
  const rested = await now()
  await page.waitForTimeout(300)
  assert.deepEqual(await now(), [rested[0], 0])
  await page.emulateMedia({ reducedMotion: null })
  // And it goes on the usual way.
  await page.evaluate(() => (window.every = undefined))
  await page.keyboard.down('w')
  await page.waitForTimeout(300)
  await page.keyboard.up('w')
  assert.ok((await page.evaluate(() => window.drawn)) > rested[0] + 5)
  await page.close()
  console.log('pictures moved in between passed')
}
try {
  console.log('Checking', url)
  const options = process.argv.slice(2).filter((x) => !['--live', '--quick'].includes(x))
  assert.ok(
    options.length <= 1 &&
      (!options.length ||
        ['--desktop', '--touch', '--tour', '--archive', '--notes'].includes(options[0])),
  )
  const [suite] = options
  const runs = []
  const part = ['--tour', '--archive', '--notes'].includes(suite) ? suite.slice(2) : 'all'
  if (suite !== '--touch') runs.push([false, part])
  if (!suite || suite === '--touch') runs.push([true])
  // Its pages differ on a phone, so this part runs on both.
  if (part === 'notes') runs.push([true, part])
  if (quick && !suite) {
    await lookAway()
    await between()
  }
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
