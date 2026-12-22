import * as T from 'three'
import { architecture } from '../architecture.ts'
import { keepPlants, raisePlants } from '../bedding.ts'
import { keepMonument, monuments, raiseMonument, type Monument } from '../backdrop/index.ts'
import { castForm, coursForms, keepCastings, type CoursForm } from '../cours/index.ts'
import { keepMurals } from '../cours/materials.ts'
import { murals } from '../cours/murals.ts'
import { castItaly, keepItaly } from '../italy/index.ts'
import { harvest, reliefTemplate } from '../kit.ts'
import { lambert } from '../lambert.ts'
import { keepTiers, tierShapes } from '../renderer/tiers.ts'
import { onEsplanade } from '../south/index.ts'
import { Packer, portable, unpack, type Pack } from './pack.ts'

// Work that needs no renderer. Each job runs the ordinary builder and sends
// its finished shapes back, where the same builder finds them already made.
// A job that is missing or fails costs time, never detail.
// Some esplanade builders count as they go, so each share needs a worker that
// has not built the esplanade before.
const shares = 3
export const needsFresh = (job: Job) => job.kind === 'esplanade'
export type Job =
  | { kind: 'esplanade'; share: number }
  | { kind: 'cours'; name: CoursForm }
  | { kind: 'monuments' }
  | { kind: 'murals' }
  | { kind: 'italy' }
  | { kind: 'plants' }
  | { kind: 'lambert' }

// Longest first, so that the workers finish together.
export const jobs: Job[] = [
  ...Array.from({ length: shares }, (_, share): Job => ({ kind: 'esplanade', share })),
  { kind: 'cours', name: 'Sweden' },
  { kind: 'cours', name: 'Poland' },
  { kind: 'monuments' },
  { kind: 'italy' },
  { kind: 'plants' },
  { kind: 'lambert' },
  { kind: 'murals' },
  ...(Object.keys(coursForms) as CoursForm[])
    .filter((name) => name !== 'Sweden' && name !== 'Poland')
    .map((name): Job => ({ kind: 'cours', name })),
]

type Relief = { key: string; shape: number; size?: number[]; tiers: number[] }
export type Result =
  | { kind: 'esplanade'; pack: Pack; reliefs: Relief[] }
  | { kind: 'lambert'; pack: Pack; reliefs: Relief[] }
  | { kind: 'cours'; name: CoursForm; pack: Pack; castings: { finish: string; matrix: number[] }[] }
  | { kind: 'monuments'; pack: Pack }
  | { kind: 'plants'; pack: Pack }
  | { kind: 'italy'; pack: Pack; castings: { finish: string; matrix: number[] }[] }
  | { kind: 'murals'; data: Uint8Array<ArrayBuffer> }

// Finished meshes need their bounds in the first frame. Work them out here.
function measured(g: T.BufferGeometry) {
  g.computeBoundingSphere()
  return g
}
const skyline = Object.keys(monuments) as Monument[]
export function run(job: Job): { result: Result; transfer: ArrayBuffer[] } {
  if (job.kind === 'murals') {
    const data = murals()
    return { result: { kind: 'murals', data }, transfer: [data.buffer] }
  }
  const packer = new Packer()
  if (job.kind === 'monuments') {
    for (const name of skyline) packer.add(measured(raiseMonument(name)))
    return { result: { kind: 'monuments', pack: packer.pack }, transfer: packer.buffers() }
  }
  if (job.kind === 'plants') {
    for (const g of raisePlants()) packer.add(g)
    return { result: { kind: 'plants', pack: packer.pack }, transfer: packer.buffers() }
  }
  if (job.kind === 'cours' || job.kind === 'italy') {
    const made = job.kind === 'italy' ? castItaly() : castForm(job.name)
    const castings = made.map(({ finish, geometry, matrix }) => {
      packer.add(measured(geometry))
      return { finish, matrix: matrix.toArray() }
    })
    if (job.kind === 'italy')
      return { result: { kind: 'italy', pack: packer.pack, castings }, transfer: packer.buffers() }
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
    job.kind === 'lambert' ? lambert : () => architecture(onEsplanade),
  )) {
    if (!portable(shape)) continue
    const tiers = size ? tierShapes(shape, size) : []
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

export function receive(result: Result) {
  if (result.kind === 'murals') return keepMurals(result.data)
  const shapes = unpack(result.pack)
  if (result.kind === 'monuments') return skyline.forEach((name, i) => keepMonument(name, shapes[i]))
  if (result.kind === 'plants') return keepPlants(shapes)
  if (result.kind === 'italy')
    return keepItaly(
      result.castings.map(({ finish, matrix }, i) => ({
        finish: finish as ReturnType<typeof castItaly>[number]['finish'],
        geometry: shapes[i],
        matrix: new T.Matrix4().fromArray(matrix),
      })),
    )
  if (result.kind === 'cours')
    return keepCastings(
      result.name,
      result.castings.map(({ finish, matrix }, i) => ({
        finish: finish as ReturnType<typeof castForm>[number]['finish'],
        geometry: shapes[i],
        matrix: new T.Matrix4().fromArray(matrix),
      })),
    )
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
