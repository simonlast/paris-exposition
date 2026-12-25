declare const __FILES__: Record<string, string>
declare const __HOME__: string
// Marks from vite.config.mjs. Tests and tools that skip Vite have none.
const marks = typeof __FILES__ === 'undefined' ? {} : __FILES__
const home = typeof __HOME__ === 'undefined' ? '' : __HOME__

// The address of a file in public/, which changes when its contents do. A
// new release then never pairs its code with pictures from an older one.
export const file = (path: string) => addressOf(path, marks, home)

// Scripts, and what they hold in words, stay with the page, as a worker must come from there.
export const moves = /\.(webp|jpe?g|png|bin|ktx2)$/
/** With a home of their own (tools/home.mjs), pictures and lists of numbers are asked for there. */
export function addressOf(path: string, marks: Record<string, string>, home: string) {
  const name = path.replace(/^\.\//, '')
  const mark = marks[name]
  if (!mark) return path
  const [kind] = moves.exec(name) ?? []
  if (!home || !kind) return path + '?' + mark
  // The servers near a visitor only keep files of some kinds, which a ktx2 is not.
  return `${home}/public/${name.slice(0, -kind.length)}-${mark}${kind === '.ktx2' ? '.ktx2.bin' : kind}`
}
