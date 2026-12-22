import { icon, escape, plain, el, button } from './icons'
import { findMatch, type Match } from './matches'
import { future, type Target } from './future'
import { stops, places } from './model'
import general from '../research/sources/general.json'
import type { Entry } from './sources/catalogue'
import type { Sources } from './sources/panel'

// Plans, reports, films and reading, straight from the catalogue.
export const sources = Object.values(general as Record<string, Entry>).map((s) => [
  s.title!,
  [s.maker, s.archive].filter((t, i, all) => t && all.indexOf(t) === i).join(' · '),
  s.link!,
  s.shows!,
])
export type Photo = {
  id: string
  title: string
  collection: string
  author?: string
  license?: string
  date?: string
  url: string
  museum?: string
  scan?: [number, number]
}
export type Records = { images: Photo[]; plates: [number, string, string][] }
export const link = (url: string, title: string) =>
  `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(title)} ${icon('ArrowUpRight', 15)}</a>`
const clean = (s: string) =>
  s
    .replace(/^L['’]Exposition des [Aa]rts [Dd]écoratifs,? /i, '')
    .replace(/ - A\d+[XS]*.jpg$|\.(jpg|jpeg|png)$/i, '')
export function credit(p: Photo) {
  const bnf = p.collection === 'BnF · Gallica'
  const institution = bnf
    ? 'Bibliothèque nationale de France'
    : p.collection === 'Albert-Kahn'
      ? 'Département des Hauts-de-Seine, musée Albert-Kahn'
      : escape(p.collection)
  const terms =
    p.license === 'Public domain'
      ? 'Public domain'
      : link(
          p.license === 'CC0 1.0'
            ? 'https://creativecommons.org/publicdomain/zero/1.0/'
            : 'https://creativecommons.org/licenses/by-sa/4.0/',
          p.license || 'Terms',
        )
  const scan = p.scan
    ? '<br>' + link('./photos/full/' + p.id + '.jpg', 'Full scan · ' + p.scan.join(' × '))
    : ''
  return `<small class="credit">${escape(p.author || '')} · ${escape(p.date || '')} · ${p.id}<br>${institution}<br>${p.museum ? link(p.museum, bnf ? 'Gallica record' : 'Museum record') + ' · ' : ''}${link(p.url, 'Wikimedia Commons')} · ${terms}${scan}</small>`
}
// A printed sheet stays credited beside its crop.
export function plateSource(m: Match, label: string) {
  const t = m.plate && future.find((v) => v.id === m.id)
  return t ? link(t.source, label).replace('<a', `<a title="${escape(t.credit)}"`) : escape(label)
}
export function photoDialog(
  p: Photo,
  go: (i: number) => void,
  visit: (i: number) => void,
  align: (m: Match) => void,
) {
  const m = findMatch(p.id)
  const dialog = el<HTMLDialogElement>('lightbox')
  const stop = stops.findIndex((s) => s.photo === p.id),
    site = places.findIndex((s) => s.photo === p.id)
  dialog.className = ''
  dialog.onkeydown = null
  dialog.innerHTML = `${button('closePhoto', 'Close photograph', 'X')}<img src="./photos/${p.id}.jpg" alt="${escape(p.title)}"><section><h3>${escape(clean(p.title))}</h3>${credit(p)}${m ? '<button class="solid" id="matchPhoto">' + (m.scope ? 'Camera study' : 'Match photo') + ' · ' + m.name + ' ' + icon('Frame') + '</button>' : stop >= 0 || site >= 0 ? '<button class="solid" id="goPhoto">Visit location ' + icon('ArrowUpRight') + '</button>' : ''}</section>`
  el('closePhoto').onclick = () => dialog.close()
  if (m)
    el('matchPhoto').onclick = () => {
      dialog.close()
      align(m)
    }
  else if (stop >= 0 || site >= 0)
    el('goPhoto').onclick = () => {
      dialog.close()
      if (stop >= 0) go(stop)
      else visit(site)
    }
  dialog.showModal()
}
function targetRow(t: Target) {
  const image =
    t.preview && t.full
      ? `<a href="${escape(t.full)}" target="_blank" rel="noopener noreferrer" aria-label="Open full photograph ${escape(t.id)}"><img loading="lazy" src="${escape(t.preview)}" alt=""></a>`
      : ''
  const licence = t.license && t.licenseUrl ? link(t.licenseUrl, t.license) : ''
  const dimensions = t.full && t.size ? link(t.full, t.size) : (t.size ?? '')
  return `<article class="futureRow" data-target="${escape(t.id)}">${image}
    <div><small>${escape(t.kind)} · ${escape(t.id)}</small>
    <h3>${escape(t.title)}</h3>
    <p>${escape(t.question)}</p>
    <p>${escape(t.credit)}</p>
    <div class="targetLinks">${link(t.source, t.locator)} ${dimensions} ${licence}
    ${findMatch(t.id)?.scope ? `<button data-related="${escape(t.id)}">Camera study · ${escape(t.id)}</button>` : ''}
    <button data-related="${escape(t.related)}">Related view · ${escape(t.related)}</button></div></div></article>`
}

export function archive(
  data: Records,
  open: (p: Photo) => void,
  align: (m: Match) => void,
  load: () => Promise<Sources>,
) {
  const gallery = data.images
    .filter((p) => p.license)
    .sort(
      (a, b) =>
        Number(!!findMatch(b.id)) - Number(!!findMatch(a.id)) || Number(!!b.scan) - Number(!!a.scan),
    )
  const tabs = ['Photographs', 'Image index', 'Report plates', 'Sources', 'Research targets', 'By place']
  // Older links number the first five tabs, so the opening one is added last.
  const placed = 5
  const shown = [placed, 0, 1, 2, 3, 4]
  const counts = [gallery.length, data.images.length, data.plates.length, sources.length, future.length, 0]
  let tab = placed,
    page = 0
  el('archive').innerHTML =
    `<div class="wrap"><div class="intro"><div><div class="eyebrow">Research collection</div><h2>Historical archive</h2></div>
 <label class="search">${icon('Search')}<input type="search" id="query" placeholder="Search the archive" aria-label="Search the archive"></label></div>
 <div class="tabs">${shown.map((i) => `<button data-tab="${i}">${tabs[i]} <small>${counts[i] ? counts[i].toLocaleString('en-US') : ''}</small></button>`).join('')}</div>
 <p id="scope"></p><section id="results"></section><div id="pages"></div></div>`
  const query = el<HTMLInputElement>('query')
  function display() {
    const q = plain(query.value.trim()).split(/\s+/)
    const match = (s: string) => q.every((part) => plain(s).includes(part))
    document
      .querySelectorAll<HTMLElement>('[data-tab]')
      .forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.tab) === tab)))
    if (tab === placed) {
      el('scope').textContent =
        'Every source behind the scene, grouped by the building, artwork or garden it supports. Pictures marked Compare open beside the matching view.'
      el('pages').innerHTML = ''
      el('results').className = 'byPlace'
      void load().then((s) => {
        if (tab !== placed) return
        const count = document.querySelector(`[data-tab="${placed}"] small`)
        if (count) count.textContent = s.total.toLocaleString('en-US')
        s.places(el('results'), query.value, '')
      })
      return
    }
    const records =
      tab === 0
        ? gallery
        : tab === 1
          ? data.images
          : tab === 2
            ? data.plates
            : tab === 3
              ? sources
              : future
    const hits = records.filter((r) =>
      match(
        Array.isArray(r)
          ? r.join(' ')
          : 'kind' in r
            ? [r.id, r.title, r.kind, r.credit, r.locator, r.related, r.question, r.license].join(' ')
            : [r.title, r.collection, r.author, r.id, r.date, findMatch(r.id)?.name].join(' '),
      ),
    )
    page = Math.min(page, Math.max(0, Math.ceil(hits.length / 24) - 1))
    const slice = hits.slice(24 * page, 24 * page + 24)
    el('scope').textContent =
      (query.value ? hits.length + ' matches · ' : '') +
      [
        'Photographs from Musée Albert-Kahn, BnF and Musée Carnavalet. Open a plate for credits and available full scans.',
        'Selected Commons collections include related objects, later views and dismantling. Check each record before using it as evidence.',
        'Official report, volumes 1–13. The illustrations include comparative examples outside the fair. Opens at Cnum.',
        'Plans, research, film and documentation used to interpret the grounds.',
        'Research targets include provisional angles and close-ups. Later photographs help check surviving details. Camera studies open this photograph. Related views open a different photograph of the same area.',
      ][tab]
    el('results').className = tab === 0 ? 'gallery' : 'rows'
    el('results').innerHTML =
      slice
        .map((r, i) => {
          if (!Array.isArray(r)) {
            if ('kind' in r) return targetRow(r)
            if (!tab)
              return `<button class="photo" data-photo="${i}"><img loading="lazy" src="./photos/${r.id}.jpg" alt=""><span>${findMatch(r.id) ? '<strong>' + (findMatch(r.id)?.scope ? 'Camera study · ' : 'Match photo · ') + findMatch(r.id)?.name + '</strong>' : escape(clean(r.title))}</span><small>${r.id} · ${escape(r.date || '')}</small></button>`
            return `<article><small>${escape(r.collection)}</small>${link(r.url, clean(r.title))}</article>`
          }
          return `<article><small>${tab === 2 ? 'Vol. ' + r[0] : escape(String(r[1]))}</small>${link(String(r[2]), String(tab === 2 ? r[1] : r[0]))}${r[3] ? '<p>' + escape(String(r[3])) + '</p>' : ''}</article>`
        })
        .join('') || '<p>No matches in this section. Try a pavilion name in French or another tab.</p>'
    el('results')
      .querySelectorAll<HTMLButtonElement>('button.photo')
      .forEach((b, i) => (b.onclick = () => open(slice[i] as Photo)))
    el('results')
      .querySelectorAll<HTMLButtonElement>('[data-related]')
      .forEach((b) => {
        const photo = gallery.find((p) => p.id === b.dataset.related)
        const plate = findMatch(b.dataset.related!)
        if (photo) b.onclick = () => open(photo)
        else if (plate) b.onclick = () => align(plate)
      })
    el('pages').innerHTML =
      hits.length > 24
        ? `${button('back', 'Previous results', 'ChevronLeft')}${page + 1} / ${Math.ceil(hits.length / 24)}${button('nextPage', 'Next results', 'ChevronRight')}`
        : ''
    if (hits.length > 24) {
      el<HTMLButtonElement>('back').disabled = !page
      el<HTMLButtonElement>('nextPage').disabled = (page + 1) * 24 >= hits.length
      el('back').onclick = () => {
        page--
        display()
      }
      el('nextPage').onclick = () => {
        page++
        display()
      }
    }
    el('archive').scrollTop = 0
  }
  document.querySelectorAll<HTMLElement>('[data-tab]').forEach(
    (b) =>
      (b.onclick = () => {
        tab = Number(b.dataset.tab)
        page = 0
        display()
      }),
  )
  query.oninput = () => {
    page = 0
    display()
  }
  // The catalogue is read when the archive is first opened.
  if (document.body.dataset.page === 'archive') display()

  return {
    display,
    save(params: URLSearchParams) {
      params.set('tab', String(tab))
      params.set('page', String(page))
      if (query.value) params.set('q', query.value.slice(0, 140))
    },
    restore(params: URLSearchParams) {
      const t = Number(params.get('tab')),
        n = Number(params.get('page'))
      tab = params.has('tab') && tabs[t] ? t : placed
      page = Number.isInteger(n) && n >= 0 ? n : 0
      query.value = (params.get('q') || '').slice(0, 140)
      display()
    },
  }
}
