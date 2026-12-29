// In the page, at rest at a place once all is right: how much of what foresee() asks for a view really needs.
//   await page.evaluate(readFileSync('overask.js', 'utf8'))
(async () => {
  const joined = renderProbe.joined, { without } = joined.chooser(), by = new Map()
  for (const { shape } of joined.store().present()) {
    const where = shape.source.where?.[0]
    if (where !== undefined) by.set(where, shape)
  }
  const list = (await joined.foresee(true)) ?? [], sum = { shapes: list.length, steps: 0, MB: 0, needed: 0, neededMB: 0, notAsked: 0, notAskedMB: 0 }
  const asked = new Map(), over = []
  for (const [where, runs] of list) {
    const shape = by.get(where), some = new Set(); let extra = 0
    for (let i = 0; i < runs.length; i += 2) for (let k = 0; k < runs[i + 1]; k++) some.add(runs[i] + k)
    asked.set(where, some)
    // A step also serves those that stand on it.
    const used = new Set(), pass = (s) => { if (!used.has(s)) { used.add(s); for (const u of shape.under[s]) pass(u) } }
    for (let s = 0; s < shape.here.length; s++) if (without(shape, s).seen > 1) pass(s)
    for (const s of some) {
      const mb = shape.bytes[s] / 1e6
      sum.steps++; sum.MB += mb
      if (used.has(s)) { sum.needed++; sum.neededMB += mb } else extra += mb
    }
    over.push([where, +extra.toFixed(2), some.size, used.size, [...shape.ball ?? []].map((v) => +v.toFixed(1))])
  }
  for (const [where, shape] of by) for (let s = 0; s < shape.here.length; s++)
    if (without(shape, s).seen > 1 && !asked.get(where)?.has(s)) { sum.notAsked++; sum.notAskedMB += shape.bytes[s] / 1e6 }
  over.sort((a, b) => b[1] - a[1])
  return { sum, over: over.slice(0, 60) }
})()
