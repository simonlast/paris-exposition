import * as T from 'three'
import { Masonry } from './quayStone.ts'

// Two-view fit to Rol 751 and Léon A73764X. See
// research/bridge-survey/foreground.md for controls and uncertainties.
export function quayWorks(scene: T.Scene) {
  const iron = new Masonry()
  // The foot is hidden. Continue the shaft below the double band to
  // the paving. Above the boards a narrow dark ring seats a domed cap.
  iron.turned(0, 0, 0, [
    [-5.977, 0.102, 0.29],
    [-5.91, 0.102, 0.62],
    [-5.29, 0.102],
    [-5.243, 0.102],
    [-5.24, 0.114, 0.39],
    [-5.225, 0.114, 0.57],
    [-5.221, 0.102],
    [-5.18, 0.102],
    [-5.176, 0.114, 0.44],
    [-5.161, 0.114, 0.61],
    [-5.157, 0.102],
    [-5.14, 0.102],
    [-1.971, 0.102],
    [-1.95, 0.102],
    [-1.948, 0.108, 0.11],
    [-1.927, 0.108, 0.18],
    [-1.925, 0.101, 0.41],
    [-1.896, 0.095, 0.53],
    [-1.866, 0.077, 0.63],
    [-1.841, 0.046, 0.68],
    [-1.831, 0, 0.66],
  ])
  // Oblique Rol view resolves horizontal joints. No text is legible.
  // On Rol, widths measured across the panel constrain the end grain
  // more tightly than the frontal view. Each board engages the pole 3 mm.
  const thickness = 0.018,
    edge = 0.006,
    pitch = 1.68 / 10,
    shaftCount = iron.parts[0].attributes.position.count
  for (let i = 0; i < 10; i++)
    iron.block(-0.099 - thickness / 2, -3.774 + i * pitch, 0, thickness, pitch - 0.003, 0.92, edge)
  // Close the normal seam along the meridian of the turned shaft.
  const { normal: normals, position: vertices } = iron.parts[0].attributes
  const v = new T.Vector3()
  for (let i = 0; i < shaftCount; i++) {
    v.set(vertices.getX(i), 0, vertices.getZ(i))
    if (v.lengthSq() < 1e-8) v.set(0, 1, 0)
    else {
      const n = normals.getY(i)
      v.setLength(Math.sqrt(Math.max(0, 1 - n * n)))
      v.y = n
    }
    normals.setXYZ(i, v.x, v.y, v.z)
  }
  const mesh = iron.finish(
    scene,
    new T.MeshStandardMaterial({
      color: 0xf3f1eb,
      roughness: 0.82,
      metalness: 0.01,
      vertexColors: true,
    }),
  )
  // Neutral shaft and cool board faces. Recessed bevels at opposing
  // edges receive less light than the open fronts and exposed ends.
  const { color, position } = mesh.geometry.attributes
  for (let i = 0; i < shaftCount; i++) color.setZ(i, color.getX(i))
  for (let i = shaftCount; i < color.count; i++) {
    const h = position.getY(i) + 3.774
    const joint = Math.round(h / pitch)
    const distance = Math.abs(h - joint * pitch)
    const shade =
      joint > 0 && joint < 10 ? 1 - 0.64 * (1 - T.MathUtils.smoothstep(distance, 0.0015, edge)) : 1
    color.setXYZ(i, 0.94 * shade, 0.94 * shade, 0.98 * shade)
  }
  mesh.rotation.y = -0.67
  mesh.position.set(-27.93, 0, 67.72)
  mesh.name = 'West quay sign'
  return mesh
}
