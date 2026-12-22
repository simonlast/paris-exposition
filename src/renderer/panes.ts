import * as T from 'three'

// Windows of pavilions come as one mesh of many sheets. Take out those large
// enough to show a clear picture, so that each can be given a true mirror.
// Smaller lights in glazing bars stay behind with a glint of the sky.

// Least side in metres and least area.
const small = 0.4,
  least = 0.7
const up = new T.Vector3(),
  across = new T.Vector3(),
  out = new T.Vector3()
type Quad = { corners: T.Vector3[]; middle: T.Vector3 }

export function takePanes(mesh: T.Mesh): T.Matrix4[] {
  const g = mesh.geometry,
    index = g.index,
    at = g.attributes.position
  if (!index || index.count % 6) return []
  mesh.updateWorldMatrix(true, false)
  const quads: Quad[] = []
  const kept: number[] = []
  const paint = g.attributes.color
  for (let i = 0; i < index.count; i += 6) {
    const [a, b, c, a2, c2, d] = [0, 1, 2, 3, 4, 5].map((k) => index.getX(i + k))
    const corners = [a, b, c, d].map((k) =>
      new T.Vector3().fromBufferAttribute(at, k).applyMatrix4(mesh.matrixWorld),
    )
    const leaves = () => {
      if (a !== a2 || c !== c2) return false
      // Strongly green sheets stand for the great windows among trees.
      if (paint && paint.getY(a) - paint.getX(a) > 0.1) return false
      across.subVectors(corners[1], corners[0])
      up.subVectors(corners[3], corners[0])
      if (Math.min(across.length(), up.length()) < small) return false
      if (across.length() * up.length() < least) return false
      // Upright rectangles only. Skylights and shelves mirror nothing but sky.
      out.subVectors(corners[2], corners[1]).sub(up)
      if (out.length() > 0.02 || Math.abs(across.dot(up)) > 0.02 * across.length() * up.length())
        return false
      out.crossVectors(across, up).normalize()
      return Math.abs(out.y) < 0.2
    }
    if (!leaves()) {
      for (let k = 0; k < 6; k++) kept.push(index.getX(i + k))
      continue
    }
    const middle = corners[0].clone().add(corners[2]).multiplyScalar(0.5)
    // The two faces of a thick sheet count once.
    if (!quads.some((q) => q.middle.distanceTo(middle) < 0.04)) quads.push({ corners, middle })
  }
  if (!quads.length) return []
  mesh.geometry = g.clone().setIndex(kept)
  if (!kept.length) mesh.visible = false
  // People walk on both sides, so every sheet gets a face to each.
  return quads.flatMap(({ corners, middle }) => {
    across.subVectors(corners[1], corners[0])
    up.subVectors(corners[3], corners[0])
    // Pictures stand on their feet, whichever corner came first.
    if (Math.abs(across.y) > Math.abs(up.y)) {
      out.copy(across)
      across.copy(up)
      up.copy(out)
    }
    if (up.y < 0) up.negate()
    return [1, -1].map((s) => {
      const x = across.clone().multiplyScalar(s)
      const z = new T.Vector3().crossVectors(x, up).normalize()
      return new T.Matrix4().makeBasis(x, up.clone(), z).setPosition(middle)
    })
  })
}
