import assert from 'node:assert/strict'
import * as T from 'three'
import { checkNortheast } from './terrace.mjs'
import { lens } from './galleryRoof.mjs'
import { approach, places, standHeight, walkable, walkStep } from '../src/model.ts'
import { onHall, quayHall } from '../src/quayHall.ts'
import { flush } from '../src/kit.ts'
import { outer } from '../src/outer/plan.ts'
import { survey as amours } from '../src/amoursSurvey.ts'
import { inRail, railPoint } from './railAxis.mjs'

// Compare each trestle with its first exposed surface in the assembled
// district. The same box geometry is batched with neighbouring buildings,
// so identify the individual instance by its transform, not its batch.
function checkTrestle(meshes, west, ray) {
  globalThis.__s?.(1);
  const hall = new T.Scene()
  quayHall(hall)
  flush(hall, new T.MeshBasicMaterial())
  hall.updateMatrixWorld()
  globalThis.__s?.(2);
  const matrix = (hit) => {
    const m = new T.Matrix4()
    if (hit.instanceId !== undefined) hit.object.getMatrixAt(hit.instanceId, m)
    return m.premultiply(hit.object.matrixWorld)
  }
  globalThis.__s?.(3);
  const misses = []
  // Two braces cross near z 6.2 of the house, above its girder.
  globalThis.__s?.(4);
  for (const z of [6.2])
    for (const k of [-1, 1])
      for (const t of [0.18, 0.25, 0.8, 0.86]) {
        const target = onHall(-5.7 + 0.09 * k, -1.81 + 1.9 * t, k < 0 ? 8.6 - 4.95 * t : 4 + 4.75 * t)
        ray.set(west.position, target.clone().sub(west.position).normalize())
        ray.far = target.distanceTo(west.position)
        const [isolated] = ray.intersectObjects(hall.children, false)
        const mark = [z, k, t].join('/')
        assert.ok(
          isolated?.instanceId !== undefined && ray.far - isolated.distance < 0.31,
          'Missing brace ' + mark,
        )
        // A horizontal fascia used to hide the upper four probes.
        // At the X itself either hand can be the nearer diagonal.
        const axis = matrix(isolated).elements
        assert.ok(
          axis[5] > 1 && Math.abs(axis[6]) > 3 && axis[6] * k > 0,
          'Wrong trestle member ' + mark,
        )
        ray.far = isolated.distance + 0.01
        const [hit] = ray.intersectObjects(meshes, false)
        if (!hit) misses.push(mark + ' no hit')
        else if (
          Math.abs(isolated.distance - hit.distance) > 0.01 ||
          !matrix(hit).equals(matrix(isolated))
        ) {
          const point = hit.point
            .toArray()
            .map((x) => x.toFixed(2))
            .join(',')
          const id =
            (hit.object.name || hit.object.geometry.type) + '#' + hit.object.id + '/' + hit.instanceId
          misses.push(
            mark +
              ' ' +
              id +
              ' at (' +
              point +
              '), ' +
              (isolated.distance - hit.distance).toFixed(2) +
              ' m before brace',
          )
        }
      }
  globalThis.__s?.(5);
  assert.equal(misses.length, 0, 'A73764X plot 55 blocked ' + misses.length + '/8\n' + misses.join('\n'))
}

// Broad masonry and ground are instanced. Isolate their actual transforms
// once so a deck, tree or handrail cannot masquerade as continuous terrain.
function checkWestBank(meshes, ray, trees, plants) {
  globalThis.__s?.(6);
  const floor = []
  globalThis.__s?.(7);
  const posts = [],
    beams = [],
    deck = [],
    gangway = [],
    troughs = []
  globalThis.__s?.(8);
  const size = new T.Vector3()
  globalThis.__s?.(9);
  const hall = new T.Box3(new T.Vector3(-67.5, -8, 66), new T.Vector3(-53, 0.8, 81))
  globalThis.__s?.(10);
  const crossing = new T.Vector3(-62.75, -5.64, 58)
  globalThis.__s?.(11);
  const search = new T.Box3(new T.Vector3(-183, -10, 59), new T.Vector3(-39, -8, 96))
  globalThis.__s?.(12);
  const matrix = new T.Matrix4(),
    bounds = new T.Box3()
  globalThis.__s?.(13);
  for (const o of meshes) {
    if (!o.isInstancedMesh) continue
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, matrix)
      matrix.premultiply(o.matrixWorld)
      bounds.copy(o.geometry.boundingBox).applyMatrix4(matrix)
      // Identify the actual plot 55 boxes and inclined blue plank in the
      // combined district. A foot behind the coping can look supported.
      if (bounds.max.y < -4) {
        size.setFromMatrixScale(matrix)
        const straight =
          o.geometry.type === 'BoxGeometry' &&
          size.x > 1 &&
          Math.abs(size.y - 0.25) < 0.001 &&
          Math.abs(size.z - 0.32) < 0.001
        if (straight || o.geometry.name === 'amours-trough' || o.geometry.name === 'Délices paint') {
          const tray = new T.Mesh(o.geometry, o.material)
          tray.matrixWorld.copy(matrix)
          troughs.push(tray)
        }
      }
      // The round posts of plot 55 under its floor, and the floor itself.
      if (o.geometry.type === 'CylinderGeometry') {
        if (hall.containsBox(bounds) && bounds.max.y - bounds.min.y > 6) posts.push(matrix.clone())
      } else if (o.geometry.type === 'BoxGeometry') {
        if (hall.containsBox(bounds)) {
          size.setFromMatrixScale(matrix)
          if (size.z > 10 && size.y < 0.6 && (size.x > 10 || size.x < 0.5)) {
            const member = new T.Mesh(o.geometry, o.material)
            member.matrixWorld.copy(matrix)
            if (size.x > 10) deck.push(member)
            else beams.push(member)
          }
        } else if (bounds.containsPoint(crossing)) {
          size.setFromMatrixScale(matrix)
          if (size.x > 1 && size.x < 1.3 && size.y > 2 && size.z < 0.2) gangway.push(matrix.clone())
        }
      }
      const broadGrade = bounds.max.y < -3 && bounds.max.x - bounds.min.x > 60 && bounds.min.x < -64
      if (!broadGrade && !(o.geometry.type === 'BoxGeometry' && bounds.intersectsBox(search))) continue
      const slab = new T.Mesh(o.geometry, o.material)
      slab.matrixWorld.copy(matrix)
      floor.push(slab)
    }
  }
  globalThis.__s?.(14);
  const p = new T.Vector3(),
    down = new T.Vector3(0, -1, 0),
    normals = new T.Matrix3()
  function height(x, z) {
    ray.set(p.set(x, 0.1, z), down)
    ray.far = 8
    const [hit] = ray.intersectObjects(floor, false)
    assert.ok(
      hit &&
        hit.face.normal.clone().applyNormalMatrix(normals.getNormalMatrix(hit.object.matrixWorld)).y >
          (hit.point.y > -0.1 ? 0.99 : 0.8),
      'SW missing pavement at ' + [x, z],
    )
    return hit.point.y
  }
  function at(a, d) {
    return [(a + 0.1 * d) / Math.sqrt(1.01), 56 + (d - 0.1 * a) / Math.sqrt(1.01)]
  }
  function check(a, d) {
    const [x, z] = at(a, d)
    const y = height(x, z),
      // Only the street here; tests/quayWalk.test.mjs follows the quay below.
      canWalk = walkable(x, z) && standHeight(x, z) > -1
    const mark = ' a,d ' + [a, d] + ' height ' + y
    // The bridge to the house of plot 55 crosses the cut, on boards of its own.
    let stands = y
    if (canWalk && y < -1) {
      ray.set(p.set(x, 0.6, z), down)
      ray.far = 1.2
      const [board] = ray.intersectObjects(meshes, false)
      if (board) stands = board.point.y
    }
    if (canWalk) assert.ok(Math.abs(stands) < 0.08, 'SW unsupported upper walk' + mark + ' board ' + stands)
    // The wall's end stands 2 cm into the cut, clear of the ground behind it.
    if (a > -179.975 && d > 0.1 && d < 21.3) {
      assert.ok(y < -4 && !canWalk, 'SW high slab or walk inside cut' + mark)
    }
    if ((a < -180.6 && d > 2.2) || d > 21.9) assert.ok(canWalk, 'SW lost upper walk' + mark)
  }
  globalThis.__s?.(15);
  for (let a = -181; a <= -64; a += 0.25)
    for (const d of [0.01, 1, 11, 21.3, 21.39, 21.4, 21.41, 22.2]) check(a, d)
  globalThis.__s?.(16);
  for (const a of [-180.75, -180.01, -180, -179.97, -92.01, -91.99, -65.01, -65, -64.99])
    for (let d = 0.25; d <= 22.5; d += 0.25) check(a, d)
  // Try to leave the supported upper rim with parallel and diagonal
  // steps. The resolver slides along world axes here, not the bank axes.
  globalThis.__s?.(17);
  for (const [a, d, da, dd] of [
    [-181, 12, 1, 0],
    [-181, 20, 1, 1],
    [-181, 22.4, 0, -1],
    [-139, 22.4, -1, -1],
    [-92, 22.4, 1, -1],
    [-66, 22.4, 1, 0],
  ]) {
    const [x, z] = at(a, d)
    const end = at(a + da, d + dd)
    const v = { x, z }
    for (let i = 0; i < 60; i++) {
      walkStep(v, (end[0] - x) * 0.055, (end[1] - z) * 0.055)
      assert.ok(
        walkable(v.x, v.z) && Math.abs(height(v.x, v.z)) < 0.08,
        'SW walk left the rim ' + [a, d],
      )
    }
  }
  // The shifted high walk also carries the two seeded rows of trees.
  globalThis.__s?.(18);
  const rooted = new Set()
  globalThis.__s?.(19);
  const planted = new Set(),
    delicesSides = new Set()
  globalThis.__s?.(20);
  for (const o of [...meshes, ...trees])
    if (
      o.isInstancedMesh &&
      (o.name === 'Trees · mirror and shadow' ||
        (o.geometry.hasAttribute('bend') && /Planter spray|Thin spray/.test(o.geometry.name)))
    ) {
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, matrix)
        const { x, y, z } = p.setFromMatrixPosition(matrix.premultiply(o.matrixWorld))
        // Planter sprays share the leaf shader. Their origins must meet the
        // tops of the actual boat troughs, not the ground beside the boats.
        if (/Planter spray|Thin spray/.test(o.geometry.name)) {
          ray.set(p.set(x, y + 0.08, z), down)
          ray.far = 0.1
          const [hit] = ray.intersectObjects(troughs, false)
          const root = y + o.geometry.boundingBox.min.y * matrix.elements[5]
          assert.ok(
            hit && root < hit.point.y && Math.abs(hit.point.y - y) < 0.003,
            'Unseated boat spray at ' + [x, y, z],
          )
          // Délices merges both troughs and the lower cabin. Require a
          // hit on the up-facing top of each bed, never a window head.
          if (hit.object.geometry.name === 'Délices paint') {
            const local = hit.point.clone().applyMatrix4(hit.object.matrixWorld.clone().invert())
            assert.ok(hit.face.normal.y > 0.99 && Math.abs(Math.abs(local.z) - 2.51) < 0.16)
            assert.ok(Math.abs(local.y - 2.82) < 0.001)
            delicesSides.add(Math.sign(local.z))
          }
          planted.add(hit.object)
          continue
        }
        if (x > -180 && x < -65 && z > 60 && z < 98) {
          if (y > -1) rooted.add(x.toFixed(2) + ',' + z.toFixed(2))
          assert.ok(Math.abs(height(x, z) - y) < 0.08, 'SW floating tree or shrub ' + [x, z])
        }
      }
    }
  // The dark boxes of the red and white barges are bedding, listed as it is sown.
  globalThis.__s?.(21);
  for (const { x, y, z } of plants) {
    if (y > -3.8 || Math.hypot(x, z - 70) > 120) continue
    ray.set(p.set(x, y + 0.08, z), down)
    ray.far = 0.13
    const [hit] = ray.intersectObjects(troughs, false)
    if (!hit) continue
    if (hit.object.geometry.name === 'Délices paint')
      delicesSides.add(
        Math.sign(hit.point.clone().applyMatrix4(hit.object.matrixWorld.clone().invert()).z),
      )
    planted.add(hit.object)
  }
  globalThis.__s?.(22);
  assert.equal(delicesSides.size, 2, 'Unplanted Délices trough')
  globalThis.__s?.(23);
  assert.ok(troughs.length && planted.size === troughs.length, 'Unplanted boat trough')
  globalThis.__s?.(24);
  assert.ok(rooted.size >= 7, 'Missing SW tree rows')
  // Modern IGN cells are a control for the inferred grade. Use true
  // inland distances for the dip and the rising strip at about s=72.
  globalThis.__s?.(25);
  for (const [a, dip, ramp] of [
    [-130, -6.21, -4.16],
    [-115, -6.22, -4.73],
    [-105, -6.25, -5.18],
    [-95, -6.3, -5.6],
    [-85, -6.3, -5.91],
    [-65.1, -6.32, -5.88],
  ]) {
    for (const [d, level] of [
      [0.5, -6.04],
      [6, dip],
      [12, -6.04],
      [16, ramp],
    ]) {
      const h = height(...at(a, d))
      assert.ok(Math.abs(h - level) < 0.09, 'SW grade at ' + [a, d, h])
    }
  }
  // At the eastern join the graded surface changes from below to
  // above the adjoining slab. Sight the return from the low side.
  globalThis.__s?.(26);
  for (const d of [1, 6, 12, 16, 18, 20]) {
    const [x, z] = at(-64.8, d),
      [u, w] = at(-65.3, d)
    const y0 = height(x, z),
      y1 = height(u, w),
      y = (y0 + y1) / 2
    const a = new T.Vector3(x, y, z),
      b = new T.Vector3(u, y, w)
    const [from, to] = y0 < y1 ? [a, b] : [b, a]
    ray.set(from, to.clone().sub(from).normalize())
    ray.far = 0.5
    assert.ok(ray.intersectObjects(floor, false).length, 'Open SW grade return at d=' + d)
  }
  // Six posts stop under the floor of plot 55. Four more carry its roof and
  // rise past this box. Each must stand on the quay and reach the floor.
  globalThis.__s?.(27);
  assert.deepEqual([posts.length, deck.length, beams.length], [6, 1, 2], 'Plot 55 supports')
  globalThis.__s?.(28);
  const up = new T.Vector3(0, 1, 0)
  globalThis.__s?.(29);
  for (const post of posts) {
    const foot = new T.Vector3(0, -0.5, 0).applyMatrix4(post)
    const y = height(foot.x, foot.z)
    assert.ok(y > foot.y && y < -5.5, 'Plot 55 post off the lower pavement at ' + foot.toArray())
    ray.set(foot, up)
    ray.far = 0.7 - foot.y
    assert.ok(ray.intersectObjects(deck, false).length, 'Plot 55 deck gap at ' + foot.toArray())
  }

  // Only about 11 mm of coping remain at the narrowest corner of
  // the blue landing. Check the entire end face, including its skew.
  globalThis.__s?.(30);
  assert.equal(gangway.length, 1, 'Blue plank')
  globalThis.__s?.(31);
  for (const u of [-0.5, 0.5]) {
    for (const v of [-0.5, 0.5]) {
      const foot = new T.Vector3(u, 0.5, v).applyMatrix4(gangway[0])
      const sill = height(foot.x, foot.z)
      assert.ok(Math.abs(sill + 5.73) < 0.001, 'Blue plank off coping at ' + foot.toArray())
      assert.ok(
        foot.y <= sill + 0.001 && foot.y >= sill - (v < 0 ? 0.01 : 0.14),
        'Blue plank sill gap at ' + foot.toArray(),
      )
    }
  }

  // A supported shoe sits about 32 mm above the section, including
  // at the rear toe just short of the d=0.50 m change of grade.
  globalThis.__s?.(32);
  for (const a of [-112.8, -106.4, -104.4, -83.02, -84.6744]) {
    for (const d of [0.135, 0.46]) {
      const [x, z] = at(a, d)
      const level = -5.88 - 0.32 * d
      ray.set(p.set(x, level + 0.07, z), down)
      ray.far = 0.08
      const h = ray.intersectObjects(meshes, false)[0]?.point.y
      assert.ok(Math.abs(h - level - 0.032) < 0.003, 'Detached rail shoe at ' + [a, d, h])
    }
  }
  // Both ends of the outer rail posts on the white gangway sit in the
  // cap. Even the outside corners clear the slant by at least 70 mm.
  globalThis.__s?.(33);
  for (const side of [-0.6, 0.6]) {
    for (const reach of [-0.07, 0.07]) {
      const [x, z] = at(-75.47 + side, -1.376 + reach)
      ray.set(p.set(x, -5.6, z), down)
      ray.far = 0.15
      assert.ok(
        ray.intersectObjects(meshes, false).some((h) => Math.abs(h.point.y + 5.73) < 0.001),
        'Missing white coping ' + [side, reach],
      )
    }
  }
  // The double rail stops at the gangways of the blue and the white barge.
  // Check the rail beside each opening and the usable width between.
  globalThis.__s?.(34);
  for (const [a, edge, from, to] of [
    [-62.325, -3.1, -63.2, -61.45],
    [-81.05, -0.592, -83.02, -79.9],
    [-105.4, -0.315, -106.4, -104.4],
  ]) {
    for (const u of [from - 0.4, from + 0.2, a, to - 0.2, to + 0.4]) {
      const [x, z] = at(u, edge + 1.2)
      for (const y of [-5.32, -4.92]) {
        ray.set(p.set(x, y, z), new T.Vector3(-0.1, 0, -1).normalize())
        ray.far = 0.86
        const [hit] = ray.intersectObjects(meshes, false)
        assert.equal(Boolean(hit), u < from || u > to, 'West rail opening at ' + [u, y])
      }
    }
    for (const side of [-0.35, 0.35]) {
      const [x, z] = at(a + side, edge - 0.05 - (a > -70 ? 0.332 * side : 0))
      ray.set(p.set(x, -5.39, z), down)
      ray.far = 0.46
      const hits = ray.intersectObjects(meshes, false)
      assert.ok(
        hits.some((h) => Math.abs(h.point.y + 5.73) < 0.001),
        'Missing quay sill at ' + [a, side],
      )
      ray.set(p.set(x, -5.99, z), new T.Vector3(0, 1, 0))
      const [base] = ray.intersectObjects(meshes, false)
      assert.ok(base && base.point.y < -5.73, 'Gangway misses sill at ' + [a, side])
    }
  }
  globalThis.__s?.(35);
  const targets = places.filter((p) => p.kind === 'boat' || p.ref === '55')
  globalThis.__s?.(36);
  assert.equal(targets.length, 4)
  globalThis.__s?.(37);
  for (const { x, z } of [...targets.map(approach), { x: -50.5382, z: 85.5521 }]) {
    // The barges are approached from the quay, the rest from the street.
    const floor = standHeight(x, z)
    assert.ok(floor === 0 || floor < -5.5, 'SW approach at height ' + floor)
    const gap = Math.abs(height(x, z) - floor)
    assert.ok(walkable(x, z) && gap < (floor ? 0.2 : 0.08), 'SW unsupported approach ' + [x, z, gap])
  }
}

// Test the full district. Terrain, supporting blocks and lamp batches are
// absent from a portal-only measurement and can eclipse a correct silhouette.
export function checkAbutmentSightlines(scene, updateLamps, plants = []) {
  globalThis.__s?.(38);
  const camera = lens('751')
  scene.updateMatrixWorld()
  updateLamps(
    camera.position,
    new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    ),
  )
  globalThis.__s?.(39);
  const ray = new T.Raycaster()
  globalThis.__s?.(40);
  for (const layer of [1, 2, 3, 6, 8]) ray.layers.enable(layer)
  globalThis.__s?.(41);
  const meshes = []
  scene.traverseVisible((o) => {
    if (o.isMesh && ray.layers.test(o.layers)) meshes.push(o)
  })
  function first(start, end) {
    ray.set(start, end.clone().sub(start).normalize())
    ray.far = start.distanceTo(end)
    return ray.intersectObjects(meshes, false)[0]
  }
  // September plate A47104S. At all eight crown readings the white
  // boat must be in front of any quay obstruction. Sample just below
  // each top and farther down the reveal (survey pixels, 2560 x 1900).
  globalThis.__s?.(42);
  const photo = lens(amours.find((m) => m.id === 'A47104S'))
  function sept(x, y) {
    const to = new T.Vector3(x / 1280 - 1, 1 - y / 950, 0.998).unproject(photo)
    return first(photo.position, to)?.point
  }
  globalThis.__s?.(43);
  for (const [u, v] of [
    [810, 1657],
    [1215, 1456],
    [1490, 1321],
    [1675, 1220],
    [1818, 1160],
    [1920, 1110],
    [2005, 1068],
    [2069, 1038],
  ]) {
    for (const dy of [0, 55]) {
      const h = sept(u, v + dy)
      assert.ok(h && h.y < -6.2 && h.y > -7.1, 'A47104S obstruction at ' + [u, v + dy])
      const d = (h.z + 0.1 * h.x - 56) / Math.sqrt(1.01)
      assert.ok(d > -4.6 && d < -4, 'A47104S reveal depth at ' + [u, v + dy])
    }
  }
  // Both sides of the pale lower-right edge. The river is a separate pass.
  globalThis.__s?.(44);
  for (const [u, v] of [
    [2450, 1300],
    [2350, 1500],
    [2240, 1720],
  ]) {
    const river = sept(u - 30, v),
      land = sept(u + 30, v)
    assert.ok(!river || river.y <= -7.9, 'Bank too far out at ' + v)
    assert.ok(land && Math.abs(land.y + 5.73) < 0.002, 'Missing coping at ' + v)
  }
  // The Japanese restaurant stands where the provisional mass of plot 62 was.
  globalThis.__s?.(45);
  const { x: tableX, z: tableZ } = outer['Restaurant japonais']
  globalThis.__s?.(46);
  const roof = first(new T.Vector3(tableX, 14, tableZ), new T.Vector3(tableX, 0.5, tableZ))
  globalThis.__s?.(47);
  assert.ok(roof && roof.point.y > 3, 'The Japanese restaurant has no roof')
  globalThis.__s?.(48);
  const at = (name, ...xyz) => scene.getObjectByName(name).localToWorld(new T.Vector3(...xyz))
  // Each bottom rim must enter its support slightly, including the side
  // of the sign straddling the joint in the graded paving.
  function contact(name, support, select, expected) {
    const object = scene.getObjectByName(name)
    const base = scene.getObjectByName(support)
    const p = object.geometry.attributes.position
    const v = new T.Vector3()
    let count = 0
    for (let i = 0; i < p.count; i++) {
      if (!select(v.fromBufferAttribute(p, i))) continue
      object.localToWorld(v)
      ray.set(new T.Vector3(v.x, -5.7, v.z), new T.Vector3(0, -1, 0))
      ray.far = 0.45
      const [hit] = ray.intersectObject(base, false)
      const depth = hit?.point.y - v.y
      assert.ok(depth > 0 && depth < 0.03, name + ' contact depth ' + depth)
      count++
    }
    assert.equal(count, expected, name + ' rim samples')
  }
  globalThis.__s?.(49);
  contact('West quay sign', 'Western paving', (p) => p.y < -5.94, 17)
  globalThis.__s?.(50);
  contact(
    'Landing fence',
    'Landing bollard',
    (v) => {
      const p = inRail(v.clone())
      return p.z > 0.18 && p.y < 0.08
    },
    5 * 8,
  )
  globalThis.__s?.(51);
  contact(
    'Landing fence',
    'Landing bollard',
    (v) => {
      const p = inRail(v.clone())
      return p.y < 0 && Math.abs(p.z) < 0.07
    },
    8 * 60,
  )
  // Aim into each physical feature, then compare its first visible surface to
  // the independently read mark in the 8470 × 6167 negative. The thin fence
  // reads to about 5 px, but the whole landing is provisionally placed.
  function visible(name, local, x, y, tolerance) {
    const target = at(name, ...local)
    const hit = first(camera.position, target)
    assert.equal(hit?.object.name, name, '751 obstruction near ' + [x, y])
    assert.ok(hit.point.distanceTo(target) < 0.38, 'Unexpected foreground surface at ' + [x, y])
    const p = hit.point.project(camera)
    const error = Math.hypot((p.x + 1) * 4235 - x, (1 - p.y) * 3083.5 - y)
    assert.ok(error < tolerance, name + ' at ' + [x, y] + ' is ' + error.toFixed(1) + ' px away')
  }
  globalThis.__s?.(52);
  contact('West mooring pin', 'Landing bollard', (p) => p.y < 0.01, 17)
  // Rol 751. The head overhangs a dark 43 px shank on both sides.
  globalThis.__s?.(53);
  for (const [y, radius] of [
    [5512, 33],
    [5538, 21],
  ])
    for (const side of [-1, 1]) {
      for (const margin of [-6, 6]) {
        const x = 2833 + side * (radius + margin)
        const p = new T.Vector3(x / 4235 - 1, 1 - y / 3083.5, 0.999).unproject(camera)
        const hit = first(camera.position, p)
        assert.equal(hit?.object.name === 'West mooring pin', margin < 0, 'Mooring outline at ' + [x, y])
      }
    }
  globalThis.__s?.(54);
  visible('Landing bollard', [0, 2.199, 0], 5296, 4362, 40)
  // The outermost bend of each scroll returns clear of its upright.
  globalThis.__s?.(55);
  for (const [x, u, v] of [
    [-3.217, 4397, 5012],
    [-0.632, 5120, 4890],
    [0.638, 5451, 4852],
    [6.782, 6755, 4615],
  ]) {
    // Each loop stays at the elevation of its upright.
    const station = x < 0 ? x : x < 1 ? 0.97 : 6.45
    visible('Landing fence', railPoint(x, x > 0 ? 0.763 * 0.91 : 0.763, 0, station).toArray(), u, v, 24)
  }
  // At both heights the retaining wall must stay just outside the coping
  // and turn in towards the plinth. Check the projected upper edge on 751.
  globalThis.__s?.(56);
  const coping = scene.getObjectByName('Landing fence').parent
  globalThis.__s?.(57);
  const bank = (x, y, z) => coping.localToWorld(new T.Vector3(x, y, z))
  globalThis.__s?.(58);
  const lip = []
  globalThis.__s?.(59);
  for (const x of [-8.3, -2.4, 0.4, 3.57, 6.55]) {
    for (const y of [-0.28, -2.03]) {
      const hit = first(bank(x, y, -1.6), bank(x, y, -0.1))
      assert.ok(
        hit?.object.name === 'Bridge bearings' && hit.distance > 0.6 && hit.distance < 1,
        'Southwest retaining wall at ' + [x, y],
      )
      if (x > 0 && y === -0.28) {
        const z = coping.worldToLocal(hit.point).z + 0.005
        const top = first(bank(x, 0, z), bank(x, -0.4, z))
        assert.ok(top?.object.name === 'Bridge bearings', 'Missing apron at ' + x)
        const p = top.point.project(camera)
        lip.push([(p.x + 1) * 4235, (1 - p.y) * 3083.5])
      }
    }
    assert.ok(first(bank(x, 0.05, 0.53), bank(x, -0.24, 0.53)), 'Gap behind coping at ' + x)
  }
  globalThis.__s?.(60);
  for (const [x, y] of [
    [5660, 4975],
    [6070, 4887],
    [6560, 4787],
  ]) {
    const i = lip.findIndex(([u]) => u >= x)
    assert.ok(i > 0, 'Apron does not reach ' + x)
    const [a, b] = lip[i - 1],
      [c, d] = lip[i]
    const dy = b + ((x - a) * (d - b)) / (c - a) - y
    assert.ok(Math.abs(dy) < 12, '751 apron at ' + x + ' misses by ' + dy.toFixed(1) + ' px')
  }
  // The road-side drop in 751 must remain exposed in the whole district.
  // Probe both sides of the upper and lower edges, including the earth fill.
  globalThis.__s?.(61);
  for (const [x, top, foot] of [
    [2720, 5695, 5750],
    [3160, 5603, 5657],
    [3710, 5488, 5547],
    [4150, 5395, 5447],
    [4260, 5370, 5424],
  ]) {
    for (const [y, face] of [
      [top - 13, false],
      [top + 13, true],
      [foot - 13, true],
      [foot + 13, false],
    ]) {
      const p = new T.Vector3(x / 4235 - 1, 1 - y / 3083.5, 0.999).unproject(camera)
      const hit = first(camera.position, p)
      assert.equal(hit?.object.name, 'Western paving', '751 curb at ' + [x, y])
      assert.equal(hit.face.normal.x > 0.95, face, '751 curb edge at ' + [x, y])
    }
  }
  // The high coping used to cut off the bottom of the plinth.
  // Bracket the dark foot line on the same unshifted negative.
  globalThis.__s?.(62);
  for (const [x, y] of [
    [6800, 4799],
    [6840, 4807],
    [6890, 4811],
    [7000, 4834],
    [7045, 4843],
  ]) {
    for (const offset of [-25, 10]) {
      const p = new T.Vector3(x / 4235 - 1, 1 - (y + offset) / 3083.5, 0.999).unproject(camera)
      const hit = first(camera.position, p)
      const expected = offset < 0 ? 'Western passage' : 'Western paving'
      assert.ok(hit?.object.name === expected, '751 plinth foot at ' + [x, y + offset])
    }
  }
  // Two bays west and four east. Sight a solid top rail and an open space
  // above the diagonal in every bay, without requiring a particular backdrop.
  globalThis.__s?.(63);
  for (const [u, x, y] of [
    [-2.37, 4647, 4922],
    [-1.37, 4924, 4864],
    [1.61, 5681, 4765],
    [2.974, 5980, 4708],
    [4.34, 6268, 4658],
    [5.706, 6545, 4602],
  ]) {
    visible('Landing fence', railPoint(u, u > 0 ? 0.98 * 0.91 : 0.98).toArray(), x, y, 35)
    const gap = at('Landing fence', ...railPoint(u, 0.71).toArray())
    assert.ok(!first(camera.position, gap), 'Filled railing at ' + x)
  }
  globalThis.__s?.(64);
  for (const [z, x, y] of [
    [58.8, 6848, 4442],
    [59.4, 6967, 4468],
    [60.1, 7111, 4493],
  ])
    visible('Western passage', [z - 63.6, -4.835, 0.245], x, y, 22)
  globalThis.__s?.(65);
  const stair = 'Steps to the north quay'
  globalThis.__s?.(66);
  visible(stair, [-10.89, -1.42, 1.21], 445, 3157, 20)
  globalThis.__s?.(67);
  visible(stair, [-5.52, -0.67, 0.065], 787, 3111, 20)
  globalThis.__s?.(68);
  visible(stair, [0.028, 3.32, 0.045], 1120, 2837, 20)
  // The stair and upper terrain follow slightly different bearings. Probe
  // both abutting edges, the British lantern view and the end behind the rail.
  globalThis.__s?.(69);
  for (const [x, z] of [
    [-21, -74.03],
    [-21.5, -75.74],
    [-24.05, -75.8],
    [-28, -75.4],
    [-31.4, -75],
    [-30, -73.4],
    // West of the stair the back of La Tamise stands at the street wall.
    [-68.2, -74.3],
    [-69.5, -74.2],
  ]) {
    assert.ok(walkable(x, z), 'Blocked upper walk at ' + [x, z])
    const hit = first(new T.Vector3(x, 1.72, z), new T.Vector3(x, -0.1, z))
    assert.ok(
      hit && Math.abs(hit.point.y) < 0.08 && hit.face.normal.y > 0.99,
      'Landing gap at ' + [x, z],
    )
  }
  // The 1440×900 mouth view looks diagonally through the skew. A ray
  // above the paving must pass the old bank at x27.4, while a lower
  // one reaches the low landing. Leave the final backdrop unconstrained.
  globalThis.__s?.(70);
  const mouth = new T.Vector3(-33, -3.7, 63.45)
  globalThis.__s?.(71);
  assert.ok(!first(mouth, new T.Vector3(74, -4.07, 55.43)), 'SE exit blocked')
  globalThis.__s?.(72);
  const landing = first(mouth, new T.Vector3(68, -6.32, 55.8))
  globalThis.__s?.(73);
  assert.ok(landing && landing.point.x > 49 && landing.point.y < -5.8, 'SE paving missing')
  // Low view from the fountain pair. These rays used to pass under
  // the southeast plinth and out to sky. Check the end and front faces
  // just below the foot, independent of the shoreline behind them.
  globalThis.__s?.(74);
  const river = new T.Vector3(48, -4, 33)
  globalThis.__s?.(75);
  for (const [x, y, z] of [
    [26.84, -0.1, 64.09],
    [26.64, -0.21, 62.48],
    [25.33, -0.27, 62.61],
  ]) {
    const face = new T.Vector3(x, y, z)
    const hit = first(river, face.clone().lerp(river, -0.01))
    assert.ok(hit && hit.point.distanceTo(face) < 0.2, 'Southeast plinth gap at ' + x)
  }
  // Mulhaupt's pavilion over the lower quay. Probe the paving from
  // inside each column, and keep the photographed gaps through to
  // the retaining wall. All fifteen feet must actually have support.
  globalThis.__s?.(76);
  const hall = places.find((p) => p.ref === '54')
  globalThis.__s?.(77);
  const frame54 = new T.Matrix4()
    .makeRotationY((-hall.rot * Math.PI) / 180)
    .setPosition(hall.x, 0, hall.z)
  globalThis.__s?.(78);
  const at54 = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(frame54)
  globalThis.__s?.(79);
  for (const z of [-8.72, -3.96, 0.8, 5.56, 10.32]) {
    for (const x of [-3.32, 0, 3.32]) {
      const foot = first(at54(x, -5.82, z), at54(x, -6.1, z))
      assert.ok(foot && Math.abs(foot.point.y + 5.99) < 0.012, 'Quay under pier ' + [x, z])
      const shaft = first(at54(x - 0.5, -4, z), at54(x, -4, z))
      assert.ok(shaft && Math.abs(shaft.distance - 0.295) < 0.002, 'Missing pier ' + [x, z])
    }
    assert.ok(!first(at54(-4.5, -3, z - 0.8), at54(3.64, -3, z - 0.8)), 'Filled undercroft at ' + z)
  }
  // Along-bank and inland coordinates of the return and the upper walk.
  globalThis.__s?.(80);
  for (const [a, d] of [
    [29, 14.65],
    [32.6, 17.4],
    // Past the stairs the street parapet stands further back.
    [50, 21.4],
    [63, 21.4],
  ]) {
    for (const offset of [-3, 0, 1.6]) {
      const x = (a + 0.1 * (d + offset)) / Math.sqrt(1.01)
      const z = 56 + (d + offset - 0.1 * a) / Math.sqrt(1.01)
      const hit = first(new T.Vector3(x, 1.72, z), new T.Vector3(x, -6.4, z))
      // On the river side a visitor stands on the quay, never at street level.
      const onQuay = offset < 0 && standHeight(x, z) < -5
      assert.equal(walkable(x, z) && !onQuay, offset > 0, 'SE edge at ' + [a, d, offset])
      const y = hit?.point.y
      assert.ok(
        offset < 0 ? y < -5.5 : offset ? Math.abs(y) < 0.08 : y > 0.6,
        'SE guard or footing at ' + [a, d, offset],
      )
    }
  }
  // Plan V: past the walk the stairs go down, and their wall falls with them.
  {
    const [a, d] = [38, 17.27]
    const x = (a + 0.1 * d) / Math.sqrt(1.01),
      z = 56 + (d - 0.1 * a) / Math.sqrt(1.01)
    const cap = first(new T.Vector3(x, 1.72, z), new T.Vector3(x, -6.4, z))
    assert.ok(cap && Math.abs(cap.point.y + 1.17) < 0.12, 'SE stair wall at ' + cap?.point.y)
    // Visitors use these stairs, so the floor under them is the flight itself.
    const tread = first(new T.Vector3(x, 1.72, z + 1.6), new T.Vector3(x, -6.4, z + 1.6))
    assert.ok(
      walkable(x, z + 1.6) && tread && Math.abs(standHeight(x, z + 1.6) - tread.point.y) < 0.2,
      'SE stairs shut, or a visitor floats: ' + [standHeight(x, z + 1.6), tread?.point.y],
    )
  }
  // At A73764X a broad end wall used to interrupt the water just below
  // the bridge. Plot 54 still stands to the right of this sightline.
  globalThis.__s?.(81);
  const west = lens('A73764X')
  checkTrestle(meshes, west, ray)
  checkWestBank(
    meshes,
    ray,
    scene.children.filter((o) => o.name === 'Trees · mirror and shadow'),
    plants,
  )
  // The 750 pair sits in front of the old SE wall ray. Retain the whole
  // segment for every other surface, including anything behind both forms.
  globalThis.__s?.(82);
  const mooring = scene.getObjectByName('Southeast waterline study')
  globalThis.__s?.(83);
  assert.ok(mooring && meshes.includes(mooring))
  globalThis.__s?.(84);
  const obstructions = (start, end) => {
    ray.set(start, end.clone().sub(start).normalize())
    ray.far = start.distanceTo(end)
    return ray.intersectObjects(meshes, false)
  }
  // Trace through each terminal of the two mooring ties and
  // the electrical cable into the actual southeast masonry.
  globalThis.__s?.(85);
  for (const x of [38.02, 73.51])
    for (const k of [-1, 0, 1]) {
      const q = x + 1.72 * k
      const a = k
        ? new T.Vector3(x + 3.4 * Math.sin(0.21 * k), -7.52, 42.12 + 3.4 * Math.cos(0.21 * k))
        : new T.Vector3(x, -7.734, 45.32)
      const b = new T.Vector3(q, k ? -6.2 : -7.734, 54.5 - 0.1 * q)
      const h = obstructions(a, b.clone().lerp(a, -0.15))
      const bank = h.find((v) => v.object !== mooring)
      assert.ok(
        bank && bank.point.z < b.z - 0.06 && bank.point.z > b.z - 0.5,
        'Missing quay near ' + x + '/' + k,
      )
      // Cut the assembly perpendicular to each line where it enters the masonry.
      const contact = a.clone().lerp(b, (bank.point.z - a.z) / (b.z - a.z))
      const cross = obstructions(
        contact.clone().add(new T.Vector3(-0.18, 0, 0)),
        contact.clone().add(new T.Vector3(0.18, 0, 0)),
      )
      assert.ok(
        cross.some((hit) => hit.object === mooring),
        'Loose cable ' + x + '/' + k,
      )
    }
  globalThis.__s?.(86);
  const seaLine = obstructions(west.position, new T.Vector3(80, -7.12, 42.89))
  globalThis.__s?.(87);
  assert.ok(
    seaLine.every((h) => h.object === mooring),
    'SE terminal wall',
  )
  globalThis.__s?.(88);
  assert.ok(
    seaLine.some((h) => h.point.x > 34 && h.point.x < 44),
    'SE downstream float',
  )
  globalThis.__s?.(89);
  assert.ok(
    seaLine.some((h) => h.point.x > 68 && h.point.x < 80),
    'SE upstream float',
  )
  globalThis.__s?.(90);
  for (const [a, expected] of [
    [76, 54.2],
    [89, 54.1],
    [175, 53.5],
    [225, 53.2],
  ]) {
    const bank = (d) =>
      new T.Vector3((a + 0.1 * d) / Math.sqrt(1.01), -6.57, 56 + (d - 0.1 * a) / Math.sqrt(1.01))
    const p = obstructions(bank(-10), bank(1)).find((h) => h.object !== mooring)?.point
    assert.ok(p && Math.abs(p.z + 0.1 * p.x - expected) < 0.65, 'SE edge near ' + a)
  }
  checkNortheast(first, { walkable, standHeight }, scene.getObjectByName('Northeast landing'))
  // The east faces are studies. Check passage clearance in both directions,
  // stopping before the upper bank or the join between the two barrels.
  globalThis.__s?.(91);
  for (const name of ['Western passage', 'Northwest passage', 'Northeast study', 'Southeast study']) {
    for (const [x, y] of [
      [-2, -5.8],
      [0, -2.4],
      [2, -3.9],
    ]) {
      const a = at(name, x, y, 1.9),
        b = at(name, x, y, -15.5)
      assert.ok(!first(a, b) && !first(b, a), name + ' blocked near ' + [x, y])
    }
    // A 4 cm axial overlap still left a luminous ring at the change of radius.
    // Look just inside the outer barrel, excluding any unrelated back wall.
    const lining = [scene.getObjectByName(name), scene.getObjectByName('Bridge bearings')]
    const eye = at(name, 0, -3.7, 1.9)
    for (const angle of [-1.2, -0.55, 0, 0.55, 1.2]) {
      const join = at(name, 2.872 * Math.sin(angle), -4.5 + 2.872 * Math.cos(angle), -16)
      ray.set(eye, join.clone().sub(eye).normalize())
      ray.far = eye.distanceTo(join) + 0.25
      assert.ok(ray.intersectObjects(lining, false).length, name + ' open lining at ' + angle)
    }
  }
  // Follow the centreline through the bend inferred under the deck. A
  // ray straight through from the west entrance would intersect its wall.
  globalThis.__s?.(92);
  for (const [west, east] of [
    ['Western passage', 'Southeast study'],
    ['Northwest passage', 'Northeast study'],
  ]) {
    const start = at(west, 0, -4, -15.5),
      end = at(east, 0, -4, -15.5)
    assert.ok(!first(start, end) && !first(end, start), 'Blocked bore between ' + west + ' and ' + east)
    const middle = start.lerp(end, 0.5)
    for (const [direction, reach] of [
      [1, 2.36],
      [-1, 1.95],
    ]) {
      const hit = first(middle, middle.clone().add(new T.Vector3(0, direction * 3, 0)))
      assert.ok(hit && Math.abs(hit.distance - reach) < 0.06, west + ' central lining at ' + direction)
    }
  }
}
