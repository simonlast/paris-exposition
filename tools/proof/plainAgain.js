// What turns plain again after a leap, on any build that has renderProbe (set it before the page's scripts).
// Run once in the page behind the door: page.evaluate(readFileSync('plainAgain.js', 'utf8')). Then go the route.
// plainAgain() gives what was found: one entry each time the eye's picture had nothing plain for a second and
// then had, with the shapes that were asked for, what left the store before, and whether the copies changed.
// Costs a little time in each picture, so take no times beside it.
;(() => {
  const { joined } = window.renderProbe
  const store = joined.store(),
    chooser = joined.chooser(),
    { reader, ask } = store,
    { turned } = reader
  const found = [],
    went = [],
    asks = []
  const here = new Map()
  const at = () => Math.round(performance.now())
  const names = new Map()
  const nameOf = (shape) => {
    if (names.has(shape)) return names.get(shape)
    let name
    for (const group of joined.groups ?? [])
      for (const item of group.items ?? [])
        if (item.held === shape)
          name ??= [item.mesh?.name, group.mesh?.material?.name].filter(Boolean).join(' / ')
    names.set(shape, name)
    return name
  }
  const tell = (shape, step) => ({ shape: shape.number, step, copies: shape.copies, name: nameOf(shape) })
  reader.turned = (shape, step) => {
    const key = shape.number + ':' + step,
      on = !!shape.here[step]
    if (here.get(key) === true && !on) {
      const { seen, around } = chooser.without(shape, step)
      // Over 1: somebody still needed it as it left.
      went.push({ at: at(), ...tell(shape, step), seen: +seen.toFixed(2), around: +around.toFixed(2) })
      if (went.length > 4000) went.splice(0, 1000)
    }
    here.set(key, on)
    return turned(shape, step)
  }
  store.ask = (shape, step, by, who = 'view') => {
    if (!shape.state[step]) {
      asks.push({ at: at(), who, by: +by.toFixed(1), shape, step })
      if (asks.length > 4000) asks.splice(0, 1000)
    }
    return ask(shape, step, by, who)
  }
  let calm = 0,
    last,
    eye = ''
  const look = () => {
    requestAnimationFrame(look)
    const { plain, rough, seen, frame } = joined.told()
    const now = at()
    if (plain) {
      if (calm && now - calm > 1000) {
        last = { at: now, calmFor: now - calm, plain, rough, seen, most: plain, used: store.used, strain: store.strain, crowded: store.crowded(), wide: store.wide }
        const mine = last
        found.push(mine)
        setTimeout(() => {
          const some = asks.filter((one) => one.at > mine.at - 300 && one.at < mine.at + 700)
          const by = {}
          for (const { who } of some) by[who] = (by[who] ?? 0) + 1
          mine.askedBy = by
          mine.asked = some.filter(({ who }) => who === 'eye').sort((a, b) => b.by - a.by).slice(0, 40).map(({ shape, step, ...one }) => {
            const before = went.findLast((w) => w.shape === shape.number && w.step === step)
            // Without `leftAgo` it was never there: then something new was chosen, or it is another shape.
            return { ...one, ...tell(shape, step), leftAgo: before && one.at - before.at, seenAsItLeft: before?.seen }
          })
          mine.wentBefore = went.filter((w) => w.at > mine.at - 15000 && w.at <= mine.at).length
        }, 800)
      }
      calm = 0
      if (last) ((last.most = Math.max(last.most, plain)), (last.lasted = now - last.at))
    } else calm ||= now
  }
  look()
  window.plainAgain = () => found
  return 'listening'
})()
