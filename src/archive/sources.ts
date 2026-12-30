import { file } from '../loading/files.ts'
import { escape } from './icons'
import { arrive } from '../loading/arrive.ts'

// Built by tools/sources.mjs from the catalogue in research/sources.
export type Source = {
  id: string
  title: string
  maker: string
  date: string
  archive: string
  link: string
  licence: string
  place: string | null
  type: string
  w: number
  h: number
  thumb: string | null
  image: string | null
  // What one sees in it, where the catalogue says so.
  shows?: string
  // A mark of the contents of its notes, if it has any. See src/archive/notes.ts.
  notes?: string
}
let loading: Promise<Source[]> | undefined
export const sources = () =>
  (loading ??= arrive(file('./data/sources.json')).then((r) => {
    if (!r.ok) throw new Error('sources.json ' + r.status)
    return r.json() as Promise<Source[]>
  }))

const terms: Record<string, string> = {
  'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
}
const link = (url: string, text: string) =>
  `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(text)}</a>`
// Every picture keeps its maker, holder and licence beside it.
export const credit = (s: Source) =>
  [
    [s.maker, s.date].filter(Boolean).map(escape).join(', '),
    // The link already carries the address that some holders ask for.
    link(s.link, s.archive.replace(/ [-–] https?:\S+$/, '')),
    terms[s.licence] ? link(terms[s.licence], s.licence) : escape(s.licence),
  ]
    .filter(Boolean)
    // No line begins with a dot.
    .join('\u00a0· ')
