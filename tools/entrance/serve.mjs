// Serves the player and the files of an entrance alone, without the page of the fair, for tools/entrance.
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { rolldown } from 'rolldown'

const types = { js: 'text/javascript', ts: 'text/javascript', html: 'text/html' }
/** `folder` has the files, `pictures` is where those of the site lie, `more` answers other names. */
export async function serve(folder, pictures, more = () => {}) {
  const here = new URL('../../src/loading/entrance/', import.meta.url).pathname
  const code = new Map()
  for (const name of ['play', 'unpack.worker']) {
    const made = await rolldown({ input: join(here, name + '.ts'), logLevel: 'silent' })
    const { output } = await made.generate({ format: 'esm' })
    code.set(name === 'play' ? 'play.js' : name + '.ts', output[0].code)
  }
  const server = createServer(async (ask, answer) => {
    const name = decodeURIComponent(ask.url.slice(1).split('?')[0])
    answer.setHeader('content-type', types[name.split('.').at(-1)] ?? 'application/octet-stream')
    answer.setHeader('access-control-allow-origin', '*')
    answer.setHeader('access-control-allow-headers', '*')
    if (ask.method === 'OPTIONS') return answer.end()
    // Kept from one visit to the next, as on the site.
    answer.setHeader('cache-control', 'public, max-age=31536000')
    if (!name) {
      answer.setHeader('content-type', types.html)
      return answer.end(
        '<!doctype html><title>entrance</title><canvas id="view" style="width:100vw"></canvas>',
      )
    }
    if (code.has(name)) return answer.end(code.get(name))
    const other = await more(name)
    if (other) return answer.end(other)
    const file = join(name.startsWith('entrance.') ? folder : pictures, name)
    if (name.includes('..') || !existsSync(file)) return answer.writeHead(404).end()
    const { size } = statSync(file)
    const [, from, to] = /(\d+)-(\d+)/.exec(ask.headers.range ?? '')?.map(Number) ?? [0, 0, size - 1]
    answer.writeHead(ask.headers.range ? 206 : 200, {
      'content-length': to - from + 1,
      ...(ask.headers.range && { 'content-range': `bytes ${from}-${to}/${size}` }),
    })
    createReadStream(file, { start: from, end: to }).pipe(answer)
  })
  await new Promise((done) => server.listen(0, 'localhost', done))
  return { server, url: `http://localhost:${server.address().port}/` }
}
