// node tools/statueCheck.mjs --check : fails when a statue has not been looked at from every side.
//
// Every cast needs a sheet drawn from its present shape (tools/sculpture/round.mjs --keep)
// and the verdict of a fresh critic (docs/critique/round.md), both kept in docs/critique/statues.
// A human figure also needs its proportions measured against its plate, and a fresh critic's
// yes for every part of the body beside the photograph (docs/critique/parts.md).
// Statues that were live before this rule may stay with a failed verdict until their
// turn comes, but only as long as their shape stays the same. Anything new must pass.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const record = new URL('../docs/critique/statues/rounds.json', import.meta.url)
// Repeated ornament with no figure in it, and plain masses for pieces that no plate shows
// clearly. A figure never goes here.
const ornament =
  /^(arcade-fruit|petit-(fruit|band|arch|horn|crest)|horticulture-|africa-(fruit|rose|signs)|colonial-(band|lattice|tablet|fret|strip|square|scroll|ridge)|asie-(fret|crest)|eglise-cross|belgian-(rock|mass)|intransigeant-(band|cant)|bridge-lamp)/
// Carving that a wall closes off behind. Seen from the front half only.
const walls =
  /^(alpes-grapes$|pylon-|honour-|intransigeant-|illustration-|eglise-|asie-|africa-|colonial-(gable|lion)|tous-|bernard-|classe-|dutch-|club-|nancy-|sevres-air$|petit-|court-builder$|belgian-((craftsman|hooded|seated)$|front-))/
export const wall = (cast) => walls.test(cast)
export const fingerprint = (cast) =>
  createHash('sha256')
    .update(readFileSync(new URL(`../public/sculpture/${cast}.bin`, import.meta.url)))
    .digest('hex')
    .slice(0, 16)

export async function figures() {
  const { sites } = await import('../src/kit/sculptureSites.ts')
  return [...new Set(sites.map((s) => s.cast))].filter((c) => !ornament.test(c)).sort()
}

// Body measures of a human figure, [in the plate, in the shape], both in percent of its
// height. Critics who see only the shape can't tell that a head is too small.
const NEEDED = ['head', 'headWidth']
const SLACK = 0.06
export function offRatios(ratios) {
  if (!ratios?.plate) return ['no plate named']
  const off = NEEDED.filter((k) => !ratios[k]).map((k) => `${k} not measured`)
  for (const [part, pair] of Object.entries(ratios)) {
    if (part === 'plate') continue
    const [plate, ours] = Array.isArray(pair) ? pair : []
    if (!(plate > 0) || !(ours > 0)) off.push(`${part} is not a pair of numbers`)
    else if (Math.abs(ours / plate - 1) > SLACK)
      off.push(`${part} ${plate} in the plate, ${ours} in ours`)
  }
  return off
}

// What the critic of docs/critique/parts.md must have said yes to. A part that this piece does not
// have, or that is under cloth, is 'hidden'. One no fails the figure (Simon, 23 December 2026).
const PARTS = ['face-neck', 'chest', 'waist-hips', 'knees', 'ankles-feet', 'hands', 'whole']
export const noParts = (parts) =>
  PARTS.filter((k) => parts?.[k] !== 'yes' && (k === 'whole' || parts?.[k] !== 'hidden'))

// A carving that was already there and failing may give way to one that still fails, when a
// critic who doesn't know which is which finds the new one less bad (Simon, 22 December 2026:
// "feel free to ship anything that's a step up"). A figure carved on a wall may too, with `relief`
// in its row (Simon, 23 December 2026: "if something's clearly better than what's already there,
// you should just ship it"). Not a free-standing human figure: that has to pass.
export const gains = (row, cast) =>
  !!row.instead?.shape &&
  (!row.human || (!!row.relief && wall(cast))) &&
  row.instead.shape !== row.shape &&
  row.bad < row.instead.bad

// Simon let these six panels in with their faults on 23 December 2026: whole dancers carved from
// Bernard's plaster, in place of flat, cut-off ones. For these only, and only while the row's
// `excepted` names the present shape. The check keeps naming them until they pass.
// The mother and child of the Lambert garden joined them on 27 December 2026: Simon saw it beside
// the photograph of 1937, was told what the critic still refused, and chose "Yes, put it live".
// The Limoges peacock and Lambert's draped woman followed on 28 December 2026: asked whether both may
// stand in their gardens although they fail this check, Simon chose "Yes, both, and keep improving".
// Moser's gilded faun came in the same day. Told that he was waiting for an answer, Simon wrote: "Stop
// asking me questions unless you're truly stuck. I expect you to make these decisions … Keep shipping".
// The woman left of the door of class 7 came on 29 December 2026 under the same words, decided by the
// coordinator: her plinth stood empty, and the critic called her clearly better than that.
// The woman with the garland on the lawn followed the same day, at the bar the coordinator set for the
// others of this court: 2.5 or better from a fresh critic, and clearly better than her empty plinth.
// The woman with the tree trunk beside her and the figure right of the door passed the same bar.
const excepted =
  /^(bernard-(round-)?(left|middle|right)|lambert-mother|lambert-woman|limoges-peacock|moser-faun|court-door-woman|court-garland|court-trunk|court-door-right|court-garden-(left|middle|right))$/
export const except = (cast, row, shape) => excepted.test(cast) && !!shape && row?.excepted === shape

// Each fault is one line that says what to do about it.
export function faults(casts, all, shapeOf, hasSheet) {
  const found = []
  for (const cast of casts) {
    const row = all[cast]
    const draw = `draw it: node tools/sculpture/round.mjs ${cast} --keep`
    if (!row || !hasSheet(cast)) found.push(`${cast}: no all-round sheet, ${draw}`)
    else if (row.shape !== shapeOf(cast))
      found.push(`${cast}: the sheet is older than the shape, ${draw}`)
    else if (except(cast, row, shapeOf(cast))) continue
    else if (row.verdict === 'waiting' && row.before !== row.shape)
      found.push(
        `${cast}: no verdict yet, show its sheet to a fresh critic as docs/critique/statues/README.md says`,
      )
    else if (row.verdict === 'fail' && row.before !== row.shape && !gains(row, cast))
      found.push(`${cast}: fails from some side (${row.worst}), rebuild it or leave its place empty`)
    else if (
      row.verdict === 'pass' &&
      row.before !== row.shape &&
      !row.animal &&
      !row.ornament &&
      offRatios(row.ratios).length
    )
      found.push(
        `${cast}: wrong or unmeasured proportions (${offRatios(row.ratios).join(', ')}), see docs/critique/statues/README.md`,
      )
    else if (
      row.verdict === 'pass' &&
      row.before !== row.shape &&
      !row.animal &&
      !row.ornament &&
      !gains(row, cast) &&
      noParts(row.parts).length
    )
      found.push(
        `${cast}: no yes yet for ${noParts(row.parts).join(', ')}, show each part beside the photograph as docs/critique/parts.md says`,
      )
    else if (!['pass', 'fail', 'waiting'].includes(row.verdict)) found.push(`${cast}: unknown verdict`)
  }
  return found
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const casts = await figures()
  const all = JSON.parse(readFileSync(record, 'utf8'))
  const sheet = (c) => existsSync(new URL(`../docs/critique/statues/${c}.webp`, import.meta.url))
  const found = faults(casts, all, fingerprint, sheet)
  for (const f of found) console.error('✗ ' + f)
  for (const c of casts)
    if (except(c, all[c], fingerprint(c)))
      console.log(`${c}: excepted by Simon, still to mend: ${all[c].worst}`)
  for (const c of Object.keys(all))
    if (!casts.includes(c)) console.log(`${c}: no longer in the scene, its row can go`)
  const failed = casts.filter((c) => all[c]?.verdict === 'fail').length
  console.log(`${casts.length} statues, ${failed} still fail from some side`)
  process.exit(found.length ? 1 : 0)
}
