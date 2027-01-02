// Runs in the page before all else (addInitScript). Notes for every way of drawing when the card was asked for it and
// when it was there. Changes nothing. Afterwards: await page.evaluate(() => JSON.stringify(waysTimes)) into a file,
// then: node times-told.mjs <file>
;(() => {
  const letters = new WeakMap(), list = (window.waysTimes = []), P = GPUDevice.prototype
  const mod = P.createShaderModule
  P.createShaderModule = function (what) {
    const made = mod.call(this, what)
    letters.set(made, what.code.length)
    return made
  }
  const note = (what, once) => {
    const one = {
      vertex: letters.get(what.vertex.module) ?? 0,
      fragment: what.fragment ? (letters.get(what.fragment.module) ?? 0) : 0,
      format: what.fragment?.targets?.[0]?.format ?? 'depth',
      samples: what.multisample?.count ?? 1,
      once, from: performance.now(), to: 0,
    }
    list.push(one)
    return one
  }
  const later = P.createRenderPipelineAsync, now = P.createRenderPipeline
  P.createRenderPipelineAsync = function (what) {
    const one = note(what, false), made = later.call(this, what)
    const ends = () => void (one.to = performance.now())
    made.then(ends, ends)
    return made
  }
  P.createRenderPipeline = function (what) {
    const one = note(what, true), made = now.call(this, what)
    one.to = performance.now()
    return made
  }
})()
