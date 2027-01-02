// Footprints on the south esplanade. No Three import: model.ts loads this for
// walking and the map. Each building keeps its own measured numbers beside it.
import type { Solid, Move } from './solid.ts'
import * as towers from './towerSites.ts'
import * as court from './courtSites.ts'
import * as mulhouse from './mulhouseSites.ts'
import * as sevres from './sevresSites.ts'
import * as hotels from './hotelSites.ts'
import * as garden from './gardenPavilionSites.ts'
import * as louvre from './louvreSites.ts'
import * as diamonds from './diamantaireSites.ts'
import * as crystal from './christofleSites.ts'
import * as dome from './domeSites.ts'
import * as shop from './goldscheiderSites.ts'
import { copenhagenHit } from './copenhagenSites.ts'
import * as gates from '../gates/plan.ts'

const all = [
  towers,
  court,
  mulhouse,
  sevres,
  hotels,
  louvre,
  garden,
  diamonds,
  dome,
  shop,
  crystal,
  gates,
]
const solids = new Map<string, Solid[]>(all.flatMap((m) => Object.entries(m.solids)))
const moves = new Map<string, Move>(all.flatMap((m) => Object.entries(m.moves)))

// Keys are a plan number, or a number with its side of the avenue: '6E', '6W',
// and N or S of the mid-esplanade where a number repeats: '6NE'.
const keys = (ref: string, x: number, z: number) => {
  const side = x < 0 ? 'W' : 'E',
    end = z < 391 ? 'N' : 'S'
  return [ref + end + side, ref + side, ref]
}
type Site = { ref: string; x: number; z: number; w: number; d: number; h: number; rot: number }
export function relocate<P extends Site>(p: P): P {
  if ((p.z < 200 && p.ref !== '45') || Math.abs(p.x) > 130) return p
  for (const k of keys(p.ref, p.x, p.z)) if (moves.has(k)) return { ...p, ...moves.get(k) }
  return p
}
// What stands on a plot. Each step of a visitor asks, and a plot never moves.
const standing = new WeakMap<Site, { solids: ReturnType<typeof solids.get> }>()
// Undefined leaves the plain rectangle test in charge.
export function southHit(p: Site, x: number, z: number, pad: number): boolean | undefined {
  // The twins share a plot. Each keeps its own half.
  if (p.ref === '43') return p.z < 172.58 === z < 172.58 && copenhagenHit(x, z, pad)
  if ((p.z < 200 && p.ref !== '45') || Math.abs(p.x) > 130) return
  let list = standing.get(p)
  if (!list) {
    const k = keys(p.ref, p.x, p.z).find((k) => solids.has(k))
    standing.set(p, (list = { solids: k === undefined ? undefined : solids.get(k) }))
  }
  const u = x - p.x,
    v = z - p.z
  return list.solids?.some((s) => {
    if ('r' in s) return Math.hypot(u - s.x, v - s.z) < s.r + pad
    const c = Math.cos(s.turn ?? 0),
      n = Math.sin(s.turn ?? 0)
    const a = (u - s.x) * c + (v - s.z) * n,
      b = (v - s.z) * c - (u - s.x) * n
    return Math.abs(a) < s.w / 2 + pad && Math.abs(b) < s.d / 2 + pad
  })
}
