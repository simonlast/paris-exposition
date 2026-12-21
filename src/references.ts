import { icon, escape, plain, el, button } from './icons'
import { findMatch, type Match } from './matches'
import { future, type Target } from './future'
import { stops, places } from './model'

export const sources = [
  [
    'The master plan',
    'Charles Plumet · Steedman Architectural Library',
    'https://cdm17210.contentdm.oclc.org/digital/collection/steedman/id/145',
    'South-up site plan and numbered key. The basis for the model and interactive map.',
  ],
  [
    'Plan d’ensemble · High-resolution scan',
    'Steedman Architectural Library · Plate 1',
    'https://cdm17210.contentdm.oclc.org/iiif/2/steedman:145/full/full/0/default.jpg',
    'Open the original 3,129 × 2,521 image to inspect the plots and plate numbers.',
  ],
  [
    'Paris 1925 · L’Art déco et ses architectes',
    'Cité de l’architecture et du patrimoine · p. 16',
    'https://www.citedelarchitecture.fr/sites/default/files/documents/2025-10/dossier_pedagogique_paris_1925_lart_deco_et_ses_architectes.pdf#page=16',
    'A second reading of the site plan and a selection of architectural projects.',
  ],
  [
    'Les boutiques du pont Alexandre III',
    'Musée des Arts Décoratifs · Paris',
    'https://dr.madparis.fr/les-boutiques-du-pont-alexandre-iii',
    'Numbered shop fronts, window displays, furnishings and retail design.',
  ],
  [
    'The bridge as a street of shops',
    'Camille Napolitano · École nationale des chartes · p. 9',
    'https://www.chartes.psl.eu/sites/default/files/public/media/document/2026-02/08-napolitano_cjm2020-23-02-2026.pdf#page=9',
    'A visitor guide describes 44 shops, two 5.5 m galleries and 11 m pylons. Compare this account with the photographs.',
  ],
  [
    'Pont Alexandre III · Structure',
    'Association française de génie civil',
    'https://www.afgc.asso.fr/history-heritage/pont-alexandre-iii-a-paris/',
    'Engineering reference for the 160 m crossing, 40 m deck and 17 m piers.',
  ],
  [
    'La Science et la Vie · May 1925',
    'Conservatoire numérique des Arts et Métiers',
    'https://cnum.cnam.fr/pgi/redir.php?ident=SCVIE.095&onglet=c',
    'Contemporary account of the construction and the four 30 m wine towers.',
  ],
  [
    'Les Sources de France',
    'Musée Lalique',
    'https://www.musee-lalique.com/decouvrir/expositions-temporaires/2025-rene-lalique-architecte-et-decorateur/2025-contenus-additionnels/statuettes-sources-de-france/',
    'Structure, figure count and height of the glass fountain.',
  ],
  [
    'The exhibition in motion',
    'Musée des Arts Décoratifs · Film',
    'https://dr.madparis.fr/video-l-exposition-de-1925',
    'Moving images for checking silhouettes, scale and public life.',
  ],
  [
    'Inauguration de la péniche-aquarium',
    'CNRS Images · Film',
    'https://images.cnrs.fr/video/6535',
    'The exhibition viewed from the river, including a floating exhibit.',
  ],
  [
    'Pont Alexandre III at night',
    'Paris Musées · Collections',
    'https://parismuseescollections.paris.fr/de/node/1021108',
    'Night view for a future lighting study.',
  ],
  [
    'Exposition des Arts Décoratifs · Vue de nuit',
    'Paris Musées · Collections',
    'https://parismuseescollections.paris.fr/en/node/337348',
    'A second nighttime reference from a Paris album.',
  ],
  [
    'The exhibition collection',
    'Musée des Arts Décoratifs · Research portal',
    'https://dr.madparis.fr/L-exposition-internationale-des-Arts-Decoratifs-et-industriels-modernes-de',
    'Photographs, publications and archival documents grouped by subject.',
  ],
  [
    'The exhibition in 1925',
    'Wikimedia Commons · Catalogue',
    'https://commons.wikimedia.org/wiki/Category:Exposition_internationale_des_Arts_d%C3%A9coratifs_et_industriels_modernes',
    'Image sources include the Musée Albert-Kahn, BnF and Rijksmuseum. Individual files carry separate terms.',
  ],
  [
    'Rapport général · Section artistique et technique',
    'Cnum · Official report',
    'https://cnum.cnam.fr/pgi/redir.php?ident=4XAE94.2&onglet=i',
    'Use the Plates tab for individual entries from volumes 1 through 13.',
  ],
  [
    'Survey notes and credits',
    'Reconstruction project · GitHub',
    'https://github.com/simonlast/paris-exposition/blob/main/research/README.md',
    'Registration checks, uncertainties, credits and research methods. Modern controls © OpenStreetMap contributors.',
  ],
]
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

export function archive(data: Records, open: (p: Photo) => void) {
  const gallery = data.images
    .filter((p) => p.license)
    .sort(
      (a, b) =>
        Number(!!findMatch(b.id)) - Number(!!findMatch(a.id)) || Number(!!b.scan) - Number(!!a.scan),
    )
  const tabs = ['Photographs', 'Image index', 'Report plates', 'Sources', 'Research targets']
  const counts = [gallery.length, data.images.length, data.plates.length, sources.length, future.length]
  let tab = 0,
    page = 0
  el('archive').innerHTML =
    `<div class="wrap"><div class="intro"><div><div class="eyebrow">Research collection</div><h2>Historical archive</h2></div>
 <label class="search">${icon('Search')}<input type="search" id="query" placeholder="Search the archive" aria-label="Search the archive"></label></div>
 <div class="tabs">${tabs.map((t, i) => `<button data-tab="${i}">${t} <small>${counts[i].toLocaleString('en-US')}</small></button>`).join('')}</div>
 <p id="scope"></p><section id="results"></section><div id="pages"></div></div>`
  const query = el<HTMLInputElement>('query')
  function display() {
    const q = plain(query.value.trim()).split(/\s+/)
    const match = (s: string) => q.every((part) => plain(s).includes(part))
    document
      .querySelectorAll<HTMLElement>('[data-tab]')
      .forEach((b, i) => b.setAttribute('aria-pressed', String(i === tab)))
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
        if (photo) b.onclick = () => open(photo)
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
    (b, i) =>
      (b.onclick = () => {
        tab = i
        page = 0
        display()
      }),
  )
  query.oninput = () => {
    page = 0
    display()
  }
  display()

  return {
    save(params: URLSearchParams) {
      params.set('tab', String(tab))
      params.set('page', String(page))
      if (query.value) params.set('q', query.value.slice(0, 140))
    },
    restore(params: URLSearchParams) {
      const t = Number(params.get('tab')),
        n = Number(params.get('page'))
      tab = tabs[t] ? t : 0
      page = Number.isInteger(n) && n >= 0 ? n : 0
      query.value = (params.get('q') || '').slice(0, 140)
      display()
    },
  }
}

// A source sheet can document a shop before we have a measured camera.
export function showSheet(t: Target) {
  const box = el<HTMLDialogElement>('lightbox')
  // Set the crop before loading. A cached image can decode before its
  // load event runs, exposing the top left of the sheet for a frame.
  const image = document.createElement('img')
  image.alt = t.title
  if (t.detail) {
    const [x, y, w, h, width] = t.detail
    const frame = document.createElement('div')
    frame.className = 'shop-detail'
    frame.style.aspectRatio = w + '/' + h
    frame.style.width = `min(92vw,${Math.min(870, w * 1.8)}px,${(60 * w) / h}dvh)`
    image.style.width = (width * 100) / w + '%'
    image.style.left = (-x * 100) / w + '%'
    image.style.top = (-y * 100) / h + '%'
    frame.append(image)
    box.replaceChildren(frame)
  } else box.replaceChildren(image)
  image.src = t.full!
  box.insertAdjacentHTML(
    'beforeend',
    `${button('closePhoto', 'Close photograph', 'X')}<section><h3>${escape(t.title)}${t.detail ? ' · Detail' : ''}</h3><div class="credit">${escape(t.credit)}<br>${link(t.full!, t.size!)} · ${link(t.source, 'Archive')} · ${link(t.licenseUrl!, t.license!)}</div></section>`,
  )
  el('closePhoto').onclick = () => box.close()
  box.showModal()
}
