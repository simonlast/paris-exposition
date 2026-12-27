// Which steps leave the store and come back while somebody walks, and why they left.
// In the page's console: const told = againOf(joined.store()); walk; JSON.stringify(told.end())
// A step that left was one of these when it went:
//   uses    a view needed it, by the last answer of the card (should never go)
//   lately  a view needed it in the last 16 answers, or it came then
//   round3  whoever turned round would miss it more than 3 times over, round1 more than once
//   none    nobody missed it
window.againOf = (store) => {
  const { reader, ask } = store
  const { turned } = reader
  const number = new Map(),
    who = new Map(),
    there = new Map(),
    left = new Map(),
    coming = new Set()
  const nameOf = (shape, s) => {
    if (!number.has(shape)) number.set(shape, number.size)
    return number.get(shape) * 2 ** 20 + s
  }
  const went = {},
    back = {},
    line = []
  const add = (to, key, bytes) => {
    const one = (to[key] ??= { steps: 0, MB: 0 })
    one.steps++
    one.MB += bytes / 1e6
  }
  store.ask = (shape, s, by, name) => {
    // As the store does, the first one counts until it has come.
    if (!shape.state[s]) who.set(nameOf(shape, s), name)
    return ask(shape, s, by, name)
  }
  const now = () => reader.heard()
  let heard = -1
  reader.turned = (shape, s) => {
    const name = nameOf(shape, s),
      bytes = shape.bytes[s]
    // One that was given up before it came has not left.
    const givenUp = !shape.state[s] && coming.delete(name)
    if (shape.state[s] === 1) coming.add(name)
    if (shape.here[s]) {
      coming.delete(name)
      if (!there.has(name)) {
        there.set(name, now())
        const before = left.get(name)
        if (before)
          add(back, `${before.why}, had by ${before.who}, back by ${who.get(name)}, ${now() - before.at < 4 ? 'under 4' : now() - before.at < 16 ? 'under 16' : 'over 16'} answers`, bytes)
      }
    } else if (!shape.state[s] && !givenUp) {
      const why =
        (reader.uses(shape, s) ? 'uses ' : '') +
        (reader.lately(shape, s) ? 'lately ' : '') +
        (reader.round(shape, s) > 3 ? 'round3' : reader.round(shape, s) > 1 ? 'round1' : '') || 'none'
      const known = who.get(name) ?? 'earlier'
      add(went, `${why}, had by ${known}`, bytes)
      left.set(name, { why, who: known, at: now() })
      there.delete(name)
    }
    if (now() !== heard) {
      heard = now()
      const mb = (n) => Math.round(n / 1e6)
      line.push([Math.round(performance.now()), mb(store.used), mb(store.read), mb(store.around), mb(store.passes), mb(store.spare()), +store.strain.toFixed(2), +store.wide.toFixed(2), +store.crowded(), +store.full(), mb(store.sent)])
    }
    return turned(shape, s)
  }
  return {
    end() {
      store.ask = ask
      reader.turned = turned
      const tidy = (o) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1].MB - a[1].MB).slice(0, 14).map(([k, v]) => [k, `${v.steps} steps, ${v.MB.toFixed(1)} MB`]))
      return { went: tidy(went), back: tidy(back), line: { of: 'ms used read around passes spare strain wide crowded full sent', each: line } }
    },
  }
}
