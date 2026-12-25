// GLSL hands a function copies of its own, which it may change. The translator knows no other way
// than to give each call a variable for every number handed over, and the function their addresses.
// A shader of a large scene has a thousand of those, and the card's makers read them all, in
// every program anew. Whatever a function only reads is handed over as it is here.

const word = '[A-Za-z_]\\w*'
const escaped = (text: string) => text.replace(/[$()*+.?[\\\]^{|}]/g, '\\$&')

/** The parts of a list, at the commas that stand in no bracket. */
function partsOf(list: string) {
  const parts: string[] = []
  let deep = 0,
    from = 0
  for (let i = 0; i <= list.length; i++) {
    const c = list[i]
    if ('([<'.includes(c ?? ' ')) deep++
    else if (')]>'.includes(c ?? ' ')) deep--
    else if (i === list.length || (c === ',' && !deep)) {
      if (list.slice(from, i).trim()) parts.push(list.slice(from, i).trim())
      from = i + 1
    }
  }
  return parts
}

/** From an opening bracket to the one that closes it. */
function closing(text: string, open: number) {
  let deep = 0
  for (let i = open; i < text.length; i++)
    if (text[i] === '(') deep++
    else if (text[i] === ')' && !--deep) return i
  return -1
}

/** Takes the WGSL of a stage in which every function stands before those that call it. */
export function plainly(wgsl: string) {
  // Which of a function's numbers are handed over as they are.
  const plain = new Map<string, boolean[]>()
  return wgsl.replace(/^fn (\w+)\([^\n]*\{\n[\s\S]*?\n\}$/gm, (whole, name: string) => {
    const calls = new RegExp(`(?<![\\w.])(${word})\\(`, 'g')
    let text = whole
    const start = text.indexOf('{\n')
    let head = text.slice(0, start),
      body = text.slice(start)
    // What it calls no longer wants addresses.
    let made = ''
    let from = 0
    for (let m; (m = calls.exec(body));) {
      const how = plain.get(m[1])
      if (!how?.includes(true)) continue
      const open = m.index + m[0].length - 1,
        end = closing(body, open)
      const args = partsOf(body.slice(open + 1, end)).map((arg, i) => {
        if (!how[i]) return arg
        const of = arg.match(/^\(?&(\w+)\)?$/)
        return of ? of[1] : `(*${arg.replace(/^\((\w+)\)$/, '$1')})`
      })
      made += body.slice(from, open + 1) + args.join(', ') + ')'
      from = calls.lastIndex = end + 1
    }
    body = made + body.slice(from)
    // A variable that is set once, just before the one place that reads it, is what it was set to.
    const lines = body.split('\n')
    const count = new Map<string, number>()
    for (const [n] of body.matchAll(/(?<![.\w])param\w*/g)) count.set(n, (count.get(n) ?? 0) + 1)
    const gone = new Set<number>(),
      declared = new Map<string, number>(),
      waiting = new Map<string, { value: string; at: number }>()
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      const put = line.match(/^ *(param\w*) = (.*);$/)
      const declares = line.match(/^ *var (param\w*): [^=]*;$/)
      if (declares) declared.set(declares[1], i)
      else if (
        put &&
        count.get(put[1]) === 3 &&
        declared.has(put[1]) &&
        /^[-\w.(), <>+*/]*$/.test(put[2])
      )
        waiting.set(put[1], { value: put[2], at: i })
      else if (/[{}]\s*$/.test(line)) waiting.clear()
      else if (waiting.size)
        lines[i] = line.replace(/(?<![.\w&])param\w*/g, (n) => {
          const w = waiting.get(n)
          if (!w) return n
          // What a variable held then may be another by now. Only what stays may move.
          if (!stays(w.value)) return n
          gone.add(w.at).add(declared.get(n)!)
          return w.value
        })
    }
    body = lines.filter((_, i) => !gone.has(i)).join('\n')
    // And what it only reads itself.
    const own = partsOf(head.slice(head.indexOf('(') + 1, closing(head, head.indexOf('('))))
    const how = own.map((p) => {
      const m = p.match(/^(\w+): ptr<function, (.*)>$/)
      if (!m) return false
      const n = escaped(m[1])
      const uses = body.match(new RegExp(`(?<![.\\w])${n}(?!\\w)`, 'g'))?.length ?? 0
      const reads = body.match(new RegExp(`\\(\\*${n}\\)`, 'g'))?.length ?? 0
      const written = new RegExp(`^ *\\(\\*${n}\\)[^\\n=]*[^\\n=!<>]?=(?!=)`, 'm').test(body)
      if (uses !== reads || written) return false
      head = head.replace(p, `${m[1]}: ${m[2]}`)
      body = body.replace(new RegExp(`\\(\\*${n}\\)`, 'g'), m[1])
      return true
    })
    plain.set(name, how)
    text = head + body
    return text
  })
}
// Numbers, and names that the translator gives to what never changes.
function stays(value: string) {
  return [...value.matchAll(/(?<![.\w])([A-Za-z_]\w*)/g)].every(
    ([, n]) => /^_e/.test(n) || /^(?:vec[234]|mat[234]x[234]|[fiu]32|bool|true|false)$/.test(n),
  )
}
