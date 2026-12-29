// What makes a release a no. Knows nothing of browsers: it takes what release.mjs measured, `made` for the new version
// and `live` for the one that visitors have, and gives the reasons. No reason is a yes.
const mean = (list) => list.reduce((sum, v) => sum + v, 0) / list.length
const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) / 2)]
const s = (v) => `${v.toFixed(1)} s`

/** How the page's own clock compares with this program's: a covered window or a locked screen runs on slow cores. */
export function setting({ page, here, pictures, hidden }) {
  if (hidden) return ['the page counts as hidden']
  const wrong = []
  if (page > here * 1.6)
    wrong.push(`the page works ${(page / here).toFixed(1)} times slower than this program`)
  if (pictures < 50) wrong.push(`an empty page gets ${pictures.toFixed(0)} pictures a second`)
  return wrong
}

/** Visits: { faults: [text], door, shown, walked, dark, kind: 'first' | 'reload' }, times in seconds. */
export function visits(made, live) {
  const no = []
  made.forEach((v, i) => {
    const which = `visit ${i + 1} (${v.kind})`
    for (const fault of v.faults) no.push(`${which}: ${fault}`)
    if (v.faults.length) return
    if (v.dark) no.push(`${which}: the picture is black or empty`)
    if (!(v.walked >= 1)) no.push(`${which}: one can't walk after the door`)
  })
  for (const kind of ['first', 'reload'])
    for (const [key, name] of [
      ['door', 'the door opens'],
      ['shown', 'the scene is there'],
    ]) {
      const of = (list) => list.filter((v) => v.kind === kind && v[key] > 0).map((v) => v[key])
      const [a, b] = [of(made), of(live)]
      if (a.length && b.length && middle(a) > middle(b) * 1.1 + 0.3)
        no.push(`${kind}: ${name} after ${s(middle(a))}, live ${s(middle(b))}`)
    }
  return no
}

/**
 * Film: what flashes.mjs tells of each part, { walk: { flash, rows: [{ off }] } }. `flash` is how much of the picture had another
 * shape, shadow or light than the finished one, in per cent, times the seconds. Mere lack of sharpness doesn't count.
 */
export function film(made, live) {
  const no = []
  for (const [part, { flash, rows }] of Object.entries(made)) {
    const old = live[part]
    if (!old) continue
    const most = (list) => Math.max(0, ...list.map(({ off }) => off))
    if (flash > old.flash * 1.25 + 1)
      no.push(`film, ${part}: shapes or light change more on the way, ${flash} for ${old.flash} live`)
    else if (most(rows) > most(old.rows) * 1.25 + 1)
      no.push(
        `film, ${part}: up to ${most(rows)} % of the picture is wrong at once, live ${most(old.rows)} %`,
      )
  }
  for (const part of Object.keys(live)) if (!made[part]) no.push(`film, ${part}: nothing was filmed`)
  return no
}

/**
 * Pace: { place: [{ ms, late }] }, one for each visit: the mean time between two pictures that were really drawn, and how
 * many came over 50 ms after the last. One visit differs from the next by up to 2 ms, so only what holds for every
 * visit counts.
 */
export function pace(made, live) {
  const no = []
  for (const [place, ours] of Object.entries(made)) {
    const theirs = live[place]
    if (!theirs?.length || !ours.length) continue
    const all = (key, more) =>
      Math.min(...ours.map((v) => v[key])) > Math.max(...theirs.map((v) => v[key])) &&
      mean(ours.map((v) => v[key])) > mean(theirs.map((v) => v[key])) + more
    const told = (key) => [mean(ours.map((v) => v[key])), mean(theirs.map((v) => v[key]))]
    if (all('ms', 0.7)) {
      const [a, b] = told('ms')
      no.push(`${place}: ${(1000 / a).toFixed(0)} pictures a second, live ${(1000 / b).toFixed(0)}`)
    }
    if (all('late', 1)) {
      const [a, b] = told('late')
      no.push(`${place}: ${a.toFixed(0)} pictures come over 50 ms late, live ${b.toFixed(0)}`)
    }
  }
  return no
}

/** Memory: peaks in GB, one for each visit, of all the browser's programs together. */
export function memory(made, live) {
  if (!made.length || !live.length) return ['the memory could not be read']
  const [a, b] = [Math.max(...made), Math.max(...live)]
  return a > b * 1.03 + 0.2 ? [`memory: ${a.toFixed(1)} GB at the peak, live ${b.toFixed(1)}`] : []
}
