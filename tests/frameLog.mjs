// Says what each frame sends to the card, so that a check that runs out of time in
// software shows which frame took it: draws, triangles, shaders built and bytes sent.
export async function frameLog(page) {
  const start = Date.now()
  const at = () => ((Date.now() - start) / 1000).toFixed(0).padStart(4) + ' s'
  page.on('console', (m) => m.text().startsWith('frame ') && console.log(at(), m.text()))
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    let f
    const reset = () => (f = { draws: 0, triangles: 0, shaders: 0, bytes: 0, sizes: {}, size: f?.size })
    reset()
    const add = (count, copies = 1) => {
      f.draws++
      f.triangles += (count / 3) * copies
      f.sizes[f.size] = (f.sizes[f.size] ?? 0) + (count / 3) * copies
    }
    const watch = (o, name, see) => {
      const real = o[name]
      o[name] = function (...a) {
        see(a)
        return real.apply(this, a)
      }
    }
    watch(gl, 'drawElements', (a) => add(a[1]))
    watch(gl, 'drawArrays', (a) => add(a[2]))
    watch(gl, 'drawElementsInstanced', (a) => add(a[1], a[4]))
    watch(gl, 'drawArraysInstanced', (a) => add(a[2], a[3]))
    watch(gl, 'viewport', (a) => (f.size = a[2] + 'x' + a[3]))
    watch(gl, 'linkProgram', () => f.shaders++)
    watch(gl, 'bufferData', (a) => (f.bytes += typeof a[1] === 'number' ? 0 : (a[1]?.byteLength ?? 0)))
    watch(gl, 'bufferSubData', (a) => (f.bytes += a[2]?.byteLength ?? 0))
    const extension = gl.getExtension
    gl.getExtension = function (name) {
      const e = extension.call(this, name)
      if (e && name === 'WEBGL_multi_draw' && !e.watched) {
        e.watched = true
        const sum = (a, n) => {
          let count = 0
          for (let i = 0; i < n; i++) count += a[1][a[2] + i]
          return count
        }
        watch(e, 'multiDrawElementsWEBGL', (a) => add(sum(a, a[6])))
      }
      return e
    }
    let last = performance.now()
    const tick = () => {
      if (f.draws) {
        const now = performance.now()
        const large = Object.entries(f.sizes)
          .filter(([, n]) => n > 1e6)
          .map(([size, n]) => size + ': ' + (n / 1e6).toFixed(0))
        console.log(
          `frame ${Math.round(now - last)} ms, ${f.draws} draws, ${(f.triangles / 1e6).toFixed(1)} M triangles, ${f.shaders} shaders, ${(f.bytes / 1e6).toFixed(0)} MB (${large.join(', ')})`,
        )
      }
      last = performance.now()
      reset()
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
}
