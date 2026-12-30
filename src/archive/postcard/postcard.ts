import './postcard.css'
import { button, el, escape, icon } from '../icons.ts'
import { findMatch, photoPath, type Match } from '../matches.ts'
import { credit, type Source } from '../sources.ts'
import { stops } from '../tour/stops.ts'
import { places, type Place } from '../../world/model.ts'
import { curl, depth, reach, type Box } from './curl.ts'

/** The corner that stays up while one looks at the photograph, and how far it goes when one reaches for it. */
const inviting = 0.2,
  open = 0.9
const still = matchMedia('(prefers-reduced-motion: reduce)')

/**
 * The photographs as postcards, over whatever is open. The fair itself stands behind a card, seen from
 * where the photograph was taken and in line with it, so turning up the corner shows today's view of it.
 */
export function postcards(host: {
  /** Moves the walk behind the photograph that lies `top` below the edge of the window. */
  stand: (m: Match, top: number, height: number) => void
  /** Whether the walk there looks as it should. */
  ready: () => boolean
  /** From behind the card into the scene. Resolves when one is there. */
  enter: () => Promise<unknown>
  compare: (m: Match) => void
  visit: (p: Place) => void
  /** Another card. */
  changed: () => void
  closed: () => void
}) {
  const dialog = el<HTMLDialogElement>('lightbox')
  dialog.innerHTML = `<div id="behind"><i></i></div>
 <div id="card"><div id="cardFront"><img alt="" draggable="false"></div><div id="cardBack"></div></div>
 <canvas id="cardCurl" aria-hidden="true"></canvas>
 ${button('closePhoto', 'Close', 'X')}
 <footer>
  <small class="credit"></small>
  ${button('previousPhoto', 'Previous postcard', 'ChevronLeft')}
  <button id="turnPhoto">Turn over</button><button id="comparePhoto">Compare</button><button id="goPhoto"></button>
  ${button('nextPhoto', 'Next postcard', 'ChevronRight')}
 </footer>`
  const card = el('card'),
    behind = el('behind'),
    image = card.querySelector('img')!
  let paper: ReturnType<typeof curl>,
    all: Source[] = [],
    at = 0,
    match: Match | undefined,
    box: Box = { x: 0, y: 0, w: 1, h: 1 },
    border = 0,
    // How far the corner is up, where it goes, and how far the card has slid off.
    turned = 0,
    target = 0,
    push = 0,
    leaving = false,
    over = false,
    sheet: HTMLImageElement | undefined,
    waits = 0,
    turning = 0,
    before = 0

  function layout() {
    const s = all[at],
      aspect = match?.aspect ?? s.w / s.h,
      narrow = innerWidth < 700
    const wide = innerWidth - (narrow ? 24 : 160),
      top = narrow ? 58 : 40,
      high = innerHeight - top - (narrow ? 122 : 100)
    border = Math.round(Math.max(9, Math.min(wide, high) * 0.028))
    const w = Math.min(wide - 2 * border, (high - 2 * border) * aspect),
      h = w / aspect
    box = {
      x: (innerWidth - w) / 2 - border,
      y: top + (high - h) / 2 - border,
      w: w + 2 * border,
      h: h + 2 * border,
    }
    for (const [name, value] of Object.entries(box))
      dialog.style.setProperty('--' + name, value.toFixed(2) + 'px')
    dialog.style.setProperty('--border', border + 'px')
  }
  /** Written on the back: what a stop of the tour or the catalogue tells, and who took it. */
  function back(s: Source) {
    const told = stops.find((stop) => stop.photos.includes(s.id))
    const text = told ? told.text : s.shows && s.shows !== s.id ? [s.shows] : []
    return `<div><h2>${escape(told?.title ?? s.title)}</h2>${text.map((p) => `<p>${escape(p)}</p>`).join('')}</div>
 <address>${told ? `<p>${escape(s.title)}</p>` : ''}${[
   s.maker,
   s.date,
   s.archive.replace(/ [-–] https?:.*/, ''),
 ]
   .filter(Boolean)
   .map((line) => `<p>${escape(line)}</p>`)
   .join('')}</address>`
  }
  function stand() {
    if (match) host.stand(match, box.y + border, box.h - 2 * border)
  }
  function show(i: number) {
    at = (i + all.length) % all.length
    const s = all[at]
    match = findMatch(s.id)
    clearTimeout(waits)
    turned = target = push = 0
    sheet = undefined
    over = leaving = false
    paper?.clear()
    dialog.classList.remove('turned', 'curling', 'live', 'leaving')
    layout()
    image.src = './' + s.thumb
    image.alt = s.title
    el('cardBack').innerHTML = back(s)
    dialog.querySelector('.credit')!.innerHTML = credit(s)
    const place = s.place && places.find((p) => p.ref === s.place),
      go = el('goPhoto')
    el('comparePhoto').hidden = !match
    go.hidden = !match && !place
    go.innerHTML = `${match ? 'Step inside' : 'Go there'} ${icon('ArrowRight', 16)}`
    go.onclick = () => {
      if (match) return void enter()
      shut()
      if (place) host.visit(place)
    }
    const large = new Image()
    large.src = match
      ? photoPath(match)
      : s.image
        ? /^https?:/.test(s.image)
          ? s.image
          : './' + s.image
        : ''
    host.changed()
    if (!large.src) return
    large
      .decode()
      .then(() => {
        if (all[at] !== s) return
        // The small picture stays until the large one is there.
        image.src = large.src
        sheet = large
      })
      .catch(() => {})
    // Whoever leafs through the cards doesn't drag the whole fair along.
    if (match) waits = window.setTimeout(behindIt, 420)
  }
  function behindIt() {
    stand()
    const since = performance.now()
    const look = () => {
      if (!dialog.open || leaving) return
      if (!sheet || !host.ready()) {
        waits = window.setTimeout(look, performance.now() - since > 5000 ? 400 : 100)
        return
      }
      dialog.classList.add('live')
      if (!dialog.classList.contains('turned')) lift(inviting)
    }
    waits = window.setTimeout(look, 100)
  }

  /** Lets the corner go to a height of its own, and draws only on the way there. */
  function lift(to: number) {
    target = to
    if (!paper || turning) return
    before = performance.now()
    turning = requestAnimationFrame(frame)
  }
  function frame(now: number) {
    turning = 0
    if (!dialog.open || !sheet || !paper) return
    const dt = Math.min(0.05, Math.max(0, now - before) / 1000)
    before = now
    turned += (target - turned) * (still.matches ? 1 : 1 - Math.exp(-dt * (leaving ? 7 : 5.5)))
    if (leaving) push += dt * reach(box) * (0.2 + 2.6 * Math.max(0, turned - 0.8))
    if (Math.abs(target - turned) < 0.0008) turned = target
    dialog.classList.toggle('curling', turned > 0)
    if (turned > 0) paper.draw(sheet, box, border, turned, push)
    else paper.clear()
    if (turned !== target || leaving) turning = requestAnimationFrame(frame)
  }
  const inHole = (e: MouseEvent) =>
    turned > 0 &&
    e.clientX > box.x &&
    e.clientX < box.x + box.w &&
    e.clientY > box.y &&
    e.clientY < box.y + box.h &&
    depth(box, e.clientX, e.clientY) < Math.max(turned, target) * reach(box)
  function reachFor(on: boolean) {
    if (over === on || leaving || !dialog.classList.contains('live')) return
    if (dialog.classList.contains('turned')) return
    over = on
    dialog.classList.toggle('reached', on)
    lift(on ? open : inviting)
  }

  async function enter() {
    if (leaving || !match) return
    clearTimeout(waits)
    dialog.classList.remove('turned', 'reached')
    // Someone may not have waited until the scene stood behind.
    stand()
    leaving = true
    dialog.classList.add('live', 'leaving')
    lift(1.15)
    await host.enter()
    leaving = false
    shut()
  }
  function turn() {
    if (leaving) return
    const on = dialog.classList.toggle('turned')
    el('turnPhoto').textContent = on ? 'Turn back' : 'Turn over'
    over = false
    dialog.classList.remove('reached')
    if (on) {
      turned = target = 0
      paper?.clear()
      dialog.classList.remove('curling')
    } else if (dialog.classList.contains('live'))
      setTimeout(() => dialog.classList.contains('turned') || lift(inviting), 600)
  }
  const step = (by: number) => {
    if (leaving) return
    show(at + by)
    card.animate([{ opacity: 0, translate: `${by * 40}px` }, {}], { duration: 260, easing: 'ease-out' })
  }
  el('closePhoto').onclick = () => shut()
  el('turnPhoto').onclick = turn
  el('previousPhoto').onclick = () => step(-1)
  el('nextPhoto').onclick = () => step(1)
  el('comparePhoto').onclick = () => {
    const m = match
    shut()
    if (m) host.compare(m)
  }
  dialog.onpointermove = (e) => {
    if (e.pointerType === 'touch') return
    const { x, y, w, h } = box
    const out = e.clientX < x || e.clientX > x + w || e.clientY < y || e.clientY > y + h
    if (inHole(e)) reachFor(true)
    else if (out) reachFor(false)
  }
  dialog.onclick = (e) => {
    const target = e.target as Element
    if (target.closest('a, button')) return
    if (inHole(e)) {
      // A finger can't hover, so its first touch shows and the second goes in.
      if (over || (e as PointerEvent).pointerType !== 'touch') void enter()
      else reachFor(true)
    } else if (target.closest('#card')) turn()
    else if (!target.closest('footer')) shut()
  }
  dialog.onkeydown = (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!by) return
    step(by)
    e.preventDefault()
  }
  // The browser closes it on Escape, but nobody is left halfway into the scene.
  dialog.oncancel = (e) => {
    e.preventDefault()
    if (!leaving) shut()
  }
  function shut() {
    if (!dialog.open) return
    dialog.close()
    clearTimeout(waits)
    cancelAnimationFrame(turning)
    turning = 0
    paper?.end()
    paper = undefined
    // A lost canvas can't be drawn on again.
    el('cardCurl').replaceWith(el('cardCurl').cloneNode())
    document.body.classList.remove('carded')
    host.closed()
  }
  window.addEventListener('resize', () => {
    if (!dialog.open || leaving) return
    layout()
    if (dialog.classList.contains('live')) stand()
    if (turned) lift(target)
    if (turned && sheet) paper?.draw(sheet, box, border, turned)
  })

  return {
    /** Opens a card, out of its place in the archive where it has one. */
    open(photos: Source[], i: number, from?: Element) {
      all = photos
      const start = from?.getBoundingClientRect()
      // The card has the keys, and no ring shows around the cross.
      if (!dialog.open) dialog.showModal()
      dialog.tabIndex = -1
      dialog.focus()
      paper ??= curl(el<HTMLCanvasElement>('cardCurl'))
      document.body.classList.add('carded')
      show(i)
      el('turnPhoto').textContent = 'Turn over'
      if (still.matches) return
      behind.animate([{ opacity: 0 }, {}], { duration: 320, easing: 'ease-out' })
      card.animate(
        [
          start
            ? {
                transformOrigin: '0 0',
                transform: `translate(${start.x - box.x}px,${start.y - box.y}px) scale(${start.width / box.w},${start.height / box.h})`,
              }
            : { opacity: 0, transform: 'scale(.94)' },
          start ? { transformOrigin: '0 0', transform: 'none' } : {},
        ],
        { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' },
      )
    },
    close: shut,
    /** The photograph that is open, as it stands in the address. */
    shows: () => (dialog.open ? all[at]?.id : undefined),
  }
}
