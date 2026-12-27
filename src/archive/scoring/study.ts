import '@fontsource-variable/cormorant-garamond/index.css'
import '@fontsource-variable/dm-sans/index.css'
import './study.css'
import { world } from '../../app/world'
import { silhouette } from './projection'
import { pose, compareMasks } from './metrics'
import { casting, crop, outline, landmarks, plate, evidenceHeight } from './ronde'
import survey from '../../../research/reviews/ronde-751-m18.json'
import a from '../../../research/reviews/ronde-751-r5a.json'
import b from '../../../research/reviews/ronde-751-r5b.json'

const { w, h } = crop
const app = document.querySelector('#app')!
const url = new URL(location.href)
url.searchParams.delete('study')
url.hash =
  [plate.stop, plate.x, plate.z, plate.y, plate.yaw, plate.pitch, 0, -1, 'explore'].join(',') +
  '&match=751'
const reference = './photos/full/751.jpg'
const pct = (n: number) => Math.round(n * 100) + '%'
const go = (hash: string) => {
  const link = new URL(url)
  link.hash = hash
  return link.href
}
const reviews = [a, b]
const castingCamera = '#0,-18,54,1.72,-136.4,10,0,-1,explore'
const render = document.querySelector<HTMLCanvasElement>('#view')!
render.removeAttribute('style')
render.style.width = w + 'px'
render.style.height = h + 'px'
document.title = 'La Ronde des Amours · Evidence · Paris 1925'
app.innerHTML = `
<header><a href="${url.href}">← &nbsp; Photo 751</a><span>Paris 1925 &nbsp; / &nbsp; Field studies</span><a href="${go(castingCamera)}">Walk to the lamp &nbsp; ↗</a></header>
<main><div class="eyebrow">Pont Alexandre III &nbsp; · &nbsp; Southwest candelabrum</div>
<div class="heading"><h1>La Ronde des Amours</h1><strong>Needs revision</strong></div>
<div role="status">Measuring the sculpture against the full negative…</div>
<section id="evidence" hidden></section>
</main>`
const evidence = document.querySelector<HTMLElement>('#evidence')!
async function measure() {
  const photo = new Image()
  photo.src = reference
  const [draw] = await Promise.all([world(render), photo.decode()])
  if (photo.naturalWidth !== crop.width || photo.naturalHeight !== crop.height)
    throw Error('Incorrect source plate dimensions')
  const buffer = document.createElement('canvas')
  buffer.width = w
  buffer.height = h
  const ctx = buffer.getContext('2d')!
  ctx.fill(new Path2D(outline), 'evenodd')
  const data = ctx.getImageData(0, 0, w, h).data
  const ref = Uint8Array.from({ length: w * h }, (_, i) => +(data[i * 4 + 3] > 127))
  const projection = casting()
  const model = silhouette(projection, crop)
  const n = w * evidenceHeight
  const masks = compareMasks(ref.subarray(0, n), model.subarray(0, n), w, evidenceHeight, 8)
  const fit = pose(landmarks, projection.marks, Math.round(0.03 * evidenceHeight))
  draw(plate, 0, plate, crop)
  const frame = document.createElement('canvas')
  frame.width = w
  frame.height = h
  frame.getContext('2d')!.drawImage(render, 0, 0, w, h)
  const size = fit.rows.length
  const lean = (side: 'point' | 'model') => {
    const x = (id: string) => fit.rows.find((p) => p.id === id)![side][0]
    return x('3.head') - (x('3.ankle1') + x('3.ankle-1')) / 2
  }
  const offset = (d: number) => Math.round(Math.abs(d)) + ' px ' + (d > 0 ? 'right' : 'left')
  const labels = ['Matched pair', 'Landmarks', 'Contour error', 'Overlay']
  evidence.innerHTML = `
    <div class="metrics">
    <div><b id="poseScore">${fit.hits} / ${size}</b>Landmarks within ${fit.threshold} px</div>
    <div><b>${Math.round(fit.median)} px</b>Median position error</div>
    <div><b>${pct(masks.iou)}</b>Silhouette overlap</div>
    <div><b>${pct(masks.f1)}</b>Boundary F1 at 8 px</div>
    </div>
    <nav aria-label="Comparison mode">${labels.map((l, i) => `<button data-mode="${i}">${l}</button>`).join('')}</nav>
    <div class="plates">
    <figure><figcaption>01 &nbsp; Agence Rol, 1925 <a href="${reference}">Full negative ↗</a></figcaption><canvas width="${w}" height="${h}" aria-label="Historical detail"></canvas></figure>
    <figure><figcaption>02 &nbsp; <span id="caption">Simulation</span><span>600 × 590</span></figcaption><canvas width="${w}" height="${h}" aria-label="Projected simulation"></canvas></figure>
    </div>
    <div id="key" aria-live="polite"></div>
    <label id="blend" hidden>Photo <input type="range" value="50" aria-label="Model opacity"> Model</label>
    <p class="diagnosis">The central head sits ${offset(lean('point'))} of the ankle midpoint in the photograph and ${offset(lean('model'))} in the model. After correcting the median offset, ${size - fit.shiftedHits} of ${size} landmarks miss the tolerance.</p>
    <details id="points"><summary>Landmark errors &nbsp; · &nbsp; ${size} points</summary>
    <p>Moving the whole model ${Math.round(Math.abs(fit.dx))} px ${fit.dx > 0 ? 'left' : 'right'} and ${Math.round(Math.abs(fit.dy))} px ${fit.dy > 0 ? 'up' : 'down'} removes the median offset. ${fit.shiftedHits} of ${size} then fall within tolerance. This diagnostic never changes the reported scores.</p>
    <table><thead><tr><th>Feature</th><th>Original</th><th>After shift</th></tr></thead><tbody>
    ${fit.rows.map((p, i) => `<tr><td><button data-point="${i}">${i + 1} &nbsp; ${p.label}</button></td><td>${p.error.toFixed(1)} px</td><td>${p.relative.toFixed(1)} px</td></tr>`).join('')}</tbody></table>
    </details>
    <p>On the first casting, 0 of 11 landmarks were within tolerance. The median error was 53 px, overlap was 64% and boundary F1 was 20%.</p>
    <details id="angles"><summary>Three additional viewpoints</summary>
    <p>Each linked photograph is measured at a height of 830 px. The camera fits share an estimated height correction. The final column removes the median displacement as a separate diagnostic. The uncertain corner is exploratory and may show a different casting.</p>
    <table><thead><tr><th>Source</th><th>Within 12 px</th><th>Median</th><th>After shift</th></tr></thead><tbody>
    ${projection.views.map(({ id, url, source, role, fit: r }) => `<tr><td><a href="${url}" title="${source}">${id} · ${role} ↗</a></td><td>${r.hits} / ${r.rows.length}</td><td>${r.median.toFixed(1)} px</td><td>${r.relative.toFixed(1)} px</td></tr>`).join('')}
    </tbody></table></details>
    <h2>Independent critique</h2>
    <p>Two reviewers checked the silhouette and pose in the new survey camera against the Rol photograph and trace. These scores cover geometry only. The eleven landmarks helped position the bronze.</p>
    ${survey.reviews.map((r, i) => `<p><small>Reviewer ${'AB'[i]} &nbsp; · &nbsp; Pose ${r.pose}/4 &nbsp; · &nbsp; Silhouette ${r.silhouette}/4</small><br>${r.note}</p>`).join('')}
    <h2>Earlier casting review</h2>
    <p>Round five used the previous camera and placement. These independent assessments include surface and lighting. The sculpture remains open for revision.</p>
    <div class="reports">${reviews.map((r, i) => `<article><small>Reviewer ${'AB'[i]}</small><p>${r.verdict}</p></article>`).join('')}</div>
    <a href="${go(castingCamera)}">Inspect the figures from the deck ↗</a>
    <p class="scale">0 &nbsp; Absent or contradicted &nbsp; · &nbsp; 1 &nbsp; Coarse &nbsp; · &nbsp; 2 &nbsp; Partial &nbsp; · &nbsp; 3 &nbsp; Close &nbsp; · &nbsp; 4 &nbsp; Indistinguishable at source resolution</p>
    ${Array.from(new Set(reviews.flatMap((r) => r.criteria.map((c) => c.label))))
      .map(
        (label, i) =>
          `<details ${i === 0 ? 'open' : ''}><summary>${label}<span>${reviews.map((r, n) => `${'AB'[n]} &nbsp; ${r.criteria.find((c) => c.label === label)?.score ?? '—'}/4`).join(' &nbsp; · &nbsp; ')}</span></summary><div class="reports">${reviews
            .map((r, n) => {
              const c = r.criteria.find((c) => c.label === label)
              return `<article><small>Reviewer ${'AB'[n]}</small><p>${c?.evidence ?? 'No separate score for this criterion.'}</p>${c ? `<p><em>Next check</em> &nbsp; ${c.next}</p>` : ''}</article>`
            })
            .join('')}</div></details>`,
      )
      .join('')}
    <details><summary>Measurement method and limitations</summary>
    <p>The reference is a hand trace on a 600 × 590 pixel crop at (6710, 2010) of the 8470 × 6167 scan. The mask includes the bronze figures, garland and central shaft. Both masks stop at row 528, just above the stone base. Eight of the eleven pose landmarks describe the central figure. The rightmost hand is particularly hard to distinguish. Small wires and indistinct openings make this trace approximate. The model mask comes from projecting the actual mesh through the archive camera. Neither mask is warped.</p>
    <p>Overlap is intersection divided by union. Boundary F1 balances precision (${pct(masks.precision)}) and recall (${pct(masks.recall)}) with an 8 px tolerance. The ${fit.threshold} px pose tolerance is 3% of the traced height, rounded. Mesh cross-sections are compared with manually identified head and joint centres. Left and right follow the image. Ambiguous points can move by several pixels. A single view cannot validate hidden surfaces.</p>
    ${reviews.map((r, i) => `<p><small>Reviewer ${'AB'[i]}</small> &nbsp; ${r.reference} ${r.uncertainty}</p>`).join('')}
    <a href="https://commons.wikimedia.org/wiki/File:0_Lampadaire_du_Pont_Alexandre_III_-_Ronde_des_amours.JPG">Southwest detail by Jean-Pol Grandmont ↗</a></details>
    <footer><a href="${url.href}">Open the full comparison ↗</a> <a href="${go('#0,-33,63.45,-3.7,91,9,1,-1,explore')}">View the quay passage ↗</a></footer>`
  const [left, right] = Array.from(evidence.querySelectorAll('canvas'), (c) => c.getContext('2d')!)
  const range = evidence.querySelector('input')!
  const buttons = evidence.querySelectorAll<HTMLButtonElement>('nav button')
  const overlays = [masks.refEdge, masks.modelEdge].map((edge, i) => {
    const c = buffer.cloneNode(false) as HTMLCanvasElement
    const g = c.getContext('2d')!,
      img = g.createImageData(w, h)
    for (let k = 0; k < edge.length; k++) {
      if (ref[k] && !model[k]) img.data.set([255, 144, 85, 145], 4 * k)
      if (!ref[k] && model[k]) img.data.set([69, 226, 237, 145], 4 * k)
    }
    g.putImageData(img, 0, 0)
    g.fillStyle = '#10282ac9'
    g.fillRect(0, evidenceHeight, w, h - evidenceHeight)
    g.fillStyle = '#fff'
    g.font = '16px system-ui'
    g.fillText('Outside the scored area', 14, evidenceHeight + 37)
    g.fillStyle = i ? '#45e2ed' : '#ff9055'
    for (let k = 0; k < edge.length; k++)
      if (edge[k]) g.fillRect((k % w) - 1, Math.floor(k / w) - 1, 3, 3)
    return c
  })
  function show(mode: number, selected = -1) {
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === mode)))
    left.drawImage(photo, crop.x, crop.y, w, h, 0, 0, w, h)
    right.drawImage(frame, 0, 0)
    document.getElementById('caption')!.textContent = mode === 3 ? 'Photo + model' : 'Simulation'
    document.getElementById('blend')!.hidden = mode !== 3
    document.getElementById('key')!.innerHTML = [
      'Same camera and crop. Compare the lean of the central figure and the space between its legs.',
      'Each number identifies the same joint in both views. Select a row below to isolate one.',
      '<em>Orange</em> shows missing bronze. <em class="blue">Cyan</em> shows excess bronze. Unshaded areas agree.',
      'Drag to compare the original against the model at the registered camera.',
    ][mode]
    if (mode === 1)
      for (const [i, p] of fit.rows.entries()) {
        if (selected !== -1 && selected !== i) continue
        for (const g of [left, right]) {
          const [x, y] = g === left ? p.point : p.model
          g.fillStyle = g === left ? '#ffab73' : '#74ecf3'
          g.beginPath()
          g.arc(x, y, 16, 0, Math.PI * 2)
          g.fill()
          g.fillStyle = '#122726'
          g.font = 'bold 18px system-ui'
          g.textAlign = 'center'
          g.fillText(String(i + 1), x, y + 6)
        }
      }
    if (mode === 2) {
      left.drawImage(overlays[0], 0, 0)
      right.drawImage(overlays[1], 0, 0)
    }
    if (mode === 3) {
      right.drawImage(photo, crop.x, crop.y, w, h, 0, 0, w, h)
      right.globalAlpha = Number(range.value) / 100
      right.drawImage(frame, 0, 0)
      right.globalAlpha = 1
    }
  }
  range.oninput = () => show(3)
  buttons.forEach((b, i) => (b.onclick = () => show(i)))
  evidence.querySelectorAll<HTMLButtonElement>('[data-point]').forEach(
    (b, i) =>
      (b.onclick = () => {
        show(1, i)
        evidence.querySelector('nav')!.scrollIntoView()
      }),
  )
  show(0)
  document.querySelector('[role=status]')!.remove()
  evidence.hidden = false
  document.body.dataset.ready = 'true'
}
measure().catch((e) => {
  document.querySelector('[role=status]')!.textContent = 'Measurement failed. ' + e.message
  throw e
})
