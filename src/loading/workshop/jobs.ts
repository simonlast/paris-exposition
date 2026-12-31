import * as T from 'three'
import { architecture } from '../../places/architecture.ts'
import { cutting } from '../../renderer/cutting.ts'
import { keepPlants, raisePlants } from '../../plants/bedding.ts'
import { keepMonument, monuments, raiseMonument, type Monument } from '../../places/city/index.ts'
import { castForm, coursForms, keepCastings, type CoursForm } from '../../places/cours/index.ts'
import { castItaly, keepItaly, type ItalianPart } from '../../places/italy/index.ts'
import { harvest, reliefTemplate } from '../../kit/kit.ts'
import { lambert } from '../../places/lambert/lambert.ts'
import { drawnOf, formName, keepTiers, tierShapes, tiersReady } from '../../renderer/tiers.ts'
import { pomoneInside } from '../../places/pomone/pomoneHall.ts'
import { onEsplanade } from '../../places/south/index.ts'
import type { Relief, Result } from './result.ts'
import { keepMade, type Made, type Recorded } from './made.ts'
import { Packer, portable, unpack, type Pack, type Whole } from './pack.ts'

// Work that needs no renderer. Each job runs the ordinary builder and sends
// its finished shapes back, where the same builder finds them already made.
// A job that is missing or fails costs time, never detail.
// Some esplanade builders count as they go, so each share needs a worker that
// has not built the esplanade before.
const shares = 3
const beds = 7
export const needsFresh = (job: Job) => job.kind === 'esplanade'
export type Job =
  | { kind: 'esplanade'; share: number }
  | { kind: 'cours'; name: CoursForm }
  | { kind: 'monuments' }
  | { kind: 'italy' }
  | { kind: 'plants'; share: number; fine: boolean; whole?: boolean }
  | { kind: 'lambert' }

// Longest first, so that the workers finish together.
export const jobs: Job[] = [
  ...Array.from({ length: beds }, (_, share): Job => ({ kind: 'plants', share, fine: false })),
  ...Array.from({ length: shares }, (_, share): Job => ({ kind: 'esplanade', share })),
  { kind: 'cours', name: 'Sweden' },
  { kind: 'cours', name: 'Poland' },
  { kind: 'monuments' },
  { kind: 'italy' },
  { kind: 'lambert' },
  ...(Object.keys(coursForms) as CoursForm[])
    .filter((name) => name !== 'Sweden' && name !== 'Poland')
    .map((name): Job => ({ kind: 'cours', name })),
]

// Plants within arm's reach. The site opens before they have grown.
export const later: Job[] = Array.from({ length: beds }, (_, share): Job => ({
  kind: 'plants',
  share,
  fine: true,
  whole: cutting,
}))

// Finished meshes need their bounds in the first frame. Work them out here.
function measured(g: T.BufferGeometry) {
  g.computeBoundingSphere()
  return g
}
const skyline = Object.keys(monuments) as Monument[]
export function run(job: Job): { result: Result; transfer: ArrayBuffer[] } {
  const packer = new Packer()
  if (job.kind === 'monuments') {
    for (const name of skyline) packer.add(measured(raiseMonument(name)))
    return { result: { kind: 'monuments', pack: packer.pack }, transfer: packer.buffers() }
  }
  if (job.kind === 'plants') {
    for (const g of raisePlants(job.share, beds, job.fine, job.whole)) packer.add(g)
    return {
      result: { kind: 'plants', share: job.share, fine: job.fine, pack: packer.pack },
      transfer: packer.buffers(),
    }
  }
  if (job.kind === 'italy') {
    const castings = castItaly().map(({ part, finish, geometry, matrix }) => {
      packer.add(measured(geometry))
      return { part, finish, matrix: matrix.toArray() }
    })
    return { result: { kind: 'italy', pack: packer.pack, castings }, transfer: packer.buffers() }
  }
  if (job.kind === 'cours') {
    const castings = castForm(job.name).map(({ finish, geometry, matrix }) => {
      packer.add(measured(geometry))
      return { finish, matrix: matrix.toArray() }
    })
    return {
      result: { kind: 'cours', name: job.name, pack: packer.pack, castings },
      transfer: packer.buffers(),
    }
  }
  // Deal the templates out in the order they are met.
  const order = new Map<string, number>()
  const mine = (key: string) => {
    if (job.kind === 'lambert') return true
    if (!order.has(key)) order.set(key, order.size)
    return order.get(key)! % shares === job.share
  }
  const reliefs: Relief[] = []
  for (const { key, shape, size } of harvest(
    mine,
    job.kind === 'lambert'
      ? lambert
      : () => {
          architecture(onEsplanade)
          pomoneInside()
        },
  )) {
    if (!portable(shape)) continue
    const tiers = size ? drawnOf(shape, tierShapes(shape, size)) : []
    reliefs.push({
      key,
      shape: packer.add(shape),
      size: size?.toArray(),
      tiers: tiers.map((g) => packer.add(g)),
    })
  }
  // Some builders keep a part they use in several shapes, so send copies.
  return { result: { kind: job.kind, pack: packer.pack, reliefs }, transfer: [] }
}

// Everything else that a build made while it put the whole fair together, and which
// shape of the scene each one is.
export function collect({ made, reliefs, tiers }: Recorded) {
  const packer = new Packer()
  const stand: T.BufferGeometry[] = []
  const add = (g: T.BufferGeometry, own = g) => {
    const id = packer.add(g)
    stand[id] = own
    return id
  }
  const list: Relief[] = []
  for (const [key, { shape, copy }] of reliefs) {
    if (!portable(copy)) continue
    const found = tiers.find((t) => t.shape === shape)
    list.push({
      key,
      shape: add(copy, shape),
      size: found?.size.toArray(),
      tiers: (found?.shapes ?? []).map((g) => add(g === shape ? copy : g, g)),
    })
  }
  const own = [...made].map(([key, { shapes, stand, rest }]) => {
    if (!shapes.every(portable)) throw Error('Only plain shapes can be made in advance: ' + key)
    return { key, shapes: shapes.map((g, i) => add(g, stand[i])), rest }
  })
  // The large shapes among all others come from files of their own, so only what was made of them.
  const known = new Set([...reliefs.values()].map(({ shape }) => shape))
  const simpler = new Map<string, number[]>()
  for (const { shape, size, shapes, came } of tiers) {
    const name = came || known.has(shape) ? undefined : formName(shape, size)
    if (!name || simpler.has(name) || !shapes.every((g) => g === shape || portable(g))) continue
    simpler.set(
      name,
      shapes.map((g) => (g === shape ? -1 : add(g))),
    )
  }
  const result = {
    kind: 'made',
    pack: packer.pack,
    reliefs: list,
    made: own,
    tiers: [...simpler].map(([name, tiers]) => ({ name, tiers })),
  } satisfies Result
  return { result, stand }
}

// Hand the shapes to their builders. `whole` has those that need not wait.
export function receive(result: Result, whole?: Whole) {
  const shapes = unpack(result.pack, whole)
  give(result, shapes)
  return shapes
}
function give(result: Result, shapes: T.BufferGeometry[]) {
  if (result.kind === 'late') return
  if (result.kind === 'monuments') return skyline.forEach((name, i) => keepMonument(name, shapes[i]))
  if (result.kind === 'plants') return keepPlants(shapes, result.share, beds, result.fine)
  if (result.kind === 'italy')
    return keepItaly(
      result.castings.map(({ part, finish, matrix }, i) => ({
        part: part as ItalianPart,
        finish: finish as ReturnType<typeof castItaly>[number]['finish'],
        geometry: shapes[i],
        matrix: new T.Matrix4().fromArray(matrix),
      })),
    )
  if (result.kind === 'cours')
    return keepCastings(
      result.name as CoursForm,
      result.castings.map(({ finish, matrix }, i) => ({
        finish: finish as ReturnType<typeof castForm>[number]['finish'],
        geometry: shapes[i],
        matrix: new T.Matrix4().fromArray(matrix),
      })),
    )
  if (result.kind === 'made') {
    for (const { key, shapes: own, rest } of result.made)
      keepMade(key, { shapes: own.map((i) => shapes[i]), rest })
    for (const { name, tiers } of result.tiers ?? [])
      tiersReady(
        name,
        tiers.map((i) => shapes[i]),
      )
  }
  for (const { key, shape, size, tiers } of result.reliefs) {
    reliefTemplate(key, shapes[shape])
    if (size)
      keepTiers(
        shapes[shape],
        new T.Vector3().fromArray(size),
        tiers.map((i) => shapes[i]),
      )
  }
}
