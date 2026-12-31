// Reads a trace of the browser: which thread did what between the marks of the audit, and what each long gap between pictures held.
/** @param {any[]} events */
export function told(events) {
  const threads = {}, processes = {}
  for (const e of events) if (e.ph === 'M') { if (e.name === 'thread_name') threads[e.pid + ':' + e.tid] = e.args.name; if (e.name === 'process_name') processes[e.pid] = e.args.name }
  const nameOf = (k) => `${processes[k.split(':')[0]] ?? '?'} / ${threads[k] ?? k.split(':')[1]}`
  // Marks of the page: the time a scenario begins and ends.
  const marks = events.filter((e) => /blink\.user_timing/.test(e.cat ?? '') && /^(jump|end|rest|look|walk|pad|wheel|glide)$/.test(e.name)).sort((a, b) => a.ts - b.ts)
  const all = events.filter((e) => e.ts > 0 && e.ph !== 'M'); if (!all.length) return { empty: true }
  let from = Infinity, to = 0; for (const e of all) { if (e.ts < from) from = e.ts; if (e.ts + (e.dur ?? 0) > to) to = e.ts + (e.dur ?? 0) }
  const first = marks.find((m) => m.name !== 'end'), last = marks.findLast((m) => m.name === 'end'); if (first) from = first.ts; if (last && last.ts > from) to = last.ts
  const lines = {}
  // Begin and end events become whole ones first.
  const open = {}
  for (const e of [...all].sort((a, b) => a.ts - b.ts)) {
    const k = e.pid + ':' + e.tid
    if (e.ph === 'X') (lines[k] ??= []).push([e.ts, e.ts + (e.dur ?? 0), e.name, e])
    else if (e.ph === 'B') (open[k] ??= []).push(e)
    else if (e.ph === 'E') { const b = open[k]?.pop(); if (b) (lines[k] ??= []).push([b.ts, e.ts, b.name, b]) }
  }
  const out = { ms: (to - from) / 1000, threads: {}, frames: [] }, inside = {}
  for (const [k, list] of Object.entries(lines)) {
    list.sort((a, b) => a[0] - b[0] || b[1] - a[1])
    const self = {}, whole = {}, count = {}, stack = []; let busy = 0, end = from; const spans = []
    const close = (until) => { while (stack.length && stack.at(-1)[1] <= until) { const s = stack.pop(); self[s[2]] = (self[s[2]] ?? 0) + (s[1] - s[0]) - s.under; if (stack.length) stack.at(-1).under += s[1] - s[0] } }
    for (const [a0, b0, n, e] of list) {
      const a = Math.max(a0, from), b = Math.min(b0, to); if (b <= a) continue
      close(a); const s = [a, stack.length ? Math.min(b, stack.at(-1)[1]) : b, n]; s.under = 0
      if (!stack.some((x) => x[2] === n)) { whole[n] = (whole[n] ?? 0) + b - a } count[n] = (count[n] ?? 0) + 1
      if (b > end) { busy += b - Math.max(a, end); end = b }
      stack.push(s); spans.push([a, b, n])
    }
    close(Infinity)
    const top = (o) => Object.fromEntries(Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, 25).map(([n, v]) => [n, [+(v / 1000).toFixed(2), count[n]]]))
    if (busy > 2000) { out.threads[nameOf(k) + ' ' + k] = { busy: +(busy / 1000).toFixed(2), self: top(self), whole: top(whole) }; inside[k] = spans }
  }
  // Pictures: every time the page's own drawing began. What each thread did in a gap of more than 25 ms.
  const main = Object.entries(lines).map(([k, l]) => [k, l.filter((e) => e[2] === 'FireAnimationFrame' && e[0] >= from && e[0] < to)]).sort((a, b) => b[1].length - a[1].length)[0]
  const starts = [...new Set((main?.[1] ?? []).map((e) => e[0]))]
  const shown = [...new Set(all.filter((e) => /^(Display::DrawAndSwap|SkiaOutputSurfaceImplOnGpu::SwapBuffers|DirectRenderer::SwapBuffers|Presentation|ImageTransportSurfaceOverlayMac::Present\w*)$/.test(e.name) && e.ts >= from && e.ts < to && e.ph !== 'E').map((e) => e.ts))].sort((a, b) => a - b)
  out.turns = starts.length; out.shown = shown.length
  out.gaps = starts.slice(1).map((t, i) => +((t - starts[i]) / 1000).toFixed(1))
  for (let i = 1; i < starts.length; i++) {
    const a = starts[i - 1], b = starts[i]; if (b - a < 25000 || out.frames.length > 40) continue
    const who = {}
    for (const [k, spans] of Object.entries(inside)) { let end = a, busy = 0; const names = {}; for (const [x, y, n] of spans) { const p = Math.max(x, a), q = Math.min(y, b); if (q <= p) continue; names[n] = Math.max(names[n] ?? 0, q - p); if (q > end) { busy += q - Math.max(p, end); end = q } } if (busy > 3000) who[nameOf(k)] = [+(busy / 1000).toFixed(1), Object.entries(names).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([n, v]) => n + ' ' + (v / 1000).toFixed(1)).join(', ')] }
    out.frames.push({ at: +((a - from) / 1000).toFixed(0), ms: +((b - a) / 1000).toFixed(1), who })
  }
  return out
}
