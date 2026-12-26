// What a jump waits for, picture by picture. In the page, opened with window.renderProbe = {} set
// before anything else: paste this, then
//   await leapTold('#0,183.6,-182.9,1.62,268,-6', 4)
// It gives one row per picture and a short sum; `copy(JSON.stringify(lastLeap))` for the file.
window.leapTold = async (hash, seconds = 4) => {
  const { joined } = window.renderProbe
  const store = joined.store()
  store.counts = {}
  const rows = []
  const tasks = []
  const watch = new PerformanceObserver((list) => {
    for (const { startTime, duration } of list.getEntries()) tasks.push([startTime, duration])
  })
  watch.observe({ type: 'longtask' })
  const from = performance.now(),
    sent = store.sent,
    had = performance.getEntriesByType('resource').length
  location.hash = hash
  while (performance.now() - from < 1000 * seconds) {
    const { asked, away, came, early } = store.queue()
    const { missed, rough, plain, seen, frame, chosen } = joined.told() ?? {}
    rows.push({
      t: Math.round(performance.now() - from),
      // What waits to be read, is being read, waits for the card, lacks what it stands on.
      asked, away, came, early,
      MB: +((store.sent - sent) / 1e6).toFixed(1),
      missed, rough, plain, seen,
      // How many pictures the card's answer is behind.
      late: chosen - frame,
      strain: +store.strain.toFixed(2),
    })
    await new Promise(requestAnimationFrame)
  }
  watch.disconnect()
  const first = (is) => rows.find(is)?.t
  const lastOf = (is) => rows.findLast(is)?.t
  window.lastLeap = {
    hash,
    sum: {
      pictures: rows.length,
      firstAsked: first((r) => r.asked + r.away > 0),
      firstOnCard: first((r) => r.MB > 0),
      lastRead: lastOf((r) => r.away > 0),
      lastWaitedForCard: lastOf((r) => r.came > 0),
      roughUnder2percent: first((r) => r.t > 150 && r.rough < 0.02 * r.seen),
      roughUnderHalfPercent: first((r) => r.t > 150 && r.rough < 0.005 * r.seen),
      lastMissed: lastOf((r) => r.missed > 0),
      MB: rows.at(-1).MB,
      fetched: performance.getEntriesByType('resource').length - had,
      counts: store.counts,
      longTasks: tasks.map(([at, long]) => [Math.round(at - from), Math.round(long)]),
    },
    rows,
  }
  return window.lastLeap.sum
}
