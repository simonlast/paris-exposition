// Which copies of things and which pieces of their shapes are ever chosen around the entrance: the
// packed entrance is drawn from many spots and looks, and the card marks what it takes. The packer
// leaves out the rest.
//   node tools/entrance/around.mjs <folder of the files> <folder of the site's pictures> <used.bin>
import { writeFileSync } from 'node:fs'
import { closed, openBrowser } from './browser.mjs'
import { serve } from './serve.mjs'

/** Spots within ten metres, and at each a look all round, ahead, down and up. */
export function looks() {
  const spots = [[0, 0]]
  for (const [far, many] of [
    [3, 6],
    [6, 9],
    [10, 12],
  ])
    for (let i = 0; i < many; i++) {
      const way = (2 * Math.PI * i) / many
      spots.push([far * Math.sin(way), far * Math.cos(way)])
    }
  const turns = Array.from({ length: 9 }, (_, i) => (2 * Math.PI * i) / 9)
  return spots.flatMap(([x, z]) =>
    turns.flatMap((yaw) => [0, -0.45, 0.45].map((pitch) => ({ x, z, yaw, pitch }))),
  )
}
/** `eyes` are whole eyes, or looks from beside the spot of the record. */
export async function around(folder, pictures, eyes) {
  const { url, server } = await serve(folder, pictures)
  const browser = await openBrowser()
  const page = await browser.newPage()
  page.setDefaultTimeout(0)
  page.on('pageerror', (e) => console.log(e.message))
  await page.goto(url)
  const told = await page.evaluate(async (eyes) => {
    const { play, eyeAt, seenBy } = await import('/play.js')
    const canvas = document.querySelector('canvas')
    const own = 1e9
    let sizes
    const { card, device, wrong, told } = await play(
      canvas,
      { url: (name) => '/' + name, files: (name) => '/' + name },
      () => {},
      {
        change(told) {
          const { objects } = told
          const goes = []
          // After each step that chooses, one that marks.
          for (const [name, args] of told.frame)
            if (name === 'submit')
              for (const id of args) {
                const { cmds } = objects[id]
                for (let i = cmds.length - 1; i >= 0; i--) {
                  const inner = cmds[i][2] ?? []
                  const pipeline = objects[inner.find(([n]) => n === 'setPipeline')?.[1][0].$]
                  const stage = pipeline?.args[0].compute
                  const group = inner.find(([n]) => n === 'setBindGroup')?.[1][1]?.$
                  if (!stage || !group) continue
                  const { code } = objects[stage.module.$].args[0]
                  const at = (what) => {
                    const [, binding] =
                      new RegExp(`@binding\\((\\d+)\\)\\s*var<storage,\\s*${what}\\s*:`).exec(code) ?? []
                    return objects[group].args[0].entries.find((e) => e.binding === +binding)?.resource
                      .buffer.$
                  }
                  const seen = at('read_write>\\s*seen')
                  if (!seen) continue
                  const lists = { seen, copies: at('read>\\s*copies'), pieces: at('read>\\s*pieces') }
                  lists.tally = at('read_write>\\s*tally')
                  // In two goes each has its own lists.
                  let nth = goes.findIndex((l) => l.seen === seen && l.tally === lists.tally)
                  if (nth < 0) nth = goes.push(lists) - 1
                  cmds.splice(i + 1, 0, [
                    'beginComputePass',
                    [{}],
                    [
                      ['setPipeline', [{ $: own + 3 }]],
                      ['setBindGroup', [0, { $: own + 5 + nth }]],
                      ['dispatchWorkgroups', [Math.ceil(objects[seen].args[0].size / 16 / 64)]],
                      ['end', []],
                    ],
                  ])
                }
              }
          const [lists] = goes
          const many = (id, each) => Math.ceil(objects[id].args[0].size / each / 32)
          sizes = [many(lists.copies, 64), many(lists.pieces, 32)]
          const code = `@group(0) @binding(0) var<storage,read> seen:array<vec4u>;
            @group(0) @binding(1) var<storage,read> tally:array<u32>;
            @group(0) @binding(2) var<storage,read_write> copies:array<atomic<u32>>;
            @group(0) @binding(3) var<storage,read_write> pieces:array<atomic<u32>>;
            @compute @workgroup_size(64) fn main(@builtin(global_invocation_id) at:vec3u){
              if(at.x>=min(tally[1],arrayLength(&seen))){return;}
              let s=seen[at.x];
              atomicOr(&copies[s.x>>5u],1u<<(s.x&31u));atomicOr(&pieces[s.y>>5u],1u<<(s.y&31u));
            }`
          const add = (n, how, args, by) => (objects[own + n] = { kind: 'own', how, args, by })
          add(0, 'createBuffer', [{ size: 4 * sizes[0], usage: 132 }])
          add(1, 'createBuffer', [{ size: 4 * sizes[1], usage: 132 }])
          add(2, 'createShaderModule', [{ code }])
          add(3, 'createComputePipeline', [{ layout: 'auto', compute: { module: { $: own + 2 } } }])
          add(4, 'getBindGroupLayout', [0], own + 3)
          goes.forEach(({ seen, tally }, i) => {
            const entries = [seen, tally, own, own + 1].map(($, binding) => ({
              binding,
              resource: { buffer: { $ } },
            }))
            add(5 + i, 'createBindGroup', [{ layout: { $: own + 4 }, entries }])
          })
        },
      },
    )
    const first = told.lens.eye
    const [x, y, z] = seenBy(first, first)('at')
    let done = 0
    for (const look of eyes) {
      const eye = look.view ? look : eyeAt([x + look.x, y, z + look.z], look.yaw, look.pitch, first.lens)
      // The second picture knows what hides what.
      card.draw(eye)
      card.draw(eye)
      if (++done % 8 === 0) await device.queue.onSubmittedWorkDone()
    }
    const bits = []
    for (const [i, size] of sizes.entries()) {
      const back = device.createBuffer({ size: 4 * size, usage: 9 })
      const encoder = device.createCommandEncoder()
      encoder.copyBufferToBuffer(card.get(own + i), 0, back, 0, 4 * size)
      device.queue.submit([encoder.finish()])
      await back.mapAsync(1)
      bits.push([...new Uint32Array(back.getMappedRange())])
    }
    return { bits, wrong }
  }, eyes)
  await closed(browser)
  server.close()
  if (told.wrong.length) throw Error(told.wrong[0])
  return told.bits.map((bits) => Uint32Array.from(bits))
}
/** How many of each, then a bit for every one. */
export const written = ([copies, pieces]) =>
  Buffer.concat([Uint32Array.of(copies.length), copies, pieces].map((x) => Buffer.from(x.buffer)))

if (import.meta.main) {
  const [folder, pictures, to] = process.argv.slice(2)
  const used = await around(folder, pictures, looks())
  const count = (bits) =>
    bits.reduce((sum, word) => {
      for (; word; word &= word - 1) sum++
      return sum
    }, 0)
  writeFileSync(to, written(used))
  console.log(`${count(used[0])} copies and ${count(used[1])} pieces are used around the entrance`)
  process.exit()
}
