import { Color } from 'three'
import { honourGate, honourWidth } from '../../world/model.ts'
import { both, finish, group, relief } from '../../kit/kit.ts'
import { core, finial, head, plinth, pylon, reeded, shaft } from './pylon.ts'
import { lightKept } from '../../light/name.ts'
import { fountains, frame, sidesLight } from './screen.ts'
import { booth, door, doorway, hatchFrame, lastDoor, niche, panelGround, panels } from './door.ts'
import { barrier, cage, capGlass, capRibs, drops, leaf, scrolls } from './gates.ts'

// Favier and Ventre, Porte d’honneur, with ironwork by Brandt. Four staggered
// gateways on each side of the avenue, joined by three openwork screens.
// Everything was staff, a reinforced plaster. No source names its paint. On A46137S and
// A47920 it has the colour of the sky, neutral and clean, while the palace behind is brown.
// The sunlit ribs are hardly brighter than flat faces, so it was matt: no silver, no shine.
const staff = 0xe2e5e7,
  silver = 0xdee2e4,
  // Floors of slots and grooves see about a third of the sky. Light that is kept by the surfaces
  // knows that, and only without it the paint has to be darker.
  deep = lightKept ? staff : 0x94989b,
  // Hairlines and gaps under the scrolls of the heads, nearly black in A47920.
  black = 0x56595b,
  hollow = 0x37362f,
  foot = 0xb9bab8,
  // The folds of the door walls are shallow and show as soft lines in A46338S. The slots under
  // the hood are of this colour too: near by they are clear dark teeth (A47920).
  fold = lightKept ? 0x9b9ea0 : 0xa6aaac,
  iron = 0x4d473c,
  glassy = 0xe6d9b8
// The screens are a greyer coat than the towers: the bright ribs send back about
// six tenths of what the frame round them does in A47920, half in A46137S.
const screen = new Color(silver).multiply(new Color(0.46, 0.45, 0.425)).getHex()
// Inside the openings A47920 is a warm dusty brown, a quarter as bright as the ribs, never black.
// At twice this the whole screen had .38 of the light of the towers beside it, for .18 on the plate.
const dusty = new Color(1, 0.93, 0.82)
const shaded = new Color(screen)
  .multiply(dusty)
  .multiplyScalar(lightKept ? 0.7 : 0.6 * sidesLight)
  .getHex()
const { inner, pitch, run } = honourGate

export const honour = () => finish('coat', gate)
function gate() {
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
    group(x, 0, z, side, () => {
      const out = side % 180 ? pylon.x : pylon.z
      put('reeds-' + n, reeded(w, n), 0, 0, out, staff)
      put('grooves-' + n, reeded(w, n, true), 0, 0, out, deep)
    })
  for (const s of both)
    for (let k = 0; k < 4; k++) {
      const z = (1.5 - k) * run
      for (const end of [0, 1]) {
        const x = s * (inner + k * pitch + end * honourWidth(k))
        put('shaft', () => shaft(), x, 0, z, staff)
        put('plinth', plinth, x, 0, z, foot)
        put('shaft-slots', () => shaft(true), x, 0, z, black)
        put('head', () => head(), x, 0, z, silver)
        put('head-gaps', () => head(true), x, 0, z, hollow)
        put('core', core, x, 0, z, 0x55564f)
        // Reeds only where no wall meets the shaft.
        reeds(x, z, (end ? -s : s) * 90, pylon.east, 8)
        if (k === 0 || end) reeds(x, z, 0, pylon.north, 5)
        if (k === 3 || !end) reeds(x, z, 180, pylon.north, 5)
      }
      const x = s * (inner + k * pitch + honourWidth(k) / 2)
      const size = k === 3 ? lastDoor : door
      put(k === 3 ? 'door-last' : 'door', () => doorway(size), x, 0, z, staff)
      put(k === 3 ? 'door-last-slots' : 'door-slots', () => doorway(size, true), x, 0, z, fold)
      for (const e of both)
        for (const f of both)
          put('finial', finial, x + e * (size.half + 0.03), 7.36, z + door.middle + f * 0.24, silver)
      // Ticket booths stand before the first two gateways of each side.
      if (k < 2)
        for (const e of both)
          group(x + e * 1.97, 0, z + 0.62, 0, () =>
            put(e < 0 ? 'booth' : 'booth-east', e < 0 ? booth : () => booth(true), 0, 0, 0, 0xd0d4d6),
          )
      // CNAM-II-10 has a barrier on this side of the pier too.
      if (k === 0 && s < 0) finish('paint', () => put('barrier', barrier, x + 0.95, 0, z - 0.2, iron))
      if (k === 3) {
        put('niche', niche, x, 0, z, 0x9b9a92)
        put('panels', panels, x, 0, z, 0x5c554b)
        put('panel-ground', panelGround, x, 0, z, 0x2f2b26)
        put('hatch-frame', hatchFrame, x, 0, z, 0x8a8272)
        continue
      }
      group(x, 0, z - 0.3, 0, () => {
        ironPier()
        finish('paint', () => put('barrier', barrier, -0.78, 0, 0.1, iron))
      })
      // The broad flat face of the casting looks away from the avenue.
      group(s * (inner + (k + 1) * pitch), 0, z - run / 2, s * -90, () => {
        put('frame', () => frame(), 0, 0, 0, staff)
        put('frame-slots', () => frame(true), 0, 0, 0, deep)
        put('fountains', () => fountains(false), 0, 0, 0, screen)
        put('fountain-sides', () => fountains(true), 0, 0, 0, shaded)
        for (const e of both)
          for (const f of both) put('finial', finial, e * 4.55, 7.25, f * 0.2, silver)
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
