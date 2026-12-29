// Runs in the page before anything else, for release.mjs: tells where one stands, counts the pictures that are really
// drawn, and turns the view as a hand does.
;(() => {
  const quiet = Object.fromEntries(['begin', 'end', 'mark'].map((name) => [name, () => {}]))
  const times = [],
    view = {}
  window.renderProbe = {
    ...quiet,
    asVisited: true,
    ...window.renderProbe,
    frame: ({ x, z, y, yaw }) => Object.assign(view, { x, z, y, yaw }),
    present: () => void times.push(performance.now()),
  }
  window.release = {
    view,
    /** The mean time between two pictures drawn within so many seconds, and how many came late. */
    async pace(seconds) {
      times.length = 0
      const from = performance.now()
      await new Promise((done) => setTimeout(done, seconds * 1000))
      const until = performance.now()
      const all = [from, ...times, until]
      const gaps = all.slice(1).map((at, i) => at - all[i])
      return {
        ms: +((until - from) / Math.max(1, times.length)).toFixed(2),
        late: gaps.filter((ms) => ms > 50).length,
        longest: Math.round(Math.max(...gaps)),
      }
    },
  }
})()
