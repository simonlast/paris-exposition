import './tour.css'
import { button, el, escape, icon } from '../icons.ts'
import { departure, findMatch, thumbPath, type Match } from '../matches.ts'
import { credit, sources } from '../sources.ts'
import type { View } from '../../world/model.ts'
import { stops, type Stop } from './stops.ts'
import { voice } from './voice.ts'

const thumb = (id: string) => thumbPath(findMatch(id)!)

/** Where a stop is seen from: its own spot, or that of its first photograph. */
export function standpoint(stop: Stop): View {
  return stop.view ? { ...stop.view } : departure(findMatch(stop.photos[0])!, 1.6).view
}

/**
 * The guided tour flies to a place and tells its story once one is there. All that shows is a narrow card
 * at the lower edge. It opens for whoever wants to read. One can look around and walk off at any moment.
 * The card stays, and the next stop starts from wherever one is.
 */
export function tour(host: {
  /** Flies to a view. `ahead` is a photograph near the stop that comes next. */
  fly: (to: View, ahead?: Match) => void
  flies: () => boolean
  open: (m: Match) => void
  /** Whether the visitor still stands where the last flight ended, and looks the same way. */
  rests: () => boolean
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
  <button id="tourPhoto"><img alt="" draggable="false"></button>
  <h2></h2>
  ${button('tourBack', 'Previous stop', 'ChevronLeft')}
  <button id="listen" class="quiet"></button>
  ${button('tourNext', 'Next stop', 'ChevronRight')}
  <button id="tourRead" aria-controls="tourMore" aria-expanded="false">Read</button>
  ${button('endTour', 'End the tour', 'X')}
  <div id="tourStops">${stops
    .map(
      (s, i) =>
        `<button data-stop="${i}" aria-label="${escape(s.title)}" title="${escape(s.title)}"></button>`,
    )
    .join('')}</div>
 </div>`
  const photo = card.querySelector<HTMLImageElement>('#tourPhoto img')!
  const part = <T extends HTMLElement>(id: string) => card.querySelector<T>('#' + id)!
  let at = -1,
    shown = '',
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

  function picture(id: string) {
    const m = findMatch(id)!
    shown = id
    photo.src = thumbPath(m)
    photo.alt = m.name + ' in 1925'
    part('tourPhoto').setAttribute('aria-label', 'Open the photograph of ' + m.name)
    for (const b of part('tourPhotos').querySelectorAll('button'))
      b.setAttribute('aria-pressed', String(b.dataset.photo === id))
    const told = stops[at].sources
      .map(
        ([name, url]) =>
          `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(name)}</a>`,
      )
      .join('\u00a0· ')
    const line = part('tourCredit')
    line.innerHTML = told
    sources()
      .then((all) => {
        const s = all.find((s) => s.id === id)
        if (s && shown === id) line.innerHTML = `Photograph: ${credit(s)}<br>Story: ${told}`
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
    part('tourPhotos').innerHTML =
      stop.photos.length > 1
        ? stop.photos
            .map(
              (id) =>
                `<button data-photo="${id}" aria-label="${escape(findMatch(id)!.name)}"><img src="${thumb(id)}" alt="" draggable="false"></button>`,
            )
            .join('')
        : ''
    picture(stop.photos[0])
    part('tourStory').scrollTop = 0
    part<HTMLButtonElement>('tourBack').disabled = !at
    part<HTMLButtonElement>('tourNext').disabled = at === stops.length - 1
    for (const [n, b] of [...part('tourStops').children].entries()) {
      b.setAttribute('aria-current', String(n === at))
    }
    teller.about(stop.id, stop.text)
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
    card.remove()
    document.body.classList.remove('touring')
    at = -1
    host.changed()
  }
  part('endTour').onclick = end
  // The voice goes on while one looks at the photograph.
  part('tourPhoto').onclick = () => host.open(findMatch(shown)!)
  part('tourBack').onclick = () => go(at - 1)
  part('tourNext').onclick = () => go(at + 1)
  part('listen').onclick = () => {
    aloud = !(teller.on() || arriving)
    if (aloud) arrive()
    else quiet()
  }
  function read(on: boolean) {
    part('tourMore').hidden = !on
    part('tourRead').textContent = on ? 'Close' : 'Read'
    part('tourRead').setAttribute('aria-expanded', String(on))
  }
  part('tourRead').onclick = () => read(!!part('tourMore').hidden)
  part('tourPhotos').onclick = (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-photo]')
    if (b) picture(b.dataset.photo!)
  }
  part('tourStops').onclick = (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-stop]')
    if (b) go(Number(b.dataset.stop))
  }
  return {
    /** Opens the card. A link to a stop already shows its view, so it stays where one is. */
    start(id?: string) {
      aloud = true
      read(false)
      teller.allow()
      el('app').append(card)
      document.body.classList.add('touring')
      const i = stops.findIndex((s) => s.id === id)
      if (i < 0) go(0)
      else show(i)
    },
    end,
    pause: quiet,
    telling: () => teller.on(),
    /** The stop that is open, as it stands in the address. */
    stop: () => stops[at]?.id,
  }
}
