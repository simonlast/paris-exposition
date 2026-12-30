import './tour.css'
import { button, el, escape, icon } from '../icons.ts'
import { departure, findMatch, photoPath, thumbPath, type Match } from '../matches.ts'
import { credit, sources } from '../sources.ts'
import type { View } from '../../world/model.ts'
import { stops, type Stop } from './stops.ts'
import { voice } from './voice.ts'

const thumb = (id: string) => thumbPath(findMatch(id)!)
const rad = Math.PI / 180

/** Where a stop is seen from: its own spot, or that of its first photograph. */
export function standpoint(stop: Stop): View {
  return stop.view ? { ...stop.view } : departure(findMatch(stop.photos[0])!, 1.6).view
}

/**
 * The guided tour: a card beside the scene that tells the story of a place, and flies there. One can
 * look around and walk off at any moment. The card stays, and the next stop starts from wherever one is.
 */
export function tour(host: {
  /** Flies to a view. `ahead` is a photograph near the stop that comes next. */
  fly: (to: View, ahead?: Match) => void
  open: (m: Match) => void
  /** Whether the visitor still stands where the last flight ended, and looks the same way. */
  rests: () => boolean
  /** Another stop, or the end of the tour. */
  changed: () => void
}) {
  const card = document.createElement('aside')
  card.id = 'tour'
  card.setAttribute('aria-label', 'Guided tour')
  card.innerHTML = `${button('endTour', 'End the tour', 'X')}
 <button id="tourPhoto"><img alt="" draggable="false"></button>
 <div id="tourPhotos"></div>
 <h2></h2>
 <div id="tourStory" tabindex="0"><div id="tourText"></div><small id="tourCredit"></small></div>
 <footer>${button('tourBack', 'Previous stop', 'ChevronLeft')}
  <button id="listen"></button>
  ${button('tourNext', 'Next stop', 'ChevronRight')}
  <div id="tourStops">${stops
    .map(
      (s, i) =>
        `<button data-stop="${i}" aria-label="${escape(s.title)}" title="${escape(s.title)}"><img src="${thumb(s.photos[0])}" alt="" draggable="false"></button>`,
    )
    .join('')}</div>
 </footer>`
  const photo = card.querySelector<HTMLImageElement>('#tourPhoto img')!
  const part = <T extends HTMLElement>(id: string) => card.querySelector<T>('#' + id)!
  let at = -1,
    shown = '',
    onward = 0
  const teller = voice({
    changed: () => {
      const on = teller.on()
      part('listen').innerHTML = `${icon(on ? 'Pause' : 'Play', 18)} ${on ? 'Pause' : 'Listen'}`
      card.classList.toggle('telling', on)
    },
    // Whoever only listens is taken on. Whoever looks around by then stays.
    ended() {
      if (at < stops.length - 1 && host.rests())
        onward = window.setTimeout(() => {
          if (!host.rests()) return
          teller.play()
          go(at + 1)
        }, 2500)
    },
  })

  /** Turns the view so that its middle lies in the middle of what the card leaves free. */
  function beside(v: View): View {
    const box = card.getBoundingClientRect(),
      half = innerHeight / 2 / Math.tan((innerWidth < innerHeight ? 35 : 27.5) * rad)
    return box.width < innerWidth * 0.8
      ? { ...v, yaw: v.yaw + Math.atan((innerWidth - box.left) / 2 / half) / rad }
      : { ...v, pitch: v.pitch - Math.atan((innerHeight - box.top) / 2 / half) / rad }
  }
  function picture(id: string) {
    const m = findMatch(id)!
    shown = id
    photo.src = thumbPath(m)
    photo.alt = m.name + ' in 1925'
    part('tourPhoto').setAttribute('aria-label', 'Open the photograph of ' + m.name)
    const large = new Image()
    large.src = photoPath(m)
    large
      .decode()
      .then(() => shown === id && (photo.src = large.src))
      .catch(() => {})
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
      if (n === at) b.scrollIntoView({ block: 'nearest', inline: 'center' })
    }
    teller.about(stop.id, stop.text)
    host.changed()
  }
  function go(i: number) {
    if (!stops[i]) return
    show(i)
    const next = stops[i + 1]
    host.fly(beside(standpoint(stops[i])), next && findMatch(next.photos[0]))
  }
  function end() {
    if (at < 0) return
    clearTimeout(onward)
    teller.stop()
    card.remove()
    document.body.classList.remove('touring')
    at = -1
    host.changed()
  }
  part('endTour').onclick = end
  part('tourPhoto').onclick = () => {
    teller.pause()
    host.open(findMatch(shown)!)
  }
  part('tourBack').onclick = () => go(at - 1)
  part('tourNext').onclick = () => go(at + 1)
  part('listen').onclick = () => (teller.on() ? teller.pause() : teller.play())
  part('tourPhotos').onclick = (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-photo]')
    if (b) picture(b.dataset.photo!)
  }
  part('tourStops').onclick = (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-stop]')
    if (b) go(Number(b.dataset.stop))
  }
  part('listen').innerHTML = `${icon('Play', 18)} Listen`
  return {
    /** Opens the card. A link to a stop already shows its view, so it stays where one is. */
    start(id?: string) {
      el('app').append(card)
      document.body.classList.add('touring')
      const i = stops.findIndex((s) => s.id === id)
      if (i < 0) go(0)
      else show(i)
    },
    end,
    pause: () => teller.on() && teller.pause(),
    telling: () => teller.on(),
    /** The stop that is open, as it stands in the address. */
    stop: () => stops[at]?.id,
  }
}
