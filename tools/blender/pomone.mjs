// Export the actual indexed faces from the same assembly seen by a visitor.
import * as T from 'three'
import { pomone } from '../../src/places/pomone/pomone.ts'
const scene = new T.Scene()
pomone(
  scene,
  {
    stucco: new T.MeshStandardMaterial(),
    glass: { pomone: { material: new T.ShaderMaterial({ transparent: true, depthWrite: false }) } },
    bronze: new T.MeshStandardMaterial(),
  },
  new T.Texture(),
)
scene.updateMatrixWorld()
const hall = scene.getObjectByName('Pomone')
const faces = hall.children.filter(
  (m) => m.material.defines?.POMONE_MOSAIC || m.geometry.name === 'Pomone transom lettering',
)
if (faces.length !== 2) throw Error('Missing glass or name')
console.log(
  JSON.stringify(
    faces.map((m) => {
      const g = m.geometry
      if (m.count !== 1) throw Error('Unexpected transom instances')
      const transform = new T.Matrix4()
      m.getMatrixAt(0, transform)
      const attr = (name) =>
        Array.from({ length: g.attributes.position.count }, (_, i) =>
          new T.Vector3().fromBufferAttribute(g.attributes[name], i).toArray(),
        )
      return {
        name: g.name || 'Glass',
        world: transform.premultiply(m.matrixWorld).toArray(),
        p: attr('position'),
        n: attr('normal'),
        index: Array.from(g.index.array),
      }
    }),
  ),
)
