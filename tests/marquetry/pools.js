// A pool in a made-up garden, for tests/marquetry/webgpu.mjs: once as it is drawn while somebody
// comes near, and once from the files that a build would have made of the same pictures.
import * as T from 'three'
import { stillWater } from '/src/places/cours/pool.ts'
import { aroundUniforms, poolPictures } from '/src/renderer/around.ts'
import { renderStatic } from '/src/renderer/staticBatches.ts'
import { coder } from '/tools/poolCoder.js'

const wide = 320,
  high = 200

export async function drawPools(canvas, context, read) {
  const renderer = new T.WebGLRenderer({ canvas, context })
  renderer.setSize(wide, high, false)
  const scene = new T.Scene()
  scene.background = new T.Color(0x88aacc)
  const box = (x, y, z, w, h, d, color) => {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color }))
    mesh.position.set(x, y, z)
    scene.add(mesh)
  }
  for (let i = 0; i < 14; i++) {
    const turn = (i / 14) * 2 * Math.PI
    box(
      9 * Math.cos(turn),
      1 + (i % 3),
      7 * Math.sin(turn),
      0.6,
      2 + 2 * (i % 3),
      0.6,
      new T.Color().setHSL(i / 14, 0.8, 0.45),
    )
  }
  box(0, 4, -14, 30, 8, 1, 0xd9cfb8)
  const water = stillWater(8, 5)
  water.position.y = 0.05
  scene.add(water)
  scene.updateMatrixWorld()
  const eye = new T.PerspectiveCamera(55, wide / high, 0.1, 500)
  eye.layers.enable(3)
  eye.position.set(1, 1.7, 6)
  eye.lookAt(0, 0, -1)
  eye.updateMatrixWorld()
  const frustum = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
  )
  const update = { renderer, scene, eye, frustum, light: 'walk', still: false, busy: false }
  Object.assign(update, { hidden: () => false, plant() {} })
  const show = async (pools) => {
    aroundUniforms.aroundFrom.value[0].w = 0
    for (let i = 0; ; i++) {
      if (i > 600) throw Error('The pool never gets its picture')
      // Somebody who walks on the spot, as whoever rests gets a true mirror.
      eye.position.x = 1 + (i % 2) * 1e-3
      eye.updateMatrixWorld()
      pools.step(update)
      if (aroundUniforms.aroundFrom.value[0].w >= 1) break
      if (i % 8 === 7) await new Promise((done) => setTimeout(done, 20))
    }
    eye.position.x = 1
    eye.updateMatrixWorld()
    renderer.setRenderTarget(null)
    // A walker has a true mirror by now, and this is about the pictures below it.
    const { mirrorShown } = aroundUniforms,
      shown = mirrorShown.value
    mirrorShown.value = 0
    renderStatic(renderer, scene, eye)
    mirrorShown.value = shown
    return Array.from(await read(wide, high))
  }
  // With fewer dots than in the fair, as software takes most of a minute for those.
  const drawn = poolPictures(scene, [], 384)
  const before = await show(drawn)
  const [pool] = drawn.pools
  const picture = await drawn.take(update, pool)
  const code = coder(renderer)
  const file = async (far) => {
    const three = await code(picture, far)
    const sheet = new OffscreenCanvas(picture.wide, picture.high)
    const dots = new ImageData(picture.wide, picture.high)
    for (let i = 0, k = 0; i < dots.data.length; i += 4, k += 3) {
      dots.data.set(three.subarray(k, k + 3), i)
      dots.data[i + 3] = 255
    }
    sheet.getContext('2d').putImageData(dots, 0, 0)
    return URL.createObjectURL(await sheet.convertToBlob({ type: 'image/png' }))
  }
  const taken = { seat: picture.seat, light: 'walk', sight: await file(false), far: await file(true) }
  aroundUniforms.around.value = null
  const kept = poolPictures(scene, [taken])
  kept.ready(renderer)
  let sides = 0
  const from = await show({
    step: (now) =>
      kept.step({ ...now, plant: (_eye, _view, forPool) => void (sides += Number(forPool === 'side')) }),
  })
  if (sides) console.error(`The fair was drawn ${sides} times for a pool that has its files`)
  let most = 0,
    off = 0
  for (let i = 0; i < from.length; i++) {
    const by = Math.abs(from[i] - before[i])
    most = Math.max(most, by)
    if (by > 4) off++
  }
  console.info(
    `a pool from files: ${off} of ${from.length} numbers are more than 4 off, at most ${most}`,
  )
  if (off > from.length / 500) console.error('A pool looks different from its files')
  // Whoever looks away and back without a step finds the true mirror as it was, in the first picture.
  const look = async (turn, times, pools = kept) => {
    eye.lookAt(0, 0, -1)
    eye.rotateOnWorldAxis(new T.Vector3(0, 1, 0), turn)
    eye.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
    )
    for (let i = 0; i < times; i++) pools.step(update)
    renderer.setRenderTarget(null)
    renderStatic(renderer, scene, eye)
    return Array.from(await read(wide, high))
  }
  const differ = (a, b) => a.filter((v, i) => Math.abs(v - b[i]) > 4).length / a.length
  const stood = await look(0, 200)
  if (differ(stood, from) < 0.001) console.error('Nobody who rests gets a true mirror')
  for (const turn of [0.2, 0.5, 2, 0.5]) await look(turn, 3)
  const again = await look(0, 1)
  if (differ(again, stood) > 0.0005)
    console.error(`${differ(again, stood)} of a pool is not as it was before looking away`)
  // A little to the side most of it is seen in the old mirror, and it looks as the new one will.
  const aside = await look(0.2, 1)
  const settled = await look(0.2, 200)
  console.info(`a pool while turning: ${(100 * differ(aside, settled)).toFixed(2)} % differs`)
  // With water behind as well, whoever stands a while the other way gets that one's mirror. The first
  // still waits, and then the other does.
  const behind = stillWater(8, 5)
  behind.position.set(0, 0.05, 13)
  scene.add(behind)
  scene.updateMatrixWorld()
  const both = poolPictures(scene, [taken], 384)
  const front = await look(0, 300, both)
  const back = await look(Math.PI, 300, both)
  for (const [turn, was] of [
    [0, front],
    [Math.PI, back],
  ]) {
    await look(1.5, 2, both)
    const now = differ(await look(turn, 1, both), was)
    if (now > 0.0005) console.error(`${now} of a pool is not as it was before turning right round`)
  }
  return { 'a pool drawn on the way': before, 'a pool from files': from, 'a pool looked back at': again }
}
