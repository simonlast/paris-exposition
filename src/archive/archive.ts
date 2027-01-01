import { again } from '../loading/arrive.ts'
import { el } from './icons'
import { findMatch } from './matches'
import { sources, type Source } from './sources'
import type { postcards } from './postcard/postcard.ts'

const batch = 40
const pictures = (all: Source[]) =>
  all
    .filter((s) => s.thumb && s.type !== 'material')
    .sort((a, b) => Number(!!findMatch(b.id)) - Number(!!findMatch(a.id)))
type Cards = ReturnType<typeof postcards>
// One continuous wall of postcards. Those with a camera in the scene come first. Each opens large, and
// what that takes is fetched once somebody looks at the wall.
export function archive(host: Parameters<typeof postcards>[0]) {
  const root = el('archive')
  root.innerHTML =
    '<div id="wall"></div><p id="credits"><a href="https://github.com/simonlast/paris-exposition/blob/main/research/README.md" target="_blank" rel="noopener noreferrer">Sources and credits</a> · Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a></p>'
  const wall = el('wall'),
    end = el('credits')
  let photos: Source[] = [],
    shown = 0
  let cards: Cards | undefined, fetching: Promise<Cards> | undefined
  const fetchCards = () =>
    (fetching ??= again(() => import('./postcard/postcard.ts')).then(
      ({ postcards }) => (cards = postcards(host)),
      (error) => {
        fetching = undefined
        throw error
      },
    ))

  function more() {
    const next = photos.slice(shown, shown + batch)
    for (const [i, s] of next.entries()) {
      const tile = document.createElement('button')
      tile.className = 'tile'
      tile.dataset.photo = s.id
      tile.style.setProperty('--ratio', String(s.w / s.h))
      tile.setAttribute('aria-label', s.title)
      const img = new Image(s.w, s.h)
      img.loading = 'lazy'
      img.decoding = 'async'
      img.alt = ''
      img.src = './' + s.thumb
      tile.append(img)
      const at = shown + i
      tile.onclick = () => void show(at, tile)
      wall.append(tile)
    }
    shown += next.length
    if (shown >= photos.length) observer.disconnect()
  }
  // Append well before the end comes into view, and keep going while a tall
  // screen still has room.
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return
      more()
      observer.unobserve(end)
      if (shown < photos.length) observer.observe(end)
    },
    { root, rootMargin: '1600px' },
  )

  async function show(i: number, from?: Element) {
    try {
      ;(await fetchCards()).open(photos, i, from)
    } catch (error) {
      console.warn('The postcards could not load', error)
    }
  }

  let opened = false
  return {
    // The list is only fetched once someone looks at it.
    open() {
      if (opened) return
      opened = true
      void fetchCards().catch(() => {})
      sources()
        .then((all) => {
          photos = pictures(all)
          observer.observe(end)
        })
        .catch(() => {
          opened = false
          wall.textContent = 'The photographs could not load. Reload the page to try again.'
        })
    },
    /** One postcard, over whatever is open. */
    async view(id: string, from?: Element) {
      const all = photos.length ? photos : (photos = pictures(await sources()))
      const i = all.findIndex((s) => s.id === id)
      if (i >= 0) await show(i, from)
    },
    close: () => cards?.close(),
    keep: (view: HTMLCanvasElement, then: () => void) => (cards ? cards.keep(view, then) : then()),
    shows: () => cards?.shows(),
  }
}
