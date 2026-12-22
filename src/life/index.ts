// Movable period furniture. Everything here is placed from sites.ts, drawn in
// the shared painted batches of kit.ts, and thinned with distance there.
import { grow } from '../bedding.ts'
import { bush, globe, sow } from '../gardens.ts'
import { beam, relief } from '../kit.ts'
import { groundHeight, maitriseArcade } from '../model.ts'
import { cafeTable, foldedChair, ironChair, parkBench, slatChair } from './seating.ts'
import { noticeBoard, signpost } from './signs.ts'
import {
  benches,
  boards,
  chests,
  crates,
  hose,
  kiosks,
  seats,
  signposts,
  standards,
  tables,
  troughs,
  type SeatKind,
} from './sites.ts'
import { crate, hosepipe, kiosk, tub, trough, whiteBench } from './stands.ts'
import { chest } from './street.ts'

const forms = {
  slat: slatChair,
  folded: foldedChair,
  iron: () => ironChair(false),
  arm: () => ironChair(true),
}
// Weathering differs from chair to chair.
const wear = [0xffffff, 0xe9e2d6, 0xf4e6d0, 0xd9d2c6, 0xfff2dc]

export function chair(kind: SeatKind, x: number, z: number, facing: number, y = groundHeight(x, z)) {
  const tint = wear[Math.floor(Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5)) % wear.length]
  relief('life-' + kind, forms[kind], x, y, z, 1, 1, 1, tint, facing - 180)
}

export function life() {
  for (const [x, z, facing, kind = 'slat'] of seats) chair(kind, x, z, facing)
  for (const { x, z, size, plant, top } of crates) {
    const y = groundHeight(x, z)
    relief('life-crate', crate, x, y, z, size, size * 0.98, size, 0xffffff)
    const soil = y + size * 0.93
    if (plant === 'conifer')
      grow('cypress', [{ x, y: soil, z, size: 1.25, height: (top - soil + y) / 2, turn: x * 7 + z }])
    else globe(x, z, 0.52, top - soil + y, soil - 0.03)
  }
  for (const { x, z, top, width, seat: y } of standards) {
    const head = width * 0.92
    relief('life-tub', tub, x, y, z, 1, 1, 1, 0xffffff)
    beam(x, y + 0.3, z, x + 0.02, y + top - head * 0.8, z - 0.015, 0.035, 0.035, 0x5c4c38)
    globe(x + 0.02, z - 0.015, width, head, y + top - head)
  }
  // The northern stretch stands on a higher plinth and its plates show none.
  const { first, pitch, bays } = maitriseArcade
  for (let i = 0; i < bays; i++) {
    const { x, step, width, height } = troughs
    const z = first + i * pitch + step
    const y = groundHeight(x, z)
    relief('life-trough', trough, x, y, z, width, height, width, 0xffffff)
    bush(x, z, 0.3, 0.5, y + height * 0.86)
    sow('geranium', [
      [x - 0.16, y + height * 0.86, z - 0.17, 0.7, 0xc98a90],
      [x - 0.2, y + height * 0.86, z + 0.15, 0.62, 0xa8404a],
    ])
  }
  for (const { x, z, facing } of signposts)
    relief('life-signpost', signpost, x, groundHeight(x, z), z, 1, 1, 1, 0xffffff, facing - 180)
  for (const { x, z } of tables)
    relief('life-table', cafeTable, x, groundHeight(x, z), z, 1, 1, 1, 0xffffff, x * 70)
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
  relief('life-hose', () => hosepipe(hose, groundHeight), hose[0][0], 0, hose[0][1], 1, 1, 1, 0xffffff)
  // On the terrace beside the porch of Belgium, A47136S.
  relief('life-bench', whiteBench, 22.4, 0.02, -144.3, 1, 1, 1, 0xffffff, 90)
  relief('life-bench', whiteBench, 21.45, 0.7, -124, 1, 1, 1, 0xffffff, 174)
}
