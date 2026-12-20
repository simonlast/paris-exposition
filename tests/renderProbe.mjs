// Installed by Playwright. Poll after submission so the test never forces a
// GPU flush or waits for query completion inside the measured frame.
export function installProbe() {
  const frames = [],
    startup = {},
    pending = []
  let current,
    stage,
    start,
    gl,
    ext,
    query,
    disjoint = false
  function collect() {
    if (!gl || !ext) return
    if (gl.getParameter(ext.GPU_DISJOINT_EXT)) disjoint = true
    while (pending.length && gl.getQueryParameter(pending[0].query, gl.QUERY_RESULT_AVAILABLE)) {
      const { frame, stage, query } = pending.shift()
      frame.gpu[stage] = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6
      gl.deleteQuery(query)
    }
  }
  window.renderProbe = {
    frame() {
      collect()
      current = { time: performance.now(), cpu: {}, gpu: {} }
    },
    begin(label, context) {
      stage = label
      if (context) {
        if (!gl) {
          gl = context
          ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
          if (!ext) throw Error('Component profiling requires WebGL2 timer queries')
        }
        query = gl.createQuery()
        gl.beginQuery(ext.TIME_ELAPSED_EXT, query)
      }
      start = performance.now()
    },
    end() {
      const duration = performance.now() - start
      if (query) {
        gl.endQuery(ext.TIME_ELAPSED_EXT)
        pending.push({ frame: current, stage, query })
        query = undefined
      }
      if (current) current.cpu[stage] = duration
      else startup[stage] = duration
    },
    present(calls, triangles) {
      frames.push({ ...current, calls, triangles, submit: performance.now() - current.time })
    },
    read() {
      collect()
      return { frames, startup, disjoint, pending: pending.length }
    },
  }
}
