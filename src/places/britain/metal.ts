import * as T from 'three'
import { type Mold, setSmoothNormals } from '../../geometry/mold.ts'
import { places, rad } from '../../world/model.ts'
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
  // Allocate the final attributes once. Keep the mould order and each
  // part's local indices, so surfaces of different colours stay separate.
  let count = 0,
    faces = 0
  for (const part of m.values()) {
    count += part.p.length
    faces += part.indices.length
  }
  const xyz = new Float32Array(count)
  const colors = new Float32Array(count)
  const indices = count / 3 > 65535 ? new Uint32Array(faces) : new Uint16Array(faces)
  let at = 0,
    next = 0
  for (const [tone, part] of m) {
    const color = new T.Color(tone)
    xyz.set(part.p, at)
    for (const j of part.indices) indices[next++] = at / 3 + j
    const end = at + part.p.length
    for (; at < end; at += 3) color.toArray(colors, at)
  }
  const body = new T.BufferGeometry()
  body.setAttribute('position', new T.BufferAttribute(xyz, 3))
  body.setIndex(new T.BufferAttribute(indices, 1))
  setSmoothNormals(body)
  body.setAttribute('color', new T.BufferAttribute(colors, 3))
  return body
}
