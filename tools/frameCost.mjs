// What kind of work a frame waits for. Repeats the same view while one kind of
// work is taken away, in turn, so that a drifting machine affects all alike.
// node tools/frameCost.mjs [--gpu] [--views=delza,garden] [--parts] [--kinds=whole,out of view] [--core]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { existsSync } from 'node:fs'
import { installMeter, openWalk } from './perfPage.mjs'
import { views } from './perfModel.mjs'

// One option may hold several, as the hosted run passes on only one.
const args = process.argv.slice(2).flatMap((a) => a.split(/ (?=--)/))
const gpu = args.includes('--gpu')
const chosen = (
  args.find((a) => a.startsWith('--views='))?.slice(8) ?? 'delza,crossing,garden,esplanade,gallery'
).split(',')
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(gpu ? { channel: 'chromium' } : {}),
  ...(existsSync(local) ? { executablePath: local } : {}),
  args: gpu
    ? ['--use-angle=metal', '--ignore-gpu-blocklist']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const server = await createServer({
  cacheDir: '.test/perf/vite-frame',
  logLevel: 'error',
  server: { host: '127.0.0.1', hmr: false, watch: null },
})
await server.listen()

// Runs before the page's own scripts. `without` names the work to leave out.
function installSwitches() {
  const gl = WebGL2RenderingContext.prototype
  window.without = ''
  const three = { drawElements: 1, drawArrays: 2, drawElementsInstanced: 1, drawArraysInstanced: 2 }
  for (const [name, at] of Object.entries(three)) {
    const draw = gl[name]
    gl[name] = function (...a) {
      if (window.without === 'draws') return
      if (window.without === 'all but one triangle a draw') {
        a[at] = Math.min(3, a[at])
        if (name.endsWith('Instanced')) a[a.length - 1] = 1
      }
      return draw.apply(this, a)
    }
  }
  // Joined parts go to the card many at a time, through an extension.
  const { getExtension } = gl
  gl.getExtension = function (name) {
    const found = getExtension.call(this, name)
    if (name !== 'WEBGL_multi_draw' || !found || Object.hasOwn(found, 'multiDrawElementsInstancedWEBGL'))
      return found
    const draw = found.multiDrawElementsInstancedWEBGL
    found.multiDrawElementsInstancedWEBGL = function (...a) {
      if (window.without === 'draws') return
      const least = window.without === 'all but one triangle a draw'
      if (least || window.without === 'half the triangles') {
        // Only what is sent. The lists of the whole fair hold millions, and copying
        // them once a draw slowed down everything that was timed afterwards.
        const [, counts, at, , , , copies, from, many] = a
        a[1] = window.fewer ??= new Int32Array(1 << 20)
        a[2] = 0
        for (let i = 0; i < many; i++)
          a[1][i] = least ? Math.min(3, counts[at + i]) : 3 * Math.ceil(counts[at + i] / 6)
        if (least) {
          a[6] = window.single ??= new Int32Array(1 << 20)
          a[7] = 0
          for (let i = 0; i < many; i++) a[6][i] = Math.min(1, copies[from + i])
        }
      }
      return draw.apply(this, a)
    }
    return found
  }
  for (const name of ['bufferData', 'bufferSubData']) {
    const send = gl[name]
    gl[name] = function (...a) {
      if (window.without !== 'buffer updates') return send.apply(this, a)
    }
  }
  // Answers that shaders give at once when their work is switched off. The light
  // and the picture then look wrong, but the same pixels are covered.
  const parts = [
    ['sun shadows', /float sunShadow\([^)]*\)\s*\{/, 'return 1.;'],
    ['wide shadow of the site', /float siteLight\([^)]*\)\s*\{/, 'return 1.;'],
    [
      'bounced light',
      /vec4 indirectLight\([^)]*\)\s*\{/,
      'edge=0.;mirrored=vec3(.2);return vec4(.3,.3,.3,1.);',
    ],
    ['haze', /vec3 throughAir\([^)]*\)\s*\{/, 'return radiance;'],
    ['contact shade', /float contact\(vec3 p,float seed,float start\)\s*\{/, 'return 1.;'],
    ['everything a surface computes', 'surface', 'gl_FragColor=vec4(.3,.3,.3,1.);return;'],
    // Changes to compare in one visit: the text of today and what it was before.
    [
      'the shortcut for faces turned from the sun',
      /quadMean\(turnedAway\(/,
      (head, i) => head.replace('turnedAway', `pixelSwitch!=${i}&&turnedAway`),
    ],
    ['the sky and what follows the surfaces', 'rest', 'gl_FragColor=vec4(.3,.3,.3,1.);return;'],
  ]
  window.pixelParts = parts.map(([name]) => name)
  window.pixelSwitch = 0
  window.pixelFound = parts.map(() => 0)
  const { shaderSource, useProgram, getUniformLocation, uniform1i } = gl
  gl.shaderSource = function (shader, text) {
    if (this.getShaderParameter(shader, this.SHADER_TYPE) === this.FRAGMENT_SHADER) {
      const surface = /vec4 indirectLight\(/.test(text)
      let found = false
      parts.forEach(([, where, answer], i) => {
        const at =
          typeof where !== 'string'
            ? where
            : (where === 'surface') === surface && /gl_FragColor/.test(text)
              ? /void main\(\s*\)\s*\{/
              : undefined
        if (!at?.test(text)) return
        text = text.replace(at, (head) =>
          typeof answer === 'function'
            ? answer(head, i + 1)
            : `${head} if(pixelSwitch==${i + 1}){${answer}}`,
        )
        window.pixelFound[i]++
        found = true
      })
      if (found) text = text.replace(/^((?:#version[^\n]*\n)?)/, '$1uniform mediump int pixelSwitch;\n')
    }
    return shaderSource.call(this, shader, text)
  }
  const places = new WeakMap()
  gl.useProgram = function (program) {
    useProgram.call(this, program)
    if (!program) return
    let place = places.get(program)
    if (!place)
      places.set(program, (place = { at: getUniformLocation.call(this, program, 'pixelSwitch'), is: 0 }))
    if (place.at && place.is !== window.pixelSwitch)
      uniform1i.call(this, place.at, (place.is = window.pixelSwitch))
  }
  // Small programs of their own, a point each. Chrome on a Mac keeps a limited
  // number of pipelines, and a frame that needs more builds them again.
  window.drawExtra = (g, count) => {
    const kept = (window.extra ??= [])
    const was = g.getParameter(g.CURRENT_PROGRAM),
      array = g.getParameter(g.VERTEX_ARRAY_BINDING)
    window.bare ??= g.createVertexArray()
    while (kept.length < count) {
      const program = g.createProgram()
      for (const [type, text] of [
        [g.VERTEX_SHADER, 'void main(){gl_Position=vec4(0,0,0,1);gl_PointSize=1.;}'],
        [
          g.FRAGMENT_SHADER,
          `precision highp float;out vec4 c;void main(){c=vec4(fract(gl_FragCoord.x*${(kept.length + 1.5) / 97}));}`,
        ],
      ]) {
        const shader = g.createShader(type)
        g.shaderSource(shader, '#version 300 es\n' + text)
        g.compileShader(shader)
        g.attachShader(program, shader)
      }
      g.linkProgram(program)
      kept.push(program)
    }
    g.bindVertexArray(window.bare)
    for (const program of kept.slice(0, count)) {
      g.useProgram(program)
      g.drawArrays(g.POINTS, 0, 1)
    }
    g.bindVertexArray(array)
    g.useProgram(was)
  }
  // Textures that every frame reads, one texel each.
  window.readBallast = (g) => {
    if (!window.ballast) {
      const shader = (type, text) => {
        const s = g.createShader(type)
        g.shaderSource(s, text)
        g.compileShader(s)
        return s
      }
      const program = g.createProgram()
      g.attachShader(
        program,
        shader(
          g.VERTEX_SHADER,
          '#version 300 es\nvoid main(){gl_Position=vec4(0,0,0,1);gl_PointSize=1.;}',
        ),
      )
      g.attachShader(
        program,
        shader(
          g.FRAGMENT_SHADER,
          '#version 300 es\nprecision highp float;uniform sampler2D t;out vec4 c;void main(){c=texelFetch(t,ivec2(9),0);}',
        ),
      )
      g.linkProgram(program)
      const data = new Uint8Array(4096 * 2048 * 4).fill(127)
      const textures = Array.from({ length: 16 }, () => {
        const t = g.createTexture()
        g.bindTexture(g.TEXTURE_2D, t)
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, 4096, 2048, 0, g.RGBA, g.UNSIGNED_BYTE, data)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST)
        return t
      })
      window.ballast = { program, textures, empty: g.createVertexArray() }
    }
    const { program, textures, empty } = window.ballast
    const was = {
      program: g.getParameter(g.CURRENT_PROGRAM),
      unit: g.getParameter(g.ACTIVE_TEXTURE),
      array: g.getParameter(g.VERTEX_ARRAY_BINDING),
    }
    g.activeTexture(g.TEXTURE0)
    const bound = g.getParameter(g.TEXTURE_BINDING_2D)
    g.useProgram(program)
    g.bindVertexArray(empty)
    for (const t of textures) {
      g.bindTexture(g.TEXTURE_2D, t)
      g.drawArrays(g.POINTS, 0, 1)
    }
    g.bindTexture(g.TEXTURE_2D, bound)
    g.activeTexture(was.unit)
    g.bindVertexArray(was.array)
    g.useProgram(was.program)
  }
}

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 932 }, deviceScaleFactor: 2 })
  page.setDefaultTimeout(900000)
  page.on('pageerror', (e) => console.error(e.message))
  await page.addInitScript(installSwitches)
  await page.addInitScript(installMeter)
  await page.route('**/perf.html*', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<body style="margin:0"><canvas id="view" style="width:1440px;height:932px"></canvas></body>',
    }),
  )
  await page.goto(
    server.resolvedUrls.local[0] + 'perf.html' + (args.includes('--core') ? '?core=ready' : ''),
  )
  await page.evaluate(() => import('/tools/perfScene.js'))
  console.log(await page.evaluate(openWalk))
  for (const { name, pose } of views.filter((v) => chosen.includes(v.name))) {
    const rows = await page.evaluate(
      async ({ pose: [x, z, y, yaw, pitch], pixels, frames, rounds, byPart, brief }) => {
        const { parts } = await import('/tools/perfScene.js')
        const gl = document.querySelector('#view').getContext('webgl2')
        const pixel = new Uint8Array(4)
        const median = (list) => list.sort((a, b) => a - b)[list.length >> 1]
        let step = 0
        const run = ({
          without = '',
          still = false,
          share = 1,
          ballast = false,
          discard = false,
          extra = 0,
          pixel: off = 0,
          loose = false,
          only,
          hide,
        }) => {
          const masks = []
          if (only || hide)
            for (const [part, { meshes }] of Object.entries(parts()))
              if (only ? part !== only : part === hide)
                for (const m of meshes) {
                  masks.push([m, m.layers.mask])
                  m.layers.mask = 0
                }
          window.renderProbe.walkPixels = pixels * share
          const cpu = [],
            all = []
          for (let i = 0; i < frames + 2; i++) {
            step++
            // The first two frames settle the change.
            window.without = i > 1 ? without : ''
            window.pixelSwitch = off
            window.renderProbe.loose = loose
            if (discard && i > 1) gl.enable(gl.RASTERIZER_DISCARD)
            const began = performance.now()
            const turn = still ? 0 : step % 2 ? 0.04 : -0.04
            window.draw({ x, z, y, yaw: yaw + turn, pitch }, still ? 0 : step * 33)
            if (ballast) window.readBallast(gl)
            if (extra) window.drawExtra(gl, extra)
            const sent = performance.now()
            gl.finish()
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
            if (i > 1) {
              cpu.push(sent - began)
              all.push(performance.now() - began)
            }
            if (discard) gl.disable(gl.RASTERIZER_DISCARD)
          }
          window.without = ''
          window.pixelSwitch = 0
          window.renderProbe.loose = false
          for (const [m, mask] of masks) m.layers.mask = mask
          return [median(cpu), median(all)]
        }
        const kinds = {
          'whole frame': {},
          'pieces out of view sent too': { loose: true },
          'standing still': { still: true },
          'no buffer updates': { without: 'buffer updates' },
          'no draws': { without: 'draws' },
          'one triangle a draw': { without: 'all but one triangle a draw' },
          'half the triangles of joined parts': { without: 'half the triangles' },
          'nothing rasterised': { discard: true },
          'nothing rasterised, standing still': { discard: true, still: true },
          'a quarter of the pixels': { share: 1 / 4 },
          'a twentieth of the pixels': { share: 1 / 20 },
          '538 MB more textures read': { ballast: true },
        }
        window.pixelParts.forEach((name, i) => (kinds['pixels without ' + name] = { pixel: i + 1 }))
        for (const extra of [20, 45, 70]) kinds[`${extra} more pipelines`] = { extra }
        if (byPart)
          for (const part of Object.keys(parts())) {
            kinds['only ' + part] = { only: part }
            kinds['without ' + part] = { hide: part }
          }
        // The old way and the new take turns, in a run without the slower kinds.
        if (brief)
          for (const k of Object.keys(kinds))
            if (!brief.some((part) => k.includes(part))) delete kinds[k]
        const taken = Object.fromEntries(Object.keys(kinds).map((k) => [k, []]))
        for (let r = 0; r < rounds; r++)
          for (const [k, kind] of Object.entries(kinds)) taken[k].push(run(kind))
        return Object.fromEntries(
          Object.entries(taken).map(([k, list]) => {
            const all = list.map((v) => v[1])
            return [
              k,
              {
                ms: +median(all.slice()).toFixed(1),
                least: +Math.min(...all).toFixed(1),
                most: +Math.max(...all).toFixed(1),
                'before the card': +median(list.map((v) => v[0])).toFixed(1),
              },
            ]
          }),
        )
      },
      {
        pose,
        pixels: gpu ? 2400000 : 200000,
        frames: gpu ? 6 : 1,
        rounds: gpu ? (args.some((a) => a.startsWith('--kinds=')) ? 9 : 5) : 1,
        byPart: args.includes('--parts'),
        brief: args
          .find((a) => a.startsWith('--kinds='))
          ?.slice(8)
          .split(','),
      },
    )
    console.log(name, await page.evaluate(() => 'shaders with each part: ' + window.pixelFound))
    console.table(rows)
  }
} finally {
  await browser.close()
  await server.close()
}
