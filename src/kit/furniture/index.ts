// Movable period furniture. Everything here is placed from sites.ts, drawn in
// the shared painted batches of kit.ts, and thinned with distance there.
import * as T from 'three'
import { grow } from '../../plants/bedding.ts'
import { bush, globe, sow } from '../../plants/gardens.ts'
import { beam, placement, relief } from '../kit.ts'
import { eastern, turf } from '../../places/lambert/lambertSites.ts'
import { groundHeight } from '../../world/model.ts'
import { foldedChair, ironChair, slatChair } from './chairs.ts'
import { caneChair, crossedTable, laidTable, wickerChair } from './bentwood.ts'
import { cafeTable, parkBench } from './seating.ts'
import { noticeBoard, signpost } from './signs.ts'
import {
  benches,
  boards,
  chests,
  bellLamps,
  crates,
  kiosks,
  seats,
  signposts,
  standards,
  tables,
  type SeatKind,
} from './sites.ts'
import { tallLamp } from '../../places/honour/street.ts'
import { crate, kiosk, tub, trough, whiteBench } from './stands.ts'
import { stackedChair } from './stacked.ts'
import { chest } from './street.ts'

const forms = {
  slat: slatChair,
  folded: foldedChair,
  iron: (seed: number) => ironChair(false, seed),
  arm: (seed: number) => ironChair(true, seed),
  stacked: stackedChair,
  // Slats and irons in ochre paint. A45626S.
  ochre: slatChair,
  cane: (seed: number) => caneChair(false, seed),
  fan: (seed: number) => caneChair(true, seed),
  blue: () => wickerChair(true),
  straw: () => wickerChair(false),
}
const laid = { crossed: crossedTable, laid: () => laidTable(1), pair: () => laidTable(3) }
// Three slatted chairs with their own boards, stains and rust stand in turn.
const makes = {
  slat: 3,
  folded: 2,
  iron: 2,
  arm: 1,
  stacked: 3,
  ochre: 3,
  cane: 2,
  fan: 1,
  blue: 1,
  straw: 1,
}
// Weathering differs from chair to chair.
const wear = [0xffffff, 0xe9e2d6, 0xf4e6d0, 0xd9d2c6, 0xfff2dc, 0xcfc6b8, 0xefe9e2]
const painted: Partial<Record<SeatKind, number[]>> = { ochre: [0xffd795, 0xf3c988, 0xffdfa6] }
const spot = new T.Vector3()

// One movable chair. `facing` is the walking yaw of whoever sits on it. Inside
// a group() both are in the frame of the group.
// `tone` stands in for the wear of the wood where a photograph shows it.
export function chair(
  kind: SeatKind,
  x: number,
  z: number,
  facing: number,
  y = groundHeight(x, z),
  tone?: number,
) {
  spot.set(x, 0, z).applyMatrix4(placement())
  const roll = (k: number) => Math.abs(Math.sin(spot.x * 12.9898 + spot.z * 78.233 + k) * 43758.5) % 1
  const tints = painted[kind] ?? wear
  const make = Math.floor(roll(1.7) * makes[kind])
  relief(
    'life-' + kind + make,
    () => forms[kind](make + 1),
    x,
    y,
    z,
    1,
    1,
    1,
    tone ?? tints[Math.floor(roll(0) * tints.length)],
    // Nobody sets a chair down quite straight.
    facing - 180 + 5 * (roll(3.1) - 0.5),
  )
}

export function life() {
  for (const [x, z, facing, kind = 'slat'] of seats) chair(kind, x, z, facing)
  for (const { x, z, size, plant, top } of crates) {
    const y = groundHeight(x, z)
    relief('life-crate', crate, x, y, z, size, size * 0.98, size, 0xffffff)
    const soil = y + size * 0.93
    // Young cypresses left to grow, feathery and pointed. A47096S has daylight
    // between the boughs, and the thin one shows its stem.
    if (plant === 'conifer') {
      const h = top - soil + y
      grow('falseCypress', [
        {
          x,
          y: soil,
          z,
          size: ((z > 145 ? 0.26 : 0.19 + 0.02 * Math.sin(z * 9)) * h) / 1.5,
          height: h / 6,
          turn: 3 * x + z,
        },
      ])
    } else if (plant === 'fir')
      grow('falseCypress', [
        { x, y: soil, z, size: 0.34, height: (top - soil + y) / 6, turn: x * 7 + z },
      ])
    else globe(x, z, 0.52, top - soil + y, soil - 0.03, 0.4)
  }
  for (const { x, z, top, width, seat: y } of standards) {
    const head = width * 0.92
    relief('life-tub', tub, x, y, z, 1, 1, 1, 0xffffff)
    beam(x, y + 0.3, z, x + 0.02, y + top - head * 0.8, z - 0.015, 0.035, 0.035, 0x5c4c38)
    globe(x + 0.02, z - 0.015, width, head, y + top - head)
  }
  for (const { x, z, facing } of signposts)
    relief(
      'life-signpost',
      signpost,
      x,
      turf(x - eastern.x, z - eastern.z) - 0.04,
      z,
      1,
      1,
      1,
      0xffffff,
      facing - 180,
    )
  for (const { x, z, turn } of bellLamps) tallLamp(x, z, groundHeight(x, z), turn)
  for (const { x, z, turn = 0, kind } of tables)
    if (kind) relief('life-table-' + kind, laid[kind], x, groundHeight(x, z), z, 1, 1, 1, 0xffffff, turn)
    else relief('life-table', cafeTable, x, groundHeight(x, z), z, 1, 1, 1, 0xffffff, x * 70)
  for (const { x, z, facing } of benches)
    relief('life-park-bench', parkBench, x, groundHeight(x, z), z, 1, 1, 1, 0xffffff, facing - 180)
  for (const { x, z, facing } of boards)
    relief('life-board', noticeBoard, x, groundHeight(x, z), z, 1, 1, 1, 0xffffff, facing - 180)
  for (const { x, z, facing } of chests)
    relief('life-chest', chest, x, groundHeight(x, z), z, 1, 1, 1, 0xffffff, facing - 180)
  for (const [i, k] of kiosks.entries())
    relief(
      'life-kiosk' + i,
      () => kiosk(k.w, k.d, k.h, k.dark),
      k.x,
      0,
      k.z,
      1,
      1,
      1,
      0xffffff,
      k.facing - 180,
    )
  // At both ends of the terrace of Belgium, turned to each other, A47136S.
  relief('life-bench', whiteBench, 21.45, 0.565, -135.38, 1, 1, 1, 0xffffff, -6)
  relief('life-bench', whiteBench, 22.8, 0.565, -121.94, 1, 1, 1, 0xffffff, 174)
}
