// The page of the benchmark: the newest attempt by place, and every attempt in turn.
import { measures } from './score.mjs'

export const page = (history, mini) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Renderer benchmark</title>
<meta name="claude:search" content="Benchmark of the renderer of a walkable 1925 Paris exposition. Compares today's drawing with Marquetry, the new renderer core, at fixed places, by frame time and by closeness to full detail, with a chart of every attempt.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Josefin+Sans:wght@600;700&family=Inter:wght@400;600&display=swap">
<style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#10151c);--ink:light-dark(#16202b,#edf1f5);--soft:light-dark(#5a6672,#a3afbb);--rule:light-dark(#d9dee4,#2b343f);--band:light-dark(#10355a,#0b2743);--now:light-dark(#f47230,#e76624);--next:light-dark(#257de0,#338ced);--own:light-dark(#00b894,#00a888);--sending:light-dark(#f2a600,#d28e05);--browser:light-dark(#ee7fac,#e24d8b);--geometry:light-dark(#6a4ce2,#9887ef);--pixels:light-dark(#ec4647,#eb6263)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Inter,system-ui,sans-serif;overflow-x:clip}
header{background:var(--band);color:#fff;padding:40px 0 32px}
main>section,header>div{max-width:1240px;margin:auto;padding:0 20px}
main>section{padding-top:40px}
h1,h2,h3,b.n{font-family:"Josefin Sans",Inter,sans-serif;line-height:1.1;margin:0}
h1{font-size:clamp(32px,5vw,50px);max-width:26ch;text-wrap:balance}
h2{font-size:28px;margin-bottom:6px}
h3{font-size:19px}
p{max-width:68ch;margin:8px 0 0}
header p{color:#d5e2ef}
.key{display:flex;gap:20px;flex-wrap:wrap;margin-top:18px;font-size:15px}
i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:7px;background:var(--now)}
i.next{background:var(--next)}
.heads{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:24px;margin-top:28px}
.heads div{border-top:1px solid var(--rule);padding-top:12px}
b.n{font-size:36px;display:block;margin-top:4px}
.heads small,small{font-size:14px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:28px 24px;margin-top:22px}
.grid img{width:100%;aspect-ratio:1.545;object-fit:cover;display:block;border-radius:4px;margin-bottom:10px;background:var(--rule)}
.row{display:grid;grid-template-columns:1fr 82px;gap:8px;align-items:center;font-size:14px;height:18px}
.bar{height:10px;border-radius:0 4px 4px 0;background:var(--now);min-width:2px}
.bar.next{background:var(--next)}
.what{color:var(--soft);font-size:14px;margin-top:8px}
svg{width:100%;height:150px;display:block;overflow:visible}
svg text{font:13px Inter,sans-serif;fill:var(--soft)}
.spent{display:grid;gap:26px;margin-top:22px}
.stack{display:grid;grid-template-columns:84px 1fr 78px;gap:10px;align-items:center;font-size:14px;margin-top:6px}
.stack div{display:flex;gap:2px}
.stack span{height:18px;border-radius:2px}
.stack span:last-child{border-radius:0 4px 4px 0}
.tip{position:fixed;pointer-events:none;background:var(--ink);color:var(--bg);font-size:14px;padding:6px 10px;border-radius:4px;max-width:260px;z-index:2}
details{margin-top:8px;font-size:14px}summary{cursor:pointer;color:var(--soft)}
@media (max-width:600px){.climb td:first-child{min-width:130px}.stack{grid-template-columns:72px 1fr 64px}}
.scroll{overflow-x:auto;margin-top:22px}
table{border-collapse:collapse;font-size:14px;width:100%}
th,td{padding:8px 12px 8px 0;border-bottom:1px solid var(--rule);text-align:right;white-space:nowrap}
th:first-child,td:first-child{text-align:left}
.climb{font-size:16px;max-width:900px}.climb td{padding:12px 16px 12px 0;vertical-align:top}.climb td:first-child{white-space:normal;min-width:220px}
.climb small{display:block;color:var(--soft)}
.climb b{font-weight:600}.climb .won b{color:light-dark(#0b7a5c,#2fd0a5)}.climb .lost b{color:light-dark(#c02f30,#ff8a8a)}
footer{height:60px}
</style>
</head>
<body>
<header><div><h1 id="title"></h1><p id="lead"></p>
<div class="key"><span><i></i>Today's drawing</span><span><i class="next"></i>Marquetry</span></div></div></header>
<main>
<section id="climb" hidden><h2>Version by version</h2><p id="climbed"></p><div class="scroll"><table class="climb" id="mini"></table></div></section>
<section><h2>The last full comparison</h2><p id="full"></p><div class="heads" id="heads"></div></section>
<section><h2>Place by place</h2><p id="placing"></p><div class="grid" id="places"></div></section>
<section id="spending" hidden><h2>Where a frame goes</h2><p id="spent"></p><div class="key" id="kinds"></div><div class="spent" id="bars"></div></section>
<section><h2>Every attempt</h2><p>Lower is better in every chart. The scene changes between attempts as it gets better, so compare the two lines with each other rather than one line with itself.</p><div class="grid" id="lines"></div>
<div class="scroll"><table id="all"></table></div></section>
<section><h2>How to read it</h2><p>Both versions draw the same scene at the same moment. Distance from full detail is how plainly the worst patch of a picture differs from a slow picture with every shape and texture at its finest: 0 is identical, 1 is black against white. Flicker is the change from frame to frame that the slow picture does not make. Times come from a hosted Mac, a slow virtual one, so the two versions can be compared but the numbers are not those of a real laptop.</p></section>
</main><footer></footer>
<script type="application/json" id="data">${JSON.stringify({ history, measures, mini }).replaceAll('<', '\\u003c')}</script>
<script>
{
const { history, measures, mini } = JSON.parse(document.getElementById('data').textContent)
const $ = (id) => document.getElementById(id)
const safe = (t) => String(t).replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';')
const macs = history.filter((e) => e.mac && e.places.length)
const last = macs.at(-1) ?? history.findLast((e) => e.places.length)
const day = (e) => new Date(e.date).toLocaleString('en', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const say = (v, u) => (v == null ? 'not measured' : v + (u ? ' ' + u : ''))
if (last) {
  const { now, next } = last.total
  const than = (a, b, less, more, same) => { const r = Math.round(100 * (b / a - 1)); return Math.abs(r) < 3 ? same : Math.abs(r) + '% ' + (r < 0 ? less : more) }
  const parts = []
  if (now.ms) parts.push(than(now.ms, next.ms, 'faster', 'slower', 'as fast as today\\'s drawing'))
  if (now.worst) parts.push(than(now.worst, next.worst, 'closer to full detail', 'further from full detail', 'as close to full detail as today\\'s drawing'))
  $('title').textContent = 'Marquetry is ' + (parts.join(' and ') || 'not measured yet')
  $('full').textContent = $('lead').textContent = 'Newest attempt: ' + day(last) + ', version ' + last.sha + (last.mac ? ', on a hosted Mac.' : ', a quick run without a Mac, which cannot tell speed.') + (last.note ? ' ' + last.note : '')
  $('heads').innerHTML = measures.filter(([k]) => ['ms', 'flow', 'slow', 'longest', 'more', 'worst', 'flicker', 'ready', 'shapes', 'triangles'].includes(k) && now[k] != null)
    .map(([k, n, u]) => '<div><small>' + n + '</small><b class="n">' + say(next[k], u) + '</b><small>today ' + say(now[k], u) + '</small></div>').join('')
  $('placing').textContent = last.visits ? 'Milliseconds for a usual frame, and distance from full detail in the worst patch.' : 'Millions of triangles, and distance from full detail in the worst patch.'
  const pick = last.visits ? (v) => v.ms : (v) => +(v.triangles / 1e6).toFixed(1)
  const unit = last.visits ? 'ms' : 'M'
  const top = (f) => Math.max(...last.places.flatMap((p) => [f(p.now) ?? 0, f(p.next) ?? 0]))
  const most = top(pick), far = top((v) => v.worst)
  const bars = (p, f, max, u) => ['now', 'next'].map((k) => '<div class="row"><div class="bar ' + k + '" style="width:' + (100 * (f(p[k]) ?? 0)) / max + '%"></div><span>' + say(u ? f(p[k]) : +(f(p[k]) ?? 0).toFixed(2), u) + '</span></div>').join('')
  $('places').innerHTML = last.places.map((p) => '<div>' + (p.picture ? '<img alt="" src="' + safe(p.picture) + '">' : '') + '<h3>' + safe(p.name.replaceAll('-', ' ').replace(/^./, (c) => c.toUpperCase())) + '</h3>' +
    '<div class="what">' + (last.visits ? 'Usual frame' : 'Triangles') + '</div>' + bars(p, pick, most, unit) +
    (p.now.worst == null ? '' : '<div class="what">Distance from full detail</div>' + bars(p, (v) => v.worst, far, '')) + '</div>').join('')
  const cost = history.findLast((e) => e.costs?.length)
  if (cost) {
    const kinds = Object.entries({ own: 'Our own code', sending: 'Sending data', browser: 'Browser and clearing', geometry: 'Draws and their triangles', pixels: 'Pixels' })
    const title = (n) => safe(n.replaceAll('-', ' ').replace(/^./, (c) => c.toUpperCase()))
    const ms = (v) => (v == null ? '' : v.toFixed(1))
    $('spending').hidden = false
    $('spent').textContent = 'Milliseconds of one frame on a hosted Mac, version ' + cost.sha + '. Each kind of work was taken away in turn, and the frame got this much shorter.'
    $('kinds').innerHTML = kinds.map(([k, n]) => '<span><i style="background:var(--' + k + ')"></i>' + n + '</span>').join('')
    const long = Math.max(...cost.costs.flatMap((p) => [p.now.parts.whole, p.next.parts.whole]))
    $('bars').innerHTML = cost.costs.map((p) => '<div><h3>' + title(p.name) + '</h3>' + ['now', 'next'].map((s) => '<div class="stack"><b>' + (s === 'now' ? 'Today' : 'Marquetry') + '</b><div>' +
      kinds.map(([k, n]) => p[s].parts[k] > 0 ? '<span tabindex="0" data-tip="' + n + ', ' + ms(p[s].parts[k]) + ' ms' + (p[s].off.parts[k] == null ? '' : ', give or take ' + ms(p[s].off.parts[k])) + '" style="background:var(--' + k + ');width:' + (100 * p[s].parts[k]) / long + '%"></span>' : '').join('') + '</div>' + Math.round(p[s].parts.whole) + ' ms</div>').join('') + (p.ratio?.ratio ? '<p>By turns, Marquetry takes ' + p.ratio.ratio.toFixed(2) + ' times as long (' + p.ratio.low.toFixed(2) + ' to ' + p.ratio.high.toFixed(2) + ').</p>' : '') +
      '<details><summary>All numbers</summary><div class="scroll"><table><thead><tr><th>Milliseconds</th><th>Today</th><th>Marquetry</th></tr></thead><tbody>' +
      [...kinds.map(([k, n]) => [n, 'parts', k]), ...[...new Set([...Object.keys(p.now.passes), ...Object.keys(p.next.passes)])].map((k) => [k === 'pictures' ? 'Saved without large pictures' : 'Saved without the pass: ' + k, 'passes', k])]
        .map(([n, g, k]) => '<tr><td>' + safe(n) + '</td>' + ['now', 'next'].map((s) => '<td>' + (p[s][g][k] == null ? '' : ms(p[s][g][k]) + (p[s].off[g][k] == null ? '' : ' ± ' + ms(p[s].off[g][k]))) + '</td>').join('') + '</tr>').join('') +
      [['Million triangles', (s) => (s.triangles / 1e6).toFixed(1)], ['Draw calls', (s) => s.calls], ['Pipelines', (s) => s.pipelines], ['KB sent a frame', (s) => Math.round((s.sent.bytes ?? 0) / 1000)]].map(([n, f]) => '<tr><td>' + n + '</td><td>' + f(p.now) + '</td><td>' + f(p.next) + '</td></tr>').join('') +
      '</tbody></table></div></details></div>').join('')
    const tip = document.createElement('div')
    tip.className = 'tip'
    tip.hidden = true
    document.body.append(tip)
    const show = (e) => {
      const text = e.target.dataset?.tip
      tip.hidden = !text
      if (!text) return
      tip.textContent = text
      const box = e.target.getBoundingClientRect()
      tip.style.top = Math.max(4, box.top - tip.offsetHeight - 6) + 'px'
      tip.style.left = Math.min(innerWidth - tip.offsetWidth - 8, Math.max(8, e.clientX ?? box.left)) + 'px'
    }
    for (const kind of ['pointermove', 'focusin']) document.addEventListener(kind, show)
  }
  if (mini?.versions.length) {
    const name = (n) => n.replaceAll('-', ' ').replace(/^./, (c) => c.toUpperCase()).replace('paris', 'Paris')
    const { places, today, versions } = mini
    const best = versions.at(-1)
    const known = places.filter((p) => best[p])
    const won = known.filter((p) => best[p][0] < 0.95 * today[p][0]),
      lost = known.filter((p) => best[p][0] > 1.05 * today[p][0])
    const names = (list) => list.map((n) => (n === 'cours' ? 'the Cours-la-Reine' : n === 'ville-de-paris' ? 'Ville de Paris' : 'the ' + n)).join(' and ').replace(/ and (?=.* and )/g, ', ')
    $('title').textContent = mini.note ? 'Marquetry against today’s renderer: to be timed again' : !lost.length ? 'Marquetry is faster or level everywhere we time it' : won.length ? 'Marquetry is faster on ' + names(won) + ', slower on ' + names(lost) : 'Marquetry is still slower on ' + names(lost)
    $('lead').textContent = (places.every((p) => best[p][0] > 17) ? 'No place reaches the goal of 17 milliseconds yet. ' : '') + 'Newest version timed on the Mac mini: ' + best.sha + '. The full comparison further down is older and ran on a slower hosted Mac.'
    $('climb').hidden = false
    $('climbed').textContent = 'Milliseconds for a usual frame on the Mac mini (M4 Pro). 33 is 30 frames a second, 17 is 60. Under it, how much of that is our own code. Mean of two runs. Differences of a few per cent mean nothing.' + (mini.note ? ' ' + mini.note : '')
    const cell = (v, than) => {
      if (!v) return '<td><small>not timed</small></td>'
      const change = than ? Math.round(100 * (v[0] / than[0] - 1)) : 0
      return '<td class="' + (!than || Math.abs(change) < 5 ? '' : change < 0 ? 'won' : 'lost') + '"><b>' + v[0].toFixed(0) + '</b>' + (than ? '<small>' + (Math.abs(change) < 5 ? 'level' : Math.abs(change) + '% ' + (change < 0 ? 'less time' : 'more time')) + '</small>' : '') + (v[1] ? '<small>own code ' + v[1].toFixed(0) + '</small>' : '') + '</td>'
    }
    $('mini').innerHTML = '<thead><tr><th>Version</th>' + places.map((p) => '<th>' + name(p) + '</th>').join('') + '</tr></thead><tbody>' +
      "<tr><td>Today's drawing<small>" + safe(today.sha) + '</small></td>' + places.map((p) => cell(today[p])).join('') + '</tr>' +
      versions.map((v) => '<tr><td>' + safe(v.what) + '<small>' + safe(v.sha + ', ' + day(v) + (v.today ? ', against ' + v.today.sha + ' of its time' : '')) + '</small></td>' + places.map((p) => cell(v[p], mini.note ? undefined : (v.today ?? today)[p])).join('') + '</tr>').join('') + '</tbody>'
  }
  $('all').innerHTML = '<thead><tr><th>Attempt</th>' + measures.map(([, n, u]) => '<th>' + n + (u ? ', ' + u : '') + '</th>').join('') + '</tr></thead><tbody>' +
    history.slice().reverse().map((e) => '<tr><td>' + safe(day(e) + ' · ' + e.sha + (e.mac ? '' : ', quick')) + (e.expected ? '<br><small>Expected: ' + safe(e.expected) + '</small>' : '') + (e.note ? '<br><small>' + (e.expected ? 'Happened: ' : '') + safe(e.note) + '</small>' : '') + '</td>' + measures.map(([k]) => '<td>' + (e.total.now[k] ?? '') + '<br>' + (e.total.next[k] ?? '') + '</td>').join('') + '</tr>').join('') + '</tbody>'
  const charts = measures.map(([k, n, u]) => ({ k, n, u, list: (macs.length ? macs : history).filter((e) => e.total.now[k] != null) })).filter((c) => c.list.length && !['own', 'pictures', 'same'].includes(c.k))
  $('lines').innerHTML = charts.map((c) => '<div><h3>' + c.n + '</h3><small>' + (c.u || 'worst patch, 0 to 1') + '</small><svg id="c-' + c.k + '" role="img" aria-label="' + c.n + ' for every attempt, listed in the table below"></svg></div>').join('')
  const draw = () => charts.forEach(({ k, u, list }) => {
    const svg = $('c-' + k), w = svg.clientWidth, h = 150, right = 62, base = h - 22
    const max = Math.max(...list.flatMap((e) => [e.total.now[k], e.total.next[k]])) * 1.12 || 1
    const x = (i) => (list.length < 2 ? (w - right) / 2 : 6 + (i * (w - right - 12)) / (list.length - 1))
    const y = (v) => base - (v / max) * (base - 14)
    const ends = ['now', 'next'].map((s) => y(list.at(-1).total[s][k]))
    const close = Math.abs(ends[0] - ends[1]) < 16, up = ends[0] <= ends[1] ? -1 : 1
    svg.innerHTML = '<line x1="0" x2="' + (w - right) + '" y1="' + base + '" y2="' + base + '" stroke="var(--rule)"/>' +
      ['now', 'next'].map((s, j) => {
        const p = list.map((e, i) => [x(i), y(e.total[s][k])]), c = 'var(--' + s + ')'
        return '<polyline fill="none" stroke-width="2" stroke-linejoin="round" stroke="' + c + '" points="' + p.join(' ') + '"/>' +
          p.map(([a, b], i) => '<circle cx="' + a + '" cy="' + b + '" r="5" fill="' + c + '" stroke="var(--bg)" stroke-width="2"><title>' + safe(day(list[i]) + ', ' + (j ? 'Marquetry ' : 'today ') + say(list[i].total[s][k], u)) + '</title></circle>').join('') +
          '<text x="' + (p.at(-1)[0] + 12) + '" y="' + (ends[j] + 4 + (close ? (j ? -up : up) * 8 : 0)) + '">' + list.at(-1).total[s][k] + '</text>'
      }).join('') + '<text x="0" y="' + (h - 4) + '">' + safe(day(list[0])) + '</text>'
  })
  const ro = new ResizeObserver(draw)
  ro.observe($('lines'))
} else $('title').textContent = 'No attempt yet'
}
</script>
</body>
</html>
`
