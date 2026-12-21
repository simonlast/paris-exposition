import { places, type Place, type View } from './model'
import { icon, button, el, plain, escape } from './icons'
import { type Photo } from './references'
import { drag } from './controls'
import type { chart } from './chart'
export function directoryUI(
  plan: HTMLCanvasElement,
  map: ReturnType<typeof chart>,
  getView: () => View,
  change: (name: string) => void,
  getPhoto: (id: string) => Photo | undefined,
  preview: (photo: Photo) => void,
  visit: (p: Place) => void,
) {
  const renderMap = () => map.draw(getView())
  drag(
    plan,
    (dx, dy) => {
      map.pan(dx, dy)
      renderMap()
    },
    (x, z) => choose(map.pick(map.unproject(x, z))),
  )
  plan.onwheel = (e) => {
    e.preventDefault()
    map.zoom(Math.exp(-0.0016 * e.deltaY), e.offsetX, e.offsetY)
    renderMap()
  }
  function choose(p?: Place, center = false) {
    map.select(p)
    el('choice').hidden = !p
    if (p) {
      if (center) map.locate(p, Math.min(3, 225 / Math.max(p.w, p.d)))
      const photo = getPhoto(p.photo)
      el('choice').innerHTML =
        `${button('dismiss', 'Clear selection', 'X')}${photo ? `<button id="openPhoto"><img src="./photos/${p.photo}.jpg" alt="${escape(photo.title)}"></button>` : ''}<div><small>PLAN Nº ${p.ref}</small><h3>${p.name}</h3><button id="jump">${icon('Footprints')}Visit in 3D ${icon('ArrowUpRight')}</button></div>`
      el('dismiss').onclick = () => choose()
      el('jump').onclick = () => visit(p)
      if (photo) el('openPhoto').onclick = () => preview(photo)
    }
    renderMap()
  }
  function directory() {
    const term = plain(el<HTMLInputElement>('find').value.trim())
    const refs = new Set<string>()
    const results = places.filter((p) => {
      const key = p.ref + '/' + p.name
      if (refs.has(key) || !plain(p.ref + ' ' + p.name).includes(term)) return false
      refs.add(key)
      return true
    })
    el('list').innerHTML =
      results
        .map((p) => `<button><small>${p.ref}</small>${p.name}${icon('ChevronRight', 15)}</button>`)
        .join('') || '<p>No matching locations.</p>'
    el('list')
      .querySelectorAll('button')
      .forEach(
        (b, i) =>
          (b.onclick = () => {
            choose(results[i], true)
            el('directory').classList.remove('expanded')
            el('find').blur()
          }),
      )
  }
  el('find').oninput = directory
  el('find').onfocus = () => el('directory').classList.add('expanded')
  plan.addEventListener('pointerdown', () => el('directory').classList.remove('expanded'))
  el('zoomIn').onclick = () => {
    map.zoom(1.5)
    renderMap()
  }
  el('zoomOut').onclick = () => {
    map.zoom(1 / 1.5)
    renderMap()
  }
  el('here').onclick = () => {
    map.locate(getView(), 1.9)
    choose()
  }
  el('fit').onclick = () => {
    map.fit()
    choose()
  }
  el('mini').onclick = () => {
    change('map')
    map.locate(getView(), 1.42)
    choose()
  }
  directory()
  return { choose, renderMap }
}
