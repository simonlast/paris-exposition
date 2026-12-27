import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { bridgePoint, station } from '../src/archive/surveys/bridgeSurvey.ts'
import { castingLayers, castingScale, bridgeCasting } from '../src/places/bridge/bridgeIron.ts'
import { quay } from '../src/places/quays/quay.ts'

test('Terminal bearing pads follow the skew, face up and enter the abutments', () => {
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial())
  scene.updateMatrixWorld()
  const pad = scene.getObjectByName('Bridge bearings')
  const wall = scene.getObjectByName('Northwest threshold')
  const ray = new T.Raycaster()
  const down = new T.Vector3(0, -1, 0)
  for (const side of [-1, 1])
    for (const bank of [-1, 1]) {
      const point = (u, y, b) => {
        const { x, z } = bridgePoint(side * u, bank * b)
        return new T.Vector3(x, y, z)
      }
      for (const u of [18.76, 20.04, 20.335]) {
        for (const [b, y] of [
          [53.81, -5.87],
          [54.71, -5.74],
          [54.98, -5.61],
          [55.23, -5.61],
        ]) {
          ray.set(point(u, -4.9, b), down)
          const top = ray.intersectObject(pad, false)[0]
          assert.ok(
            top?.face.normal.y > 0.8 && Math.abs(top.point.y - y) < 0.002,
            'Seat top ' + [side, bank, u, b, top?.point.y],
          )
        }
        // Trace along the station axis below the top. The entry to
        // the wall must precede the rear face of the stone, even at the tip.
        const reach = (a, b, meshes) => {
          const start = point(u, -5.81, a)
          ray.set(start, point(u, -5.81, b).sub(start).normalize())
          const hit = ray.intersectObjects(meshes, false)[0]
          assert.ok(hit, 'Lost abutment ' + [side, bank, u, a])
          return bank * station(hit.point.x, hit.point.z)
        }
        const back = reach(56.75, 54.85, [pad])
        const front = reach(54.85, 56.75, [pad, wall])
        assert.ok(
          Math.abs(back - 56.26) < 0.002 && back - front > 0.075,
          'Open seat-to-wall return ' + [side, bank, u, front, back],
        )
      }
    }
})

test('Terminal iron enters the bearing at the shoe and the fascia at the head', () => {
  const [rail, web] = castingLayers
    .slice(0, 2)
    .map(
      ([, layer]) => new T.Mesh(bridgeCasting(layer), new T.MeshBasicMaterial({ side: T.DoubleSide })),
    )
  // Two signed stations in the same local frame cover the four instances.
  const ray = new T.Raycaster()
  const up = new T.Vector3(0, 1, 0)
  for (const sign of [-1, 1]) {
    for (const b of [54.69, 55.25])
      for (const u of [19.77, 20.32]) {
        ray.set(new T.Vector3(u / castingScale, -6, sign * b), up)
        const shoe = ray.intersectObject(web, false)[0]?.point.y
        const stone = -5.87 + 0.26 * Math.min(1, (b - 54.5) / 0.42)
        assert.ok(shoe < stone - 0.03, 'Exposed underside ' + [sign, b, u, shoe])
      }
    ray.set(new T.Vector3(20.04 / castingScale, -2, sign * 54.97), up)
    const capital = ray.intersectObject(web, false).at(-1)?.point.y
    const fascia = ray.intersectObject(rail, false)[0]?.point.y
    assert.ok(capital > fascia + 0.02, 'Open head ' + [sign, capital, fascia])
  }
})
