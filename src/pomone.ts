import lights from './pomonePanels.json' with { type: 'json' }
import * as T from 'three'
import { places, rad } from './model.ts'
import { staticBatches } from './renderer/staticBatches.ts'
import type { Finishes } from './streetMaterials.ts'
import { transom } from './pomoneLights.ts'

// Roux-Spitz, Bâtiments et jardins, figs. 26–27. Coordinates are relative
// to the central hall, +z toward the entrance stair. Heights from A47152S
// and A45587S. The 45 degree turn toward the bridge is an interpretation.
const wall = 0xd9cfbe,
  lip = 0xebe0cf,
  base = 0x3c3533,
  casing = 0x72614f,
  steel = 0xe4dacf,
  pane = 0x5d5e5c,
  frame = 0x826f55
const both = [-1, 1]
type Surfaces = Pick<Finishes, 'stucco' | 'bronze'>
export function pomone(scene: T.Scene, finishes: Surfaces, foliage: T.Texture) {
  const site = places.find((p) => p.kind === 'pomone')!
  const hall = new T.Group()
  hall.position.set(site.x, 0, site.z)
  hall.rotation.y = -135 * rad
  hall.name = 'Pomone'
  const cube = new T.BoxGeometry()
  const drumShape = new T.CylinderGeometry(1, 1, 1, 8).rotateY(Math.PI / 8)
  const glass = new T.MeshStandardMaterial({ roughness: 0.147, metalness: 0.06 })
  glass.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `
    #include <lights_fragment_end>
    // Estimated double surface reflection and the open portion of the sky seen
    // over the opposite gallery, which the distant daylight probe lacks.
    vec3 ray=transformDirectionByInverseViewMatrix(reflect(-geometryViewDir,normal),viewMatrix);
    float sky=smoothstep(.124,.327,ray.y);
    reflectedLight.indirectSpecular*=mix(.86,5.9,sky);
    reflectedLight.indirectSpecular+=sky*.044*vec3(1.,1.027,1.07);
    reflectedLight.directSpecular=reflectedLight.directSpecular/(1.+reflectedLight.directSpecular*.68);
    `,
    )
  }
  const lead = new T.MeshStandardMaterial({ roughness: 0.42, metalness: 0.52 })
  const leaf = new T.MeshStandardMaterial({
    alphaTest: 0.38,
    map: foliage,
    side: T.DoubleSide,
    roughness: 0.84,
  })
  const frond = new T.PlaneGeometry()
  const uv = frond.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.013 + 0.471 * uv.getX(i), 0.514 + 0.469 * uv.getY(i))
  const stone = finishes.stucco
  const bins = new Map<T.Material, Map<T.BufferGeometry, { m: T.Matrix4[]; c: number[] }>>()
  const p = new T.Object3D()
  let local = new T.Matrix4()
  function group(x: number, y: number, z: number, bearing: number, fn: () => void) {
    const prev = local
    local = prev.clone().multiply(new T.Matrix4().makeRotationY(-bearing * rad).setPosition(x, y, z))
    fn()
    local = prev
  }
  function place(
    g: T.BufferGeometry,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    ry = 0,
    rx = 0,
    rz = 0,
  ) {
    p.position.set(x, y, z)
    p.scale.set(w, h, d)
    p.rotation.set(rx, ry, rz, 'YXZ')
    p.updateMatrix()
    if (!bins.has(mat)) bins.set(mat, new Map())
    const batch = bins.get(mat)!
    if (!batch.has(g)) batch.set(g, { m: [], c: [] })
    const b = batch.get(g)!
    b.m.push(new T.Matrix4().multiplyMatrices(local, p.matrix))
    b.c.push(c)
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    ry = 0,
    rx = 0,
    rz = 0,
  ) {
    const mat =
      c === wall || c === lip || c === base
        ? stone
        : c === pane || c === 0x544f4c
          ? glass
          : c === steel
            ? lead
            : finishes.bronze
    place(cube, mat, x, y + h / 2, z, w, h, d, c, -ry * rad, rx, rz)
  }
  function drum(y: number, r: number, h: number, c: number) {
    place(drumShape, stone, 0, y + h / 2, 0, r, h, r, c)
  }
  function beam(
    x: number,
    y: number,
    z: number,
    X: number,
    Y: number,
    Z: number,
    w: number,
    d: number,
    c: number,
  ) {
    const dx = X - x,
      dy = Y - y,
      dz = Z - z
    // The lead strips lie in the plane of a single light.
    place(
      cube,
      c === lip ? stone : lead,
      (x + X) / 2,
      (y + Y) / 2,
      (z + Z) / 2,
      w,
      Math.hypot(dx, dy, dz) + 0.0025,
      d,
      c,
      0,
      0,
      -Math.atan2(dx, dy),
    )
  }
  // Slim cut strokes of the lettering within the transom, in a 6 by 8 grid.
  // Each pair of digits is a vertex. Spaces separate strokes.
  const strokes: Record<string, string> = {
    A: '003860 1353',
    B: '000848675504 045463514000',
    C: '6748180602104061',
    D: '000838576662513000',
    E: '68080060 0454',
    H: '0008 6068 0464',
    I: '3038',
    L: '080060',
    M: '0008326860',
    N: '00086068',
    O: '022040626648280602',
    P: '00084867655404',
    R: '00084867655404 3460',
    T: '0868 3830',
    S: '67481806054462504001',
    U: '080220406268',
    "'": '3836',
  }
  function letters(text: string, y: number, width: number, height: number, depth: number) {
    const advance = width / text.length
    for (let i = 0; i < text.length; i++) {
      if (text[i] === ' ') continue
      for (const path of strokes[text[i]].split(' ')) {
        const x = (k: number) => -width / 2 + advance * (i + 0.12 + Number(path[k]) * 0.127)
        const h = (k: number) => y + (Number(path[k]) * height) / 8
        for (let j = 2; j < path.length; j += 2)
          beam(
            x(j - 2),
            h(j - 1),
            depth,
            x(j),
            h(j + 1),
            depth,
            height * 0.09,
            depth > 9 ? 0.069 : 0.017,
            steel,
          )
      }
    }
  }
  function glasswork() {
    // The glass field, slender second set of cames and heavy main arcs
    // all sit at different depths. Inferred variations in the cut glass.
    box(0, 4.2, 7.015, 5.34, 4.35, 0.03, pane)
    // Divide the polygonized lights along the measured bars. Each piece
    // has a backed rim and a slightly tilted front, inset in the lead. The
    // glass colour and local curvature are inferred. All pieces reflect the
    // same sky probe, oriented by the sun in the archive and the live view.
    const pos: number[] = [],
      normal: number[] = [],
      index: number[] = [],
      colors: number[] = []
    const n = new T.Vector3()
    for (const [i, pts] of lights.entries()) {
      const contour: T.Vector2[] = []
      const k = pos.length / 3
      const dx = Math.sin(i * 23.53),
        dy = Math.cos(i * 74.81)
      let left = 10,
        right = -10,
        lower = 10,
        upper = 0
      for (let j = 0; j < pts.length; j += 2) {
        const x = pts[j] / 100 - 2.67,
          y = 8.55 - pts[j + 1] / 100
        contour.push(new T.Vector2(x, y))
        left = Math.min(left, x)
        right = Math.max(right, x)
        upper = Math.max(upper, y)
        lower = Math.min(lower, y)
      }
      const cx = (left + right) * 0.5,
        cy = (lower + upper) * 0.5
      const sx = (0.008 * dx) / (right - left),
        sy = (0.008 * dy) / (upper - lower)
      n.set(-sx, -sy, 1).normalize()
      const tone = 0.083 + 0.072 * Math.cos(2.42 * i)
      // Uneven rolled surfaces spread the highlight across adjacent pieces.
      n.set(n.x + 0.067 * dx, n.y + 0.074 * dy, n.z).normalize()
      for (const { x, y } of contour) {
        pos.push(x, y, 7.04 + sx * (x - cx) + sy * (y - cy))
        normal.push(n.x, n.y, n.z)
        colors.push(tone * 1.03, tone, tone * 0.95)
      }
      for (const f of T.ShapeUtils.triangulateShape(contour, []))
        index.push(k + f[0], k + f[1], k + f[2])
      // Turn the edge back into the dark supporting layer.
      for (const { x, y } of contour) {
        pos.push(x, y, 7.026)
        normal.push(0, 0, 1)
        colors.push(0.038, 0.032, 0.028)
      }
      const len = contour.length
      for (let j = 0; j < len; j++) {
        const a = k + j,
          b = k + ((j + 1) % len)
        index.push(a, b, b + len, b + len, a + len, a)
      }
    }
    const g = new T.BufferGeometry()
    g.setIndex(index)
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    const lightsMaterial = glass.clone()
    lightsMaterial.vertexColors = true
    lightsMaterial.onBeforeCompile = glass.onBeforeCompile
    place(g, lightsMaterial, 0, 0, 0, 1, 1, 1, 0xffffff)
    transom(beam)
    letters('AU BON MARCHE', 4.32, 4.95, 0.29, 7.116)
    letters("ATELIER D'ART", 4.723, 1.97, 0.146, 7.116)
    letters('POMONE', 4.901, 1.958, 0.38, 7.116)
  }
  function entrance() {
    glasswork()
    group(-1.54, 0, 0, 0, () => letters('SORTIE', 3.928, 0.84, 0.135, 7.093))
    group(1.54, 0, 0, 0, () => letters('ENTREE', 3.928, 0.84, 0.135, 7.093))
    // Open leaf at the left jamb. The other leaf is almost edge-on.
    group(-2.61, 1.42, 7.1, -82, () => {
      for (const y of [0, 2.69]) box(-1.1, y, 0, 2.24, 0.063, 0.07, frame)
      for (const x of [-2.2, 0]) box(x, 0, 0, 0.063, 2.7, 0.07, frame)
      // Parallel bent ribs on the open leaf turn upward to the head rail.
      for (let i = 0; i < 5; i++) {
        const t = i * 0.211,
          x = -2.004 + t
        let X = x,
          Y = 1.59 - 0.111 * i
        beam(x, 0, 0, x, Y, 0, 0.031, 0.031, casing)
        for (let k = 1; k <= 9; k++) {
          const a = (k * Math.PI) / 18,
            u = x + 0.979 * Math.sin(a),
            v = Y + (2.702 - Y) * (1 - Math.cos(a))
          beam(X, Y, 0, u, v, 0, 0.03, 0.031, casing)
          X = u
          Y = v
        }
      }
    })
    box(0, 1.42, 7.016, 5.34, 2.78, 0.036, 0x544f4c)
    // The door lights catch different reflections in A47152S. Keep the
    // dark left aperture and set the neighbouring glazing in the metal frame.
    for (const side of both) {
      for (const x of [0.721, 2.349]) {
        place(
          cube,
          glass,
          x * side,
          2.81,
          7.038,
          0.548,
          2.734,
          0.017,
          x > 2 ? 0x585651 : 0x494947,
          0.017 * side,
        )
        box(x * side, 3.614, 7.054, 0.548, 0.018, 0.036, frame)
      }
      box(side * 1.544, 3.71, 7.045, 0.942, 0.362, 0.037, pane)
    }
    box(0, 1.42, 7.06, 0.845, 0.202, 0.08, steel)
    for (const s of both) {
      box(s * 1.56, 1.42, 7.05, 1.04, 0.12, 0.07, frame)
      beam(0.425 * s, 1.86, 7.074, 1.025 * s, 2.44, 7.074, 0.023, 0.024, steel)
    }
    beam(1.06, 2.655, 7.078, 2.04, 1.69, 7.078, 0.031, 0.042, steel)
    box(0, 4.145, 7.069, 5.34, 0.059, 0.087, steel)
    for (let k = -2; k <= 2; k++) box(k * 0.19, 1.42, 7.055, 0.065, 2.78, 0.075, steel)
    for (const s of both) {
      box(s * 1.54, 1.42, 7.045, 0.98, 2.18, 0.025, s < 0 ? 0x151412 : 0x544f4c)
      box(s * 1.54, 3.918, 7.063, 1.047, 0.021, 0.063, steel)
      box(s * 1.54, 3.6, 7.06, 1.04, 0.063, 0.08, steel)
      for (const x of [1.02, 2.06, 2.65]) box(x * s, 1.42, 7.064, 0.05, 2.78, 0.07, steel)
      // Clipped corners of the two staircase enclosures. Their successive
      // setbacks are visible in the section as well as the exterior view.
      for (const [z, y, top] of [
        [9.99, 1.42, 6.05],
        [9.22, 6.05, 7.13],
        [8.43, 7.13, 8.23],
      ]) {
        const x = 4.8,
          r = 1.66
        box(s * x, y, (z + 7) / 2, r * 2, top - y, z - 7, wall)
        box(s * x, y, z + 0.34, 2, top - y, 0.69, wall)
        box(s * x, top - 0.15, (z + 7) / 2, 3.48, 0.15, z - 6.86, casing)
        box(s * x, top - 0.15, z + 0.48, 2.08, 0.15, 0.59, casing)
        box(s * x, Math.max(y, 4.26), z + 0.693, 1.53, top - Math.max(y, 4.26) - 0.13, 0.04, pane)

        // Double folded chevrons. Three complete V’s are clear on the
        // left-hand first tier. The second and third landings catch the sky.
        const bottom = Math.max(y, 4.26),
          high = top - bottom - 0.14,
          glassFace = z + 0.72
        for (let row = 0; row < 2; row++)
          for (let j = -2; j <= 2; j++)
            for (const direction of both) {
              const cx = x * s + j * 0.296
              for (const inset of [0, 0.043, 0.083]) {
                const low = bottom + (row ? 0.63 : 0) * high
                const apex = bottom + (0.79 + 0.21 * row) * high
                beam(
                  cx + direction * (0.143 - inset),
                  low,
                  glassFace,
                  cx,
                  apex - inset * high,
                  glassFace,
                  0.017,
                  0.019,
                  0x534d45,
                )
              }
            }
        for (const side of both) {
          box(x * s + side * 0.777, bottom, glassFace - 0.008, 0.04, high, 0.051, frame)
          box(x * s + side * 0.819, bottom, glassFace - 0.016, 0.05, high, 0.038, casing)
        }
        box(s * x, bottom - 0.026, glassFace - 0.013, 1.627, 0.039, 0.075, frame)
        for (const side of both) {
          const a = side * s
          box(x * s + a, z === 9.99 ? 0 : y, z + 0.706, 0.15, top - (z === 9.99 ? 0 : y), 0.091, casing)
          box(x * s + a, y, z, 0.96, top - y, 0.96, wall, 45)
          box(x * s + a, top - 0.15, z, 1.03, 0.14, 1.03, casing, 45)
        }
        if (y === 1.42)
          for (const side of both) {
            group(s * x + side * 1.34, 0, z + 0.34, -45 * side, () => {
              // Repeated angled seams inside the field beside the stair. A47152S
              // resolves the stepped profile but not the material of the inlay.
              for (let row = 0; row < 3; row++) {
                const y0 = 1.827 + row * 1.327
                for (let k = 0; k < 6; k++) {
                  const x = -0.396 + k * 0.131,
                    y = y0 + 0.119 * k
                  beam(x * side, y, 0.005, (x + 0.029) * side, y + 0.157, 0.005, 0.014, 0.012, 0x917f69)
                  beam(
                    (x + 0.029) * side,
                    y + 0.157,
                    0.005,
                    (x + 0.131) * side,
                    y + 0.119,
                    0.005,
                    0.014,
                    0.012,
                    0x917f69,
                  )
                  beam(
                    x * side,
                    y0 + 1.408 - 0.117 * k,
                    0.005,
                    (x + 0.131) * side,
                    y0 + 1.291 - 0.117 * k,
                    0.005,
                    0.012,
                    0.012,
                    0xab9a86,
                  )
                }
                for (let k = 0; k < 5; k++) {
                  const x = 0.066 + 0.051 * k,
                    y = y0 + 0.505 + 0.08 * k
                  beam(
                    -side * x,
                    y,
                    0.004,
                    -side * (x + 0.024),
                    y + 0.161,
                    0.004,
                    0.032,
                    0.012,
                    0x958773,
                  )
                  beam(
                    -side * (x + 0.024),
                    y + 0.161,
                    0.004,
                    -side * (x + 0.166),
                    y + 0.146,
                    0.004,
                    0.016,
                    0.012,
                    0xa5937e,
                  )
                }
              }
            })
          }
        box(s * x, top - 0.12, z + 0.76, 2.04, 0.046, 0.045, frame)
      }
      box(s * 4.8, 0, 8.5, 3.37, 1.42, 3.01, base)
      box(s * 4.8, 0, 10.34, 2.13, 1.42, 0.69, base)
      for (const a of both) box(s * 4.8 + a, 0, 10, 0.965, 1.42, 0.965, base, 45)
      box(s * 4.72, 0, 10.52, 1.39, 1.42, 2.08, base)
      box(s * 4.72, 1.42, 11.02, 1.4, 0.12, 1.2, casing)
      for (let j = -1; j <= 1; j++) {
        const x = s * 4.72 + j * 0.392
        box(x, 1.54, 11.05, 0.349, 1.016, 0.75, frame)
        box(x, 1.54, 11.432, 0.314, 0.999, 0.061, 0x726a59)
        for (const sign of both) {
          for (let i = -1; i <= 1; i++)
            beam(
              x + i * 0.054,
              2.514,
              11.301,
              x + sign * 0.096,
              2.853 - 0.067 * Math.abs(j),
              11.301,
              0.085,
              0.089,
              0x8f8d82,
            )
          box(x + 0.163 * sign, 1.54, 11.45, 0.021, 1.034, 0.071, 0xb39869)
        }
      }
    }
    box(0, 0, 8.32, 6.25, 1.42, 2.94, base)
    for (let k = 0; k < 9; k++) {
      const z = 12.18 - 0.28 * k,
        w = 9.36 - 0.39 * k,
        y = (k * 1.42) / 9
      box(0, 0, z - 0.14, w, y + 0.129, 0.284, frame)
      box(0, y + 0.129, z - 0.131, w + 0.025, 1.42 / 9 - 0.129, 0.302, lip)
      const cells = Math.floor(w / 0.278)
      for (let i = 0; i < cells; i++) {
        const x = (i + 0.5 - cells / 2) * 0.278
        box(x, y, z + 0.006, 0.11, 0.127, 0.015, (i + k) % 4 ? 0x564b42 : 0x8e8173)
        box(x - 0.097, y, z + 0.006, 0.024, 0.127, 0.014, lip)
        box(x + 0.097, y, z + 0.006, 0.024, 0.127, 0.014, lip)
      }
    }
  }
  // Both plates resolve an uneven border, mainly in silhouette.
  // Use the denser tile of the shared foliage atlas on crossing sprays.
  function hedge(y: number, z: number, w: number) {
    const count = Math.ceil(w / 0.215)
    for (let i = 0; i < count; i++) {
      const t = i * 2.399 + y + z
      const x = ((i + 0.5) / count - 0.5) * w,
        h = 0.41 + 0.058 * Math.cos(t * 2) + 0.051 * Math.sin(t * 0.26)
      for (const side of both) {
        const tone = 0.46 + 0.08 * Math.sin(t * 5)
        const color = new T.Color().setRGB(tone, tone + 0.047, tone - 0.023).getHex()
        place(
          frond,
          leaf,
          x,
          y + h * 0.45,
          z + 0.137 * side,
          0.71,
          h * 1.45,
          1,
          color,
          side * 1.51 + t * 2,
          0.43 * Math.sin(t),
          0.38 * Math.cos(t),
        )
      }
    }
  }
  function wing(backLettering: boolean) {
    // Side salons and the back room have three tall glazed openings.
    for (const [r, y, h, c] of [
      [10, 0, 1.42, base],
      [9.92, 1.42, 4.4, wall],
      [10, 5.82, 0.18, lip],

      [7.9, 6, 2.24, wall],
      [7.97, 8.24, 0.16, lip],
    ]) {
      const w = 8.4
      box(0, y, (r + 6.98) / 2, w, h, r - 6.98, c)
    }
    hedge(6, 9.38, 7.64)
    for (const s of both) group(s * 3.69, 0, 8.72, 90, () => hedge(6, 0, 1.52))
    for (const x of [-2.16, 0, 2.16]) {
      box(x, 1.42, 9.927, 1.11, 3.05, 0.027, pane)
      box(x, 4.45, 9.963, 1.209, 0.055, 0.096, lip)
      box(x, 1.42, 9.946, 0.038, 3.05, 0.028, steel)
      for (const y of [2.18, 2.94, 3.7]) box(x, y, 9.946, 1.11, 0.039, 0.028, steel)
      for (const a of both) box(x + 0.56 * a, 1.42, 9.95, 0.062, 3.05, 0.079, frame)
    }
    box(0, 5.752, 9.946, 8.43, 0.073, 0.07, lip)
    for (const side of both) {
      box(side * 4.223, 5.752, 8.476, 0.052, 0.073, 2.94, lip)
      box(side * 4.234, 8.224, 7.475, 0.075, 0.055, 0.978, lip)
    }
    if (backLettering) letters('AU BON MARCHE', 4.88, 4.72, 0.225, 9.95)
  }
  box(0, 0, 0, 14, 1.42, 14, base)
  box(0, 1.42, 0, 14, 8.04, 14, wall)
  box(0, 9.46, 0, 14.2, 0.19, 14.2, lip)
  // Short planters flanking the steps and returning along the rear
  // corner. Keep the salon windows and the terrace approach clear.
  for (const s of both) {
    box(s * 6.55, 0, 8.7, 1.88, 0.34, 4.95, wall)
    group(s * 6.55, 0, 0, 0, () => {
      for (let j = 0; j < 4; j++) hedge(0.34, 9 + j * 0.59, 1.6)
    })
  }
  group(7.48, 0, -7.48, -135, () => {
    box(0, 0, 0, 8.34, 0.29, 2.81, wall)
    for (let j = -1; j <= 1; j++) hedge(0.29, j * 0.66, 8.02)
  })
  for (const side of [90, 180, 270]) group(0, 0, 0, side, () => wing(side !== 90))
  for (const side of [0, 90, 180, 270])
    group(0, 0, 0, side, () => {
      hedge(9.65, 6.48, 13.15)
      for (let k = -5; k <= 5; k++)
        for (const s of both)
          beam(k * 1.24, 9.14, 7.022, k * 1.24 + s * 0.62, 9.36, 7.022, 0.039, 0.04, lip)
    })
  const radius = 5.95 / Math.cos(Math.PI / 8)
  drum(9.65, radius, 2.35, wall)
  drum(12, radius + 0.11, 0.1, lip)
  drum(12.1, radius - 0.14, 0.4, wall)
  for (let j = 0; j < 8; j++)
    group(0, 0, 0, 45 * j, () => {
      box(0, 10.16, 5.956, 3.97, 0.87, 0.022, pane)
      box(0, 11.04, 6.008, 4.03, 0.073, 0.135, lip)
      for (const s of both) {
        box(s * 2.007, 10.16, 5.991, 0.072, 0.891, 0.082, lip)
        box(s * 0.65, 10.16, 5.979, 0.042, 0.87, 0.052, steel)
        box(s * 2.34, 9.65, 5.982, 0.183, 2.35, 0.142, lip)
        box(s * 2.313, 9.65, 6.061, 0.023, 2.35, 0.021, frame)
      }
    })
  entrance()
  const bounds = staticBatches()
  const color = new T.Color()
  for (const [mat, list] of bins)
    for (const [g, b] of list) {
      const mesh = new T.InstancedMesh(g, mat, b.m.length)
      mesh.userData.customFinish = true
      for (let i = 0; i < b.m.length; i++) {
        mesh.setMatrixAt(i, b.m[i])
        mesh.setColorAt(i, color.setHex(b.c[i]))
      }
      mesh.castShadow = mesh.receiveShadow = true
      bounds(mesh)
      hall.add(mesh)
    }
  scene.add(hall)
}
