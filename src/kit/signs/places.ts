import { reimsName } from './reims.ts'
import { group, within } from '../kit.ts'
import { coursFrames } from '../../places/cours/index.ts'
import { christofleCraft, christofleEnd, christofleFront } from './christofle.ts'
import { form as crystal, front as porch } from '../../places/south/christofleSites.ts'
import { ahead, nameBox, shop } from '../../places/south/goldscheiderSites.ts'
import { poland as polish } from '../../places/cours/poland.ts'
import { czechSite } from '../../places/cours/plan.ts'
import { bannerFoot, bannerTop, form, site } from '../../places/south/louvreSites.ts'
import {
  czechKiosk,
  czechName,
  evolution,
  laStele,
  souvenirs,
  polandFront,
  polandGate,
} from './abroad.ts'
import { louvreBanner, louvreBannerName, louvreName } from './louvre.ts'
import { barrier, lastPew, rise } from '../../places/albert/eglisePlan.ts'
import { outerFrames } from '../../places/outer/frames.ts'
import { britishFrame } from '../../places/britain/metal.ts'
import { floor, gallery, hall, opening } from '../../places/britain/plan.ts'
import { bayLetter } from './britain.ts'
import {
  givers,
  giversRule,
  makers,
  notice as churchNotice,
  panels,
  pewName,
  verseBlue,
  verseRed,
} from './eglise.ts'
import { tourismBoard, tourismDown } from './tourism.ts'
import { notice, tourist } from '../../places/outer/tourism.ts'
import { kiosks } from '../furniture/sites.ts'
import { spread } from './block.ts'
import { inscribe, type Sign } from './relief.ts'

// Signs of pavilions that are built off the main thread. Only the main thread
// can hang signs, so their walls carry no letters of their own.
function louvre() {
  const k = site.scale
  const nameOnBanner = () => louvreBannerName((x) => bannerFoot(x / k) * k)
  group(site.x, 0, site.z, site.turn, () => {
    for (let side = 0; side < 8; side++)
      group(0, 0, 0, side * 45 + 180, () => {
        inscribe('louvre-banner', louvreBanner, 0, bannerTop * k, (form.wall - 0.12) * k)
        inscribe('louvre-banner-name', nameOnBanner, 0, bannerTop * k, (form.wall - 0.12) * k)
        if (side === 1)
          inscribe('louvre-name', louvreName, 0, 3.32 * k, (form.wall - 0.12) * k, 0xf6dfa6)
      })
  })
}
function goldscheider() {
  const k = shop.scale
  group(shop.x, 0, shop.z, 0, () =>
    group(ahead, 0, 0, 270, () => {
      for (const i of [-1, 1]) {
        // A thin film sits just off the box, on its front and both flanks.
        const [key, make] =
          i > 0 ? (['evolution', evolution] as const) : (['la-stele', laStele] as const)
        const x = i * nameBox.x * k,
          y = nameBox.y * k,
          z = nameBox.z * k,
          half = (nameBox.wide / 2) * k + 0.002
        inscribe(key, make, x, y, z + half)
        for (const side of [-1, 1]) inscribe(key, make, x + side * half, y, z, undefined, side * -90)
      }
    }),
  )
}
function christofle() {
  group(porch.x, 0, porch.z, 270, () => {
    inscribe('christofle-front', christofleFront, 0, 0, -crystal.panel.sunk)
    for (const s of [-1, 1]) {
      inscribe('christofle-craft', christofleCraft, s * 4.32, 0, 0)
      inscribe('christofle-end', christofleEnd, s * crystal.wing.end, 0, -5.22, 0x6f5f49, s * -90)
    }
  })
}
function cours() {
  const frames = coursFrames()
  within(frames.czech, () => {
    for (const s of [-1, 1]) inscribe('czech', czechName, s * 5.32, 2.55, -3.75, 0xe2dac6)
    const { x, z } = czechSite.kiosk
    inscribe('czech-kiosk', czechKiosk, x, 2.29, z + 1.25)
  })
  within(frames.poland, () => {
    inscribe('poland-front', polandFront, 0.02, 4.63, 0)
    group(0, 0, polish.gate, 180, () => inscribe('poland-gate', polandGate, 0.26, 4.62, 0.15))
  })
  within(frames.reims, () => inscribe('reims-library', reimsLines, 0, 0, 0.004))
}
// Painted capitals over the porch of the library of Reims, from A45647S.
const reimsLines = (): Sign => ({ forms: reimsName(), depth: 0, paint: 0x7f7c73 })
function tourism() {
  const red = 0x9a3024
  within(outerFrames.Tourisme(), () => {
    inscribe('tourism-board', tourismBoard, notice.left, notice.top, notice.face, red)
    // Down the edge of the south blade, and of the north one in postcard 155.
    inscribe('tourism-down', tourismDown, 0, 21.62, tourist.blade.south, red)
    inscribe('tourism-down', tourismDown, 0, 21.62, -tourist.blade.north, red, 180)
  })
}
function eglise() {
  within(outerFrames.Eglise(), () =>
    group(0, rise, 0, 0, () => {
      inscribe('eglise-verse-blue', verseBlue, 0, 0, -0.829, 0x33477c)
      inscribe('eglise-verse-red', verseRed, 0, 0, -0.829, 0x5d3a34)
      const { z } = panels
      inscribe('eglise-makers', makers, panels.makers.x, panels.makers.y, z)
      inscribe('eglise-givers', givers, panels.givers.x, panels.givers.y, z)
      inscribe('eglise-givers-rule', giversRule, panels.givers.x + 0.5, panels.givers.y - 0.949, z)
      const { board, z: post } = barrier
      inscribe('eglise-notice', churchNotice, board.l, board.b, post + 0.0445)
      inscribe('eglise-pew-name', pewName, -1.06, lastPew.rail + 0.003, lastPew.z + 0.0325)
    }),
  )
}
function britain() {
  const { piers, aisle } = gallery
  within(britishFrame(), () => {
    inscribe('bay-A', bayLetter('A'), -opening.half - 0.06, floor + 1.83, hall.far + 0.092, 0x3a3f42)
    piers.forEach((z, i) => {
      const letter = 'BCDE'[i]
      for (const s of [-1, 1])
        inscribe(
          'bay-' + letter,
          bayLetter(letter),
          s * (aisle + 0.135),
          floor + 1.895,
          z + 0.156,
          0x3a3f42,
        )
    })
  })
}
function souvenir() {
  const { x, z, facing, d } = kiosks[1]
  group(x, 0, z, facing - 180, () => inscribe('souvenirs', souvenirs, 0, 2.45, d / 2 + 0.0355))
}
export function placeSigns() {
  souvenir()
  britain()
  tourism()
  eglise()
  louvre()
  goldscheider()
  christofle()
  cours()
}
