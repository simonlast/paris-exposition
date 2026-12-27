// Where a shader of the card reads each of its loose numbers, worked out from the finished
// WGSL alone. It shares nothing with src/marquetry/glsl.ts, which says where to write them.
const up = (n, to) => Math.ceil(n / to) * to
const plain = { f32: 4, i32: 4, u32: 4 }

/** Each number or list of them: its name, first byte, how many, and bytes from one to the next. */
export function placesOf(wgsl, binding) {
  const block = wgsl.match(
    RegExp(`@group\\(0\\)\\s*@binding\\(${binding}\\)\\s*var<uniform>\\s+\\w+\\s*:\\s*(\\w+)`),
  )
  if (!block) return { size: 0, list: [] }
  const structs = new Map(
    [...wgsl.matchAll(/struct (\w+) \{([^}]*)\}/g)].map(([, name, body]) => [
      name,
      [...body.matchAll(/((?:@\w+\([^)]*\)\s*)*)(\w+)\s*:\s*(.+?),?\s*(?=\n|$)/g)],
    ]),
  )
  const other = new Map([...wgsl.matchAll(/alias (\w+) = ([^;]+);/g)].map((m) => [m[1], m[2]]))
  function of(type) {
    if (other.has(type)) return of(other.get(type))
    if (plain[type]) return { size: 4, align: 4 }
    const list = type.match(/^array<(.+),\s*(\d+)u?>$/)
    if (list) {
      const one = of(list[1])
      const step = up(one.size, one.align)
      return { size: step * list[2], align: one.align, one, count: +list[2], step }
    }
    const matrix = type.match(/^mat(\d)x(\d)/)
    if (matrix) {
      const align = matrix[2] === '2' ? 8 : 16
      return { size: matrix[1] * up(4 * matrix[2], align), align }
    }
    const vector = type.match(/^vec(\d)/)
    if (vector) return { size: 4 * vector[1], align: vector[1] === '2' ? 8 : 16 }
    if (!structs.has(type)) throw Error('A type nobody knows: ' + type)
    let size = 0,
      align = 1
    const fields = structs.get(type).map(([, told, name, type]) => {
      const its = of(type)
      const own = (what, usual) => +(told.match(RegExp(`@${what}\\((\\d+)`))?.[1] ?? usual)
      const at = up(size, own('align', its.align))
      size = at + own('size', its.size)
      align = Math.max(align, own('align', its.align))
      return { name, at, ...its }
    })
    return { size: up(size, align), align, fields }
  }
  const list = []
  const walk = (fields, from) => {
    for (const { name, at, fields: inner, one, count = 1, step = 0 } of fields)
      if (inner) walk(inner, from + at)
      else if (one?.fields) for (let i = 0; i < count; i++) walk(one.fields, from + at + i * step)
      else list.push({ name, offset: from + at, count, stride: step })
  }
  const whole = of(block[1])
  walk(whole.fields, 0)
  return { size: whole.size, list }
}

/** What is written in one place and read in another. */
export function misplaced(wgsl, binding, { size, list }) {
  const read = placesOf(wgsl, binding)
  if (!read.size) return []
  const wrong = read.size > size ? [`${size} bytes are written, ${read.size} are read`] : []
  if (read.list.length !== list.length)
    return [...wrong, `${list.length} numbers are written, ${read.list.length} are read`]
  read.list.forEach(({ offset, count, stride }, i) => {
    const to = list[i]
    if (to.offset !== offset || to.count !== count || (count > 1 && to.stride !== stride))
      wrong.push(
        `${to.name} is written at ${to.offset}, ${to.count} by ${to.stride}, and read at ${offset}, ${count} by ${stride}`,
      )
  })
  return wrong
}
