import '@fontsource-variable/cormorant-garamond/index.css'
import '@fontsource-variable/dm-sans/index.css'
import './style.css'
import { outlook } from '../loading/outlook'
import { again } from '../loading/arrive.ts'
import { keepAsking } from '../loading/pictures'
import { archive } from '../archive/archive'
import { noWebGPU } from '../marquetry/support.ts'
import { goOld } from '../renderer/cutting'
import { probe } from '../renderer/profiling.ts'
import { inTime, waiting } from './ahead.ts'
import { startsAgain, treadsLightly } from './fallen.ts'
import { keepLog } from './logbook.ts'
import { bookmark, parseBookmark } from './bookmark'
import { bindKeys, drag, lift, stick } from './controls'
import {
  ascend,
  climb,
  confine,
  entrance,
  flight,
  landing,
  level,
  look,
  lowest,
  mapHeight,
  move,
  overWater,
  pace,
  rise,
  sink,
  standing,
  summit,
  type Flight,
} from './flight'
import { el } from '../archive/icons'
import { departure, findMatch, photoPath, type Match } from '../archive/matches'
import {
  approach,
  dist,
  flightFloor,
  places,
  rad,
  stops,
  walkable,
  walkingEye,
  walkStep,
  type Place,
  type View,
} from '../world/model'
import { pair } from '../archive/pair'
import { photoOrbs } from '../archive/photoOrbs'
import { shell } from './shell'
import { createStride } from './stride'

declare global {
  /** Tells the head of the page (tools/startsWith.mjs) that the entrance hangs in pictures, or that none are to come. */
  var hung: (() => void) | undefined
}

// Before anybody asks for a card, and before the page takes the computer for a smaller one.
const log = keepLog(
  () =>
    `${canvas.width}x${canvas.height} at ${[view.x, view.y, view.z].map((n) => n.toFixed(1)).join(',')}, looks ${Math.round(view.yaw)}`,
)
if (treadsLightly()) log.event('asks for less, as the card has stopped in the last hour')
const stride = createStride()
el('app').innerHTML = shell
const canvas = el<HTMLCanvasElement>('view')
let view: View = { ...entrance },
  index = 0,
  site: Place | undefined,
  screen = 'explore',
  dirty = true
let matched: Match | undefined
let draw: Awaited<ReturnType<typeof import('./world').world>> | undefined
const keys = new Set<string>()
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max))

// Everything in the scene is one continuous movement. A flight follows a
// planned path, and a scroll eases towards a height.
let flying: (Flight & { time: number }) | undefined
let saved = 0
let height: number | undefined
let before: { view: View; screen: string } | undefined
// The lens of the photograph just stepped out of. It holds while looking around
// and widens to the usual view with the first movement.
let zoom: number | undefined,
  widening = false
const usual = () => (canvas.clientWidth < canvas.clientHeight ? 70 : 55)

// The poster hangs in front until the scene is ready and someone clicks it. A link to a view opens
// that view by itself. One to a photograph or the archive shows that at once, as neither needs the scene.
const poster = el('poster')
let ready = false,
  called = !!location.hash
function enter() {
  called = true
  uncover()
}
function uncover() {
  const away = called && (ready || !!matched || screen === 'archive')
  if (away === poster.classList.contains('gone')) return
  poster.classList.toggle('gone', away)
  if (!away) return
  document.querySelector('meta[name=theme-color]')!.setAttribute('content', '#161514')
  document.body.style.background = ''
  if (document.activeElement === poster) poster.blur()
}

function halt() {
  flying = height = undefined
}
function settle() {
  halt()
  if (standing(view)) view.y = walkingEye
  stride.stop()
  dirty = true
  nearest()
}
function fly(to: View) {
  if (matched) leavePair()
  change('explore')
  halt()
  stride.stop()
  widening = true
  draw?.expect(to)
  if (reduceMotion.matches) {
    view = { ...to }
    zoom = undefined
    settle()
  } else {
    flying = { ...flight(view, to), time: 0 }
    dirty = true
  }
  tabs()
}
const high = () => (flying ? flying.to.y : (height ?? view.y)) > 260
function tabs() {
  const page = screen === 'archive' ? screen : 'explore'
  if (document.body.dataset.page === page) return
  document.body.dataset.page = page
  for (const n of ['explore', 'archive']) el(n + 'Btn').setAttribute('aria-pressed', String(page === n))
}
function change(name: string) {
  screen = name
  keys.clear()
  stride.stop()
  document.body.classList.remove('immersive')
  el('explore').hidden = name !== 'explore'
  el('archive').hidden = name !== 'archive'
  canvas.hidden = name !== 'explore'
  if (name === 'archive') wall.open()
  tabs()
  uncover()
  dirty = true
  remember()
}

// Name the nearest place for screen readers. Nothing is drawn on the scene.
function describe() {
  const name = site ? site.name : high() ? 'The whole exhibition' : stops[index].name
  if (el('title').textContent !== name) el('title').textContent = name
}
function nearest() {
  if (!site || dist(site, view) > Math.max(site.w, site.d) / 2 + 36) {
    site = undefined
    index =
      Math.abs(view.x) < 21 && Math.abs(view.z) < 72
        ? view.z > 0
          ? 0
          : 1
        : stops.reduce((a, s, i) => (dist(s, view) < dist(stops[a], view) ? i : a), 0)
  }
  describe()
}

// Someone may open this photograph next.
let resting = 0
function foresee(m: Match, others: Match[] = [], guess = false) {
  for (const one of [m, ...others]) new Image().src = photoPath(one)
  void draw?.foresee(m, guess)
}
const viewOf = (m: Match): View => ({ x: m.x, z: m.z, y: m.y, yaw: m.yaw, pitch: m.pitch })
// A pointer that only passes by asks for nothing.
document.addEventListener('pointerover', (e) => {
  clearTimeout(resting)
  const over = e.target instanceof Element && e.target.closest<HTMLElement>('.photo-orb, .tile')
  const m = over && findMatch(over.dataset.photo ?? null)
  if (m) resting = window.setTimeout(() => foresee(m), 120)
})
const wall = archive(align, (p) => {
  site = p
  fly({ ...approach(p), y: walkingEye })
  describe()
})
const plates = pair(canvas, {
  changed: () => (dirty = true),
  enter: () => leavePair(),
  close: closePair,
  follow,
})
function align(m: Match) {
  // Closing returns to wherever the photograph was opened.
  if (!matched) before = { view: flying ? { ...flying.to } : { ...view }, screen }
  halt()
  change('explore')
  matched = m
  index = m.stop
  // Some plots have two buildings. Name the one nearer to the camera.
  site = places
    .filter((p) => p.ref === m.ref)
    .sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))[0]
  view = viewOf(m)
  plates.show(m)
  showing = 0
  // Its shapes and its light set out before the photograph is on the page.
  foresee(m)
  uncover()
  describe()
  remember()
}
// Notes name other photographs. Going back returns to the same line.
function follow(id: string) {
  save()
  history.replaceState({ ...history.state, read: plates.reader.read() }, '')
  const m = findMatch(id)
  if (!m) {
    wall.view(id)
    history.pushState({ ...history.state, photo: id }, '')
    return
  }
  history.pushState({ followed: true }, '')
  align(m)
  save()
}
window.addEventListener('popstate', () => {
  const id = history.state?.photo
  if (id) wall.view(id)
  else wall.close()
})
el('lightbox').addEventListener('close', () => {
  if (history.state?.photo) history.back()
})
// Step out of the photograph and into the scene at the same spot.
function leavePair() {
  if (!matched) return
  const { view: spot, fov } = departure(matched, innerWidth / innerHeight)
  view = spot
  zoom = fov
  widening = false
  matched = undefined
  uncover()
  plates.hide()
  tabs()
}
function closePair() {
  if (!matched) return
  leavePair()
  if (!before) return
  view = { ...before.view }
  zoom = undefined
  change(before.screen)
  settle()
}
el('previousPlate').onclick = () => align(plates.step(-1))
el('otherPlate').onclick = () => align(plates.step(1))

const sight = (p: { x: number; y: number }) =>
  [
    view,
    (p.x / canvas.clientWidth) * 2 - 1,
    1 - (p.y / canvas.clientHeight) * 2,
    zoom ?? usual(),
    canvas.clientWidth / canvas.clientHeight,
  ] as const
// A click goes there and ends at eye level.
function go(p: { x: number; y: number }) {
  const hit = look(...sight(p))
  const to = hit && landing(view, hit)
  if (!to) return
  site = hit.place
  fly(to)
}
// Scroll by a distance in pixels. The step grows with height, so the ground
// approaches at an even pace.
function scroll(pixels: number) {
  if (matched || screen !== 'explore' || !pixels) return
  if (flying) {
    halt()
    settle()
  }
  const from = height ?? view.y
  if (pixels < 0 && standing(view) && height === undefined) return
  widening = true
  height = clamp(
    rise(from, pixels),
    overWater(view.x, view.z) ? lowest(view.x, view.z) : walkingEye,
    // Two photographs were taken from higher still. From there the way is down.
    Math.max(summit.y, view.y),
  )
  tabs()
}
function widen(dt: number) {
  if (zoom === undefined || !widening) return
  zoom += (usual() - zoom) * (1 - Math.exp(-dt * 3))
  if (Math.abs(usual() - zoom) < 0.05) zoom = undefined
  dirty = true
}
function advance(dt: number) {
  if (flying) {
    flying.time += dt
    view = flying.at(flying.time)
    dirty = true
    if (flying.time >= flying.duration) settle()
    return
  }
  if (height === undefined) return
  let y = view.y + (height - view.y) * (1 - Math.exp(-dt * 9))
  if (Math.abs(height - y) < 0.004 * Math.max(2, height)) y = height
  if (y < view.y) {
    // Close to the ground there is only one place to go.
    if (height < 4 && !overWater(view.x, view.z)) height = walkingEye
    sink(view, y)
    if (view.y > y) {
      dirty = true
      return
    }
  } else ascend(view, y)
  dirty = true
  if (y === height) settle()
}

const axis = (a: string, b: string) => Number(keys.has(a)) - Number(keys.has(b))
/** Ahead and to the right, as the keys say. */
const heading = (): [number, number] => [axis('w', 's'), axis('d', 'a')]
function update(dt: number) {
  const fast = keys.has('shift')
  const [f, r] = heading(),
    up = axis('e', 'q')
  if (up) scroll(up * dt * 900)
  if (!f && !r) {
    stride.stop()
    return
  }
  if (flying) {
    halt()
    settle()
  }
  const step = stride.step(dt, f, r, fast) * pace(view.y, stride.held())
  if (!step) return
  leavePair()
  widening = true
  // Some tripods stood low. Straighten up while walking off.
  if (standing(view)) view.y += (walkingEye - view.y) * (1 - Math.exp(-dt * 4))
  const a = rad * view.yaw
  move(view, (Math.sin(a) * f + Math.cos(a) * r) * step, (-Math.cos(a) * f + Math.sin(a) * r) * step)
  dirty = true
  nearest()
}

// Copying the address shares the view. Write it only at rest. A view at rest is
// drawn again while its pieces arrive, which must not put the writing off.
let noted = ''
function remember() {
  const hash = address()
  if (hash === noted) return
  noted = hash
  clearTimeout(saved)
  saved = window.setTimeout(save, 500)
}
function address() {
  const params = new URLSearchParams()
  if (matched) {
    params.set('match', matched.id)
    plates.save(params)
  } else if (zoom && !widening) params.set('fov', zoom.toFixed(2))
  const at = flying ? flying.to : view
  return bookmark({ index, view: at, site, screen }, params)
}
function save() {
  clearTimeout(saved)
  saved = 0
  const hash = address()
  if (hash !== location.hash) history.replaceState(history.state, '', location.search + hash)
}
window.addEventListener('pagehide', save)

let lastTime: number | undefined,
  renderTime = -1e4,
  // When the scene's own clock, which moves its clouds, started.
  begun = 0,
  // When the scene came up beside a photograph, until the neighbours of that are asked for.
  showing = 0,
  // Frames since the photograph is there and the ring turns beside it.
  rings = 0,
  // Frames still to draw after the last movement, until nothing is left of it.
  settling = 0
// `renderProbe.queued` allows more, 0 for as many as the browser takes. It can change at any time.
const pictures = inTime(
  () => draw?.idle(),
  () => (probe?.queued ?? waiting) || Infinity,
)
function frame(time: number) {
  // The next one then shows where one looks by that time, and goes as far as the time in between.
  if (draw && pictures.full(time)) {
    const turn = requestAnimationFrame(frame)
    pictures.then(() => {
      cancelAnimationFrame(turn)
      frame(performance.now())
    })
    return
  }
  pictures.then(undefined)
  log.picture(time)
  const delta = lastTime === undefined ? 0 : Math.max(0, (time - lastTime) / 1000)
  const dt = Math.min(0.07, delta)
  lastTime = time
  // Most go on to the next photograph, and some back. Both come once this one is as sharp as it gets.
  if (showing && matched && draw && (draw.sharp() || time - showing > 4000)) {
    showing = 0
    foresee(plates.step(1), [plates.step(-1)], true)
  }
  if (screen === 'explore' && draw) {
    // Restart gently after a long interruption. Even on a slow device
    // advance by at most one bounded frame, never the entire pause.
    if (delta > 0.25) stride.stop()
    update(dt)
    advance(dt)
    widen(dt)
    // Animate visible sky or water at a low idle cadence. Walking stays at display rate.
    const onStreet = Math.abs(view.x) < 8.49 && Math.abs(view.z) < 62 && view.y < 3
    const motion = !matched && !reduceMotion.matches
    const water = !onStreet && Math.abs(view.z + view.x * 0.1) < 97
    const sky = view.pitch > (canvas.clientWidth < canvas.clientHeight ? -35 : -27.5)
    // Within the channel, glints change much faster than the drifting sky.
    const idleMs = water && (view.y > 3 || Math.abs(view.x) >= 16) ? 32 : 100
    if (dirty) settling = matched ? 0 : 8
    // Whoever zooms into a comparison sees its last picture larger. The scene follows at rest.
    const turning = !!matched && plates.turning()
    if (
      !turning &&
      (dirty || settling-- > 0 || (motion && (sky || water) && time - renderTime >= idleMs))
    ) {
      // The scene may ask for another frame while it draws this one. A comparison is drawn
      // only when asked, so that must not be lost, or its pictures stay as they opened.
      const news = dirty
      dirty = false
      const waits = matched && document.body.classList.contains('unready')
      // The first picture of a place can hold the page. Both have to be on the screen by then.
      rings = waits && plates.there() ? rings + 1 : 0
      draw.push([...keys].some((key) => key !== 'shift'))
      if (waits && rings < 3) dirty = true
      else {
        draw(view, motion ? Math.max(0, time - begun) : 0, matched, matched && plates.crop(), zoom)
        pictures.handed()
      }
      if (waits && rings > 2 && draw.shown()) {
        plates.ready(true)
        // Most go on to the next one, and some back.
        foresee(plates.step(1), [plates.step(-1)], true)
      }
      if (matched && draw.shown() && !document.body.classList.contains('unready'))
        plates.drawn(draw.finished())
      if (news) {
        tabs()
        remember()
      }
      renderTime = time
    }
  }
  requestAnimationFrame(frame)
}
window.addEventListener('blur', stride.stop)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    keys.clear()
    stride.stop()
    lastTime = undefined
  }
})

function toScene() {
  if (matched) leavePair()
  change('explore')
}
bindKeys(keys, {
  exploring: () => screen === 'explore',
  home: () => fly(entrance),
  step(by) {
    if (matched) align(plates.step(by))
    return !!matched
  },
  escape() {
    if (matched) closePair()
    else if (screen === 'archive') change('explore')
    else if (document.body.classList.contains('immersive')) document.body.classList.remove('immersive')
  },
})
stick(el('stick'), keys)
// Whatever floats over the scene lets a scroll or a drag through to it. The
// thumb stick alone keeps its own drag.
const overScene = (e: Event) =>
  screen === 'explore' &&
  !matched &&
  e.target instanceof Element &&
  (e.target === canvas || !!e.target.closest('header, .photo-orbs'))
drag(canvas, {
  over: overScene,
  start() {
    if (flying) settle()
  },
  move(from, to) {
    const a = view.y > mapHeight && level(...sight(from)),
      b = a && level(...sight(to))
    if (a && b) {
      // Hold the ground under the pointer.
      const was = { x: view.x, z: view.z }
      view.x += a.x - b.x
      view.z += a.z - b.z
      confine(view, was)
      nearest()
    } else {
      view.yaw -= (to.x - from.x) * 0.19
      view.pitch = clamp(view.pitch + (to.y - from.y) * 0.18, -85, 84)
    }
    dirty = true
  },
  pinch: (ratio) => scroll(-Math.log(ratio) * 900),
  tap: go,
})
window.addEventListener(
  'wheel',
  (e) => {
    if (overScene(e) || (e.target instanceof Element && e.target.closest('#stick'))) {
      e.preventDefault()
      scroll(lift(e))
    } else if (screen === 'archive' && e.target instanceof Element && e.target.closest('header'))
      el('archive').scrollBy(0, e.deltaY * (e.deltaMode ? 16 : 1))
  },
  { passive: false },
)
el('exploreBtn').onclick = toScene
el('archiveBtn').onclick = () => {
  if (matched) leavePair()
  if (flying) {
    view = { ...flying.to }
    settle()
  }
  change('archive')
}
el('brand').onclick = () => fly(entrance)

// After a click, give the keys back to the scene. Keyboard focus stays put.
for (const b of document.querySelectorAll<HTMLButtonElement>('header button'))
  b.addEventListener('click', (e) => e.detail && b.blur())

function restore() {
  const state = parseBookmark(location.hash)
  // Going back from one photograph to another still closes to the same place.
  const opened = matched && before
  wall.close()
  halt()
  leavePair()
  zoom = undefined
  before = undefined
  if (!state) {
    view = { ...entrance }
    site = undefined
    change('explore')
    settle()
    return
  }
  view = state.view
  const { options } = state
  if (state.screen === 'map') {
    // Links to the drawn plan open the scene from above the same spot.
    view = { ...summit }
    const [x, z, scale] = (options.get('map') || '').split(',').map(Number)
    if ([x, z, scale].every(Number.isFinite) && scale > 0) {
      climb(view, clamp(innerHeight / scale, 60, summit.y))
      view.x = x
      view.z = z + view.y / Math.tan(-view.pitch * rad)
      confine(view)
    }
  }
  change(state.screen === 'archive' || state.screen === 'comparisons' ? 'archive' : 'explore')
  settle()
  const fov = Number(options.get('fov'))
  if (fov > 5 && fov < 100) {
    zoom = fov
    widening = false
    view = { ...state.view }
  }
  index = state.index
  site = state.site
  describe()
  const close = plates.detail(options),
    match = close?.match ?? findMatch(options.get('match'))
  if (!match) draw?.expect(view)
  if (match) {
    align(match)
    if (opened) before = opened
    if (options.has('notes')) {
      plates.reader.resume(history.state?.read ?? 0)
      plates.reader.set(true)
    }
    close?.apply()
  }
}
window.addEventListener('hashchange', () => {
  restore()
  enter()
})
window.addEventListener('picture', () => (dirty = true))
window.addEventListener('resize', () => {
  plates.layout()
  dirty = true
})
restore()

keepAsking()

poster.onclick = enter

// After a card has stopped twice the browser refuses it to this page for two minutes, also when the page
// reloads itself. So the text asks for the browser's own button.
let failed = false
function displayError(text: string) {
  // What went wrong first is the cause of what follows.
  if (failed) return
  failed = true
  draw = undefined
  round?.leave()
  poster.classList.add('gone')
  el('load').hidden = false
  el('load').textContent = text
  el('load').onclick = () => location.reload()
}
// Start again where the visitor stands, unless it was lost a moment ago as well.
canvas.addEventListener('webglcontextlost', () => {
  const again = startsAgain()
  log.fell(
    again ? 'the card is gone, the page starts again by itself' : 'the card is gone for the second time',
  )
  if (!again)
    return displayError(
      'The graphics card stopped twice. Reload the page with the button of the browser to start again.',
    )
  save()
  location.reload()
})
// Until the scene is there, one looks about in pictures of it and takes the first steps there.
// Whoever wants to go further waits for the scene.
const round = called
  ? undefined
  : outlook(entrance, open, (x, z) => {
      Object.assign(view, { x, z })
      dirty = true
    })
// The head of the page holds back what the scene is built from until these pictures hang.
void Promise.resolve(round?.near).then(() => globalThis.hung?.())
const looking = () => screen === 'explore' && !matched
const goes = () =>
  !looking() ||
  !!flying ||
  height !== undefined ||
  keys.has('e') ||
  keys.has('q') ||
  (!!keys.size && !round?.walks())
// Whether the pictures have held somebody back. From then on they wait for the scene, also in a moment
// without a key.
let held = false
function lookRound() {
  if (draw || !round) return
  held ||= goes()
  const [f, r] = heading()
  const speed = f || r ? (stride.speed(keys.has('shift')) * pace(view.y, 0)) / Math.hypot(f, r) : 0
  round.look(looking() ? view : undefined, usual(), [f * speed, r * speed])
  requestAnimationFrame(lookRound)
}
lookRound()
function open() {
  el('load').hidden = true
  ready = true
  poster.classList.add('ready')
  log.event('open, may enter')
  if (called) enter()
}
again(() => import('./world'))
  .then(async ({ world }) => {
    // Whoever opens a photograph by its address doesn't see what is behind them.
    const [from, meanwhile] = round
      ? [{ ...entrance }, { view: () => view, goes, held: () => held }]
      : matched
        ? [view, { view: () => view, goes: () => !!matched }]
        : [view]
    // The pictures are asked for at the same moment as all that the fair is built from, and on a line that
    // both share they came after 4 s in place of a half. They are small, so the rest waits for them.
    if (round) await Promise.race([round.near, new Promise((done) => setTimeout(done, 1500))])
    const scene = await world(canvas, photoOrbs(align), undefined, from, meanwhile)
    if (round) {
      // It changes over once the scene has what is to be seen this way, or somebody wants to go. The
      // card tells what is missing some pictures late. Whoever still looks as they came waits for
      // nothing, as the scene was made ready for that. Its last fine steps come as they look.
      const until = performance.now() + 800
      const turned = (['x', 'z', 'yaw', 'pitch'] as const).some((k) => view[k] !== entrance[k])
      // Some metres on another view is in front, whose fine shapes take seconds and come on the way.
      const walked = Math.hypot(view.x - entrance.x, view.z - entrance.z) > 3
      const most = walked ? 2 : turned ? 8 : 1
      for (let whole = 0; whole < most && !goes() && performance.now() < until;) {
        scene(view, 0)
        await new Promise(requestAnimationFrame)
        whole = walked || !turned || scene.clear() ? whole + 1 : 0
      }
      round.leave(() => view, usual)
      // Whoever walks goes on at the same speed.
      stride.step(1, ...heading(), keys.has('shift'))
      // The clouds go on from where they stand in the pictures.
      begun = performance.now()
    }
    draw = scene
    log.event('scene made')
    frame(performance.now())
    open()
  })
  .catch((e) => {
    console.error(e)
    const none = e instanceof Error && e.message === noWebGPU
    log.fell(`the start failed: ${e instanceof Error ? e.message : e}${e?.cause ? ` (${e.cause})` : ''}`)
    if (none && goOld()) return
    if (!none && startsAgain()) return location.reload()
    displayError(
      none
        ? 'This exhibition needs a browser with WebGPU.'
        : `Unable to start 3D. Reload the page with the button of the browser to try again. (${e instanceof Error ? e.message : e})`,
    )
  })
