import * as T from 'three'

// Three scales of wood and leaf geometry share the same UV and flex conventions.
// Offsets recover the common anchor for a transition without moving its vertices.
export function branchGeometry(layer: 'core' | 'fine' | 'shoot') {
  const fine = layer === 'fine',
    compact = layer === 'shoot'
  const offsets: number[] = []
  const xyz: number[] = [],
    normals: number[] = [],
    colors: number[] = [],
    uv: number[] = [],
    bend: number[] = [],
    index: number[] = []
  const pin = new T.Vector3()
  function vertex(
    p: T.Vector3,
    n: T.Vector3,
    u: number,
    v: number,
    tone: number,
    flex = 0,
    anchor?: T.Vector3,
    fan?: T.Vector3,
  ) {
    xyz.push(p.x, p.y, p.z)
    if (layer === 'core') {
      if (anchor) offsets.push(p.x - anchor.x, p.y - anchor.y, p.z - anchor.z)
      else offsets.push(0, 0, 0)
    }
    normals.push(n.x, n.y, n.z)
    colors.push(tone, tone, tone)
    uv.push(u, v)
    // Record fine anchors and the shared origin of each split fan.
    const pivot = fine ? pin : fan
    if (pivot) bend.push(p.x - pivot.x, p.y - pivot.y, p.z - pivot.z, flex)
    else bend.push(0, 0, 0, flex)
  }
  function quad(a: number, b: number, c: number, d: number) {
    index.push(a, b, c, c, b, d)
  }
  // Tapered, continuous rings. Flare the butt and carry the grain up the bole.
  function wood(points: T.Vector3[], radii: number[], sides: number, eased = false) {
    const start = xyz.length
    const axis = points.at(-1)!.clone().sub(points[0]).normalize()
    const right = new T.Vector3(1, 0, 0).cross(axis).normalize()
    const across = new T.Vector3().crossVectors(axis, right)
    // One full wrap puts identical texels on both sides of the seam.
    // Fix the origin before transporting the frame through the elbow.
    const vOrigin = 0.45 * (1 + axis.z)
    const vScale = Math.min(1.9, Math.max(1, 0.2 / radii[0]))
    let distance = 0
    points.forEach((p, j) => {
      if (layer === 'core' && j) distance += points[j - 1].distanceTo(p)
      if (eased) {
        // Transport the ring about the local path tangent to keep the
        // bark continuous through the bend.
        const before = points[j - 1],
          after = points[j + 1]
        const tangent = new T.Vector3()
        if (before) tangent.add(p.clone().sub(before).normalize())
        if (after) tangent.add(after.clone().sub(p).normalize())
        tangent.normalize()
        const q = new T.Quaternion().setFromUnitVectors(axis, tangent)
        right.applyQuaternion(q)
        across.applyQuaternion(q)
        axis.copy(tangent)
      }
      for (let i = 0; i <= sides; i++) {
        const a = (i * 2 * Math.PI) / sides,
          n = right.clone().multiplyScalar(Math.cos(a)).addScaledVector(across, Math.sin(a))
        const k = xyz.length / 3
        // On the low primary arms only, thicken below the union and
        // shelter the inside crease. Leave the root and distal pins fixed.
        const collar = eased && j === 1 ? 1 - 0.22 * n.y : 1
        const tone = sides > 5 && j < 2 ? 0.28 + j * 0.18 : 0.57 + 0.21 * (j / (points.length - 1))
        // A threefold flare on four sides would shift the ring centre.
        const r =
          radii[j] *
          collar *
          (1 + (j === 0 ? 0.19 : 0.086) * Math.cos(a * (sides === 4 ? 2 : 3) + j * 0.42))
        vertex(
          p.clone().addScaledVector(n, r),
          n,
          0.515 + (0.47 * i) / sides,
          layer === 'core'
            ? 0.015 + (0.47 * (vOrigin + distance * vScale)) / 10.5
            : 0.015 + (0.47 * j) / (points.length - 1),
          eased && j < 2 ? 0.49 + j * 0.11 - 0.16 * n.y : tone,
        )
        if (j && i) quad(k - sides - 2, k - sides - 1, k - 1, k)
      }
    })
    if (layer !== 'core' || sides < 4) return
    // Follow flare, taper and elbow with the smooth bark frame. Differentiate
    // around the physical ring, skipping its duplicated UV seam vertex.
    const stride = 3 * (sides + 1)
    const around = new T.Vector3(),
      along = new T.Vector3(),
      tmp = new T.Vector3()
    for (let j = 0; j < points.length; j++) {
      const row = start + stride * j
      for (let i = 0; i < sides; i++) {
        const k = row + 3 * i
        around
          .fromArray(xyz, row + 3 * ((i + 1) % sides))
          .sub(tmp.fromArray(xyz, row + 3 * ((i + sides - 1) % sides)))
        along
          .fromArray(xyz, j === points.length - 1 ? k : k + stride)
          .sub(tmp.fromArray(xyz, j === 0 ? k : k - stride))
        around.cross(along).normalize().toArray(normals, k)
        if (i === 0) around.toArray(normals, row + 3 * sides)
      }
    }
  }

  function finish() {
    const g = new T.BufferGeometry()
    if (offsets.length) g.setAttribute('fromStem', new T.Float32BufferAttribute(offsets, 3))
    for (const [name, arr, components] of [
      ['position', xyz, 3],
      ['normal', normals, 3],
      ['color', colors, 3],
      ['uv', uv, 2],
      ['bend', bend, 4],
    ] as const) {
      let attr: T.BufferAttribute
      if (compact && name === 'normal')
        attr = new T.Int16BufferAttribute(
          arr.map((x) => Math.round(32767 * x)),
          components,
          true,
        )
      // Fine woody and leaf tints are within [0,1], like the shoot UVs.
      else if ((compact && name === 'uv') || (fine && name === 'color'))
        attr = new T.Uint16BufferAttribute(
          arr.map((x) => Math.round(65535 * x)),
          components,
          true,
        )
      else if (compact && name === 'bend')
        attr = new T.Uint8BufferAttribute(
          arr.map((x) => Math.round(255 * x)),
          components,
          true,
        )
      else if (compact && name === 'color')
        attr = new T.Float16BufferAttribute(
          arr.map((x) => T.DataUtils.toHalfFloat(x)),
          components,
        )
      else attr = new T.Float32BufferAttribute(arr, components)
      g.setAttribute(name, attr)
    }
    g.setIndex(index)
    g.computeBoundingBox()
    g.computeBoundingSphere()

    // Shoots are culled by their own world boxes, padded for wind there.
    if (!compact) {
      g.boundingBox!.expandByScalar(0.16)
      g.boundingSphere!.radius += 0.16
    } else g.boundingBox!.expandByPoint(new T.Vector3())
    return g
  }
  return { vertex, wood, quad, pin, count: () => xyz.length / 3, finish }
}

// One visibility byte per receiver, in template order. The geometry starts
// with grey tones. Pack them with exposure before applying any instance tint.
export function packCanopy(g: T.BufferGeometry, access: string, offset = 0) {
  const color = g.getAttribute('color')
  const packed = new Uint8ClampedArray(color.count * 4)
  for (let i = 0; i < color.count; i++) {
    packed.fill(255 * color.getX(i), 4 * i, 4 * i + 3)
    packed[4 * i + 3] = access.charCodeAt(offset++)
  }
  g.setAttribute('color', new T.Uint8BufferAttribute(packed.buffer, 4, true))
  return offset
}
