// Run from the repo root. Check the fixed native camera and sample the physical face.
import * as T from 'three'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const load = (p) => import(pathToFileURL(resolve(p)))
const { lens } = await load('tests/galleryRoof.mjs')
const { portal } = await load('src/places/quays/quayPortal.ts')
const { parisLight } = await load('tools/light/photoHours.ts')
const stone = portal(new T.Scene(), new T.MeshStandardMaterial())
stone.updateWorldMatrix(true, false)
const cam = lens('751')
const pix = new T.Matrix4().set(4235, 0, 0, 4235, 0, -3083.5, 0, 3083.5, 0, 0, 1, 0, 0, 0, 0, 1)
const proj = pix
  .multiply(cam.projectionMatrix)
  .multiply(cam.matrixWorldInverse)
  .multiply(stone.matrixWorld)
const P = JSON.parse(readFileSync(new URL('./P.json', import.meta.url)))
for (const j of [0, 1, 3, 4, 5, 7, 8, 9, 11, 12, 13, 15])
  assert(Math.abs(P[j] - proj.elements[j]) < 1e-7, '751 or portal has moved')
const { sun, haze, strength } = parisLight('751')
const inv = stone.matrixWorld.clone().invert()
console.log(
  '751 camera verified, sun in local coordinates',
  sun.clone().transformDirection(inv).toArray(),
)
const luma = (c) => new T.Vector3(...new T.Color(c).toArray()).dot(new T.Vector3(0.2126, 0.7152, 0.0722))
const H = (0.62 * (1 + 0.48 * haze)) / Math.PI
const ray = new T.Raycaster()
console.log('mm from top | mean normal.y | occluded/8 | direct | hemisphere | apron (.29)')
for (let i = 0; i < 10; i++) {
  const v = 0.92 - (0.86 * (8 * i + 3.5)) / 79
  let ny = 0,
    direct = 0,
    blocked = 0
  for (let k = 2; k <= 9; k++) {
    const start = new T.Vector3(-4.32, -4.816 + 0.4056 * (k + v), 1).applyMatrix4(stone.matrixWorld)
    ray.set(start, new T.Vector3(1, 0, 0))
    const hit = ray.intersectObject(stone, false)[0]
    const n = hit.normal.transformDirection(stone.matrixWorld)
    assert(n.x < 0 && hit.distance > 0.68 && hit.distance < 0.79)
    ny += n.y / 8
    ray.set(hit.point.clone().addScaledVector(n, 0.0005), sun)
    if (ray.intersectObject(stone, false).length) blocked++
    else direct += (Math.max(n.dot(sun), 0) * strength * luma(0xffefd9)) / (8 * Math.PI)
  }
  const sky = H * ((1 + ny) * luma(0xd0e4ff) + (1 - ny) * luma(0xffdec4)) * 0.5
  const ground = (strength * luma(0xffefd9) * sun.y * 0.29 * (1 - ny) * 0.5) / Math.PI
  console.log(
    Math.round((1 - v) * 405.6),
    ny.toFixed(3),
    blocked,
    direct.toFixed(3),
    sky.toFixed(3),
    ground.toFixed(3),
  )
}
