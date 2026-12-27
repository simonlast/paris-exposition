import * as T from 'three'

/**
 * Pictures come and go for as long as somebody walks. Draws a wall whose picture is another one in
 * each frame, and one whose picture stays. Returns the colours of the first that were wrong, and
 * how many groups of pictures the layer still keeps for them.
 */
export async function comeAndGo(canvas, over, frames = 240) {
  canvas.width = 32
  canvas.height = 16
  const renderer = new T.WebGLRenderer({ canvas, context: over.gl })
  renderer.outputColorSpace = T.LinearSRGBColorSpace
  renderer.setSize(32, 16, false)
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-2, 2, 1, -1, 0, 2)
  camera.position.z = 1
  const picture = (k) => {
    const dots = new Uint8Array([(k * 37) % 256, (k * 91) % 256, 120, 255])
    const made = new T.DataTexture(dots, 1, 1)
    made.needsUpdate = true
    return made
  }
  const walls = [-1, 1].map((x) => {
    const wall = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map: picture(1) }))
    wall.position.x = x
    scene.add(wall)
    return wall
  })
  let wrong = 0,
    most = 0
  for (let k = 0; k < frames; k++) {
    const { material } = walls[0]
    material.map.dispose()
    material.map = picture(k)
    renderer.render(scene, camera)
    if (k % 20 === 0) {
      const { w, rows } = await over.read()
      const at = (x) => rows[4 * (8 * w + x)]
      if (at(8) !== (k * 37) % 256 || at(24) !== 37) wrong++
    }
    await new Promise((done) => setTimeout(done))
    most = Math.max(most, over.count.kept())
  }
  return { wrong, most }
}
