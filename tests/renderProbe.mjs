// Installed by Playwright. Poll after submission so the test never forces a
// GPU flush or waits for query completion inside the measured frame.
export function installProbe(options = 'passes') {
  const mode = typeof options === 'string' ? options : options.mode
  const whole = mode === 'whole'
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
  function beginQuery() {
    query = gl.createQuery()
    gl.beginQuery(ext.TIME_ELAPSED_EXT, query)
  }
  function endQuery(label) {
    gl.endQuery(ext.TIME_ELAPSED_EXT)
    pending.push({ frame: current, stage: label, query })
    query = undefined
  }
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
    walkPixels: options.walkPixels,
    frame(view) {
      collect()
      current = { time: performance.now(), cpu: {}, gpu: {}, riverSubmitted: false }
      if (options.capturePose) current.pose = [view.x, view.z, view.yaw]
      if (whole && gl) beginQuery()
    },
    begin(label, context) {
      stage = label
      if (current && label === 'river') current.riverSubmitted = true
      // In an isolation run, keep CPU timing for every stage but open
      // a GPU query only at the selected label (or never for 'none').
      if (context && (whole || mode === 'passes' || mode === label)) {
        if (!gl) {
          gl = context
          ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
          if (!ext) throw Error('Profiling requires WebGL2 timer queries')
        }
        // The first frame supplies its context at the first GPU stage.
        // A whole-frame query stays open across all later stages.
        if (current && !query) beginQuery()
      }
      start = performance.now()
    },
    end() {
      const duration = performance.now() - start
      if (!whole && query) endQuery(stage)
      if (current) current.cpu[stage] = duration
      else startup[stage] = duration
    },
    present(calls, triangles) {
      if (whole && query) endQuery('frame')
      frames.push({ ...current, calls, triangles, submit: performance.now() - current.time })
    },
    read() {
      collect()
      return { frames, startup, disjoint, pending: pending.length }
    },
  }
}

// Serialized by page.evaluate. On the river the camera is already moving
// after its warm-up. Both routes end on the actual release of the walk key.
export function measureInput(moving = false) {
  const gl = document.getElementById('view').getContext('webgl2')
  if (moving) window.walkStart = performance.now()
  else
    window.addEventListener(
      'keydown',
      () => {
        window.walkStart = performance.now()
      },
      { once: true },
    )
  window.addEventListener(
    'keyup',
    () => {
      window.walkEnd = performance.now()
      // Flush only once, after submission. Observed completion includes
      // browser scheduling and polling delay, without blocking the GPU.
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      if (!fence) throw Error('Unable to create the walk completion fence')
      gl.flush()
      function poll() {
        const status = gl.clientWaitSync(fence, 0, 0)
        if (status === gl.TIMEOUT_EXPIRED) {
          setTimeout(poll, 1)
          return
        }
        gl.deleteSync(fence)
        if (status === gl.WAIT_FAILED) throw Error('Walk completion fence failed')
        window.walkCompleted = performance.now()
      }
      setTimeout(poll, 1)
    },
    { once: true },
  )
}
