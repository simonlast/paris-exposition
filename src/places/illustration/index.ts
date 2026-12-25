import { finish, relief } from '../../kit/kit.ts'
import { bush, dice, sow } from '../../plants/gardens.ts'
import { frieze } from './frieze.ts'
import { body, heights, platform, roof } from './plan.ts'
import {
  band,
  bronzeDoor,
  ceiling,
  columns,
  door,
  foot,
  glass,
  motto,
  solids,
  tub,
  woodwork,
} from './shapes.ts'

// The pavilion of the weekly L'Illustration at the Porte d'honneur, by Lambert, Saacké and Bailly:
// a small glazed body with bronze doors by Edgar Brandt under a square roof with a pierced frieze.
// After plan VII, the print of the door (PH1985:0165) and the colour plate in the weekly itself.
export function illustrationPavilion() {
  const own = (
    key: string,
    make: () => ReturnType<typeof band>,
    x = 0,
    y = 0,
    z = 0,
    wide = 1,
    turn = 0,
  ) => relief('illustration-' + key, make, x, y, z, wide, 1, 1, 0xffffff, turn)
  finish('coat', () => relief('illustration-steps', solids, 0, 0, 0, 1, 1, 1, 0xa29f97))
  finish('marble', () => {
    relief('illustration-foot', foot, 0, 0, 0, 1, 1, 1, 0x1c1a19)
    relief('illustration-columns', columns, 0, 0, 0, 1, 1, 1, 0x5d5449)
  })
  own('glass', glass)
  own('band', band)
  own('wood', woodwork)
  own('ceiling', ceiling)
  for (const s of [-1, 1]) {
    const turn = s > 0 ? 0 : 180
    own('door', bronzeDoor, 0, door.sill, s * (body.z - 0.03), 1, turn)
    own('motto', motto, 0, door.sill + door.high + 0.17, s * (body.z - 0.044), 1, turn)
    own('frieze', frieze, 0, heights.soffit, s * (roof.z + 0.02), (2 * roof.x + 0.08) / 4.6, turn)
    own(
      'frieze',
      frieze,
      s * (roof.x + 0.02),
      heights.soffit,
      0,
      (2 * roof.z + 0.08) / 4.6,
      s > 0 ? -90 : 90,
    )
  }
  // Two tubs of flowers stand before the lattice at every corner.
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      for (const side of [0, 1]) {
        const along = 0.6
        const x = s * (side ? roof.x + 0.12 : roof.x - along),
          z = t * (side ? roof.z - along : roof.z + 0.12)
        own('tub', tub, x, platform.top, z)
        flowers(x, platform.top + 0.34, z)
      }
}
// A leafy heap that narrows upwards, thick with red and pink.
function flowers(x: number, y: number, z: number) {
  const r = dice(x, z)
  bush(x, z, 0.22, 0.78, y, true)
  const dyes = [0xa8324a, 0x9c2438, 0xbb4a5c, 0x8c1f30, 0xc4637a]
  sow(
    'geranium',
    Array.from({ length: 84 }, (_, i) => {
      const t = (i + 0.5) / 84,
        a = i * 2.39996
      const out = 0.27 * (1 - t) ** 0.6 + 0.03 * r()
      return [
        x + out * Math.sin(a),
        y + 0.02 + 0.72 * t,
        z + out * Math.cos(a),
        0.24 + 0.1 * r(),
        dyes[i % 5],
      ]
    }),
  )
}
