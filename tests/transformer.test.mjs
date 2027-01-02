import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groundHeight, walkable } from '../src/world/model.ts'
import { toSite } from '../src/places/albert/plan.ts'
import { lowerQuay, tower } from '../src/places/albert/quay.ts'
import { quayParapet } from '../src/places/albert/quayParapet.ts'
import { levels } from '../src/places/albert/quayLevels.ts'
import { cardeHouse } from '../src/places/albert/carde.ts'
import { cres } from '../src/places/outer/cres.ts'
import { ecureuil } from '../src/places/outer/ecureuil.ts'
import { offices } from '../src/places/outer/offices.ts'
import { coaster } from '../src/places/outer/coaster.ts'
import { parkDeck, parkStrut } from '../src/places/outer/parkDeck.ts'
import {
  parkBay,
  parkCarving,
  parkGate,
  parkLace,
  parkNiche,
  parkPost,
  parkShops,
  parkTower,
  parkTowerCarving,
} from '../src/places/outer/parkFront.ts'
import { quaiWall } from '../src/places/outer/quaiWall.ts'
import { parkHall } from '../src/places/outer/parkHall.ts'
import { presse } from '../src/places/outer/presse.ts'
import { transformer } from '../src/places/outer/transformer.ts'

import { moser } from '../src/places/outer/moser.ts'
import { morance } from '../src/places/outer/morance.ts'
const site = (u, v) => toSite('IX', u, v)

test('Lower quay · the steps lead down and every wall holds', () => {
  const middle = (lowerQuay.stair.l + lowerQuay.stair.r) / 2
  let last = 1
  for (let v = 24; v < 28.9; v += 0.1) {
    assert(walkable(...site(middle, v)), `steps at ${v}`)
    const y = groundHeight(...site(middle, v))
    assert(y <= last + 1e-9 && last - y < 1.2, `height at ${v}`)
    last = y
  }
  assert.equal(groundHeight(...site(-60, 40)), levels.quay)
  assert.equal(groundHeight(...site(-60, 24)), 0)
  assert.equal(groundHeight(...site(-60, 27.8)), levels.strip)
  for (const [u, v] of [
    [-60, 26.25],
    [-20, 25.6],
    [-38, 27],
    [-38, 32],
    [-60, 47],
    [40, 46],
  ])
    assert(!walkable(...site(u, v)), `wall at ${u} ${v}`)
})

test('Transformer tower · up the steps to a closed door', () => {
  const at = (a, b) => site(tower.x + a, tower.z + b)
  for (const b of [-5, -3.4, -2, -1, -0.5]) assert(walkable(...at(2.1, b)), `steps at ${b}`)
  assert(Math.abs(groundHeight(...at(2.1, -0.6)) - tower.landing) < 1e-9)
  for (const [a, b] of [[2.1, 0.3], [0.3, -2], [3.9, -2.5], [1, 3], tower.lamp])
    assert(!walkable(...at(a, b)), `wall at ${a} ${b}`)
})

test('Transformer tower · no broken point', () => {
  for (const form of [
    morance(),
    moser(),
    transformer(),
    quayParapet('IX'),
    quayParapet('XI'),
    cardeHouse(),
    cres(),
    presse(),
    offices(),
    ecureuil(),
    parkHall(),
    quaiWall(),
    coaster(),
    parkDeck(),
    parkStrut(true, true),
    parkBay(),
    parkGate(),
    parkCarving(true),
    parkCarving(false),
    parkLace(true),
    parkNiche(true),
    parkNiche(false),
    parkPost(),
    parkShops(),
    parkTower(),
    parkTowerCarving(true),
  ])
    for (const [finish, part] of form.parts)
      for (let i = 0; i < part.count * 3; i++) assert(Number.isFinite(part.p[i]), finish)
})

test('Bookshop of Crès · up to both doors, no further', () => {
  for (const z of [203.43, 207.67]) {
    for (const x of [8, 10.5, 12.5, 13.9]) assert(walkable(x, z), `before the door at ${x}`)
    assert(!walkable(14.5, z))
  }
  for (const [x, z] of [
    [12, 205.55],
    [17, 205.55],
    [18, 212.3],
    [22, 199.5],
    [11.7, 210.4],
  ])
    assert(!walkable(x, z), `wall at ${x} ${z}`)
})

test('Morancé · through the gates, round the basin and out to the court', () => {
  const at = (u, v) => {
    const a = (-5.53 * Math.PI) / 180
    return [138.07 + u * Math.cos(a) - v * Math.sin(a), -171.9 + u * Math.sin(a) + v * Math.cos(a)]
  }
  for (const v of [2, 0.5, -0.5, -1, -2, -5, -7, -8.2])
    assert(walkable(...at(0, v)), `the way in at ${v}`)
  for (const [u, v] of [
    [-2.6, -9.5],
    [2.6, -9.5],
    [2.2, -12.6],
    [1.6, -14.6],
    [3, -17],
  ])
    assert(walkable(...at(u, v)), `inside at ${u} ${v}`)
  for (const [u, v] of [
    [3, -1],
    [-3, -4],
    [-3.9, -11.9],
    [0, -10.5],
    [6.5, -9],
  ])
    assert(!walkable(...at(u, v)), `wall at ${u} ${v}`)
  assert.equal(groundHeight(...at(0, -7)), 0)
  assert(Math.abs(groundHeight(...at(3, -18)) - 0.75) < 0.02)
})

test('Moser · round the garden, not through the water, jars or beds', () => {
  const at = (u, v) => [149.77 + u, -183.4 + v]
  for (const [u, v] of [
    [-1.5, 0],
    [12, 1.4],
    [12, -1.35],
    [22.3, 0],
    [28, 0],
    [31.5, 0],
  ])
    assert(walkable(...at(u, v)), `path at ${u} ${v}`)
  for (const [u, v] of [
    [2.2, 0],
    [4.4, 0],
    [12, 0],
    [24.5, 0],
    [12.1, -2.3],
    [15, -5],
    [30.1, 3],
    [6, 4],
  ])
    assert(!walkable(...at(u, v)), `wall at ${u} ${v}`)
})
