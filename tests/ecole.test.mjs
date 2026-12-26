import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/world/model.ts'
import { toSite } from '../src/places/albert/plan.ts'
import { ecole, ecoleInside } from '../src/places/albert/ecole.ts'
import { rise } from '../src/places/albert/ecolePlan.ts'
import { cimetiere } from '../src/places/albert/cimetiere.ts'

const site = ([x, z]) => toSite('IX', x, z)
const walk = (way) => {
  for (let i = 1; i < way.length; i++)
    for (let t = 0; t <= 1; t += 0.05) {
      const at = way[i].map((v, k) => way[i - 1][k] * (1 - t) + v * t)
      assert(walkable(...site(at)), `shut at ${at.map((v) => v.toFixed(2))}`)
    }
}
test('School · up the steps, through the porch into both rooms', () => {
  walk([
    [-5, 23.5],
    [-5, 26.6],
    [-4.6, 29.8],
    [-8.35, 30.2],
    [-8.3, 31.9],
    [-7, 32],
  ])
  walk([
    [-4.6, 29.8],
    [-0.31, 30.3],
    [-0.31, 31.9],
    [3.6, 31.85],
  ])
  const lift = groundHeight(...site([-4.6, 29.8])) - groundHeight(...site([-5, 23.5]))
  assert(Math.abs(lift - rise) < 0.04, `${lift}`)
})
test('School · walls, parapets and the shut side door hold', () => {
  for (const at of [
    [-9.2, 33],
    [-3, 37.5],
    [4.1, 33],
    [0.5, 30.4],
    [-8, 25.75],
    [-3.33, 28.43],
  ])
    assert(!walkable(...site(at)), `open at ${at}`)
})
test('Graveyard · along the alley between the tombs', () => {
  walk([
    [24.8, -7.2],
    [46, -7.2],
  ])
})
test('School and graveyard · no point is broken', () => {
  for (const form of [ecole(), ecoleInside(), cimetiere()])
    for (const [finish, part] of form.parts)
      for (let i = 0; i < part.count * 3; i++) assert(Number.isFinite(part.p[i]), finish)
})
