import { el, escape, icon } from '../app/icons'
import { findMatch } from './matches'
import { sources, type Source } from './sources'
import { arrive } from '../loading/arrive.ts'

// One file for each photograph, public/data/notes/<id>.json, built from the
// notes in the repository. Everything but the sections may be missing.
type Notes = {
  sections: { title: string; text: string }[]
  // What the notes of other photographs say about this one.
  mentionedBy?: { id: string; text: string }[]
  scores?: { name: string; now?: number; expected?: number; best?: number; why?: string }[]
  history?: { release: string; score?: number; text: string }[]
}
const load = async (s: Source) => {
  const r = await arrive(`./data/notes/${encodeURIComponent(s.id)}.json?${s.notes}`)
  if (!r.ok) throw new Error(s.id + ' notes ' + r.status)
  return (await r.json()) as Notes
}

// The notes beside a comparison: fetched once someone opens them, and open
// until the comparison closes.
export function notes({ follow, moved }: { follow: (id: string) => void; moved: () => void }) {
  const panel = el('notes'),
    control = el('openNotes')
  let photo: Source | undefined,
    open = false,
    // Where to continue reading after going back.
    place = 0

  // [[A47208]] stands for a photograph: its small picture and its name.
  // The only other mark is a link to a source, [words](https://…).
  function mentions(text: string, all: Map<string, Source>) {
    const linked = escape(text).replace(
      /\[([^[\]]+)\]\((https?:\/\/[^\s()]+(?:\([^\s()]*\)[^\s()]*)*)\)/g,
      '<a class="mention" href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
    )
    return linked.replace(/\[\[([^[\]]+)\]\]/g, (_, id: string) => {
      if (id === photo?.id) return 'this photograph'
      const m = findMatch(id),
        s = all.get(id)
      if (!s?.thumb) return id
      const to = m ? `#0,0,94,29,0,0,1,-1,comparisons&match=${id}&notes=1` : s.link
      // The picture stays on the line of the first word.
      const [first, ...more] = escape(m?.name ?? s.title).split(' ')
      return `<a class="mention" data-photo="${id}" href="${escape(to)}"><span><img src="./${s.thumb}" alt="" width="${s.w}" height="${s.h}">${first}</span>${more.length ? ' ' : ''}${more.join(' ')}</a>`
    })
  }
  function page(n: Notes, all: Map<string, Source>) {
    const list = (items: string[], kind = '') =>
      items.length ? `<ul${kind}>${items.map((i) => `<li>${i}</li>`).join('')}</ul>` : ''
    const words = (text: string) =>
      text
        .split(/\n\s*\n/)
        .map((p) =>
          p.startsWith('• ')
            ? list(
                p
                  .split(/\n?• /)
                  .slice(1)
                  .map((i) => mentions(i, all)),
                ' class="dots"',
              )
            : `<p>${mentions(p, all)}</p>`,
        )
        .join('')
    const part = (title: string, body: string) => (body ? `<h3>${title}</h3>${body}` : '')
    const score = (s: NonNullable<Notes['scores']>[number]) =>
      escape(s.name) +
      (s.now === undefined ? '' : ' ' + s.now) +
      (s.expected === undefined ? '' : `, expected ${s.expected}`) +
      (s.best === undefined || s.best === s.now ? '' : `, best ${s.best}`)
    const scores = n.scores ?? []
    const history = (n.history ?? []).map(
      (h) =>
        `Release ${escape(h.release)}${h.score === undefined ? '' : ' · ' + h.score}. ${mentions(h.text, all)}`,
    )
    return (
      n.sections.map((s) => part(escape(s.title), words(s.text))).join('') +
      part(
        'In other notes',
        (n.mentionedBy ?? []).map((m) => `<p>${mentions(`[[${m.id}]]\n${m.text}`, all)}</p>`).join(''),
      ) +
      part(
        'Score',
        list([
          ...scores.filter((s) => s.why).map((s) => `${score(s)}<br>${mentions(s.why!, all)}`),
          ...[
            scores
              .filter((s) => !s.why)
              .map(score)
              .join(' · '),
          ].filter(Boolean),
        ]),
      ) +
      part('History', list(history))
    )
  }

  const visible = () => open && !!photo?.notes
  function update() {
    const s = photo
    control.hidden = !s?.notes
    control.setAttribute('aria-expanded', String(visible()))
    panel.hidden = !visible()
    moved()
    if (!s || !visible() || panel.dataset.photo === s.id) return
    panel.dataset.photo = s.id
    panel.innerHTML = ''
    Promise.all([load(s), sources()])
      .then(([n, all]) => page(n, new Map(all.map((x) => [x.id, x]))))
      .catch(() => '<p>The notes could not load.</p>')
      .then((html) => {
        if (panel.dataset.photo !== s.id) return
        const back = history.state?.followed
          ? `<button id="backNotes" class="quiet" aria-label="Back">${icon('ChevronLeft', 22)}</button>`
          : ''
        panel.innerHTML = back + html
        panel.scrollTop = place
        place = 0
      })
  }
  function set(to: boolean) {
    open = to
    if (!open) delete panel.dataset.photo
    update()
  }
  control.onclick = () => {
    set(!open)
    if (open) panel.focus({ preventScroll: true })
  }
  panel.onclick = (e) => {
    const target = e.target as Element
    if (target.closest('#backNotes')) return history.back()
    const link = target.closest<HTMLElement>('.mention[data-photo]')
    // With a modifier key the browser opens the address itself.
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault()
    follow(link.dataset.photo!)
    panel.focus({ preventScroll: true })
  }
  // These keys scroll the notes here. In the scene they walk.
  panel.onkeydown = (e) => {
    if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End| )$/.test(e.key)) e.stopPropagation()
  }
  return {
    panel,
    visible,
    set,
    // The photograph that is open, once its record is known.
    about(s?: Source) {
      photo = s
      update()
    },
    read: () => panel.scrollTop,
    resume: (at: number) => (place = at),
  }
}
