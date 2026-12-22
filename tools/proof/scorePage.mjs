// The page of the benchmark: the newest attempt by place, and every attempt in turn.
import { measures } from './score.mjs'

export const page = (history) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Renderer benchmark</title>
<meta name="claude:search" content="Benchmark of the renderer of a walkable 1925 Paris exposition. Compares today's drawing with Marquetry, the new renderer core, at fixed places, by frame time and by closeness to full detail, with a chart of every attempt.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Josefin+Sans:wght@600;700&family=Inter:wght@400;600&display=swap">
<style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#10151c);--ink:light-dark(#16202b,#edf1f5);--soft:light-dark(#5a6672,#a3afbb);--rule:light-dark(#d9dee4,#2b343f);--band:light-dark(#10355a,#0b2743);--now:light-dark(#f47230,#e76624);--next:light-dark(#257de0,#338ced)}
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
.heads div{border-top:1px solid #ffffff55;padding-top:12px}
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
.scroll{overflow-x:auto;margin-top:22px}
table{border-collapse:collapse;font-size:14px;width:100%}
th,td{padding:8px 12px 8px 0;border-bottom:1px solid var(--rule);text-align:right;white-space:nowrap}
th:first-child,td:first-child{text-align:left}
footer{height:60px}
</style>
</head>
<body>
<header><div><h1 id="title"></h1><p id="lead"></p>
<div class="key"><span><i></i>Today's drawing</span><span><i class="next"></i>Marquetry</span></div>
<div class="heads" id="heads"></div></div></header>
<main>
<section><h2>Place by place</h2><p id="placing"></p><div class="grid" id="places"></div></section>
<section><h2>Every attempt</h2><p>Lower is better in every chart. The scene changes between attempts as it gets better, so compare the two lines with each other rather than one line with itself.</p><div class="grid" id="lines"></div>
<div class="scroll"><table id="all"></table></div></section>
<section><h2>How to read it</h2><p>Both versions draw the same scene at the same moment. Distance from full detail is how plainly the worst patch of a picture differs from a slow picture with every shape and texture at its finest: 0 is identical, 1 is black against white. Flicker is the change from frame to frame that the slow picture does not make. Times come from a hosted Mac, a slow virtual one, so the two versions can be compared but the numbers are not those of a real laptop.</p></section>
</main><footer></footer>
<script type="application/json" id="data">${JSON.stringify({ history, measures }).replaceAll('<', '\\u003c')}</script>
<script>
{
const { history, measures } = JSON.parse(document.getElementById('data').textContent)
const $ = (id) => document.getElementById(id)
const safe = (t) => String(t).replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';')
const macs = history.filter((e) => e.mac)
const last = macs.at(-1) ?? history.at(-1)
const day = (e) => new Date(e.date).toLocaleString('en', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const say = (v, u) => (v == null ? 'not measured' : v + (u ? ' ' + u : ''))
if (last) {
  const { now, next } = last.total
  const than = (a, b, less, more, same) => { const r = Math.round(100 * (b / a - 1)); return Math.abs(r) < 3 ? same : Math.abs(r) + '% ' + (r < 0 ? less : more) }
  const parts = []
  if (now.ms) parts.push(than(now.ms, next.ms, 'faster', 'slower', 'as fast as today\\'s drawing'))
  if (now.worst) parts.push(than(now.worst, next.worst, 'closer to full detail', 'further from full detail', 'as close to full detail as today\\'s drawing'))
  $('title').textContent = 'Marquetry is ' + (parts.join(' and ') || 'not measured yet')
  $('lead').textContent = 'Newest attempt: ' + day(last) + ', version ' + last.sha + (last.mac ? ', on a hosted Mac.' : ', a quick run without a Mac, which cannot tell speed.') + (last.note ? ' ' + last.note : '')
  $('heads').innerHTML = measures.filter(([k]) => ['ms', 'slow', 'longest', 'worst', 'flicker', 'ready', 'shapes', 'triangles'].includes(k) && now[k] != null)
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
  $('all').innerHTML = '<thead><tr><th>Attempt</th>' + measures.map(([, n, u]) => '<th>' + n + (u ? ', ' + u : '') + '</th>').join('') + '</tr></thead><tbody>' +
    history.slice().reverse().map((e) => '<tr><td>' + safe(day(e) + ' · ' + e.sha + (e.mac ? '' : ', quick')) + (e.note ? '<br><small>' + safe(e.note) + '</small>' : '') + '</td>' + measures.map(([k]) => '<td>' + (e.total.now[k] ?? '') + '<br>' + (e.total.next[k] ?? '') + '</td>').join('') + '</tr>').join('') + '</tbody>'
  const charts = measures.map(([k, n, u]) => ({ k, n, u, list: (macs.length ? macs : history).filter((e) => e.total.now[k] != null) })).filter((c) => c.list.length && !['own', 'pictures'].includes(c.k))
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
