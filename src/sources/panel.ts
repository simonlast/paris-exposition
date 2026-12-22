import { button, el, escape, icon, plain } from '../icons'
import { findMatch, type Match } from '../matches'
import {
  area,
  areas,
  catalogue,
  licences,
  shopSources,
  sourcesFor,
  subjects,
  thumb,
  type ImageRecord,
  type Source,
  type Subject,
} from './catalogue'

type Actions = {
  align: (m: Match) => void
  // Open the panel for a place without moving the visitor.
  show: (id: string) => void
  visit: (s: Subject) => void
}
const away = (url: string, label: string) =>
  `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)} ${icon('ArrowUpRight', 14)}</a>`
const plural = (n: number, one: string, many = one + 's') => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`
const day = (s: Source) => [s.maker, s.date].filter(Boolean).join(' · ')

const kinds: Record<Source['type'], string> = {
  photograph: 'Photograph',
  film: 'Film',
  plan: 'Plan',
  plate: 'Report plate',
  article: 'Reading',
  scan: 'Survey scan',
  material: 'Surface scan',
  drawing: 'Drawing',
}

export function createSources(index: ImageRecord[], actions: Actions) {
  const all = catalogue(index)
  const known = subjects()
  const lists = new Map<string, Source[]>()
  const list = (id: string) => {
    if (!lists.has(id)) lists.set(id, sourcesFor(all, id, known))
    return lists.get(id)!
  }
  let shelf: Source[] = []

  function tile(s: Source) {
    const picture = thumb(s)
    const match = findMatch(s.id)
    const note = match ? 'Compare' : s.state === 'demolition' ? 'Demolition' : ''
    return `<button class="source${picture ? '' : ' bare'}" data-source="${escape(s.id)}" title="${escape(s.title)}" aria-label="${escape(kinds[s.type] + ' · ' + s.title)}">${
      picture
        ? `<img loading="lazy" decoding="async" src="./${picture}" alt="">`
        : `<span>${icon(s.type === 'article' ? 'BookOpen' : s.type === 'plan' ? 'Plan' : 'ExternalLink', 17)}${escape(s.title)}</span>`
    }${note ? `<em>${match ? icon('Columns2', 12) : ''}${note}</em>` : ''}</button>`
  }
  function wire(host: HTMLElement, items: Source[]) {
    host.querySelectorAll<HTMLButtonElement>('[data-source]').forEach((b) => {
      b.onclick = () => {
        shelf = items
        open(items.find((s) => s.id === b.dataset.source)!)
      }
    })
  }

  function open(s: Source) {
    const dialog = el<HTMLDialogElement>('lightbox')
    const terms = licences[s.licence ?? '']
    const allowed = !!terms?.show
    const match = findMatch(s.id)
    const small = thumb(s)
    // A picture kept by its archive is asked for only here. Its thumbnail
    // stands in until it arrives, and stays if it does not.
    const full = !allowed ? undefined : s.image ? './' + s.image : s.large
    const at = shelf.indexOf(s)
    const step = shelf.length > 1
    const about = s.supports.map((id) => known.get(id)).filter((p) => !!p)
    dialog.className = 'sourceView'
    dialog.innerHTML = `${button('closePhoto', 'Close source', 'X')}${
      small ? `<img src="./${small}" alt="${escape(s.title)}">` : ''
    }<section><small class="kind">${kinds[s.type]}${s.colour ? ' · colour' : ''}${
      s.state === 'demolition' ? ' · during demolition' : ''
    }</small><h3>${escape(s.title)}</h3>${s.shows ? `<p>${escape(s.shows)}</p>` : ''}
      <p class="credit">${[day(s), s.archive, s.id].filter(Boolean).map((t) => escape(t!)).join('<br>')}<br>${
        terms?.url ? away(terms.url, s.licence!) : escape(s.licence ?? '')
      }${allowed ? '' : ' · shown only at its archive'}</p>
      ${about.length ? `<div class="chips" aria-label="Supports">${about.map((p) => `<button data-subject="${escape(p.id)}">${escape(p.name)}</button>`).join('')}</div>` : ''}
      <div class="sourceActions">${
        match ? `<button class="solid" id="matchPhoto">${icon('Columns2')} Compare with the scene</button>` : ''
      }${s.link ? away(s.link, 'Open at the archive') : ''}${s.scan ? away(s.scan.startsWith('http') ? s.scan : './' + s.scan, 'Full scan') : ''}</div>
      ${step ? `<footer>${button('earlierSource', 'Previous source', 'ChevronLeft')}<span>${at + 1} / ${shelf.length}</span>${button('laterSource', 'Next source', 'ChevronRight')}</footer>` : ''}</section>`
    const image = dialog.querySelector('img')
    if (image && full) {
      const large = new Image()
      large.onload = () => {
        if (image.isConnected) image.src = large.src
      }
      large.src = full
    }
    el('closePhoto').onclick = () => dialog.close()
    if (match)
      el('matchPhoto').onclick = () => {
        dialog.close()
        actions.align(match)
      }
    dialog.querySelectorAll<HTMLButtonElement>('[data-subject]').forEach((b) => {
      b.onclick = () => {
        dialog.close()
        actions.show(b.dataset.subject!)
      }
    })
    if (step) {
      const turn = (d: number) => open(shelf[(at + d + shelf.length) % shelf.length])
      el('earlierSource').onclick = () => turn(-1)
      el('laterSource').onclick = () => turn(1)
    }
    dialog.onkeydown = (e) => {
      if (!step || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return
      e.preventDefault()
      el(e.key === 'ArrowLeft' ? 'earlierSource' : 'laterSource').click()
    }
    if (!dialog.open) dialog.showModal()
  }

  // What the sources establish, and what was filled in without them.
  function standing(s: Subject | undefined, items: Source[]) {
    if (!s || s.kind === 'surface') return ''
    const views = items.filter((i) => i.type === 'photograph' || i.type === 'plate').length
    const placed = s.x !== undefined || (s.place && known.get(s.place))
    const documented =
      s.documented ??
      (placed ? 'Its position comes from the 1925 plan.' : 'Its place on the grounds has not been found on the plan.')
    const guessed =
      s.guessed ??
      (!placed
        ? 'Nothing is built here yet.'
        : views
          ? 'Not yet checked against ' + (views === 1 ? 'the picture' : 'the pictures') + ' below. Treat its shape and colours as a guess.'
          : 'No picture has been found. Its shape, height and colours are a guess.')
    return `<dl class="standing"><dt>Documented</dt><dd>${escape(documented)}</dd><dt>Guessed</dt><dd>${escape(guessed)}</dd></dl>`
  }

  function evidence(host: HTMLElement, id: string, shop?: string) {
    const subject = known.get(id)
    const items = shop ? shopSources(all, shop) : list(id)
    const pictures = items.filter((s) => ['photograph', 'plate', 'drawing', 'film'].includes(s.type))
    const reading = items.filter((s) => !pictures.includes(s))
    const first = 9
    const draw = (whole: boolean) => {
      const shown = whole ? pictures : pictures.slice(0, first)
      host.innerHTML = `${shop ? '' : standing(subject, items)}${
        pictures.length
          ? `<h3>Pictures <small>${pictures.length}</small></h3><div class="sourceGrid">${shown.map(tile).join('')}</div>${
              shown.length < pictures.length
                ? `<button class="more">Show all ${pictures.length}</button>`
                : ''
            }`
          : ''
      }${
        reading.length
          ? `<h3>Plans and reading <small>${reading.length}</small></h3><ul class="reading">${reading
              .map(
                (s) =>
                  `<li><button data-source="${escape(s.id)}">${escape(s.title)}</button><small>${escape(kinds[s.type] + (s.archive ? ' · ' + s.archive : ''))}</small></li>`,
              )
              .join('')}</ul>`
          : ''
      }${shop ? '' : `<button class="more" data-general>Sources for the whole exhibition</button>`}`
      wire(host, items)
      const more = host.querySelector<HTMLButtonElement>('.more:not([data-general])')
      if (more) more.onclick = () => draw(true)
      const generalLink = host.querySelector<HTMLButtonElement>('[data-general]')
      if (generalLink)
        generalLink.onclick = () => {
          shelf = all.filter((s) => s.supports.includes('*'))
          open(shelf[0])
        }
    }
    draw(false)
  }

  // Every subject that has a source, grouped by part of the grounds.
  function places(host: HTMLElement, query: string, only: string) {
    const words = plain(query.trim()).split(/\s+/)
    const has = (text: string) => words.every((w) => plain(text).includes(w))
    const groups = [...known.values()]
      .filter((s) => !s.place || s.documented || s.kind === 'mural')
      .map((s) => ({ s, items: list(s.id), where: area(s) }))
    groups.push({
      s: { id: '*', name: 'The whole exhibition', kind: 'view' },
      items: all.filter((s) => s.supports.includes('*')),
      where: 'The whole exhibition',
    })
    const found = groups
      .map((g) => ({
        ...g,
        items: has(g.s.name + ' ' + g.s.id)
          ? g.items
          : g.items.filter((i) => has([i.title, i.id, i.maker, i.date, i.archive, i.shows, i.type].join(' '))),
      }))
      .filter((g) => g.items.length)
    const kept = found.filter((g) => !only || g.where === only)
    host.className = 'byPlace'
    host.innerHTML = `<div class="chips areas"><button data-area="" aria-pressed="${!only}">Everywhere</button>${areas
      .filter((a) => found.some((g) => g.where === a))
      .map((a) => `<button data-area="${escape(a)}" aria-pressed="${a === only}">${escape(a)}</button>`)
      .join('')}</div>${areas
      .filter((a) => kept.some((g) => g.where === a))
      .map(
        (a) =>
          `<h3 class="area">${escape(a)}</h3>${kept
            .filter((g) => g.where === a)
            .sort((p, q) => q.items.length - p.items.length)
            .map(
              (g) =>
                `<article data-place="${escape(g.s.id)}"><header><h4>${escape(g.s.name)}</h4><small>${plural(g.items.length, 'source')}</small>${
                  g.s.x !== undefined || g.s.place ? `<button class="go">${icon('Footprints', 15)} See it in the scene</button>` : ''
                }</header><div class="strip">${g.items.slice(0, 14).map(tile).join('')}${
                  g.items.length > 14 ? `<button class="source bare rest"><span>${g.items.length - 14} more</span></button>` : ''
                }</div></article>`,
            )
            .join('')}`,
      )
      .join('')}${kept.length ? '' : '<p>No sources match. Try a pavilion name in French, a maker or an archive.</p>'}`
    host.querySelectorAll<HTMLElement>('[data-place]').forEach((row) => {
      const g = kept.find((k) => k.s.id === row.dataset.place)!
      const strip = row.querySelector<HTMLElement>('.strip')!
      wire(strip, g.items)
      const rest = strip.querySelector<HTMLButtonElement>('.rest')
      if (rest)
        rest.onclick = () => {
          strip.innerHTML = g.items.map(tile).join('')
          strip.classList.add('open')
          wire(strip, g.items)
        }
      const go = row.querySelector<HTMLButtonElement>('.go')
      if (go) go.onclick = () => actions.visit(g.s)
    })
    host.querySelectorAll<HTMLButtonElement>('[data-area]').forEach((b) => {
      b.onclick = () => places(host, query, b.dataset.area!)
    })
    return kept.length
  }
  return { all, known, list, evidence, open, places, total: all.length }
}
export type Sources = ReturnType<typeof createSources>
