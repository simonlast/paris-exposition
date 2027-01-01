// What a jump waits for, every 10 ms. Put in before the page's own scripts, with a probe that has mark().
// After the jump: copy(jumpTrace.text()). Call jumpTrace.begin() just before the click.
// ms since begin; asked, away (on the line or being unpacked), came, early; MB sent to the card since begin, MB of
// them by the card's wish; MB before the card; rough and seen of its last answer; pictures drawn since begin.
;(() => {
  const marks = [], rows = []
  let from = 0, sent = 0, pictures = 0, timer
  const nothing = () => {}
  const probe = (window.renderProbe ??= { begin: nothing, end: nothing, frame: nothing, present: nothing })
  const mark = probe.mark
  probe.mark = function (what, ...more) {
    if (/^jump|shadow/.test(what)) marks.push([(performance.now() - from).toFixed(0), what].join('\t'))
    return mark?.call(this, what, ...more)
  }
  const tick = () => ((pictures += 1), requestAnimationFrame(tick))
  requestAnimationFrame(tick)
  const store = () => probe.joined?.store?.()
  window.jumpTrace = {
    begin(long = 3000) {
      const s = store()
      if (!s) throw Error('no store: is renderProbe there before the page begins?')
      rows.length = marks.length = 0
      s.counts = {}
      ;[from, sent, pictures] = [performance.now(), s.sent, 0]
      clearInterval(timer)
      timer = setInterval(() => {
        const at = performance.now() - from
        if (at > long) return clearInterval(timer)
        const q = s.queue(), told = probe.joined.told?.() ?? {}
        rows.push([at.toFixed(0), q.asked, q.away, q.came, q.early, ((s.sent - sent) / 1e6).toFixed(1), told.rough, told.seen, told.missed, pictures].join('\t'))
      }, 10)
    },
    text: () => ['ms\tasked\taway\tcame\tearly\tMB sent\trough\tseen\tmissed\tpictures', ...rows, 'marks', ...marks, 'by whom ' + JSON.stringify(store()?.counts)].join('\n'),
  }
})()
