import './tour.css'
import { button, el, escape, icon } from '../icons.ts'
import { departure, findMatch, thumbPath, type Match } from '../matches.ts'
import { credit, sources } from '../sources.ts'
import type { View } from '../../world/model.ts'
import { stops, type Stop } from './stops.ts'
import { voice } from './voice.ts'

/** Where a stop is seen from: its own spot, or that of its first photograph. */
export function standpoint(stop: Stop): View {
  return stop.view ? { ...stop.view } : departure(findMatch(stop.photos[0])!, 1.6).view
}

/**
 * The guided tour flies to a place and tells its story once one is there. All that shows is a narrow card
 * at the lower edge. It opens for whoever wants to read. One can look around and walk off at any moment,
 * and the next stop starts from wherever one is. Once nothing is told any more and one has walked off,
 * the card goes, and the small bar that stands there goes on with the same stop.
 */
export function tour(host: {
  /** Flies to a view. `ahead` is a photograph near the stop that comes next. */
  fly: (to: View, ahead?: Match) => void
  flies: () => boolean
  open: (m: Match) => void
  /** Whether the visitor still stands where the last flight ended, and looks the same way. */
  rests: () => boolean
  /** Whether they have gone elsewhere since. */
  left: () => boolean
  /** Another stop, or the end of the tour. */
  changed: () => void
}) {
  const card = document.createElement('aside')
  card.id = 'tour'
  card.setAttribute('aria-label', 'Guided tour')
  card.innerHTML = `<div id="tourMore" hidden>
  <div id="tourStory" tabindex="0"><div id="tourText"></div><div id="tourPhotos"></div><small id="tourCredit"></small></div>
 </div>
 <div id="tourBar">
  <button id="tourRead" aria-controls="tourMore" aria-expanded="false"><img alt="" draggable="false"><h2></h2><small>Read</small></button>
  ${button('tourBack', 'Previous stop', 'ChevronLeft')}
  <button id="listen" class="quiet"></button>
  ${button('tourNext', 'Next stop', 'ChevronRight')}
  <div id="tourStops" aria-hidden="true">${'<i></i>'.repeat(stops.length)}</div>
 </div>`
  const photo = card.querySelector<HTMLImageElement>('#tourRead img')!
  const part = <T extends HTMLElement>(id: string) => card.querySelector<T>('#' + id)!
  let at = -1,
    last = 0,
    watching = 0,
    onward = 0,
    // Each story begins by itself, until somebody stops one.
    aloud = true,
    arriving = 0
  function paint() {
    const on = teller.on() || !!arriving
    part('listen').innerHTML = icon(on ? 'Pause' : 'Play', 22)
    part('listen').setAttribute('aria-label', on ? 'Pause' : 'Listen')
  }
  const teller = voice({
    changed: () => paint(),
    // Whoever only listens is taken on. Whoever looks around by then stays.
    ended() {
      if (at < stops.length - 1 && host.rests())
        onward = window.setTimeout(() => host.rests() && go(at + 1), 2500)
    },
  })
  /** The story begins once the flight is over. */
  function arrive() {
    clearTimeout(onward)
    clearInterval(arriving)
    arriving = window.setInterval(() => {
      if (host.flies()) return
      hold()
      teller.play()
      paint()
    }, 150)
    paint()
  }
  function hold() {
    clearInterval(arriving)
    arriving = 0
  }
  function quiet() {
    hold()
    clearTimeout(onward)
    teller.pause()
    paint()
  }

  /** Who took the photographs of a stop, and where its story comes from. */
  function credits(i: number) {
    const link = ([name, url]: string[]) =>
      `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(name)}</a>`
    const told = `Story: ${stops[i].sources.map(link).join('\u00a0· ')}`
    const line = part('tourCredit')
    line.innerHTML = told
    sources()
      .then((all) => {
        if (at !== i) return
        const taken = stops[i].photos.flatMap((id) => all.filter((s) => s.id === id)).map(credit)
        line.innerHTML = [...taken.map((c) => `Photograph: ${c}`), told].join('<br>')
      })
      .catch(() => {})
  }
  function show(i: number) {
    clearTimeout(onward)
    hold()
    at = i
    const stop = stops[at]
    card.querySelector('h2')!.textContent = stop.title
    part('tourText').innerHTML = stop.text.map((p) => `<p>${escape(p)}</p>`).join('')
    const pictures = stop.photos.map((id) => findMatch(id)!)
    photo.src = thumbPath(pictures[0])
    part('tourPhotos').innerHTML = pictures
      .map(
        (m) =>
          `<button data-photo="${m.id}" aria-label="Open the photograph of ${escape(m.name)}"><img src="${thumbPath(m)}" alt="" draggable="false"></button>`,
      )
      .join('')
    credits(i)
    part('tourStory').scrollTop = 0
    part<HTMLButtonElement>('tourBack').disabled = !at
    part<HTMLButtonElement>('tourNext').disabled = at === stops.length - 1
    for (const [n, b] of [...part('tourStops').children].entries()) {
      b.classList.toggle('now', n === at)
    }
    teller.about(stop.id)
    if (aloud) arrive()
    else paint()
    host.changed()
  }
  function go(i: number) {
    if (!stops[i]) return
    const next = stops[i + 1]
    show(i)
    host.fly(standpoint(stops[i]), next && findMatch(next.photos[0]))
  }
  function end() {
    if (at < 0) return
    quiet()
    clearInterval(watching)
    last = at
    card.remove()
    document.body.classList.remove('touring')
    at = -1
    host.changed()
  }
  part('tourBack').onclick = () => go(at - 1)
  part('tourNext').onclick = () => go(at + 1)
  part('listen').onclick = () => {
    aloud = !(teller.on() || arriving)
    if (aloud) arrive()
    else quiet()
  }
  function read(on: boolean) {
    part('tourMore').hidden = !on
    card.querySelector('#tourRead small')!.textContent = on ? 'Close' : 'Read'
    part('tourRead').setAttribute('aria-expanded', String(on))
  }
  part('tourRead').onclick = () => read(!!part('tourMore').hidden)
  part('tourPhotos').onclick = (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-photo]')
    // The voice goes on while one looks at a photograph.
    if (b) host.open(findMatch(b.dataset.photo!)!)
  }
  return {
    /** Opens the card. A link to a stop already shows its view, so it stays where one is. */
    start(id?: string) {
      aloud = true
      read(false)
      el('app').append(card)
      document.body.classList.add('touring')
      const i = stops.findIndex((s) => s.id === id)
      if (i < 0) go(last)
      else show(i)
      teller.allow()
      clearInterval(watching)
      watching = window.setInterval(() => {
        if (!teller.on() && !arriving && host.left()) end()
      }, 500)
    },
    end,
    pause: quiet,
    telling: () => teller.on(),
    /** The stop that is open, as it stands in the address. */
    stop: () => stops[at]?.id,
  }
}
