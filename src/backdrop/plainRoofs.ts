import { Finish, type Mass } from './mass.ts'

const lead = 0x868d90,
  zinc = 0x9a9f9f,
  glazing = 0xa3a39b,
  stone = 0xd8ccb5

// The shopping galleries carried a flat lead roof with a strip of glass.
function strip(m: Mass, x: number, z: number, wide: number, long: number, y: number) {
  // The deck ends inside the stone bands, a centimetre from every face of theirs.
  m.box(x, y + 0.01, z, wide - 0.02, 0.11, long - 0.02, lead, Finish.lead, Finish.lead)
  for (const s of [-1, 1]) m.box(x + (s * (wide - 0.3)) / 2, y, z, 0.3, 0.45, long, stone)
  const n = Math.round(long / 10)
  for (let i = 0; i < n; i++)
    m.at(x, 0, z + (i + 0.5 - n / 2) * (long / n), 90, () => {
      m.box(0, y, 0, 6.4, 0.4, 2.6, zinc, Finish.lead)
      m.roof(0, y + 0.4, 0, 6.4, 0.5, 2.6, 0.2, glazing, Finish.glassRoof)
    })
}

export function plainRoofs(m: Mass) {
  strip(m, -64.43, 181.42, 8.7, 108.8, 6.27)
  m.at(-94.04, 0, 129.72, 90, () => strip(m, 0, 0, 8.7, 53.4, 6.27))
  strip(m, 63.01, 163, 8.7, 74, 6.27)
}
