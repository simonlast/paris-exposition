import { galleryAt, redfernSite, places, rad, type View } from './model.ts'
import { register } from './shopRegister.ts'

export type ShopFace = {
  id: string
  number: string
  name: string
  side: string
  x: number
  z: number
  nx: number
  nz: number
  half: number
}

const entries = new Map(register.map((row) => [row[0], row]))
function tenant(key: string, river: boolean) {
  const row = entries.get(key === 'WS7' ? 'WSEnd4' : key)
  if (row) return { number: String(row[1]), name: river && row[3] ? row[3] : row[2] }
  // The short side cases sit between two named end rooms. Their division
  // is unknown in the north. Both south-east returns belong to D.I.M.
  const [, , a] = entries.get(key.slice(0, 2) + 'End4')!
  const [, , b] = entries.get(key.slice(0, 2) + 'End3')!
  return {
    number: key === 'ES7' ? '37 + 39' : key === 'EN7' ? '1 + 3' : '2 + 4',
    name: a === b ? a : a + ' / ' + b,
  }
}

export const shopFaces: ShopFace[] = []
for (const p of places) {
  if (p.kind !== 'shops') continue
  const sx = Math.sign(p.x),
    sz = Math.sign(p.z)
  const block = (sx < 0 ? 'W' : 'E') + (sz < 0 ? 'N' : 'S')
  const { piers, edges } = galleryAt(p.z, p.x)
  const long = p.d > 20
  for (const direction of [-1, 1]) {
    const i = (long ? 0 : 2) + (direction > 0 ? 1 : 0)
    const id = block + 'End' + (i + 1)
    shopFaces.push({
      id,
      ...tenant(id, false),
      side: i === 3 ? (sz > 0 ? 'South landing' : 'North landing') : 'Cross passage',
      x: id === 'WSEnd4' ? redfernSite.x : p.x,
      z: sz * edges[i],
      nx: 0,
      nz: direction * sz,
      half: 2.65,
    })
  }
  const sw = !long && block === 'WS'
  for (let i = long ? 0 : 6; i < (long ? 6 : 7); i++) {
    const j = long ? Math.floor(i / 2) : 4
    const span = sw
      ? redfernSite.sideEnd - redfernSite.sideStart
      : long
        ? (piers[j + 1] - piers[j]) / 2
        : sz < 0
          ? p.d - 5.72
          : piers[5] - piers[4]
    const z = sw
      ? redfernSite.sideStart + span / 2
      : long
        ? sz * (piers[j] + span * ((i % 2) + 0.5))
        : sz < 0
          ? p.z
          : (piers[4] + piers[5]) / 2
    for (const river of [false, true]) {
      const nx = river ? sx : -sx
      const id = block + (river ? 'River' : 'Street') + (i + 1)
      shopFaces.push({
        id,
        ...tenant(block + (i + 1), river),
        side: river ? 'River' : 'Avenue',
        x: p.x + nx * 2.75,
        z,
        nx,
        nz: 0,
        half: span / 2 - 0.04,
      })
    }
  }
}

// Only the nearest opening on the sightline can be read. Use the same
// ground-relative coordinates as walking. Never search scene triangles.
export function shopInView(v: View) {
  if (Math.abs(v.x) > 21 || v.z < -72 || v.z > redfernSite.z + 10 || v.y > 3) return
  const dx = Math.sin(v.yaw * rad),
    dz = -Math.cos(v.yaw * rad),
    slope = Math.tan(v.pitch * rad)
  let nearest = 10,
    hit: ShopFace | undefined
  for (const face of shopFaces) {
    const incidence = -(dx * face.nx + dz * face.nz)
    if (incidence < 0.28) continue
    const x = v.x - face.x,
      z = v.z - face.z
    const t = (x * face.nx + z * face.nz) / incidence
    if (t < 0 || t >= nearest || Math.abs((x + t * dx) * face.nz - (z + t * dz) * face.nx) > face.half)
      continue
    const height = v.y + t * slope
    if (height < 0 || height > 5.3) continue
    nearest = t
    hit = face
  }
  return hit
}
