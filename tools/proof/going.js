// What is late while somebody walks or flies, ten times a second. Runs in the page before anything else:
//   await page.addInitScript({ path: 'tools/proof/going.js' })
//   await page.evaluate(() => going.start())      … walk, fly …
//   const rows = await page.evaluate(() => going.stop())
//   going.sums(rows, 50) tells the same for each 50 m of the way.
// `rough` and `plain` are shares in percent: of all pieces in view those that are rougher than they should be, and
// those that are over four times too rough, which one sees. `MB` went to the card since the row before, `longest` is the
// longest picture since then. For a trial: window.renderProbe.noForward or .untimed = true (src/marquetry/switches.ts).
{
  const quiet = Object.fromEntries(['begin', 'end', 'present'].map((name) => [name, () => {}]))
  const probe = (window.renderProbe = { ...quiet, asVisited: true, ...window.renderProbe })
  let at = {},
    rows,
    last = 0,
    longest = 0,
    pictures = 0,
    sent = 0
  probe.frame = (view) => void (at = view)
  const share = (some, all) => (all ? +((100 * some) / all).toFixed(2) : 0)
  function tick(now) {
    if (!rows) return
    longest = Math.max(longest, now - last)
    last = now
    pictures++
    if (now - (rows.at(-1)?.ms ?? -Infinity) >= 100) {
      const store = probe.joined?.store?.(),
        told = probe.joined?.told?.()
      if (store && told)
        rows.push({
          ms: Math.round(now),
          x: +at.x.toFixed(1),
          z: +at.z.toFixed(1),
          y: +(at.y ?? 0).toFixed(1),
          rough: share(told.rough, told.seen),
          plain: share(told.plain, told.seen),
          missed: told.missed,
          waits: store.waits(),
          MB: +((store.sent - sent) / 1e6).toFixed(1),
          pictures,
          longest: Math.round(longest),
        })
      sent = store?.sent ?? 0
      longest = pictures = 0
    }
    requestAnimationFrame(tick)
  }
  window.going = {
    start() {
      rows = []
      last = performance.now()
      sent = probe.joined?.store?.()?.sent ?? 0
      requestAnimationFrame(tick)
    },
    stop() {
      const all = rows
      rows = undefined
      return all
    },
    sums(all, metres) {
      const parts = []
      let gone = 0
      all.forEach((row, i) => {
        if (i) gone += Math.hypot(row.x - all[i - 1].x, row.z - all[i - 1].z, row.y - all[i - 1].y)
        ;(parts[Math.floor(gone / metres)] ??= []).push(row)
      })
      const mean = (list, key) => +(list.reduce((n, row) => n + row[key], 0) / list.length).toFixed(2)
      return parts.map((list) => ({
        x: list[0].x,
        z: list[0].z,
        rough: mean(list, 'rough'),
        plain: mean(list, 'plain'),
        worst: Math.max(...list.map((row) => row.plain)),
        MB: Math.round(list.reduce((n, row) => n + row.MB, 0)),
        longest: Math.max(...list.map((row) => row.longest)),
      }))
    },
  }
}
