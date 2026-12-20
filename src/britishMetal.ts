import * as T from 'three'
import { Mold } from './geometry/mold.ts'
import { places, rad } from './model.ts'
export const britishSite = places.find((p) => p.ref === '76' && p.w > 40)!

export function britishFrame(offset = 0) {
  const site = britishSite
  return new T.Matrix4()
    .makeRotationY(-rad * site.rot)
    .setPosition(site.x, 0, site.z)
    .multiply(new T.Matrix4().makeRotationY(Math.PI / 2).setPosition(site.w / 2 - 1.75 + offset, 0, 0))
}

// Both metal assemblies use the building's entrance frame. Merge colours
// into vertices so each assembly takes one hardware draw and one glass draw.
export function britishMetal(
  scene: T.Scene,
  m: Map<number, Mold>,
  panes: Mold,
  label: string,
  offset: number,
  finish: T.MeshStandardMaterial,
) {
  const transform = britishFrame(offset)
  const add = (name: string, g: T.BufferGeometry, mat: T.MeshStandardMaterial) => {
    const mesh = new T.Mesh(g, mat)
    mesh.name = label + ' · ' + name
    mesh.castShadow = !mat.transparent
    mesh.receiveShadow = true
    mesh.applyMatrix4(transform)
    scene.add(mesh)
  }
  const body = tintedCasting(m)
  add(
    'metal and trim',
    body,
    new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.42, roughness: 0.399 }),
  )
  add('glazing', panes.geometry(), finish)
}

export function tintedCasting(m: Map<number, Mold>) {
  const hardware = new Mold(),
    tints: number[] = []
  for (const [tone, part] of m) {
    const first = hardware.p.length / 3
    const color = new T.Color(tone)
    for (let i = 0; i < part.p.length; i += 3) tints.push(color.r, color.g, color.b)
    for (const x of part.p) hardware.p.push(x)
    for (const j of part.indices) hardware.indices.push(first + j)
  }
  const body = hardware.geometry()
  body.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  return body
}
