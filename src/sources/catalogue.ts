import kahn from '../../research/sources/albert-kahn.json' with { type: 'json' }
import bridge from '../../research/sources/bridge.json' with { type: 'json' }
import esplanade from '../../research/sources/esplanade.json' with { type: 'json' }
import cours from '../../research/sources/cours.json' with { type: 'json' }
import articles from '../../research/sources/articles.json' with { type: 'json' }
import boutiques from '../../research/sources/boutiques.json' with { type: 'json' }
import outlying from '../../research/sources/outlying.json' with { type: 'json' }
import press from '../../research/sources/press.json' with { type: 'json' }
import report from '../../research/sources/report.json' with { type: 'json' }
import general from '../../research/sources/general.json' with { type: 'json' }
import materials from '../../research/sources/materials.json' with { type: 'json' }
import licenceFile from '../../research/sources/licences.json' with { type: 'json' }
import subjectFile from '../../research/sources/subjects.json' with { type: 'json' }
import { future, type Target } from '../future.ts'
import { places } from '../model.ts'

// One record for everything the reconstruction rests on. The format is
// described in research/sources/README.md. Facts already held by the image
// index or the research targets are read from there and never copied.
export type SourceType =
  'photograph' | 'film' | 'plan' | 'plate' | 'article' | 'scan' | 'material' | 'drawing'
export type Entry = {
  type?: SourceType
  title?: string
  maker?: string
  date?: string
  archive?: string
  link?: string
  licence?: string
  colour?: boolean
  state?: 'demolition' | 'later'
  shows?: string
  supports: string[]
  image?: string
  // A picture held by its archive, opened only on request.
  large?: string
  scan?: string
  files?: string[]
}
export type Source = Entry & { id: string; type: SourceType; title: string }
export type Subject = {
  id: string
  name: string
  kind: string
  x?: number
  z?: number
  place?: string
  documented?: string
  guessed?: string
}
export type ImageRecord = {
  id: string
  title: string
  collection: string
  url: string
  license?: string
  author?: string
  date?: string
  museum?: string
  scan?: [number, number] | number[]
}
type Terms = { url: string | null; show: boolean; label?: string; note?: string }

export const licences = licenceFile as Record<string, Terms>
export const files: Record<string, Record<string, Entry>> = {
  'albert-kahn': kahn as Record<string, Entry>,
  bridge: bridge as Record<string, Entry>,
  esplanade: esplanade as Record<string, Entry>,
  press: press as Record<string, Entry>,
  cours: cours as Record<string, Entry>,
  articles: articles as Record<string, Entry>,
  boutiques: boutiques as Record<string, Entry>,
  outlying: outlying as Record<string, Entry>,
  report: report as Record<string, Entry>,
  general: general as Record<string, Entry>,
  materials: materials as Record<string, Entry>,
}

// Commons gives surnames first and mid-sentence titles.
const names: Record<string, string> = { 'Léon Auguste': 'Auguste Léon', 'Dumas Roger': 'Roger Dumas' }
const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const clean = (title: string) =>
  title
    .replace(/^L['’][Ee]xposition des [Aa]rts [Dd]écoratifs,? */, '')
    .replace(/ - A\w+\.jpg$|\.(jpg|jpeg|png)$/i, '')

function fromTarget(t: Target): Partial<Entry> {
  const [maker, archive] = t.credit.split(' · ')
  return {
    type: t.id.startsWith('CNAM') ? (t.kind === 'Exhibition plan' ? 'plan' : 'plate') : 'photograph',
    title: t.title,
    state: t.kind === 'Later detail' ? 'later' : undefined,
    maker: archive ? maker : undefined,
    archive: archive ?? maker,
    link: t.source,
    licence: Object.keys(licences).find((k) => licences[k].url === t.licenseUrl) ?? t.license,
    shows: t.locator,
    image: t.preview?.replace(/^\.\//, ''),
  }
}
function fromIndex(p: ImageRecord): Partial<Entry> {
  if (!p.license) return {}
  return {
    type: 'photograph',
    title: upper(clean(p.title)),
    maker: names[p.author ?? ''] ?? p.author,
    date: p.date,
    archive: p.collection === 'Albert-Kahn' ? 'Musée départemental Albert-Kahn' : p.collection,
    link: p.museum || p.url,
    licence: p.license,
    colour: p.collection === 'Albert-Kahn',
    image: 'photos/' + p.id + '.jpg',
    ...(p.scan ? { scan: 'photos/full/' + p.id + '.jpg' } : {}),
  }
}

export function catalogue(index: ImageRecord[]): Source[] {
  const sources = new Map<string, Partial<Source>>()
  // Later records win. A held picture replaces the harvested one.
  const add = (id: string, entry: Partial<Entry>) => {
    const known = sources.get(id)
    const facts = Object.fromEntries(
      Object.entries(entry).filter(([, v]) => v !== undefined && v !== ''),
    )
    sources.set(id, {
      ...known,
      ...facts,
      id,
      supports: [...new Set([...(known?.supports ?? []), ...(entry.supports ?? [])])],
    })
  }
  for (const t of future) add(t.id, fromTarget(t))
  for (const file of Object.values(files)) for (const id in file) add(id, file[id])
  for (const p of index) if (p.license) add(p.id, fromIndex(p))
  return [...sources.values()] as Source[]
}

// Every place on the plan is a subject, together with the named works,
// gardens and gates that have no plan number of their own.
export function subjects(): Map<string, Subject> {
  const notes = subjectFile as Record<string, Partial<Subject>>
  const all = new Map<string, Subject>()
  for (const p of places)
    if (!all.has(p.ref))
      all.set(p.ref, { id: p.ref, name: p.name, kind: p.kind, x: p.x, z: p.z, ...notes[p.ref] })
  for (const [id, s] of Object.entries(notes)) if (!all.has(id)) all.set(id, { id, ...s } as Subject)
  return all
}

export const thumb = (s: Source) =>
  (s.image || s.large) && licences[s.licence ?? '']?.show ? 'photos/thumbs/' + s.id + '.webp' : undefined
