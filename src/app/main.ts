import '@fontsource-variable/cormorant-garamond/index.css'
import '@fontsource-variable/dm-sans/index.css'
import './style.css'
import { runsEvenly } from './evenly.ts'
import { evenBeats } from '../marquetry/beats.ts'
import { again } from '../loading/arrive.ts'
import { keepAsking } from '../loading/pictures'
import { archive } from '../archive/archive'
import { noWebGPU } from '../marquetry/support.ts'
import { goOld } from '../renderer/cutting'
import { probe } from '../renderer/profiling.ts'
import { calmPace } from './calm.ts'
import { inTime, waiting } from './ahead.ts'
import { attention, staysAwake } from './attention.ts'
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
import { gone } from '../archive/held'
import { departure, findMatch, photoPath, strolling, type Match } from '../archive/matches'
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
import { register } from '../archive/postcard/register.ts'
import { shell } from './shell'
import { createStride } from './stride'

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
// A lens other than the usual one, as an address may name it. It holds while looking around and widens
// with the first movement.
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
  const away = called && (ready || !!matched || !!behind || screen === 'archive')
  if (away === poster.classList.contains('gone')) return
  poster.classList.toggle('gone', away)
  if (!away) return
  document.querySelector('meta[name=theme-color]')!.setAttribute('content', '#161514')
  document.body.style.background = ''
  if (document.activeElement === poster) poster.blur()
}

// What one hears. It is made ready behind the poster and begins with the first press, as no browser plays
// anything before. It steps back for a story. Over photographs it is quiet, until one steps inside.
let heard: ReturnType<(typeof import('./sounds'))['sounds']> | undefined,
  hearing: Promise<unknown> | undefined,
  pressed = false
function listen() {
  if (!poster.classList.contains('gone')) return
  pressed = true
  if (heard) heard.play()
  else void hear()
}
function hear() {
  return (hearing ??= again(() => import('./sounds')).then(
    ({ sounds }) => {
      heard = sounds(() => ({
        view,
        water: draw?.water,
        trees: draw?.trees,
        share:
          !behind?.way && (behind || matched || screen === 'archive' || !looked())
            ? 0
            : guide?.telling()
              ? 0.4
              : 1,
      }))
      if (pressed) heard.play()
    },
    (error) => console.warn('The sounds could not load', error),
  ))
}
for (const press of ['click', 'keydown'] as const) window.addEventListener(press, listen)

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
  for (const n of ['explore', 'archive']) el(n + 'Btn').setAttribute('aria-pressed', String(page === n))
  if (document.body.dataset.page === page) return
  document.body.dataset.page = page
}
function change(name: string) {
  screen = name
  keys.clear()
  stride.stop()
  document.body.classList.remove('immersive')
  el('explore').hidden = name !== 'explore'
  // It may just be fading away.
  for (const fade of el('archive').getAnimations()) fade.cancel()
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
// A postcard lies over the page, and the walk stands behind it exactly as its photograph was taken.
// Stepping inside straightens it up on the way.
type Frame = ReturnType<typeof register> & { yaw: number; pitch: number }
type Pose = Frame & { y: number }
let behind:
  | {
      m: Match
      from: { view: View; screen: string; zoom?: number }
      at: Frame
      since: number
      way?: { from: Pose; to: Pose; time: number; there: () => void }
    }
  | undefined
// Goes behind a card once the picture that shows now has been kept, see `keep` in postcard.ts.
let keeping: (() => void) | undefined
function stand(m: Match, top: number, height: number) {
  const from = behind?.from ?? { view: flying ? { ...flying.to } : { ...view }, screen, zoom }
  const again = behind?.m === m
  halt()
  behind = {
    m,
    from,
    at: { ...register(m, top, height, innerHeight), yaw: m.yaw, pitch: m.pitch },
    since: again ? behind!.since : performance.now(),
  }
  widening = false
  if (screen !== 'explore') {
    change('explore')
    // It stays until the walk shows.
    el('archive').hidden = false
  }
  view = { ...departure(m, 1).view, yaw: m.yaw, pitch: m.pitch }
  zoom = behind.at.fov
  dirty = true
  if (!again) foresee(m)
}
const wall = archive({
  // Whatever was there stays behind the card until the new view can be drawn: the wall of the archive, or
  // the last picture of the walk. That can only be copied when it is drawn.
  stand(m, top, height) {
    const go = () => stand(m, top, height)
    if (!draw || screen !== 'explore' || !el('archive').hidden || behind?.m === m) return go()
    keeping = go
    dirty = true
  },
  // On a slow line it counts as ready once all that is missing is on its way.
  ready: () =>
    !keeping &&
    !!behind &&
    !!draw &&
    performance.now() - behind.since > 300 &&
    (draw.sharp() || (performance.now() - behind.since > 6000 && draw.calm())),
  shown: () => gone(el('archive')),
  enter: () =>
    new Promise<void>((there) => {
      if (!behind) return there()
      const { fov, yaw, pitch, y } = strolling(behind.m, usual(), standing)
      const to = { fov, yaw, pitch, y, rise: 0, roll: 0 }
      behind.way = { from: { ...behind.at, y: view.y }, to, time: 0, there }
    }),
  compare: align,
  changed: () => remember(),
  visit(p) {
    site = p
    fly({ ...approach(p), y: walkingEye })
    describe()
  },
  closed() {
    keeping = undefined
    if (behind) {
      const { from } = behind
      behind = undefined
      view = { ...from.view }
      zoom = from.zoom
      change(from.screen)
      settle()
    }
    if (history.state?.photo) history.back()
  },
})
/** On the way from behind a postcard into the scene. */
function stepIn(dt: number) {
  if (!behind?.way) return
  const { way } = behind
  way.time = Math.min(1, way.time + (reduceMotion.matches ? 1 : dt / 1.8))
  const s = way.time * way.time * (3 - 2 * way.time)
  const between = (key: keyof Pose) => way.from[key] + (way.to[key] - way.from[key]) * s
  behind.at = {
    fov: between('fov'),
    rise: between('rise'),
    roll: between('roll'),
    yaw: between('yaw'),
    pitch: between('pitch'),
  }
  view = { ...view, y: between('y'), yaw: behind.at.yaw, pitch: behind.at.pitch }
  zoom = behind.at.fov
  dirty = true
  if (way.time < 1) return
  zoom = undefined
  index = behind.m.stop
  // The browser's back button returns to the card.
  save()
  history.pushState(null, '')
  behind = undefined
  stride.stop()
  nearest()
  way.there()
  // Once the card has closed.
  setTimeout(save)
}
const plates = pair(canvas, {
  changed: () => (dirty = true),
  close: closePair,
  follow,
})
// The guided tour is part of the walk. Its code and its stories are fetched when somebody asks for it.
let guide: ReturnType<(typeof import('../archive/tour/tour'))['tour']> | undefined,
  beginning = false,
  arrived: View | undefined
async function guideTo(stop?: string) {
  if (guide?.stop() || beginning) return
  beginning = true
  try {
    guide ??= (await again(() => import('../archive/tour/tour'))).tour({
      fly(to, ahead) {
        arrived = to
        fly(to)
        if (ahead) void draw?.foresee(ahead, true)
      },
      flies: () => !!flying,
      open: (m) => void wall.view(m.id),
      rests: () =>
        screen === 'explore' &&
        !matched &&
        !flying &&
        !!arrived &&
        dist(view, arrived) < 0.5 &&
        Math.abs(view.yaw - arrived.yaw) + Math.abs(view.pitch - arrived.pitch) < 1,
      left: () =>
        screen === 'explore' &&
        !matched &&
        !behind &&
        !flying &&
        !!arrived &&
        Math.hypot(view.x - arrived.x, view.z - arrived.z, view.y - arrived.y) > 4,
      changed: remember,
    })
    guide.start(stop)
  } catch (error) {
    console.warn('The tour could not load', error)
  } finally {
    beginning = false
  }
}
// The panel that turns light, air and colour. Nothing of it is fetched before somebody presses L, or opens an
// address with `?look=` in it, which shows that look without the panel.
let tuner: ReturnType<(typeof import('./tuning/panel'))['panel']> | undefined
async function tune(look?: string) {
  if (!draw) return
  const { tune: turn, rests } = draw
  try {
    const { panel } = await again(() => import('./tuning/panel'))
    tuner ??= panel({ turn, rests, pose: address })
    if (look === undefined) tuner.toggle()
    else tuner.show(look)
  } catch (error) {
    console.warn('The look could not be tuned', error)
  }
}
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
// Whoever opened it by its address then stands where the photograph was taken.
function leavePair() {
  if (!matched) return
  const { x, z, y, yaw, pitch } = strolling(matched, usual(), standing)
  view = { x, z, y, yaw, pitch }
  zoom = undefined
  matched = undefined
  uncover()
  plates.hide()
  tabs()
}
// Closing a comparison leads back to its postcard.
function closePair() {
  if (!matched) return
  const { id } = matched
  leavePair()
  if (before) {
    view = { ...before.view }
    change(before.screen)
  }
  settle()
  void wall.view(id)
}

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
  } else if (zoom && !widening && !behind) params.set('fov', zoom.toFixed(2))
  const photo = wall.shows()
  if (photo && !matched) params.set('card', photo)
  const stop = guide?.stop()
  if (stop) params.set('tour', stop)
  const at = behind?.from.view ?? (flying ? flying.to : view)
  return bookmark({ index, view: at, site, screen: behind?.from.screen ?? screen }, params)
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
// How often what moves by itself goes on for whoever stands still.
const calm = calmPace()
// `renderProbe.queued` allows more, 0 for as many as the browser takes. It can change at any time.
const pictures = inTime(
  () => draw?.idle(),
  () => (probe?.queued ?? waiting) || Infinity,
  (ms) => {
    log.card(ms)
    tuner?.took(ms)
    draw?.took(ms)
  },
)
// For the log: whether this picture had to wait for the card, and when the one before was begun. Only
// pictures that follow each other tell how fast they come.
let held = false,
  previous: { began: number; page: number } | undefined
// While nobody looks no picture is drawn, once the door is open. `left` is when the last look was.
let paused = false,
  left = 0
const looked = attention(attend, { always: staysAwake() })
function attend() {
  if (!ready || paused === !looked()) return
  paused = !paused
  draw?.pause(paused)
  log.pause(paused)
  if (paused) {
    left = performance.now()
    cancelAnimationFrame(turn)
    pictures.then(undefined)
    stride.stop()
    return
  }
  // Clouds, leaves and water go on from where they stood, and so does whoever was on their way.
  begun += performance.now() - left
  lastTime = previous = undefined
  next()
}
const beat = evenBeats()
let turn = 0
function next() {
  // Whoever asks, there is one picture under way at a time.
  cancelAnimationFrame(turn)
  turn = requestAnimationFrame((time) => frame(time))
}
/** `late` if it is called once more for the same turn of the screen, as the card had no room before. */
function frame(time: number, late = false) {
  // The next one then shows where one looks by that time, and goes as far as the time in between.
  const full = !!draw && pictures.full(time)
  const plain = matched || behind || keeping
  const every = plain ? undefined : draw?.turns()
  const steady = !plain && !every && !!draw?.steady()
  if (full && !every && !steady) {
    held = true
    if (!late) beat(time)
    next()
    pictures.then(() => frame(performance.now(), true))
    return
  }
  // A screen with 120 turns a second asks for more than the card can put between two parts of a picture.
  // Every second of them comes evenly, and what is moved in between would only be late in the others.
  if (every && !late && !beat(time)) return next()
  pictures.then(undefined)
  log.picture(time)
  const began = performance.now(),
    earlier = previous
  previous = undefined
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
    stepIn(dt)
    widen(dt)
    const motion = !matched && moves()
    if (dirty) settling = matched ? 0 : 8
    const news = dirty || settling > 0 || (motion && calm.due(time - renderTime))
    // Where the card takes several turns for a picture, the last one goes along with the eye meanwhile.
    if (every) {
      if (news || draw.turning()) {
        previous = earlier
        // What one sees goes on while the card is behind. Only the next part of a picture waits.
        held = !shows(time, every, news, full) && (held || full)
      } else held = false
      return next()
    }
    // Where it needs longer than a turn each picture stays for as many, and is begun and shown on that beat.
    if (steady) {
      if (news || draw.turning()) {
        previous = earlier
        stepped(time, news)
      }
      held = false
      return next()
    }
    draw.still()
    // Whoever zooms into a comparison sees its last picture larger. The scene follows at rest.
    const turning = !!matched && plates.turning()
    if (!turning && news) {
      calm.drew(!dirty && settling <= 0)
      if (!dirty) settling--
      // The scene may ask for another frame while it draws this one. A comparison is drawn
      // only when asked, so that must not be lost, or its pictures stay as they opened.
      const changed = dirty
      dirty = false
      const waits = matched && document.body.classList.contains('unready')
      // The first picture of a place can hold the page. Both have to be on the screen by then.
      rings = waits && plates.there() ? rings + 1 : 0
      draw.push([...keys].some((key) => key !== 'shift'))
      if (waits && rings < 3) dirty = true
      else {
        draw(
          view,
          motion ? Math.max(0, time - begun) : 0,
          matched,
          matched && plates.crop(),
          zoom,
          behind?.at,
        )
        if (keeping) {
          const go = keeping
          wall.keep(canvas, () => {
            if (keeping !== go) return
            keeping = undefined
            go()
          })
        }
        pictures.handed()
        previous = { began, page: performance.now() - began }
        if (earlier && changed && !matched)
          log.drew({
            ...{ x: view.x, z: view.z, aloft: view.y > 3, held, moved: 0 },
            gap: began - earlier.began,
            page: earlier.page,
            dots: `${canvas.width}x${canvas.height}, ${Math.round(100 * draw.part())} % of them drawn`,
          })
      }
      if (waits && rings > 2 && draw.shown()) {
        plates.ready(true)
        // Most go on to the next one, and some back.
        foresee(plates.step(1), [plates.step(-1)], true)
      }
      if (matched && draw.shown() && !document.body.classList.contains('unready'))
        plates.drawn(draw.finished())
      if (changed) {
        tabs()
        remember()
      }
      renderTime = time
    }
  }
  held = false
  next()
}
/** Whether leaves, clouds and water go on. */
const moves = () => !reduceMotion.matches
// Turns of the screen since the last picture was begun.
let since = 0
/** Shows the last picture as it looks from here, and has a new one begun when it is time for that. */
function shows(time: number, every: number, news: boolean, full: boolean) {
  const changed = dirty,
    waited = held,
    earlier = previous
  draw!.push([...keys].some((key) => key !== 'shift'))
  const began = performance.now()
  const at = moves() ? Math.max(0, time - begun) : 0
  const drew = draw!.step(view, at, time, zoom, every, news, full, (drew) => {
    pictures.handed()
    if (drew) previous = { began, page: performance.now() - began }
  })
  since++
  if (drew) begins(time, began, waited, earlier, changed, since - 1)
  return drew
}
/** The same where each picture stays for as many turns as the last. */
function stepped(time: number, news: boolean) {
  const changed = dirty,
    earlier = previous
  draw!.push([...keys].some((key) => key !== 'shift'))
  const at = moves() ? Math.max(0, time - begun) : 0
  const drew = draw!.stepped(view, at, time, zoom, news, (page) => {
    pictures.handed()
    previous = { began: time, page }
  })
  if (drew) begins(time, time, false, earlier, changed, 0)
  return drew
}
/** What the page does once a new picture was begun. */
function begins(
  time: number,
  began: number,
  waited: boolean,
  earlier: typeof previous,
  changed: boolean,
  moved: number,
) {
  if (earlier && changed)
    log.drew({
      ...{ x: view.x, z: view.z, aloft: view.y > 3, held: waited, moved },
      gap: began - earlier.began,
      page: earlier.page,
      dots: `${canvas.width}x${canvas.height}, ${Math.round(100 * draw!.part())} % of them drawn`,
    })
  since = 0
  calm.drew(!dirty && settling <= 0)
  if (!dirty) settling--
  dirty = false
  if (changed) {
    tabs()
    remember()
  }
  renderTime = time
}
window.addEventListener('blur', stride.stop)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    keys.clear()
    stride.stop()
    lastTime = undefined
  }
})

bindKeys(keys, {
  // Behind the poster nobody sees where the keys take them.
  exploring: () => screen === 'explore' && !matched && !behind && poster.classList.contains('gone'),
  tune: () => void tune(),
  step(by) {
    if (matched) align(plates.step(by))
    return !!matched
  },
  escape() {
    if (matched) closePair()
    else if (screen === 'explore' && tuner?.close()) return
    else if (screen === 'archive') change('explore')
    else if (document.body.classList.contains('immersive')) document.body.classList.remove('immersive')
    else guide?.end()
  },
})
stick(el('stick'), keys)
// Whatever floats over the scene lets a scroll or a drag through to it. The
// thumb stick alone keeps its own drag.
const overScene = (e: Event) =>
  screen === 'explore' &&
  !matched &&
  e.target instanceof Element &&
  (e.target === canvas || !!e.target.closest('header, .photo-orbs, #tourBtn'))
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
el('exploreBtn').onclick = () => {
  if (matched) leavePair()
  change('explore')
}
el('tourBtn').onclick = () => void guideTo()
el('archiveBtn').onclick = () => {
  if (matched) leavePair()
  if (flying) {
    view = { ...flying.to }
    settle()
  }
  guide?.pause()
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
  const stop = options.get('tour')
  if (!stop) guide?.end()
  else if (guide?.stop() !== stop) {
    guide?.end()
    arrived = view
    void guideTo(stop)
  }
  if (match) {
    align(match)
    if (opened) before = opened
    if (options.has('notes')) {
      plates.reader.resume(history.state?.read ?? 0)
      plates.reader.set(true)
    }
    close?.apply()
  } else if (options.has('card')) void wall.view(options.get('card')!)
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
function open() {
  el('load').hidden = true
  ready = true
  poster.classList.add('ready')
  log.event('open, may enter')
  if (called) enter()
  const look = new URLSearchParams(location.search).get('look')
  if (look) void tune(look)
  // Whoever went elsewhere meanwhile finds it open, and waiting.
  attend()
}
again(() => import('./world'))
  .then(async ({ world }) => {
    // Whoever opens a photograph by its address doesn't see what is behind them.
    const meanwhile = matched && { view: () => view, goes: () => !!matched }
    const scene = await world(
      canvas,
      photoOrbs((m, from) => void wall.view(m.id, from)),
      undefined,
      view,
      meanwhile,
    )
    draw = scene
    log.event('scene made')
    frame(performance.now())
    void hear()
    // Nobody is let in before the fair itself moves with them. The first pictures still take long, so
    // they pass behind the poster.
    if (!matched)
      await runsEvenly(async () => {
        dirty = true
        // A page that nobody looks at gets no pictures.
        await Promise.race([
          new Promise(requestAnimationFrame).then(() => scene.idle()),
          new Promise((done) => setTimeout(done, 500)),
        ])
      })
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
