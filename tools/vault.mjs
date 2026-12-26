// Offline diffuse exchange for the straight 16 m inside the southwest mouth.
// A convex, open-ended barrel omits the projecting ribs and the post. Light
// escaping either end is lost. Only the western opening supplies light.
// The stone and paving reflectances are estimates, uniform within each strip.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { quayPlan } from '../src/archive/surveys/bridgeSurvey.ts'
import { parisLight } from '../src/light/parisLight.ts'

const output = new URL('../src/baked/vault.json', import.meta.url)
const { radius, springHeight: spring, depth: length } = quayPlan
const pavingAlbedo = 0.39
const wall = 4,
  arch = 24,
  floor = 16
const width = 2 * wall + arch + floor,
  height = 40,
  dz = length / height
const count = width * height

// The texture runs from the north foot over the crown to the south foot,
// then back along the floor. Horizontal x is world +Z, depth is world +X.
function section() {
  const patches = []
  for (let j = 0; j < height; j++) {
    const depth = (j + 0.5) * dz
    function strip(n, span, albedo, profile) {
      for (let i = 0; i < n; i++) {
        const [x, y, nx, ny] = profile((i + 0.5) / n)
        patches.push({ x, y, nx, ny, depth, albedo, area: (span / n) * dz })
      }
    }
    strip(wall, spring, 0.38, (t) => [-radius, spring * t, 1, 0])
    strip(arch, Math.PI * radius, 0.38, (t) => {
      const a = Math.PI * t
      return [-radius * Math.cos(a), spring + radius * Math.sin(a), Math.cos(a), -Math.sin(a)]
    })
    strip(wall, spring, 0.38, (t) => [radius, spring * (1 - t), -1, 0])
    strip(floor, 2 * radius, pavingAlbedo, (t) => [radius * (1 - 2 * t), 0, 0, 1])
  }
  assert.equal(patches.length, count)
  return patches
}

// Exact exchange area of perpendicular rectangles sharing a full edge.
// The cosine kernel xy / (π (x²+y²+(z−w)²)²) integrates over x and y to
// a log ratio. Integrating over the two edge coordinates gives H below.
function jointArea() {
  const H = (t) => 0.5 * (1 - t * t) * Math.log1p(t * t) + t * t * Math.log(t) + 2 * t * Math.atan(1 / t)
  const u = spring / wall / dz,
    v = (2 * radius) / floor / dz
  return (dz * dz * (H(u) + H(v) - H(Math.hypot(u, v)))) / (2 * Math.PI)
}

function exchange(patches) {
  const matrix = new Float32Array(count * count)
  const corner = jointArea()
  for (const [i, a] of patches.entries()) {
    let sum = 0
    for (const [j, b] of patches.entries()) {
      if (i === j) continue
      const x = b.x - a.x,
        y = b.y - a.y,
        z = b.depth - a.depth
      const d2 = x * x + y * y + z * z
      const aDot = Math.max(0, a.nx * x + a.ny * y)
      const bDot = Math.max(0, -b.nx * x - b.ny * y)
      // A midpoint estimate is biased at the two floor-wall junctions.
      const gap = Math.abs(i - j)
      const joint =
        z === 0 && (gap === width - 1 || (gap === 1 && Math.min(i, j) % width === width - floor - 1))
      const form = joint ? corner / a.area : (b.area * aDot * bDot) / (Math.PI * d2 * d2)
      sum += form
      matrix[i * count + j] = form * b.albedo
      if (i > j) {
        const reverse = matrix[j * count + i] / a.albedo
        assert.ok(Math.abs(a.area * form - b.area * reverse) < 1e-8, 'Nonreciprocal form factors')
      }
    }
    assert.ok(sum <= 1, 'Vault form factors exceed unit energy')
  }
  return matrix
}

// Isotropic upper sky. Each vertical opening strip admits directions from
// patch height to the crown. Integrate the projected solid angle exactly
// along y, then apply the midpoint rule only across the width.
function sky(p, strips = 256) {
  const d = p.depth,
    du = (2 * radius) / strips
  let sum = 0
  for (let i = 0; i < strips; i++) {
    const u = (i + 0.5) * du - radius,
      x = u - p.x
    const h = spring + Math.sqrt(radius * radius - u * u) - p.y
    if (h <= 0) continue
    const a = d * d + x * x,
      b = Math.sqrt(a),
      c = h / (a + h * h)
    sum += (p.nx * x * (c + Math.atan(h / b) / b) + p.ny * h * c) / a
  }
  return (sum * du * d) / (2 * Math.PI)
}

// Project the finite lower quay back onto the western opening. At aperture
// ordinate t*y the ground is depth*t/(1-t) metres outside. Clip the range
// against the two oblique edges, far end and soffit. Coplanar paving sees
// none of the apron directly, but receives its bounce via the walls.
// Approximate the dipped paving by its plane. Assume full sunlight and
// the same open-sky fraction as the exterior in floorExposure.
function apron(p, strips = 256, strata = 32) {
  if (!p.y) return [0, 0]
  const d = p.depth,
    du = (2 * radius) / strips
  const { north, south, slope, rows, back } = quayPlan
  const run = (length * rows) / back
  let direct = 0,
    diffuse = 0
  for (let i = 0; i < strips; i++) {
    const u = (i + 0.5) * du - radius
    const x = u - p.x
    const hi = Math.min(
      (spring + Math.sqrt(radius * radius - u * u)) / p.y,
      run / (run + d),
      (u - north) / (p.x + slope * d - north),
      (south - u) / (south - p.x - slope * d),
    )
    const a = d * d + x * x,
      b = Math.sqrt(a)
    // Integral of (N dot ray)/length(ray)^4 in the vertical direction.
    const integral = (y) =>
      (p.nx * x * (y / (a + y * y) + Math.atan(y / b) / b) + (p.ny * y * y) / (a + y * y)) / a
    let prev = integral(-p.y)
    for (let j = 1; j <= strata; j++) {
      const t = (hi * j) / strata
      const value = integral(p.y * (t - 1))
      const projected = ((value - prev) * du * d) / (2 * Math.PI)
      const mid = t - hi / (2 * strata)
      const r = (d * mid) / (1 - mid)
      diffuse += projected * (0.5 + Math.atan((2 * r) / (spring + (Math.PI * radius) / 4)) / Math.PI)
      direct += projected
      prev = value
    }
  }
  return [pavingAlbedo * diffuse, pavingAlbedo * direct]
}

// The lowest of the three suns that reach in here, at six on a June evening. The
// walk had it once. Its morning sun stands behind the bridge and sends nothing in.
const evening = { x: -0.8999891072740318, y: 0.4336093767129977, z: -0.04474947166902481 }
const sunOf = (id) => (id === 'evening' ? evening : parisLight(id).sun)

function sunlight(patches, id) {
  const { x, y, z } = sunOf(id)
  // For these three suns every entering ray strikes the lining or paving
  // before the far end. Total direct flux must match the projected opening.
  assert.ok(x < 0 && -x * (spring + radius) < y * length, 'Sun outside the supported western range')
  const incident = Float32Array.from(patches, (p) => {
    const u = p.x - (z / x) * p.depth,
      v = p.y - (y / x) * p.depth
    return v > 0 && u * u + Math.max(0, v - spring) ** 2 < radius * radius
      ? Math.max(0, z * p.nx + y * p.ny)
      : 0
  })
  const flux = -x * (2 * radius * spring + (Math.PI * radius * radius) / 2)
  const received = incident.reduce((sum, e, i) => sum + e * patches[i].area, 0)
  assert.ok(Math.abs(received / flux - 1) < 0.01, id + ' direct energy outside 1%')
  return incident
}

function solve(matrix, direct, total = direct) {
  for (let step = 0; step < 7; step++) {
    const next = direct.slice()
    for (let i = 0; i < count; i++) {
      let sum = 0
      for (let j = 0; j < count; j++) sum += matrix[i * count + j] * total[j]
      next[i] += sum
    }
    total = next
  }
  return total
}

function bake(check) {
  const patches = section()
  const matrix = exchange(patches)
  const ground = patches.map((p) => apron(p))
  if (check) {
    for (const [i, p] of patches.entries()) {
      const fine = apron(p, 512, 96)
      for (const [k, v] of ground[i].entries()) {
        assert.ok(v >= 0 && v <= pavingAlbedo, 'Apron flux out of bounds')
        assert.ok(Math.abs(fine[k] - v) < 0.0002, 'Apron integration has not converged')
      }
    }
  }
  const skylight = Float32Array.from(patches, (p) => sky(p))
  const ideal = solve(matrix, skylight)
  const map = Buffer.alloc(count * 4)
  // RGBA stores square-root encoded incident irradiance per unit source.
  // Red includes the sky itself. GBA exclude direct sun, rendered at runtime.
  for (const [k, id] of ['sky', 'evening', '751', 'A73764X'].entries()) {
    const direct = k === 0 ? skylight : sunlight(patches, id)
    const sun = k === 0 ? 0 : sunOf(id).y
    const source = direct.map((v, i) => v + (k === 0 ? ground[i][0] : sun * ground[i][1]))
    const total = solve(matrix, source)
    const reference = check && solve(matrix, source, total)
    for (let i = 0; i < count; i++) {
      const value = total[i] - (k === 0 ? 0 : direct[i])
      assert.ok(value >= 0 && value < 1, id + ' irradiance out of range')
      map[4 * i + k] = Math.round(255 * Math.sqrt(value))
      if (check) {
        assert.ok(
          Math.abs(reference[i] - total[i]) < 0.00015,
          id + ' diffuse exchange has not converged',
        )
        if (k === 0) assert.ok(Math.abs(direct[i] - sky(patches[i], 4096)) < 0.00014, 'Sky strip error')
      }
    }
  }
  // In the ideal cavity the two halves are symmetric under the sky alone.
  for (let j = 0; j < height; j++) {
    const offset = j * width
    const mid = offset + width - floor / 2
    if (j) assert.ok(map[mid * 4] <= map[(mid - width) * 4], 'Paving brightens away from sky')
    for (const [start, n] of [
      [offset, width - floor],
      [offset + width - floor, floor],
    ]) {
      for (let i = 0; i < n / 2; i++)
        assert.equal(ideal[start + i], ideal[start + n - 1 - i], 'Asymmetric sky')
    }
  }
  return JSON.stringify(map.toString('base64')) + '\n'
}

const args = process.argv.slice(2)
const check = args.length === 1 && args[0] === '--check'
assert.ok(!args.length || check, 'Expected only an optional --check')
const contents = bake(check)
if (check) {
  assert.ok(readFileSync(output, 'utf8') === contents, 'Stale vault lighting. Regenerate vault.json.')
} else {
  writeFileSync(output, contents)
}
console.log('Vault transfer', width, '×', height, check ? 'verified' : 'written')
