// The highest memory of a page and the graphics card's process AT ONE MOMENT, from before the page loads to the last jump.
// Adding each process's own peak counts moments that never met: 18.5 GB for live 55.85, where 16 were true (30 December 2026).
import { execFile } from 'node:child_process'

const run = (tool, args) =>
  new Promise((ok) => execFile(tool, args, { maxBuffer: 1e8 }, (error, text) => ok(error ? '' : text)))

/** Sum of the present footprints in macOS's own report, in GB. Undefined unless every process is in it. */
export function footprintOf(text, processes) {
  const found = [...text.matchAll(/^\s*phys_footprint:\s*([\d.]+)\s*(B|KB|MB|GB)?\s*$/gm)]
  if (!processes || found.length !== processes) return undefined
  return found.reduce(
    (sum, [, n, unit = 'B']) => sum + n / { B: 2 ** 30, KB: 2 ** 20, MB: 2 ** 10, GB: 1 }[unit],
    0,
  )
}

/** Reads again and again until `stop`, which gives the highest sum, where it was, and how often it was read. */
export function memoryOf(folder) {
  const read = { peak: undefined, at: '', times: 0, missed: 0 }
  let where = 'loading',
    on = true
  const all = (async () => {
    while (on) {
      const ids = (await run('ps', ['-axo', 'pid=,command=']))
        .split('\n')
        .filter((l) => l.includes(folder) && /--type=(gpu-process|renderer)/.test(l))
        .map((l) => l.trim().split(' ')[0])
      const at = where,
        now = ids.length
          ? footprintOf(await run('footprint', ['-f', 'bytes', ...ids]), ids.length)
          : undefined
      if (now === undefined) read.missed++
      else {
        read.times++
        if (!(read.peak >= now)) Object.assign(read, { peak: now, at })
      }
      await new Promise((ok) => setTimeout(ok, 500))
    }
  })()
  return {
    at: (name) => (where = name),
    stop: async () => {
      on = false
      await all
      return read
    },
  }
}
