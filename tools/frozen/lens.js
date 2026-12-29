// Finds in a record of rec.js every number that hangs on the visitor's eye, by the names the shaders
// give them, and says what each is for another eye. No list of draws is needed for that.
window.lensOf = (F, bytesAt) => {
  // ---- where a name lies in a block of numbers
  const texts = new Map()
  const structsOf = (code) => {
    if (texts.has(code)) return texts.get(code)
    const all = new Map()
    for (const m of code.matchAll(/struct\s+(\w+)\s*\{([^}]*)\}/g)) {
      const fields = []
      let depth = 0, part = '', parts = []
      for (const c of m[2]) { if (c === '<') depth++; if (c === '>') depth--; if (c === ',' && !depth) { parts.push(part); part = '' } else part += c }
      parts.push(part)
      for (const p of parts) { const x = /(?:@\w+(?:\([^)]*\))?\s*)*(\w+)\s*:\s*([\s\S]+)/.exec(p.trim()); if (x) fields.push([x[1], x[2].replaceAll(/\s/g, '')]) }
      all.set(m[1], fields)
    }
    const vars = [...code.matchAll(/@group\((\d+)\)\s*@binding\((\d+)\)\s*var<uniform>\s*(\w+)\s*:\s*([^;]+);/g)].map(([, g, b, name, type]) => ({ g: +g, b: +b, name, type: type.replaceAll(/\s/g, '') }))
    const consts = new Map([...code.matchAll(/const\s+(\w+)[^=]*=\s*(\d+)u?;/g)].map(([, k, v]) => [k, +v]))
    const out = { all, vars, consts }
    texts.set(code, out)
    return out
  }
  const up = (x, a) => Math.ceil(x / a) * a
  function room(type, S) {
    let m
    if (/^(f32|i32|u32)$/.test(type)) return { size: 4, align: 4 }
    if ((m = /^vec(\d)(?:<\w+>|[fiu])$/.exec(type))) return { size: 4 * m[1], align: +m[1] === 2 ? 8 : 16 }
    if ((m = /^mat(\d)x(\d)(?:<\w+>|f)$/.exec(type))) { const a = +m[2] === 2 ? 8 : 16; return { size: m[1] * a, align: a } }
    if ((m = /^array<(.*),(\w+)>$/.exec(type))) { const e = room(m[1], S), n = +m[2] || S.consts.get(m[2]) || parseInt(m[2]); const stride = up(e.size, e.align); return { size: stride * n, align: e.align, stride, n, of: m[1] } }
    const fields = S.all.get(type)
    if (!fields) throw Error('type ' + type)
    let at = 0, align = 4
    const list = []
    for (const [name, t] of fields) { const r = room(t, S); at = up(at, r.align); list.push([name, t, at]); at += r.size; align = Math.max(align, r.align) }
    return { size: up(at, align), align, list }
  }
  const flat = new Map()
  function fieldsOf(type, S, code) {
    const key = type + code.length + code.slice(0, 200)
    const own = (flat.get(code) ?? flat.set(code, new Map()).get(code))
    if (own.has(type)) return own.get(type)
    const out = []
    const go = (t, at, name) => {
      const r = room(t, S)
      if (r.list) for (const [n, u, o] of r.list) go(u, at + o, name ? name + '.' + n : n)
      else if (r.of && !/^vec4/.test(r.of)) for (let i = 0; i < r.n; i++) go(r.of, at + i * r.stride, name + '[]')
      else out.push({ name, type: t, at, size: r.size })
    }
    go(type, 0, '')
    own.set(type, out)
    return out
  }
  // ---- which numbers each draw reads, picture by picture
  const O = F.objects
  const dynamic = (id) => { const l = O[id]; return l?.kind === 'BindGroupLayout' ? [...l.args[0].entries].filter((e) => e.buffer?.hasDynamicOffset).sort((a, b) => a.binding - b.binding).map((e) => e.binding) : [] }
  const modulesOf = (p) => { const a = O[p].args[0]; return [a.vertex, a.fragment, a.compute].filter(Boolean).map((s) => O[s.module.$].args[0].code) }
  const dynOf = new Map(), modOf = new Map()
  /** Every block of numbers that is read: the buffer, where in it, its names, and before which step it was written. */
  function blocks(frame) {
    const out = new Map()
    F.frames[frame].forEach(([k, a], step) => {
      if (k !== 'submit') return
      const go = (cmds, state) => {
        for (const [name, args, inner] of cmds) {
          if (inner) { go(inner, { groups: [] }); continue }
          if (name === 'setPipeline') state.pipeline = args[0].$
          else if (name === 'setBindGroup') state.groups[args[0]] = args[1] && [args[1].$, args[2] ?? []]
          else if (name === 'executeBundles') for (const b of args[0]) go(O[b.$].cmds, { groups: [] })
          else if (/^(draw|dispatch)/.test(name)) {
            const p = state.pipeline
            if (!modOf.has(p)) modOf.set(p, modulesOf(p))
            for (const code of modOf.get(p)) {
              const S = structsOf(code)
              for (const { g, b, type } of S.vars) {
                const held = state.groups[g]
                if (!held) continue
                const d = O[held[0]].args[0]
                const e = d.entries.find((x) => x.binding === b)
                const res = e?.resource
                const buffer = res?.buffer?.$ ?? (O[res?.$]?.kind === 'buffer' ? res.$ : undefined)
                if (!buffer) continue
                if (!dynOf.has(d.layout.$)) dynOf.set(d.layout.$, dynamic(d.layout.$))
                const n = dynOf.get(d.layout.$).indexOf(b)
                const at = (res.offset ?? 0) + (n < 0 ? 0 : (held[1][n] ?? 0))
                const key = [step, buffer, at, type, code.length].join()
                if (!out.has(key)) out.set(key, { step, buffer, at, fields: fieldsOf(type, S, code), draws: 0, name })
                out.get(key).draws++
              }
            }
          }
        }
      }
      for (const id of a) go(O[id].cmds, { groups: [] })
    })
    return [...out.values()]
  }
  /** Where the bytes of a place come from: a write before that step in this picture, or what was there. */
  const frameWrites = (frame) => { const w = new Map(); F.frames[frame].forEach(([k, a], step) => { if (k === 'writeBuffer') (w.get(a[0].$) ?? w.set(a[0].$, []).get(a[0].$)).push({ step, at: a[1], d: a[2].d, size: F.at[a[2].d][1] }) }); return w }
  function source(writes, buffer, at, step) {
    let found
    for (const w of writes.get(buffer) ?? []) if (w.step < step && at >= w.at && at < w.at + w.size) found = w
    return found
  }
  // ---- small sums with matrices, columns first
  const mul = (a, b) => { const o = new Float64Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[4 * c + r] += a[4 * k + r] * b[4 * c + k]; return o }
  const inv = (m) => {
    const a = [0, 1, 2, 3].map((r) => [m[r], m[4 + r], m[8 + r], m[12 + r], +(r === 0), +(r === 1), +(r === 2), +(r === 3)])
    for (let c = 0; c < 4; c++) { let p = c; for (let r = c; r < 4; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r; [a[c], a[p]] = [a[p], a[c]]; const d = a[c][c]; for (let k = 0; k < 8; k++) a[c][k] /= d; for (let r = 0; r < 4; r++) if (r !== c) { const f = a[r][c]; for (let k = 0; k < 8; k++) a[r][k] -= f * a[c][k] } }
    const o = new Float64Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[4 * c + r] = a[r][4 + c]; return o
  }
  const near = (a, b, e = 2e-4) => { for (let i = 0; i < b.length; i++) if (!(Math.abs(a[i] - b[i]) <= e * Math.max(1, Math.abs(b[i])))) return false; return true }
  const sidesOf = (m) => [[-1, 0], [1, 0], [1, 1], [-1, 1], [-1, 2], [1, 2]].map(([s, i]) => { const p = [0, 1, 2, 3].map((c) => m[4 * c + 3] + s * m[4 * c + i]); const l = Math.hypot(p[0], p[1], p[2]); return p.map((x) => x / l) })
  const eyeOf = (V, P) => { const W = inv(V), PV = mul(P, V); return { V, P, W, PV, iP: inv(P), iPV: inv(PV), E: [W[12], W[13], W[14]] } }
  const read = (bytes, type) => {
    const m = /^mat(\d)x(\d)/.exec(type), f = new Float32Array(bytes.slice(0, bytes.length & ~3).buffer)
    if (m && +m[2] === 3) { const o = []; for (let c = 0; c < +m[1]; c++) o.push(f[4 * c], f[4 * c + 1], f[4 * c + 2]); return o }
    return [...f]
  }
  function valuesOf(frame) {
    const writes = frameWrites(frame), all = blocks(frame)
    const got = []
    for (const b of all)
      for (const f of b.fields) {
        const at = b.at + f.at, w = source(writes, b.buffer, at, b.step)
        const bytes = w ? bytesAt.data(w.d, at - w.at, f.size) : bytesAt.held(b.buffer, at, f.size)
        if (bytes) got.push({ ...f, at, buffer: b.buffer, write: w, draws: b.draws, step: b.step, block: b, value: read(bytes, f.type) })
      }
    return got
  }
  const last = F.frames.length - 1
  const now = valuesOf(last)
  // The visitor's eye is the one that most draws see with.
  const votes = new Map()
  for (const b of new Set(now.map((v) => v.block))) {
    const of = (n) => now.find((v) => v.block === b && v.name === n)
    const V = of('viewMatrix'), P = of('projectionMatrix')
    if (!V || !P || P.value[11] !== -1) continue
    const k = V.value.join() + '|' + P.value.join()
    const one = votes.get(k) ?? { n: 0, V: V.value, P: P.value }
    one.n += b.draws
    votes.set(k, one)
  }
  const [first] = [...votes.values()].sort((a, b) => b.n - a.n)
  const eye = eyeOf(first.V, first.P)
  // What each number is for another eye.
  const ways = {
    view: { is: (v) => near(v, eye.V), new: (e) => e.V },
    projection: { is: (v) => near(v, eye.P), new: (e) => e.P },
    clip: { is: (v) => near(v, eye.PV), new: (e) => e.PV },
    world: { is: (v) => near(v, eye.W), new: (e) => e.W },
    fromProjection: { is: (v) => near(v, eye.iP), new: (e) => e.iP },
    fromClip: { is: (v) => near(v, eye.iPV), new: (e) => e.iPV },
  }
  const patches = [], unknown = new Map()
  const blockEye = new Map()
  for (const v of now) if (v.name === 'viewMatrix') blockEye.set(v.block, near(v.value, eye.V))
  const eyes = (v) => blockEye.get(v.block) ?? now.some((o) => o.block === v.block && o.name === 'projectionMatrix' && near(o.value, eye.P))
  const turn = (e) => { const R = mul(e.V, eye.W); return R }
  const old = valuesOf(Math.max(0, last - 1))
  const before = new Map(old.map((v) => [v.block.at - v.block.at + v.name + '|' + v.type + '|' + v.value.length, 1]))
  for (const v of now) {
    const isMat4 = /^mat4x4/.test(v.type), leaf = v.name.split('.').at(-1)
    let how
    if (v.name === 'past') { if (v.value.some((x) => x)) how = (e, before) => (before ?? e).V }
    else if (isMat4) { for (const k in ways) if (ways[k].is(v.value)) { how = ways[k].new; break }
      if (!how && leaf === 'modelViewMatrix' && eyes(v)) how = (e) => mul(turn(e), v.value) }
    else if (/^mat3x3/.test(v.type) && leaf === 'normalMatrix' && eyes(v)) how = (e) => { const R = turn(e), o = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o.push(R[r] * v.value[3 * c] + R[4 + r] * v.value[3 * c + 1] + R[8 + r] * v.value[3 * c + 2]); return o }
    else if (/^vec3/.test(v.type) && near(v.value, eye.E, 1e-5) && Math.hypot(...eye.E) > 0.01) how = (e) => e.E
    else if (/^vec[34]/.test(v.type) && (leaf === 'direction' || leaf === 'sun') && eyes(v) | (leaf === 'sun')) how = (e) => { const R = turn(e), [x, y, z, w] = v.value; const o = [0, 1, 2].map((r) => R[r] * x + R[4 + r] * y + R[8 + r] * z); return w === undefined ? o : [...o, w] }
    else if (v.name === 'sides' && near(v.value.slice(0, 16), sidesOf(eye.PV).flat().slice(0, 16), 2e-3)) how = (e) => sidesOf(e.PV).flat()
    if (how) patches.push({ ...v, how, of: leaf })
  }
  // Names whose values went another way between two pictures, and that nothing above explains.
  const sum = (list) => { const m = new Map(); for (const v of list) { const k = v.name + ' ' + v.type; (m.get(k) ?? m.set(k, new Set()).get(k)).add(v.value.map((x) => x.toPrecision(5)).join()) } return m }
  const a = sum(old), known = new Set(patches.map((p) => p.name + ' ' + p.type))
  for (const [k, set] of sum(now)) { let fresh = 0; for (const x of set) if (!a.get(k)?.has(x)) fresh++; if (fresh) unknown.set(k, (known.has(k) ? 'known, ' : 'NOT KNOWN, ') + fresh + ' of ' + set.size) }
  return { eye, patches, unknown, now, eyeOf, mul, inv, blocks: now.length, write: (type, value) => {
    const m = /^mat(\d)x(\d)/.exec(type)
    if (m && +m[2] === 3) { const o = new Float32Array(4 * +m[1]); for (let c = 0; c < +m[1]; c++) for (let r = 0; r < 3; r++) o[4 * c + r] = value[3 * c + r]; return o }
    return Float32Array.from(value)
  } }
}
