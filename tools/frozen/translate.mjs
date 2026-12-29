// What does translating the entrance's programs cost on a first visit, and what would make it less?
//   node translate.mjs --frame=FOLDER_WITH/frame.json [--rounds=2] [--soft] [--only=all,light]
// Makes only the ways to draw of the last picture of a record, with nothing else on the page, in a new browser each time.
// A number of its own goes into every program, so that macOS has never seen it.
import { createRequire } from 'node:module'
import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { merge } from './merge.mjs'
const { chromium } = await import('playwright').catch(() => createRequire('/tmp/w/steps/package.json')('playwright'))
const option = (n, or) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? or
const soft = process.argv.includes('--soft'), rounds = +option('rounds', 2)
const F = JSON.parse(readFileSync(option('frame'))), O = F.objects
// ---- the ways to draw of the last picture
const used = new Map()
const walk = (cmds) => { let p; for (const [n, a, inner] of cmds) { if (n === 'setPipeline') p = a[0].$; else if (n === 'executeBundles') for (const b of a[0]) walk(O[b.$].cmds); else if (/^(draw|dispatch)/.test(n)) used.set(p, (used.get(p) ?? 0) + 1); if (inner) walk(inner) } }
for (const [k, a] of F.frames.at(-1)) if (k === 'submit') for (const id of a) walk(O[id].cmds)
const pipes = [...used.keys()], textOf = (s) => O[s.module.$].args[0].code
const split = (code) => { const out = new Map(); for (const m of code.matchAll(/^fn (\w+)/gm)) out.set(m[1], code.slice(m.index, code.indexOf('\n}', m.index) + 2)); return out }
// Functions that stand word for word in at least 40 of the programs that paint: light, shade, air.
const fragments = new Set(pipes.map((p) => O[p].args[0].fragment).filter(Boolean).map((s) => s.module.$))
const often = new Map()
for (const id of fragments) for (const [n] of split(O[id].args[0].code)) { const b = n.replace(/_\d+$/, ''); often.set(b, (often.get(b) ?? 0) + 1) }
const shared = new Set([...often].filter(([n, k]) => k >= 40 && !/^(joined_)?main/.test(n)).map(([n]) => n))
const light = /^(roomHolds|sunShadow|indirectLight|stairLine|throughAir|siteLight|softLight|bandLight|RE_|inRoom|sunRing|sunSame|deckFraction|BRDF_|throughGlass|shadeFraction|inMist|roomNear|computeMulti|getIBL|basinSegment|pixelRun|hazeDepth|horizonLight|plainBounce|getShadow|V_GGX|deckSpace|alongMap|roomStreet|getHemi|veilLight|EnvironmentBRDF)/
const names = { rooms: /^(roomHolds|roomStreet)/, sun: /^(sunShadow|stairLine|sunRing|sunSame|getShadow)/, bounce: /^indirectLight/, air: /^(throughAir|hazeDepth|inMist|deckFraction|shadeFraction|deckSpace|basinSegment|veilLight)/, light }
const empty = (code, what) => { for (const [n, t] of split(code)) if (what.test(n)) { const r = /\)\s*->\s*([^{]+?)\s*\{/.exec(t)?.[1]; const head = t.slice(0, t.indexOf('{\n') + 2); code = code.replace(t, () => head + (r ? `    return ${r}();\n}` : '}')) } return code }
/** Only the finish itself: ends where the light begins and hands out what the surface is, as one sum here so that nothing falls away. */
const headOnly = (code) => {
  const all = split(code), main = [...all].find(([n]) => n.startsWith('joined_main'))
  if (!main) return code
  const [, t] = main, s = t.indexOf('softGot_n0 = '), g = t.indexOf('geometryPosition_n0 = '), i = s > 0 && s < g ? s : g
  if (i < 0 || !/specularColor/.test(code)) return code
  const has = (v) => new RegExp(`var ${v}:`).test(t), at = t.lastIndexOf('\n', i)
  const soft = '', flat = has('nonPerturbedNormal_n0') ? ' + nonPerturbedNormal_n0' : ''
  const F90 = /specularF90_?/.exec(code)?.[0]
  code = code.replace(t, () => t.slice(0, at) + `\n    pc_fragColor = vec4<f32>(normal_n0${flat}${soft} + diffuseColor_n0.xyz + totalEmissiveRadiance_n0 + ${/var<private> eyeOffset/.test(code) ? 'eyeOffset' : 'vViewPosition'} + material_n0.specularColor, material_n0.roughness${F90 ? ' + material_n0.' + F90 : ''});\n    return;\n}`)
  for (let gone = true; gone; ) { gone = false; for (const [n, body] of split(code)) if (n !== 'main' && code.split(n + '(').length === 2) { code = code.replace(body, ''); gone = true } }
  return code
}
const salted = (code, salt) => {
  const m = /@(vertex|fragment)\s*\nfn main\(([^]*?)\) -> ([^{]+?) \{\n/.exec(code)
  if (!m) return code
  const x = /(\w+): (vec\d<f32>|f32|u32)/.exec(m[2])
  if (!x) return code
  const v = x[2] === 'u32' ? `${x[1]} == ${4e9 + salt}u` : `${x[1]}${x[2] === 'f32' ? '' : '.x'} == ${-123456 - salt}f`
  const type = m[3].replace(/@\w+(\([^)]*\))?\s*/g, '').trim()
  return code.slice(0, m.index + m[0].length) + `    if (${v}) { ${m[1] === 'fragment' ? 'discard' : `return ${type}()`}; }\n` + code.slice(m.index + m[0].length)
}
const paints = (p) => (O[p].args[0].fragment?.targets ?? []).some((t) => t?.format === 'rg11b10ufloat') && textOf(O[p].args[0].fragment).length > 30000
const bodies = new Map()
/** The finishes in so many programs, each with the light once, and all that is not a finish as it is. */
function joinedJob(kind, salt) {
  const into = +/\d+/.exec(kind)[0], list = pipes.filter(paints), can = [], others = []
  const physical = (p) => { const c = textOf(O[p].args[0].fragment); return headOnly(c) !== c && /fn main\([^]*?\) -> @location\(0\) vec4<f32> \{/.test(c) }
  const seen = new Map()
  for (const p of list) if (physical(p)) { const id = O[p].args[0].fragment.module.$; if (!seen.has(id)) { seen.set(id, p); can.push(p) } } else others.push(p)
  can.sort((a, b) => headOnly(textOf(O[b].args[0].fragment)).length - headOnly(textOf(O[a].args[0].fragment)).length)
  // The longest go to whichever has least, so that all are about as long.
  const groups = Array.from({ length: into }, () => ({ kB: 0, of: [] }))
  for (const p of can) { const g = groups.sort((a, b) => a.kB - b.kB)[0]; g.of.push(p); g.kB += headOnly(textOf(O[p].args[0].fragment)).length / 1000 }
  const light = [...can].sort((a, b) => textOf(O[a].args[0].fragment).length - textOf(O[b].args[0].fragment).length).at(can.length >> 1)
  const texts = groups.map(({ of }) => merge(of.map((p) => headOnly(textOf(O[p].args[0].fragment))), textOf(O[light].args[0].fragment), [...of, light].map((p) => O[p].args[0].fragment.constants), soft ? 11 : 99))
  if (!joinedJob.said?.has(kind)) { (joinedJob.said ??= new Set()).add(kind); console.log(`${can.length} finishes in ${into} programs, ${others.length} others as they are; kB ${texts.map((t) => (t.code.length / 1000) | 0)}; pictures ${texts.map((t) => t.pictures)}; varyings ${texts.map((t) => t.varyings)}`) }
  const rest = kind.startsWith('only') ? [] : [...pipes.filter((p) => !paints(p)), ...others]
  const base = JSON.parse(job('all', salt, rest))
  return JSON.stringify({ ...base, merged: texts.map((t) => t.code.replace('  var o = vec4<f32>();', `  var o = vec4<f32>();\n  if (i.p.x == ${-123456 - salt}f) { discard; }`)) })
}
/** What to make: the text of each module, and the ways to draw. */
function job(kind, salt, these) {
  if (/join/.test(kind)) return joinedJob(kind, salt)
  const bySize = pipes.filter(paints).sort((a, b) => textOf(O[a].args[0].fragment).length - textOf(O[b].args[0].fragment).length)
  const list = these ? these : /^each/.test(kind) ? bySize.filter((_, i) => i % 6 === 0) : kind === 'one' ? pipes.filter(paints).sort((a, b) => used.get(b) - used.get(a)).slice(0, 1) : kind === 'outlines' ? pipes.filter((p) => !paints(p)) : kind === 'paint' ? pipes.filter(paints) : pipes
  const heads = /heads/.test(kind), whole = kind === 'heads' && O[pipes.filter(paints).sort((a, b) => textOf(O[a].args[0].fragment).length - textOf(O[b].args[0].fragment).length)[60]].args[0].fragment.module.$
  const what = /light/.test(kind) ? names.light : names[kind], modules = {}, need = {}
  const plain = (v) => { if (v && typeof v === 'object') { if ('$' in v) see(v.$); else Object.values(v).forEach(plain) } }
  const see = (id) => {
    if (need[id]) return
    const e = O[id]
    need[id] = { kind: e.kind, how: e.how, by: e.by, args: e.args }
    if (e.kind === 'ShaderModule') need[id].args = [{ code: salted(what ? empty(e.args[0].code, what) : heads && id !== whole ? headOnly(e.args[0].code) : e.args[0].code, salt) }]
    else (e.args ?? []).forEach(plain)
    if (e.by) see(e.by)
  }
  list.forEach(see)
  return JSON.stringify({ need, list, limits: F.limits, features: F.features, beside: kind === 'four' ? 4 : /^each/.test(kind) ? 1 : 1e9 })
}
const server = createServer((q, a) => { const b = bodies.get(q.url); if (b) return a.end(b); a.setHeader('Content-Type', 'text/html'); a.end('<p>') })
await new Promise((d) => server.listen(0, '127.0.0.1', d))
const base = `http://127.0.0.1:${server.address().port}`
const local = '/opt/pw-browsers/chromium'
const how = { ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }), args: soft ? ['--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--no-sandbox'] : ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] }
let salt = Math.floor(Math.random() * 1e6)
async function time(kind, own = ++salt) {
  const text = job(kind, own)
  bodies.set('/job', text)
  const browser = await chromium.launch(how), page = await browser.newPage()
  page.setDefaultTimeout(600000)
  await page.goto(base)
  const r = await page.evaluate(async (soft) => {
    const { need, list, limits: L, features, beside, merged = [] } = await (await fetch('/job')).json()
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }), limits = {}
    for (const k in L) if (adapter.limits[k] !== undefined && !/Subgroup/i.test(k)) limits[k] = soft ? (/^min/.test(k) ? Math.max : Math.min)(L[k], adapter.limits[k]) : L[k]
    const d = await adapter.requestDevice({ requiredFeatures: features.filter((f) => adapter.features.has(f)), requiredLimits: limits })
    const errors = []
    d.addEventListener('uncapturederror', (e) => errors.push(e.error.message.slice(0, 300)))
    const O = new Map()
    const live = (v) => { if (v === null || typeof v !== 'object') return v; if ('$' in v) return get(v.$); if (Array.isArray(v)) return v.map(live); const o = {}; for (const k in v) o[k] = live(v[k]); return o }
    const get = (id) => { if (O.has(id)) return O.get(id); const e = need[id], o = (e.by ? get(e.by) : d)[e.how](...(e.args ?? []).map(live)); O.set(id, o); return o }
    const s = performance.now(), each = [], left = [...merged.map((code) => ({ code })), ...list]
    const work = async () => { for (let id; (id = left.shift()) !== undefined; ) { const e = need[id]; try { if (id.code) { const module = d.createShaderModule({ code: id.code }); await d.createRenderPipelineAsync({ layout: 'auto', vertex: { module, entryPoint: 'placed' }, fragment: { module, entryPoint: 'painted', targets: [{ format: 'rg11b10ufloat' }] }, primitive: { cullMode: 'back' }, multisample: { count: 4 }, depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'greater-equal' } }) } else await d[e.how + 'Async'](...e.args.map(live)) } catch (x) { errors.push(String(x.message).slice(0, 300)) } each.push(performance.now() - s) } }
    await Promise.all(Array.from({ length: Math.min(beside, left.length) }, work))
    return { each, errors }
  }, soft)
  await browser.close()
  const n = r.each.length, at = (q) => (r.each[Math.min(n - 1, Math.floor(q * n))] / 1000).toFixed(2)
  console.log(`${kind.padEnd(9)} ${String(n).padStart(3)} ways, ${(text.length / 1e6).toFixed(1).padStart(5)} MB text: all after ${at(1)} s, half ${at(0.5)}, a tenth ${at(0.1)}${r.errors.length ? '  ERRORS ' + r.errors.length + ' ' + r.errors[0] : ''}`)
  if (/^each/.test(kind)) { const j = JSON.parse(text); console.log('   kB of text and s, one after another:', j.list.map((p, i) => `${(j.need[j.need[p].args[0].fragment.module.$].args[0].code.length / 1000) | 0}: ${((r.each[i] - (r.each[i - 1] ?? 0)) / 1000).toFixed(2)}`).join(', ')) }
  return own
}
console.log('programs that paint:', pipes.filter(paints).length, 'of', pipes.length, 'ways to draw; functions in 40 or more of them:', shared.size)
const kinds = option('only')?.split(',') ?? ['all', 'outlines', 'paint', 'rooms', 'sun', 'bounce', 'air', 'light', 'heads', 'joined8', 'joined16', 'four', 'one']
for (let i = 0; i < rounds; i++) for (const k of i % 2 ? [...kinds].reverse() : kinds) await time(k)
if (!option('only')) { console.log('the same again, known to macOS:'); await time('all', await time('all')) }
server.close()
