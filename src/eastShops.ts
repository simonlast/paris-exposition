import * as T from 'three'
import { galleryAt } from './model.ts'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'

// A45530, looking along the eastern parapet. Stations increase northwards
// and keep their photographed distance from the wall of DELZA.
// The photograph resolves the framing, not the names on the two transoms.
export const eastPane = 0.511
export const eastFront = 0.57
export function eastShop(
  put: Put,
  m: Finishes,
  cube: T.BufferGeometry,
  plane: T.BufferGeometry,
  column: T.BufferGeometry,
  index: number,
  glass: T.Material,
) {
  const { bronze, stucco, stone } = m
  const { piers, edges } = galleryAt(-1, 1)
  const first = index === 0,
    half = (piers[1] - piers[0]) / 4,
    mid = piers[0] + half * (first ? 1 : 3),
    wallZ = edges[0]
  const l = wallZ + (first ? 5.51 : 9.09),
    r = wallZ + (first ? 8.25 : 13.09),
    h = first ? 3.41 : 3.74
  const wall = 0xefe3ce,
    silver = 0xd6dae5,
    iron = 0x424041
  function fill(
    mat: T.Material,
    c: number,
    a: number,
    b: number,
    y: number,
    t: number,
    back: number,
    front: number,
  ) {
    put(cube, mat, c, (a + b) / 2 - mid, (y + t) / 2, (back + front) / 2, b - a, t - y, front - back)
  }
  const frame = (
    a: number,
    b: number,
    y: number,
    t: number,
    c = first ? silver : iron,
    front = 0.535,
    back = 0.491,
  ) => fill(bronze, c, a, b, y, t, back, front)
  const pane = (a: number, b: number, y: number, t: number) =>
    put(plane, glass, 0xffffff, (a + b) / 2 - mid, (y + t) / 2, eastPane, b - a, t - y, 1)
  fill(stucco, wall, mid - half, l, -0.06, 3.766, -0.74, eastFront)
  fill(stucco, wall, r, mid + half, -0.06, 3.766, -0.74, eastFront)
  fill(stucco, wall, l, r, h, 3.766, -0.745, first ? eastFront : 0.613)
  if (first) {
    fill(bronze, 0x463e37, l, r, 3.584, 3.622, 0.565, 0.607)
    fill(stucco, wall, r, r + 0.48, -0.02, 4.01, 0.47, 0.606)
  }
  fill(stone, 0xb2a799, l, r, 0.06, 0.21, -1.54, 0.62)
  fill(stone, 0x29242a, l, r, 0.14, h, -1.58, -1.51)
  for (const x of [l, r]) fill(stone, 0x3a3233, x - 0.01, x + 0.01, 0.15, h, -1.52, 0.465)
  fill(stone, 0x4d423b, l, r, h - 0.04, h, -1.54, 0.47)
  frame(l, r, h - 0.065, h, iron)
  if (first) {
    frame(l, r, 0.195, 0.236, 0x96989b)
    const center = l + 1.33,
      a = center - 0.498,
      b = center + 0.498
    for (const x of [l + 0.05, l + 0.395, a - 0.045, b + 0.045, r - 0.05])
      frame(x - 0.045, x + 0.045, 0.145, 2.54, silver, 0.527)
    for (const x of [l + 0.05, l + 0.395, r - 0.05]) {
      put(column, bronze, silver, x - mid, 1.369, 0.526, 0.045, 2.34, 0.054)
    }
    for (const x of [l + 0.22, r - 0.225]) frame(x - 0.022, x + 0.022, 0.15, 2.55, 0x797679)
    pane(l, a, 0.16, 2.56)
    pane(b, r, 0.16, 2.56)
    pane(l, r, 2.88, h - 0.06)
    for (let i = 1; i < 14; i++) {
      const x = l + (i * (r - l)) / 14
      frame(x - 0.016, x + 0.016, 2.885, h - 0.064, i % 3 ? 0x46464a : silver)
    }
    frame(l, r, 2.53, 2.585, silver, 0.57)
    frame(l, r, 2.875, 2.928, silver, 0.57)
    frame(l, r, 2.58, 2.88, 0xfffaf1, 0.54, 0.404)
    const arch = new T.Shape()
    arch.moveTo(-0.498, 0)
    arch.absellipse(0, 0, 0.498, 0.46, Math.PI, 0, true)
    arch.lineTo(0.498, 0.626)
    arch.lineTo(-0.498, 0.626)
    arch.closePath()
    put(
      new T.ExtrudeGeometry(arch, {
        depth: 0.35,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 2,
        curveSegments: 18,
      }),
      bronze,
      silver,
      center - mid,
      1.918,
      0.159,
      1,
      1,
      1,
    )
    for (const x of [a - 0.04, b + 0.04]) frame(x - 0.04, x + 0.04, 0.15, 1.92, 0xbdbdc1, 0.512, 0.142)
    // A single front pane spans the centre, held between the uprights.
    // The metal reveal and threshold sit behind it.
    pane(a, b, 0.2, 2.528)
    for (const x of [a - 0.032, b + 0.032]) {
      frame(x - 0.032, x + 0.032, 0.21, 1.933, 0x615f63, 0.17, -0.07)
      put(column, bronze, 0xebebec, x - mid, 1.058, 0.538, 0.034, 1.722, 0.036)
      put(column, bronze, 0xb6b5b4, x - mid, 1.903, 0.538, 0.057, 0.044, 0.057)
    }
    for (const x of [l + 0.06, r - 0.06]) frame(x - 0.048, x + 0.048, 2.53, 2.93, silver, 0.579)
    for (const x of [l + 0.235, r - 0.215]) {
      const dx = x - center
      put(
        cube,
        bronze,
        0xb9b5a5,
        center + dx / 2 - mid,
        2.49,
        0.558,
        Math.hypot(dx, 0.17),
        0.032,
        0.042,
        0,
        Math.atan(0.17 / dx),
      )
    }
    frame(l, r, 1.885, 1.918, 0xe6e0d1, 0.602, 0.49)
    frame(a, b, 0.15, 0.242, iron, 0.19, 0.11)
    fill(stone, 0x13141b, a, b, 0.21, 2.49, -0.07, -0.04)
    frame(a, b, 0.24, 0.62, 0x454450, 0.155, 0.09)
    frame(a, b, 0.608, 0.635, 0xa8a9a7, 0.164, 0.134)
    for (const x of [l + 0.535, r - 0.54]) {
      frame(x - 0.02, x + 0.02, 0.214, 2.526, 0x77787f, 0.538)
    }
  } else {
    pane(l, r, 0.15, h - 0.065)
    for (const x of [l + 0.046, r - 0.046]) frame(x - 0.045, x + 0.045, 0.15, h - 0.065)
    for (let i = 1; i < 16; i++) {
      const x = l + (i * (r - l)) / 16
      const w = i % 4 ? 0.014 : 0.024
      frame(x - w, x + w, i % 4 ? 2.36 : 0.15, h - 0.065, iron, 0.521, 0.501)
    }
    for (const y of [0.495, 2.355, 2.993, 3.192]) frame(l, r, y - 0.012, y + 0.012, 0x635f59, 0.535)
    frame(l, r, 3, 3.18, 0x625954, 0.519, 0.414)
    frame(l, r, 0.15, 0.49, 0x504d4b, 0.518, 0.407)
    frame(l, r, 0.19, 0.239, 0x2d2927, 0.53, 0.485)
    fill(stone, 0x8e8275, l, r, 0.16, 0.48, -1.5, 0.398)
  }
}
