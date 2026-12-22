import { Color } from 'three'
import { honourGate, honourWidth } from './model.ts'
import { both, finish, group, relief } from './kit.ts'
import { core, finial, head, pylon, reeded, shaft } from './honour/pylon.ts'
import { fountains, frame, sidesLight } from './honour/screen.ts'
import { board, boardFrame, booth, door, doorway, lastDoor, niche } from './honour/door.ts'
import { barrier, cage, capGlass, capRibs, drops, leaf, scrolls } from './honour/gates.ts'

// Favier and Ventre, Porte d’honneur, with ironwork by Brandt. Four staggered
// gateways on each side of the avenue, joined by three openwork screens.
// Everything was staff, a reinforced plaster, washed with silver. A47920 shows
// how pale and cool it stands beside the stone of the Grand Palais.
const staff = 0xeae7de,
  silver = 0xe5e3da,
  iron = 0x4d473c,
  glassy = 0xe6d9b8
const shaded = new Color(silver).multiplyScalar(sidesLight).getHex()
const { inner, pitch, run } = honourGate

export function honour() {
  const put = (
    key: string,
    make: () => ReturnType<typeof shaft>,
    x: number,
    y: number,
    z: number,
    c: number,
    turn = 0,
  ) => relief('honour-' + key, make, x, y, z, 1, 1, 1, c, turn)
  const reeds = (x: number, z: number, side: number, w: number, n: number) =>
    group(x, 0, z, side, () =>
      put('reeds-' + n, reeded(w, n), 0, 0, side % 180 ? pylon.x : pylon.z, staff),
    )
  for (const s of both)
    for (let k = 0; k < 4; k++) {
      const z = (1.5 - k) * run
      for (const end of [0, 1]) {
        const x = s * (inner + k * pitch + end * honourWidth(k))
        put('shaft', shaft, x, 0, z, staff)
        put('head', head, x, 0, z, silver)
        put('core', core, x, 0, z, 0x55564f)
        // Reeds only where no wall meets the shaft.
        reeds(x, z, (end ? -s : s) * 90, pylon.east, 8)
        if (k === 0 || end) reeds(x, z, 0, pylon.north, 5)
        if (k === 3 || !end) reeds(x, z, 180, pylon.north, 5)
      }
      const x = s * (inner + k * pitch + honourWidth(k) / 2)
      const size = k === 3 ? lastDoor : door
      put(k === 3 ? 'door-last' : 'door', () => doorway(size), x, 0, z, staff)
      for (const e of both)
        for (const f of both)
          put('finial', finial, x + e * (size.half + 0.03), 7.36, z + door.middle + f * 0.24, silver)
      // Ticket booths stand before the first two gateways of each side.
      if (k < 2)
        for (const e of both)
          group(x + e * 1.97, 0, z + 0.62, 0, () =>
            put(e < 0 ? 'booth' : 'booth-east', e < 0 ? booth : () => booth(true), 0, 0, 0, 0xd4d5d0),
          )
      // CNAM-II-10 has a barrier on this side of the pier too.
      if (k === 0 && s < 0) finish('paint', () => put('barrier', barrier, x + 0.95, 0, z - 0.2, iron))
      if (k === 3) {
        put('niche', niche, x, 0, z, 0x9b9a92)
        put('board', board, x, 0, z, 0x474743)
        put('board-frame', boardFrame, x, 0, z, 0x6a6962)
        continue
      }
      group(x, 0, z - 0.3, 0, () => {
        ironPier()
        finish('paint', () => put('barrier', barrier, -0.78, 0, 0.1, iron))
      })
      group(s * (inner + (k + 1) * pitch), 0, z - run / 2, s * 90, () => {
        put('frame', frame, 0, 0, 0, staff)
        put('fountains', () => fountains(false), 0, 0, 0, silver)
        put('fountain-sides', () => fountains(true), 0, 0, 0, shaded)
        for (const e of both)
          for (const f of both) put('finial', finial, e * 4.55, 7.24, f * 0.2, silver)
      })
    }
}
function ironPier() {
  finish('paint', () => {
    relief('honour-cage', cage, 0, 0, 0, 1, 1, 1, iron)
    relief('honour-ribs', capRibs, 0, 0, 0, 1, 1, 1, iron)
    relief('honour-glass', capGlass, 0, 0, 0, 1, 1, 1, glassy)
  })
}
// Two shut leaves between a pair of piers, in the frame of the first pier.
export function carriageGate(width: number) {
  ironPier()
  group(width, 0, 0, 0, ironPier)
  const clear = width - 0.66
  finish('paint', () => {
    for (const s of both) {
      const x = width / 2 + (s * clear) / 4
      relief('honour-scrolls', scrolls, x, 0, 0, clear / 2 / leaf.w, 1, 1, iron)
      relief('honour-drops', drops, x, 0, 0, clear / 2 / leaf.w, 1, 1, glassy)
    }
  })
}
