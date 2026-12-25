import assert from 'node:assert/strict'
import { airGLSL } from '../src/renderer/air.ts'
import { waterLevel, railOffset, bridgePoint } from '../src/archive/surveys/bridgeSurvey.ts'
import { halfSpan } from '../src/places/bridge/bridgeProfile.ts'

// Read back the actual GLSL integral in isolation. No dependence on the
// archival poses, colour transform, GPU timer queries or river texture.
export async function checkDeckLight(page) {
  const point = (u, b, y = -4) => {
    const { x, z } = bridgePoint(u, b)
    return [x, y, z]
  }
  const cases = [
    ['above', point(-42, 0, 2), point(42, 0, 3), 0, 0],
    ['level', point(26, 0, -2), point(26, 41, -2), 0, 0.5],
    ['descending', point(26, 0, 4), point(26, 41, waterLevel), 0, 0.5],
    ['folded', point(26, 0, 2 * waterLevel - 4), point(26, 41, 4), 0, 0.5],
    ['asymmetric', point(26, 0, 2 * waterLevel - 1), point(26, 41, -6), 0, 8 / 11],
    ['central', point(0, 0), point(0, 47), 1],
    ['outside', point(24, 0), point(24, 47), 0],
    ['width', point(-40, 12), point(40, 12), railOffset / 40],
    ['length', point(7, -70), point(7, 70), halfSpan / 70],
    ['return', point(7, 70), point(7, -70), halfSpan / 70],
    ['west', point(-23, 0), point(-23, 10), 1, 1, [1, 1, 0]],
    ['east', point(19, 0), point(19, 10), 0, 1, [1, 1, 0]],
    // Both legs count. The first half of this ray is below the water
    // in mirror coordinates but wholly below the deck in real space.
    ['reflection', point(-40, 12, 2 * waterLevel + 4), point(40, 12), railOffset / 40],
    ['outside reflection', point(24, 0, 2 * waterLevel + 4), point(24, 47), 0],
  ]
  const result = await page.evaluate(
    ({ source, cases }) => {
      const gl = new OffscreenCanvas(1, 1).getContext('webgl2')
      const program = gl.createProgram()
      function attach(type, code) {
        const shader = gl.createShader(type)
        gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + code)
        gl.compileShader(shader)
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
        gl.attachShader(program, shader)
      }
      attach(gl.VERTEX_SHADER, 'void main(){gl_Position=vec4(0.,0.,0.,1.); gl_PointSize=1.;}')
      attach(
        gl.FRAGMENT_SHADER,
        'uniform vec3 cameraPosition, endPoint; out vec4 value;\n' +
          source +
          'void main(){value=vec4(shadeFraction(cameraPosition,endPoint-cameraPosition),basinSegment(cameraPosition.y,endPoint.y-cameraPosition.y),0.,1.);}',
      )
      gl.linkProgram(program)
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
      gl.useProgram(program)
      const uniform = (name, v) => gl.uniform3fv(gl.getUniformLocation(program, name), v)
      const pixel = new Uint8Array(4)
      gl.disable(gl.DITHER)
      return cases.map(([, from, to, , , sun = [0, 1, 0]]) => {
        uniform('cameraPosition', from)
        uniform('endPoint', to)
        uniform('solarDirection', sun)
        gl.drawArrays(gl.POINTS, 0, 1)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
        return [pixel[0] / 255, pixel[1] / 255]
      })
    },
    { source: airGLSL, cases },
  )
  cases.forEach(([label, , , expected, basin = 1], i) => {
    const [deck, layer] = result[i]
    assert.ok(
      Math.abs(deck - expected) < 1 / 255,
      'Projected deck light ' + label + ' measured ' + deck + ' expected ' + expected,
    )
    assert.ok(
      Math.abs(layer - basin) < 1 / 255,
      'Basin ray ' + label + ' measured ' + layer + ' expected ' + basin,
    )
  })
}
