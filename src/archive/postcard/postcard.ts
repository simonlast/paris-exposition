import './postcard.css'
import { button, el, icon } from '../icons.ts'
import { copied, gone } from '../held.ts'
import { findMatch, photoPath, type Match } from '../matches.ts'
import { credit, type Source } from '../sources.ts'
import { places, type Place } from '../../world/model.ts'
import { curl, depth, reach, type Box } from './curl.ts'

/**
 * How far the corner is up while the fair comes, while it waits there to be entered, and when one reaches
 * for it: a share of the card, and what it takes at least in pixels on a small one.
 */
const loading = [0.065, 62],
  loaded = [0.12, 96],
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
  /** The walk shows behind the card from now on, in place of what was there. */
  shown: () => void
  /** From behind the card into the scene. Resolves when one is there. */
  enter: () => Promise<unknown>
  compare: (m: Match) => void
  visit: (p: Place) => void
  /** Another card. */
  changed: () => void
  closed: () => void
}) {
  const dialog = el<HTMLDialogElement>('lightbox')
  dialog.innerHTML = `<canvas id="lastly" hidden></canvas><div id="behind"><i></i></div>
 <div id="card"><img alt="" draggable="false"></div>
 <canvas id="cardCurl" aria-hidden="true"></canvas>
 <button id="stepIn" aria-label="Step inside"></button>
 ${button('closePhoto', 'Close', 'X')}
 <footer>
  <small class="credit"></small>
  ${button('previousPhoto', 'Previous postcard', 'ChevronLeft')}
  <button id="comparePhoto">Compare</button><button id="goPhoto">Go there ${icon('ArrowRight', 16)}</button>
  ${button('nextPhoto', 'Next postcard', 'ChevronRight')}
 </footer>`
  const card = el('card'),
    behind = el('behind'),
    last = el<HTMLCanvasElement>('lastly'),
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
    // Whoever steps inside before the fair is there goes in as soon as it is.
    eager = false,
    turning = 0,
    before = 0

  const resting = ([share, least]: number[]) => Math.max(share, least / reach(box))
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
    dialog.style.setProperty('--corner', resting(loaded) * reach(box) + 'px')
  }
  function stand() {
    if (match) host.stand(match, box.y + border, box.h - 2 * border)
  }
  function show(i: number, beside = false) {
    at = (i + all.length) % all.length
    const s = all[at]
    match = findMatch(s.id)
    clearTimeout(waits)
    turned = target = push = 0
    sheet = undefined
    over = leaving = eager = false
    paper?.clear()
    dialog.classList.remove('reached', 'curling', 'live', 'leaving')
    layout()
    image.src = './' + s.thumb
    image.alt = s.title
    dialog.querySelector('.credit')!.innerHTML = credit(s)
    const place = s.place && places.find((p) => p.ref === s.place),
      go = el('goPhoto')
    el('comparePhoto').hidden = el('stepIn').hidden = !match
    // One without a camera has nothing behind it, and leads to its place in the fair.
    go.hidden = !!match || !place
    go.onclick = () => {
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
    // The corner is up from the start, on the small picture until the large one is there.
    if (match) {
      const small = new Image()
      small.src = image.src
      small
        .decode()
        .then(() => {
          if (all[at] !== s || sheet) return
          sheet = small
          if (beside) turned = resting(loading)
          rest()
        })
        .catch(() => {})
    }
    if (!large.src) return
    large
      .decode()
      .then(() => {
        if (all[at] !== s) return
        // The small picture stays until the large one is there.
        image.src = large.src
        sheet = large
        rest()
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
      host.shown()
      gone(last)
      if (eager) void enter()
      else rest()
    }
    waits = window.setTimeout(look, 100)
  }

  /** Brings the corner to where it stands by itself. */
  function rest() {
    if (!dialog.open || !match || leaving) return
    lift(over || eager ? open : resting(dialog.classList.contains('live') ? loaded : loading))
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
    // No slower than the glide into the fair (main.ts), or the card would still be there at its end.
    const dt = Math.min(0.07, Math.max(0, now - before) / 1000)
    before = now
    turned += (target - turned) * (still.matches ? 1 : 1 - Math.exp(-dt * (leaving ? 7 : 5.5)))
    if (leaving) push += dt * reach(box) * (0.2 + 2.6 * Math.max(0, turned - 0.8))
    if (Math.abs(target - turned) < 0.0008) turned = target
    dialog.classList.toggle('curling', turned > 0)
    const changing = paper.draw(sheet, box, border, turned, push)
    if (turned !== target || leaving || changing) turning = requestAnimationFrame(frame)
  }
  const inHole = (e: MouseEvent) =>
    turned > 0 &&
    e.clientX > box.x &&
    e.clientX < box.x + box.w &&
    e.clientY > box.y &&
    e.clientY < box.y + box.h &&
    depth(box, e.clientX, e.clientY) < Math.max(turned, target) * reach(box)
  function reachFor(on: boolean) {
    if (over === on || leaving || !match) return
    over = on
    dialog.classList.toggle('reached', on)
    rest()
  }

  async function enter() {
    if (leaving || !match) return
    if (!dialog.classList.contains('live')) {
      eager = true
      return rest()
    }
    clearTimeout(waits)
    dialog.classList.remove('reached')
    leaving = true
    dialog.classList.add('leaving')
    lift(1.15)
    await host.enter()
    leaving = false
    shut()
  }
  const step = (by: number) => {
    if (leaving) return
    show(at + by, true)
    for (const part of [card, el('cardCurl')])
      part.animate([{ opacity: 0, translate: `${by * 40}px` }, {}], {
        duration: 260,
        easing: 'ease-out',
      })
  }
  el('closePhoto').onclick = () => shut()
  el('stepIn').onclick = () => void enter()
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
    if (!(e.target as Element).closest('a, button') && inHole(e)) void enter()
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
    last.hidden = true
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
      if (still.matches) return
      behind.animate([{ opacity: 0 }, {}], { duration: 320, easing: 'ease-out' })
      // The sheet with the corner covers the window and moves along with the card.
      const first = start ?? {
        x: box.x + box.w * 0.03,
        y: box.y + box.h * 0.03,
        width: box.w * 0.94,
        height: box.h * 0.94,
      }
      const across = first.width / box.w,
        down = first.height / box.h
      for (const [part, x, y] of [
        [card, box.x, box.y],
        [el('cardCurl'), 0, 0],
      ] as const)
        part.animate(
          [
            {
              opacity: start ? 1 : 0,
              transformOrigin: '0 0',
              transform: `translate(${first.x - x - (box.x - x) * across}px,${first.y - y - (box.y - y) * down}px) scale(${across},${down})`,
            },
            { transformOrigin: '0 0', transform: 'none' },
          ],
          { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' },
        )
    },
    close: shut,
    /**
     * Keeps the picture that the walk has just drawn before it, until the next one can take its place.
     * One that is still there from before stays.
     */
    keep(view: HTMLCanvasElement, then: () => void) {
      const fades = last.getAnimations()
      if (!last.hidden && !fades.length) return then()
      for (const fade of fades) fade.cancel()
      copied(view, last, (is) => {
        last.hidden = !is || !dialog.open
        then()
      })
    },
    /** The photograph that is open, as it stands in the address. */
    shows: () => (dialog.open ? all[at]?.id : undefined),
  }
}
