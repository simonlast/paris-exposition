import { finish, relief } from '../../kit/kit.ts'
import { setLine } from '../../kit/signs/block.ts'
import { solid } from '../../kit/signs/solid.ts'
import { hangPane } from '../bridge/shops/shopPanes.ts'
import { cabin, scales } from './plan.ts'
import { base, inside, ovals, step, timber, walls } from './shapes.ts'

// The kiosk of the Nacrolaque, an acetate that looks like mother of pearl, built round a tree
// beside the Porte d'honneur. After the ministry's photograph 00159555 and a printed one.
export function nacrolaqueKiosk() {
  const put = (key: string, make: () => ReturnType<typeof ovals>) =>
    relief('nacrolaque-' + key, make, 0, 0, 0, 1, 1, 1, 0xffffff)
  put('ovals', ovals)
  put('timber', timber)
  put('walls', walls)
  put('step', step)
  put('disc', base)
  put('inside', inside)
  // Clear glass in the thickness of the walls, behind each oval opening.
  const { half, foot: sill, top: head } = cabin.window
  for (let k = 0; k < 8; k++) {
    const turn = -Math.PI / 2 - (k * Math.PI) / 4,
      out = cabin.apothem - 0.03
    hangPane(
      out * Math.sin(turn),
      (sill + head) / 2,
      out * Math.cos(turn),
      2 * half + 0.04,
      head - sill + 0.04,
      90 + 45 * k,
    )
  }
  // Dark letters right across the upper oval on the west side, just above its middle.
  const { apothem, foot, top } = scales[1]
  finish('paint', () =>
    relief(
      'nacrolaque-name',
      () => solid(setLine('NACROLAQUE', -1.29, 1.29, 0, 0.25, { s: 0.036, t: 0.032 }, 0.28), 0, 0.02),
      -apothem - 0.003,
      (foot + top) / 2 - 0.13,
      0,
      1,
      1,
      1,
      0x4b443a,
      90,
    ),
  )
}
