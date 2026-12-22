// Runs in the page for paint.mjs: the scene in its bare paint, without light.
import { ShaderChunk } from 'three'
import { start } from '../locatePage.js'

// The last chunk of every standard material, so it has the final word.
ShaderChunk.dithering_fragment = 'gl_FragColor = vec4(diffuseColor.rgb, 1.0);'

const text = (floats) => {
  const bytes = new Uint8Array(floats.buffer)
  let s = ''
  for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768))
  return btoa(s)
}
export async function open(canvas) {
  const locate = await start(canvas)
  // Twice, because textures and distant parts arrive after the first look.
  return async (view) => {
    for (let i = 0; i < 2; i++) {
      locate({ ...view, walk: true, aspect: 4 / 3 }, 600)
      await new Promise((done) => setTimeout(done, 1500))
    }
    const hue = new Float32Array(canvas.width * canvas.height * 4)
    const points = locate.points(hue)
    return {
      points: text(points),
      hue: text(hue),
      eye: locate.eye().matrixWorld.toArray().slice(12, 15),
    }
  }
}
