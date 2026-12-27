import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, copyFileSync, rmSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const root = (file) => import(pathToFileURL(file))
const { plate, crop, landmarks } = await root('src/archive/scoring/ronde.ts')
const { projectMesh } = await root('src/archive/scoring/projection.ts')
const { pose } = await root('src/archive/scoring/metrics.ts')
const { projectPoint } = await root('src/archive/scoring/camera.ts')
const { deck } = await root('src/world/model.ts')
const views = JSON.parse(readFileSync('research/measurements/checks.json', 'utf8'))
mkdirSync('.test', { recursive: true })
const dir = mkdtempSync('.test/ronde11-')
try {
  copyFileSync('src/places/bridge/bridgeCandelabrum.ts', dir + '/bridgeCandelabrum.ts')
  copyFileSync(new URL('ronde.ts', import.meta.url), dir + '/ronde.ts')
  execFileSync('git', ['apply', '--directory=' + dir], {
    input: readFileSync(new URL('stem.patch', import.meta.url)),
  })
  const { standard } = await root(dir + '/bridgeCandelabrum.ts')
  const lamp = standard(true, 1, true)
  lamp.position.set(-19.78, deck(-19.78, 55.9), 55.9)
  const metal = lamp.children[1]
  const model = projectMesh(metal, plate, crop)
  const hash = createHash('sha256')
    .update(JSON.stringify(model.points.map((p) => p.map(Math.round))))
    .digest('hex')
  assert.equal(
    hash,
    '9be6919a9f5b93d5791f037caa2c637b38be4998cdd90bc16a9f3a7175022557',
    'The projected casting has changed',
  )
  const {
    attributes: { position },
    userData: { marks },
  } = metal.geometry
  const scores = []
  function record(id, fit) {
    scores.push({ id, inliers: fit.hits, marks: fit.rows.length, medianPixels: fit.median.toFixed(2) })
  }
  record('Rol 751', pose(landmarks, model.marks, 16))
  for (const view of views) {
    const points = {},
      picks = []
    for (const [name, point] of Object.entries(view.marks)) {
      // E shows the head of the staff bearer. Keep the original file untouched.
      const id = view.id === 'E' && name === '1.head' ? '2.head' : name
      const [first, n] = marks[id]
      const xyz = [0, 0, 0]
      for (let j = first; j < first + n; j++)
        for (let k = 0; k < 3; k++) xyz[k] += position.array[j * 3 + k] / n
      points[id] = projectPoint(view.matrix, xyz)
      picks.push({ id, point, label: id })
    }
    record(view.id, pose(picks, points, 12))
  }
  console.table(scores)
} finally {
  rmSync(dir, { recursive: true, force: true })
}
