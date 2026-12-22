import kahn from '../../research/sources/albert-kahn.json' with { type: 'json' }
import bridge from '../../research/sources/bridge.json' with { type: 'json' }
import esplanade from '../../research/sources/esplanade.json' with { type: 'json' }
import cours from '../../research/sources/cours.json' with { type: 'json' }
import outlying from '../../research/sources/outlying.json' with { type: 'json' }
import general from '../../research/sources/general.json' with { type: 'json' }
import materials from '../../research/sources/materials.json' with { type: 'json' }
import licenceFile from '../../research/sources/licences.json' with { type: 'json' }
import subjectFile from '../../research/sources/subjects.json' with { type: 'json' }
import { future, type Target } from '../future.ts'
import { places } from '../model.ts'
import { findMatch } from '../matches.ts'
import { localViews, museumViews, secondViews } from '../shopDisplays.ts'

// One record for everything the reconstruction rests on. The format is
// described in research/sources/README.md. Facts already held by the image
// index or the research targets are read from there and never copied.
export type SourceType =
  | 'photograph'
  | 'film'
  | 'plan'
  | 'plate'
  | 'article'
  | 'scan'
  | 'material'
  | 'drawing'
export type Entry = {
  type?: SourceType
  title?: string
  maker?: string
  date?: string
  archive?: string
  link?: string
  licence?: string
  colour?: boolean
  state?: 'demolition' | 'construction'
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
type Terms = { url: string | null; show: boolean; note?: string }

export const licences = licenceFile as Record<string, Terms>
export const files: Record<string, Record<string, Entry>> = {
  'albert-kahn': kahn as Record<string, Entry>,
  bridge: bridge as Record<string, Entry>,
  esplanade: esplanade as Record<string, Entry>,
  cours: cours as Record<string, Entry>,
  outlying: outlying as Record<string, Entry>,
  general: general as Record<string, Entry>,
  materials: materials as Record<string, Entry>,
}

const clean = (title: string) =>
  title
    .replace(/^L['’][Ee]xposition des [Aa]rts [Dd]écoratifs,? */, '')
    .replace(/ - A\w+\.jpg$|\.(jpg|jpeg|png)$/i, '')

function fromTarget(t: Target): Partial<Entry> {
  const [maker, archive] = t.credit.split(' · ')
  return {
    type: t.id.startsWith('CNAM')
      ? t.kind === 'Exhibition plan'
        ? 'plan'
        : 'plate'
      : 'photograph',
    title: t.title,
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
    title: clean(p.title),
    maker: p.author,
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
    const facts = Object.fromEntries(Object.entries(entry).filter(([, v]) => v !== undefined && v !== ''))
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
  for (const [id, s] of Object.entries(notes))
    if (!all.has(id)) all.set(id, { id, ...s } as Subject)
  return all
}

export const area = (s: Subject) => {
  const p = s.place ? places.find((q) => q.ref === s.place) : undefined
  const x = s.x ?? p?.x,
    z = s.z ?? p?.z
  if (s.kind === 'surface') return 'Surfaces and planting'
  if (x === undefined || z === undefined) return 'Not yet placed on the plan'
  if (z + 0.1 * x > 70) return 'Esplanade des Invalides'
  if (Math.abs(z + 0.1 * x) <= 70) return 'Bridge and river'
  if (x < -245) return 'Village français and beyond'
  return 'Cours-la-Reine and the gates'
}
export const areas = [
  'Bridge and river',
  'Esplanade des Invalides',
  'Cours-la-Reine and the gates',
  'Village français and beyond',
  'Not yet placed on the plan',
  'Surfaces and planting',
  'The whole exhibition',
]

export const thumb = (s: Source) =>
  (s.image || s.large) && licences[s.licence ?? '']?.show ? 'photos/thumbs/' + s.id + '.webp' : undefined

const order: SourceType[] = [
  'photograph',
  'plate',
  'drawing',
  'plan',
  'film',
  'article',
  'scan',
  'material',
]
// Comparison photographs first, then other colour views. Demolition last.
const rank = (s: Source) =>
  (findMatch(s.id) ? 0 : 4) +
  (thumb(s) ? 0 : 3) +
  (s.colour ? 0 : 1) +
  (s.state === 'demolition' ? 9 : 0) +
  order.indexOf(s.type) * 20
export const byRank = (a: Source, b: Source) => rank(a) - rank(b) || a.id.localeCompare(b.id)

export function sourcesFor(all: Source[], id: string, known: Map<string, Subject>) {
  const ids = new Set([id])
  // Works inside a building belong to its panel too.
  for (const s of known.values()) if (s.place === id) ids.add(s.id)
  return all.filter((s) => s.supports.some((r) => ids.has(r))).sort(byRank)
}
export function shopSources(all: Source[], shop: string) {
  const ids = [localViews[shop], museumViews[shop], secondViews[shop], 'CNAM-V-21', 'CNAM-V-22']
  return ids.flatMap((id) => all.filter((s) => s.id === id)).filter((s, i, a) => a.indexOf(s) === i)
}
