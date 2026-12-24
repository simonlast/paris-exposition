// What a frame draws, by object: for each camera the triangles, the draws and the names
// that take most. For a page with the scene open, see tools/proof. The names come from
// the parts of a joined object. Run it on a view that has settled.
export async function census(draw, view, { most = 25, time = 1e5 } = {}) {
  const probe = window.renderProbe
  const { joined } = probe
  // Some groups are out of the scene, such as those of a place still on its way.
  let scene = joined.groups.find(({ mesh }) => mesh.parent).mesh
  while (scene.parent) scene = scene.parent
  let renderer
  const { onAfterRender } = scene
  scene.onAfterRender = (r) => void (renderer = r)
  draw(view, time)
  scene.onAfterRender = onAfterRender
  await probe.over?.idle?.()

  const groups = new Map(joined.groups.map((g) => [g.mesh, g]))
  const nameOf = (o) => {
    const group = groups.get(o)
    if (!group) return o.name || o.parent?.name || o.type
    const names = new Map()
    for (const { mesh, steps } of group.items) {
      let own = mesh
      while (own && !own.name) own = own.parent
      const name = own?.name || mesh.geometry.name || '?'
      names.set(name, (names.get(name) ?? 0) + (steps?.length ?? 1))
    }
    const top = [...names].sort((a, b) => b[1] - a[1]).slice(0, 3)
    return `${group.number === undefined ? 'joined' : 'card'} ${o.material.name || ''} [${top.map(([n, c]) => `${n} ${c}`).join(', ')}]`
  }
  const cameras = new Map()
  const { info, renderBufferDirect } = renderer
  const { autoReset } = info
  let last
  const close = () => {
    if (!last) return
    const { camera, name } = last
    let rows = cameras.get(camera)
    if (!rows) cameras.set(camera, (rows = new Map()))
    const row = rows.get(name) ?? { triangles: 0, draws: 0 }
    row.triangles += info.render.triangles - last.triangles
    row.draws += info.render.calls - last.calls
    rows.set(name, row)
    last = undefined
  }
  info.autoReset = false
  const { anew } = probe
  probe.anew = true
  renderer.renderBufferDirect = (camera, ...rest) => {
    close()
    const { triangles, calls } = info.render
    last = { camera, name: nameOf(rest[3]), triangles, calls }
    renderBufferDirect.call(renderer, camera, ...rest)
  }
  try {
    draw({ ...view, x: view.x + 0.01 }, time + 33)
    close()
  } finally {
    renderer.renderBufferDirect = renderBufferDirect
    info.autoReset = autoReset
    probe.anew = anew
  }
  await probe.over?.idle?.()
  return [...cameras].map(([camera, rows]) => {
    const all = [...rows].map(([name, row]) => ({ name, ...row }))
    const sum = (key) => all.reduce((n, row) => n + row[key], 0)
    return {
      camera: `${camera.type} layers ${camera.layers.mask}`,
      triangles: Math.round(sum('triangles')),
      draws: sum('draws'),
      rows: all
        .sort((a, b) => b.triangles - a.triangles)
        .slice(0, most)
        .map(({ name, triangles, draws }) => `${Math.round(triangles)} in ${draws}: ${name}`),
    }
  })
}
