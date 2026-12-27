// Shop windows in a made-up street, for tests/marquetry/webgpu.mjs: a near one with a mirror of
// its own, and far ones that share small pictures of the street. Silvered, so that all shows.
import * as T from 'three'
import { shopWindows, windowMirrors } from '/src/renderer/glass.ts'
import { renderStatic } from '/src/renderer/staticBatches.ts'

const wide = 320,
  high = 200

export async function drawWindows(canvas, context, read) {
  const renderer = new T.WebGLRenderer({ canvas, context })
  renderer.setSize(wide, high, false)
  const scene = new T.Scene()
  scene.background = new T.Color(0x88aacc)
  const box = (x, y, z, w, h, d, color) => {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color }))
    mesh.position.set(x, y, z)
    scene.add(mesh)
  }
  // The street, and across it fronts of many colours and heights.
  box(0, -0.05, 0, 200, 0.1, 60, 0x9a8f7a)
  for (let i = -8; i <= 8; i++)
    box(6 * i, 2 + (i & 3), 14, 5, 4 + 2 * (i & 3), 3, new T.Color().setHSL((i + 8) / 17, 0.8, 0.45))
  // Behind the glass it is dark.
  box(0, 2, -9, 120, 4, 1, 0x101418)
  const plane = new T.PlaneGeometry()
  plane.setAttribute('silver', new T.BufferAttribute(new Float32Array(4).fill(1), 1))
  const glass = new T.MeshBasicMaterial()
  const row = new T.InstancedMesh(plane, glass, 16)
  for (let i = 0; i < 16; i++)
    row.setMatrixAt(
      i,
      new T.Matrix4().makeScale(3, 3, 1).setPosition(4 * i - 30, 2, -8 + 0.65 * (i & 1)),
    )
  scene.add(row)
  scene.updateMatrixWorld()
  const white = new T.DataTexture(new Uint8Array(4).fill(255), 1, 1)
  white.needsUpdate = true
  const sheets = shopWindows(scene, glass, white, new T.Color(0.4, 0.45, 0.5))
  const reflect = windowMirrors(scene, sheets)
  const eye = new T.PerspectiveCamera(55, wide / high, 0.1, 500)
  eye.layers.enable(3)
  const pictures = {}
  const look = async (name, from, at, still) => {
    eye.position.set(...from)
    eye.lookAt(...at)
    eye.updateMatrixWorld()
    const frustum = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
    )
    for (let i = 0, more = true; more; i++) {
      if (i > 200) throw Error('The windows never come to rest')
      const update = { renderer, scene, eye, frustum, light: 'walk', still }
      reflect.plan(update)
      more = reflect(update)
    }
    renderStatic(renderer, scene, eye)
    pictures[name] = Array.from(await read(wide, high))
  }
  await look('windows along a street', [-34, 1.7, -3], [0, 1.7, -8.5], false)
  await look('windows across a street', [4, 1.7, 9], [3, 1.7, -8], false)
  await look('windows with true mirrors', [4, 1.7, 9], [3, 1.7, -8], true)
  return pictures
}
