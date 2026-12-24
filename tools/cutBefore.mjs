// Shapes that another machine has cut, read back from their home (tools/publish/shapes.sh).
// `cuts.json` there says under which mark (tools/pieces.mjs) a shape was cut and where in the
// files its pieces lie. So a new pull request, or a fresh machine, cuts only what is new.
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { gunzip } from 'node:zlib'
import { openLibrary } from '../src/marquetry/library.ts'

/** What to write down for others: `where` as the library has it, or nothing for a shape that stays whole. */
export const listOf = (files, cuts) => ({ files, cuts: Object.fromEntries(cuts) })

/** `get` fetches a file from the home. The files lie in `folder` meanwhile, unpacked. */
export async function cutBefore(get, folder) {
  const { files, cuts } = JSON.parse(await get('cuts.json'))
  const there = new Map()
  rmSync(folder, { recursive: true, force: true })
  mkdirSync(folder, { recursive: true })
  const bring = async (i) => {
    const path = join(folder, String(i))
    writeFileSync(path + '.new', await promisify(gunzip)(await get(files[i])))
    renameSync(path + '.new', path)
    return path
  }
  const library = await openLibrary(async (i) => {
    if (!there.has(i)) there.set(i, bring(i))
    return new Uint8Array(readFileSync(await there.get(i)))
  })
  return {
    many: Object.keys(cuts).length,
    /** The answer to a job, as `bench` would have cut it, or nothing if nobody has cut it. */
    async read(mark) {
      const where = Object.hasOwn(cuts, mark) ? cuts[mark] : undefined
      if (!where) return
      if (!where.length) return { cut: undefined }
      const { head, source } = library.at(where)
      return { cut: { head, body: await source(0, where.at(-3)) } }
    },
    end: () => rmSync(folder, { recursive: true, force: true }),
  }
}

export const fetcher = (home) => async (name) => {
  for (let tries = 3; ; tries--)
    try {
      const answer = await fetch(`${home}/${name}${name === 'cuts.json' ? '?' + Date.now() : ''}`)
      if (!answer.ok) throw Error(`${name}: ${answer.status}`)
      return Buffer.from(await answer.arrayBuffer())
    } catch (error) {
      if (tries < 2) throw error
    }
}
