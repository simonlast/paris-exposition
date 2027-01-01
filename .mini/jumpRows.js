// Why a place is not whole yet, picture by picture. In the page: `await jumpRows('#…', 10)` jumps there and gives a
// table: ms, share of what is seen that is too rough, whether the eye's picture is unfinished, whether shade in view
// lacks shapes, whether it is crude, steps asked for / on the line / come but not laid in, MB by who asked.
// Needs window.renderProbe before the page opens (any object), which then has `joined`.
window.jumpRows = (hash, seconds) =>
  new Promise((done) => {
    const j = renderProbe.joined, s = j.store(), rows = []
    s.counts = {}
    const begun = performance.now()
    location.hash = hash
    const row = () => {
      const { rough, seen, plain } = j.told(), q = s.queue(), ms = performance.now() - begun
      rows.push([Math.round(ms), (100 * rough) / seen, plain, +j.landing(), +j.shadeLacks(), j.shadeCrude?.(), q.asked, q.away, q.came,
        Object.entries(s.counts).map(([k, v]) => k + ' ' + (v.sent / 1e6).toFixed(1)).join(', ')].join('\t'))
      ms < 1000 * seconds ? requestAnimationFrame(row) : done(['ms\trough %\tplain\tunfinished\tshade lacks\tcrude\tasked\taway\tcame\tMB', ...rows].join('\n'))
    }
    row()
  })
