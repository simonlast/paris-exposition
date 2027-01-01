// A scene of fine shapes in pieces for tests/marquetry/webgpu.mjs. With WebGL the
// processor chooses the pieces, with WebGPU the card does, and hides what is behind.
import * as T from 'three'
import { ballPages } from '/src/marquetry/balls.ts'
import { joinParts, staysIn } from '/src/marquetry/joined.ts'
import { cutShape } from '/src/marquetry/shape.ts'

const wide = 640,
  high = 400
// Where the eye stands and how far it is turned: before, far off and beside the wall.
const places = [
  ['pieces near by', 0, 3, 8, 0],
  ['pieces far off', 0, 4, 40, 0],
  ['pieces behind a wall', -14, 2, -8, -1.2],
  ['pieces round the corner', -17, 1, -17, -1.6],
]

export async function drawPieces(canvas, context, read, wait) {
  const renderer = new T.WebGLRenderer({ canvas, context })
  renderer.setSize(wide, high, false)
  const scene = new T.Scene()
  scene.background = new T.Color(0x88aacc)
  const camera = new T.PerspectiveCamera(50, wide / high, 0.1, 300)
  // The visitor's own eye.
  camera.layers.enable(3)
  const sun = new T.DirectionalLight(0xffffff, 2)
  sun.position.set(3, 5, 2)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: -40, far: 60 })
  scene.add(camera, sun, new T.HemisphereLight(0xffffff, 0x445533, 1))
  Object.assign(renderer.shadowMap, { enabled: true, autoUpdate: false, needsUpdate: true })

  const stone = new T.MeshStandardMaterial({ color: 0xc08040 }),
    slate = new T.MeshStandardMaterial({ color: 0x4080c0, flatShading: true })
  // It has more numbers than slate in as many blocks, and is drawn after it.
  stone.onBeforeCompile = (shader) => {
    shader.uniforms.more = { value: new Array(32).fill(0) }
    shader.fragmentShader = ('uniform float more[32];\n' + shader.fragmentShader).replace(
      '#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.rgb+=more[31];',
    )
  }
  const add = (geometry, material, x, y, z) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }
  add(new T.PlaneGeometry(80, 80), new T.MeshStandardMaterial(), 0, -1.6, 0).rotation.x = -Math.PI / 2
  add(new T.BoxGeometry(14, 5, 0.3), stone, -6, 0.9, -10)
  const knot = new T.TorusKnotGeometry(1, 0.35, 700, 60),
    ball = new T.IcosahedronGeometry(1.2, 40)
  ball.setIndex(Array.from({ length: ball.attributes.position.count }, (_, i) => i))
  for (let i = 0; i < 60; i++) {
    const mesh = add(
      i % 3 ? knot : ball,
      i % 2 ? slate : stone,
      (i % 8) * 4 - 14,
      0,
      -4 * Math.floor(i / 8),
    )
    mesh.rotation.set(i, 2 * i, 0)
    mesh.scale.setScalar(0.7 + (i % 5) / 8)
    // Some are turned left to right, and their triangles go the other way round.
    if (i % 4 > 1) mesh.scale.x *= -1
  }
  // Shapes whose shader carries every vertex up and aside. They stand behind the wall from below
  // its top to above it, so some show only because they are carried.
  const carried = new T.MeshStandardMaterial({ color: 0x60a040, side: T.DoubleSide })
  carried.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      'vec3 transformed=position+vec3(.35,1.6,0.);',
    )
  }
  carried.customProgramCacheKey = () => 'carried'
  // Half of them say how far for the whole shape, the others for each ball in it.
  for (const half of [0, 1]) {
    const bent = new T.TorusKnotGeometry(1, 0.35, 240, 24)
    if (half) bent.userData.bends = () => 1.65
    else bent.userData.moves = 1.65
    const reeds = new T.InstancedMesh(bent, carried, 12)
    for (let i = half; i < 24; i += 2)
      reeds.setMatrixAt(
        (i - half) / 2,
        new T.Matrix4().makeTranslation((i % 8) * 1.6 - 12, 0.1 * i - 0.7, -11.8 - 2.6 * (i % 3)),
      )
    reeds.name = 'Carried by the shader'
    scene.add(reeds)
  }
  // Shapes whose small triangles are finished at their corners and all others at the dots. The
  // balls have so many that it makes no difference, and the slab under them has two large ones.
  const both = new T.MeshStandardMaterial({ color: 0xb06050, roughness: 1 })
  both.defines = { SMALL_AT_CORNERS: '' }
  for (const x of [-4.2, 3.4]) {
    const dome = add(new T.SphereGeometry(0.5, 160, 120), both, x, 4.4, 1)
    dome.castShadow = dome.receiveShadow = false
  }
  add(new T.BoxGeometry(3, 0.3, 2), both, -4.2, 3.6, 1).receiveShadow = false
  // Leaves that three.js draws by itself, most of them behind others. Their numbers come in
  // several forms, and their shader asks which copy and which vertex it has.
  const leaf = new T.SphereGeometry(0.3, 24, 16)
  const { count } = leaf.attributes.position
  leaf.setAttribute(
    'tint',
    new T.BufferAttribute(
      Uint8Array.from({ length: 4 * count }, (_, i) => (i * 37) % 256),
      4,
      true,
    ),
  )
  leaf.setAttribute(
    'push',
    new T.BufferAttribute(
      Int16Array.from({ length: 4 * count }, (_, i) => ((i * 7919) % 9001) - 4500),
      4,
      true,
    ),
  )
  leaf.setAttribute(
    'rank',
    new T.BufferAttribute(
      Uint8Array.from({ length: 4 * count }, (_, i) => i % 7),
      4,
    ),
  )
  for (const [form, at] of [leaf, leaf.toNonIndexed()].entries()) {
    // Its triangles share no corner (pairs.ts).
    at.userData.loose = !!form
    const paint = new T.MeshStandardMaterial({ side: form ? T.FrontSide : T.DoubleSide })
    paint.onBeforeCompile = (shader) => {
      shader.vertexShader = (
        'attribute vec4 tint,push,rank;attribute vec2 own;attribute float which;varying vec3 vTint;\n' +
        shader.vertexShader
      )
        .replace(
          '#include <begin_vertex>',
          'vec3 transformed=position+.4*push.xyz+vec3(own,.01*rank.y+step(1e6,which));',
        )
        .replace(
          '#include <color_vertex>',
          'vTint=tint.rgb*(.5+.1*float(gl_InstanceID%5))*(.9+.1*float(gl_VertexID%2));',
        )
      shader.fragmentShader = ('varying vec3 vTint;\n' + shader.fragmentShader).replace(
        '#include <color_fragment>',
        'diffuseColor.rgb*=vTint;',
      )
    }
    paint.customProgramCacheKey = () => 'leaf' + form
    const many = 180
    const leaves = new T.InstancedMesh(at, paint, many)
    at.setAttribute(
      'own',
      new T.InstancedBufferAttribute(
        Float32Array.from({ length: 2 * many }, (_, i) => (i % 9) / 30),
        2,
      ),
    )
    const place = new T.Matrix4()
    for (let i = 0; i < many; i++)
      leaves.setMatrixAt(
        i,
        place.makeTranslation(
          4 * form - 2 + (i % 6) * 0.35,
          ((i / 6) % 5) * 0.4,
          2 + Math.floor(i / 30) * 0.4,
        ),
      )
    // The ball holds the sphere and all that the shader pushes it. The first third of the second
    // form stands behind the wall, so it is only seen from round the corner.
    const balls = new Float32Array(4 * many)
    for (let i = 0; i < many; i++) {
      if (form && i < 60)
        leaves.setMatrixAt(i, place.makeTranslation((i % 10) - 11, (i % 4) * 0.5 - 1, -14))
      leaves.getMatrixAt(i, place)
      balls.set([...place.elements.slice(12, 15), 0.3 + 0.4 * Math.sqrt(3) + 0.45], 4 * i)
    }
    // The balls of the second form lie in pages, the later ones first.
    const which = new Float32Array(many)
    const pages = ballPages(7, 'which', 5)
    for (let i = many - 1; i >= 0; i--) {
      const [page, k] = [6 - (i >> 5), i & 31]
      const start = pages.take(page, 32)
      pages.own.at.set(balls.subarray(4 * i, 4 * i + 4), 4 * (start + k))
      pages.touch(start + k, start + k + 1)
      which[i] = 32 * page + k
    }
    at.setAttribute('which', new T.InstancedBufferAttribute(which, 1))
    staysIn(leaves, form ? pages.own : { at: balls, version: 0 })
    leaves.userData.customFinish = true
    leaves.receiveShadow = true
    leaves.frustumCulled = false
    leaves.name = 'Leaves drawn by three.js'
    scene.add(leaves)
  }
  // Balls of so many triangles that it is the same whether dots or corners get the finish. WebGL
  // knows only the dots.
  const smooth = new T.MeshLambertMaterial({ color: 0xc09060 })
  smooth.defines = { FINISH_AT_CORNERS: '' }
  const domes = new T.InstancedMesh(new T.SphereGeometry(0.5, 160, 120), smooth, 2)
  for (const i of [0, 1]) domes.setMatrixAt(i, new T.Matrix4().makeTranslation(1.6 * i - 1, 4.4, 1))
  domes.userData.customFinish = true
  domes.frustumCulled = false
  scene.add(domes)
  scene.updateMatrixWorld(true)
  scene.matrixWorldAutoUpdate = false
  const stand = ([, x, y, z, yaw]) => {
    camera.position.set(x, y, z)
    camera.rotation.set(-0.15, yaw, 0)
    camera.updateMatrixWorld()
  }
  // As three.js draws it by itself.
  stand(places[0])
  renderer.render(scene, camera)
  const plain = Array.from(await read(wide, high))
  renderer.shadowMap.needsUpdate = true

  const joined = joinParts(renderer, scene, { fine: true })
  while (joined.send(48e6));
  await joined.refine((job) => cutShape(job))
  // The walk always has something to say here. Without it no draw is repeated.
  const hidden = () => false
  const draw = () => {
    joined.prepare(camera, hidden, renderer.shadowMap.needsUpdate)
    renderer.render(scene, camera)
    joined.done()
  }
  // With its back to nearly everything a view needs little room. Once it turns round its lists
  // are made anew, and what is written down for repeating goes on with those.
  const repeats = () => joined.repeats(camera)
  if (repeats()) {
    stand(['', 0, 3, 8, Math.PI])
    for (let i = 0; i < 40; i++) (draw(), await wait())
    const { repeated } = repeats(),
      { room } = joined.told()
    stand(places[0])
    let least = Infinity
    for (let i = 0; i < 12; i++) {
      draw()
      least = Math.min(least, repeats().repeated)
      await wait()
    }
    console.info(
      `turned round: room ${room >> 10} to ${joined.told().room >> 10} KB, ${repeated} draws repeated, then ${least} at least`,
    )
    if (joined.told().room <= room) console.error('The lists of a view did not grow')
    if (least < 0.5 * repeated) console.error('All draws were made anew for a longer list')
  }
  const pictures = {}
  for (const place of places) {
    const [name, x] = place
    stand(place)
    // Finer pieces come a few frames after they are missed, and the shadow follows.
    for (let still = 0, k = 0; still < 3; k++) {
      if (k > 200) throw Error('The pieces never settle')
      const from = joined.store().sent
      draw()
      await wait()
      const recast = joined.recast()
      if (recast) renderer.shadowMap.needsUpdate = true
      const short = k < 32 || recast || joined.store().waits() || joined.store().sent > from
      still = short ? 0 : still + 1
    }
    // Once to the side and back, as draws that repeat get their numbers in another way.
    for (const aside of [0.7, 0]) {
      camera.position.x = x + aside
      camera.updateMatrixWorld()
      draw()
    }
    pictures[name] = Array.from(await read(wide, high))
    if (place === places[0]) {
      // The browser prepares what it is handed before the card gets any of it. So to find out what shows has to
      // go off before the draws that wait for it.
      const card = renderer.getContext().getExtension('MARQUETRY_card')
      if (card) {
        const { queue } = card.device,
          { submit } = queue,
          pieces = []
        queue.submit = (list) => (pieces.push(list.length), submit.call(queue, list))
        camera.position.x = x + 0.2
        camera.updateMatrixWorld()
        draw()
        await wait()
        queue.submit = submit
        console.info(`a picture goes to the card in ${pieces.length} pieces`)
        if (pieces.length < 3 || pieces.some((many) => many > 1))
          console.error('The card has to wait', pieces)
      }
      let off = 0
      for (let i = 0; i < plain.length; i += 4)
        if ([0, 1, 2].some((k) => Math.abs(plain[i + k] - pictures[name][i + k]) > 24)) off++
      const share = (400 * off) / plain.length
      console.info(`${name}: ${share.toFixed(2)} % of the pixels are unlike those of three.js alone`)
      if (share > 2) console.error('Pieces look unlike the whole shapes')
    }
    // Only the card finds out which triangles show.
    const told = joined.told()
    if (told) {
      const { triangles, showing, small } = told
      console.info(
        `${name}: ${Math.round(showing)} of ${Math.round(triangles)} triangles show, ${Math.round(small)} finished at their corners`,
      )
      if (place === places[0] && !small) console.error('No small triangle was finished at its corners')
      if (!(showing > 0 && showing < triangles)) console.error('Nothing was left out')
    }
  }
  // Who comes to another place sees all of it in the first picture, not only from the next on:
  // as much as if nothing was left out because it is hidden.
  const leap = async (all, from, to) => {
    if (window.renderProbe) Object.assign(window.renderProbe, { unsifted: all, unhidden: all })
    stand(places[from])
    for (let i = 0; i < 6; i++) (draw(), await wait())
    stand(places[to])
    draw()
    return read(wide, high)
  }
  // Round the corner, and back before the wall, where what the shader carries stands above it.
  for (const [from, to] of [
    [0, 3],
    [3, 0],
  ]) {
    const [some, all] = [await leap(false, from, to), await leap(true, from, to)]
    let off = 0
    for (let i = 0; i < some.length; i += 4) if ([0, 1, 2].some((k) => some[i + k] !== all[i + k])) off++
    // Where two surfaces lie at the same depth, the one that the card lists last is seen, and that
    // changes from picture to picture. Here one dot does so.
    if (off > 3) console.error(`Something comes late into view: ${off} dots differ`)
  }
  if (window.renderProbe) Object.assign(window.renderProbe, { unsifted: false, unhidden: false })
  // The room for what a shadow was drawn from is given back once it has long been there, and
  // the next one gets new room.
  if (joined.sunTold()) {
    const shadow = async () => {
      renderer.shadowMap.needsUpdate = true
      for (let i = 0; i < 12; i++) {
        draw()
        await wait()
        if (joined.recast()) renderer.shadowMap.needsUpdate = true
      }
      return read(wide, high)
    }
    stand(places[0])
    const before = await shadow()
    const { room } = joined.sunTold()
    // Ten seconds in the fair. In software each picture takes a third of one, so rest less here.
    window.renderProbe.rest = 20
    for (let i = 0; i < 40; i++) {
      draw()
      if (i % 20 === 0) await wait()
    }
    delete window.renderProbe.rest
    if (joined.sunTold().room) console.error('A shadow keeps its room for ever')
    const after = await shadow()
    const other = after.filter((v, i) => v !== before[i]).length
    if (other) console.error(`A shadow after a long rest is another one: ${other} numbers differ`)
    console.info(`shadow: ${room >> 20} MB, after a rest ${joined.sunTold().room >> 20} MB`)
  }
  return pictures
}
