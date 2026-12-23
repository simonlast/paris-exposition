// Puts a garment that has fallen over a figure (day_dress.mjs and its like) into a shop.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { V } from './cloth.mjs'
import { body } from './mannequin.mjs'

const kept = new URL('../../.test/cloth/', import.meta.url)
const mix = (a, b, t) => a + (b - a) * t
const sources = [readFileSync(new URL('./drape.mjs', import.meta.url), 'utf8'), body.toString()]

// cut is the garment, as a function of the body and its measures. A fall takes about a
// minute, so it is kept until the cut, the pose or the way of falling changes.
export function fallen(cut, pose, measures) {
  const name = new URL(createHash('sha1').update(JSON.stringify([cut.toString(), pose, measures, sources])).digest('hex') + '.json', kept) // prettier-ignore
  if (existsSync(name)) return JSON.parse(readFileSync(name))
  const figure = body(pose),
    p = V(0, 0, 0)
  const c = cut((x, y, z) => figure(p.set(x, y, z)), measures)
  const [P, N] = [c.P, c.N].map((a) => Array.from(a, (x) => +x.toFixed(5)))
  const out = { ...c, P, N, light: Array.from(c.light, (x) => +x.toFixed(3)) }
  mkdirSync(kept, { recursive: true })
  writeFileSync(name, JSON.stringify(out))
  return out
}

// Draws it. repeat is the size of the print in metres, only the panels to keep.
export function wear(
  { part },
  cloth,
  frame,
  region,
  { repeat = [0.25, 0.45], tint = 1, fill = 0, finish = 'cloth', only } = {},
) {
  // prettier-ignore
  const { P, N, faces, flat, light } = cloth
  const o = part(finish, region, { frame, tint, fill })
  const ids = flat.map(({ id, panel, at }) =>
    o.v(...P.slice(3 * id, 3 * id + 3), at[0] / repeat[0] + 0.37 * Math.floor(panel / 2), at[1] / repeat[1], mix(0.5, 1.14, light[id] ** 0.8), V(...N.slice(3 * id, 3 * id + 3)))) // prettier-ignore
  for (const f of faces) if (!only || only.includes(flat[f[0]].panel)) o.f(...f.map((i) => ids[i]))
  o.done()
}

// Threads that run down two panels sewn at both sides, from the upper seam to the hem.
// Each returns the place and the outward direction at a share of its length.
export function threads({ P, N, flat }, [front, back]) {
  const side = (k) => {
    const columns = new Map()
    for (const { id, panel, at } of flat)
      if (panel === k) {
        const x = Math.round(at[0] * 1e4)
        columns.set(x, [...(columns.get(x) ?? []), [at[1], id]])
      }
    return [...columns].sort((a, b) => a[0] - b[0]).map(([x, c]) => [x / 1e4, c.sort((a, b) => a[0] - b[0])]) // prettier-ignore
  }
  const row = [...side(front), ...side(back).reverse().slice(1, -1)]
  let far = 0
  const at = (a, id) => V(a[3 * id], a[3 * id + 1], a[3 * id + 2])
  return row.map(([x, c], i) => {
    far += i ? Math.abs(x - row[i - 1][0]) : 0
    const [y0, y1] = [c[0][0], c.at(-1)[0]]
    return {
      far,
      // Beyond the hem it goes on the way the cloth hangs.
      at(v) {
        const y = mix(y0, y1, v)
        let k = 1
        while (k < c.length - 1 && y > c[k][0]) k++
        const t = (y - c[k - 1][0]) / (c[k][0] - c[k - 1][0])
        return [P, N].map((a) => at(a, c[k - 1][1]).lerp(at(a, c[k][1]), t))
      },
    }
  })
}
