// The same view drawn whole and in strips, one after the other. For tests/marquetry/strips.mjs.
import * as T from 'three'
import { stage } from '/examples/marquetry/stage.ts'
import { look, valley } from '/examples/marquetry/valley.ts'
import { drawStrip } from '/src/renderer/strips.ts'
import { viewTarget } from '/src/renderer/viewTarget.ts'

export async function run({ wide, high, of }) {
  const world = valley({ trees: 40, grass: 1200, houses: 14, walkers: 0 })
  const { scene, camera } = world
  // With a colour of its own three.js empties every picture, as `autoClear` does.
  scene.background = null
  const { renderer, joined, over, ready, size, read } = await stage(
    document.createElement('canvas'),
    world,
    { show: false },
  )
  size(wide, high)
  look(camera, 0, 70, 0, 30, -0.35)
  await ready
  const target = () => {
    const made = new T.WebGLRenderTarget(wide, high, {
      ...viewTarget,
      depthTexture: new T.DepthTexture(wide, high),
    })
    made.texture.generateMipmaps = true
    made.texture.minFilter = T.LinearMipmapLinearFilter
    return made
  }
  const settle = async () => {
    await over.idle()
    await new Promise((next) => setTimeout(next))
  }
  let most = 0
  const draw = async (into, of) => {
    for (let part = 0; part < of; part++) {
      if (joined.recast()) renderer.shadowMap.needsUpdate = true
      drawStrip(renderer, into, camera, { part, of }, () => {
        joined.prepare(camera, () => false, renderer.shadowMap.needsUpdate)
        renderer.render(scene, camera)
        joined.done()
      })
      await settle()
      most = Math.max(most, part || of > 1 ? joined.told().triangles : 0)
    }
    return joined.told().triangles
  }
  const [once, strips] = [target(), target()]
  let triangles
  for (let i = 0; i < 30 || (i < 200 && joined.store().waits()); i++) triangles = await draw(once, 1)
  const lens = camera.projectionMatrix.toArray()
  await draw(strips, of)
  await draw(strips, of)
  // Its shadows may have become finer meanwhile.
  await draw(once, 1)
  const kept = camera.projectionMatrix.toArray().every((n, i) => n === lens[i])
  // Its dots, those of a smaller copy, and how far off all is.
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { shows: { value: null }, level: { value: 0 }, depth: { value: false } },
      vertexShader: 'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D shows;uniform float level;uniform bool depth;varying vec2 at;
        void main(){vec4 c=textureLod(shows,at,level);
          gl_FragColor=depth?vec4(fract(c.r*vec3(1.,31.,997.)),1.):vec4(c.rgb/(1.+c.rgb),1.);}`,
      depthTest: false,
    }),
  )
  const table = new T.Scene().add(quad)
  const shown = async (texture, level, depth) => {
    Object.assign(quad.material.uniforms.shows, { value: texture })
    quad.material.uniforms.level.value = level
    quad.material.uniforms.depth.value = depth
    renderer.setRenderTarget(null)
    renderer.render(table, camera)
    const picture = await read()
    await settle()
    return picture
  }
  const differ = []
  for (const [level, depth] of [
    [0, false],
    [3, false],
    [0, true],
  ]) {
    const [a, b] = [once, strips].map((t) => (depth ? t.depthTexture : t.texture))
    const one = await shown(a, level, depth),
      other = await shown(b, level, depth)
    let n = 0,
      lit = 0
    for (let i = 0; i < one.length; i++) {
      if (Math.abs(one[i] - other[i]) > 8) n++
      if (one[i] !== one[i % 4]) lit++
    }
    differ.push({ share: n / one.length, plain: lit < one.length / 10 })
  }
  return { differ, kept, triangles, most }
}
