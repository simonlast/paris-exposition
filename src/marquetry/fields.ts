/** What programs have for each name, and where. */
export type Numbered = {
  /** The numbers of each stage. */
  data: { i: Int32Array }[]
  locations: Map<string, { places: Span[] }>
}
export type Span = {
  stage: number
  offset: number
  stride: number
  count: number
  rows: number
  columns: number
}

/** One name in a program: its number, and where its value is, in each stage that has it. */
export type Field = { id: number; stage: number; words: Uint32Array; places: Place[] }
type Place = { stage: number; words: Uint32Array }
/** Where a value is among the numbers of its stage, in words. */
function* wordsOf({ offset, stride, count, rows, columns }: Span) {
  for (let n = 0; n < count; n++)
    for (let c = 0; c < columns; c++)
      for (let r = 0; r < rows; r++) yield (offset + n * stride) / 4 + 4 * c + r
}

export function fieldsIn() {
  // Names get numbers, as there are a hundred in each program and a few draws are compared
  // whole in every frame.
  const ids = new Map<string, number>()
  const idOf = (name: string) => {
    let id = ids.get(name)
    if (id === undefined) ids.set(name, (id = ids.size))
    return id
  }
  const known = new WeakMap<Numbered, Field[]>()
  function fieldsOf(program: Numbered) {
    let fields = known.get(program)
    if (!fields) {
      known.set(program, (fields = []))
      const seen = new Set<object>()
      for (const [name, at] of program.locations) {
        if (seen.has(at) || !at.places.length) continue
        seen.add(at)
        const places = at.places.map((place) => ({
          stage: place.stage,
          words: Uint32Array.from(wordsOf(place)),
        }))
        fields.push({ id: idOf(name), ...places[0], places })
      }
    }
    return fields
  }
  return { idOf, fieldsOf }
}
