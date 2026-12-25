import { button, el, escape } from '../app/icons'
import { findMatch, type Match } from './matches'
import { places, type Place } from '../world/model'
import { credit, sources, type Source } from './sources'

const batch = 40
const pictures = (all: Source[]) =>
  all
    .filter((s) => s.thumb && s.type !== 'material')
    .sort((a, b) => Number(!!findMatch(b.id)) - Number(!!findMatch(a.id)))
// One continuous wall of photographs. Those with a camera in the scene come
// first and open straight into the comparison. The rest open large.
export function archive(compare: (m: Match) => void, visit: (p: Place) => void) {
  const root = el('archive')
  root.innerHTML =
    '<div id="wall"></div><p id="credits"><a href="https://github.com/simonlast/paris-exposition/blob/main/research/README.md" target="_blank" rel="noopener noreferrer">Sources and credits</a> · Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a></p>'
  const wall = el('wall'),
    end = el('credits')
  const dialog = el<HTMLDialogElement>('lightbox')
  let photos: Source[] = [],
    shown = 0,
    index = 0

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
      tile.onclick = () => {
        const m = findMatch(s.id)
        if (m) compare(m)
        else show(at)
      }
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

  function show(i: number, step = 1) {
    index = (i + photos.length) % photos.length
    // Photographs with a comparison have their own viewer.
    while (findMatch(photos[index].id)) index = (index + step + photos.length) % photos.length
    const s = photos[index]
    const place = s.place && places.find((p) => p.ref === s.place)
    dialog.innerHTML = `<div class="plate"><img alt="${escape(s.title)}" src="./${s.thumb}" style="--ratio:${s.w / s.h}"></div>
 ${button('closePhoto', 'Close', 'X')}
 <footer><h2>${escape(s.title)}</h2><small class="credit">${credit(s)}</small>${place ? '<button id="goPhoto">Go there</button>' : ''}</footer>`
    el('closePhoto').onclick = () => dialog.close()
    if (place)
      el('goPhoto').onclick = () => {
        dialog.close()
        visit(place)
      }
    if (s.image) {
      // Hold the small picture until the large one is ready.
      const large = new Image()
      large.src = /^https?:/.test(s.image) ? s.image : './' + s.image
      large
        .decode()
        .then(() => {
          const img = dialog.querySelector('img')
          if (index === photos.indexOf(s) && img) img.src = large.src
        })
        .catch(() => {})
    }
    if (!dialog.open) dialog.showModal()
  }
  dialog.onclick = (e) => {
    if (e.target === dialog || (e.target as HTMLElement).className === 'plate') dialog.close()
  }
  dialog.onkeydown = (e) => {
    if (e.key === 'ArrowRight') show(index + 1)
    else if (e.key === 'ArrowLeft') show(index - 1, -1)
    else return
    e.preventDefault()
  }

  let opened = false
  return {
    // The list is only fetched once someone looks at it.
    open() {
      if (opened) return
      opened = true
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
    // One photograph without a comparison, over whatever is open.
    async view(id: string) {
      const all = photos.length ? photos : (photos = pictures(await sources()))
      const i = all.findIndex((s) => s.id === id)
      if (i >= 0) show(i)
    },
    close: () => dialog.close(),
  }
}
